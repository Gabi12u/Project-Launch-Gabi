/**
 * Imports an instance folder that another launcher created.
 *
 * The modpack importers all take an archive, which leaves no way to bring over
 * an instance that already exists on disk — a Prism/MultiMC folder, a plain
 * `.minecraft`, or one of our own instance folders copied off a backup drive.
 * The file picker cannot even select a folder, so this is its own entry point.
 */

import { existsSync, readFileSync, readdirSync, statSync, type Dirent } from 'node:fs'
import { chmod, copyFile, mkdir, readdir, readlink, realpath, stat, symlink } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import type {
  ImportAnalysis,
  ImportCounts,
  ImportFinding,
  Instance,
  LoaderId
} from '@shared/types'
import { ensureInstanceLayout, isValidVersionString, paths } from '../paths'
import { log } from '../logger'
import { notify } from '../events'
import { TaskCancelledError, withTask } from '../tasks'
import { createInstance, deleteInstance, finishImport, getInstance, persist, syncContentWithDisk, waitForInstanceSetup } from './instances'
import { withContentLock } from './contentLock'
import { tr } from '@shared/i18n'

const logger = log('folder-import')

/**
 * Directories the launcher manages centrally and shares between instances.
 *
 * Copying another launcher's copies would duplicate gigabytes we either already
 * have or will fetch ourselves, and their layout is keyed differently anyway.
 */
const SKIP_DIRS = new Set([
  'versions',
  'libraries',
  'assets',
  'natives',
  'logs',
  'crash-reports',
  'server-resource-packs',
  '.fabric',
  'realms_persistence',
  // The official launcher's bundled Java runtimes and its web cache, several
  // hundred megabytes with nothing the instance needs.
  'runtime',
  'webcache',
  'webcache2'
])

/**
 * Files of the official launcher at the top of a .minecraft folder. Its
 * account file holds that launcher's sign-in tokens and ended up inside the
 * new instance; none of these belong to the game.
 */
const SKIP_FILES = new Set([
  'launcher_accounts.json',
  'launcher_accounts_microsoft_store.json',
  'launcher_msa_credentials.bin',
  'launcher_msa_credentials_microsoft_store.bin',
  'launcher_profiles.json',
  'launcher_profiles_microsoft_store.json',
  'launcher_settings.json',
  'launcher_ui_state.json',
  'launcher_entitlements.json',
  'launcher_product_state.json',
  'launcher_log.txt',
  'launcher_cef_log.txt',
  'treatment_tags.json'
])

export type SourceFlavour =
  | 'prism'
  | 'launchgabi'
  | 'curseforge'
  | 'gdlauncher'
  | 'modrinth-app'
  | 'lunar'
  | 'feather'
  | 'minecraft'

export interface DetectedInstance {
  flavour: SourceFlavour
  name: string
  mcVersion: string
  loader: LoaderId
  loaderVersion: string
  /** Absolute path of the folder holding mods/, saves/ and friends. */
  gameDir: string
}

/* ------------------------------------------------------------------ *
 * Detection
 * ------------------------------------------------------------------ */

/** Reads MultiMC's `instance.cfg`, a flat `key=value` file. */
function readInstanceCfg(file: string): Record<string, string> {
  const out: Record<string, string> = {}
  if (!existsSync(file)) return out
  try {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const at = line.indexOf('=')
      if (at <= 0 || line.trimStart().startsWith('#')) continue
      out[line.slice(0, at).trim()] = line.slice(at + 1).trim()
    }
  } catch (err) {
    logger.warn(`instance.cfg konnte nicht gelesen werden (${file}):`, err)
  }
  return out
}

/** Maps a Prism/MultiMC component list onto our loader ids. */
function loaderFromComponents(
  components: { uid?: string; version?: string }[]
): { loader: LoaderId; loaderVersion: string; mcVersion: string } {
  const version = (uid: string): string =>
    components.find((c) => c?.uid === uid)?.version?.trim() ?? ''

  const mcVersion = version('net.minecraft')

  // Order matters: a Quilt instance also lists the Fabric API component, and
  // NeoForge instances can carry a legacy Forge entry alongside.
  const candidates: { uid: string; loader: LoaderId }[] = [
    { uid: 'org.quiltmc.quilt-loader', loader: 'quilt' },
    { uid: 'net.neoforged', loader: 'neoforge' },
    { uid: 'net.minecraftforge', loader: 'forge' },
    { uid: 'net.fabricmc.fabric-loader', loader: 'fabric' }
  ]

  for (const candidate of candidates) {
    const found = version(candidate.uid)
    if (found) return { loader: candidate.loader, loaderVersion: found, mcVersion }
  }
  return { loader: 'vanilla', loaderVersion: '', mcVersion }
}

