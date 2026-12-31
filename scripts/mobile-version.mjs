/**
 * Traegt fertige Dateien von BBHF Mobile auf launchgabi.com/mobile ein:
 *
 *   node scripts/mobile-version.mjs "C:\...\bbhf-mobile-mc26.3-0.7.2.jar" [weitere.jar ...]
 *
 * Kopiert jede Datei nach docs/mobile/dateien/, liest Version, Minecraft-
 * Version, Loader und Mindestversionen aus der Mod selbst (fabric.mod.json),
 * rechnet Groesse und SHA-512 aus und schreibt je einen Eintrag in
 * docs/mobile/versionen.json. Fenster, Filter, Versionsliste und Neuigkeiten
 * der Seite entstehen allein aus dieser Liste.
 *
 * Optionen:
 *   --datum 2027-01-10        anderes Datum als heute
 *   --minecraft 26.3          wenn die Mod keine fabric.mod.json hat
 *   --loader neoforge         (NeoForge, Forge) oder sie ueberschrieben werden soll
 *   --version 0.7.2
 *   --ersetzen                eine gleichnamige, aber andere Datei ersetzen
 *
 * Nichts wird veroeffentlicht: online ist es erst nach Commit und Push.
 */
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const AdmZip = require('adm-zip')

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const listFile = join(root, 'docs', 'mobile', 'versionen.json')
const filesDir = join(root, 'docs', 'mobile', 'dateien')

const args = process.argv.slice(2)
const options = {}
const jars = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--ersetzen') options.ersetzen = true
  else if (args[i].startsWith('--')) options[args[i].slice(2)] = args[++i]
  else jars.push(args[i])
}
if (jars.length === 0) {
  console.log('Aufruf: node scripts/mobile-version.mjs <datei.jar> [weitere.jar ...]')
  process.exit(1)
}

const today = new Date().toISOString().slice(0, 10)
const date = options.datum ?? today
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`--datum muss wie 2027-01-10 aussehen, nicht ${date}`)

function fail(message) {
  console.error('FEHLER: ' + message)
  process.exit(1)
}

/** "~26.3", ">=0.19.3", "1.21.11" -> the plain version, or null for ranges. */
function plainVersion(range) {
  if (typeof range !== 'string') return null
  const match = /^\s*(?:~|\^|>=|=)?\s*(\d+(?:\.\d+)*)\s*$/.exec(range)
  return match ? match[1] : null
}

const list = existsSync(listFile)
  ? JSON.parse(readFileSync(listFile, 'utf8'))
  : { abhaengigkeiten: {}, loader: {}, dateien: [], neuigkeiten: [], galerie: [] }

mkdirSync(filesDir, { recursive: true })

for (const jar of jars) {
  if (!existsSync(jar) || !statSync(jar).isFile()) fail(`Datei nicht gefunden: ${jar}`)
  const name = basename(jar)
  if (!/^[\w.+-]+\.jar$/i.test(name)) fail(`Ungewoehnlicher Dateiname, bitte nur Buchstaben, Ziffern, Punkt, Plus und Minus: ${name}`)

  const data = readFileSync(jar)
  const entry = {
    version: options.version ?? null,
    datum: date,
    minecraft: options.minecraft ?? null,
    loader: options.loader ?? null,
    loaderAb: null,
    javaAb: null,
    braucht: [],
    datei: `dateien/${name}`,
    groesse: data.length,
    sha512: createHash('sha512').update(data).digest('hex')
  }

  const zip = new AdmZip(data)
  const fabric = zip.getEntry('fabric.mod.json')
  if (fabric) {
    const mod = JSON.parse(zip.readAsText(fabric).replace(/^\uFEFF/, ''))
    const depends = mod.depends ?? {}
    entry.version ??= mod.version
    entry.loader ??= 'fabric'
    entry.minecraft ??= plainVersion(depends.minecraft)
    entry.loaderAb = plainVersion(depends.fabricloader)
    const java = plainVersion(depends.java)
    entry.javaAb = java ? Number(java) : null
    if ('fabric-api' in depends) entry.braucht.push('fabric-api')
  } else {
    const toml = zip.getEntry('META-INF/neoforge.mods.toml') ?? zip.getEntry('META-INF/mods.toml')
    if (toml && !entry.version) entry.version = /^\s*version\s*=\s*"([^"]+)"/m.exec(zip.readAsText(toml))?.[1] ?? null
  }

  for (const field of ['version', 'minecraft', 'loader']) {
    if (!entry[field]) fail(`${name}: ${field} nicht erkannt, bitte mit --${field} angeben`)
  }
  entry.loader = entry.loader.toLowerCase()

  const target = join(filesDir, name)
  if (existsSync(target)) {
    const same = createHash('sha512').update(readFileSync(target)).digest('hex') === entry.sha512
    if (!same && !options.ersetzen) fail(`${name} liegt schon in dateien/, aber mit anderem Inhalt. Mit --ersetzen ueberschreiben.`)
  }
  copyFileSync(jar, target)

  const at = list.dateien.findIndex((f) => f.datei === entry.datei)
  if (at >= 0) list.dateien[at] = entry
  else list.dateien.push(entry)
  console.log(`${at >= 0 ? 'Ersetzt' : 'Neu'}: ${entry.version} fuer Minecraft ${entry.minecraft} (${entry.loader}), ${entry.groesse} Bytes`)
}

writeFileSync(listFile, JSON.stringify(list, null, 2) + '\n')
console.log(`Geschrieben: ${listFile}`)
