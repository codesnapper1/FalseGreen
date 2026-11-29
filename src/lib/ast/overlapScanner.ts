/**
 * Static analyzer built on the TypeScript compiler API.
 *
 * It parses the real source tree and looks for two defect classes:
 *   1. CROSS_FLAG_COLLISION — one flag's value gates an error response in a handler
 *      that also evaluates a second flag, so the two can disagree.
 *   2. SRM_RACE_CONDITION — a hard page navigation on a path that has no awaited
 *      analytics/exposure flush before it, in a file that uses the Flagsmith SDK.
 *
 * What it is NOT: a proof. It reasons about syntax, not runtime behaviour, so every
 * finding carries a confidence level and an evidence list. The audit builder raises
 * confidence only when live statistics independently agree.
 *
 * Flags are discovered from SDK calls with literal keys (e.g. isFeatureEnabled("x"))
 * and from `falsegreen.config.json`, which maps flag keys to the identifiers your code
 * binds them to.
 */
import fs from "fs";
import path from "path";
import ts from "typescript";
import type { AstFinding, ScanSummary } from "@/lib/types";

interface ScanConfig {
  scanRoot: string;
  flags: Record<string, { aliases: string[] }>;
  sdkMethods: string[];
  flushMethods: string[];
}

const DEFAULT_CONFIG: ScanConfig = {
  scanRoot: "src",
  flags: {},
  sdkMethods: ["isFeatureEnabled", "hasFeature", "getFeatureValue", "getValue", "isEnabled"],
  flushMethods: ["flushEvents", "flush", "flushAnalytics"],
};

export interface ScanResult {
  findings: AstFinding[];
  summary: ScanSummary;
}

type Snippet = AstFinding["snippet"];

function loadConfig(cwd: string): ScanConfig {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(cwd, "falsegreen.config.json"), "utf8"));
    return { ...DEFAULT_CONFIG, ...raw, flags: raw.flags ?? {} };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function listSourceFiles(dir: string, out: string[] = []): string[] {
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.name === "node_modules" || e.name === ".next" || e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) listSourceFiles(full, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

interface Parsed {
  rel: string;
  sf: ts.SourceFile;
  lines: string[];
}

const lineOf = (sf: ts.SourceFile, pos: number) => sf.getLineAndCharacterOfPosition(pos).line + 1;

function isFunctionLike(n: ts.Node): n is ts.FunctionLikeDeclaration {
  return (
    ts.isFunctionDeclaration(n) ||
    ts.isFunctionExpression(n) ||
    ts.isArrowFunction(n) ||
    ts.isMethodDeclaration(n)
  );
}

function walk(node: ts.Node, visit: (n: ts.Node) => void) {
  visit(node);
  ts.forEachChild(node, (c) => walk(c, visit));
}

function calleeName(call: ts.CallExpression): string | null {
  const e = call.expression;
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return null;
}

/** identifier -> flag key, from config aliases and SDK literal calls (global per scan). */
function buildFlagMap(files: Parsed[], cfg: ScanConfig) {
  const aliasToFlag = new Map<string, string>();
  const flagKeys = new Set<string>(Object.keys(cfg.flags));
  for (const [key, v] of Object.entries(cfg.flags)) {
    for (const a of v.aliases ?? []) aliasToFlag.set(a, key);
  }
  for (const f of files) {
    walk(f.sf, (n) => {
      if (!ts.isCallExpression(n)) return;
      const name = calleeName(n);
      const arg = n.arguments[0];
      if (!name || !cfg.sdkMethods.includes(name) || !arg || !ts.isStringLiteral(arg)) return;
      flagKeys.add(arg.text);
      const parent = n.parent;
      if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
        aliasToFlag.set(parent.name.text, arg.text);
      }
    });
  }
  return { aliasToFlag, flagKeys };
}

/** Flags a subtree touches: bound identifiers, SDK literal calls, or exact flag-key strings. */
function flagsIn(node: ts.Node, aliasToFlag: Map<string, string>, flagKeys: Set<string>, cfg: ScanConfig) {
  const found = new Set<string>();
  walk(node, (n) => {
    if (ts.isIdentifier(n) && aliasToFlag.has(n.text)) found.add(aliasToFlag.get(n.text)!);
    if (ts.isStringLiteral(n) && flagKeys.has(n.text)) found.add(n.text);
    if (ts.isCallExpression(n)) {
      const name = calleeName(n);
      const arg = n.arguments[0];
      if (name && cfg.sdkMethods.includes(name) && arg && ts.isStringLiteral(arg)) found.add(arg.text);
    }
  });
  return found;
}

