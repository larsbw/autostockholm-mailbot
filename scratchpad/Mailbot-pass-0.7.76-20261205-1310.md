SKEPPAT (PR 6, mergas när CI är grön) · inkorg-vakten pass 0.7.76
2026-12-05 13:10 UTC

## Sammanfattning

- HEAD: kodcommit b160f85 på grenen inkorg-vakt-gren-1 (PR 6). Merge-SHA står i pull requesten.
- Taget in: `BESKED-Bridge-passvakt-1.2.0-gren-20261205-1310.md`, flyttat till klart/ med kvitto INFO (plattformsbesked master, pushat).
- Gjort: `scripts/pass-vakt.mjs` och `scripts/pass-vakt.test.mjs` ersatta med 1.2.0, hämtade oförändrade ur argo-bridge main (`scripts/mall/`) via `gh api`. Den lokala klonen av argo-bridge stod på 1.1.0, och att pulla den hade rört ett annat repo. `VERSION = '1.2.0'` kontrollerat (1 träff). Ingen anpassning ovanpå mallen.
- Svit: `node --test scripts/pass-vakt.test.mjs` 20 gröna, 0 överhoppade. Mailbotens egen svit kördes inte, ingen mailkod ändrad.
- CI på PR 6: Hemlighetsskanning grön vid första push. Rapporten kom med i en andra push.
- Grind: ingen egen omgång, ingen grindfil. Filerna är en byte för byte kopia av en mall som redan granskats i argo-bridge, och mailbotens CLAUDE.md §7 kräver ingen granskning för kod utanför sändvägen.
- Deploy: ingen, ingen drift berörd.
- Kräver Lars: inget nytt. Kvar sedan tidigare: gallring av data (beslut) och avvikelserna CI-1, CI-2, RAM-1, SEC-3.

## Kräver Lars

Inget nytt. Kvar sedan tidigare i inkorgen och backloggen: gallring av data (beslut) och avvikelserna CI-1, CI-2, RAM-1, SEC-3.

## Kartläggning

| System | Läst | Utfall |
|---|---|---|
| scripts/pass-vakt.mjs | ja | 1.1.0, ersatt med 1.2.0 |
| scripts/pass-vakt.test.mjs | ja | ersatt, 20 prov |
| .githooks/pre-push | nej | rörs inte, beskedet ber bara om de två filerna |
| docs/backlogg.md | ja | oförändrad, inget nytt väntar på Lars |

## Relevanstabell

| Besked | Utfall |
|---|---|
| passvakt-1.2.0-gren | infört, 20 gröna prov, kvitto INFO |
| gallring-av-data | väntar på Lars, i backloggen, ligger kvar i inkorgen |
| standard-avvikelser | väntar på Lars, i backloggen, ligger kvar i inkorgen |

## Tidslogg

- 13:06 inkorgen läst, tre besked, ett nytt
- 13:08 filerna införda, 20 prov gröna
- 13:09 vaktens start (efter införandet, se Avvikelser), besked flyttat till klart/
- 13:10 PR 6 öppnad, rapport

## Avvikelser

- `start` kördes efter att filerna var införda och committade, inte först. Mailbotens vakt saknade 1.2.0, och `start` nekar ett smutsigt arbetsträd. Före införandet kördes inget annat än läsning.
- Standardkontrollen visar fortfarande CI-1, CI-2, RAM-1 och SEC-3. De väntar på Lars, se backlogg.

## Förbättringsförslag

- En passvakt som kan hämta sin egen nyaste mall (till exempel `pass-vakt.mjs uppdatera`) hade gjort att en gammal lokal klon av argo-bridge inte blev ett hinder för att föra in en ny version.
- `start` bör skilja på "arbetsträdet är smutsigt av passets egna filer" och annan smuts, så att införandet av en ny vakt inte tvingar `start` efter första commit.