/** Sorts `1.20.1` above `1.9.4`, which a plain string compare gets wrong. */
function compareVersionsDesc(a: string, b: string): number {
  const parts = (value: string): number[] => value.split('.').map((p) => Number(p) || 0)
  const left = parts(a)
  const right = parts(b)
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (right[i] ?? 0) - (left[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

/**
 * Reads the Minecraft version a modded profile is built on from its own
 * version JSON (`<versions>/<id>/<id>.json`), the same `inheritsFrom` field
 * `loadVersionJson` in mojang.ts resolves for a normal launch.
 *
 * This is what actually identifies a NeoForge folder: its name alone
 * (`neoforge-21.1.57`) carries no Minecraft version, unlike legacy Forge's
 * `<mcVersion>-forge-<loaderVersion>` layout. Guessing from NeoForge's own
 * version-number scheme would be one more thing to keep in sync with a
 * scheme that has already changed once; the profile just states it outright.
 */
function readInheritsFrom(versionsDir: string, id: string): string | null {
  try {
    const file = join(versionsDir, id, `${id}.json`)
    if (!existsSync(file)) return null
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as { inheritsFrom?: unknown }
    return typeof parsed.inheritsFrom === 'string' ? parsed.inheritsFrom : null
  } catch {
    return null
  }
}

/**
 * Last resort for a bare `.minecraft`: the folder names under `versions/` are
 * the only record of what this installation was ever run as.
 */
function guessFromVersionsFolder(
  gameDir: string
): { mcVersion: string; loader: LoaderId; loaderVersion: string } | null {
  const dir = join(gameDir, 'versions')
  if (!existsSync(dir)) return null

  let names: string[] = []
  try {
    names = readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  } catch {
    return null
  }

  // The version played last first, then newest first. Taken in directory
  // order, an old "1.12.2-forge" left over from years ago beat the Fabric
  // 1.21 install actually in use, just by sorting first.
  const lastUsed = lastUsedVersion(gameDir)
  const modified = new Map(names.map((name) => [name, versionTime(dir, name)]))
  names.sort((a, b) => {
    if (a === lastUsed) return -1
    if (b === lastUsed) return 1
    return (modified.get(b) ?? 0) - (modified.get(a) ?? 0)
  })

  // A modded id is more informative than a plain one, so it wins, unless the
  // version played last is a plain one and no mod loader shows in mods/: an
  // old modded install left over from years ago then says nothing about now.
  const plainLast = lastUsed && /^\d+\.\d+(\.\d+)?$/.test(lastUsed) && names.includes(lastUsed) ? lastUsed : null
  const fromMods = plainLast ? guessLoaderFromMods(join(gameDir, 'mods')) : null
  if (plainLast && !fromMods) {
    return { mcVersion: plainLast, loader: 'vanilla', loaderVersion: '' }
  }
  // Played last without a loader, but mods/ holds mods for one: only a
  // modded folder for that same version says which build. One for another
  // version is a leftover, and "1.12.2-forge" won over the 1.21.1 played
  // last just by being the first modded name.
  const accept = (found: { mcVersion: string }): boolean => !plainLast || found.mcVersion === plainLast
  for (const name of names) {
    const fabric = /^(fabric|quilt)-loader-([\w.+-]+?)-(\d+\.\d+(?:\.\d+)?)$/i.exec(name)
    if (fabric && accept({ mcVersion: fabric[3] })) {
      return {
        mcVersion: fabric[3],
        loader: fabric[1].toLowerCase() === 'quilt' ? 'quilt' : 'fabric',
        loaderVersion: fabric[2]
      }
    }
    const forge = /^(\d+\.\d+(?:\.\d+)?)-(neoforge|forge)-([\w.+-]+)$/i.exec(name)
    if (forge && accept({ mcVersion: forge[1] })) {
      return {
        mcVersion: forge[1],
        loader: forge[2].toLowerCase() === 'neoforge' ? 'neoforge' : 'forge',
        loaderVersion: forge[3]
      }
    }
    // Forge before 1.13 named its folders differently:
    // "1.12.2-forge1.12.2-14.23.5.2860" repeats the Minecraft version, and the
    // 1.7.10 era added a branch suffix, "1.7.10-Forge10.13.4.1614-1.7.10".
    // Neither matched above, so such a folder was taken for no loader at all.
    const legacyForge = /^(\d+\.\d+(?:\.\d+)?)-forge(?:\1-)?(\d[\w.]*?)(?:-\1)?$/i.exec(name)
    if (legacyForge && accept({ mcVersion: legacyForge[1] })) {
      return { mcVersion: legacyForge[1], loader: 'forge', loaderVersion: legacyForge[2] }
    }
    // Modern NeoForge installers name the folder just `neoforge-<version>`,
    // with no Minecraft version in the name at all.
    const neoforge = /^neoforge-([\w.+-]+)$/i.exec(name)
    if (neoforge) {
      const mcVersion = readInheritsFrom(dir, name)
      if (mcVersion && accept({ mcVersion })) {
        return { mcVersion, loader: 'neoforge', loaderVersion: neoforge[1] }
      }
    }
  }
  if (plainLast && fromMods) {
    return { mcVersion: plainLast, loader: fromMods.loader, loaderVersion: fromMods.loaderVersion }
  }

  const plain = names.filter((name) => /^\d+\.\d+(\.\d+)?$/.test(name)).sort(compareVersionsDesc)
  if (plain.length > 0) {
    // A plain version next to a full mods/ folder means a loader this list
    // does not know by name; the jars still say which one.
    const loader = guessLoaderFromMods(join(gameDir, 'mods'))
    return {
      mcVersion: lastUsed && plain.includes(lastUsed) ? lastUsed : plain[0],
      loader: loader?.loader ?? 'vanilla',
      loaderVersion: loader?.loaderVersion ?? ''
    }
  }
  return null
}

/**
 * The version the official launcher started last, from its own profile list.
 * Null when the file is missing or names nothing usable.
 */
function lastUsedVersion(gameDir: string): string | null {
  try {
    const parsed = JSON.parse(readFileSync(join(gameDir, 'launcher_profiles.json'), 'utf8')) as {
      profiles?: Record<string, { lastVersionId?: unknown; lastUsed?: unknown } | null>
    }
    let best: { id: string; at: number } | null = null
    for (const profile of Object.values(parsed.profiles ?? {})) {
      if (typeof profile?.lastVersionId !== 'string') continue
      const at = typeof profile.lastUsed === 'string' ? Date.parse(profile.lastUsed) : NaN
      if (!Number.isFinite(at)) continue
      if (!best || at > best.at) best = { id: profile.lastVersionId, at }
    }
    return best?.id ?? null
  } catch {
    return null
  }
}

/** When a version folder was last written, from its JSON or the folder itself. */
function versionTime(versionsDir: string, name: string): number {
  for (const path of [join(versionsDir, name, `${name}.json`), join(versionsDir, name)]) {
    try {
      return statSync(path).mtimeMs
    } catch {
      // Try the next one.
    }
  }
  return 0
}

/**
 * GDLauncher and the Modrinth App store a Forge build together with its
 * Minecraft version ("1.20.1-47.2.0"), the shape of Forge's own maven
 * coordinate. Everything here expects the bare build, and the installer adds
 * the Minecraft version itself, so "1.20.1-1.20.1-47.2.0" was looked up and
 * never found. A 1.7.10 era branch suffix goes the same way.
 */
function stripMcVersion(loaderVersion: string, mcVersion: string): string {
  let version = loaderVersion.trim()
  if (version.startsWith(`${mcVersion}-`)) version = version.slice(mcVersion.length + 1)
  if (version.endsWith(`-${mcVersion}`)) version = version.slice(0, -(mcVersion.length + 1))
  return version
}

/** Best-effort loader guess from CurseForge/Modrinth's own jar naming conventions. */
function guessLoaderFromMods(modsDir: string): { loader: LoaderId; loaderVersion: string } | null {
  if (!existsSync(modsDir)) return null
  let jars: string[] = []
  try {
    jars = readdirSync(modsDir).filter((f) => f.toLowerCase().endsWith('.jar'))
  } catch {
    return null
  }
  const has = (pattern: RegExp): boolean => jars.some((j) => pattern.test(j))
  // Order matters: Quilt ships fabric-api's own compatibility jar too.
  if (has(/quilt-loader|quilted-fabric-api/i)) return { loader: 'quilt', loaderVersion: '' }
  if (has(/neoforge/i)) return { loader: 'neoforge', loaderVersion: '' }
  if (has(/(^|[-_])forge([-_.]|$)/i)) return { loader: 'forge', loaderVersion: '' }
  if (has(/fabric-api|fabric-loader/i)) return { loader: 'fabric', loaderVersion: '' }
  return null
}

/**
 * Third-party clients like Lunar, Feather and Badlion keep one folder per
 * Minecraft version instead of Mojang's `versions/<id>/` layout, so there is
 * no version JSON to read at all — the folder's own name is the only signal
 * left. None of these clients record the loader anywhere either, so it is
 * guessed from the jar names sitting in `mods/`.
 */
function guessFromFolderName(
  gameDir: string
): { mcVersion: string; loader: LoaderId; loaderVersion: string } | null {
  const name = basename(gameDir)
  if (!/^\d+\.\d+(\.\d+)?$/.test(name)) return null
  const guessedLoader = guessLoaderFromMods(join(gameDir, 'mods'))
  return {
    mcVersion: name,
    loader: guessedLoader?.loader ?? 'vanilla',
    loaderVersion: guessedLoader?.loaderVersion ?? ''
  }
}

/**
 * Minecraft version and loader of a game folder, read from its worlds and its
 * mods. For recovering an instance whose own file is damaged.
 */
export function guessGameOfFolder(
  gameDir: string
): { mcVersion: string; loader: LoaderId; loaderVersion: string } | null {
  const mcVersion = readVersionFromSaves(gameDir)
  if (!mcVersion || !isValidVersionString(mcVersion)) return null
  const loader = guessLoaderFromMods(join(gameDir, 'mods'))
  return { mcVersion, loader: loader?.loader ?? 'vanilla', loaderVersion: loader?.loaderVersion ?? '' }
}

/* ------------------------------------------------------------------ *
 * level.dat
 * ------------------------------------------------------------------ */

const TAG_END = 0
const TAG_BYTE = 1
const TAG_SHORT = 2
const TAG_INT = 3
const TAG_LONG = 4
const TAG_FLOAT = 5
const TAG_DOUBLE = 6
const TAG_BYTE_ARRAY = 7
const TAG_STRING = 8
const TAG_LIST = 9
const TAG_COMPOUND = 10
const TAG_INT_ARRAY = 11
const TAG_LONG_ARRAY = 12

/** Payload width of the fixed-size tags. */
const FIXED_WIDTH = new Map<number, number>([
  [TAG_BYTE, 1],
  [TAG_SHORT, 2],
  [TAG_INT, 4],
  [TAG_LONG, 8],
  [TAG_FLOAT, 4],
  [TAG_DOUBLE, 8]
])

/** Element width of the three array tags. */
const ARRAY_WIDTH = new Map<number, number>([
  [TAG_BYTE_ARRAY, 1],
  [TAG_INT_ARRAY, 4],
  [TAG_LONG_ARRAY, 8]
])

/** Real level.dat files nest a handful of levels deep at most. */
const MAX_NBT_DEPTH = 64

/** A level.dat is a few kilobytes. This ceiling is already absurdly generous. */
const MAX_LEVEL_DAT_BYTES = 32 * 1024 * 1024

/**
 * Throws unless the `count` bytes starting at `pos` really lie inside `buf`,
 * and returns the offset just past them.
 *
 * Every offset this parser computes goes through here. A level.dat is
 * attacker-controlled in practice — it arrives inside whatever folder the user
 * points the importer at — and its length fields are just numbers in a file.
 * Without this check a single inflated or negative length walks the cursor
 * past the end or backwards, and a cursor that moves backwards is how a
 * crafted file turns the loops below into an infinite one that never throws.
 */
function bounded(buf: Buffer, pos: number, count: number): number {
  if (!Number.isSafeInteger(pos) || !Number.isSafeInteger(count)) {
    throw new Error('NBT: unbrauchbarer Offset')
  }
  if (pos < 0 || count < 0) throw new Error('NBT: negative Länge')
  const end = pos + count
  if (end > buf.length) throw new Error('NBT: Länge zeigt hinter das Dateiende')
  return end
}

/** Advances past one payload of `type` and returns the offset after it. */
function skipPayload(buf: Buffer, pos: number, type: number, depth: number): number {
  if (depth > MAX_NBT_DEPTH) throw new Error('NBT: zu tief verschachtelt')

  const fixed = FIXED_WIDTH.get(type)
  if (fixed !== undefined) return bounded(buf, pos, fixed)

  const width = ARRAY_WIDTH.get(type)
  if (width !== undefined) {
    bounded(buf, pos, 4)
    return bounded(buf, pos + 4, buf.readInt32BE(pos) * width)
  }

  if (type === TAG_STRING) {
    bounded(buf, pos, 2)
    return bounded(buf, pos + 2, buf.readUInt16BE(pos))
  }

  if (type === TAG_LIST) {
    bounded(buf, pos, 5)
    const itemType = buf.readUInt8(pos)
    const count = buf.readInt32BE(pos + 1)
    if (count < 0) throw new Error('NBT: negative Listenlänge')
    const start = pos + 5
    if (count === 0) return start
    if (itemType === TAG_END) throw new Error('NBT: Liste ohne Elementtyp')

    // Fixed-width elements get measured, not walked. Stepping through them one
    // by one reads nothing from the buffer, so a five-byte header claiming two
    // milliarden elements would spin here for minutes without ever tripping a
    // bounds check, freezing the entire launcher.
    const itemWidth = FIXED_WIDTH.get(itemType)
    if (itemWidth !== undefined) return bounded(buf, start, count * itemWidth)

    // Every remaining element type consumes at least one byte, so `bounded`
    // inside the recursion ends this loop well before `count` runs out.
    let p = start
    for (let i = 0; i < count; i++) p = skipPayload(buf, p, itemType, depth + 1)
    return p
  }

  if (type === TAG_COMPOUND) {
    let p = pos
    for (;;) {
      bounded(buf, p, 1)
      const tag = buf.readUInt8(p++)
      if (tag === TAG_END) return p
      bounded(buf, p, 2)
      p = bounded(buf, p + 2, buf.readUInt16BE(p))
      p = skipPayload(buf, p, tag, depth + 1)
    }
  }

  throw new Error('NBT: unbekannter Typ ' + type)
}

/** Follows `path` through nested compounds and returns the string it ends on. */
function nbtString(buf: Buffer, pos: number, path: string[], depth = 0): string | null {
  if (depth > MAX_NBT_DEPTH) throw new Error('NBT: zu tief verschachtelt')

  let p = pos
  for (;;) {
    bounded(buf, p, 1)
    const type = buf.readUInt8(p++)
    if (type === TAG_END) return null

    bounded(buf, p, 2)
    const nameLength = buf.readUInt16BE(p)
    p += 2
    const nameEnd = bounded(buf, p, nameLength)
    const name = buf.toString('utf8', p, nameEnd)
    p = nameEnd

    if (name === path[0]) {
      if (path.length === 1) {
        if (type !== TAG_STRING) return null
        bounded(buf, p, 2)
        const length = buf.readUInt16BE(p)
        return buf.toString('utf8', p + 2, bounded(buf, p + 2, length))
      }
      if (type !== TAG_COMPOUND) return null
      return nbtString(buf, p, path.slice(1), depth + 1)
    }

    p = skipPayload(buf, p, type, depth + 1)
  }
}

/**
 * Pulls the Minecraft version out of a world's `level.dat`.
 *
 * Every world Minecraft has saved since 1.9 records the version that wrote it,
 * which makes this the one signal that does not depend on a launcher's own
 * bookkeeping. Whatever created the folder, if it was ever played there is a
 * world here that states the version outright.
 */
function readLevelDatVersion(file: string): string | null {
  try {
    const raw = readFileSync(file)

    // Almost always gzipped, but a hand-edited level.dat can be plain NBT.
    let buf: Buffer
    try {
      // Capped, so a gzip bomb sitting in saves/ cannot eat all memory before
      // the parser gets a chance to reject it.
      buf = gunzipSync(raw, { maxOutputLength: MAX_LEVEL_DAT_BYTES })
    } catch {
      if (raw.length > MAX_LEVEL_DAT_BYTES) return null
      buf = raw
    }

    let p = 0
    bounded(buf, p, 1)
    if (buf.readUInt8(p++) !== TAG_COMPOUND) return null
    bounded(buf, p, 2)
    p = bounded(buf, p + 2, buf.readUInt16BE(p))

    const name = nbtString(buf, p, ['Data', 'Version', 'Name'])
    // Snapshots ("23w31a") and release candidates are of no use here, since
    // the launcher only installs proper releases.
    return name && /^\d+\.\d+(\.\d+)?$/.test(name) ? name : null
  } catch {
    // A corrupt or hostile world simply yields no version; the caller falls
    // back to its other detection paths.
    return null
  }
}

/** Reads the version from the most recently played world in `saves/`. */
function readVersionFromSaves(gameDir: string): string | null {
  const saves = join(gameDir, 'saves')
  if (!existsSync(saves)) return null

  let worlds: string[] = []
  try {
    worlds = readdirSync(saves, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  } catch {
    return null
  }

  // Newest first: an old world left over from a previous version would
  // otherwise pin the instance to a version its owner stopped using.
  const files = worlds
    .map((world) => {
      const file = join(saves, world, 'level.dat')
      try {
        return { file, modified: statSync(file).mtimeMs }
      } catch {
        return null
      }
    })
    .filter((entry): entry is { file: string; modified: number } => entry !== null)
    .sort((a, b) => b.modified - a.modified)

  for (const entry of files) {
    const version = readLevelDatVersion(entry.file)
    if (version) return version
  }
  return null
}

/* ------------------------------------------------------------------ *
 * Other launchers
 * ------------------------------------------------------------------ */

interface LauncherRead {
  name?: string
  mcVersion: string
  loader: LoaderId
  loaderVersion: string
}

/**
 * Reads CurseForge's `minecraftinstance.json`.
 *
 * The app keeps the game files directly in the instance folder with no
 * `versions/` of its own, so without this file nothing in the folder names a
 * version at all.
 */
function readCurseForgeInstance(dir: string): LauncherRead | null {
  const file = join(dir, 'minecraftinstance.json')
  if (!existsSync(file)) return null

  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
      name?: unknown
      gameVersion?: unknown
      baseModLoader?: { name?: unknown; minecraftVersion?: unknown; forgeVersion?: unknown } | null
    }

    const base = parsed.baseModLoader ?? {}
    const mcVersion =
      (typeof base.minecraftVersion === 'string' && base.minecraftVersion) ||
      (typeof parsed.gameVersion === 'string' && parsed.gameVersion) ||
      ''
    if (!mcVersion) return null

    // "forge-47.2.20", "neoforge-21.1.57", "fabric-0.15.3-1.20.1".
    let loader: LoaderId = 'vanilla'
    let loaderVersion = ''
    const raw = typeof base.name === 'string' ? base.name : ''
    const match = /^(neoforge|forge|fabric|quilt)-(.+)$/i.exec(raw)
    if (match) {
      loader = match[1].toLowerCase() as LoaderId
      const tail = match[2]
      // Fabric repeats the Minecraft version at the end, Forge does not.
      loaderVersion =
        typeof base.forgeVersion === 'string' && base.forgeVersion
          ? base.forgeVersion
          : tail.endsWith('-' + mcVersion)
            ? tail.slice(0, -(mcVersion.length + 1))
            : tail
    }

    return {
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
      mcVersion,
      loader,
      loaderVersion
    }
  } catch (err) {
    logger.warn('minecraftinstance.json konnte nicht gelesen werden (' + file + '):', err)
    return null
  }
}

/**
 * Reads GDLauncher's `config.json`.
 *
 * `config.json` is far too common a name to trust on its own, so this only
 * accepts a file that actually carries GDLauncher's loader block.
 */
function readGdLauncherConfig(dir: string): LauncherRead | null {
  const file = join(dir, 'config.json')
  if (!existsSync(file)) return null

  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
      loader?: { loaderType?: unknown; mcVersion?: unknown; loaderVersion?: unknown } | null
    }
    const block = parsed.loader
    if (!block || typeof block.mcVersion !== 'string' || !block.mcVersion) return null

    const type = typeof block.loaderType === 'string' ? block.loaderType.toLowerCase() : ''
    const known: LoaderId[] = ['fabric', 'forge', 'neoforge', 'quilt']
    const loaderVersion = typeof block.loaderVersion === 'string' ? stripMcVersion(block.loaderVersion, block.mcVersion) : ''
    return {
      mcVersion: block.mcVersion,
      loader: known.includes(type as LoaderId) ? (type as LoaderId) : 'vanilla',
      loaderVersion
    }
  } catch {
    return null
  }
}

