#!/usr/bin/env node
// pass-vakt.mjs: gör passets regler till spärrar i stället för minne (PLATTFORMSSTANDARD 1.1, S3 och S13).
// MALL för alla repon. Filen är fristående (bara Node, inga paket, inga importer från argo-bridge) och kopieras oförändrad till
// <repo>/scripts/pass-vakt.mjs (regel 42b, inga kodberoenden mellan repon). Bakgrund: 2026-12-04 låg 199 besked olästa i inkorgarna och
// argo-bridges rapporter saknade kartläggning och relevanstabell, därför att stegen stod i prompten och föll bort när prompten kortades.
//
//   node scripts/pass-vakt.mjs start      passets första kommando: rent träd, HEAD mot origin, inkorgen, standardkontrollen, stämpel
//   node scripts/pass-vakt.mjs start --parallellt <skäl>   ett andra pass i samma repo (S2.2), bara med skäl som står i rapporten.
//                                         Det passet äger inte inkorgen: stämpeln får en tom inkorgslista.
//   node scripts/pass-vakt.mjs slut       passets sista kontroll: inkorg, rapport, rent träd, inga egna processer kvar
//   node scripts/pass-vakt.mjs pre-push   anropas av .githooks/pre-push med samma stdin som git ger kroken
//   node scripts/pass-vakt.mjs rapport <fil>   provar en rapport mot kraven innan den committas
//
// Spärrarna i pre-push (nödfall: git push --no-verify, och det står i rapporten):
//   PAS-1  passet är startat med `start` (stämpeln är högst 16 timmar gammal)
//   INK-2  varje besked som låg i inkorgen vid start är flyttat till klart/ eller fört in i docs/backlogg.md med filnamnet
//   GRI-1  en push som ändrar annat än scratchpad/ och .md-filer har en granskningsfil scratchpad/pass-<v>/grind*.md med GODKÄND
//   RAP-2  en ny rapport har sammanfattning (HEAD, svit, grind, deploy, Kräver Lars), kartläggning, relevanstabell, tidslogg och
//          Förbättringsförslag sist
//   RAP-3  en rapport som redan finns på origin ändras eller tas aldrig bort
//   GREN-1 plattformsbesked står på master (1.2.0). `start` byter tillbaka med git switch utan force och varnar, eller stoppar om bytet
//          inte går; pre-push och slut nekar, eftersom inkorgen annars prövas mot fel innehåll. 2026-12-05 stod den delade klonen på
//          en gammal gren main från 10.29 till 10.36 UTC, och alla inkorgar visade gammalt innehåll.
//
// Stämpeln ligger per arbetsträd (git rev-parse --absolute-git-dir, 1.1.0). Före 1.1.0 delade alla träd .git/pass-vakt/start.json, och
// ett andra pass skrev över det förstas stämpel (regelgranskningen 2026-12-04, G3). `start` nekar när ett annat träd i samma repo har en
// färsk stämpel (S2.2, högst ett pass per repo), utom med --parallellt <skäl>.
//
// Inställningar i <repo>/.pass-vakt.json (valfri): { "inkorg": "<mapp under plattformsbesked>" }. Utan filen är mappen repots namn.
// Miljö för prov: PASS_VAKT_BESKED (plattformsbesked), PASS_VAKT_NU (ms sedan 1970), PASS_VAKT_UTAN_NAT=1 (ingen fetch eller pull).

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const VERSION = '1.2.0'
export const STAMPEL_MAX_TIMMAR = 16
const NOLL = /^0+$/

// ---------- rena funktioner (provas i scripts/mall/pass-vakt.test.mjs) ----------

/** En rapport ligger direkt i scratchpad/ och heter <Prefix>-pass-<version>-ÅÅÅÅMMDD-TTMM.md, eller <Prefix>-granskning-<ämne>-ÅÅÅÅMMDD-TTMM.md
 *  för en granskning utan version (S10.1, G7 i regelgranskningen 2026-12-04). */
