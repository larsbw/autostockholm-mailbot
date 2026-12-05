VÄNTAR PÅ BESLUT (PR 10 mergad) · inkorg-vakten pass 0.7.87
2026-12-05 23:12 UTC

## Sammanfattning

- HEAD: merge-SHA 86c6fa9ab42e4f5467c766bd662ee65b19b10d68 på main (PR 10, squash).
- Taget in: `BESKED-Auto-Stockholm-oppet-i-mailboten-20261205-2020.md`, flyttat till klart/ med kvitto VÄNTAR LARS och MB-3 (plattformsbesked master, commit a952c82, pushat).
- Gjort: de fyra punkterna kontrollerade mot repot och förda in som MB-3 i `docs/backlogg.md`. Ingen kod ändrad.
- Svit: kördes inte, bara ett dokument ändrat.
- CI på PR 10: inga kontroller rapporterades, mergeStateStatus CLEAN.
- Grind: ingen, dokument kräver ingen granskning (CLAUDE.md §7).
- Deploy: ingen, ingen drift berörd.
- Kräver Lars: MB-3, punkt 1 till 3 (se nedan).

## Kräver Lars

MB-3 i `docs/backlogg.md`: regnr-filtret (markera äldre trådar som lästa), Jev-provpass på cirka 100 riktiga mejl (bara mätning), och vilken kategori som kommer efter A-traktor. Föreslagna standardval: ja till de två första, ingen inkoppling av Jev, ingen kategori flyttas.

## Lars önskemål

- MB-3: regnr-filtret, markera äldre trådar som lästa (headlessauto S-MAILBOT punkt 1).
- MB-3: Jev för triage och kvalitetsgrind, provpass på cirka 100 mejl (punkt 2).
- MB-3: fler kategorier än A-traktor (punkt 3).
- MB-3: direktåtkomst till Transportstyrelsen (punkt 4). Redan avgjord mot, beslutslogg 2026-08-27, ägaruppgifter avstås. Öppnas bara om Lars ändrar beslutet.

## Kartläggning

| Punkt | Läge i repot |
|---|---|
| Regnr-filter | `src/regnrhistorik.py` stoppar nyare tråd och riktigt svar, tar bort äldre utkast. Markera som läst saknas. |
| Jev | `scripts/jev-test.py` finns, mätning 2026-10-02 (#142). Provpass saknas i loggen. |
| Fler kategorier | öppet, Lars beslut |
| Transportstyrelsen | avgjort mot |

## Relevanstabell

| Besked | Utfall |
|---|---|
| oppet-i-mailboten | in i backlogg MB-3, kvitto VÄNTAR LARS |

## Tidslogg

- 23:10 start, inkorgen läst, ett besked
- 23:11 kartläggning mot roadmap, beslutslogg och src
- 23:12 backlogg skriven, PR 10 öppnad
- 23:15 kvitto pushat i plattformsbesked, PR 10 mergad

## Avvikelser

- Standardkontrollen vid start visar fyra avvikelser (CI-1, CI-2, RAM-1, SEC-3), redan i backloggen sedan tidigare.
- Bash-vakten nekade ett kommando med `$`-variabler. Det skrevs om med fulla sökvägar.
- Rapporten skrevs om efter mergen för att passvaktens slut kräver fler rubriker. Den mergade versionen i PR 10 är den kortare.
- Plattformsbesked-klonen hade ändringar från andra sessioner. Bara mina filer committades, `pull --rebase` kördes inte.

## Förbättringsförslag

- Beskedet bör bära ett id som passvakten kan räkna mot backloggens rubriker, så att MB-numret inte hittas på i passet.
- Passvaktens rapportmall bör finnas i `start`-utskriften, så att rubrikerna inte upptäcks först vid `slut`.
