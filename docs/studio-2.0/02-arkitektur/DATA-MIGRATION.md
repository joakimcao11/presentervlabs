# Migration utan dataförlust
1. Inventera nuvarande schema, storage, policies och filer med read-only access. Exportera backup; testa restore i staging. Identifiera lokala MDX, biblioteksordning, notes, dolda bilder, tillgångar och befintliga publiksessioner.
2. Lägg till studio_ tabeller i nya numrerade migrationer, kontrollera namnkonflikter. Kör RLS negativa test direkt. För legacy sessions: dokumentera gamla anon-policyer, stäng breda rättigheter genom separat migrering efter att nya sessioner fungerar; flytta inte gamla publiksvar utan rättsligt/operativt behov.
3. Importera betrodda repo-MDX med allowlist parser, stabila IDs, referenser till privata assets och validerad JSON. Rapportera varje okänt fält. Batch idempotent per source hash; spara original och counts. Bevara lokalt desktopflöde.
4. Publicera via server-side allowlist public projection och token digest. Kontrollera publikversionens innehåll visuellt och i nätverk. Migrera inte notes till offentlig tabell.
5. Preview med staging. Återställ genom feature flag tillbaka till legacy, behåll ny data; destruktiv rollback kräver separat godkännande. Dokumentera schemaVersion, revisionskontroll, backup och export.
