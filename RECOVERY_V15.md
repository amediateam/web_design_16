# OWNER V1.5 — Local Design System & Visual Laboratory

Base f7652237525174fa9354cdfaf0f2310f8be30415. No original-site requests. Prior CI 49732347849 and closing CI 49732619521 succeeded. Artifact 16968751683 verified SHA-256, CRC, 16 historical evidence blob matches, lock SHA-256 and 44 expected browser tests. Existing app and tests unchanged.

## Scope
Static design tokens and component selector inventory, computed typography/styles/geometry for 8 routes x 3 viewport profiles, local screenshot baseline with repeated captures, limited accessibility observations, motion readiness, keyboard and breakpoint checks. All observations pertain only to independent local implementation. No WCAG certification, original visual/motion parity or original API inferred. Baseline calibration must be followed by a pinned cross-run comparison. CI pending.

## Calibration
Run 49733006864: 86/86 tests, 24 full-page PNGs, 24 exact within-run repeat hashes, 323 geometry records, 135 typography records, 294 small-target observations (not WCAG violations), zero active animations in 24 reduced-motion captures, no horizontal overflow. Artifact 16969187518 downloaded, SHA-256 and CRC verified, 24 PNG hashes independently verified, 70 expected browser tests, 16 historical evidence blobs and lockfile match. Detailed observed registers and PNGs are in the artifact under visual-v15/. Pin manifest from that archive; cross-run regression pending.

Regression attempt 49733370332 failed before browser tests because unrelated Microsoft apt feed returned HTTP 403. Pin Ubuntu 26.04 (calibration OS) and disable only dedicated Microsoft apt feeds on ephemeral CI runner; retain full Chromium dependency installation and exact screenshot gates. Five measured register hashes also pinned. No test thresholds relaxed.
