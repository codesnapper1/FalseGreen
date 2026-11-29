# README research

On November 28, 2026, we reviewed **110 distinct repository READMEs** before rewriting the FalseGreen README. The sample includes **63 repositories associated with award listings** and **47 repositories with at least 10,000 GitHub stars** when sampled.

We fetched the complete root README text, excluded failed or empty fetches and verified that repository names and file hashes were unique. We screened the full text for documentation signals, reviewed the lead and section order for each file, and read selected examples in more detail. The award group includes official organizer picks and catalog listings with named awards. Catalog records are linked to their submission pages. Participation-only labels were excluded. Stars reflect the GitHub API at collection time.

This is a purposive sample. The counts show matches for text patterns, so they can miss unusual headings and do not establish why projects won, how strong a README was, or what caused a repository to gain stars.

## What the review changed

- **Show the result before the wiring.** Formwright opens with a completed build, and Punchwalk tells reviewers which evidence to inspect. FalseGreen now opens on the two checkouts, the flag change, and the hold decision. [Formwright](https://github.com/Romanok2805/formwright#readme) · [Punchwalk](https://github.com/lucianobogo/punchwalk#readme)
- **Give readers an account-free route with a clear finish.** ControlAnything and DebugProof distinguish fixture runs from connected ones. FalseGreen's quickstart names the expected result and labels the existing screenshot as sandbox evidence. [ControlAnything](https://github.com/Apolotary/controlanything#readme) · [DebugProof](https://github.com/Dhruv-Sachdev1313/debugproof#readme)
- **Put the evidence beside the claim.** GraphPay links each claim to a record. Faultline distinguishes its testnet results from mock evidence. FalseGreen explains what the provider confirmed and gives links to the benchmark method and verification code. [GraphPay](https://github.com/Zugzwang-world/graphpay#readme) · [Faultline](https://github.com/tushar598/faultline_build#readme)
- **Put slower runs in the same table.** oqed includes workload results that gained nothing or regressed. FalseGreen presents both timings with their order and explains what the flag version records establish. [oqed](https://github.com/IgnacioSearles/oqed#readme)
- **Document what success looks like.** LocalStack gives a start command and a way to verify service availability. Lookout distinguishes its local installation from the real-node path. FalseGreen keeps the sandbox walkthrough, complete connected instructions, and explicit CI response codes in one README. [LocalStack](https://github.com/localstack/localstack#readme) · [Lookout](https://github.com/AllenAJ/arkiv-lookout#readme)

## Signals in the sample

| Signal | Award-listed repositories (63) | Highly starred repositories (47) |
|---|---:|---:|
| Setup | 53 | 31 |
| Image | 19 | 22 |
| Demo link | 21 | 15 |
| Results or benchmark | 9 | 5 |
| Architecture | 42 | 13 |
| Limits or troubleshooting | 16 | 7 |
| Guide link | 33 | 33 |

A results signal means the README included a benchmark, performance or results heading, or a quantified outcome keyword. It does not establish independent validation. The first 25 nonblank lines included a recognized demo link in 19 of the 63 award-listed READMEs and 3 of the 47 highly starred READMEs. GitHub's guidance and the Java repository study were additional reading, outside the 110. [GitHub README guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) · [Liu, Noei, and Lyons](https://enoei.github.io/papers/liu2022readme.pdf)

## README source list

| # | README | Source or stars at collection | Signals |
|---:|---|---|---|
| 1 | [Apolotary/controlanything](https://raw.githubusercontent.com/Apolotary/controlanything/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Architecture, Guide link |
| 2 | [lb2002/gatekeeper](https://raw.githubusercontent.com/lb2002/gatekeeper/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Demo link, Results or benchmark, Architecture, Guide link |
| 3 | [Dbar2/basement-ready](https://raw.githubusercontent.com/Dbar2/basement-ready/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Demo link, Architecture |
| 4 | [divagr18/nemesis](https://raw.githubusercontent.com/divagr18/nemesis/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Demo link, Results or benchmark, Architecture, Guide link |
| 5 | [SungHyunC/video2urdf](https://raw.githubusercontent.com/SungHyunC/video2urdf/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Image, Demo link, Architecture, Limits or troubleshooting, Guide link |
| 6 | [lucianobogo/punchwalk](https://raw.githubusercontent.com/lucianobogo/punchwalk/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Image, Results or benchmark, Architecture, Limits or troubleshooting, Guide link |
| 7 | [Romanok2805/formwright](https://raw.githubusercontent.com/Romanok2805/formwright/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Image, Demo link, Architecture |
| 8 | [IssueLab-Inc/ORCA](https://raw.githubusercontent.com/IssueLab-Inc/ORCA/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Image, Demo link, Architecture, Limits or troubleshooting, Guide link |
| 9 | [voluma-bio/voluma](https://raw.githubusercontent.com/voluma-bio/voluma/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Architecture |
| 10 | [kroonen-ai/glimmer-scope](https://raw.githubusercontent.com/kroonen-ai/glimmer-scope/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Image, Demo link, Architecture, Limits or troubleshooting |
| 11 | [Rishi943/tessa](https://raw.githubusercontent.com/Rishi943/tessa/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Demo link, Architecture, Guide link |
| 12 | [IgnacioSearles/oqed](https://raw.githubusercontent.com/IgnacioSearles/oqed/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Setup, Demo link, Results or benchmark, Architecture, Guide link |
| 13 | [smashburger-dev/synthexis](https://raw.githubusercontent.com/smashburger-dev/synthexis/HEAD/README.md) | [Meta awards](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon) | Image, Demo link, Architecture, Guide link |
| 14 | [srinjoy356/opentelemetry-instrumentation-crewai](https://raw.githubusercontent.com/srinjoy356/opentelemetry-instrumentation-crewai/HEAD/README.md) | [SigNoz winners](https://archive.wemakedevs.org/hackathons/signoz/projects/all) | Setup, Image, Demo link |
| 15 | [Dhruv-Sachdev1313/debugproof](https://raw.githubusercontent.com/Dhruv-Sachdev1313/debugproof/HEAD/README.md) | [SigNoz winners](https://archive.wemakedevs.org/hackathons/signoz/projects/all) | Setup, Limits or troubleshooting |
| 16 | [zhoulinhua0-star/hackprinceton-2026](https://raw.githubusercontent.com/zhoulinhua0-star/hackprinceton-2026/HEAD/README.md) | [Award listing](https://devpost.com/software/syllabus-crew) | Setup, Image, Demo link, Architecture |
| 17 | [israelo19/code-clash](https://raw.githubusercontent.com/israelo19/code-clash/HEAD/README.md) | [Award listing](https://devpost.com/software/care-vault) | Setup |
| 18 | [alisx255/asclepieion-public](https://raw.githubusercontent.com/alisx255/asclepieion-public/HEAD/README.md) | [Award listing](https://devpost.com/software/asclepieion) | — |
| 19 | [Om-Salunkhe/Dynaura](https://raw.githubusercontent.com/Om-Salunkhe/Dynaura/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/dynaura-ext9k) | Setup, Architecture, Guide link |
| 20 | [at350/hackprinceton-fall-2026](https://raw.githubusercontent.com/at350/hackprinceton-fall-2026/HEAD/README.md) | [Award listing](https://devpost.com/software/lucid-k078qt) | Setup, Image, Demo link, Architecture, Guide link |
| 21 | [archit2901/siteline](https://raw.githubusercontent.com/archit2901/siteline/HEAD/README.md) | [Award listing](https://devpost.com/software/siteline-vus4jl) | Architecture |
| 22 | [immortalfoodie/TeamJugaadu-Bhoj-ki-Khoj-AWSTrack](https://raw.githubusercontent.com/immortalfoodie/TeamJugaadu-Bhoj-ki-Khoj-AWSTrack/HEAD/README.md) | [Award listing](https://devfolio.co/projects/bhojkikhoj-5fd1) | Setup, Image, Limits or troubleshooting |
| 23 | [galihpermana29/gathbook](https://raw.githubusercontent.com/galihpermana29/gathbook/HEAD/README.md) | [Award listing](https://devpost.com/software/gathbook) | Setup |
| 24 | [cedmondssss/commandos](https://raw.githubusercontent.com/cedmondssss/commandos/HEAD/README.md) | [Award listing](https://devpost.com/software/commandos-b0q791) | Architecture |
| 25 | [luljaj/HackPrincetonFall26](https://raw.githubusercontent.com/luljaj/HackPrincetonFall26/HEAD/README.md) | [Award listing](https://devpost.com/software/wtv) | Setup, Guide link |
| 26 | [rohitshukla11/FaceVisa](https://raw.githubusercontent.com/rohitshukla11/FaceVisa/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/facevisa-m5ee9) | Setup, Architecture, Limits or troubleshooting |
| 27 | [pranavishal/DD-x-Ignition](https://raw.githubusercontent.com/pranavishal/DD-x-Ignition/HEAD/README.md) | [Award listing](https://devpost.com/software/urban-marble) | Setup, Architecture |
| 28 | [arshu0325-boop/tank-game](https://raw.githubusercontent.com/arshu0325-boop/tank-game/HEAD/README.md) | [Award listing](https://devfolio.co/projects/tankcraft-8ef7) | Setup |
| 29 | [tushar598/faultline_build](https://raw.githubusercontent.com/tushar598/faultline_build/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/faultline-y8co9) | Architecture, Guide link |
| 30 | [jamton-network/swap-vm](https://raw.githubusercontent.com/jamton-network/swap-vm/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/aquantis-iyakz) | — |
| 31 | [FluffyCube9343/ghh26](https://raw.githubusercontent.com/FluffyCube9343/ghh26/HEAD/README.md) | [Award listing](https://devpost.com/software/a-room-of-our-own) | Setup, Limits or troubleshooting, Guide link |
| 32 | [superbacon9587/formcoach](https://raw.githubusercontent.com/superbacon9587/formcoach/HEAD/README.md) | [Award listing](https://devpost.com/software/formcoach-agu63x) | — |
| 33 | [Svanik-Palvai/Boomer](https://raw.githubusercontent.com/Svanik-Palvai/Boomer/HEAD/README.md) | [Award listing](https://devpost.com/software/boomer) | Setup |
| 34 | [Bhavya-Dhoot/embedproof](https://raw.githubusercontent.com/Bhavya-Dhoot/embedproof/HEAD/README.md) | [Award listing](https://devpost.com/software/embedproof) | Setup, Image, Demo link, Architecture, Limits or troubleshooting, Guide link |
| 35 | [Krish-Parmar22/restock-princeton-hackprinceton](https://raw.githubusercontent.com/Krish-Parmar22/restock-princeton-hackprinceton/HEAD/README.md) | [Award listing](https://devpost.com/software/restock-v3pkq8) | Setup, Image, Demo link, Architecture, Guide link |
| 36 | [Poorvikab/Bloop](https://raw.githubusercontent.com/Poorvikab/Bloop/HEAD/README.md) | [Award listing](https://devfolio.co/projects/bloop-a116) | Setup, Image, Results or benchmark, Architecture, Guide link |
| 37 | [albarelfauzan/MaLink-New](https://raw.githubusercontent.com/albarelfauzan/MaLink-New/HEAD/README.md) | [Award listing](https://devpost.com/software/malink) | Setup, Guide link |
| 38 | [Riki0923/Vigil](https://raw.githubusercontent.com/Riki0923/Vigil/HEAD/README.md) | [Award listing](https://devfolio.co/projects/audit-agent-5916) | Setup, Demo link, Architecture, Guide link |
| 39 | [The-x-35/glyf](https://raw.githubusercontent.com/The-x-35/glyf/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/glyf-eziv1) | Guide link |
| 40 | [antrip03/syntax_error26](https://raw.githubusercontent.com/antrip03/syntax_error26/HEAD/README.md) | [Award listing](https://devfolio.co/projects/the-killing-at-vaudville-93ff) | Setup, Results or benchmark, Architecture, Guide link |
| 41 | [0xVaibhav11/framecraft](https://raw.githubusercontent.com/0xVaibhav11/framecraft/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/framecraft-q9pmk) | Setup, Architecture, Guide link |
| 42 | [SomeshTalligeriDEV/Countersign](https://raw.githubusercontent.com/SomeshTalligeriDEV/Countersign/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/countersignn-zqs56) | Setup, Image, Demo link, Guide link |
| 43 | [RyanBayerDev/Six-Strings](https://raw.githubusercontent.com/RyanBayerDev/Six-Strings/HEAD/README.md) | [Award listing](https://devpost.com/software/six-strings) | Setup, Architecture, Limits or troubleshooting |
| 44 | [rb0715/91BullsHackathon_](https://raw.githubusercontent.com/rb0715/91BullsHackathon_/HEAD/README.md) | [Award listing](https://devpost.com/software/safehire-6z1lbd) | Setup, Architecture |
| 45 | [3arii/hackprinceton-2026](https://raw.githubusercontent.com/3arii/hackprinceton-2026/HEAD/README.md) | [Award listing](https://devpost.com/software/bouy-7tofbl) | Setup, Image, Demo link, Architecture |
| 46 | [ZNLong2203/Ingot](https://raw.githubusercontent.com/ZNLong2203/Ingot/HEAD/README.md) | [Award listing](https://devpost.com/software/ingot) | Setup, Image, Demo link, Guide link |
| 47 | [sle5-art/hackbuXnycairr2026](https://raw.githubusercontent.com/sle5-art/hackbuXnycairr2026/HEAD/README.md) | [Award listing](https://devpost.com/software/sensorgap) | Setup |
| 48 | [anhducnguyen2006/YCP-Hacks-2026-Mrg-Labs-Project](https://raw.githubusercontent.com/anhducnguyen2006/YCP-Hacks-2026-Mrg-Labs-Project/HEAD/README.md) | [Award listing](https://devpost.com/software/greasefreedata) | Setup, Architecture, Limits or troubleshooting, Guide link |
| 49 | [nishant-0411/SphereHack-DevOps-Insight-Engine](https://raw.githubusercontent.com/nishant-0411/SphereHack-DevOps-Insight-Engine/HEAD/README.md) | [Award listing](https://devfolio.co/projects/devops-insight-engine-adbd) | Setup, Architecture |
| 50 | [Paracosm-Labs/mintdeals-contracts](https://raw.githubusercontent.com/Paracosm-Labs/mintdeals-contracts/HEAD/README.md) | [Award listing](https://devpost.com/software/mintdeals) | — |
| 51 | [soyrubio/investigatoor](https://raw.githubusercontent.com/soyrubio/investigatoor/HEAD/README.md) | [Award listing](https://devfolio.co/projects/investigatoor-68b7) | Setup, Image, Architecture, Guide link |
| 52 | [agrawalx/Ethglobal-mumbai](https://raw.githubusercontent.com/agrawalx/Ethglobal-mumbai/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/gpu-pool-660y7) | Setup, Architecture, Guide link |
| 53 | [ldameron1/freewili-hackathon-project](https://raw.githubusercontent.com/ldameron1/freewili-hackathon-project/HEAD/README.md) | [Award listing](https://devpost.com/software/ai-social-intrigue-game-on-free-wili) | Setup, Architecture, Limits or troubleshooting, Guide link |
| 54 | [ArcNetic/tilemma](https://raw.githubusercontent.com/ArcNetic/tilemma/HEAD/README.md) | [Award listing](https://devfolio.co/projects/tilemma-0a55) | Setup, Architecture |
| 55 | [ArgyPorgy/frontrun](https://raw.githubusercontent.com/ArgyPorgy/frontrun/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/frontrun-mqp0r) | Setup, Guide link |
| 56 | [team-somehow/eth-arcade](https://raw.githubusercontent.com/team-somehow/eth-arcade/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/eth-arcade-96wyn) | Setup |
| 57 | [param-mans/FlameScout](https://raw.githubusercontent.com/param-mans/FlameScout/HEAD/README.md) | [Award listing](https://devpost.com/software/flamescout) | Setup, Results or benchmark, Architecture, Limits or troubleshooting, Guide link |
| 58 | [AryanMashalkar/proof-of-forest](https://raw.githubusercontent.com/AryanMashalkar/proof-of-forest/HEAD/README.md) | [Award listing](https://devpost.com/software/proofofforest) | Setup, Image, Demo link, Results or benchmark, Architecture, Limits or troubleshooting, Guide link |
| 59 | [ahellmann201/YCP_Hacks_Fa_26](https://raw.githubusercontent.com/ahellmann201/YCP_Hacks_Fa_26/HEAD/README.md) | [Award listing](https://devpost.com/software/ycphacks) | Setup, Image, Demo link, Results or benchmark, Architecture, Guide link |
| 60 | [sadmanarian004/AGENT-WALLET](https://raw.githubusercontent.com/sadmanarian004/AGENT-WALLET/HEAD/README.md) | [Award listing](https://devpost.com/software/agent-vault) | Setup, Architecture, Limits or troubleshooting |
| 61 | [AllenAJ/arkiv-lookout](https://raw.githubusercontent.com/AllenAJ/arkiv-lookout/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/lookout-arkiv-d2vri) | Setup |
| 62 | [VanshMomaya7/hackxios-fincognia-web](https://raw.githubusercontent.com/VanshMomaya7/hackxios-fincognia-web/HEAD/README.md) | [Award listing](https://devfolio.co/projects/fincognia-4e01) | Setup, Architecture |
| 63 | [Zugzwang-world/graphpay](https://raw.githubusercontent.com/Zugzwang-world/graphpay/HEAD/README.md) | [Award listing](https://ethglobal.com/showcase/graphpay-9jm1q) | Setup, Architecture, Limits or troubleshooting, Guide link |
| 64 | [affaan-m/ECC](https://raw.githubusercontent.com/affaan-m/ECC/main/README.md) | 312,211 stars | Setup, Architecture, Limits or troubleshooting, Guide link |
| 65 | [trimstray/the-book-of-secret-knowledge](https://raw.githubusercontent.com/trimstray/the-book-of-secret-knowledge/master/README.md) | 262,038 stars | Setup, Image, Demo link, Results or benchmark, Guide link |
| 66 | [DietrichGebert/ponytail](https://raw.githubusercontent.com/DietrichGebert/ponytail/main/README.md) | 200,537 stars | Setup, Architecture |
| 67 | [bregman-arie/devops-exercises](https://raw.githubusercontent.com/bregman-arie/devops-exercises/master/README.md) | 86,976 stars | Results or benchmark, Architecture, Guide link |
| 68 | [Graphify-Labs/graphify](https://raw.githubusercontent.com/Graphify-Labs/graphify/v8/README.md) | 154,467 stars | Setup, Image, Limits or troubleshooting, Guide link |
| 69 | [netdata/netdata](https://raw.githubusercontent.com/netdata/netdata/master/README.md) | 81,676 stars | Setup, Image, Architecture, Guide link |
| 70 | [tt-a1i/archify](https://raw.githubusercontent.com/tt-a1i/archify/main/README.md) | 101,161 stars | Setup, Image, Demo link, Architecture, Limits or troubleshooting, Guide link |
| 71 | [binhnguyennus/awesome-scalability](https://raw.githubusercontent.com/binhnguyennus/awesome-scalability/master/README.md) | 76,090 stars | Image, Demo link, Results or benchmark, Architecture, Guide link |
| 72 | [puppeteer/puppeteer](https://raw.githubusercontent.com/puppeteer/puppeteer/main/README.md) | 95,914 stars | Setup, Limits or troubleshooting |
| 73 | [nektos/act](https://raw.githubusercontent.com/nektos/act/main/README.md) | 72,817 stars | Image |
| 74 | [OpenHands/OpenHands](https://raw.githubusercontent.com/OpenHands/OpenHands/main/README.md) | 94,493 stars | Setup, Image, Architecture, Guide link |
| 75 | [go-gitea/gitea](https://raw.githubusercontent.com/go-gitea/gitea/main/README.md) | 59,337 stars | Image, Demo link, Guide link |
| 76 | [Ebony-Vinyl/dsh-our-free-model](https://raw.githubusercontent.com/Ebony-Vinyl/dsh-our-free-model/main/README.md) | 89,758 stars | — |
| 77 | [getsentry/sentry](https://raw.githubusercontent.com/getsentry/sentry/master/README.md) | 45,894 stars | Image, Guide link |
| 78 | [rtk-ai/rtk](https://raw.githubusercontent.com/rtk-ai/rtk/develop/README.md) | 88,093 stars | Setup, Image, Architecture, Guide link |
| 79 | [Kong/kong](https://raw.githubusercontent.com/Kong/kong/master/README.md) | 44,426 stars | Setup, Guide link |
| 80 | [hoppscotch/hoppscotch](https://raw.githubusercontent.com/hoppscotch/hoppscotch/main/README.md) | 81,003 stars | Image, Guide link |
| 81 | [httpie/cli](https://raw.githubusercontent.com/httpie/cli/master/README.md) | 38,766 stars | Setup, Image, Guide link |
| 82 | [ComposioHQ/awesome-claude-skills](https://raw.githubusercontent.com/ComposioHQ/awesome-claude-skills/master/README.md) | 80,497 stars | Setup, Image, Guide link |
| 83 | [Dokploy/dokploy](https://raw.githubusercontent.com/Dokploy/dokploy/canary/README.md) | 38,760 stars | Setup, Demo link, Guide link |
| 84 | [daytonaio/daytona](https://raw.githubusercontent.com/daytonaio/daytona/main/README.md) | 71,244 stars | Setup, Demo link, Architecture, Guide link |
| 85 | [awesome-foss/awesome-sysadmin](https://raw.githubusercontent.com/awesome-foss/awesome-sysadmin/master/README.md) | 35,853 stars | Image, Limits or troubleshooting, Guide link |
| 86 | [localstack/localstack](https://raw.githubusercontent.com/localstack/localstack/main/README.md) | 65,098 stars | Setup, Guide link |
| 87 | [dokku/dokku](https://raw.githubusercontent.com/dokku/dokku/master/README.md) | 32,238 stars | Setup, Guide link |
| 88 | [ayghri/i-have-adhd](https://raw.githubusercontent.com/ayghri/i-have-adhd/main/README.md) | 62,829 stars | Setup, Demo link |
| 89 | [floci-io/floci](https://raw.githubusercontent.com/floci-io/floci/main/README.md) | 32,179 stars | Setup, Architecture, Guide link |
| 90 | [herdrdev/herdr](https://raw.githubusercontent.com/herdrdev/herdr/master/README.md) | 53,373 stars | Setup, Guide link |
| 91 | [MichaelCade/90DaysOfDevOps](https://raw.githubusercontent.com/MichaelCade/90DaysOfDevOps/main/README.md) | 30,956 stars | — |
| 92 | [sickn33/agentic-awesome-skills](https://raw.githubusercontent.com/sickn33/agentic-awesome-skills/main/README.md) | 50,479 stars | Setup, Demo link, Limits or troubleshooting, Guide link |
| 93 | [kestra-io/kestra](https://raw.githubusercontent.com/kestra-io/kestra/develop/README.md) | 30,386 stars | Setup, Image, Guide link |
| 94 | [DeusData/codebase-memory-mcp](https://raw.githubusercontent.com/DeusData/codebase-memory-mcp/main/README.md) | 49,273 stars | Setup, Results or benchmark, Architecture, Limits or troubleshooting, Guide link |
| 95 | [jenkinsci/jenkins](https://raw.githubusercontent.com/jenkinsci/jenkins/master/README.md) | 26,824 stars | Setup, Guide link |
| 96 | [usebruno/bruno](https://raw.githubusercontent.com/usebruno/bruno/main/readme.md) | 48,624 stars | Setup, Image, Demo link, Guide link |
| 97 | [yeasy/docker_practice](https://raw.githubusercontent.com/yeasy/docker_practice/master/README.md) | 26,401 stars | — |
| 98 | [GitHubDaily/GitHubDaily](https://raw.githubusercontent.com/GitHubDaily/GitHubDaily/master/README.md) | 48,581 stars | Image, Demo link, Guide link |
| 99 | [argoproj/argo-cd](https://raw.githubusercontent.com/argoproj/argo-cd/master/README.md) | 24,709 stars | Image, Demo link, Guide link |
| 100 | [containrrr/watchtower](https://raw.githubusercontent.com/containrrr/watchtower/main/README.md) | 24,571 stars | Setup |
| 101 | [streamlit/streamlit](https://raw.githubusercontent.com/streamlit/streamlit/develop/README.md) | 46,536 stars | Setup, Image, Guide link |
| 102 | [getsops/sops](https://raw.githubusercontent.com/getsops/sops/main/README.rst) | 23,890 stars | Demo link |
| 103 | [sxyazi/yazi](https://raw.githubusercontent.com/sxyazi/yazi/main/README.md) | 43,703 stars | — |
| 104 | [pranshuparmar/witr](https://raw.githubusercontent.com/pranshuparmar/witr/main/README.md) | 23,486 stars | Setup, Image, Architecture |
| 105 | [agno-agi/agno](https://raw.githubusercontent.com/agno-agi/agno/main/README.md) | 43,328 stars | Guide link |
| 106 | [lensapp/lens](https://raw.githubusercontent.com/lensapp/lens/lens-desktop/README.md) | 23,245 stars | Setup |
| 107 | [CorentinTh/it-tools](https://raw.githubusercontent.com/CorentinTh/it-tools/main/README.md) | 41,381 stars | Setup |
| 108 | [milanm/DevOps-Roadmap](https://raw.githubusercontent.com/milanm/DevOps-Roadmap/master/README.md) | 21,049 stars | Setup, Image, Demo link, Guide link |
| 109 | [appsmithorg/appsmith](https://raw.githubusercontent.com/appsmithorg/appsmith/release/README.md) | 41,320 stars | Setup, Image, Demo link, Guide link |
| 110 | [dariubs/GoBooks](https://raw.githubusercontent.com/dariubs/GoBooks/master/README.md) | 19,804 stars | Demo link, Results or benchmark, Architecture |