/**
 * Reads the Modrinth App's `profile.json`.
 *
 * Its instances keep the game files directly in the profile folder, the same
 * shape CurseForge uses, so the folder itself is the game directory.
 */
function readModrinthProfile(dir: string): LauncherRead | null {
  const file = join(dir, 'profile.json')
  if (!existsSync(file)) return null

  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as {
      name?: unknown
      game_version?: unknown
      loader?: unknown
      loader_version?: { id?: unknown } | string | null
    }
    if (typeof parsed.game_version !== 'string' || !parsed.game_version) return null

    const loader = typeof parsed.loader === 'string' ? parsed.loader.toLowerCase() : ''
    const known: LoaderId[] = ['fabric', 'forge', 'neoforge', 'quilt']
    // `loader_version` is an object in newer profiles and a plain string in
    // older ones, so both shapes are read rather than assuming either.
    const rawVersion =
      typeof parsed.loader_version === 'string'
        ? parsed.loader_version
        : typeof parsed.loader_version?.id === 'string'
          ? parsed.loader_version.id
          : ''

    return {
      name: typeof parsed.name === 'string' ? parsed.name : undefined,
      mcVersion: parsed.game_version,
      loader: known.includes(loader as LoaderId) ? (loader as LoaderId) : 'vanilla',
      loaderVersion: stripMcVersion(rawVersion, parsed.game_version)
    }
  } catch {
    return null
  }
}

