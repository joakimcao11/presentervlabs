# Implementationsstatus

Arbetsgren: `studio-2/cloud-live-export` från `origin/main` (`3548ef0`).

## Baslinje 2026-11-29

- `npm ci`, `npm run build` och `npm run check:mdx` passerade.
- `npm run lint` gav 83 fel och 91 varningar i den befintliga koden före ändringar.
- Befintlig webbversion läser MDX från repo och är skrivskyddad på Vercel.
- Befintliga `sessions`, `audience_questions`, `interactions` och `interaction_responses` har breda `anon`-policyer. Nya studio-tabeller ska inte använda dem.
- Befintliga Stage-komponenter, MDX-editor och lokalt bibliotek är orörda. Nya Studio-scener använder ännu en separat JSON-renderare. PptxGenJS och QR-biblioteket återanvänds.

## Implementerat på grenen

- Separat Studio 2.0-vy och länk från befintligt bibliotek; gamla flöden finns kvar.
- E-postlänk via Supabase Auth, verifiering av access token i varje Studio-API och service roll endast på servern.
- Privata `studio_`-tabeller med RLS, versioner, sessioner och separat publikmedlemskap i en additiv migration. Migrationen är tillämpad endast i det separata Supabase-stagingprojektet `Presenter Studio 2`.
- Projektlista, skapa, hämta och revisionssäker autosparning. SQL-funktionen sparar utkast och versionspost i samma transaktion.
- Lokal återställningskopia vid nätfel eller konflikt. Konflikt ger HTTP 409 och kräver aktivt val före eventuell överskrivning.
- 17 fungerande pedagogiska scenmallar från paketet, scenrendering, manus och klickstyrd visning. Nya klicktankar kan läggas till i redigeraren.
- Livesession med fryst presentationsversion, sexsiffrig kod, privat föreläsarvy med manus och QR, publikvy med Realtime samt autentiserad polling som reserv. Felaktiga kodförsök begränsas per användare.
- PPTX-export i tre lägen: redigerbara native objekt, ett bildblad per klicksteg samt SVG-baserat visuellt läge. Office-filerna skapas från sparad molnversion. Föreläsarmanus är ett aktivt tillval och utelämnas som standard.

## Verifierat lokalt

- `npm run build` passerade efter Studio-integrationen.
- Riktad ESLint för nya filer passerade.
- `npm run test:studio` validerade 17 mallar, deterministiska klicksteg, publikpayload utan interna fält samt Office ZIP/XML för alla tre PPTX-lägen inklusive manus av/på.
- `npm run check:mdx` och `npm run test:bibliotek` passerade; 22 befintliga bibliotekstester är gröna.
- Lokal webbläsargranskning visade Studio-inloggningssidan och fungerande länk från det gamla biblioteket.
- Vercel Preview för `7982b85` blev READY efter att Vercels tracing root och Turbopacks rot skilts åt. `/` och `/studio-cloud` gav HTTP 200; `/api/studio/projects` gav avsiktligt HTTP 503 med funktionsflaggan av.
- Stagingprojektet `jrfijnmejdnzgarglans` fick migreringen utan SQL-fel. En separat kontroll visade sju `studio_`-tabeller, RLS på samtliga, båda centrala RPC-funktionerna och `studio_live_sessions` i Realtime-publiceringen. Inga produktionstabeller ändrades.
- Supabase Auth har nu Preview-grenens fasta URL som Site URL och tre tillåtna redirect-URL:er: den fasta grenadressen, den tidigare deploymentadressen och localhost för utveckling.
- Anonym gästinloggning är aktiverad endast i staging efter föreläsarens uttryckliga bekräftelse.
- Vercel har nu de fem nödvändiga variabelnamnen enbart för Preview-grenen `studio-2/cloud-live-export`. `NEXT_PUBLIC_SUPABASE_URL` har kontrollerats mot stagingprojektets URL. Variablernas hemliga värden har inte lästs. En bred Preview-dubblett av service-nyckeln togs bort efter föreläsarens bekräftelse.
- Supabases nya `sb_publishable_` och `sb_secret_` värden fungerar enligt Supabases dokumentation med `createClient` även när appens befintliga miljövariabelnamn slutar på `ANON_KEY` respektive `SERVICE_ROLE_KEY`. Preview har verifierat både anonym Auth och serverns databasåtkomst vid ett avsiktligt felaktigt försök att ansluta till livekod.
- Publiksnapshoten filtrerar nu bort dolda/reserverade bilder och projekterar enbart avsedda fält. Testet kontrollerar att manus och extra intern metadata inte exponeras.
- Ändring av enbart presentationens titel utlöser nu autosparning, även när sceninnehållet är oförändrat.
- Vercel Preview `dpl_7vD5g9xk4kyqXaY1nomnScTMAHMi` är READY med grenens miljövariabler. `/studio-cloud` laddas utan konfigurationsfel. Ett felaktigt livekodsförsök visade korrekt felmeddelande och registrerades i stagingtabellen `studio_join_attempts`.
- Den 13 december 2026 var Supabase-staging pausat på grund av gränsen två aktiva gratisprojekt. Efter föreläsarens uttryckliga begäran pausades `supabase-rose-lighthouse` och `Presenter Studio 2` återaktiverades. Dashboarden visade därefter `Healthy`. Preview bekräftade att inloggningslänken skickades till föreläsarens valda adress; föreläsaren har bekräftat att inloggningen fungerar.
- `npm run test:studio` och `npx tsc --noEmit` passerade igen den 13 december 2026.
- Lösenordsinloggning har lagts till i Studio 2.0 med Supabase Auth. En inloggad användare kan välja eller byta lösenord; en utloggad användare kan begära en återställningslänk. Lösenordet hanteras i webbläsaren av Supabase Auth och ska skrivas in av användaren själv. TypeScript, riktad ESLint och Studio-tester passerade efter ändringen.

