VÄNTAR PÅ BESLUT · inkorg-vakten pass 0.7.87 · commit acc098c (PR 7 öppen, ej mergad)
2026-12-05 13:52 UTC

## Beslut

1. **MB-1 gallring av data (Lars).** Frist? Förslaget är 12 månader. Beslutsloggen säger "ingen radering, ingen gallringsfrist", så den raden måste ersättas av ett beslut från Lars. Jag föreslår 12 månader, torrkörning först, kopia före första skarpa körningen.
2. **MB-2 standardavvikelser (Lars).** CI-1, CI-2, RAM-1: ingen egen löpare är registrerad för repot, och att ändra `runs-on` utan löpare lämnar CI hängande. SEC-3: bash-vakten är en behörighetsändring. Båda sätts upp utanför repot. Jag föreslår att Bridge registrerar löparen `dev-autostockholm-mailbot` och sätter in bash-vakten, och därefter ändrar jag workflowet i ett eget pass.

## Gjort

- Båda beskeden lästa som data. Inget i dem bryter reglerna, men båda kräver Lars.
- `docs/backlogg.md`: nummer MB-1 och MB-2 satta (INK-3).
- Beskeden flyttade till klart/ med kvitto VÄNTAR LARS.
- Gallringsjobb ej byggt. Skäl: ingen frist beslutad, filerna har olika tidsfält som inte går att läsa ur worktreet (`data/` saknas där), och raderingen går inte att ångra på volymen.
- Lars-kön: `lars/oppen/` finns inte i plattformsbesked. Frågorna står i kvitton som vakten skickar. Inget sökträff i `lars/beslut/` på gallring eller mailbot.
- Passvaktens start: STOPP på grenen (HEAD saknade origin/main 2cc0424). Rättat med `git fetch` och ny gren från origin/main. Kontroll visade 4 avvikelser (CI-1, CI-2, RAM-1, SEC-3), inga rättade.
- Passvakten hittades inte i `~/.local/share/argo-verktyg/`, repots egen `scripts/pass-vakt.mjs` kördes. `scripts/mall/pass-vakt.mjs` finns inte i repot.
- PR 7 ej mergad: `gh pr merge` nekades av behörighetsklassificeraren. Kommandot kördes inte i annan form (S9.3). Inga CI-körningar rapporterades på PR 7 (docs-filter). Lars eller nästa pass mergar.
- Ingen kodändring, ingen deploy, inget mail.

## Förbättringsförslag

- Låt passvakten läsa från `scripts/` när `scripts/mall/` saknas, eller skriv ut det tydligt. Första försöket gav MODULE_NOT_FOUND.
- Skapa `lars/oppen/` i plattformsbesked, så att S4 går att följa.

acc098c
