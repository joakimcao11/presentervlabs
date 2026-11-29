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
- Privata `studio_`-tabeller med RLS, versioner, sessioner och separat publikmedlemskap i en additiv migration. Migrationen är **inte tillämpad**.
- Projektlista, skapa, hämta och revisionssäker autosparning. SQL-funktionen sparar utkast och versionspost i samma transaktion.
- Lokal återställningskopia vid nätfel eller konflikt. Konflikt ger HTTP 409 och kräver aktivt val före eventuell överskrivning.
- 17 fungerande pedagogiska scenmallar från paketet, scenrendering, manus och klickstyrd visning. Nya klicktankar kan läggas till i redigeraren.
- Livesession med fryst presentationsversion, sexsiffrig kod, privat föreläsarvy med manus och QR, publikvy med Realtime samt autentiserad polling som reserv. Felaktiga kodförsök begränsas per användare.
- PPTX-export i tre lägen: redigerbara native objekt, ett bildblad per klicksteg samt SVG-baserat visuellt läge. Office-filerna skapas från sparad molnversion.

## Verifierat lokalt

- `npm run build` passerade efter Studio-integrationen.
- Riktad ESLint för nya filer passerade.
- `npm run test:studio` validerade 17 mallar, deterministiska klicksteg och Office ZIP/XML för alla tre PPTX-lägen.
- Lokal webbläsargranskning visade Studio-inloggningssidan och fungerande länk från det gamla biblioteket.

## Inte verifierat ännu

- Ingen Supabase-stagingdatabas är ansluten. Därför är inte inloggning, molnsparning, konflikt mellan två datorer, livesynk eller publikåtkomst genomtestade.
- SQL-migrationen är inte körd mot staging. Ingen produktionsdatabas eller produktionsdeployment har ändrats.
- PPTX har paketverifierats men inte öppnats visuellt i Microsoft PowerPoint. SVG-läget kan skilja sig mellan Office-versioner.
- Nya Studio-scener stöder fyra objektstyper. Övriga 19 mallar, avancerad animationskatalog, återanvändning av befintlig Stage-adapter, media, publicering, inspelning och Min studentresa-överföring återstår.
- Mobil layout, prestanda och tillgänglighet behöver full flödestestning med stagingdata.

## Externa inställningar för Preview

1. Skapa ett separat Supabase-stagingprojekt. Kontoinloggning i Supabase Dashboard kräver användarens interaktiva steg.
2. Kör `presenter/supabase/migrations/0004_studio_core.sql` endast mot staging efter SQL-granskning. Kör inte gamla migrationer på nytt.
3. Aktivera e-postinloggning och anonym gästinloggning i staging. Tillåt Preview-URL och `/studio-cloud` som redirect.
4. Lägg `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STUDIO_FEATURE_CLOUD=true` och `STUDIO_FEATURE_LIVE=true` endast för Vercel Preview. Service roll-nyckeln får aldrig vara publik.
5. Kör verkliga tester med två konton och två enheter, inklusive negativ åtkomstkontroll, innan produktionsinställningar ändras.

Preview-URL, commit/PR och resultat från staging fylls på när kontot är anslutet.
