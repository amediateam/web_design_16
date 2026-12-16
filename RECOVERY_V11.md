# OWNER V1.1 — evidence acceptance

Base f5eecc944d2afc9ed7f4b78c1ff25aae15d4b5d2. Original V1 records preserved. Historical audit run 49726998094 and local run 49726997997 both succeeded. Logs: 4/4 unit and 27/27 browser, build 55 transformed modules. Embedded HTML report independently parsed: expected 27, unexpected/flaky/skipped 0. The two ZIP archives passed CRC and SHA-256 matches GitHub metadata.

## Original site evidence
8/8 HTTP 200 pages; 7 have both Webflow HTML markers. 11 resources carry webpack markers. /demo has 18 successful Astro-named assets, including react and preload-helper named chunks; exact React runtime/Vite bundler is unconfirmed. GSAP and ScrollTrigger 3.15.0 asset URLs returned 200. 37 resource records (35 HTTP 200, 2 HTTP 404); 31 unique script references, 1 CSS. 24 lexical dependency candidates with 18 distinct targets, not confirmed import edges. robots and sitemap HTTP 200; 169 sitemap locs; 176 unique path strings include one empty string, so 175 nonempty discovered paths, not 175 validated routes. /analytics.js and /gtm.js are HTTP 404 lexical candidates, not functional dependencies. No new origin request needed.

34 adjacent-suffix map candidates: 18 HTTP 508, 1 HTTP 403, 1 HTTP 404, 14 skipped after CDN block. No declared or inline maps detected in fetched scope. 0 valid maps; existence elsewhere unknown. No repeat of blocked requests. No source body or third-party media imported.

## Lockfile
Artifact 16966207012 contains exact 63171-byte lockfile SHA-256 75e8ac182baeff2020a2ebdd4f5e6f5bc4755e7f1d0d2bf2a11edd338ac447ad, 123 package records. Import workflow verifies bytes, restores metadata from artifact 16966910461, filters the empty path in a separate derived inventory; the connector separately switches CI to npm ci. The preservation job writes only validated historical data and CI configuration; the locked checks job has read-only access and tests the committed SHA. No new origin requests.

## Acceptance
Historical local baseline PASS. Source maps, exact original runtime/modules, visual parity and API contracts HOLD. Final locked CI remains pending until observed. V2 not authorized. No deployment. See evidence/acceptance-v11.json.

## Preservation result
Run 49727682361 verified the files but the token was denied permission to modify CI workflow YAML. Corrected run 49727737899 successfully committed the exact lockfile and audit metadata at a3e267d865709264d76d7519572979cd0e636d7f; independent Git blob identity verified against both downloaded originals. The 13 external script references are outside the bounded retrieval scope, not confirmed fetches. Regular CI now uses npm ci. Locked-checks is pending as of this update.