/**
 * Recognises a Lunar or Feather Client folder.
 *
 * Neither keeps a metadata file worth reading: both are vanilla-based clients
 * whose own jars live elsewhere, and the folder handed over here is the plain
 * game directory. The version therefore comes from the same guessing chain a
 * bare `.minecraft` goes through, and the only thing gained by naming them is
 * an honest label plus the knowledge that there is no loader to look for.
 */
function readVanillaClientFolder(dir: string): { flavour: 'lunar' | 'feather' } | null {
  const lower = dir.toLowerCase().replace(/\\/g, '/')
  if (lower.includes('.lunarclient') || existsSync(join(dir, 'lunar-launcher.log'))) {
    return { flavour: 'lunar' }
  }
  if (lower.includes('.feather') || lower.includes('feather-client')) {
    return { flavour: 'feather' }
  }
  return null
}

/** True when this folder looks like a game directory rather than a wrapper. */
function looksLikeGameDir(dir: string): boolean {
  return ['mods', 'saves', 'config', 'resourcepacks', 'options.txt'].some((entry) =>
    existsSync(join(dir, entry))
  )
}

export function detectInstanceFolder(sourceDir: string): DetectedInstance {
  if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) {
    throw new Error(tr('Der gewählte Pfad ist kein Ordner.', 'The chosen path is not a folder.'))
  }

  const folderName = basename(sourceDir) || tr('Importierte Instanz', 'Imported instance')

  // 1. Prism / MultiMC / PolyMC ---------------------------------------
  const packFile = join(sourceDir, 'mmc-pack.json')
  if (existsSync(packFile)) {
    let components: { uid?: string; version?: string }[] = []
    try {
      const parsed = JSON.parse(readFileSync(packFile, 'utf8')) as { components?: unknown }
      components = Array.isArray(parsed.components)
        ? (parsed.components as { uid?: string; version?: string }[])
        : []
    } catch (err) {
      throw new Error(
        tr(
          `Die mmc-pack.json in diesem Ordner ist beschädigt und konnte nicht gelesen werden. (${err instanceof Error ? err.message : String(err)})`,
          `The mmc-pack.json in this folder is damaged and could not be read. (${err instanceof Error ? err.message : String(err)})`
        )
      )
    }

    const { loader, loaderVersion, mcVersion } = loaderFromComponents(components)
    if (!mcVersion) {
      throw new Error(tr('In der mmc-pack.json fehlt die Minecraft-Version, der Ordner wurde nicht importiert.', 'The mmc-pack.json has no Minecraft version, the folder was not imported.'))
    }
    // Both ids become path segments (paths.version(), paths.natives()), so a
    // crafted mmc-pack.json cannot be allowed to smuggle a separator or ".." in.
    if (!isValidVersionString(mcVersion)) {
      throw new Error(tr('Die Minecraft-Version in der mmc-pack.json ist ungültig.', 'The Minecraft version in the mmc-pack.json is invalid.'))
    }
    if (loaderVersion && !isValidVersionString(loaderVersion)) {
      throw new Error(tr('Die Mod-Loader-Version in der mmc-pack.json ist ungültig.', 'The mod loader version in the mmc-pack.json is invalid.'))
    }

    // MultiMC wrote "minecraft", Prism writes ".minecraft".
    const gameDir = ['.minecraft', 'minecraft']
      .map((name) => join(sourceDir, name))
      .find((path) => existsSync(path))

    if (!gameDir) {
      throw new Error(tr('Im Instanz-Ordner fehlt der Unterordner ".minecraft".', 'The instance folder has no ".minecraft" subfolder.'))
    }

    const cfg = readInstanceCfg(join(sourceDir, 'instance.cfg'))
    return {
      flavour: 'prism',
      name: cfg['name']?.trim() || folderName,
      mcVersion,
      loader,
      loaderVersion,
      gameDir
    }
  }

  // 2. One of our own instance folders --------------------------------
  //
  // `instance.json` is not ours alone: ATLauncher and others use the same
  // name with an entirely different shape. A file that does not carry our
  // fields therefore falls through to the checks below instead of aborting
  // the whole import, which used to make those folders impossible to bring
  // over at all.
  const ownFile = join(sourceDir, 'instance.json')
  if (existsSync(ownFile)) {
    let parsed: Partial<Instance> | null = null
    try {
      parsed = JSON.parse(readFileSync(ownFile, 'utf8')) as Partial<Instance>
    } catch (err) {
      logger.warn(`instance.json konnte nicht gelesen werden (${ownFile}):`, err)
    }

    const gameDir = join(sourceDir, 'minecraft')
    if (parsed && parsed.mcVersion && existsSync(gameDir)) {
      if (!isValidVersionString(parsed.mcVersion)) {
        throw new Error(tr('Die Minecraft-Version in der instance.json ist ungültig.', 'The Minecraft version in the instance.json is invalid.'))
      }
      if (parsed.loaderVersion && !isValidVersionString(parsed.loaderVersion)) {
        throw new Error(tr('Die Mod-Loader-Version in der instance.json ist ungültig.', 'The mod loader version in the instance.json is invalid.'))
      }
      return {
        flavour: 'launchgabi',
        name: parsed.name?.trim() || folderName,
        mcVersion: parsed.mcVersion,
        loader: (parsed.loader ?? 'vanilla') as LoaderId,
        loaderVersion: parsed.loaderVersion ?? '',
        gameDir
      }
    }
  }

  // 2b. CurseForge and GDLauncher --------------------------------------
  //
  // Both keep the game files straight in the instance folder, so the folder
  // itself is the game directory and their own metadata file is the only
  // thing naming a version.
  const external: { read: LauncherRead | null; flavour: SourceFlavour; note: string }[] = [
    { read: readCurseForgeInstance(sourceDir), flavour: 'curseforge', note: 'CurseForge' },
    { read: readGdLauncherConfig(sourceDir), flavour: 'gdlauncher', note: 'GDLauncher' },
    { read: readModrinthProfile(sourceDir), flavour: 'modrinth-app', note: tr('der Modrinth App', 'the Modrinth App') }
  ]
  for (const candidate of external) {
    if (!candidate.read) continue
    // Both ids become path segments (paths.version(), paths.natives()) once
    // the instance is created, so a crafted metadata file cannot be allowed
    // to smuggle a separator or ".." through here. Checked here rather than
    // inside each reader above, since those already catch and swallow every
    // error to fall through to the next candidate.
    if (!isValidVersionString(candidate.read.mcVersion)) {
      throw new Error(tr(`Die Minecraft-Version aus ${candidate.note} ist ungültig.`, `The Minecraft version from ${candidate.note} is invalid.`))
    }
    if (candidate.read.loaderVersion && !isValidVersionString(candidate.read.loaderVersion)) {
      throw new Error(tr(`Die Mod-Loader-Version aus ${candidate.note} ist ungültig.`, `The mod loader version from ${candidate.note} is invalid.`))
    }
    return {
      flavour: candidate.flavour,
      name: candidate.read.name?.trim() || folderName,
      mcVersion: candidate.read.mcVersion,
      loader: candidate.read.loader,
      loaderVersion: candidate.read.loaderVersion,
      gameDir: sourceDir
    }
  }

  // 3. A bare game directory ------------------------------------------
  const gameDir = looksLikeGameDir(sourceDir)
    ? sourceDir
    : ['.minecraft', 'minecraft']
        .map((name) => join(sourceDir, name))
        .find((path) => existsSync(path) && looksLikeGameDir(path))

  if (!gameDir) {
    throw new Error(
      tr('In diesem Ordner wurde keine Instanz erkannt. Erwartet wird ein Prism-/MultiMC-Ordner, ein Launch-Gabi-Ordner oder ein ".minecraft"-Ordner mit mods/ oder saves/.', 'No instance was found in this folder. It should be a Prism/MultiMC folder, a Launch Gabi folder or a ".minecraft" folder with mods/ or saves/.')
    )
  }

  // The saved worlds are the last resort, and the only one that works no
  // matter which launcher built the folder or what it is called: Minecraft
  // itself stamps the version into every level.dat it writes.
  let guessed = guessFromVersionsFolder(gameDir) ?? guessFromFolderName(gameDir)
  if (!guessed) {
    const fromSaves = readVersionFromSaves(gameDir)
    if (fromSaves) {
      const loader = guessLoaderFromMods(join(gameDir, 'mods'))
      guessed = {
        mcVersion: fromSaves,
        loader: loader?.loader ?? 'vanilla',
        loaderVersion: loader?.loaderVersion ?? ''
      }
      logger.info(`Version ${fromSaves} aus einer gespeicherten Welt gelesen`)
    }
  }

  if (!guessed) {
    throw new Error(
      tr('Die Minecraft-Version dieses Ordners konnte nicht ermittelt werden. Das passiert, wenn der Ordner weder einen "versions"-Unterordner noch eine gespeicherte Welt enthält. Lege die Instanz von Hand an und kopiere die Dateien anschließend über „Ordner“ bei der Instanz hinein.', 'The Minecraft version of this folder could not be determined. This happens when the folder has neither a "versions" subfolder nor a saved world. Create the instance by hand and then copy the files in via "Folder" on the instance.')
    )
  }

  // Lunar and Feather land here too: both are plain game directories, so the
  // guessing chain above is what finds their version either way. Naming them
  // only changes the label the import carries afterwards.
  const client = readVanillaClientFolder(gameDir) ?? readVanillaClientFolder(sourceDir)

  return {
    flavour: client?.flavour ?? 'minecraft',
    name: folderName === '.minecraft' ? tr('Importiertes Minecraft', 'Imported Minecraft') : folderName,
    mcVersion: guessed.mcVersion,
    loader: guessed.loader,
    loaderVersion: guessed.loaderVersion,
    gameDir
  }
}

