# OWNER V1.8 — Production Hardening & Performance Laboratory

Base 4a89d58c56835330673be3bd29386d88d05d4797. Prior CI 49740397733, 49740992051 and 49741506625 succeeded. Both V1.7 archives independently verified SHA-256/CRC, 41 behavior files, 113 V1.6, 54 V1.5, 16 historical registers, lockfile byte-identical, embedded reports 149 expected each. No origin requests.

## Scope
32 new browser tests planned: 11 CSP denial probes + preview header inventory, 16 performance groups with five fresh Chromium contexts each (80 measurements), two chunk lifecycle and two DOM/listener lifecycle tests. Browser interception prevents external traffic, disables HTTP cache; synthetic probe names are loopback or example.invalid. CSP event and request observation is not a full penetration test. Performance is unthrottled loopback; LCP candidate is last observed in a 250ms post-ready window, not field LCP. Heap and CDP DOM counters after forced GC are recorded, not proof of absence of leaks. Only explicit window keydown listener and live DOM invariants are gated. Bundle inventory includes hashes and offline gzip/brotli estimates, no original graph inference. Production hosting headers/TLS and dependency advisory audit remain HOLD. Existing app/tests/lockfile and baselines unchanged. CI pending.

## Initial CI correction
Run 49742346475 job 153233755069 failed at the new static HTML assertion before browser tests. Actual production CSP was emitted with numeric HTML entities for apostrophes. Decode the attribute representation before asserting the same policy; no application or CSP modification, no gate relaxation.
