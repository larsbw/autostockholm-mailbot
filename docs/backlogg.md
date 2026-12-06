# Backlogg

Besked som väntar på Lars beslut. De ligger kvar i inkorgen tills han beslutat.

## MB-3 — BESKED-Auto-Stockholm-oppet-i-mailboten-20261205-2020.md

Kontrollerat mot repot 2026-12-05. Fyra punkter från headlessauto (S-MAILBOT):

1. **Regnr-filtret.** Delvis byggt. `src/regnrhistorik.py` stoppar en förfrågan om en nyare tråd med samma regnr finns eller om ett riktigt svar redan gått, och tar bort äldre obesickade utkast. Att markera de äldre trådarna som lästa i Gmail finns inte (`gmail.modify` finns i `src/auth.py`). Ändrar vad som syns i brevlådan, därför Lars ja.
2. **Jev för triage och kvalitetsgrind.** Mätskriptet `scripts/jev-test.py` finns och kördes 2026-10-02 (beslutslogg #142). Något provpass på cirka 100 riktiga mejl, eller beslut om att koppla in Jev, finns inte i loggen. Kostar API-anrop och rör klassningen, därför Lars ja.
3. **Fler kategorier än A-traktor.** Öppet. Att flytta en kategori till `auto` är bara Lars beslut (CLAUDE.md §0 regel 2). Underlag i `docs/kategorier-forslag.md`.
4. **Direktåtkomst till Transportstyrelsen.** Redan avgjort mot: Lars valde tekniska fält utan ägaruppgifter, se beslutslogg posten 2026-08-27 (fordonsuppslagets leverantör). Direktåtkomsten ger ägardata och är sämre ur GDPR-synpunkt. Öppnas bara om Lars ändrar beslutet.

**Beslut 2026-12-06 (L-20261206-1730-autostockholm-mailbot, Lars ja 17.28 UTC):** punkt 1 får byggas. Begränsning, Lars 17.29 UTC: bara förfrågningar om EPA och A-traktor markeras som lästa. Andra trådar aldrig.

**Punkt 1, vad som återstår.** Markeringen är `threads.modify` som tar bort `UNREAD`. Det kräver `gmail.modify`, och det scopet kan också skicka. Tokens i dag är `gmail.readonly` (läsning) och `gmail.compose` (utkast), och `gmail.modify` finns bara i miningens `token.json`. Ett nytt scope i sändvägens körning är Lars beslut (CLAUDE.md §10), inte täckt av ja:et till själva markeringen. Byggplan när scopet är beslutat: (a) `RegnrLage` bär alla äldre träffande trådar utan svar, inte bara de med utkast, (b) en egen tjänsteklass som bara släpper `threads().modify` med `removeLabelIds=["UNREAD"]`, i stil med `Utkastjanst`, (c) anropas bara efter ett lyckat nytt utkast och bara för a-traktor, (d) test som fäller varje spärr (§7.1), (e) §7-granskning, eftersom det rör sändvägens körning. Ingen kod ändrad än.

**Punkt 2, mätpasset.** Lars: körs utan fråga, bara läsning. Det går inte i ett inkorgspass: `scripts/jev-test.py` behöver skördat urval under `data/` (finns inte i passets arbetsträd, och huvudkatalogen rörs inte), en TypeSafe-nyckel, och en uppmärkningsfil som Lars fyller i som facit (`mat` vägrar köra utan den). Ingen inkoppling av Jev.

**Punkt 3 och 4.** Oförändrade: ingen kategori flyttas, Transportstyrelsen rörs inte.

## BESKED-Bridge-gallring-av-data-20261203-1800.md

Förslag: gallra rader äldre än 12 månader i alla jsonl-filer under `data/`, nattligt jobb med kopia och torrkörning, tiden förs in i `docs/dataskydd.md`. Rör persondata och datamodellen, därför beslut av Lars. Väntar.

## BESKED-Bridge-standard-avvikelser-20261204-0220.md

Avvikelserna CI-1, CI-2, RAM-1 (egen löpare på dev, arbetskatalog i RAM) och SEC-3 (bash-vakten) kräver ändring av CI och behörigheter. Väntar på Lars.