/* ------------------------------------------------------------------ *
 * Analysis
 * ------------------------------------------------------------------ */

/** Counts entries in a folder without walking into it. */
function countEntries(dir: string, filter?: (name: string) => boolean): number {
  try {
    const entries = readdirSync(dir, { withFileTypes: true })
    return entries.filter((entry) => (filter ? filter(entry.name) : true)).length
  } catch {
    return 0
  }
}

/** Rough size of a folder, capped so a huge tree cannot stall the analysis. */
function roughSize(dir: string, budgetFiles = 4000): number {
  let total = 0
  let seen = 0
  const stack = [dir]

  while (stack.length > 0 && seen < budgetFiles) {
    const current = stack.pop() as string
    let entries: Dirent[]
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (seen >= budgetFiles) break
      // Symlinks are neither followed nor measured: the import skips the ones
      // pointing outside the source folder anyway.
      if (entry.isSymbolicLink()) continue
      const full = join(current, entry.name)
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue
        stack.push(full)
        continue
      }
      seen++
      try {
        total += statSync(full).size
      } catch {
        // A file that vanished between listing and measuring is not worth an error.
      }
    }
  }
  return total
}

const JAR = (name: string): boolean => name.toLowerCase().endsWith('.jar') || name.toLowerCase().endsWith('.jar.disabled')
const PACK = (name: string): boolean =>
  name.toLowerCase().endsWith('.zip') || !name.includes('.')

