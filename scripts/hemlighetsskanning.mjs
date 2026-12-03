// Hemlighetsskanning (B57, T1): letar efter nycklar och lösenord i alla filer git spårar (`git ls-files`), och med `--historik` i alla
// tillagda rader i hela historiken (`git log --all -p`). **Ingen syster har en skanning** (kartlagd 2026-11-26 med `kartlagg-systrar.mjs`:
// leadengine och speltips listar den som lucka, headlessargo, headlessauto och quartermaster har inte sökt), så den är byggd här, och
// systrarna kan kopiera den enligt 42b. Ett eget skript och inget externt verktyg: inget nedladdat körbart i CI, ingen licens, inget konto.
//
// Skriver bara fil, rad och mönstrets namn, aldrig träffens text. Utgångskod 1 vid träff. En rad kan godkännas med kommentaren
// `hemlighetsskanning:ok <skäl>` på samma rad (påhittade provvärden); skälet är obligatoriskt.
//
//   node scripts/hemlighetsskanning.mjs              spårade filer (körs i CI)
//   node scripts/hemlighetsskanning.mjs --historik   hela historiken (körs för hand)
import { execFileSync } from 'node:child_process'

// Engelska och svenska namn: repots egna hemligheter heter SPARRLISTA_NYCKEL och PORTAL_KOD_NYCKEL.
const NYCKELORD = '(?:SECRET|TOKEN|PASSWORD|PASSWD|API_?KEY|PRIVATE_KEY|ACCESS_KEY|CLIENT_SECRET|NYCKEL|LOSENORD|LOSEN|HEMLIGHET)'

/** Mönster med namn. Allt som inte är en känd nyckelform är ett generellt `NAMN = långt värde`-mönster längst ner. */
export const MONSTER = [
  { namn: 'privat nyckel (PEM)', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY/ },
  { namn: 'AWS-nyckel-id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { namn: 'GitHub-token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/ },
  { namn: 'Anthropic-nyckel', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { namn: 'OpenAI-lik nyckel', re: /\bsk-[A-Za-z0-9]{32,}\b/ },
  { namn: 'Resend-nyckel', re: /\bre_[A-Za-z0-9]{20,}\b/ },
  { namn: 'Stripe-nyckel (live)', re: /\b[sr]k_live_[A-Za-z0-9]{16,}/ },
  { namn: 'Slack-token', re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/ },
  { namn: 'Google API-nyckel', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  {
    namn: 'databasadress med lösenord utanför den egna datorn',
    re: /\bpostgres(?:ql)?:\/\/[^:\s/@'"]+:[^@\s'"]{4,}@(?!127\.0\.0\.1|localhost|\[::1\])[A-Za-z0-9.-]+/,
    // Påhittade värdar (RFC 2606: example, .test, .invalid) och provvärden som heter fejk.
    utom: /example|\.test\b|\.invalid\b|fejk/i,
  },
  {
    namn: 'nyckelord med långt värde',
    // Värdet ska innehålla en siffra: ett långt namn i versaler (en beskrivning av en variabel) är ingen hemlighet.
    re: new RegExp(`${NYCKELORD}[A-Z0-9_]*["']?\\s*[=:]\\s*["'\`]?(?=[A-Za-z0-9+/_.=-]*\\d)[A-Za-z0-9+/_.=-]{32,}["'\`]?`, 'i'),
    // Prövas bara mot själva träffen (nyckelordet och värdet), aldrig mot resten av raden: en kommentar som säger "example" gör
    // inte en riktig nyckel på samma rad godkänd. Platshållare, påhittade värden och kontrollsummor är inga hemligheter.
    utom: /exempel|example|ci-engangsvarde|plats-?hallare|placeholder|0123456789abcdef|xxxxxxxx|sha-?(?:1|256|512)|integrity|digest|\.dump\.enc/i,
    // Läser ur miljön eller en mall: ingen litteral hemlighet.
    utomRad: /process\.env|import\.meta\.env|\$\{|<[a-z-]+>/,
  },
]

const GODKAND = /hemlighetsskanning:ok\s+\S{3,}/

/** Träffar i en text: `{ rad, namn }` per rad och mönster, utan träffens text. */
export const skanna = (text) => {
  const traffar = []
  text.split('\n').forEach((rad, i) => {
    if (GODKAND.test(rad)) return
    for (const m of MONSTER) {
      const traff = m.re.exec(rad)
      if (!traff) continue
      if (m.utom && m.utom.test(traff[0])) continue
      if (m.utomRad && m.utomRad.test(rad)) continue
      traffar.push({ rad: i + 1, namn: m.namn })
    }
  })
  return traffar
}

const UTAN_SKANNING = /(?:^|\/)(?:package-lock\.json|\.env\.example)$|\.(?:png|jpe?g|gif|webp|ico|woff2?|ttf|pdf|zip|gz|map)$/i

const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 })

const skannaTrad = () => {
  const fynd = []
  for (const fil of git(['ls-files', '-z']).split('\0').filter(Boolean)) {
    if (UTAN_SKANNING.test(fil)) continue
    let text
    try {
      text = git(['show', `:${fil}`])
    } catch {
      continue
    }
    if (text.includes('\0')) continue
    for (const t of skanna(text)) fynd.push({ fil, ...t })
  }
  return fynd
}

const skannaHistorik = () => {
  const fynd = []
  let fil = ''
  let rad = 0
  for (const l of git(['log', '--all', '-p', '--no-color', '--format=commit %h', '-U0']).split('\n')) {
    if (l.startsWith('commit ')) fil = `${l.slice(7)}:`
    else if (l.startsWith('+++ b/')) fil = `${fil.split(':')[0]}:${l.slice(6)}`
    else if (l.startsWith('@@')) rad = Number(/\+(\d+)/.exec(l)?.[1] ?? 0) - 1
    else if (l.startsWith('+') && !l.startsWith('+++')) {
      rad++
      if (UTAN_SKANNING.test(fil)) continue
      for (const t of skanna(l.slice(1))) fynd.push({ fil, rad, namn: t.namn })
    }
  }
  return fynd
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const historik = process.argv.includes('--historik')
  const fynd = historik ? skannaHistorik() : skannaTrad()
  console.log(`Hemlighetsskanning (${historik ? 'historiken' : 'spårade filer'}): ${fynd.length} träffar.`)
  for (const f of fynd) console.error(`  ${f.fil}:${f.rad}  ${f.namn}`)
  process.exit(fynd.length ? 1 : 0)
}
