# Etapper och leveransgrindar
| Etapp | Leverans | Grind före nästa |
|---|---|---|
| 0 | Inventering, backup, branch, baslinjetest | befintliga funktioner dokumenterade |
| 1 | Auth, privat DB/Storage, autosave, revisionskonflikter | andra enheten ser sparad version; isolering A/B |
| 2 | Bibliotek, Stage-adapter, 12 första mallar, redigering | roundtrip, 10 representativa scener, clicker |
| 3 | Live, host, deltagare, snapshot, realtime | sen anslutning, reconnect, obehörig host nekas |
| 4 | PPTX tre lägen, exportkvalitet | .pptx öppnas i PowerPoint; rapport |
| 5 | Resterande mallar, 40 effekter, publikaktivitet | fixtures, granskning alla steg, moderering |
| 6 | Publicering, HTML/PDF/ZIP, inspelning | public snapshot utan notes, offline och replay |
| 7 | Min studentresa full migration + preview | 51/51 inventerade, inga tysta bortfall, manuell QA |

Prioritera vertikal kärna inom etapp 1–4. Staging, feature flags och reversibel migration. Bevara gamla routes som legacy tills parity. Produktionsrelease först efter godkännande.
