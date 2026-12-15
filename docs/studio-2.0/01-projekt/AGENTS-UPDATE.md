# Förslag till tillägg i befintlig AGENTS.md (slå ihop, ersätt inte)
* Kontrollera befintligt repo och återanvänd Stage registry. Arbetsgång: planera → bygga → granska. En tanke per klick; huvudspåret får aldrig bero på hover, mus eller timer.
* Varje ny form: schema, registry, renderer, editor, export-fallback, read-view, fixture, tests, dokumentation. Stable IDs, deterministiska steg, themes tokens.
* Innehåll skapas som validerad data; aldrig obetrodd kod. Spara via repository-abstraktion med revisionskontroll, inte fs i serverless. AI-import visas som diff och kräver användarens godkännande.
* Privata notes och dolda reserver får inte ingå i public snapshot utan val. Anonym publik är session-scoped, aldrig ägare. Ingen service role i browser.
* Testa framåt, bakåt, late join, offline/reconnect, reduced motion, exporter och dataåtkomst. Säg vilka tester som faktiskt kördes.
* Skriv inte över licens, originalmaterial, produktionsdata eller befintliga användarval. Inga produktionsmigreringar, pushar eller promotions utan uttrycklig begäran.