/** Counts what a game directory holds, for the report shown before importing. */
function countGameDir(gameDir: string): ImportCounts {
  return {
    mods: countEntries(join(gameDir, 'mods'), JAR),
    resourcePacks: countEntries(join(gameDir, 'resourcepacks'), PACK),
    shaderPacks: countEntries(join(gameDir, 'shaderpacks'), PACK),
    worlds: countEntries(join(gameDir, 'saves')),
    configs: countEntries(join(gameDir, 'config'))
  }
}

/**
 * Looks at a folder and reports what an import would find, writing nothing.
 *
 * The import itself used to be the only way to learn whether a folder was
 * usable at all: `detectInstanceFolder` throws a precise German sentence when
 * it cannot place a folder, and that sentence only ever reached the user as a
 * failed import. Here the same detection runs, but a throw becomes a finding,
 * and the counts are gathered either way, so a folder whose version cannot be
 * read still shows the worlds and mods that are sitting in it.
 */
export function analyzeInstanceFolder(sourceDir: string): ImportAnalysis {
  const findings: ImportFinding[] = []

  if (!existsSync(sourceDir) || !statSync(sourceDir).isDirectory()) {
    return {
      path: sourceDir,
      kind: 'unknown',
      sourceLabel: tr('Unbekannt', 'Unknown'),
      name: basename(sourceDir) || 'Import',
      mcVersion: null,
      loader: null,
      loaderVersion: '',
      versionGuessed: false,
      counts: { mods: 0, resourcePacks: 0, shaderPacks: 0, worlds: 0, configs: 0 },
      findings: [{ level: 'blocker', title: tr('Der gewählte Pfad ist kein Ordner.', 'The chosen path is not a folder.') }],
      estimatedBytes: 0,
      canImport: false
    }
  }

  let detected: DetectedInstance | null = null
  let detectionError: string | null = null
  try {
    detected = detectInstanceFolder(sourceDir)
  } catch (err) {
    detectionError = err instanceof Error ? err.message : String(err)
  }

  // Even without a successful detection there may be a game folder worth
  // counting, so the report can say what is there instead of only what failed.
  const gameDir =
    detected?.gameDir ??
    (looksLikeGameDir(sourceDir)
      ? sourceDir
      : ['.minecraft', 'minecraft']
          .map((name) => join(sourceDir, name))
          .find((path) => existsSync(path) && looksLikeGameDir(path)) ?? null)

  const counts = gameDir
    ? countGameDir(gameDir)
    : { mods: 0, resourcePacks: 0, shaderPacks: 0, worlds: 0, configs: 0 }

  const anyContent =
    counts.mods + counts.resourcePacks + counts.shaderPacks + counts.worlds + counts.configs > 0

  if (detected) {
    findings.push({
      level: 'ok',
      title: tr(`Als ${FLAVOUR_SOURCE_NAMES[detected.flavour]} erkannt`, `Recognized as ${FLAVOUR_SOURCE_NAMES[detected.flavour]}`),
      detail: `Minecraft ${detected.mcVersion}${
        detected.loader !== 'vanilla'
          ? `, ${detected.loader} ${detected.loaderVersion}`.trimEnd()
          : tr(', ohne Mod-Loader', ', without mod loader')
      }`
    })
  } else {
    findings.push({
      level: 'blocker',
      title: tr('Der Ordner konnte keinem bekannten Launcher zugeordnet werden', 'The folder could not be matched to any known launcher'),
      detail: detectionError ?? undefined
    })
    if (anyContent) {
      findings.push({
        level: 'warn',
        title: tr('Es wurden trotzdem Inhalte gefunden', 'Content was found anyway'),
        detail: tr('Ein Import ist möglich, die Minecraft-Version und der Mod-Loader müssen dann aber von Hand gewählt werden.', 'An import is possible, but the Minecraft version and mod loader then have to be chosen by hand.')
      })
    }
  }

  // A version read out of a versions folder, a folder name or a saved world is
  // a good guess, not a fact, and the difference matters enough to say so.
  const versionGuessed =
    detected != null && (detected.flavour === 'minecraft' || detected.flavour === 'lunar' || detected.flavour === 'feather')

  if (versionGuessed) {
    findings.push({
      level: 'warn',
      title: tr('Die Minecraft-Version wurde geschätzt', 'The Minecraft version was estimated'),
      detail: tr('Dieser Ordner führt keine eigene Beschreibung mit, die Version stammt daher aus dem Ordnerinhalt. Prüfe sie, bevor du importierst.', 'This folder has no description of its own, so the version comes from its contents. Check it before you import.')
    })
  }

  if (gameDir && counts.mods > 0 && detected?.loader === 'vanilla') {
    findings.push({
      level: 'warn',
      title: tr(
        `${counts.mods} ${counts.mods === 1 ? 'Mod' : 'Mods'} gefunden, aber kein Mod-Loader erkannt`,
        `${counts.mods} ${counts.mods === 1 ? 'mod' : 'mods'} found, but no mod loader recognized`
      ),
      detail: tr('Ohne Loader startet Minecraft die Mods nicht. Der Loader lässt sich nachträglich setzen.', 'Without a loader Minecraft does not load the mods. The loader can be set afterwards.')
    })
  }

  if (gameDir && !anyContent) {
    findings.push({
      level: 'blocker',
      title: tr('In diesem Ordner wurden keine Mods, Welten oder Konfigurationen gefunden', 'No mods, worlds or configs were found in this folder'),
      detail: tr('Es gäbe nichts zu übernehmen.', 'There would be nothing to import.')
    })
  }

  return {
    path: sourceDir,
    kind: detected?.flavour ?? 'unknown',
    sourceLabel: detected ? FLAVOUR_SOURCE_NAMES[detected.flavour] : tr('Unbekannt', 'Unknown'),
    name: detected?.name ?? basename(sourceDir) ?? 'Import',
    mcVersion: detected?.mcVersion ?? null,
    loader: detected?.loader ?? null,
    loaderVersion: detected?.loaderVersion ?? '',
    versionGuessed,
    counts,
    findings,
    estimatedBytes: gameDir ? roughSize(gameDir) : 0,
    canImport: Boolean(gameDir) && anyContent
  }
}

/* ------------------------------------------------------------------ *
 * Import
 * ------------------------------------------------------------------ */

/** Gives the owner write permission (on Windows: clears read-only). */
async function makeWritable(file: string): Promise<void> {
  try {
    const info = await stat(file)
    if ((info.mode & 0o200) === 0) await chmod(file, info.mode | 0o200)
  } catch {
    // the copy is there; a file that stays read-only is no reason to fail
  }
}

/**
 * Copies a foreign instance folder across, a file at a time.
 *
 * This used `cpSync`, which copies a whole tree in one blocking call. The
 * folders it is pointed at are exactly the large ones — an existing
 * `.minecraft` or Prism instance, world saves and all — so importing a
 * long-played setup froze the entire launcher for as long as the copy took,
 * with no window, no progress and nothing to cancel. Awaiting per file gives
 * the interface room to breathe and lets the task report as it goes.
 */