export const arRapport = (fil) =>
  /^scratchpad\/[A-Za-z0-9-]+-(pass|granskning)-[^/]+-\d{8}-\d{4}\.md$/.test(fil) && !basename(fil).startsWith('BESKED-')

/** S2.2: färska stämplar från andra arbetsträd i samma repo. `stamplar` är [{ gitdir, s }], `egen` trädets egen git-katalog. */
export const andraPass = (stamplar, egen, nu) =>
  stamplar.filter(({ gitdir, s }) => gitdir !== egen && s && typeof s.tid === 'number' && (nu - s.tid) / 3600_000 <= STAMPEL_MAX_TIMMAR)

/** Rubrikerna en rapport måste ha (S10, S5.1, S11.2, regel 6.3). Varje rad är [namn, mönster mot rubrikraden]. */
export const RAPPORT_RUBRIKER = [
  ['Kräver Lars', /kräver lars/i],
  ['Kartläggning', /kartl[äa]gg/i],
  ['Relevanstabell', /relevans/i],
  ['Tidslogg', /tidslogg/i],
  ['Förbättringsförslag', /förbättringsförslag/i],
]
/** Orden som ska stå i sammanfattningen överst (före första rubriken på nivå två). */
export const SAMMANFATTNING_ORD = [
  ['HEAD', /\bHEAD\b/],
  ['svit', /svit/i],
  ['grind', /grind/i],
  ['deploy', /deploy|utrullning/i],
  ['Kräver Lars', /kräver lars/i],
]

