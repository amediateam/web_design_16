# OWNER V1.0 — baseline and evidence ledger

Origin: https://www.owner.com/. Web preview inspected 2026-12-16. Local curl failed DNS resolution (exit 6). robots.txt and sitemap.xml unavailable via web preview; this is not an origin HTTP status. Eight URLs were readable via web preview, not raw HTTP verified. Webflow-hosted image CDN observed in homepage and pricing; Webflow runtime, React, Vite and original router unconfirmed. No original chunk or map was downloaded in the local environment.

## Reconstruction decisions
React + Vite is the target requested in the detailed brief; this is a clean-room prototype, not original source, and the earlier Next.js preference is deferred pending framework evidence. React Router and lazy components are new architectural choices. No exact styling, original media, testimonials, analytics scripts, backend, secrets or original API traffic. The app is marked non-affiliated and noindex. No public deployment. Do not import proprietary sources or media without rights verification.

## Observed UI to new modules (not a bundle map)
- Shared navigation/footer -> src/components/layout/{Header,Footer}.jsx
- Home restaurant lookup -> src/components/home/RestaurantSearch.jsx; services/restaurants.js (explicit offline placeholder)
- Home feature categories -> src/components/home/FeatureTabs.jsx (inferred interaction)
- Currency choice -> src/pages/Pricing.jsx (inferred local state, no live prices)
- Other observed routes -> src/pages/Info.jsx and Demo.jsx (placeholder)
- Route registry -> src/config/routes.js; src/App.jsx
- Local menu state -> src/hooks/useDisclosure.js
- Input normalization -> src/utils/text.js
- Visual tokens -> src/styles/global.css (new design, parity HOLD)

## Acceptance
Observed public information architecture: partial. Original source maps, original module names/dependency graph, lazy loading, exact UI states, APIs, CSS/animations, content completeness, lockfile and visual parity remain HOLD. Unit and browser tests are planned until actual CI logs exist. Audit workflow is bounded, read-only, does not evade origin blocks, and publishes only metadata. No claims of passing tests or original source recovered.
