# Faktiskt genomförd validering – utvecklingspaketet

- 36 scen-fixtures validerade mot Draft 2020-12 JSON Schema; 108 klicksteg. Objekt-ID och steg-ID unika per scen, patches och animationstargets refererar befintliga objekt. Alla JSON-filer parseade.
- 40 effektdefinitioner, 8 teman, 8 övergångar. Effekterna är specifikationer, inte implementerade eller funktionstestade i befintliga Next.js-appen.
- 6 SVG-modeller XML-parseade. 12 PNG-designreferenser renderade från prototypen i Chromium, 2160 × 1500 px, filer kontrollerade.
- Prototypen testad genom Playwright set_content: alla 12 vyer renderas, rubrikredigering i minnet, klick framåt/bakåt, bildsortering och lokal versionsskapande i minnet. Mobil publikvy renderades. Inga JavaScript pageerrors under test.
- Chromium blockerade navigering till lokal HTTP och file URL i testmiljön (ERR_BLOCKED_BY_ADMINISTRATOR). Beständig localStorage, synk mellan flikar, nedladdning och extern publicering verifierades inte. Prototypen är inte en driftsatt app; den har inte riktig PPTX-export, molnlagring eller internet-live.
- Original HTML jämförd byte för byte med uppladdad fil; slide-index med 51 poster. Tidigare extraherade payload/inventory medföljer; konvertering till nya scener är inte utförd.
- SQL är additiva granskningsförslag; inte körda mot PostgreSQL/Supabase. Befintliga legacy-policyer måste granskas separat. Inga ändringar i GitHub, Vercel eller Supabase.
- Referenstest i Playwright för produkten är ett startunderlag, inte ett godkänt testresultat. PowerPoint måste kontrolleras i verklig Microsoft PowerPoint.
