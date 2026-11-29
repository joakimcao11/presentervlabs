# Testplan
Kör befintliga npm scripts i presenter/ först; lägg till unit, integration, Playwright och DB/RLS tester. Rapportera commit, env, tid, browser, testresultat, blockerare, screenshots.
| Område | Testfall |
|---|---|
| Auth | Google redirect, e-post, logout, expired session, anon join, cross-user forbidden |
| Lagring | create/edit/save/reload, B enhet, CAS conflict, offline queue, deleted restore, media URLs |
| Security | direct anon DB calls, forged caller, IDOR, rate limit, private snapshot, token revoke/expiry, unsafe import |
| Scen | alla 36 fixtures och alla klicksteg, 8 themes, 40 effekter, backwards, reduced motion, random jumps |
| Live | två browser contexts, actual devices, late join, reorder/duplicate/gap, disconnect, host-only, ending |
| Export | 3 PPTX modes, ZIP/XML/relationships, actual PowerPoint, PDF count, offline HTML, JSON roundtrip |
| Publik | poll opens/closes, vote dedup, moderation, CSV formula escaping, retention |
| Migration | 51 slides with mapping report, notes/source preservation, compare 10 priority scenes |
| UX | 1600×900, 1366×768, phone, keyboard, clicker, screen reader labels, contrast, focus |
| Performance | 100+ slides, preload, large media, p95 step/live, CPU/memory, no regressions |

Granska varje slutläge med screenshots, kontaktkarta, overflow, textstorlek, contrast, asset loading och console errors. Mellanlägen för representativa animationer. Ingen status passed utan faktiskt test.
