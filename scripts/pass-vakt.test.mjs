// Prov av scripts/mall/pass-vakt.mjs (PLATTFORMSSTANDARD 1.1, S13). Körs med `node --test scripts/mall/pass-vakt.test.mjs`, utan paket,
// så att systrarna kan kopiera provet tillsammans med vakten. Varje spärr provas när den ska fälla och när den ska släppa, och tre mutanter
// av vakten visar att proven fäller när spärren tas bort.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  andraPass,
  beskedGrenFel,
  kvittoFel,
  andradeRapporter,
  arGrindfil,
  arRapport,
  behoverGrind,
  grindGodkand,
  lasNamnStatus,
  lasUttag,
  oklaradeBesked,
  rapportFel,
} from './pass-vakt.mjs' // moduler-kontroll:ok påhittad provmiljö

const VAKT = join(dirname(fileURLToPath(import.meta.url)), 'pass-vakt.mjs') // moduler-kontroll:ok påhittad provmiljö
const TMP = mkdtempSync(join(tmpdir(), 'pass-vakt-'))
after(() => rmSync(TMP, { recursive: true, force: true }))

const BRA_RAPPORT = `# Bridge-pass-0.9.1

**HEAD** abc1234. **Svit** grön. **Grind** GODKÄND runda 1. **Deploy** success. **Kräver Lars** 0 punkter.

## Kräver Lars
Inget.

## Kartläggningstabell
| Funktion | Var | Återanvänd |

## Relevanstabell
| Repo | Berörs |

## Tidslogg
Start 08.00.

## Förbättringsförslag
- Fart: inget.
`

