# OWNER V1.3 — Route Intelligence & Reconstruction Blueprint

Base 405d361b349ab356e6adca5a4d3d91401ebf63ff. Offline metadata only. Historical V1.2 CI 49730177276 success; artifact 16966324952 independently downloaded, SHA-256 and ZIP CRC verified, all eight evidence members and lockfile Git blob IDs match baseline, embedded Playwright 27 expected / zero unexpected/flaky/skipped. No new origin queries.

## Findings
175 paths, 8 historical HTTP 200 and 167 without HTTP verification. Families are path-rule hypotheses; opaque paths remain HOLD. 6 exact direct-reference groups and 4 exact HTTP-200-only groups, not component identity. 13 shared marketing references (5 fetched, 8 unfetched); only one shared reference all eight (EXT-001, not fetched). No common fetched marketing/demo assets. Both matrices have 64 ordered cells (28 unique non-diagonal pairs), Jaccard separately for all references and HTTP 200. All unknown routes excluded. Six proposed component boundaries and ten integration boundaries; none promoted to runtime facts. Independent blueprint and ten gated backlog items, 17 dependency edges.

## Reproducibility
Eight JSON registers under evidence/v13; node scripts/derive-v13.mjs checks pinned Git blob identities, lock SHA-256, joins, counts, matrix diagonal/symmetry, backlog DAG and deterministic byte equality. Use --write to regenerate. Prior V1.2 verification remains in CI. App/test/lock files unchanged. New CI accepted below. Original source maps, source rights, exact runtime, APIs, original component identities, visual and motion parity HOLD. No V2, no deployment.

## Final acceptance
Run 49730793885 job 153196172542 checked out c3b0632cebfee53cb7b59108d80432a864b33db7: SUCCESS. V1.2 and V1.3 offline derivation PASS, npm ci PASS, unit 4/4, build PASS (1.04 s), browser 27/27 (13.5 s). Artifact 16968350938 (247330 bytes) downloaded; SHA-256 3335cdfbdbbeaae5841af8aa658aaabb6c1235168b7b0f1389aef2884d250ac2 matched GitHub, CRC PASS, all eight V1.3 member blob IDs match tested tree, all eight V1.2 member blob IDs and lockfile match historical baseline. Embedded report: 27 expected, zero unexpected/flaky/skipped. Tree comparison 46 -> 57 files; 45 historical files identical, only CI YAML modified. All app, tests and lockfile preserved. Closing commit only records evidence. Original recovery HOLD. No origin requests or deployment.
