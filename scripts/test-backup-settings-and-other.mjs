/**
 * Prueft, dass Sicherungen Spieleinstellungen, Serverliste und auf Wunsch
 * alles Uebrige im Spielordner mitnehmen, mit echten Dateien auf der Platte:
 *
 *   node scripts/test-backup-settings-and-other.mjs
 *
 * Bis 1.0.27 packte eine Sicherung nur ganze Ordner. options.txt (Grafik,
 * Tastenbelegung) und servers.dat (Serverliste) liegen aber lose oben im
 * Spielordner und kamen deshalb nie mit, ebenso Daten von Mods wie Karten
 * von Minimap-Mods oder die Aufnahmen des Launchers.
 *
 * 1. Ohne Auswahl sind Welten, config, options.txt und servers.dat dabei.
 * 2. Nur "settings" bei leerem saves-Ordner ergibt eine Sicherung.
 * 3. "Alles" nimmt Mod-Daten, Aufnahmen und Data Packs mit, Logs,
 *    Absturzprotokolle und Zwischenspeicher nicht.
 * 4. Einspielen von "Alles" bringt Geloeschtes zurueck, legt seither
 *    Hinzugekommenes beiseite (steckt in der Sicherheitskopie) und laesst
 *    Logs in Ruhe.
 * 5. Eine alte Sicherung nur mit Welten und config laesst options.txt in Ruhe.
 * 6. Ein von Hand gepacktes Archiv ohne Liste wird nie als "other" gelesen.
 */
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const work = mkdtempSync(join(tmpdir(), 'lg-backup-settings-'))

const problems = []
const notes = []
function check(ok, message) {
  if (!ok) problems.push(message)
}

