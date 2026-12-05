#!/usr/bin/env node
// Startfil för passvakten (PLATTFORMSSTANDARD 2.0.0, S13, Lars beslut 5 2026-12-05). Passvakten körs från ett ställe,
// ~/.local/share/argo-verktyg/pass-vakt.mjs, som argo-verktyg.timer håller lika med argo-bridge origin/main. Den här filen
// kopieras oförändrad till <repo>/scripts/pass-vakt.mjs och skickar argument, stdin och slutkod vidare. Redigeras aldrig i repot.
// Saknas den centrala vakten nekar filen (slutkod 1), så att en push aldrig släpps utan vakt.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const CENTRAL = process.env.ARGO_VERKTYG_PASS_VAKT || join(homedir(), '.local', 'share', 'argo-verktyg', 'pass-vakt.mjs')
if (!existsSync(CENTRAL)) {
  process.stderr.write(`Passvakten saknas (${CENTRAL}). Kör bash ~/dev/argo-bridge/scripts/server/verktyg-uppdatera.sh.\n`)
  process.exit(1)
}
const r = spawnSync(process.execPath, [CENTRAL, ...process.argv.slice(2)], { stdio: 'inherit' })
process.exit(typeof r.status === 'number' ? r.status : 1)
