# Backlogg

Besked som väntar på Lars beslut. De ligger kvar i inkorgen tills han beslutat.

## MB-1. BESKED-Bridge-gallring-av-data-20261203-1800.md

Förslag: gallra rader äldre än 12 månader i alla jsonl-filer under `data/`, nattligt jobb med kopia och torrkörning, tiden förs in i `docs/dataskydd.md`. Rör persondata och datamodellen, därför beslut av Lars. Väntar.

Beslutet som behövs: frist (förslag 12 månader) och att "ingen radering, ingen gallringsfrist" i `docs/beslutslogg.md` ersätts. Först då byggs jobbet, eftersom filerna har olika tidsfält och raderingen inte går att ångra på volymen.

## MB-2. BESKED-Bridge-standard-avvikelser-20261204-0220.md

Avvikelserna CI-1, CI-2, RAM-1 (egen löpare på dev, arbetskatalog i RAM) och SEC-3 (bash-vakten) kräver ändring av CI och behörigheter. Väntar på Lars.

Ingen löpare är registrerad för repot, och ett `runs-on` mot en löpare som saknas lämnar CI hängande. Löparen och bash-vakten sätts upp utanför repot.
