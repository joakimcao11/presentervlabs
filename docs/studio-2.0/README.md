# Vägledarlabbet – Presentation Studio 2.0
**Utvecklingspaket för befintligt projekt** · 2026-11-29

Målrepo: https://github.com/joakimcao11/presentervlabs · Produktion: https://presentervlabs.vercel.app/

## Börja här
1. Packa upp denna mapp under `docs/studio-2.0/` i ditt befintliga Git-repo. Skriv inte över befintlig AGENTS.md eller migreringar.
2. Öppna repo i Codex och klistra in `CODEX-MASTER-PROMPT.md`. Låt Codex läsa befintlig AGENTS.md och `01-projekt/AGENTS-UPDATE.md`.
3. Börja med inventering, separat branch och staging/preview. Kör SQL först efter granskning i en separat Supabase-miljö. Inga hemligheter i detta paket.
4. Öppna `03-design/INTERACTIVE-PROTOTYPE.html` direkt i Chrome/Edge. För fliksynk: kör `python -m http.server 8000` i mappen 03-design och öppna `http://localhost:8000/INTERACTIVE-PROTOTYPE.html` i två flikar. Prototypen är lokal: den demonstrerar navigation, lokal sparning, scensteg, teman, exportinställningar och synk mellan flikar på samma origin när webbläsaren tillåter det. Den har inte riktig molnlagring, PPTX-generering eller internet-live. För verklig funktion följer Codex kontrakten.

## Underlag och status
* Repoinspektion i föregående steg: `README.md`, `presenter/package.json`, `presenter/supabase/README.md`, `.env.example` och `AGENTS.md` visade Next.js 16.2.4, React 19.2.4, framer-motion, Three.js, MDX, Supabase, PptxGenJS, jsPDF, QR och Electron. README beskrev öppna anon-policyer i befintligt publikläge. Dessa uppgifter ska verifieras mot aktuell branch; funktioner i produktion är inte verifierade.
* `02-arkitektur/` innehåller additiva SQL-förslag med prefix studio_, inte en driftsatt eller verifierad databas. Befintliga sessions måste säkras i separat granskad migrering; gamla policyer får inte lämnas öppna.
* `04-scen/` och `07-mallar/` innehåller kontrakt, 40 effektdefinitioner, 36 exempelprojekt och åtta teman. Mallar är konkreta data-fixtures, inte redan integrerade React-komponenter.
* `03-design/referenser/` innehåller tolv designvyer; `07-mallar/svg/` innehåller separata redigerbara SVG-modeller.
* `import/` innehåller original-HTML och extraherad data från tidigare paket. Originalet jämfördes byte för byte med uppladdad fil. Importera via typade adaptrar, aldrig genom att exekvera HTML som betrodd kod.
* `08-test/` innehåller testplan och referenstest för Playwright som måste anslutas till verkliga appen. `VALIDATION.md` anger vad som faktiskt testats i detta paket.

Licens: befintlig Presenter-kod MIT (Joel Rangsjö); bevara LICENSE och tredjepartsnotiser i repot. Exempelmaterial kan ha annan licens. Inga externa programkällor kopieras i detta paket. Designskisser, mallar och exempel är nya underlag; kontrollera rättigheter för användarens material före publicering.
