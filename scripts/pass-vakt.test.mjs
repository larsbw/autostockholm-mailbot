// Passvakten provas i argo-bridge och körs från ~/.local/share/argo-verktyg (PLATTFORMSSTANDARD 2.0.0, S13, Lars beslut 5 2026-12-05).
// Här provas bara att startfilen pekar dit. Filen skrivs av argo-bridge/scripts/server/regel-rattning.mjs vakter och redigeras inte här.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { URL } from 'node:url'

test('startfilen pekar på den centrala vakten', () => {
  assert.match(readFileSync(new URL("../scripts/pass-vakt.mjs", import.meta.url), 'utf8'), /argo-verktyg/)
})