/** Finds an error rejection (HTTP >= 400 or throw) inside a branch. */
function findRejection(branch: ts.Node, sf: ts.SourceFile) {
  let hit: { status: number | null; startLine: number; endLine: number } | null = null;
  walk(branch, (n) => {
    if (hit) return;
    if (ts.isPropertyAssignment(n) && n.name.getText(sf) === "status" && ts.isNumericLiteral(n.initializer)) {
      const status = Number(n.initializer.text);
      if (status >= 400) hit = { status, startLine: lineOf(sf, n.getStart()), endLine: lineOf(sf, n.getEnd()) };
    } else if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === "status") {
      const arg = n.arguments[0];
      if (arg && ts.isNumericLiteral(arg) && Number(arg.text) >= 400) {
        hit = { status: Number(arg.text), startLine: lineOf(sf, n.getStart()), endLine: lineOf(sf, n.getEnd()) };
      }
    } else if (ts.isThrowStatement(n)) {
      hit = { status: null, startLine: lineOf(sf, n.getStart()), endLine: lineOf(sf, n.getEnd()) };
    }
  });
  return hit as { status: number | null; startLine: number; endLine: number } | null;
}

/** Identifiers negated in a condition: `!vatId || !poNumber` -> [vatId, poNumber]. */
function requiredFields(cond: ts.Expression, sf: ts.SourceFile): string[] {
  const out: string[] = [];
  walk(cond, (n) => {
    if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken) {
      const e = n.operand;
      if (ts.isIdentifier(e)) out.push(e.text);
      else if (ts.isPropertyAccessExpression(e)) out.push(e.name.text);
    }
  });
  return [...new Set(out)].filter((x) => x.length > 0 && sf !== undefined);
}

interface PayloadSplit {
  rel: string;
  line: number;
  condition: string;
  /** keys present in one branch of a ternary but missing from the other */
  missing: { branch: "when-true" | "when-false"; keys: string[] };
}

/** `cond ? {a, b} : {a, b, c}` — records which keys one side omits. */
function collectPayloadSplits(files: Parsed[]): PayloadSplit[] {
  const out: PayloadSplit[] = [];
  const keysOf = (o: ts.ObjectLiteralExpression): string[] => {
    const keys: string[] = [];
    for (const p of o.properties) {
      if (ts.isShorthandPropertyAssignment(p)) keys.push(p.name.text);
      else if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) keys.push(p.name.text);
    }
    return keys;
  };
  for (const f of files) {
    walk(f.sf, (n) => {
      if (!ts.isConditionalExpression(n)) return;
      if (!ts.isObjectLiteralExpression(n.whenTrue) || !ts.isObjectLiteralExpression(n.whenFalse)) return;
      const t = keysOf(n.whenTrue);
      const fl = keysOf(n.whenFalse);
      const missingInTrue = fl.filter((k) => !t.includes(k));
      const missingInFalse = t.filter((k) => !fl.includes(k));
      if (missingInTrue.length)
        out.push({ rel: f.rel, line: lineOf(f.sf, n.getStart()), condition: n.condition.getText(f.sf), missing: { branch: "when-true", keys: missingInTrue } });
      else if (missingInFalse.length)
        out.push({ rel: f.rel, line: lineOf(f.sf, n.getStart()), condition: n.condition.getText(f.sf), missing: { branch: "when-false", keys: missingInFalse } });
    });
  }
  return out;
}

function window(lines: string[], from: number, to: number, bugFrom: number, bugTo: number): Snippet {
  const out: Snippet = [];
  const start = Math.max(1, from);
  const end = Math.min(lines.length, to);
  for (let i = start; i <= end; i++) {
    out.push({ line: i, text: lines[i - 1], highlight: i >= bugFrom && i <= bugTo ? "bug" : "context" });
  }
  return out;
}

/** Several short, merged windows (used when the gate and the rejection are far apart). */
function windows(lines: string[], ranges: [number, number, number, number][]): Snippet {
  const rows = new Map<number, "bug" | "context">();
  for (const [from, to, bugFrom, bugTo] of ranges) {
    for (let i = Math.max(1, from); i <= Math.min(lines.length, to); i++) {
      if (!rows.has(i) || (i >= bugFrom && i <= bugTo)) rows.set(i, i >= bugFrom && i <= bugTo ? "bug" : "context");
    }
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([line, highlight]) => ({ line, text: lines[line - 1], highlight }));
}

