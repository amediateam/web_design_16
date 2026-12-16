# OWNER V1.2 — Hybrid Architecture & Offline Module Evidence Laboratory

Base 18b7530f65555a4c735a044a3e3992d9fdd261a8. All outputs are derived offline from the immutable V1 audit and route list. No origin requests, source bodies, media or external integrations imported. App and lockfile unchanged. Historical source map, original module graph, runtime, API, motion and visual parity HOLD.

## Findings
7 Webflow-marked marketing pages: 17 HTTP 200 resources including 11 webpack lexical markers, one shared CSS, two versioned motion libraries and three other resources. /demo references two Astro-named scripts directly and another 16 are reachable as lexical candidates; 18 HTTP 200 Astro assets total. 2 marketing lexical targets HTTP 404. No confirmed runtime imports. React-named asset is filename evidence, not runtime proof. No original Vite or Next.js confirmed.

120 direct page-resource occurrences, 57 with HTTP 200, 63 unfetched occurrences, 32 distinct direct URLs, 13 unfetched external URLs, 142 counted inline scripts (bodies unavailable). 24 lexical edges, 22 target HTTP 200 and 2 HTTP 404, 18 distinct targets. 175 discovered nonempty paths, eight HTTP verified. 34 map candidates, 18 HTTP 508, 1 HTTP 403, 1 HTTP 404, 14 skipped; 0 valid.

## Deliverables
See evidence/v12: separate marketing and Astro asset inventories, route-resource matrix with explicit direct references and static candidate closure, framework evidence, dependency graph with typed edges and JSON pointers, feasibility and map registers, summary. Script derives all eight files deterministically; use node scripts/derive-v12.mjs --write to regenerate and node scripts/derive-v12.mjs to verify. Historical input and lock SHA-256 pinned; counts checked and each generated file compared exactly. Script reads local files only. Regular CI runs evidence verification plus existing 4 unit and 27 browser tests. CI acceptance pending until observed.
