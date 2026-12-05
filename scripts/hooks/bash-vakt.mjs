#!/usr/bin/env node
// Startfil för Bash-vakten (SPEC-BASHVAKT, PLATTFORMSSTANDARD 2.0.0, Lars beslut 5 2026-12-05). Vakten körs från ett ställe,
// ~/.local/share/argo-verktyg/bash-vakt.mjs, som argo-verktyg.timer håller lika med argo-bridge origin/main. Den här filen kopieras
// oförändrad till <repo>/scripts/hooks/bash-vakt.mjs, där .claude/settings.json redan pekar, och skickar hookens stdin vidare.
// Allt utom slutkod 0 från den centrala vakten blir 2 (stopp), också när den saknas eller dör. Redigeras aldrig i repot.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const CENTRAL = process.env.ARGO_VERKTYG_BASH_VAKT || join(homedir(), '.local', 'share', 'argo-verktyg', 'bash-vakt.mjs')
if (!existsSync(CENTRAL)) {
  process.stderr.write(`Bash-vakten saknas (${CENTRAL}) och kommandot stoppas. Kör bash ~/dev/argo-bridge/scripts/server/verktyg-uppdatera.sh.\n`)
  process.exit(2)
}
const r = spawnSync(process.execPath, [CENTRAL], { stdio: 'inherit' })
process.exit(r.status === 0 ? 0 : 2)