function detectCollisions(f: Parsed, cfg: ScanConfig, maps: ReturnType<typeof buildFlagMap>, splits: PayloadSplit[]): AstFinding[] {
  const findings: AstFinding[] = [];
  const seen = new Set<number>();

  walk(f.sf, (fn) => {
    if (!isFunctionLike(fn) || !fn.body) return;
    const inFn = flagsIn(fn.body, maps.aliasToFlag, maps.flagKeys, cfg);
    if (inFn.size < 2) return;

    walk(fn.body, (n) => {
      if (!ts.isIfStatement(n) || seen.has(n.getStart())) return;
      const gate = flagsIn(n.expression, maps.aliasToFlag, maps.flagKeys, cfg);
      if (gate.size === 0) return;
      const rej = findRejection(n.thenStatement, f.sf);
      if (!rej) return;
      const others = [...inFn].filter((x) => !gate.has(x));
      if (others.length === 0) return;
      seen.add(n.getStart());

      const gateFlag = [...gate][0];
      const otherFlag = others[0];
      const required = requiredFields(n.expression, f.sf);
      const ifLine = lineOf(f.sf, n.getStart());
      const evidence = [
        `\`${gateFlag}\` gates an error response${rej.status ? ` (HTTP ${rej.status})` : " (throw)"} at ${f.rel}:${rej.startLine}`,
        `The same handler also evaluates \`${otherFlag}\`, so the two flags can disagree for one user`,
      ];
      if (required.length) evidence.push(`The gate requires: ${required.join(", ")}`);

      let confidence: AstFinding["confidence"] = "medium";
      const split = splits.find((s) => s.missing.keys.some((k) => required.includes(k)));
      if (split) {
        const side = split.missing.branch === "when-true" ? "the first branch of" : "the second branch of";
        evidence.push(
          `${split.rel}:${split.line} builds a payload where ${side} \`${split.condition}\` omits ${split.missing.keys.filter((k) => required.includes(k)).join(", ")} — the server gate would reject it`
        );
        confidence = "high";
      }

      findings.push({
        id: `ast_collision_${f.rel.replace(/\W+/g, "_")}_${ifLine}`,
        file: path.basename(f.rel),
        fullPath: f.rel,
        flag: gateFlag,
        flags: [...gate, ...others],
        title: `Cross-flag collision: ${gateFlag} gate rejects ${otherFlag} traffic`,
        defectType: "CROSS_FLAG_COLLISION",
        lineStart: ifLine,
        lineEnd: rej.endLine,
        explanation: `\`${gateFlag}\` enforces a rule in this handler that the \`${otherFlag}\` variant may not satisfy${required.length ? ` (it needs ${required.join(" and ")})` : ""}. Users in both flags see errors that the experiment dashboard never attributes to the variant.`,
        confidence,
        evidence,
        snippet: windows(f.lines, [[ifLine - 1, ifLine + 1, ifLine, ifLine], [rej.startLine - 1, rej.startLine + 1, rej.startLine, rej.startLine]]),
        fixDiff: [
          { type: "ctx", line: 1, text: "// Surgical Flagsmith segment override (no redeploy)" },
          { type: "add", line: 2, text: `segment: "${gateFlag}_quarantine"  // users the ${gateFlag} gate applies to` },
          { type: "add", line: 3, text: `override: ${otherFlag} -> "control"` },
          { type: "add", line: 4, text: required.length ? `// durable fix: include ${required.join(", ")} in the ${otherFlag} payload, or exempt it from the gate` : `// durable fix: make the two flags mutually exclusive` },
        ],
      });
    });
  });
  return findings;
}

/** Walks up from `node`; reports whether an *unconditional* awaited flush precedes it, or only a conditional one. */
function flushBefore(node: ts.Node, fn: ts.Node, cfg: ScanConfig, sf: ts.SourceFile) {
  const isFlushCall = (n: ts.Node) => {
    if (!ts.isCallExpression(n)) return false;
    const name = calleeName(n);
    return !!name && cfg.flushMethods.includes(name);
  };
  let child: ts.Node = node;
  let cur: ts.Node | undefined = node.parent;
  const cond: { line: number | null } = { line: null };
  while (cur && cur !== fn.parent) {
    if (ts.isBlock(cur) || ts.isSourceFile(cur) || ts.isCaseClause(cur) || ts.isDefaultClause(cur)) {
      const stmts = ts.isBlock(cur) || ts.isSourceFile(cur) ? cur.statements : cur.statements;
      for (const st of stmts) {
        if (st === child || st.getStart() >= child.getStart()) break;
        if (ts.isExpressionStatement(st) && ts.isAwaitExpression(st.expression) && isFlushCall(st.expression.expression)) {
          return { kind: "unconditional" as const, line: lineOf(sf, st.getStart()) };
        }
        walk(st, (x) => {
          if (cond.line === null && ts.isAwaitExpression(x) && isFlushCall(x.expression)) cond.line = lineOf(sf, x.getStart());
        });
      }
    }
    if (cur === fn) break;
    child = cur;
    cur = cur.parent;
  }
  return cond.line !== null ? { kind: "conditional" as const, line: cond.line } : { kind: "none" as const, line: 0 };
}

