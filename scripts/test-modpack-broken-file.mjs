/**
 * Prueft die Meldungen beim Import einer kaputten oder falschen Modpack-Datei:
 *
 *   node scripts/test-modpack-broken-file.mjs
 *
 * Eine beschaedigte ZIP zeigte bis 1.0.27 auch in der deutschen Oberflaeche
 * die rohe englische Meldung der ZIP-Bibliothek ("ADM-ZIP: Invalid or
 * unsupported zip format. No END header found"). Jetzt kommt ein deutscher
 * Satz mit naechstem Schritt, fuer .zip wie fuer .mrpack.
 */
import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const work = mkdtempSync(join(tmpdir(), 'lg-modpack-broken-'))

const problems = []
const notes = []
function check(ok, message) {
  if (!ok) problems.push(message)
}

try {
  const require = createRequire(import.meta.url)
  const esbuild = require('esbuild')
  const AdmZip = require('adm-zip')

  const userData = join(work, 'userData')
  mkdirSync(userData, { recursive: true })
  const shim = join(work, 'electron-shim.js')
  writeFileSync(
    shim,
    `const path = ${JSON.stringify(userData)}
     module.exports = {
       app: { getPath: () => path, getVersion: () => '0.0.0-test', isPackaged: false, getName: () => 'launch-gabi', getLocale: () => 'de' },
       safeStorage: { isEncryptionAvailable: () => false },
       shell: {}, dialog: {}, BrowserWindow: { getAllWindows: () => [] },
       ipcMain: { handle() {}, on() {} },
       desktopCapturer: {}, globalShortcut: {}, Notification: class {}, net: {}
     }`
  )
  const entry = join(work, 'entry.js')
  writeFileSync(entry, `module.exports = require(${JSON.stringify(join(root, 'src/main/core/modpack.ts'))})`)
  const out = join(work, 'bundle.cjs')
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    outfile: out,
    alias: { '@shared': join(root, 'src/shared'), electron: shim },
    external: ['original-fs'],
    logLevel: 'error'
  })
  const { importModpack } = require(out)

  const messageOf = async (file) => {
    try {
      await importModpack(file)
      return null
    } catch (err) {
      return String(err?.message ?? err)
    }
  }

  // 1. Cut-off download with a .zip name.
  const brokenZip = join(work, 'kaputt.zip')
  writeFileSync(brokenZip, 'PK\u0003\u0004 abgeschnitten')
  // 2. Same with a .mrpack name.
  const brokenMrpack = join(work, 'kaputt.mrpack')
  writeFileSync(brokenMrpack, 'gar kein Archiv')
  // 3. A real zip that is no modpack.
  const plain = new AdmZip()
  plain.addFile('readme.txt', Buffer.from('hallo'))
  const plainZip = join(work, 'kein-modpack.zip')
  plain.writeZip(plainZip)
  // 4. A real .mrpack without its index.
  const noIndex = join(work, 'ohne-index.mrpack')
  plain.writeZip(noIndex)

  for (const [label, file, expect] of [
    ['kaputte .zip', brokenZip, /beschädigt oder unvollständig/],
    ['kaputte .mrpack', brokenMrpack, /beschädigt oder unvollständig/],
    ['ZIP ohne Modpack', plainZip, /kein Modpack/],
    ['.mrpack ohne Liste', noIndex, /erneut herunter/]
  ]) {
    const message = await messageOf(file)
    notes.push(`${label}: ${message}`)
    check(message !== null, `${label}: Import meldete Erfolg`)
    check(!/ADM-ZIP|Invalid|END header|signature/i.test(message ?? ''), `${label}: rohe Bibliotheksmeldung: ${message}`)
    check(expect.test(message ?? ''), `${label}: unerwartete Meldung: ${message}`)
  }
} catch (err) {
  problems.push(`Testlauf abgebrochen: ${err?.stack ?? err}`)
} finally {
  try {
    rmSync(work, { recursive: true, force: true })
  } catch {
    // best effort cleanup
  }
}

console.log('\n=== Beobachtungen ===')
for (const note of notes) console.log(`  - ${note}`)
console.log('\n=== Probleme ===')
if (problems.length === 0) console.log('  keine')
else for (const problem of problems) console.log(`  X ${problem}`)

console.log(`\nERGEBNIS: ${problems.length === 0 ? 'BESTANDEN' : `FEHLGESCHLAGEN (${problems.length})`}`)
process.exitCode = problems.length === 0 ? 0 : 1
