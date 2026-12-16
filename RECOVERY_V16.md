# OWNER V1.6 — Accessibility & Regional Visual Regression Laboratory

Base 1725cb0dc843cc2017a5519daec7002cdc9abe64; historical CI 49733006864, 49733539920 and closing CI 49733785187 succeeded. Local inspection of both prior ZIPs verified archive SHA-256/CRC and all 54 files under visual-v15 byte-identical. 270 small links have no conflicts by historical rectangle-spacing calculation; 24 offscreen skip links excluded separately. No unconditional target expansion justified. Existing code, tests, lockfile and baselines unchanged. No origin requests.

## Laboratory
46 additional browser tests: 24 contrast/reduced-motion cases, 14 state pairs (tabs/currency/lookup/focus/expanded menu), 8 stress routes at five widths. Capture full pages and a protected region; compare protected regions by decoded RGB and require zero changed pixels. Historical 24 full-page PNGs rechecked against archived bytes. Contrast handles solid background text only; unresolved cases explicitly retained. Keyboard focus and roving tabs tested. No original parity claim; no WCAG certification. Final evidence pending CI; any confirmed defect requires a separate candidate and acceptance, not overwriting baseline.
