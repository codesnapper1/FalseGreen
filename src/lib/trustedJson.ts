// URLs come exclusively from operator-controlled server configuration.
export function serviceUrl(value: string, label: string) {
  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password) throw new Error();
    return url;
  } catch {
    throw new Error(`Configure ${label} with HTTPS or loopback HTTP and no embedded credentials.`);
  }
}

export async function readServiceJson(url: URL, token: string | undefined, label: string) {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(6000),
    });
    if (!response.ok || !response.body) throw new Error();
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 65536) { await reader.cancel(); throw new Error(); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Error(`${label} did not return a readable response within the size and time limits.`);
  }
}
