Utkast skrivet 2026-12-03 (pass 0.7.56), läst ur origin/main eafe07a.

# Dataskydd i autostockholm-mailbot

Repot hanterar personuppgifter. Det läser en verkstads brevlåda, och kundmail bär namn, adresser, registreringsnummer och telefonnummer (`CLAUDE.md` §6). Rollen (personuppgiftsansvarig eller biträde) och rättslig grund är inte avgjorda i repot och ska avgöras av Lars. Inga värden eller riktiga uppgifter står här.

## Registerförteckning

| Behandling | Registrerad | Uppgifter | Ändamål | Lagras | Belägg |
|---|---|---|---|---|---|
| Inkommande kundmail | Verkstadens kunder och andra avsändare | namn, e-postadress, telefonnummer, registreringsnummer, mailtext, tråd | Sortera och svara på förfrågningar | `data/tradar*.jsonl` på volymen `/volym/data` (gitignorerad) | `CLAUDE.md` §0 och §6; `src/inkorg.py`; `Dockerfile` |
| Historiska trådar och par | samma, och verkstadens svar | kundtext och skickat svar | Bygga mallar och röst ur faktiska svar | `data/tradar.jsonl`, `data/par.jsonl` | `src/mine.py`, `src/extract.py` |
| Klassificering | samma | mänskliga inkommande texter skickas råa till modell-API | Namnge och kategorisera ärenden | svar i `data/kategorisvar.jsonl` | `src/kategorisera.py` (rad 9 till 13 anger att texten skickas rå) |
| Fordonsuppslag | Fordonets ägare (indirekt) | registreringsnummer skickas till en öppen fordonssida; ägaruppgifter hämtas aldrig | Avgöra om bilen går att bygga om | uppslaget lagras i `data/` (exakt fil inte verifierat) | `src/biluppgifter.py` |
| Svarsutkast | Kunden | utkasttext i kundens tråd | Utkast som verkstaden läser och skickar | Gmail (utkast), aldrig skickat av boten | `src/gmailutkast.py`, `src/generera.py` |
| Beslut och körlogg | Kunder (indirekt) | beslut, utfall, tid; om kundtext förekommer i beslutsloggen är inte verifierat | Spårbarhet | `logg/beslut.jsonl` (append-only), `logg/korningar.jsonl`, `logg/omdomen.jsonl` | `CLAUDE.md` §0, `src/sokvagar.py` |
| Vyns inloggning | Verkstadens personal | Googles inloggningsuppgifter | Åtkomst till den lokala granskningsvyn | startas inte i drift | `src/inloggning.py`, `start.sh` |
| Dokument i repot | Kunder | kundnamn och regnr får inte förekomma; maskerade citat i `docs/kategorier-forslag.md` | Dokumentation | git | `CLAUDE.md` §6, `src/maskera.py`, `scripts/persondatakontroll.py` |

Kundtext får enligt `CLAUDE.md` §6 bara finnas i `data/` och `logg/` (gitignorerade) och i lokal `scratchpad/`, som Lars undantagit. Särskilda kategorier är inte avsedda, men fri mailtext kan i princip innehålla vad som helst.

## Tredje parter

| Part | Vad den får | Land | Avtal och överföringsgrund | Belägg |
|---|---|---|---|---|
| Google (Gmail API, Workspace, inloggning) | brevlådan i läs- och utkastläge (scopen `gmail.readonly`, `gmail.compose`, `gmail.modify`, `gmail.send` finns i koden) | inte verifierat | inte verifierat; Lars avgör | `src/auth.py` |
| Anthropic (modell-API) | rå text från mänskliga inkommande mail och underlag till utkast | inte verifierat | inte verifierat; Lars avgör (beslutet att texten får läsas står i `src/kategorisera.py`) | `src/kategorisera.py`, `src/generera.py`, `requirements.txt` |
| biluppgifter.se | registreringsnummer | inte verifierat | ingen; en öppen sida utan inloggning | `src/biluppgifter.py` |
| Railway | körmiljö och volym med all kunddata | inte verifierat (region står inte i filerna jag läst) | inte verifierat | `Dockerfile`, `start.sh` |
| healthchecks.io | ping utan kunddata (inte verifierat att ingen text följer med) | inte verifierat | inte verifierat | `scripts/dagligen.py` |
| GitHub | koden; ingen kunddata ska finnas (hemlighetsskanning och kontroll före commit) | USA | inte ett biträde för personuppgifter om §6 hålls | `.github/workflows/hemlighetsskanning.yml` |

Åtkomst: bara Lars och verkstadens personal läser utkasten i Gmail; vyn startas inte i drift. Vem som har åtkomst till volymen på Railway är inte verifierat.

## Lagringstider

Ingen gallringsfrist är beslutad. Beslutsloggen anger "ingen radering, ingen maskering, ingen gallringsfrist" (`docs/sparrar.md`, `docs/beslutslogg.md`). Det som finns är en gallring av trådars innehåll vid skörd, så att bara de fält som kedjan läser sparas (`src/inkorg.py::gallra_trad`). `data/` och `logg/` ligger på volymen utan tidsgräns. Beslutsloggen är append-only. Avsaknaden av frist är en lucka att besluta om.
