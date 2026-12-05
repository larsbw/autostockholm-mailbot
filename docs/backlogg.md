# Backlogg

Besked som väntar på Lars beslut. De ligger kvar i inkorgen tills han beslutat.

## MB-3 — BESKED-Auto-Stockholm-oppet-i-mailboten-20261205-2020.md

Kontrollerat mot repot 2026-12-05. Fyra punkter från headlessauto (S-MAILBOT):

1. **Regnr-filtret.** Delvis byggt. `src/regnrhistorik.py` stoppar en förfrågan om en nyare tråd med samma regnr finns eller om ett riktigt svar redan gått, och tar bort äldre obesickade utkast. Att markera de äldre trådarna som lästa i Gmail finns inte (`gmail.modify` finns i `src/auth.py`). Ändrar vad som syns i brevlådan, därför Lars ja.
2. **Jev för triage och kvalitetsgrind.** Mätskriptet `scripts/jev-test.py` finns och kördes 2026-10-02 (beslutslogg #142). Något provpass på cirka 100 riktiga mejl, eller beslut om att koppla in Jev, finns inte i loggen. Kostar API-anrop och rör klassningen, därför Lars ja.
3. **Fler kategorier än A-traktor.** Öppet. Att flytta en kategori till `auto` är bara Lars beslut (CLAUDE.md §0 regel 2). Underlag i `docs/kategorier-forslag.md`.
4. **Direktåtkomst till Transportstyrelsen.** Redan avgjort mot: Lars valde tekniska fält utan ägaruppgifter, se beslutslogg posten 2026-08-27 (fordonsuppslagets leverantör). Direktåtkomsten ger ägardata och är sämre ur GDPR-synpunkt. Öppnas bara om Lars ändrar beslutet.

Ingen kod ändrad. Väntar på Lars för 1 till 3.

## BESKED-Bridge-gallring-av-data-20261203-1800.md

Förslag: gallra rader äldre än 12 månader i alla jsonl-filer under `data/`, nattligt jobb med kopia och torrkörning, tiden förs in i `docs/dataskydd.md`. Rör persondata och datamodellen, därför beslut av Lars. Väntar.

## BESKED-Bridge-standard-avvikelser-20261204-0220.md

Avvikelserna CI-1, CI-2, RAM-1 (egen löpare på dev, arbetskatalog i RAM) och SEC-3 (bash-vakten) kräver ändring av CI och behörigheter. Väntar på Lars.
