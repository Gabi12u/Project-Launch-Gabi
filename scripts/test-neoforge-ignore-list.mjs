/**
 * Prueft, dass Forge und NeoForge die Minecraft-Datei nicht zweimal laden:
 *
 *   node scripts/test-neoforge-ignore-list.mjs
 *
 * Forge ab 1.17 und NeoForge machen aus jeder Datei im Classpath ein Modul,
 * ausser sie beginnt mit einem Eintrag aus -DignoreList. Dort steht die
 * Spieldatei als ${version_name}.jar, also etwa neoforge-21.8.57.jar. Der
 * Launcher legt sie aber als versions/1.21.8/1.21.8.jar ab, sie rutschte
 * durch, und Java brach jeden Start ab mit "Modules minecraft and _1._21._8
 * export package ...". ignoreGameJar() haengt den echten Dateinamen an.
 *
 * Die Argumente unten sind wortwoertlich aus den Versionsdateien von
 * NeoForge 21.8.57, NeoForge 21.1.269 und Forge 1.20.1-47.4.32, nach dem
 * Einsetzen von ${version_name}.
 */
import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const work = mkdtempSync(join(tmpdir(), 'lg-ignorelist-'))

const problems = []
function check(ok, message) {
  if (!ok) problems.push(message)
}

/** The bootstrap's own rule: a file is skipped when its name starts with an entry. */
function skippedByBootstrap(jvmArgs, file) {
  const arg = jvmArgs.find((a) => a.startsWith('-DignoreList='))
  if (!arg) return false
  return arg
    .slice('-DignoreList='.length)
    .split(',')
    .some((entry) => basename(file).startsWith(entry))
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
     class BrowserWindowShim { static getAllWindows() { return [] } }
     module.exports = {
       app: {
         getPath: () => path,
         getAppPath: () => ${JSON.stringify(root)},
         getVersion: () => '0.0.0-test',
         isPackaged: false,
         getName: () => 'launch-gabi'
       },
       BrowserWindow: BrowserWindowShim,
       safeStorage: { isEncryptionAvailable: () => false },
       shell: {}, dialog: {}, ipcMain: { handle() {}, on() {} },
       desktopCapturer: {}, globalShortcut: {}, Notification: class {}, net: {}
     }`
  )
  const entry = join(work, 'entry.js')
  writeFileSync(entry, `module.exports = require(${JSON.stringify(join(root, 'src/main/core/launch.ts'))})`)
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
  const { ignoreGameJar } = require(out)
  check(typeof ignoreGameJar === 'function', 'ignoreGameJar wurde nicht exportiert')

  const versions = join(userData, 'data', 'versions')
  const cases = [
    {
      name: 'NeoForge 21.8.57',
      jar: join(versions, '1.21.8', '1.21.8.jar'),
      args: ['-Djava.net.preferIPv6Addresses=system', '-DignoreList=client-extra,neoforge-21.8.57.jar', '-DlibraryDirectory=C:\\libs']
    },
    {
      name: 'NeoForge 21.1.269',
      jar: join(versions, '1.21.1', '1.21.1.jar'),
      args: ['-DignoreList=client-extra,neoforge-21.1.269.jar', '-p', 'C:\\libs\\bootstraplauncher-2.0.2.jar']
    },
    {
      name: 'Forge 1.20.1',
      jar: join(versions, '1.20.1', '1.20.1.jar'),
      args: [
        '-DignoreList=bootstraplauncher,securejarhandler,asm-commons,asm-util,asm-analysis,asm-tree,asm,JarJarFileSystems,client-extra,fmlcore,javafmllanguage,lowcodelanguage,mclanguage,forge-,1.20.1-forge-47.4.32.jar',
        '-DmergeModules=jna-5.10.0.jar,jna-platform-5.10.0.jar'
      ]
    }
  ]

  // 1. Forge and NeoForge: the game jar is skipped afterwards, nothing else changes.
  for (const c of cases) {
    check(!skippedByBootstrap(c.args, c.jar), `${c.name}: Testannahme falsch, die Spieldatei war schon vorher ausgenommen`)
    const fixed = ignoreGameJar(c.args, c.jar)
    check(skippedByBootstrap(fixed, c.jar), `${c.name}: die Spieldatei wird weiterhin als Modul geladen`)
    check(fixed.length === c.args.length, `${c.name}: Anzahl der Argumente hat sich geaendert`)
    for (let i = 0; i < c.args.length; i++) {
      if (c.args[i].startsWith('-DignoreList=')) {
        check(fixed[i].startsWith(c.args[i] + ','), `${c.name}: die alten Eintraege der Liste sind nicht erhalten: ${fixed[i]}`)
      } else {
        check(fixed[i] === c.args[i], `${c.name}: ein anderes Argument wurde veraendert: ${fixed[i]}`)
      }
    }
    // Libraries the bootstrap must still load stay unaffected.
    for (const lib of ['mixinextras-neoforge-0.4.1.jar', 'netty-common-4.1.118.Final.jar', 'lwjgl-3.3.3.jar', '1.21.8-extra.jar']) {
      check(skippedByBootstrap(fixed, lib) === skippedByBootstrap(c.args, lib), `${c.name}: ${lib} wird jetzt anders behandelt`)
    }
    // Twice in a row adds nothing more.
    const again = ignoreGameJar(fixed, c.jar)
    check(JSON.stringify(again) === JSON.stringify(fixed), `${c.name}: doppelter Aufruf haengt den Namen zweimal an`)
  }

  // 2. A list that already covers the jar stays as it is (FML's own test setup).
  const covered = ['-DignoreList=client-extra,1.21.8.jar']
  check(
    JSON.stringify(ignoreGameJar(covered, join(versions, '1.21.8', '1.21.8.jar'))) === JSON.stringify(covered),
    'eine Liste, die die Datei schon enthaelt, wurde trotzdem veraendert'
  )

  // 3. An empty entry from a trailing comma does not count as covering it.
  const trailing = ignoreGameJar(['-DignoreList=client-extra,'], join(versions, '1.21.8', '1.21.8.jar'))
  check(trailing[0] === '-DignoreList=client-extra,,1.21.8.jar', `leerer Eintrag zaehlte als Treffer: ${trailing[0]}`)

  // 4. Fabric, Quilt and vanilla carry no ignore list and stay untouched.
  const fabric = ['-Djava.library.path=C:\\natives', '-cp', 'a.jar;b.jar;1.21.8.jar', '-DFabricMcEmu= net.minecraft.client.main.Main ']
  check(
    JSON.stringify(ignoreGameJar(fabric, join(versions, '1.21.8', '1.21.8.jar'))) === JSON.stringify(fabric),
    'Argumente ohne ignoreList wurden veraendert'
  )
} catch (err) {
  problems.push(`Abbruch: ${err?.stack ?? err}`)
} finally {
  rmSync(work, { recursive: true, force: true })
}

if (problems.length > 0) {
  console.log('ERGEBNIS: FEHLGESCHLAGEN')
  for (const p of problems) console.log(' - ' + p)
  process.exit(1)
}
console.log('ERGEBNIS: BESTANDEN')