try {
  const require = createRequire(import.meta.url)
  const esbuild = require('esbuild')

  const userData = join(work, 'userData')
  mkdirSync(userData, { recursive: true })

  const shim = join(work, 'electron-shim.js')
  writeFileSync(
    shim,
    `const path = ${JSON.stringify(userData)}
     module.exports = {
       app: { getPath: () => path, getVersion: () => '0.0.0-test', isPackaged: false, getName: () => 'launch-gabi' },
       safeStorage: { isEncryptionAvailable: () => false },
       shell: {}, dialog: {}, BrowserWindow: { getAllWindows: () => [] },
       ipcMain: { handle() {}, on() {} },
       desktopCapturer: {}, globalShortcut: {}, Notification: class {}, net: {}
     }`
  )

  const entry = join(work, 'entry.js')
  writeFileSync(
    entry,
    `module.exports = {
       backups: require(${JSON.stringify(join(root, 'src/main/core/backups.ts'))}),
       archive: require(${JSON.stringify(join(root, 'src/main/core/archive.ts'))}),
       paths: require(${JSON.stringify(join(root, 'src/main/paths.ts'))})
     }`
  )
  const out = join(work, 'bundle.cjs')
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    outfile: out,
    alias: { '@shared': join(root, 'src/shared'), electron: shim },
    logLevel: 'error'
  })

  const { backups, archive, paths } = require(out)

  function makeInstance(id) {
    mkdirSync(paths.paths.instance(id), { recursive: true })
    writeFileSync(paths.paths.instanceFile(id), JSON.stringify({ name: id, mcVersion: '1.21.1', loader: 'fabric', installed: true }))
    const gameDir = paths.paths.gameDir(id)
    mkdirSync(gameDir, { recursive: true })
    return gameDir
  }
  const put = (file, text) => {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  const namesIn = async (instanceId, backup) =>
    (await archive.listEntriesStreaming(join(paths.paths.instanceBackups(instanceId), backup.fileName))).map((e) => e.name)
  const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null)

  // All before the first call: the instance list is read once and cached.
  const voll = makeInstance('voll')
  const server = makeInstance('nur-server')
  const alt = makeInstance('alt')
  const absturz = makeInstance('absturz')
  const ohneWelt = makeInstance('ohne-welt')

  put(join(voll, 'saves', 'Welt', 'level.dat'), 'WELT')
  put(join(voll, 'config', 'sodium.json'), 'MODKONFIG')
  put(join(voll, 'options.txt'), 'fov:90')
  put(join(voll, 'servers.dat'), 'SERVERLISTE')
  put(join(voll, 'mods', 'sodium.jar'), 'JAR')
  put(join(voll, 'xaero', 'minimap', 'wegpunkte.txt'), 'WEGPUNKTE')
  put(join(voll, 'recordings', 'clip.mp4'), 'CLIP')
  put(join(voll, 'datapacks', 'pack.zip'), 'PACK')
  put(join(voll, 'schematics', 'haus.litematic'), 'HAUS')
  put(join(voll, 'logs', 'latest.log'), 'LOG ALT')
  put(join(voll, 'crash-reports', 'crash.txt'), 'CRASH')
  put(join(voll, '.fabric', 'remap', 'x.jar'), 'CACHE')
  put(join(voll, 'downloads', 'serverpack.zip'), 'DOWNLOAD')
  put(join(voll, 'hs_err_pid1234.log'), 'JVM')
  put(join(voll, 'servers.dat_old'), 'ALT')

  // --- 1. Default ------------------------------------------------------
  const standard = await backups.createBackup('voll', {})
  const standardNames = await namesIn('voll', standard)
  check(standardNames.includes('options.txt'), 'Standard-Sicherung ohne options.txt')
  check(standardNames.includes('servers.dat'), 'Standard-Sicherung ohne servers.dat')
  check(standardNames.some((n) => n.startsWith('saves/')), 'Standard-Sicherung ohne Welten')
  check(standardNames.some((n) => n.startsWith('config/')), 'Standard-Sicherung ohne config')
  check(!standardNames.some((n) => n.startsWith('xaero/') || n.startsWith('mods/')), 'Standard-Sicherung nimmt mehr als gewählt mit')
  check(JSON.stringify(standard.includes) === JSON.stringify(['saves', 'config', 'settings']), `Standard-Liste ist ${JSON.stringify(standard.includes)}`)
  notes.push(`Standard: ${standard.includes.join(', ')} → ${standardNames.length} Einträge`)

  // --- 2. Settings only, no worlds --------------------------------------
  mkdirSync(join(server, 'saves'), { recursive: true })
  put(join(server, 'options.txt'), 'guiScale:2')
  put(join(server, 'servers.dat'), 'HYPIXEL')
  try {
    const nurEinstellungen = await backups.createBackup('nur-server', { includes: ['saves', 'settings'] })
    const names = await namesIn('nur-server', nurEinstellungen)
    check(names.includes('servers.dat'), 'Serverliste fehlt bei Instanz ohne Welten')
    check(nurEinstellungen.includes.includes('settings'), `Liste ohne Welten ist ${JSON.stringify(nurEinstellungen.includes)}`)
    notes.push(`Ohne Welten: ${names.join(', ')}`)
  } catch (err) {
    problems.push(`Sicherung nur mit Einstellungen scheiterte: ${err?.message ?? err}`)
  }

  // --- 3. Everything -----------------------------------------------------
  const allKeys = backups.BACKUP_TARGETS.map((t) => t.key)
  check(allKeys.length <= 10, `Mehr als 10 Schlüssel (${allKeys.length}), der Cloud-Server schneidet ab`)
  const alles = await backups.createBackup('voll', { includes: allKeys })
  const allesNames = await namesIn('voll', alles)
  for (const wanted of ['xaero/minimap/wegpunkte.txt', 'recordings/clip.mp4', 'datapacks/pack.zip', 'schematics/haus.litematic', 'mods/sodium.jar', 'options.txt']) {
    check(allesNames.includes(wanted), `"Alles" ohne ${wanted}`)
  }
  for (const unwanted of ['logs/', 'crash-reports/', '.fabric/', 'downloads/', 'hs_err_pid1234.log', 'servers.dat_old']) {
    check(!allesNames.some((n) => n === unwanted || n.startsWith(unwanted)), `"Alles" packt ${unwanted} mit`)
  }
  notes.push(`Alles: ${alles.includes.join(', ')} → ${allesNames.length} Einträge`)

  // --- 4. Restore everything ---------------------------------------------
  put(join(voll, 'options.txt'), 'fov:30 GEAENDERT')
  rmSync(join(voll, 'servers.dat'))
  rmSync(join(voll, 'xaero'), { recursive: true })
  put(join(voll, 'journeymap', 'karte.dat'), 'NEU SEIT DER SICHERUNG')
  put(join(voll, 'logs', 'latest.log'), 'LOG NEU')
  await backups.restoreBackup('voll', alles.id)
  check(read(join(voll, 'options.txt')) === 'fov:90', `options.txt nach Einspielen: ${read(join(voll, 'options.txt'))}`)
  check(read(join(voll, 'servers.dat')) === 'SERVERLISTE', 'servers.dat nicht zurück')
  check(read(join(voll, 'xaero', 'minimap', 'wegpunkte.txt')) === 'WEGPUNKTE', 'Wegpunkte nicht zurück')
  check(!existsSync(join(voll, 'journeymap')), 'Seither hinzugekommener Ordner blieb stehen')
  check(read(join(voll, 'logs', 'latest.log')) === 'LOG NEU', 'Logs wurden angefasst')
  check(read(join(voll, 'crash-reports', 'crash.txt')) === 'CRASH', 'crash-reports wurden angefasst')
  const safety = backups.listBackups('voll').find((b) => b.reason === 'pre-restore')
  check(Boolean(safety), 'Keine Sicherheitskopie vor dem Einspielen')
  if (safety) {
    const safetyNames = await namesIn('voll', safety)
    check(safetyNames.includes('journeymap/karte.dat'), 'Sicherheitskopie ohne den beiseitegelegten Ordner')
    check(safetyNames.includes('options.txt'), 'Sicherheitskopie ohne options.txt')
  }

  // --- 5. Old backup with worlds and config only -------------------------
  put(join(alt, 'saves', 'Welt', 'level.dat'), 'WELT ALT')
  put(join(alt, 'config', 'a.json'), 'A')
  put(join(alt, 'options.txt'), 'EINSTELLUNG')
  const altBackup = await backups.createBackup('alt', { includes: ['saves', 'config'] })
  check(!(await namesIn('alt', altBackup)).includes('options.txt'), 'Alte Auswahl packt options.txt mit')
  put(join(alt, 'options.txt'), 'EINSTELLUNG NEU')
  put(join(alt, 'saves', 'Welt', 'level.dat'), 'WELT NEU')
  await backups.restoreBackup('alt', altBackup.id)
  check(read(join(alt, 'saves', 'Welt', 'level.dat')) === 'WELT ALT', 'Alte Sicherung: Welt nicht zurück')
  check(read(join(alt, 'options.txt')) === 'EINSTELLUNG NEU', 'Alte Sicherung hat options.txt angefasst')

  // --- 6. Hand-made archive without a list ------------------------------
  const handDir = join(work, 'hand')
  put(join(handDir, 'saves', 'W', 'level.dat'), 'X')
  put(join(handDir, 'options.txt'), 'X')
  put(join(handDir, 'versions', '1.21', '1.21.jar'), 'X')
  const handZip = join(work, 'hand.zip')
  await archive.zipFolder(handDir, handZip)
  const found = await backups.foldersInArchive(handZip)
  check(JSON.stringify(found) === JSON.stringify(['saves', 'settings']), `Handarchiv gelesen als ${JSON.stringify(found)}`)
  notes.push(`Handarchiv: ${found.join(', ')}`)

  // --- 7. Crash in the middle of a restore -----------------------------
  // The restore had parked options.txt and a mod's data folder; the next
  // start must bring them back, not delete the staging folder with them.
  const staging = join(paths.paths.instanceBackups('absturz'), 'restore-abcd1234')
  put(join(staging, 'options.txt'), 'ORIGINAL EINSTELLUNG')
  put(join(staging, 'journeymap', 'karte.dat'), 'ORIGINAL KARTE')
  put(join(absturz, 'options.txt'), 'HALB ENTPACKT')
  put(join(absturz, 'neu-aus-sicherung', 'x.txt'), 'NEU')
  writeFileSync(
    join(staging, 'journal.json'),
    JSON.stringify({
      moved: [
        { key: 'options.txt', from: join(absturz, 'options.txt'), to: join(staging, 'options.txt') },
        { key: 'journeymap', from: join(absturz, 'journeymap'), to: join(staging, 'journeymap') }
      ],
      newKeys: ['neu-aus-sicherung']
    })
  )
  const recovered = backups.recoverInterruptedRestores()
  check(recovered.includes('absturz'), `Nach Absturz nicht wiederhergestellt: ${JSON.stringify(recovered)}`)
  check(read(join(absturz, 'options.txt')) === 'ORIGINAL EINSTELLUNG', `options.txt nach Absturz: ${read(join(absturz, 'options.txt'))}`)
  check(read(join(absturz, 'journeymap', 'karte.dat')) === 'ORIGINAL KARTE', 'journeymap nach Absturz nicht zurück')
  check(!existsSync(join(absturz, 'neu-aus-sicherung')), 'Halb entpackter neuer Ordner blieb stehen')
  notes.push(`Absturz beim Einspielen: zurückgeholt für ${recovered.join(', ')}`)

  // --- 8. Automatic backup without a world -----------------------------
  mkdirSync(join(ohneWelt, 'saves'), { recursive: true })
  put(join(ohneWelt, 'servers.dat'), 'NUR SERVER')
  let automaticError = null
  try {
    await backups.createBackup('ohne-welt', { reason: 'automatic', includes: ['saves', 'settings'] })
  } catch (err) {
    automaticError = err
  }
  check(automaticError instanceof backups.NothingToBackUpError, 'Automatische Sicherung ohne Welt wurde trotzdem angelegt')
  const manual = await backups.createBackup('ohne-welt', { includes: ['saves', 'settings'] })
  check((await namesIn('ohne-welt', manual)).includes('servers.dat'), 'Manuelle Sicherung ohne Welt nahm die Serverliste nicht mit')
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
