# Acceptanskriterier (ej testresultat)
| ID | Givet / när / då |
|---|---|
| C01 | Ägare A skapar projekt, sparar och loggar in på B → samma sparade innehåll och medier. |
| C02 | Två enheter sparar samma revision → en lyckas, andra ser konflikt, båda ändringar kan räddas. |
| C03 | Nät bryts vid ändring → lokal pending-status, återanslutning sparar eller visar konflikt. |
| C04 | Annan användare frågar efter privat ID/storage → 403/404 utan metadata. |
| C05 | Klicka 0→N→0, byt tema, reload → samma slutstate och rätt step. |
| C06 | Föreläsaren klickar framåt → publik följer både slide och step; endast host kan styra. |
| C07 | Deltagare ansluter sent, tappar nät, får gamla/dubbla meddelanden → senaste snapshot; ingen regression. |
| C08 | Session avslutas/återkallas → gamla länkar och mediaåtkomst upphör inom dokumenterad TTL. |
| C09 | Exportera 3 PPTX-lägen → giltig fil, korrekt antal, läsbara svenska tecken, notes valbart, fallback rapporterad. |
| C10 | Publicera → snapshot ändras inte när utkast ändras, privata notes/reserver saknas i nätverkspayload. |
| C11 | Importera 51 originalbilder → rapport 51 rader, okända typer bevaras, källor/notes kvar. |
| C12 | Offline-HTML → inga nätverksanrop för lokala resurser, alla klick och teman fungerar. |
| C13 | 100+ bilder → virtualiserad navigator, mät första laddning och klicklatens; mål p95 <100 ms lokalt efter preload. |
| C14 | Två enheter på stabilt nät → mät live p95 <500 ms efter serverack som mål, rapportera miljö och faktiskt resultat. |
| C15 | Reduced motion → samma slutstate, inga långa animeringar; tab navigation fungerar. |
| C16 | Avbruten inspelning/nekad mikrofon → begripligt fel, ingen falsk inspelning. |
