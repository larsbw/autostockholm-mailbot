SKEPPAT (PR öppnas, se Sammanfattning) · inkorg-vakten pass 0.7.76
2026-12-04 15:55 UTC

## Sammanfattning

- HEAD: se PR-grenen standard-git-cla (SHA står i pull requesten).
- Svit: `node --test scripts/pass-vakt.test.mjs` 18 gröna, 0 överhoppade. Mailbotens egen svit kördes inte, ingen mailkod ändrad.
- Grind: `scratchpad/pass-0.7.76/grind-runda-1.md`, GODKÄND.
- Deploy: ingen, ingen drift berörd.
- Kräver Lars: gallring av data (beslut) och avvikelserna CI-1, CI-2, RAM-1, SEC-3.

## Kräver Lars

- Gallring: förslag 12 månader för `data/*.jsonl`. Beskedet ligger kvar i inkorgen och står i `docs/backlogg.md`.
- Avvikelserna CI-1, CI-2, RAM-1 (egen löpare på dev, arbetskatalog i RAM) och SEC-3 (bash-vakt). Beskedet ligger kvar och står i backloggen.
- Ingen hänvisning till Merge: sessionen mergar själv när CI är grön (R12.19).

## Kartläggning

| System | Läst | Utfall |
|---|---|---|
| pre-push | ja | anropar nu passvakten före nekandet av main |
| CI | ja | steg för passvaktens prov tillagt, timeout 10 min |
| scripts/ | ja | `pass-vakt.mjs` och rättat prov tillagda |

## Relevanstabell

| Besked | Utfall |
|---|---|
| arbetsregler 0.22.0 R12.18 | infört, vakten finns nu |
| arbetsregler 0.23.0 R12.19 | taget in, ingen ändring behövs (CLAUDE.md säger redan detta) |
| arbetsregler 0.24.0 R12.20 | taget in, CLAUDE.md går att följa obevakat |
| passvakten-provet-rättat | infört, provfilen ur origin/main i argo-bridge, 18 gröna |
| passvakten-standard 1.1.0 | infört: skript, pre-push, CLAUDE.md-rad, CI-steg. Granskarens agentfil finns inte i repot, ingen ändring |
| gallring-av-data | väntar på Lars, i backloggen |
| standard-avvikelser | väntar på Lars, i backloggen |

## Tidslogg

- 15:45 vakten införd med infor-standard.sh efter manuell ändring av pre-push
- 15:48 vaktens start (kördes efter införandet, eftersom vakten inte fanns före)
- 15:52 granskare: GODKÄND
- 15:55 rapport

## Avvikelser

Vaktens start kunde inte köras först, den fanns inte i repot. Den kördes direkt efter införandet.

## Förbättringsförslag

- Vaktens RAP-2 kräver committad rapport, men `scratchpad/` är gitignorerad här. Rapporten och grinden läggs till med `git add -f`.