/** Det som saknas i en rapport. Tom lista betyder godkänd. */
export function rapportFel(text) {
  const fel = []
  const rader = text.split('\n')
  const rubriker = rader.filter((r) => /^#{2,3}\s/.test(r))
  const forsta = rader.findIndex((r) => /^##\s/.test(r))
  const topp = rader.slice(0, forsta < 0 ? rader.length : forsta).join('\n')
  // Står sammanfattningen under en egen rubrik räknas den rubrikens stycke också.
  const sIdx = rader.findIndex((r) => /^##\s+sammanfattning/i.test(r))
  let sammanfattning = topp
  if (sIdx >= 0) {
    const nasta = rader.findIndex((r, i) => i > sIdx && /^##\s/.test(r))
    sammanfattning += `\n${rader.slice(sIdx, nasta < 0 ? rader.length : nasta).join('\n')}`
  }
  for (const [namn, re] of SAMMANFATTNING_ORD) if (!re.test(sammanfattning)) fel.push(`sammanfattningen överst nämner inte ${namn}`)
  for (const [namn, re] of RAPPORT_RUBRIKER) if (!rubriker.some((r) => re.test(r))) fel.push(`rubriken ${namn} saknas`)
  const sistaNiva2 = rader.filter((r) => /^##\s/.test(r)).pop() ?? ''
  if (!/förbättringsförslag/i.test(sistaNiva2)) fel.push('Förbättringsförslag är inte sista rubriken')
  return fel
}

/** Besked som låg i inkorgen vid start och fortfarande ligger där utan att vara förda in i backloggen med filnamnet. */
export function oklaradeBesked(vidStart, inkorgNu, backlogg = '') {
  const nu = new Set(inkorgNu)
  return vidStart.filter((n) => nu.has(n) && !backlogg.includes(n.replace(/\.(md|json)$/, '')))
}

/** INK-3 (regelrättningen 2026-12-04, B102 låg obyggt fast beskedet flyttats till klart/): ett besked i klart/ har ett kvitto, antingen
 *  i filen <besked>.kvitto bredvid det eller på en rad i beskedet som börjar med "Kvitto:". Kvittot är ett backloggnummer som står i
 *  docs/backlogg.md (till exempel B102 eller T-198), AVVISAT med skäl, eller INFO. Ut: null när kvittot duger, annars felet. */
export function kvittoFel(beskedText, kvittoText, backlogg) {
  const rader = [
    ...String(kvittoText).split('\n'),
    ...String(beskedText).split('\n').filter((r) => /^\s*kvitto:/i.test(r)),
  ].map((r) => r.replace(/^\s*kvitto:\s*/i, '').trim()).filter(Boolean)
  if (!rader.length) return 'kvitto saknas (backloggnummer, AVVISAT med skäl eller INFO i <besked>.kvitto)'
  for (const r of rader) {
    if (/^INFO\b/.test(r)) return null
    if (/^AVVISAT\b/.test(r)) {
      if (r.replace(/^AVVISAT[\s:,.-]*/, '').length >= 5) return null
      continue
    }
    const id = r.match(/^([A-Z]{1,3}-?\d+)\b/)
    if (id && new RegExp(`(^|[^A-Za-z0-9-])${id[1]}(?![0-9])`).test(backlogg)) return null
  }
  return `kvittot "${rader[0].slice(0, 40)}" är varken ett backloggnummer som finns i docs/backlogg.md, AVVISAT med skäl eller INFO`
}

/** Filer som inte kräver granskning: scratchpad/ och Markdown. Allt annat (kod, workflow, krokar, inställningar) kräver grinden. */
export const behoverGrind = (filer) => filer.some((f) => !f.startsWith('scratchpad/') && !f.endsWith('.md'))

export const arGrindfil = (fil) => /^scratchpad\/pass-[^/]+\/grind[^/]*\.md$/.test(fil)

/** En granskningsfil är godkänd när en rad börjar med GODKÄND (inte UNDERKÄND) och ingen rad börjar med UNDERKÄND. */
export function grindGodkand(text) {
  const rader = text.split('\n').map((r) => r.replace(/^[\s>*#_-]+/, ''))
  return rader.some((r) => r.startsWith('GODKÄND')) && !rader.some((r) => r.startsWith('UNDERKÄND'))
}

/** git diff --name-status -z ger status och sökväg; namnbyten ger två sökvägar. Ut: [{ status, fil, fran? }]. */
export function lasNamnStatus(utdata) {
  const delar = utdata.split('\0').filter(Boolean)
  const ut = []
  for (let i = 0; i < delar.length; ) {
    const status = delar[i++]
    if (/^[RC]/.test(status)) {
      ut.push({ status: status[0], fran: delar[i], fil: delar[i + 1] })
      i += 2
    } else ut.push({ status: status[0], fil: delar[i++] })
  }
  return ut
}

/** GREN-1 (1.2.0): plattformsbesked står alltid på master. `gren` är klonens gren, '' för lös HEAD och null när katalogen saknas
 *  eller inte är en klon (då prövas inget). */
export const BESKED_GREN = 'master'
export function beskedGrenFel(gren) {
  if (gren === null || gren === BESKED_GREN) return null
  return `plattformsbesked står på grenen ${gren || '(lös HEAD)'} i stället för ${BESKED_GREN}, så inkorgen visar fel innehåll (GREN-1)`
}

/** RAP-3: rapporter som fanns på origin och som pushen ändrar, tar bort eller byter namn på. */
export const andradeRapporter = (andringar, paOrigin) =>
  andringar
    .filter((a) => (a.status === 'M' || a.status === 'D' || a.status === 'R') && arRapport(a.fran ?? a.fil))
    .map((a) => a.fran ?? a.fil)
    .filter((f) => paOrigin.has(f))

/** Lyssnande uttag ur `ss -ltnpH`: [{ adress, pid }]. */
export function lasUttag(ss) {
  const ut = []
  for (const rad of ss.split('\n')) {
    const kol = rad.trim().split(/\s+/)
    if (kol.length < 4) continue
    for (const m of rad.matchAll(/pid=(\d+)/g)) ut.push({ adress: kol[3], pid: Number(m[1]) })
  }
  return ut
}

/** Det som inte går att göra till spärr och därför skrivs ut vid varje start (projektinstruktionerna och standarden). */
export const RUTINER = [
  'Läs CLAUDE.md, förra rapporten och PLATTFORMSSTANDARD om versionen är ny.',
  'Varje besked i inkorgen tas in eller avvisas med skäl och flyttas till klart/. Det som kräver Lars förs in i backloggen med filnamnet.',
  'Kartlägg systrarna före allt nytt (regel 41, 42, 42b). Rapporten får en kartläggningstabell.',
  'En byggare i taget. Granskare i egen kontext före commit, högst tre rundor. Granskningen sparas i scratchpad/pass-<v>/grind*.md.',
  'Hela sviten en gång före push. En push och en deploy per pass plus rapporten. Extra push bara för röd CI.',
  'Ett nekat kommando redovisas och lämnas. Inga $-expansioner, aldrig .env eller env, hemligheter skrivs aldrig ut.',
  'Döda bara egna processer, provservrar på 127.0.0.1 och ledig port. Inget lever kvar efter passet.',
  'Väntar något på Lars: DU BEHÖVS med exakt kommando. Inget står still i tysthet.',
  'Rapporten skrivs en gång, sist relevanstabell och besked till systrarna, Förbättringsförslag sist. Kör pass-vakt slut.',
]

// ---------- git och filer ----------

const NU = () => Number(process.env.PASS_VAKT_NU || Date.now())

function git(args, cwd, { tyst = false, tid = 60_000 } = {}) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', tyst ? 'ignore' : 'pipe'], timeout: tid, maxBuffer: 50e6 })
  } catch {
    return null
  }
}

const lasText = (fil) => {
  try {
    return readFileSync(fil, 'utf8')
  } catch {
    return ''
  }
}
const lasLista = (mapp) => {
  try {
    return readdirSync(mapp).filter((n) => /\.(md|json)$/.test(n)).sort()
  } catch {
    return null
  }
}

export function miljo(rotIn) {
  const rot = (git(['rev-parse', '--show-toplevel'], rotIn ?? process.cwd(), { tyst: true }) ?? '').trim()
  if (!rot) throw new Error('pass-vakt: körs inte i ett git-repo')
  const gemensam = (git(['rev-parse', '--git-common-dir'], rot) ?? '.git').trim()
  const gitdir = isAbsolute(gemensam) ? gemensam : resolve(rot, gemensam)
  // Trädets egen git-katalog: i huvudklonen samma som gitdir, i ett arbetsträd .git/worktrees/<namn>.
  const egen = (git(['rev-parse', '--absolute-git-dir'], rot) ?? '').trim() || gitdir
  let installningar = {}
  try {
    installningar = JSON.parse(lasText(join(rot, '.pass-vakt.json')) || '{}')
  } catch {
    throw new Error('pass-vakt: .pass-vakt.json går inte att läsa som JSON')
  }
  // I ett arbetsträd är repots namn huvudklonens katalog, inte trädets.
  const repo = basename(resolve(gitdir, '..'))
  const besked = process.env.PASS_VAKT_BESKED || join(homedir(), 'dev', 'plattformsbesked')
  const inkorgNamn = installningar.inkorg || repo
  return { rot, gitdir, egen, repo, besked, inkorg: join(besked, inkorgNamn, 'inkorg'), inkorgNamn, stampel: join(egen, 'pass-vakt', 'start.json') }
}

const lasStampel = (m) => {
  try {
    return JSON.parse(readFileSync(m.stampel, 'utf8'))
  } catch {
    return null
  }
}
const skrivStampel = (m, s) => {
  mkdirSync(join(m.egen, 'pass-vakt'), { recursive: true })
  writeFileSync(m.stampel, `${JSON.stringify(s, null, 2)}\n`)
}

/** Alla stämplar i repot: huvudklonens och varje arbetsträds. */
function allaStamplar(m) {
  const kataloger = [m.gitdir]
  try {
    for (const n of readdirSync(join(m.gitdir, 'worktrees'))) kataloger.push(join(m.gitdir, 'worktrees', n))
  } catch {}
  return kataloger.map((gitdir) => {
    try {
      return { gitdir, s: JSON.parse(readFileSync(join(gitdir, 'pass-vakt', 'start.json'), 'utf8')) }
    } catch {
      return { gitdir, s: null }
    }
  })
}

function standardgren(rot) {
  const ref = (git(['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD'], rot, { tyst: true }) ?? '').trim()
  if (ref) return ref.replace('refs/remotes/origin/', '')
  return git(['rev-parse', '--verify', '--quiet', 'refs/remotes/origin/main'], rot, { tyst: true }) ? 'main' : 'master'
}

/** git i plattformsbesked med uttrycklig --git-dir och --work-tree. I pre-push sätter git GIT_DIR till repots egen katalog, och
 *  utan flaggorna läste vakten då repots gren i stället för plattformsbeskeds (första pushen med 1.2.0, pass 0.7.86). */
const beskedGit = (m, args) => ['--git-dir', join(m.besked, '.git'), '--work-tree', m.besked, ...args]

/** Klonens gren för GREN-1. null när plattformsbesked saknas eller inte har en egen .git. */
function beskedGren(m) {
  if (!existsSync(join(m.besked, '.git'))) return null
  return (git(beskedGit(m, ['symbolic-ref', '--short', '--quiet', 'HEAD']), m.besked, { tyst: true }) ?? '').trim()
}

const stampelFel = (s) => {
  if (!s) return 'passet är inte startat: kör node scripts/pass-vakt.mjs start först (PAS-1)'
  const timmar = (NU() - s.tid) / 3600_000
  if (timmar > STAMPEL_MAX_TIMMAR) return `passets start är ${Math.round(timmar)} timmar gammal: kör pass-vakt start igen (PAS-1)`
  return null
}

function inkorgFel(m, s) {
  const nu = lasLista(m.inkorg)
  if (nu === null) return []
  const backlogg = lasText(join(m.rot, 'docs', 'backlogg.md'))
  const fel = oklaradeBesked(s?.inkorg ?? [], nu, backlogg).map((n) => `besked ej taget eller avvisat: ${m.inkorgNamn}/inkorg/${n} (INK-2)`)
  // INK-3: varje besked från starten som nu ligger i klart/ har ett kvitto.
  const klart = join(m.besked, m.inkorgNamn, 'klart')
  for (const n of s?.inkorg ?? []) {
    if (!existsSync(join(klart, n))) continue
    const f = kvittoFel(lasText(join(klart, n)), lasText(join(klart, `${n}.kvitto`)), backlogg)
    if (f) fel.push(`${m.inkorgNamn}/klart/${n}: ${f} (INK-3)`)
  }
  return fel
}

// ---------- kommandon ----------

export function start(m, { utanNat = false, parallellt = '' } = {}) {
  const fel = []
  const varningar = []
  // S2.2: högst ett pass per repo. Ett annat träd med färsk stämpel nekar start, utom med --parallellt <skäl>.
  for (const { gitdir, s } of andraPass(allaStamplar(m), m.egen, NU())) {
    const vem = `${s.trad ?? gitdir}, startad ${new Date(s.tid).toISOString()}`
    if (parallellt) varningar.push(`ett annat pass kör i repot (${vem}). Parallellt pass med skälet: ${parallellt}. Skriv det under Avvikelser.`)
    else fel.push(`ett annat pass kör redan i repot (${vem}): högst ett pass per repo (S2.2). Vänta, eller start --parallellt <skäl>`)
  }
  if ((git(['status', '--porcelain'], m.rot) ?? 'x').trim()) fel.push('arbetsträdet är inte rent (git status)')
  const gren = standardgren(m.rot)
  if (!utanNat && git(['fetch', '--quiet', 'origin', gren], m.rot, { tid: 90_000 }) === null) varningar.push(`git fetch origin ${gren} misslyckades`)
  const head = (git(['rev-parse', 'HEAD'], m.rot) ?? '').trim()
  const origin = (git(['rev-parse', '--verify', '--quiet', `origin/${gren}`], m.rot, { tyst: true }) ?? '').trim()
  if (origin && head !== origin) {
    const innehaller = git(['merge-base', '--is-ancestor', origin, head], m.rot, { tyst: true }) !== null
    if (!innehaller) fel.push(`HEAD ${head.slice(0, 7)} saknar origin/${gren} ${origin.slice(0, 7)}: hämta main först`)
    else varningar.push(`HEAD ${head.slice(0, 7)} ligger före origin/${gren} ${origin.slice(0, 7)} (fortsatt gren)`)
  }
  // Förra rapporten och dess commit (regel 2.6).
  const sparade = (git(['ls-files', 'scratchpad'], m.rot) ?? '').split('\n').filter(arRapport)
  const senaste = sparade.sort((a, b) => a.slice(-17).localeCompare(b.slice(-17))).pop()
  if (senaste) {
    const c = (git(['log', '-1', '--format=%h', '--', senaste], m.rot) ?? '').trim()
    console.log(`Förra rapporten: ${senaste} (commit ${c})`)
  } else varningar.push('ingen tidigare rapport hittades i scratchpad/')
  // Inkorgen (regel 7.3, S3.2).
  if (existsSync(m.besked)) {
    // GREN-1: klonen byts tillbaka till master utan force (git vägrar hellre än skriver över andras ändringar).
    const gf = beskedGrenFel(beskedGren(m))
    let grenOk = !gf
    if (gf) {
      grenOk = git(beskedGit(m, ['switch', '--quiet', BESKED_GREN]), m.besked, { tyst: true }) !== null && !beskedGrenFel(beskedGren(m))
      if (grenOk) varningar.push(`${gf}. Bytt tillbaka till ${BESKED_GREN} med git switch`)
      else fel.push(`${gf}. Bytet till ${BESKED_GREN} gick inte, byt aldrig med force över andras ändringar`)
    }
    if (grenOk && !utanNat && git(beskedGit(m, ['pull', '--ff-only', '--quiet', 'origin', BESKED_GREN]), m.besked, { tid: 90_000 }) === null) varningar.push('git pull i plattformsbesked misslyckades')
  } else varningar.push(`plattformsbesked saknas på ${m.besked}`)
  const inkorg = lasLista(m.inkorg) ?? []
  console.log(`Inkorg ${m.inkorgNamn}: ${inkorg.length} besked`)
  for (const n of inkorg) console.log(`  ${n}`)
  // Standardkontrollen (S0). Utfallet visas; avvikelser rättas i passet eller skrivs i rapporten.
  const kontroll = [join(m.rot, 'scripts', 'standard-kontroll.mjs'), join(homedir(), 'dev', 'argo-bridge', 'scripts', 'standard-kontroll.mjs')].find(existsSync)
  if (kontroll && !utanNat) {
    try {
      console.log(execFileSync('node', [kontroll, '--repo', m.repo], { encoding: 'utf8', timeout: 180_000, stdio: ['ignore', 'pipe', 'pipe'] }))
    } catch (e) {
      console.log(`${e.stdout ?? ''}`)
      varningar.push('standardkontrollen visar avvikelser: rätta i passet eller skriv dem i rapporten')
    }
  }
  for (const v of varningar) console.log(`VARNING: ${v}`)
  if (fel.length) {
    for (const f of fel) console.error(`STOPP: ${f}`)
    return 1
  }
  // Ett parallellt pass äger inte inkorgen: det passet som redan kör tar beskeden (INK-2 gäller det passet).
  skrivStampel(m, { version: VERSION, tid: NU(), head, trad: m.rot, inkorg: parallellt ? [] : inkorg, pushar: 0, ...(parallellt ? { parallellt } : {}) })
  console.log(`\nPassvakten ${VERSION}: passet är startat ${new Date(NU()).toISOString()}. Rutiner som inte går att spärra:`)
  RUTINER.forEach((r, i) => console.log(`  ${i + 1}. ${r}`))
  return 0
}

/** pre-push. `rader` är krokens stdin: <lokal ref> <lokal sha> <fjärr-ref> <fjärr-sha>. */
export function prePush(m, rader) {
  // En push som bara tar bort grenar pushar inga commits och kräver inget pass.
  if (rader.length && rader.every((r) => NOLL.test(r.trim().split(/\s+/)[1] ?? ''))) return 0
  const fel = []
  const s = lasStampel(m)
  const sf = stampelFel(s)
  if (sf) fel.push(sf)
  const gf = beskedGrenFel(beskedGren(m))
  if (gf) fel.push(gf)
  fel.push(...inkorgFel(m, s))
  const gren = standardgren(m.rot)
  const paOrigin = new Set((git(['ls-tree', '-r', '--name-only', `origin/${gren}`, '--', 'scratchpad'], m.rot, { tyst: true }) ?? '').split('\n').filter(Boolean))
  for (const rad of rader) {
    const [, lokal, , fjarr] = rad.trim().split(/\s+/)
    if (!lokal || NOLL.test(lokal)) continue
    let bas = fjarr && !NOLL.test(fjarr) && git(['cat-file', '-e', `${fjarr}^{commit}`], m.rot, { tyst: true }) !== null ? fjarr : null
    if (!bas) bas = (git(['merge-base', lokal, `origin/${gren}`], m.rot, { tyst: true }) ?? '').trim() || null
    if (!bas) continue
    // Bara det pushen själv ändrar räknas: en fil som är likadan som på origin/<standardgren> kom dit genom en merge av main
    // (granskare runda 1). Saknas origin-grenen räknas allt.
    const motOrigin = git(['diff', '--name-only', '-z', `origin/${gren}`, lokal], m.rot, { tyst: true })
    const egna = motOrigin === null ? null : new Set(motOrigin.split('\0').filter(Boolean))
    const andringar = lasNamnStatus(git(['diff', '--name-status', '-z', '-M', bas, lokal], m.rot) ?? '').filter(
      (a) => !egna || egna.has(a.fil) || (a.fran && egna.has(a.fran)),
    )
    for (const f of andradeRapporter(andringar, paOrigin)) fel.push(`rapporten ${f} finns redan och ändras aldrig: skriv en ny fil som namnger den (RAP-3)`)
    for (const a of andringar.filter((x) => x.status === 'A' && arRapport(x.fil))) {
      const text = git(['show', `${lokal}:${a.fil}`], m.rot) ?? ''
      for (const f of rapportFel(text)) fel.push(`${a.fil}: ${f} (RAP-2)`)
    }
    const filer = andringar.map((a) => a.fil)
    if (behoverGrind(filer)) {
      const ok = andringar
        .filter((a) => a.status !== 'D' && arGrindfil(a.fil))
        .some((a) => grindGodkand(git(['show', `${lokal}:${a.fil}`], m.rot) ?? ''))
      if (!ok) fel.push('pushen ändrar kod men har ingen godkänd granskning i scratchpad/pass-<v>/grind*.md (GRI-1)')
    }
  }
  if (fel.length) {
    console.error('pass-vakt: pushen nekas.')
    for (const f of fel) console.error(`  ${f}`)
    console.error('Nödfall: git push --no-verify, och skälet står i rapporten under Avvikelser.')
    return 1
  }
  if (s) {
    s.pushar = (s.pushar ?? 0) + 1
    skrivStampel(m, s)
    if (s.pushar > 2) console.error(`pass-vakt: push nummer ${s.pushar} i passet. Extra push bara för röd CI (R12.4), skälet skrivs i rapporten.`)
  }
  return 0
}

export function slut(m) {
  const fel = []
  const s = lasStampel(m)
  const sf = stampelFel(s)
  if (sf) fel.push(sf)
  const gf = beskedGrenFel(beskedGren(m))
  if (gf) fel.push(gf)
  fel.push(...inkorgFel(m, s))
  if ((git(['status', '--porcelain'], m.rot) ?? 'x').trim()) fel.push('arbetsträdet är inte rent: committa rapporten och passets filer')
  // Passets rapport: en spårad rapport med tidsstämpel efter start.
  const rapporter = (git(['ls-files', 'scratchpad'], m.rot) ?? '').split('\n').filter(arRapport)
  const startStampel = s ? new Date(s.tid).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 13) : '99999999-9999'
  const nya = rapporter.filter((f) => f.slice(-16, -3) >= startStampel)
  if (!nya.length) fel.push('ingen rapport från det här passet är committad')
  for (const f of nya) for (const x of rapportFel(lasText(join(m.rot, f)))) fel.push(`${f}: ${x}`)
  // Processkontrollen (R12.5): inget lyssnande uttag får tillhöra en process som står i repot.
  let ss = ''
  try {
    ss = execFileSync('ss', ['-ltnpH'], { encoding: 'utf8', timeout: 10_000, stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    console.log('VARNING: ss gick inte att köra, processkontrollen hoppades över')
  }
  for (const { adress, pid } of lasUttag(ss)) {
    let cwd = ''
    try {
      cwd = readlinkSync(`/proc/${pid}/cwd`)
    } catch {
      continue
    }
    if (cwd === m.rot || cwd.startsWith(`${m.rot}/`)) fel.push(`process ${pid} lyssnar på ${adress} och står i repot: stoppa den`)
  }
  if (fel.length) {
    for (const f of fel) console.error(`STOPP: ${f}`)
    return 1
  }
  console.log(`Passvakten: passet är avslutat. Rapport: ${nya.join(', ')}. Pushar i passet: ${s.pushar ?? 0}.`)
  rmSync(m.stampel, { force: true })
  return 0
}

function main(argv) {
  const [kommando, arg, ...rest] = argv
  if (kommando === 'rapport') {
    if (!arg || !statSync(arg, { throwIfNoEntry: false })) {
      console.error('Använd: node scripts/pass-vakt.mjs rapport <fil>')
      return 2
    }
    const fel = rapportFel(readFileSync(arg, 'utf8'))
    for (const f of fel) console.error(`SAKNAS: ${f}`)
    if (!fel.length) console.log('Rapporten uppfyller kraven (RAP-2).')
    return fel.length ? 1 : 0
  }
  const m = miljo()
  const utanNat = process.env.PASS_VAKT_UTAN_NAT === '1'
  if (kommando === 'start') {
    if (arg && arg !== '--parallellt') {
      console.error('Använd: node scripts/pass-vakt.mjs start [--parallellt <skäl>]')
      return 2
    }
    const parallellt = arg === '--parallellt' ? rest.join(' ').trim() : ''
    if (arg === '--parallellt' && !parallellt) {
      console.error('start --parallellt kräver ett skäl, som också står i rapporten under Avvikelser.')
      return 2
    }
    return start(m, { utanNat, parallellt })
  }
  if (kommando === 'slut') return slut(m)
  if (kommando === 'pre-push') return prePush(m, readFileSync(0, 'utf8').split('\n').filter((r) => r.trim()))
  console.error('Använd: node scripts/pass-vakt.mjs start|slut|pre-push|rapport <fil>')
  return 2
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2))