async function copyGameFiles(
  from: string,
  to: string,
  onFile?: (count: number) => void,
  /** Throws to abort, so the caller can raise its own cancellation error. */
  checkCancelled?: () => void
): Promise<{ files: number; skippedLinks: number; failed: string[] }> {
  let files = 0
  let skippedLinks = 0
  const failed: string[] = []
  let lastReport = Date.now()
  const stack: string[] = ['']
  /** Real paths of folders already entered through a link. */
  const walkedThroughLinks = new Set<string>()

  while (stack.length > 0) {
    const rel = stack.pop()
    if (rel === undefined) continue

    const source = rel ? join(from, rel) : from
    let entries: Dirent[]
    try {
      entries = await readdir(source, { withFileTypes: true })
    } catch (err) {
      // A folder that cannot be read (no permission, for instance owned by
      // root after the launcher once ran with sudo) used to be dropped
      // without a word, and the import reported success without the worlds.
      if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') failed.push(rel || '.')
      continue
    }

    for (const entry of entries) {
      // Checked per entry so a cancel lands within one file instead of after
      // the whole folder. The button used to go through with nothing reading
      // it, and the import carried on and reported success.
      checkCancelled?.()

      const childRel = rel ? join(rel, entry.name) : entry.name
      // Only the top level is filtered, exactly as before: these are the
      // directories the launcher manages centrally and shares between
      // instances, so bringing a second copy across would waste gigabytes.
      if (!rel && SKIP_DIRS.has(entry.name.toLowerCase())) continue
      if (!rel && !entry.isDirectory() && SKIP_FILES.has(entry.name.toLowerCase())) continue

      const target = join(to, childRel)

      if (entry.isSymbolicLink()) {
        const linkSource = join(from, childRel)
        let raw: string | null = null
        try {
          raw = await readlink(linkSource)
        } catch {
          continue
        }

        // Resolved the same way the OS would follow it: relative to the
        // link's own folder, or as-is if absolute. `extractLink` in
        // archive.ts already does this for tar.gz entries; this walk skipped
        // it entirely and recreated whatever a source folder's links pointed
        // to, no matter where that was. A folder import is exactly the
        // untrusted-input case that check exists for: a link to `/etc/shadow`
        // or an SSH key would otherwise land inside the instance unchanged,
        // and `zipFolder` follows links when it later backs the instance up.
        const sourceRoot = resolve(from)
        const resolvedTarget = isAbsolute(raw) ? resolve(raw) : resolve(dirname(linkSource), raw)
        const contained = resolvedTarget === sourceRoot || resolvedTarget.startsWith(sourceRoot + sep)

        if (!contained) {
          skippedLinks++
          continue
        }

        // Re-expressed for the new location rather than reused verbatim: `to`
        // sits at a different depth than `from`, so a relative target that
        // was correct in the source folder can point somewhere else entirely
        // once copied straight across.
        const newTarget = join(to, relative(sourceRoot, resolvedTarget))
        const newRelative = relative(dirname(target), newTarget)

        try {
          await mkdir(join(target, '..'), { recursive: true })
          // Windows has to be told a link points at a folder: it cannot look,
          // the target is only copied later in this walk, and a folder reached
          // through a file link reads as broken.
          const kind = await stat(linkSource)
          await symlink(newRelative, target, kind.isDirectory() ? 'dir' : 'file')
          files++
        } catch {
          // Windows hands out symlink permission sparingly. The target already
          // passed the containment check above, so recreating its actual
          // content here is exactly as safe as the link would have been.
          try {
            // The check above is only about the link's own text. A link to
            // "B\secret" passes it while B itself points outside, and the
            // copy below follows the whole chain: the user's own files came
            // along into the instance. Resolved for real here.
            const realRoot = await realpath(sourceRoot)
            const realTarget = await realpath(linkSource)
            if (realTarget !== realRoot && !realTarget.startsWith(realRoot + sep)) {
              skippedLinks++
              continue
            }
            const kind = await stat(linkSource)
            if (kind.isDirectory()) {
              // A link to one of its own parent folders ("saves/loop" to the
              // root) was followed again and again: the whole tree, worlds and
              // all, came across about twenty times until the path limit or a
              // full disk. Each real folder is walked once, and never one the
              // link itself sits inside.
              const realParent = await realpath(dirname(linkSource))
              if (realParent === realTarget || realParent.startsWith(realTarget + sep) || walkedThroughLinks.has(realTarget)) {
                skippedLinks++
                continue
              }
              walkedThroughLinks.add(realTarget)
              // Handed to the main loop as an ordinary folder instead of
              // copied here directly: copying a symlinked directory's target
              // through `copyFile` throws EISDIR, which the old fallback
              // caught and discarded, dropping the whole subtree with no
              // error and no log entry.
              await mkdir(target, { recursive: true })
              stack.push(childRel)
            } else {
              await mkdir(join(target, '..'), { recursive: true })
              await copyFile(linkSource, target)
              files++
            }
          } catch {
            // A broken link, or a target that vanished mid-import.
          }
        }
        continue
      }

      if (entry.isDirectory()) {
        await mkdir(target, { recursive: true })
        stack.push(childRel)
        continue
      }

      // Named pipes, sockets and devices are no game data. Opening a pipe
      // for reading waits for a writer, and the import froze there for good.
      if (!entry.isFile()) continue

      try {
        await mkdir(join(target, '..'), { recursive: true })
        await copyFile(join(from, childRel), target)
        // The copy keeps the source's read-only flag. From a CD, an image or
        // a folder marked read-only, Minecraft could then save neither its
        // settings nor the worlds, and the launcher could not edit them.
        await makeWritable(target)
        files++
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code
        // A full disk fails every file after this one too; carrying on only
        // turned it into an import that reported success with half its files.
        if (code === 'ENOSPC') {
          throw new Error(tr('Auf dem Datenträger ist nicht genug Platz für den Import.', 'There is not enough space on the disk for the import.'))
        }
        // A file that vanished mid-copy is nothing to report. One the OS will
        // not hand over (another program holding it) is: it used to be
        // skipped without a word.
        if (code !== 'ENOENT') failed.push(childRel)
      }

      // Reported on time rather than every 200th file. An import of a hundred
      // files finished without ever showing a number, which reads as a frozen
      // dialog when those hundred files are large.
      if (Date.now() - lastReport >= 250) {
        onFile?.(files)
        lastReport = Date.now()
      }
    }
  }
  return { files, skippedLinks, failed }
}

// Getters, since this module loads before the language is set.
const FLAVOUR_LABELS: Record<SourceFlavour, string> = {
  get prism() {
    return tr('Aus Prism/MultiMC übernommen', 'Imported from Prism/MultiMC')
  },
  get launchgabi() {
    return tr('Aus einem Launch-Gabi-Ordner übernommen', 'Imported from a Launch Gabi folder')
  },
  get curseforge() {
    return tr('Aus der CurseForge-App übernommen', 'Imported from the CurseForge app')
  },
  get gdlauncher() {
    return tr('Aus GDLauncher übernommen', 'Imported from GDLauncher')
  },
  get 'modrinth-app'() {
    return tr('Aus der Modrinth-App übernommen', 'Imported from the Modrinth App')
  },
  get lunar() {
    return tr('Aus Lunar Client übernommen', 'Imported from Lunar Client')
  },
  get feather() {
    return tr('Aus Feather Client übernommen', 'Imported from Feather Client')
  },
  get minecraft() {
    return tr('Aus einem Minecraft-Ordner übernommen', 'Imported from a Minecraft folder')
  },
}

