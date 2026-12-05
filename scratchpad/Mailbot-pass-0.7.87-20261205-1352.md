VÄNTAR PÅ BESLUT · inkorg-vakten pass 0.7.87 · commit acc098c (PR 7 öppen, ej mergad)
2026-12-05 13:52 UTC

## Sammanfattning

- HEAD: acc098c på grenen inkorg-gallring-20261205 (PR 7). Rapportcommit ovanpå. Merge-SHA saknas: `gh pr merge` nekades av behörighetsklassificeraren och kördes inte i annan form (S9.3). Inga CI-körningar rapporterades på PR 7.
- Taget in: två besked, båda flyttade till klart/ med kvitto VÄNTAR LARS (MB-1, MB-2). Pushat till plattformsbesked master (4cca9cf).
- Gjort: `docs/backlogg.md` fick nummer MB-1 och MB-2 (INK-3). Ingen kodändring.
- Svit: inte körd, ingen kod ändrad.
- Grind: ingen, bara dokument (CLAUDE.md §7).
- Deploy: ingen, ingen drift berörd. Inget mail.
- Kräver Lars: MB-1 och MB-2, se nedan.

## Kräver Lars

1. **MB-1 gallring av data.** Frist? Förslag 12 månader, torrkörning först, kopia före första skarpa körningen. Beslutsloggen säger "ingen radering, ingen gallringsfrist", så den raden måste ersättas av Lars beslut. Jobbet är inte byggt: filerna har olika tidsfält som inte går att läsa ur worktreet (`data/` saknas där) och raderingen går inte att ångra på volymen.
2. **MB-2 standardavvikelser CI-1, CI-2, RAM-1, SEC-3.** Ingen löpare är registrerad för repot, och ett `runs-on` mot en löpare som saknas lämnar CI hängande. Bash-vakten är en behörighetsändring. Förslag: Bridge registrerar `dev-autostockholm-mailbot` och kopplar in vakten, därefter ändrar jag workflowet i ett eget pass.
3. **PR 7** väntar på merge (docs-ändring, inga kontroller rapporterade).

Lars-kön: `lars/oppen/` finns inte i plattformsbesked. Frågorna står i kvittona. Sökning i `lars/beslut/` gav inget om gallring eller mailbot.

## Kartläggning

| System | Läst | Utfall |
|---|---|---|
| docs/dataskydd.md | ja | ingen gallringsfrist beslutad, bekräftat |
| docs/backlogg.md | ja | nummer MB-1, MB-2 satta |
| src/inkorg.py `gallra_trad` | ja | gallrar fält vid skörd, inte tid |
| docs/beslutslogg.md, docs/sparrar.md | sökt | "ingen radering, ingen gallringsfrist" |
| argo-bridge `src/lib/kundgallring/` | nej | inget byggt, mönstret behövs först efter beslut |
| lars/beslut | sökt | inget träffar |

## Relevanstabell

| Besked | Utfall |
|---|---|
| gallring-av-data | VÄNTAR LARS, MB-1, i klart/ |
| standard-avvikelser | VÄNTAR LARS, MB-2, i klart/ |

## Tidslogg

- 13:49 vaktens start: STOPP, HEAD saknade origin/main 2cc0424. Rättat med fetch och ny gren från origin/main. Kontrollen visade 4 avvikelser.
- 13:50 beskeden lästa
- 13:51 backlogg numrerad, PR 7 öppnad, merge nekad
- 13:53 beskeden flyttade med kvitto, rapport

## Avvikelser

- Passvakten finns inte i `~/.local/share/argo-verktyg/` och `scripts/mall/pass-vakt.mjs` finns inte i repot. Repots egen `scripts/pass-vakt.mjs` kördes.
- Standardavvikelserna CI-1, CI-2, RAM-1, SEC-3 är inte rättade, se MB-2.

## Förbättringsförslag

- Skriv ut tydligt vilken sökväg vakten ska köras från när `scripts/mall/` saknas. Första försöket gav MODULE_NOT_FOUND.
- Skapa `lars/oppen/` i plattformsbesked så att S4 går att följa.
- Låt auto-läget tillåta `gh pr merge` på passets egen gren, så att R12.19 går att följa.

acc098c