test('arRapport känner igen rapporter men inte besked eller passfiler', () => {
  assert.ok(arRapport('scratchpad/Bridge-pass-0.7.71-20261203-2349.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(arRapport('scratchpad/Bridge-pass-0.7.27-t3-20261201-1127.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(!arRapport('scratchpad/pass-0.7.71/grind.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(!arRapport('scratchpad/BESKED-Bridge-x-pass-1-20261201-1127.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(!arRapport('docs/Bridge-pass-0.7.71-20261203-2349.md')) // moduler-kontroll:ok påhittad provmiljö
  // granskningsrapporter (G7)
  assert.ok(arRapport('scratchpad/Bridge-granskning-regler-20261204-1357.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(!arRapport('scratchpad/pass-granskning-regler-20261204/matris.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(!arRapport('scratchpad/Bridge-anteckning-20261204-1357.md')) // moduler-kontroll:ok påhittad provmiljö
})

test('andraPass: bara färska stämplar från andra träd', () => {
  const nu = Date.UTC(2026, 11, 4, 12, 0)
  const lista = [
    { gitdir: '/r/.git', s: { tid: nu - 3600_000 } },
    { gitdir: '/r/.git/worktrees/a', s: { tid: nu - 17 * 3600_000 } },
    { gitdir: '/r/.git/worktrees/b', s: null },
    { gitdir: '/r/.git/worktrees/c', s: { tid: nu } },
  ]
  assert.deepEqual(andraPass(lista, '/r/.git/worktrees/c', nu).map((x) => x.gitdir), ['/r/.git'])
  assert.deepEqual(andraPass(lista, '/r/.git', nu).map((x) => x.gitdir), ['/r/.git/worktrees/c'])
})

test('rapportFel godkänner en hel rapport och pekar ut varje brist', () => {
  assert.deepEqual(rapportFel(BRA_RAPPORT), [])
  assert.ok(rapportFel(BRA_RAPPORT.replace('## Kartläggningstabell', '## Annat')).includes('rubriken Kartläggning saknas'))
  assert.ok(rapportFel(BRA_RAPPORT.replace('## Relevanstabell', '## Annat')).includes('rubriken Relevanstabell saknas'))
  assert.ok(rapportFel(BRA_RAPPORT.replace('## Tidslogg', '## Annat')).includes('rubriken Tidslogg saknas'))
  assert.ok(rapportFel(`${BRA_RAPPORT}\n## Commit\nabc\n`).includes('Förbättringsförslag är inte sista rubriken'))
  assert.ok(rapportFel(BRA_RAPPORT.replace('**Grind** GODKÄND runda 1. ', '')).includes('sammanfattningen överst nämner inte grind'))
  // Sammanfattningen får stå under en egen rubrik.
  const medRubrik = BRA_RAPPORT.replace('**HEAD**', '## Sammanfattning\n**HEAD**')
  assert.deepEqual(rapportFel(medRubrik), [])
})

// Rubrikerna i argo-bridges rapport 0.7.71 (scratchpad/Bridge-pass-0.7.71-20261203-2349.md), som fast text så att provet går lika i varje
// syster. Förut lästes filen med git och provet föll i systrarna, eftersom skip stod efter funktionen (två systrar 2026-12-04).
const RAPPORT_0_7_71 = `# Bridge-pass-0.7.71

**HEAD** 03fb13b före passets commit. **Svit** hela svepet grönt. **Grind** GODKÄND. **Deploy** success. **Kräver Lars** 3 punkter.

## Kräver Lars
1. Texterna.

## Vad som byggdes (B91 punkt 4, ASVS 2.2.2)
- Per användare.

## Ofixat
## Avvikelser
## Tidslogg
## Förbättringsförslag
- Fart.
`

test('rapportFel fäller rubrikerna i argo-bridges rapport 0.7.71, som saknade kartläggning och relevanstabell', () => {
  const fel = rapportFel(RAPPORT_0_7_71)
  assert.deepEqual(fel, ['rubriken Kartläggning saknas', 'rubriken Relevanstabell saknas'])
})

test('oklaradeBesked: kvar i inkorgen och inte i backloggen', () => {
  const start = ['BESKED-A-20261203-1352.md', 'BESKED-B-20261203-1400.md', 'BESKED-C-20261203-1500.md'] // moduler-kontroll:ok påhittad provmiljö
  const nu = ['BESKED-A-20261203-1352.md', 'BESKED-B-20261203-1400.md', 'BESKED-D-20261204-0100.md'] // moduler-kontroll:ok påhittad provmiljö
  assert.deepEqual(oklaradeBesked(start, nu, 'B99 väntar på Lars, BESKED-B-20261203-1400'), ['BESKED-A-20261203-1352.md']) // moduler-kontroll:ok påhittad provmiljö
  assert.deepEqual(oklaradeBesked(start, [], ''), [])
})

test('behoverGrind: kod kräver grind, scratchpad och Markdown gör det inte', () => {
  assert.ok(!behoverGrind(['scratchpad/Bridge-pass-1-20261204-0800.md', 'docs/backlogg.md', 'README.md'])) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(behoverGrind(['docs/backlogg.md', 'src/a.ts'])) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(behoverGrind(['.githooks/pre-push']))
  assert.ok(arGrindfil('scratchpad/pass-0.9.1/grind-runda-2.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.ok(!arGrindfil('scratchpad/grind.md')) // moduler-kontroll:ok påhittad provmiljö
})

test('grindGodkand kräver GODKÄND och inget UNDERKÄND', () => {
  assert.ok(grindGodkand('# Runda 1\n\n**GODKÄND** inga blockerande fynd'))
  assert.ok(!grindGodkand('UNDERKÄND, två fynd'))
  assert.ok(!grindGodkand('Runda 1: UNDERKÄND\nRunda 2: GODKÄND'.split(': ').join('\n')))
  assert.ok(!grindGodkand('Inte godkänd än'))
})

test('lasNamnStatus och andradeRapporter (RAP-3)', () => {
  const a = lasNamnStatus('M\0scratchpad/Bridge-pass-1-20261201-1000.md\0R100\0scratchpad/Bridge-pass-2-20261201-1100.md\0scratchpad/x.md\0A\0scratchpad/Bridge-pass-3-20261204-0800.md\0')
  assert.deepEqual(a.map((x) => x.status), ['M', 'R', 'A'])
  const origin = new Set(['scratchpad/Bridge-pass-1-20261201-1000.md', 'scratchpad/Bridge-pass-2-20261201-1100.md']) // moduler-kontroll:ok påhittad provmiljö
  assert.deepEqual(andradeRapporter(a, origin), ['scratchpad/Bridge-pass-1-20261201-1000.md', 'scratchpad/Bridge-pass-2-20261201-1100.md']) // moduler-kontroll:ok påhittad provmiljö
  assert.deepEqual(andradeRapporter(a, new Set()), [])
})

test('lasUttag läser pid ur ss', () => {
  const ss = 'LISTEN 0 511 127.0.0.1:41234 0.0.0.0:* users:(("node",pid=4242,fd=21))\nLISTEN 0 4096 0.0.0.0:22 0.0.0.0:*\n'
  assert.deepEqual(lasUttag(ss), [{ adress: '127.0.0.1:41234', pid: 4242 }])
})

// ---------- hela flödet i påhittade repon ----------

const G = ['-c', 'user.name=prov', '-c', 'user.email=prov@example.invalid', '-c', 'init.defaultBranch=main', '-c', 'commit.gpgsign=false']
const git = (cwd, ...args) => execFileSync('git', [...G, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

function uppsattning(namn) {
  const rot = join(TMP, namn)
  const fjarr = join(rot, 'origin.git')
  const klon = join(rot, 'syster')
  const besked = join(rot, 'plattformsbesked')
  mkdirSync(join(besked, 'syster', 'inkorg'), { recursive: true })
  mkdirSync(join(besked, 'syster', 'klart'), { recursive: true })
  writeFileSync(join(besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md'), 'prov\n') // moduler-kontroll:ok påhittad provmiljö
  git(TMP, 'init', '--bare', '-q', fjarr)
  git(TMP, 'clone', '-q', fjarr, klon)
  mkdirSync(join(klon, 'scratchpad'), { recursive: true })
  writeFileSync(join(klon, 'scratchpad', 'Syster-pass-1-20261203-1000.md'), BRA_RAPPORT) // moduler-kontroll:ok påhittad provmiljö
  writeFileSync(join(klon, 'a.ts'), 'export const a = 1\n') // moduler-kontroll:ok påhittad provmiljö
  git(klon, 'add', '-A')
  git(klon, 'commit', '-q', '-m', 'start')
  git(klon, 'push', '-q', 'origin', 'HEAD:main')
  git(klon, 'fetch', '-q', 'origin')
  git(klon, 'remote', 'set-head', 'origin', 'main')
  git(klon, 'switch', '-q', '-c', 'pass')
  return { klon, besked }
}

function vakt(u, args, stdin = '', vaktfil = VAKT) {
  return spawnSync('node', [vaktfil, ...args], {
    cwd: u.klon,
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, PASS_VAKT_BESKED: u.besked, PASS_VAKT_UTAN_NAT: '1', PASS_VAKT_NU: String(Date.UTC(2026, 11, 4, 8, 0)) },
  })
}

const pushRad = (u) => `refs/heads/pass ${git(u.klon, 'rev-parse', 'HEAD').trim()} refs/heads/pass ${'0'.repeat(40)}\n`

function commit(u, filer, msg = 'ändring') {
  for (const [f, text] of Object.entries(filer)) {
    mkdirSync(dirname(join(u.klon, f)), { recursive: true })
    writeFileSync(join(u.klon, f), text)
  }
  git(u.klon, 'add', '-A')
  git(u.klon, 'commit', '-q', '-m', msg)
}

test('flödet: utan start nekas, med start och klarad inkorg släpps', () => {
  const u = uppsattning('flode')
  commit(u, { 'scratchpad/pass-2/grind.md': 'GODKÄND\n', 'a.ts': 'export const a = 2\n' }) // moduler-kontroll:ok påhittad provmiljö
  let r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 1)
  assert.match(r.stderr, /PAS-1/)
  // en push som bara tar bort en gren släpps utan pass
  assert.equal(vakt(u, ['pre-push'], `(delete) ${'0'.repeat(40)} refs/heads/gammal ${'1'.repeat(40)}\n`).status, 0)

  // start kräver rent träd
  writeFileSync(join(u.klon, 'smuts.txt'), 'x') // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 1)
  rmSync(join(u.klon, 'smuts.txt')) // moduler-kontroll:ok påhittad provmiljö
  r = vakt(u, ['start'])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /BESKED-Bridge-prov-20261204-0700\.md/)

  // beskedet ligger kvar: nekas (INK-2)
  r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 1)
  assert.match(r.stderr, /INK-2/)

  // beskedet flyttat till klart utan kvitto: nekas (INK-3)
  execFileSync('mv', [join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md'), join(u.besked, 'syster', 'klart')]) // moduler-kontroll:ok påhittad provmiljö
  r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 1)
  assert.match(r.stderr, /INK-3/)
  // kvitto med ett nummer som inte står i backloggen: nekas
  writeFileSync(join(u.besked, 'syster', 'klart', 'BESKED-Bridge-prov-20261204-0700.md.kvitto'), 'B999\n') // moduler-kontroll:ok påhittad provmiljö
  assert.match(vakt(u, ['pre-push'], pushRad(u)).stderr, /INK-3/)
  // kvitto INFO: släpps
  writeFileSync(join(u.besked, 'syster', 'klart', 'BESKED-Bridge-prov-20261204-0700.md.kvitto'), 'INFO bara upplysning\n') // moduler-kontroll:ok påhittad provmiljö
  r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 0, r.stderr)
  // mutant utan INK-3 släpper det som saknar kvitto
  rmSync(join(u.besked, 'syster', 'klart', 'BESKED-Bridge-prov-20261204-0700.md.kvitto')) // moduler-kontroll:ok påhittad provmiljö
  const utanKvitto = mutant('kvitto', 'if (f) fel.push(', 'if (false && f) fel.push(')
  assert.equal(vakt(u, ['pre-push'], pushRad(u), utanKvitto).status, 0)
  assert.equal(vakt(u, ['pre-push'], pushRad(u)).status, 1)
})

test('GRI-1: kod utan godkänd granskning nekas, rapport utan kod släpps', () => {
  const u = uppsattning('grind')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  commit(u, { 'a.ts': 'export const a = 3\n', 'scratchpad/pass-2/grind.md': 'UNDERKÄND\n' }) // moduler-kontroll:ok påhittad provmiljö
  let r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 1)
  assert.match(r.stderr, /GRI-1/)
  git(u.klon, 'reset', '-q', '--hard', 'origin/main')
  commit(u, { 'scratchpad/Syster-pass-2-20261204-0900.md': BRA_RAPPORT }) // moduler-kontroll:ok påhittad provmiljö
  r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 0, r.stderr)
})

test('RAP-2 och RAP-3: ofullständig ny rapport och ändrad gammal rapport nekas', () => {
  const u = uppsattning('rapport')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  commit(u, { 'scratchpad/Syster-pass-2-20261204-0900.md': BRA_RAPPORT.replace('## Relevanstabell', '## Övrigt') }) // moduler-kontroll:ok påhittad provmiljö
  let r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 1)
  assert.match(r.stderr, /RAP-2/)
  git(u.klon, 'reset', '-q', '--hard', 'origin/main')
  commit(u, { 'scratchpad/Syster-pass-1-20261203-1000.md': `${BRA_RAPPORT}\ntillägg\n` }) // moduler-kontroll:ok påhittad provmiljö
  r = vakt(u, ['pre-push'], pushRad(u))
  assert.equal(r.status, 1)
  assert.match(r.stderr, /RAP-3/)
})

test('slut kräver en rapport från passet och rent träd', () => {
  const u = uppsattning('slut')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  let r = vakt(u, ['slut'])
  assert.equal(r.status, 1)
  assert.match(r.stderr, /ingen rapport från det här passet/)
  commit(u, { 'scratchpad/Syster-pass-2-20261204-0900.md': BRA_RAPPORT }) // moduler-kontroll:ok påhittad provmiljö
  r = vakt(u, ['slut'])
  assert.equal(r.status, 0, r.stderr)
})

test('merge av main in i en pushad gren nekas inte för det main redan har (granskare runda 1)', () => {
  const u = uppsattning('merge')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  commit(u, { 'scratchpad/Syster-pass-2-20261204-0900.md': BRA_RAPPORT }) // moduler-kontroll:ok påhittad provmiljö
  git(u.klon, 'push', '-q', 'origin', 'pass')
  const pushad = git(u.klon, 'rev-parse', 'HEAD').trim()
  // main får kod och en ofullständig rapport från ett annat pass
  git(u.klon, 'switch', '-q', '-c', 'annan', 'origin/main')
  commit(u, { 'b.ts': 'export const b = 1\n', 'scratchpad/Annan-pass-1-20261204-0930.md': '# kort\n' }) // moduler-kontroll:ok påhittad provmiljö
  git(u.klon, 'push', '-q', 'origin', 'annan:main')
  git(u.klon, 'fetch', '-q', 'origin')
  git(u.klon, 'switch', '-q', 'pass')
  git(u.klon, 'merge', '-q', '--no-edit', 'origin/main')
  const rad = `refs/heads/pass ${git(u.klon, 'rev-parse', 'HEAD').trim()} refs/heads/pass ${pushad}\n`
  const r = vakt(u, ['pre-push'], rad)
  assert.equal(r.status, 0, r.stderr)
  // men egen kod efter mergen kräver fortfarande grinden
  commit(u, { 'a.ts': 'export const a = 9\n' }) // moduler-kontroll:ok påhittad provmiljö
  const r2 = vakt(u, ['pre-push'], `refs/heads/pass ${git(u.klon, 'rev-parse', 'HEAD').trim()} refs/heads/pass ${pushad}\n`)
  assert.match(r2.stderr, /GRI-1/)
})

test('mutanter av rapportspärrarna: utan RAP-2 eller RAP-3 släpps det som ska nekas', () => {
  const u = uppsattning('mutant-rap')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  commit(u, { 'scratchpad/Syster-pass-2-20261204-0900.md': '# kort\n' }) // moduler-kontroll:ok påhittad provmiljö
  const utanRap2 = mutant('rap2', 'for (const f of rapportFel(text)) fel.push', 'for (const f of [].concat(text ? [] : [])) fel.push')
  assert.equal(vakt(u, ['pre-push'], pushRad(u)).status, 1)
  assert.equal(vakt(u, ['pre-push'], pushRad(u), utanRap2).status, 0)
  git(u.klon, 'reset', '-q', '--hard', 'origin/main')
  commit(u, { 'scratchpad/Syster-pass-1-20261203-1000.md': `${BRA_RAPPORT}\ntillägg\n` }) // moduler-kontroll:ok påhittad provmiljö
  const utanRap3 = mutant('rap3', 'for (const f of andradeRapporter(andringar, paOrigin)) fel.push', 'for (const f of andradeRapporter(andringar, new Set())) fel.push')
  assert.equal(vakt(u, ['pre-push'], pushRad(u)).status, 1)
  assert.equal(vakt(u, ['pre-push'], pushRad(u), utanRap3).status, 0)
})

test('arbetsträd: stämpeln är per träd, ett andra pass nekas (S2.2) och skriver aldrig över det första (G3)', () => {
  const u = uppsattning('trad')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  const huvud = join(u.klon, '.git', 'pass-vakt', 'start.json')
  const fore = readFileSync(huvud, 'utf8')
  const trad = join(TMP, 'trad', 'arbetstrad')
  git(u.klon, 'worktree', 'add', '-q', trad, '-b', 'trad-gren')
  const t = { ...u, klon: trad }
  commit(t, { 'scratchpad/Syster-pass-2-20261204-0900.md': BRA_RAPPORT }) // moduler-kontroll:ok påhittad provmiljö
  const rad = () => `refs/heads/trad-gren ${git(trad, 'rev-parse', 'HEAD').trim()} refs/heads/trad-gren ${'0'.repeat(40)}\n`
  // huvudklonens stämpel gäller inte trädet
  let r = vakt(t, ['pre-push'], rad())
  assert.equal(r.status, 1)
  assert.match(r.stderr, /PAS-1/)
  // ett andra pass nekas så länge huvudklonens pass är färskt
  r = vakt(t, ['start'])
  assert.equal(r.status, 1)
  assert.match(r.stderr, /S2\.2/)
  assert.equal(vakt(t, ['start', '--parallellt']).status, 2)
  // med skäl går det, i trädets egen stämpel, och huvudklonens stämpel är orörd
  r = vakt(t, ['start', '--parallellt', 'prov', 'av', 'skäl'])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /Parallellt pass med skälet: prov av skäl/)
  assert.equal(readFileSync(huvud, 'utf8'), fore)
  const egen = JSON.parse(readFileSync(join(git(trad, 'rev-parse', '--absolute-git-dir').trim(), 'pass-vakt', 'start.json'), 'utf8'))
  assert.deepEqual(egen.inkorg, [])
  assert.equal(egen.parallellt, 'prov av skäl')
  r = vakt(t, ['pre-push'], rad())
  assert.equal(r.status, 0, r.stderr)
})

test('mutant: utan S2.2-spärren startar ett andra pass utan skäl', () => {
  const u = uppsattning('mutant-s22')
  rmSync(join(u.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u, ['start']).status, 0)
  const trad = join(TMP, 'mutant-s22', 'arbetstrad')
  git(u.klon, 'worktree', 'add', '-q', trad, '-b', 'trad-gren')
  const utanS22 = mutant('s22', 'for (const { gitdir, s } of andraPass(allaStamplar(m), m.egen, NU()))', 'for (const { gitdir, s } of [])')
  assert.equal(vakt({ ...u, klon: trad }, ['start']).status, 1)
  assert.equal(vakt({ ...u, klon: trad }, ['start'], '', utanS22).status, 0)
  // och en delad stämpel (före 1.1.0) skriver över huvudklonens: mutanten med gemensam katalog fäller provet ovan
  const delad = mutant('delad', "stampel: join(egen, 'pass-vakt', 'start.json')", "stampel: join(gitdir, 'pass-vakt', 'start.json')")
  const u2 = uppsattning('mutant-delad')
  rmSync(join(u2.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md')) // moduler-kontroll:ok påhittad provmiljö
  assert.equal(vakt(u2, ['start']).status, 0)
  const trad2 = join(TMP, 'mutant-delad', 'arbetstrad')
  git(u2.klon, 'worktree', 'add', '-q', trad2, '-b', 'trad-gren')
  // med delad stämpel godtas huvudklonens start i trädet, så pre-push släpps fast trädet aldrig startat
  commit({ klon: trad2 }, { 'scratchpad/Syster-pass-2-20261204-0900.md': BRA_RAPPORT }) // moduler-kontroll:ok påhittad provmiljö
  const rad = `refs/heads/trad-gren ${git(trad2, 'rev-parse', 'HEAD').trim()} refs/heads/trad-gren ${'0'.repeat(40)}\n`
  assert.equal(vakt({ ...u2, klon: trad2 }, ['pre-push'], rad, delad).status, 0)
  assert.equal(vakt({ ...u2, klon: trad2 }, ['pre-push'], rad).status, 1)
})

// ---------- mutanter: spärren borttagen ska ge ett rött prov ----------

function mutant(namn, fran, till) {
  const text = readFileSync(VAKT, 'utf8')
  assert.ok(text.includes(fran), `mutanten ${namn} hittar inte sin rad`)
  const fil = join(TMP, `mutant-${namn}.mjs`) // moduler-kontroll:ok påhittad provmiljö
  writeFileSync(fil, text.replace(fran, till))
  return fil
}

test('mutanter: utan inkorgsspärren, grindspärren eller startspärren släpps det som ska nekas', () => {
  const u = uppsattning('mutant')
  commit(u, { 'a.ts': 'export const a = 4\n' }) // moduler-kontroll:ok påhittad provmiljö
  const utanStart = mutant('start', "if (!s) return 'passet är inte startat", "if (false) return 'passet är inte startat")
  const r0 = vakt(u, ['pre-push'], pushRad(u), utanStart)
  assert.doesNotMatch(r0.stderr, /PAS-1/)
  assert.equal(vakt(u, ['start']).status, 0)
  const utanInkorg = mutant('inkorg', 'const fel = oklaradeBesked(s?.inkorg ?? [], nu, backlogg)', 'const fel = [].filter(() => nu && backlogg && s)')
  const r1 = vakt(u, ['pre-push'], pushRad(u), utanInkorg)
  assert.doesNotMatch(r1.stderr, /INK-2/)
  const utanGrind = mutant('grind', 'if (behoverGrind(filer)) {', 'if (false && behoverGrind(filer)) {')
  const r2 = vakt(u, ['pre-push'], pushRad(u), utanGrind)
  assert.doesNotMatch(r2.stderr, /GRI-1/)
  // och originalet fäller båda
  const r3 = vakt(u, ['pre-push'], pushRad(u))
  assert.match(r3.stderr, /INK-2/)
  assert.match(r3.stderr, /GRI-1/)
})

test('kvittoFel: backloggnummer som finns, AVVISAT med skäl eller INFO (INK-3)', () => {
  const b = '| B102 | x |\n| T-198 | y |\n'
  assert.match(kvittoFel('', '', b), /kvitto saknas/)
  assert.equal(kvittoFel('', 'B102\n', b), null)
  assert.equal(kvittoFel('', 'T-198', b), null)
  assert.match(kvittoFel('', 'B10', b), /varken/)
  assert.match(kvittoFel('', 'B1020', b), /varken/)
  assert.equal(kvittoFel('# Besked\nKvitto: B102\n', '', b), null)
  assert.match(kvittoFel('', 'AVVISAT', b), /varken/)
  assert.equal(kvittoFel('', 'AVVISAT: fel mottagare', b), null)
  assert.equal(kvittoFel('', 'INFO', b), null)
  assert.match(kvittoFel('Texten nämner B102 men utan kvittorad', '', b), /kvitto saknas/)
})

test('GREN-1: plattformsbesked på fel gren byts tillbaka vid start och nekas i pre-push och slut (1.2.0)', () => {
  const klon = (namn) => {
    const u = uppsattning(namn)
    git(u.besked, 'init', '-q', '-b', 'master')
    git(u.besked, 'add', '-A')
    git(u.besked, 'commit', '-q', '-m', 'start')
    git(u.besked, 'switch', '-q', '-c', 'main')
    return u
  }
  const gren = (u) => git(u.besked, 'symbolic-ref', '--short', 'HEAD').trim()
  const u = klon('gren')
  assert.match(vakt(u, ['pre-push'], pushRad(u)).stderr, /GREN-1/)
  assert.match(vakt(u, ['slut']).stderr, /GREN-1/)
  // mutanter: utan spärren i pre-push, utan bytet och utan prövningen släpps fel gren
  assert.doesNotMatch(vakt(u, ['pre-push'], pushRad(u), mutant('gren-sparr', 'if (gf) fel.push(gf)', 'if (false) fel.push(gf)')).stderr, /GREN-1/)
  assert.doesNotMatch(vakt(u, ['pre-push'], pushRad(u), mutant('gren-fel', 'if (gren === null || gren === BESKED_GREN) return null', 'return null')).stderr, /GREN-1/)
  assert.equal(vakt(u, ['start'], '', mutant('gren-byte', 'grenOk = git(beskedGit(m, [', 'grenOk = false && git(beskedGit(m, [')).status, 1)
  assert.equal(gren(u), 'main')
  // start byter tillbaka utan force och varnar
  const r = vakt(u, ['start'])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /GREN-1\)\. Bytt tillbaka till master/)
  assert.equal(gren(u), 'master')
  assert.doesNotMatch(vakt(u, ['pre-push'], pushRad(u)).stderr, /GREN-1/)
  // som en riktig krok: git sätter GIT_DIR till repots katalog, och grenen ska ändå läsas ur plattformsbesked
  const krok = (fil) =>
    spawnSync('node', [fil, 'pre-push'], {
      cwd: u.klon,
      input: pushRad(u),
      encoding: 'utf8',
      env: { ...process.env, GIT_DIR: join(u.klon, '.git'), PASS_VAKT_BESKED: u.besked, PASS_VAKT_UTAN_NAT: '1', PASS_VAKT_NU: String(Date.UTC(2026, 11, 4, 8, 0)) },
    }).stderr
  assert.doesNotMatch(krok(VAKT), /GREN-1/)
  // mutant utan --git-dir: repots egen gren (pass) läses som plattformsbeskeds och nekas
  assert.match(krok(mutant('gren-gitdir', "const beskedGit = (m, args) => ['--git-dir', join(m.besked, '.git'), '--work-tree', m.besked, ...args]", 'const beskedGit = (m, args) => args')), /grenen pass i stället för master/)
  // bytet går inte (en ändring som git inte skriver över): start stoppar, grenen och ändringen ligger kvar
  const u2 = klon('gren2')
  const fil = join(u2.besked, 'syster', 'inkorg', 'BESKED-Bridge-prov-20261204-0700.md') // moduler-kontroll:ok påhittad provmiljö
  writeFileSync(fil, 'main\n') // moduler-kontroll:ok påhittad provmiljö
  git(u2.besked, 'commit', '-q', '-a', '-m', 'pa-main')
  writeFileSync(fil, 'lokal\n') // moduler-kontroll:ok påhittad provmiljö
  const r2 = vakt(u2, ['start'])
  assert.equal(r2.status, 1)
  assert.match(r2.stderr, /GREN-1\)\. Bytet till master gick inte/)
  assert.equal(gren(u2), 'main')
  assert.equal(readFileSync(fil, 'utf8'), 'lokal\n')
  // och en plattformsbesked utan egen klon prövas inte (provmiljöerna ovan)
  assert.equal(beskedGrenFel(null), null)
  assert.equal(beskedGrenFel('master'), null)
  assert.match(beskedGrenFel(''), /lös HEAD/)
})