/** Short source names for the analysis screen, without the "übernommen". */
const FLAVOUR_SOURCE_NAMES: Record<SourceFlavour, string> = {
  prism: 'Prism / MultiMC',
  launchgabi: 'Launch Gabi',
  curseforge: 'CurseForge',
  gdlauncher: 'GDLauncher',
  'modrinth-app': 'Modrinth App',
  lunar: 'Lunar Client',
  feather: 'Feather Client',
  get minecraft() {
    return tr('Minecraft-Ordner', 'Minecraft folder')
  },
}

/**
 * Creates an instance from a folder another launcher wrote.
 *
 * The record is created first so the card shows up immediately; the copy then
 * runs as a task, exactly like the modpack importers.
 */
export async function importInstanceFolder(
  sourceDir: string,
  nameOverride?: string
): Promise<Instance> {
  const detected = detectInstanceFolder(sourceDir)
  const name = nameOverride?.trim() || detected.name

  logger.info(
    `Importiere Ordner (${detected.flavour}) "${name}": ${detected.mcVersion}, ` +
      `${detected.loader} ${detected.loaderVersion || '-'}`
  )

  const instance = await createInstance({
    name,
    mcVersion: detected.mcVersion,
    loader: detected.loader,
    loaderVersion: detected.loaderVersion,
    description: FLAVOUR_LABELS[detected.flavour],
    icon: '📥'
  }, { importing: true })

  // The content lock is held for the whole import, so the reconciler, a launch
  // and a backup all leave the folder alone while it is being filled.
  void withTask(tr(`${name} wird importiert`, `Importing ${name}`), tr('Dateien werden kopiert…', 'Copying files…'), instance.id, (task) => withContentLock(instance.id, async () => {
    ensureInstanceLayout(instance.id)
    const target = paths.gameDir(instance.id)

    task.update(tr('Welten, Mods und Konfigurationen werden kopiert…', 'Copying worlds, mods and configs…'), null)
    const { files: copied, skippedLinks, failed } = await copyGameFiles(
      detected.gameDir,
      target,
      (n) => task.update(tr(`Dateien kopiert: ${n}…`, `Files copied: ${n}…`), null),
      () => task.throwIfCancelled()
    )
    logger.info(
      `${copied} Dateien nach ${instance.id} kopiert` +
        (skippedLinks > 0 ? `, ${skippedLinks} Verknüpfung(en) außerhalb des Ordners übersprungen` : '')
    )
    // `copyGameFiles` checks cancellation per file, but nothing below here did:
    // a cancel that landed right after the copy finished was silently ignored,
    // and the import went on to register content and report itself as finished
    // anyway.
    task.throwIfCancelled()

    task.update(tr('Mods werden erfasst…', 'Registering mods…'), 0.9)
    // Forced: the import holds the content lock itself.
    await syncContentWithDisk(instance.id, { force: true })
    task.throwIfCancelled()

    // The base setup (Minecraft itself) that `createInstance` started in the
    // background may still be running or may have failed by now; marking the
    // instance installed without checking would hide that. Raced against the
    // task's own signal: this wait alone can take minutes, and a cancel must
    // not sit through all of it.
    const baseSetupOk = await waitForInstanceSetup(instance.id, task.signal)
    task.throwIfCancelled()
    if (!baseSetupOk) {
      persist({ ...getInstance(instance.id), installing: false, installed: false })
      throw new Error(
        tr('Minecraft selbst konnte nicht eingerichtet werden. Nutze "Reparieren", um es erneut zu versuchen.', 'Minecraft itself could not be set up. Use "Repair" to try again.')
      )
    }

    task.throwIfCancelled()
    persist({ ...getInstance(instance.id), installing: false, installed: true })

    // The final status line below is gone a moment later; what was left
    // behind has to reach the user in a way that stays.
    if (failed.length > 0) {
      logger.warn(`Beim Import nicht kopiert: ${failed.join(', ')}`)
    }
    if (failed.length > 0 || skippedLinks > 0) {
      const shown = failed.slice(0, 3).join(', ') + (failed.length > 3 ? tr(' und weitere', ' and more') : '')
      const one = failed.length === 1
      const oneLink = skippedLinks === 1
      notify(
        'warning',
        tr('Nicht alles wurde übernommen', 'Not everything was copied'),
        [
          failed.length > 0
            ? tr(
                `${failed.length} ${one ? 'Datei oder Ordner ließ' : 'Dateien oder Ordner ließen'} sich nicht kopieren, etwa weil ein anderes Programm sie geöffnet hält oder die Leserechte fehlen: ${shown}.`,
                `${failed.length} ${one ? 'file or folder' : 'files or folders'} could not be copied, for instance because another program keeps ${one ? 'it' : 'them'} open or read permission is missing: ${shown}.`
              )
            : '',
          skippedLinks > 0
            ? tr(
                `${skippedLinks} ${oneLink ? 'Verknüpfung zeigte' : 'Verknüpfungen zeigten'} nach außerhalb des Ordners und ${oneLink ? 'wurde' : 'wurden'} ausgelassen.`,
                `${skippedLinks} ${oneLink ? 'link pointed' : 'links pointed'} outside the folder and ${oneLink ? 'was' : 'were'} left out.`
              )
            : ''
        ]
          .filter(Boolean)
          .join(' '),
        { route: `/instances/${instance.id}` }
      )
    }

    task.update(
      tr(
        `Import abgeschlossen (${copied} ${copied === 1 ? 'Datei' : 'Dateien'})` +
          (skippedLinks > 0
            ? `, ${skippedLinks} ${skippedLinks === 1 ? 'Verknüpfung zeigte' : 'Verknüpfungen zeigten'} nach ` +
              `außerhalb des Ordners und wurde${skippedLinks === 1 ? '' : 'n'} übersprungen`
            : ''),
        `Import finished (${copied} ${copied === 1 ? 'file' : 'files'})` +
          (skippedLinks > 0
            ? `, ${skippedLinks} ${skippedLinks === 1 ? 'link pointed' : 'links pointed'} outside the folder and ${skippedLinks === 1 ? 'was' : 'were'} skipped`
            : '')
      ),
      1
    )
  })).catch(async (err) => {
    logger.error(`Ordner-Import von ${name} fehlgeschlagen:`, err)
    if (err instanceof TaskCancelledError) {
      // The background base setup `createInstance` started may still be
      // downloading libraries or installing a loader. Deleting the instance
      // out from under it used to make that setup fail moments later with
      // "Instanz ... existiert nicht"; instances.ts now ends it quietly once
      // the instance is gone, but waiting for it to actually finish first
      // avoids the race rather than only papering over its outcome.
      await waitForInstanceSetup(instance.id)
      // The source folder was only ever read from, so nothing is lost by
      // starting over. Left in place, the half copied files carry no marker
      // of the cancel and a later "Spielen" would treat them as a real,
      // finished install.
      try {
        deleteInstance(instance.id)
        return
      } catch (deleteErr) {
        logger.warn(`Abgebrochener Ordner-Import von ${instance.id} konnte nicht gelöscht werden:`, deleteErr)
        notify(
          'warning',
          tr('Import abgebrochen', 'Import cancelled'),
          tr(
            `"${name}" wurde abgebrochen und ist unvollständig. Lösche die Instanz und importiere den Ordner erneut.`,
            `"${name}" was cancelled and is incomplete. Delete the instance and import the folder again.`
          ),
          { route: `/instances/${instance.id}` }
        )
      }
    }
    // The base setup may still be running, and it used to mark the instance
    // installed once it finished, after this had already said it is not.
    await waitForInstanceSetup(instance.id)
    try {
      persist({ ...getInstance(instance.id), installing: false, installed: false })
    } catch (persistErr) {
      logger.warn(`Importstatus von ${instance.id} nicht zurückgesetzt:`, persistErr)
    }
  }).finally(() => finishImport(instance.id))

  return instance
}
