VÄNTAR PÅ BESLUT · inkorg-vakten pass 0.7.88 · SHA står i pull requesten (squash)
2026-12-06 17:46 UTC

## Beslut

1. Får mailboten använda `gmail.modify` (nytt OAuth-scope, CLAUDE.md §10) för att markera äldre EPA/A-traktortrådar som lästa? Förslag: ja, men bara genom en egen tjänsteklass som släpper `threads().modify` med `removeLabelIds=["UNREAD"]`. Lars ja till själva markeringen finns (L-20261206-1730-autostockholm-mailbot), scopet täcks inte av det.
2. Mätpasset på cirka 100 mejl: Lars fyller i uppmärkningsfilen (facit) i `scratchpad/Mailbot-jev-uppmarkning.csv` efter att `urval` körts av Lars. Skriptet vägrar mäta utan facit.

## Sammanfattning

- HEAD: main före passet 30b475d, passets ändring läggs på main som squash av PR.
- Taget in: `BESKED-Auto-Stockholm-oppet-i-mailboten-20261205-2020.md`, redan i klart/, kvittot uppdaterat.
- Beslutet L-20261205-2312 var sammanslaget i L-20261206-1711 (punkt 3 väntade), och Lars svarade sedan i L-20261206-1730: ja, bara EPA och A-traktor. Det står nu i `docs/backlogg.md` MB-3.
- Ingen kod ändrad. Skälet: markeringen kräver `gmail.modify`, som också kan skicka. Kod utan en credential att köra med vore död kod.
- Svit: kördes inte, bara ett dokument ändrat.
- Grind: ingen, dokument (CLAUDE.md §7).
- Deploy: ingen.
- Kräver Lars: scopet `gmail.modify` och facit till mätpasset (MB-3).

## Kräver Lars

Se Beslut ovan: scopet `gmail.modify` (MB-3) och facit till mätpasset.

## Lars önskemål

- MB-3: markera äldre EPA/A-traktortrådar som lästa, beslutat ja (L-20261206-1730), väntar på scope-beslut.
- MB-3: mätpass på cirka 100 mejl, bara läsning, väntar på Lars facit.

## Kartläggning

| Punkt | Läge |
|---|---|
| Markera äldre som lästa | beslutat ja, begränsat till EPA/A-traktor, scope-frågan öppen, byggplan i MB-3 |
| Mätpass 100 mejl | kan inte köras i passet: `data/` saknas i arbetsträdet, nyckel och facit saknas |
| Fler kategorier | oförändrat |
| Transportstyrelsen | oförändrat, avgjort mot |

## Relevanstabell

| Besked | Utfall |
|---|---|
| oppet-i-mailboten | FORTSATT-kvitto ersatt av VÄNTAR LARS (scope), MB-3 |

## Tidslogg

- 17:45 start, inkorgen läst, ett besked i kön
- 17:46 beslutsfilerna L-20261205-2312, L-20261206-1711 och L-20261206-1730 lästa
- 17:47 backlogg MB-3 skriven, rapport skriven

## Avvikelser

- Bash-vakten nekade ett kommando med `$`. Det skrevs om utan variabler.
- Passvakten skapade en andra kopia av plattformsbesked (`...-174548`) och varnade att `git pull` där misslyckades. Jag använde kopian `...-174527` från prompten.
- Standardkontrollen vid start visar fyra avvikelser, redan i backloggen sedan tidigare.

## Förbättringsförslag

- När ett besked sammanslås i en annan fråga bör beslutsfilen peka på den fråga som faktiskt gäller för repot (här L-20261206-1730), så att passet inte läser ett svar som inte svarar.
- Ett besked om "kör mätpasset" bör säga var skörden ligger, annars kan ett pass i ett arbetsträd aldrig köra det.
