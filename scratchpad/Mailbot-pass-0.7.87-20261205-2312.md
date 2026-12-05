VÄNTAR PÅ BESLUT, commit-SHA står i PR:en
2026-12-05 23:12 UTC

## Beslut

Backlogg MB-3 i `docs/backlogg.md`. Förslag, i ordning:

1. Regnr-filtret: markera äldre trådar med samma regnr som lästa. Föreslår ja, `gmail.modify` finns redan. Rör vad som syns i brevlådan.
2. Jev: provpass på cirka 100 riktiga mejl med `scripts/jev-test.py`, bara mätning. Föreslår ja, ingen inkoppling före resultatet.
3. Fler kategorier: Lars pekar ut vilken som är först. Ingen kategori flyttas till `auto` av kod.
4. Transportstyrelsen direkt: föreslår nej, redan avgjort (beslutslogg 2026-08-27, ägaruppgifter avstås).

## Utfall

Beskedet "Öppet i mailboten" från headlessauto kontrollerades punkt för punkt mot repot. Bara dokumentet `docs/backlogg.md` ändrat, ingen kod.

## Kartläggning

| Punkt | Läge i repot |
|---|---|
| Regnr-filter | `src/regnrhistorik.py` stoppar nyare tråd och riktigt svar, tar bort äldre utkast. Markera som läst saknas. |
| Jev | `scripts/jev-test.py` finns, mätning 2026-10-02 (#142). Provpass saknas i loggen. |
| Fler kategorier | öppet, Lars beslut |
| Transportstyrelsen | avgjort mot |

## Avvikelser

Standardkontrollen vid start visar fyra avvikelser (CI-1, CI-2, RAM-1, SEC-3), redan i backloggen sedan tidigare.

## Förbättringsförslag

- Beskedet bör bära ett id som passvakten kan räkna mot backloggens rubriker, så att MB-numret inte hittas på i passet.