function detectFlushRaces(f: Parsed, cfg: ScanConfig, maps: ReturnType<typeof buildFlagMap>): AstFinding[] {
  const usesSdk = f.sf.statements.some(
    (s) => ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) && /flagsmith/i.test(s.moduleSpecifier.text)
  );
  if (!usesSdk) return [];

  const findings: AstFinding[] = [];
  const navs: { node: ts.Node; arg: string | null }[] = [];
  const isLocation = (e: ts.Expression) => /(^|\.)location$/.test(e.getText(f.sf));

  walk(f.sf, (n) => {
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
      const m = n.expression.name.text;
      if ((m === "assign" || m === "replace") && isLocation(n.expression.expression)) {
        navs.push({ node: n, arg: n.arguments[0]?.getText(f.sf) ?? null });
      }
    }
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(n.left)) {
      if (n.left.name.text === "href" && isLocation(n.left.expression)) navs.push({ node: n, arg: n.right.getText(f.sf) });
    }
  });

  for (const nav of navs) {
    let fn: ts.Node | undefined = nav.node.parent;
    while (fn && !isFunctionLike(fn)) fn = fn.parent;
    if (!fn) continue;
    const flush = flushBefore(nav.node, fn, cfg, f.sf);
    if (flush.kind === "unconditional") continue;

    const line = lineOf(f.sf, nav.node.getStart());
    const fnFlags = [...flagsIn((fn as ts.FunctionLikeDeclaration).body ?? fn, maps.aliasToFlag, maps.flagKeys, cfg)];
    const isAsync = !!(ts.getCombinedModifierFlags(fn as ts.Declaration) & ts.ModifierFlags.Async);
    const evidence = [
      `Hard navigation at ${f.rel}:${line} unloads the page`,
      flush.kind === "conditional"
        ? `A flush exists (line ${flush.line}) but only on a conditional path — this path has none`
        : "No awaited analytics/exposure flush precedes it on this path",
      `${f.rel} uses the Flagsmith SDK, whose exposure/analytics events can still be buffered when the page unloads`,
    ];
    const argText = nav.arg ?? "target";
    findings.push({
      id: `ast_flush_${f.rel.replace(/\W+/g, "_")}_${line}`,
      file: path.basename(f.rel),
      fullPath: f.rel,
      flag: fnFlags[0] ?? "(unknown flag)",
      flags: fnFlags,
      title: "Unflushed exposure race on hard navigation",
      defectType: "SRM_RACE_CONDITION",
      lineStart: Math.max(1, line - 1),
      lineEnd: line + 1,
      explanation:
        "A full-page navigation can abort before buffered exposure events are sent. Users who take this path are assigned to a variant but never counted, which skews the observed split (Sample Ratio Mismatch).",
      confidence: flush.kind === "conditional" ? "medium" : "high",
      evidence,
      snippet: window(f.lines, line - 4, line + 2, line - 1, line),
      fixDiff: [
        ...(isAsync ? [] : [{ type: "ctx" as const, line: lineOf(f.sf, fn.getStart()), text: "// make the enclosing handler async" }]),
        { type: "del", line, text: f.lines[line - 1].trim() },
        { type: "add", line, text: "await flagsmith.flushEvents(); // verify the flush API for your SDK version" },
        { type: "add", line: line + 1, text: `router.push(${argText});` },
      ],
    });
  }
  return findings;
}

export function scanRepository(): ScanResult {
  const started = Date.now();
  const cwd = process.cwd();
  const cfg = loadConfig(cwd);
  const root = path.join(cwd, cfg.scanRoot);

  const files: Parsed[] = listSourceFiles(root).map((full) => {
    const text = fs.readFileSync(full, "utf8");
    const rel = path.relative(cwd, full).split(path.sep).join("/");
    const kind = full.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    return { rel, sf: ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, kind), lines: text.split("\n") };
  });

  const maps = buildFlagMap(files, cfg);
  const splits = collectPayloadSplits(files);
  const findings = files.flatMap((f) => [
    ...detectCollisions(f, cfg, maps, splits),
    ...detectFlushRaces(f, cfg, maps),
  ]);

  return {
    findings,
    summary: {
      filesScanned: files.length,
      flagsDetected: [...maps.flagKeys].sort(),
      durationMs: Date.now() - started,
      method: "typescript-compiler-api",
    },
  };
}

/** Back-compat helper. */
export function scanRepositoryForFlagDefects(): AstFinding[] {
  return scanRepository().findings;
}