## Inte verifierat ännu

- Molnsparning, konflikt mellan två datorer, livesynk och publikåtkomst är ännu inte genomtestade i en inloggad Preview-session. E-postlänk har skickats och föreläsaren har bekräftat inloggningen, men testagentens separata webbläsarsession är ännu inte inloggad.
- Lösenordsflödet behöver byggas i Preview och provas av kontoinnehavaren genom att själv välja lösenord och logga in på nytt. En ny mejllänk begränsades tillfälligt av Supabases mejlkvot; använd den redan inloggade sessionen eller vänta tills kvoten återställs.
- Ingen produktionsdatabas eller produktionsdeployment har ändrats.
- PPTX har paketverifierats men inte öppnats visuellt i Microsoft PowerPoint. SVG-läget kan skilja sig mellan Office-versioner.
- Nya Studio-scener stöder fyra objektstyper. Övriga 19 mallar, avancerad animationskatalog, återanvändning av befintlig Stage-adapter, media, publicering, inspelning och Min studentresa-överföring återstår.
- Mobil layout, prestanda och tillgänglighet behöver full flödestestning med stagingdata.

## Externa inställningar för Preview

1. `Presenter Studio 2` är separat från produktion och har fått `0004_studio_core.sql`. Kör inte gamla migrationer på nytt.
2. E-postinloggning, anonym gästinloggning och de nödvändiga redirect-URL:erna är aktiva endast i staging.
3. `NEXT_PUBLIC_SUPABASE_ANON_KEY` och `SUPABASE_SERVICE_ROLE_KEY` finns nu enbart på Preview-grenen `studio-2/cloud-live-export`. Service-nyckeln är server-only; agenten läser inga nyckelvärden. Övriga tre variabler finns på samma gren.
4. Preview är ombyggd med grenens variabler. Kör verkliga tester med två konton och två enheter, inklusive negativ åtkomstkontroll, innan produktionsinställningar ändras. Stagingprojektet måste hållas aktivt för dessa tester; `supabase-rose-lighthouse` är pausat enligt föreläsarens begäran.

## Preview och granskning

- Gren: `studio-2/cloud-live-export`, senaste verifierade Preview-deployment byggdes från `54c2287`.
- Draft-PR: https://github.com/joakimcao11/presentervlabs/pull/1
- Vercel Preview, fast grenadress: https://presentervlabs-git-studio-2-cloud-li-84d825-joakimcaos-projects.vercel.app/studio-cloud
- PR ska förbli draft tills acceptanskriterierna är testade.
