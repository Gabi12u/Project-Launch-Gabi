import { randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { BackupEntry, GameVersionTarget, LoaderId } from '@shared/types'
import { isValidVersionString, paths } from '../paths'
import { getSettings, readJson, readJsonResult, readPreviousJson, writeJsonAtomic } from '../store'
import { log } from '../logger'
import { notify } from '../events'
import { TaskCancelledError, withTask } from '../tasks'
import { extractAllSlowly, listEntriesStreaming, zipFolder, ZIP_TEMP_SUFFIX } from './archive'
import { getInstance, tryGetInstance } from './instances'
import { withArchiving, withRestoreLock } from './restoreLock'
import { isRunning, isStarting } from './running'
import { isContentBusy } from './contentLock'
// Not imported from `repair.ts` directly: that file imports `content.ts`,
// which imports this one for its own safety copy, so reading the marker
// straight out of `repair.ts` here would close that loop. See the comment on
// `repairLock.ts` itself.
import { isRepairing } from './repairLock'
import { tr } from '@shared/i18n'

const logger = log('backups')

const LOADERS: LoaderId[] = ['vanilla', 'fabric', 'forge', 'neoforge', 'quilt']

/** A recorded game version, only when it is well formed. `backups.json` is a file on the user's disk. */
export function wellFormedGame(raw: unknown): GameVersionTarget | undefined {
  const value = raw as Partial<GameVersionTarget> | null | undefined
  if (!value || typeof value.mcVersion !== 'string' || !isValidVersionString(value.mcVersion)) return undefined
  if (typeof value.loader !== 'string' || !LOADERS.includes(value.loader)) return undefined
  const loaderVersion = typeof value.loaderVersion === 'string' ? value.loaderVersion : ''
  if (loaderVersion && !isValidVersionString(loaderVersion)) return undefined
  return { mcVersion: value.mcVersion, loader: value.loader, loaderVersion }
}

/**
 * The Minecraft version and loader a backup was made with. Undefined for
 * backups from before this was recorded; the caller then has nothing better
 * than the instance as it is now.
 */
export function backupGame(entry: BackupEntry): GameVersionTarget | undefined {
  return wellFormedGame(entry.game)
}

/** "2026-11-11 14:05:33" in the user's own time zone. */
function localStamp(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`
}

/**
 * The part of an error that may be shown to the user. A raw fs error carries
 * the absolute path and with it the Windows user name, so only its code
 * (EBUSY, EPERM, ENOSPC) goes through; the full error is in the log. Our own
 * errors carry no code and are already written for the user.
 */
function userFacingReason(err: unknown): string {
  const code = err && typeof err === 'object' && 'code' in err ? (err as { code: unknown }).code : undefined
  if (typeof code === 'string') return code
  return err instanceof Error ? err.message : String(err)
}

/**
 * Turns an index entry's file name into a path inside the backup folder.
 *
 * The name comes out of `backups.json`, a file on the user's disk that
 * nothing stops them or a broken write from filling with `../../something`.
 * Deleting instances and recordings both check their paths this way; the
 * pruning of old backups was the one deletion that trusted its input.
 */
function backupPath(instanceId: string, fileName: string): string {
  const dir = resolve(paths.instanceBackups(instanceId))
  const target = resolve(dir, fileName)
  if (!target.startsWith(dir + sep)) {
    throw new Error(tr(`Die Sicherung ${fileName} liegt nicht im Sicherungsordner dieser Instanz.`, `The backup ${fileName} is not in this instance's backup folder.`))
  }
  return target
}

/**
 * Confirms `instanceId` cannot walk `paths.instanceBackups` outside the
 * shared backups root, without requiring a live instance to exist for it.
 *
 * Deleting an instance removes its folder and its backup folder in two
 * separate steps, on purpose, because a locked file (a virus scanner, an
 * indexer) can make the second one fail while the first already succeeded.
 * The backup folder that is left behind then belongs to no instance any
 * more, and listing/deleting it from the all-instances backup view is the
 * only cleanup path a user has for that case. Requiring `getInstance` to
 * succeed here, the same way `restoreBackupUnlocked` correctly does before
 * writing into a game folder that must exist, would make that orphaned
 * folder permanently invisible instead. This checks the one thing that
 * actually matters for these two read/delete operations: that the id still
 * resolves inside the backups root, not that it currently names a real
 * instance.
 */
function assertBackupIdSafe(instanceId: string): void {
  const root = resolve(paths.backups())
  const dir = resolve(paths.instanceBackups(instanceId))
  if (dir !== root && !dir.startsWith(root + sep)) {
    throw new Error(tr(`Ungültige Instanz-Kennung für Sicherungen: ${instanceId}`, `Invalid instance ID for backups: ${instanceId}`))
  }
}

/**
 * What a backup can hold, in the order shown in the UI. Most keys are a
 * folder of the same name; `settings` and `other` stand for several entries
 * at the top of the game folder, see `pathsFor`.
 *
 * Kept to at most ten keys: the cloud server stores no more than that per
 * backup and would silently drop the rest.
 */
export const BACKUP_TARGETS = [
  { key: 'saves', label: 'Welten' },
  { key: 'config', label: 'Konfiguration' },
  { key: 'settings', label: 'Spieleinstellungen und Serverliste' },
  { key: 'mods', label: 'Mods' },
  { key: 'resourcepacks', label: 'Resourcepacks' },
  { key: 'shaderpacks', label: 'Shader' },
  { key: 'screenshots', label: 'Screenshots' },
  { key: 'other', label: 'Weitere Daten' }
] as const

const BACKUP_TARGET_KEYS = new Set<string>(BACKUP_TARGETS.map((t) => t.key))

/** What a backup holds when nobody chose: worlds, mod config, game settings and server list. */
export const DEFAULT_BACKUP_INCLUDES = ['saves', 'config', 'settings']

/**
 * Loose files at the top of the game folder that `settings` stands for.
 * Every backup used to be folders only, so the graphics settings, key
 * bindings and the server list never came along, and a cloud backup opened
 * on another PC started with defaults and no servers.
 */
const SETTINGS_FILES = ['options.txt', 'servers.dat', 'optionsof.txt', 'optionsshaders.txt', 'hotbar.nbt']

/** Top-level names that one of the fixed keys already covers. */
const FIXED_NAMES = new Set<string>([
  ...BACKUP_TARGETS.map((t) => t.key).filter((key) => key !== 'settings' && key !== 'other'),
  ...SETTINGS_FILES
])

/**
 * Top-level entries `other` leaves out: logs, caches and crash dumps the game
 * or the loader write anew on every start, and that only make an archive
 * bigger.
 */
const OTHER_SKIPPED = new Set(['logs', 'crash-reports', 'debug', 'downloads', '.fabric', '.mixin.out', 'natives', '.cache', 'session.lock'])

/** One plain file or folder name, never a path or a drive. */
function isPlainName(name: string): boolean {
  return name !== '' && name !== '.' && name !== '..' && !/[\\/:*?"<>|\0]/.test(name)
}

function belongsToOther(name: string): boolean {
  const lower = name.toLowerCase()
  if (!isPlainName(name) || FIXED_NAMES.has(lower) || OTHER_SKIPPED.has(lower)) return false
  if (/^(hs_err|replay)_pid\d+\.log$/.test(lower) || lower.endsWith('.dat_old') || lower.endsWith('.tmp')) return false
  return true
}

/** The names directly inside a folder, or none if it cannot be read. */
function topLevelNames(dir: string): string[] {
  try {
    return readdirSync(dir)
  } catch {
    return []
  }
}

/**
 * The entries at the top of the game folder that a list of keys stands for.
 * `present` names what is there to choose from for `other`: the game folder
 * when packing, the game folder and the archive together when restoring, so
 * the restore also moves aside what was added since and brings back what was
 * removed since.
 */
function pathsFor(includes: readonly string[], present: readonly string[]): string[] {
  const out = new Set<string>()
  for (const key of includes) {
    if (key === 'settings') SETTINGS_FILES.forEach((name) => out.add(name))
    else if (key === 'other') present.filter(belongsToOther).forEach((name) => out.add(name))
    else out.add(key)
  }
  return [...out]
}

/**
 * The backup keys an archive really holds, judged by its top-level entries.
 * For archives that bring no list of their own, such as a backup uploaded on
 * the cloud website: restored as "worlds and settings" by default, those two
 * folders were moved aside even when the archive held something else
 * entirely, and came back empty.
 *
 * Never `other`: an archive without a list is a zip someone put together by
 * hand, and reading every unknown name in it as "the rest of the game folder"
 * would move aside everything at the top of the instance on restore.
 */
export async function foldersInArchive(file: string): Promise<string[]> {
  const roots = new Set<string>()
  for (const entry of await listEntriesStreaming(file)) {
    const parts = entry.name.replace(/\\/g, '/').split('/')
    if (parts.length > 1 && FIXED_NAMES.has(parts[0]) && BACKUP_TARGET_KEYS.has(parts[0])) roots.add(parts[0])
    if (parts.length === 1 && SETTINGS_FILES.includes(parts[0])) roots.add('settings')
  }
  return BACKUP_TARGETS.map((t) => t.key).filter((key) => roots.has(key))
}

/**
 * Keeps only the folder keys this feature actually knows about.
 *
 * `includes` reaches `createBackupUnlocked` straight from `instance:update`'s
 * neighbour `backups:create`, and `entry.includes` written into `backups.json`
 * is read back by a restore later. Both used to be handed to `join()`
 * unchecked; a key with "../" segments packed, and on restore moved aside,
 * a folder that was never part of the game directory at all. Every real
 * caller only ever needs one of the six fixed keys below, so anything else
 * is simply dropped rather than trusted.
 */
function sanitizeIncludes(includes: readonly string[]): string[] {
  return includes.filter((key) => BACKUP_TARGET_KEYS.has(key))
}

/** How many safety copies from before a repair or a restore are kept per kind. */
const SAFETY_COPIES_KEPT = 5

/**
 * How many backups downloaded from the cloud are kept per instance. Each is
 * a full copy of several gigabytes, and the cloud still holds the newest one.
 */
const CLOUD_COPIES_KEPT = 2

function indexFile(instanceId: string): string {
  return join(paths.instanceBackups(instanceId), 'backups.json')
}

/**
 * The backup list of an instance. A damaged list is set aside with a notice;
 * a list that cannot be read right now (locked) reads as empty for display,
 * but `forWrite` refuses instead, because writing the new list back would
 * otherwise drop every older backup from it for good.
 */
function readIndex(instanceId: string, forWrite = false): BackupEntry[] {
  return readIndexDetailed(instanceId, forWrite).entries
}

/** `readIndex`, saying also whether the list had to be rebuilt from the folder. */
function readIndexDetailed(instanceId: string, forWrite = false): { entries: BackupEntry[]; rebuilt: boolean } {
  const result = readJsonResult<BackupEntry[]>(indexFile(instanceId), true)
  if (result.ok && Array.isArray(result.value)) return { entries: result.value, rebuilt: false }
  if (!result.ok && result.reason === 'unreadable') {
    if (forWrite) {
      throw new Error(
        tr(
          'Die Liste der Sicherungen ist gerade gesperrt. Versuche es gleich noch einmal.',
          'The list of backups is locked right now. Try again in a moment.'
        )
      )
    }
    return { entries: [], rebuilt: false }
  }
  // Damaged (set aside just now), of the wrong shape, or gone.
  const entries = rebuildIndex(instanceId)
  return { entries, rebuilt: entries.length > 0 }
}

/** The UTC time in a file name like `backup-2026-11-14_19-08-32-a1b2c3.zip`. */
function stampOf(fileName: string): number | null {
  const match = /^backup-(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})-/.exec(fileName)
  if (!match) return null
  const [, y, mo, d, h, mi, s] = match.map(Number)
  const time = Date.UTC(y, mo - 1, d, h, mi, s)
  return Number.isFinite(time) ? time : null
}

/**
 * The backup list rebuilt from the archives in the folder, for when
 * `backups.json` is damaged or gone. It used to read as empty: every backup
 * vanished from the launcher, and the next one wrote a list naming only
 * itself, so the older archives stayed on disk for good, seen by nobody.
 * The last good copy of the list comes first, for names and contents, then
 * every archive it does not know. Those are marked as made by hand, so no
 * automatic cleanup ever deletes one of them.
 */
function rebuildIndex(instanceId: string): BackupEntry[] {
  const dir = paths.instanceBackups(instanceId)
  let archives: string[]
  try {
    archives = readdirSync(dir).filter((name) => name.toLowerCase().endsWith('.zip'))
  } catch {
    return []
  }
  if (archives.length === 0) return []

  const previous = readPreviousJson<BackupEntry[]>(indexFile(instanceId))
  const known = (Array.isArray(previous) ? previous : []).filter(
    (entry) => typeof entry?.fileName === 'string' && typeof entry.id === 'string' && archives.includes(entry.fileName)
  )
  const named = new Set(known.map((entry) => entry.fileName))
  const instanceName = tryGetInstance(instanceId)?.name ?? instanceId
  const found: BackupEntry[] = []
  for (const fileName of archives) {
    if (named.has(fileName)) continue
    try {
      const stat = statSync(join(dir, fileName))
      if (!stat.isFile()) continue
      const createdAt = stampOf(fileName) ?? stat.mtimeMs
      found.push({
        // Derived from the file, so the same archive keeps its id until the
        // rebuilt list is written.
        id: `recovered-${fileName}`,
        instanceId,
        instanceName,
        name: tr(`Sicherung vom ${localStamp(new Date(createdAt))}`, `Backup from ${localStamp(new Date(createdAt))}`),
        fileName,
        createdAt,
        size: stat.size,
        reason: 'manual',
        // Read from the archive itself when it is restored.
        includes: []
      })
    } catch (err) {
      logger.warn(`Sicherungsdatei ${fileName} nicht lesbar:`, err)
    }
  }
  if (known.length + found.length > 0) {
    logger.warn(`Sicherungsliste von ${instanceId} neu aufgebaut: ${known.length} aus der letzten guten Liste, ${found.length} aus dem Ordner`)
  }
  return [...known, ...found]
}

function writeIndex(instanceId: string, entries: BackupEntry[]): void {
  // One entry per archive. A list rebuilt from the folder while a backup was
  // being made already holds the new archive, and that backup adds its own
  // entry in front: the first one, the real one, stays.
  const seen = new Set<string>()
  const unique = entries.filter((entry) => {
    if (!entry?.fileName) return true
    if (seen.has(entry.fileName)) return false
    seen.add(entry.fileName)
    return true
  })
  writeJsonAtomic(indexFile(instanceId), unique, { keepPrevious: true })
}

export function listBackups(instanceId?: string): BackupEntry[] {
  if (instanceId) {
    assertBackupIdSafe(instanceId)
    const { entries: index, rebuilt } = readIndexDetailed(instanceId)
    const present = index.filter(
      (entry) =>
        Boolean(entry?.fileName) &&
        existsSync(join(paths.instanceBackups(instanceId), entry.fileName))
    )

    // An entry whose zip is gone (a manual delete outside the app, a failed
    // write) used to stay in backups.json forever, just hidden from view. It
    // is only worth writing the cleaned list back when nothing is currently
    // touching this instance's backups; mid-operation the index can briefly
    // disagree with the disk on purpose (see `createBackupUnlocked`), and
    // this cleanup is a nice-to-have, not worth racing that. A list rebuilt
    // from the folder is written the same way, so it holds from now on.
    if ((rebuilt || present.length !== index.length) && !instanceLocks.has(instanceId)) {
      try {
        writeIndex(instanceId, present)
      } catch (err) {
        logger.warn(`Bereinigter Sicherungsindex von ${instanceId} nicht geschrieben:`, err)
      }
    }

    return present.sort((a, b) => b.createdAt - a.createdAt)
  }

  const root = paths.backups()
  if (!existsSync(root)) return []

  const all: BackupEntry[] = []
  for (const id of readdirSync(root)) {
    // A stray file, a vanished directory or an unreadable entry must not take
    // the whole backup list down with it.
    try {
      if (!statSync(join(root, id)).isDirectory()) continue
      all.push(...listBackups(id))
    } catch (err) {
      logger.warn(`Sicherungen von ${id} nicht lesbar:`, err)
    }
  }
  return all.sort((a, b) => b.createdAt - a.createdAt)
}

export interface CreateBackupOptions {
  name?: string
  reason?: BackupEntry['reason']
  /** Keys from BACKUP_TARGETS; defaults to DEFAULT_BACKUP_INCLUDES. */
  includes?: string[]
}

/**
 * One chain of pending backup work per instance.
 *
 * Creating and restoring both rename and unpack whole folders inside the same
 * game directory, and both run for many seconds. The UI's own guards vanish
 * the moment the view unmounts — a deep link or a desktop shortcut navigating
 * away is enough — so the only place this can be enforced reliably is here.
 * Two restores landing on one instance would otherwise move each other's
 * folders aside and extract over the top.
 */
const instanceLocks = new Map<string, Promise<unknown>>()

/**
 * The same queue for a modpack export, which reads the instance folders
 * just like a backup does. Restores waited for nothing it was doing.
 */
export function withBackupQueue<T>(instanceId: string, fn: () => Promise<T>): Promise<T> {
  return withInstanceLock(instanceId, fn)
}

async function withInstanceLock<T>(instanceId: string, fn: () => Promise<T>): Promise<T> {
  const previous = instanceLocks.get(instanceId) ?? Promise.resolve()
  // A failed operation must not wedge the queue for everything after it.
  // Marked as archiving only once it actually runs, not while it queues.
  const run = previous.catch(() => undefined).then(() => withArchiving(instanceId, fn))

  instanceLocks.set(instanceId, run)
  try {
    return await run
  } finally {
    if (instanceLocks.get(instanceId) === run) instanceLocks.delete(instanceId)
  }
}

/**
 * Whether a path is a file or a folder with at least one file anywhere below
 * it, links not followed.
 */
function holdsAnyFile(dir: string): boolean {
  try {
    if (statSync(dir).isFile()) return true
  } catch {
    return false
  }
  const stack = [dir]
  while (stack.length > 0) {
    const current = stack.pop() as string
    let entries: import('node:fs').Dirent[]
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (entry.isFile()) return true
      if (entry.isDirectory()) stack.push(join(current, entry.name))
    }
  }
  return false
}

/**
 * The chosen folders hold no file at all. A fresh instance always has an
 * empty saves folder, so this is the normal case for one only ever played on
 * servers, not a failure.
 */
export class NothingToBackUpError extends Error {}

/** The archive of one backup on disk, for sending it to the cloud. */
export function backupArchive(instanceId: string, backupId: string): { entry: BackupEntry; file: string } {
  assertBackupIdSafe(instanceId)
  const entry = readIndex(instanceId).find((e) => e.id === backupId)
  if (!entry) throw new Error(tr('Diese Sicherung gibt es nicht mehr.', 'This backup no longer exists.'))
  const file = backupPath(instanceId, entry.fileName)
  if (!existsSync(file)) throw new Error(tr('Die Sicherungsdatei fehlt auf der Festplatte.', 'The backup file is missing from the disk.'))
  return { entry, file }
}

/**
 * Takes a backup that came from the cloud into an instance's own list, so it
 * can be restored like any other and stays on this PC afterwards. The file is
 * moved, not copied: it was downloaded into the cache for exactly this.
 */
export async function addDownloadedBackup(
  instanceId: string,
  sourceFile: string,
  meta: { name: string; includes: string[]; createdAt: number; game?: GameVersionTarget }
): Promise<BackupEntry> {
  const instance = getInstance(instanceId)
  return withInstanceLock(instanceId, async () => {
    const dir = paths.instanceBackups(instanceId)
    mkdirSync(dir, { recursive: true })
    const fileName = `cloud-${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 6)}.zip`
    const target = backupPath(instanceId, fileName)
    try {
      renameSync(sourceFile, target)
    } catch {
      // Another drive: the cache and the data folder can live apart.
      copyFileSync(sourceFile, target)
      rmSync(sourceFile, { force: true })
    }
    // A backup uploaded on the website brings no folder list; the archive
    // itself then says which folders it holds.
    let includes = sanitizeIncludes(meta.includes)
    try {
      if (includes.length === 0) includes = await foldersInArchive(target)
    } catch (err) {
      rmSync(target, { force: true })
      throw err
    }
    if (includes.length === 0) {
      rmSync(target, { force: true })
      throw new Error(
        tr(
          'Dieses Cloud-Backup enthält keinen Ordner, den der Launcher einspielen kann, etwa saves, config oder mods.',
          'This cloud backup holds no folder the launcher can restore, such as saves, config or mods.'
        )
      )
    }
    const entry: BackupEntry = {
      id: randomUUID(),
      instanceId,
      instanceName: instance.name,
      name: meta.name,
      fileName,
      createdAt: Number.isFinite(meta.createdAt) ? meta.createdAt : Date.now(),
      size: statSync(target).size,
      reason: 'cloud',
      includes,
      game: wellFormedGame(meta.game)
    }
    try {
      writeIndex(instanceId, [entry, ...readIndex(instanceId, true)])
    } catch (err) {
      rmSync(target, { force: true })
      throw err
    }
    // Never the one just downloaded: sorted by the date it was made, an older
    // cloud backup fell behind two newer copies and was cleaned away before
    // it could be restored ("backup not found").
    pruneAutomatic(instanceId, entry.id)
    return entry
  })
}

export async function createBackup(
  instanceId: string,
  options: CreateBackupOptions = {}
): Promise<BackupEntry> {
  return withInstanceLock(instanceId, () => createBackupUnlocked(instanceId, options))
}

/**
 * The actual work, without taking the lock.
 *
 * `restoreBackup` already holds it when it takes its safety copy, so going
 * through the public entry point there would deadlock against itself.
 */
async function createBackupUnlocked(
  instanceId: string,
  options: CreateBackupOptions = {}
): Promise<BackupEntry> {
  const instance = getInstance(instanceId)
  const requested = options.includes?.length ? sanitizeIncludes(options.includes) : []
  const includes = requested.length > 0 ? requested : DEFAULT_BACKUP_INCLUDES
  const reason = options.reason ?? 'manual'

  // Same guard `restoreBackupUnlocked` has: a repair rewrites the same
  // subfolders a backup is about to read from.
  if (isRepairing(instanceId)) {
    throw new Error(tr('Diese Instanz wird gerade repariert. Warte, bis das abgeschlossen ist.', 'This instance is being repaired right now. Wait until that is done.'))
  }

  // Mirrors `restoreBackupUnlocked`'s guard against content work, so a backup
  // does not zip a mods folder mid write. Exempt for `pre-update`: that
  // backup is started by `updateAllOnce` itself, from inside the very content
  // lock it is asking about, before a single mod has been touched, so it must
  // not trip over its own lock.
  if (reason !== 'pre-update' && isContentBusy(instanceId)) {
    throw new Error(tr('An den Mods dieser Instanz wird gerade gearbeitet. Warte, bis das abgeschlossen ist.', 'The mods of this instance are being worked on right now. Wait until that is done.'))
  }

  // Deliberately no `isRunning`/`isStarting` check here: unlike a restore, a
  // backup only reads the game folder, and blocking it while Minecraft runs
  // has never been required.

  // Checked before the task exists. Thrown inside it, an instance only ever
  // played on servers put a red "Sicherung fehlgeschlagen" into the task list
  // after every session, for an empty saves folder.
  const gameDirBefore = paths.gameDir(instanceId)
  // An automatic backup is there for the worlds. With the settings riding
  // along there is always something to pack, and a player only on servers
  // got a settings-only backup after every session, pushing the last one
  // with a world out of the kept ones.
  if (reason === 'automatic' && includes.includes('saves') && !holdsAnyFile(join(gameDirBefore, 'saves'))) {
    throw new NothingToBackUpError(tr('Es gibt keine Welt zu sichern.', 'There is no world to back up.'))
  }
  if (!pathsFor(includes, topLevelNames(gameDirBefore)).some((name) => holdsAnyFile(join(gameDirBefore, name)))) {
    throw new NothingToBackUpError(tr('Es gibt nichts zu sichern, die gewählten Ordner sind leer.', 'There is nothing to back up, the chosen folders are empty.'))
  }

  return withTask(
    tr(`Sicherung von ${instance.name}`, `Backup of ${instance.name}`),
    tr('Dateien werden gepackt…', 'Packing files…'),
    instanceId,
    async (task) => {
      const dir = paths.instanceBackups(instanceId)
      mkdirSync(dir, { recursive: true })

      // Date and time kept apart. Folding ':' and '.' into '-' made the
      // date's own separators indistinguishable from them, and the display
      // name further down turned every '-' back into ':' — printing
      // "2026:08:23" as the date.
      const now = new Date()
      const stamp = `${now.toISOString().slice(0, 10)}_${now
        .toISOString()
        .slice(11, 19)
        .replace(/:/g, '-')}`
      // The stamp only resolves to seconds, so two backups in the same second
      // would share a file name and the older index entry would point at the
      // newer archive.
      const fileName = `backup-${stamp}-${randomUUID().slice(0, 6)}.zip`
      const target = join(dir, fileName)

      const gameDir = paths.gameDir(instanceId)
      const present = topLevelNames(gameDir)
      const presentPaths = (keys: readonly string[]): string[] =>
        pathsFor(keys, present).filter((name) => existsSync(join(gameDir, name)))
      const existing = includes.filter((key) => presentPaths([key]).length > 0)

      if (existing.length === 0) {
        throw new NothingToBackUpError(tr('Es gibt nichts zu sichern, die gewählten Ordner sind leer.', 'There is nothing to back up, the chosen folders are empty.'))
      }

      const skipped: string[] = []
      const skippedLinks: string[] = []
      try {
        const packed = await zipFolder(
          gameDir,
          target,
          {
            include: presentPaths(existing),
            onSkip: (file) => skipped.push(file),
            onSkipLink: (file) => skippedLinks.push(file),
            // Without this, "Abbrechen" never reached the zip itself: the task
            // was marked cancelled, but `zipFolder` never looked, and the
            // backup ran to completion regardless.
            signal: task.signal
          },
          (done, total) => {
            task.update(tr(`${done} / ${total} Dateien`, `${done} / ${total} files`), total > 0 ? done / total : null)
          }
        )

        // A backup that is quietly missing files is worse than no backup, because
        // the user only finds out when they try to restore it. Minecraft holding
        // its world files open is the usual cause.
        if (skipped.length > 0) {
          const running = isRunning(instanceId)
          throw new Error(
            tr(
              `${skipped.length} ${skipped.length === 1 ? 'Datei konnte' : 'Dateien konnten'} nicht gelesen werden (z. B. ${skipped[0]}), die Sicherung wäre unvollständig.` +
                (running ? ' Beende Minecraft und versuche es erneut.' : ''),
              `${skipped.length} ${skipped.length === 1 ? 'file' : 'files'} could not be read (e.g. ${skipped[0]}), the backup would be incomplete.` +
                (running ? ' Close Minecraft and try again.' : '')
            )
          )
        }

        // Folders that exist but hold no file made an empty archive, reported
        // as a success and refused as empty on restore. As an automatic
        // backup it also pushed an older one with real worlds out.
        if (packed === 0) {
          throw new NothingToBackUpError(tr('Es gibt nichts zu sichern, die gewählten Ordner sind leer.', 'There is nothing to back up, the chosen folders are empty.'))
        }
      } catch (err) {
        // Never leave a half-written archive behind; it would look like a
        // usable backup in the folder.
        try {
          rmSync(target, { force: true })
        } catch {
          // best effort
        }
        throw err
      }

      // Inside a try of its own: a locked backups.json made `readIndex` throw
      // here, after the archive was already in place, and the finished zip
      // stayed in the folder recorded nowhere and never cleaned up.
      const { entry, entries } = ((): { entry: BackupEntry; entries: BackupEntry[] } => {
        try {
          const entry: BackupEntry = {
            id: randomUUID(),
            instanceId,
            instanceName: instance.name,
            // The user's own clock: the file name's stamp above is UTC, and
            // printed here it was one or two hours off in Germany and named
            // the day before for a backup made just after midnight.
            name: options.name?.trim() || tr(`Sicherung vom ${localStamp(now)}`, `Backup from ${localStamp(now)}`),
            fileName,
            createdAt: Date.now(),
            size: statSync(target).size,
            reason,
            includes: existing,
            game: { mcVersion: instance.mcVersion, loader: instance.loader, loaderVersion: instance.loaderVersion }
          }
          return { entry, entries: [entry, ...readIndex(instanceId, true)] }
        } catch (err) {
          try {
            rmSync(target, { force: true })
          } catch {
            // best effort
          }
          throw err
        }
      })()
      try {
        writeIndex(instanceId, entries)
      } catch {
        // A lock held for a moment by a scanner or an indexer is common
        // enough to deserve one retry before giving up on the zip entirely.
        await new Promise((r) => setTimeout(r, 300))
        try {
          writeIndex(instanceId, entries)
        } catch (retryErr) {
          logger.error(`Sicherungsliste von ${instanceId} konnte nicht geschrieben werden:`, retryErr)
          // The zip exists but is not recorded anywhere, so it would be
          // invisible and unreachable through the UI forever. Removed rather
          // than left behind as an orphaned file nobody can get to.
          try {
            rmSync(target, { force: true })
          } catch {
            // best effort
          }
          throw new Error(
            tr(
              `Die Sicherung konnte nicht eingetragen werden und wurde deshalb verworfen. (${userFacingReason(retryErr)})`,
              `The backup could not be recorded and was therefore discarded. (${userFacingReason(retryErr)})`
            )
          )
        }
      }

      // A link was never something a restore could recreate anyway, so it is
      // only worth telling the user about, not failing a backup that is
      // otherwise complete over.
      if (skippedLinks.length > 0) {
        const one = skippedLinks.length === 1
        notify(
          'warning',
          tr(`${instance.name}: Verknüpfungen nicht gesichert`, `${instance.name}: links not backed up`),
          tr(
            `${skippedLinks.length} ${one ? 'Verknüpfung wurde' : 'Verknüpfungen wurden'} übersprungen und ${one ? 'ist' : 'sind'} nicht in der Sicherung enthalten (z. B. ${skippedLinks[0]}).`,
            `${skippedLinks.length} ${one ? 'link was' : 'links were'} skipped and ${one ? 'is' : 'are'} not in the backup (e.g. ${skippedLinks[0]}).`
          )
        )
      }

      // Tidying up old backups is housekeeping, and the new backup is already
      // written and indexed by now. Letting an EBUSY on some unrelated old
      // archive — one an antivirus or an Explorer preview still holds open —
      // escape from here reported the whole operation as failed, so the user
      // would retry and pile up a redundant copy.
      try {
        pruneAutomatic(instanceId)
      } catch (err) {
        logger.warn(`Alte Sicherungen von ${instance.name} nicht aufgeraeumt:`, err)
      }
      logger.info(`Sicherung ${fileName} für ${instance.name} erstellt`)

      return entry
    }
  )
}

/**
 * Backups that must survive a prune because a restore is currently reading one.
 *
 * `restoreBackup` takes a safety copy of the present state first, and every
 * `createBackup` prunes the oldest automatic entries afterwards. Restoring the
 * *oldest* automatic backup therefore used to delete that very archive moments
 * before it was unpacked — deterministically, as soon as the keep limit was
 * reached, destroying the restore point the user had just picked.
 */
const inUse = new Set<string>()

/** Keeps only the newest N automatic backups, and never `spare`. */
function pruneAutomatic(instanceId: string, spare?: string): void {
  const keep = getSettings().automaticBackupKeep
  // The finite check is not decoration. Every comparison against a non-numeric
  // value is false, so `keep <= 0` waved it through and `slice(keep)` behaved
  // like `slice(0)`: the excess list became every automatic backup there was,
  // and one prune wiped all of them. The settings loader guards this too, this
  // is the second lock on a door that leads to unrecoverable data.
  if (!Number.isFinite(keep) || keep <= 0) return

  const entries = readIndex(instanceId)
  // Backups taken before mod updates are just as automatic from the user's
  // side, and were never cleaned up at all, piling up with every update run.
  // Each kind keeps its own count, though: sharing one let the backups taken
  // after every play session push out the one meant for undoing a bad mod
  // update within a handful of sessions.
  const newestFirst = (reason: BackupEntry['reason']): BackupEntry[] =>
    entries.filter((e) => e.reason === reason).sort((a, b) => b.createdAt - a.createdAt)
  const excess = [
    ...newestFirst('automatic').slice(keep),
    ...newestFirst('pre-update').slice(keep),
    // Taken before a repair or a restore. These were never cleaned up and
    // piled up for good; the most recent few are all an undo ever needs.
    ...newestFirst('pre-repair').slice(SAFETY_COPIES_KEPT),
    ...newestFirst('pre-restore').slice(SAFETY_COPIES_KEPT),
    // Downloads from the cloud were never cleaned up either, each one a full
    // copy of up to several gigabytes.
    ...newestFirst('cloud').slice(CLOUD_COPIES_KEPT)
  ].filter((e) => !inUse.has(e.id) && e.id !== spare)

  if (excess.length === 0) return

  // One at a time, and the list only loses what is really gone. A delete
  // that threw (a scanner or Explorer holding the file) stopped the loop
  // before the list was written: the backups deleted until then stayed in
  // it, and restoring one said the file was missing.
  const removed = new Set<string>()
  for (const entry of excess) {
    try {
      rmSync(backupPath(instanceId, entry.fileName), { force: true })
      removed.add(entry.id)
    } catch (err) {
      logger.warn(`Alte Sicherung ${entry.fileName} nicht gelöscht, nächstes Mal wieder:`, err)
    }
  }
  if (removed.size === 0) return
  writeIndex(
    instanceId,
    entries.filter((e) => !removed.has(e.id))
  )
}

/**
 * Applies a newly lowered `automaticBackupKeep` immediately.
 *
 * `pruneAutomatic` above only ever runs right after a fresh backup is
 * written, so lowering the setting left every instance's existing overflow
 * sitting on disk until its next backup happened to occur, defeating the
 * point of lowering it at all. Walks every folder under the backups root the
 * same way `listBackups()`'s all-instances view does, since a folder orphaned
 * by a deleted instance (see `assertBackupIdSafe`) still holds real files.
 */
export function pruneAllAutomaticBackups(): void {
  const root = paths.backups()
  if (!existsSync(root)) return

  for (const id of readdirSync(root)) {
    try {
      if (!statSync(join(root, id)).isDirectory()) continue
    } catch {
      continue
    }
    // A create, restore or delete already running for this id touches the
    // same backups.json and the same files; pruning underneath it would race
    // it instead of helping, so it is left for that operation's own prune.
    if (instanceLocks.has(id)) continue
    try {
      pruneAutomatic(id)
    } catch (err) {
      logger.warn(`Automatische Sicherungen von ${id} nicht aufgeräumt:`, err)
    }
  }
}

/**
 * What a restore has done so far, written before it touches a single folder.
 *
 * `moved` is only the folders that actually existed and were parked aside;
 * `newKeys` are folders the archive is about to create that the instance did
 * not have before. Both are exactly what `recoverInterruptedRestores` needs
 * to undo the parking and remove what the interrupted extraction created,
 * without having to guess from whatever state the folders happen to be in.
 */
interface RestoreJournal {
  moved: { key: string; from: string; to: string }[]
  newKeys: string[]
}

function journalFile(stagingDir: string): string {
  return join(stagingDir, 'journal.json')
}

/**
 * Written into the staging folder once a restore has fully succeeded. With
 * it there, the parked folders are only the old state to throw away, never
 * something to put back, whatever else is still lying in the folder.
 */
const FINISHED_MARK = 'finished'

/**
 * Deletes a finished restore's staging folder, the mark last: a file a
 * scanner holds can stop this halfway, and whatever is left must still say
 * that the restore was finished.
 */
function removeFinishedStaging(staging: string): void {
  const retry = { recursive: true, force: true, maxRetries: 3, retryDelay: 200 } as const
  for (const name of readdirSync(staging)) {
    if (name !== FINISHED_MARK) rmSync(join(staging, name), retry)
  }
  rmSync(staging, retry)
}

/**
 * Sweeps `zipFolder`'s own leftover temp files after a crash mid backup.
 *
 * Only ever removes a file ending in the exact suffix `zipFolder` writes
 * itself (see `ZIP_TEMP_SUFFIX`); nothing else under the backups root is
 * touched here, deliberately, so this can never grow into a general
 * "delete old backups" cleanup, which is not what this is for.
 */
function cleanupTempBackupFiles(): void {
  const root = paths.backups()
  if (!existsSync(root)) return

  let instanceIds: string[]
  try {
    instanceIds = readdirSync(root)
  } catch (err) {
    logger.warn('Sicherungsordner konnte für das Aufräumen von Zwischendateien nicht gelesen werden:', err)
    return
  }

  for (const instanceId of instanceIds) {
    const instanceDir = join(root, instanceId)
    let entries: string[]
    try {
      if (!statSync(instanceDir).isDirectory()) continue
      entries = readdirSync(instanceDir)
    } catch (err) {
      logger.warn(`Sicherungsordner von ${instanceId} nicht lesbar:`, err)
      continue
    }

    for (const name of entries) {
      if (!name.endsWith(ZIP_TEMP_SUFFIX)) continue
      try {
        rmSync(join(instanceDir, name), { force: true })
        logger.info(`Unvollständige Sicherungsdatei ${name} von ${instanceId} entfernt`)
      } catch (err) {
        logger.warn(`Zwischendatei ${name} von ${instanceId} nicht entfernt:`, err)
      }
    }
  }
}

/**
 * Puts back whatever a restore parked aside but never got to finish, because
 * the launcher died between moving the originals out of the way and cleaning
 * up after itself (a crash, a forced update, a power loss). Also sweeps
 * leftover temp files from an interrupted backup write (see
 * `cleanupTempBackupFiles`); bundled into this one function rather than a
 * second startup call, since both are the same kind of "the process died
 * mid write" cleanup over the same backups folder tree.
 *
 * Called once at startup, before instances are loaded or a window exists, so
 * nothing ever reads a game folder while it is still in this half moved
 * state. Every failure is caught per staging folder: one instance's stuck
 * restore must not stop another's from being recovered, and must not take
 * startup down with it.
 */
/** What the last `recoverInterruptedRestores` run could not fix, for the UI to show. */
let lastFailedRecoveries: { instanceId: string; staging: string }[] = []

export function recoverInterruptedRestores(): string[] {
  cleanupTempBackupFiles()
  // Reset for this run; `failedRestoreRecoveries` only ever reports the
  // latest attempt, not every failure since the app started.
  lastFailedRecoveries = []

  const recovered: string[] = []
  const root = paths.backups()
  if (!existsSync(root)) return recovered

  let instanceIds: string[]
  try {
    instanceIds = readdirSync(root)
  } catch (err) {
    logger.warn('Sicherungsordner konnte für die Wiederherstellungsprüfung nicht gelesen werden:', err)
    return recovered
  }

  for (const instanceId of instanceIds) {
    const instanceDir = join(root, instanceId)
    let stagingNames: string[]
    try {
      if (!statSync(instanceDir).isDirectory()) continue
      stagingNames = readdirSync(instanceDir).filter((name) => name.startsWith('restore-'))
    } catch (err) {
      logger.warn(`Sicherungsordner von ${instanceId} nicht lesbar:`, err)
      continue
    }

    for (const name of stagingNames) {
      const staging = join(instanceDir, name)
      try {
        const undone = recoverOneInterruptedRestore(instanceId, staging)
        if (undone && !recovered.includes(instanceId)) recovered.push(instanceId)
      } catch (err) {
        logger.error(`Wiederherstellung nach Absturz für ${instanceId}/${name} fehlgeschlagen:`, err)
        lastFailedRecoveries.push({ instanceId, staging })
      }
    }
  }
  return recovered
}

/**
 * Instances whose interrupted restore is still stuck after the last recovery
 * run, so the parked originals stay untouched but not yet put back.
 *
 * Startup only ever logs `recoverOneInterruptedRestore`'s failures, and a log
 * file is not something a user checks. Without this getter nothing on screen
 * ever said a restore needed a hand, even though the data itself was safe.
 */
export function failedRestoreRecoveries(): { instanceId: string; staging: string }[] {
  return lastFailedRecoveries
}

function recoverOneInterruptedRestore(instanceId: string, staging: string): boolean {
  if (!existsSync(staging) || !statSync(staging).isDirectory()) return false

  // A finished restore whose clean up did not get through. Undoing it here
  // put the old state back without a word after the next start.
  if (existsSync(join(staging, FINISHED_MARK))) {
    try {
      removeFinishedStaging(staging)
      logger.info(`Zwischenordner ${staging} einer abgeschlossenen Wiederherstellung aufgeräumt`)
    } catch (err) {
      logger.warn(`Zwischenordner ${staging} einer abgeschlossenen Wiederherstellung nicht aufgeräumt:`, err)
    }
    return false
  }

  const file = journalFile(staging)
  // No journal means either an older build's leftover or a folder some other
  // process is still writing to; neither is something this function can
  // safely interpret, so it is left alone rather than guessed at.
  if (!existsSync(file)) return false

  const journal = readJson<RestoreJournal | null>(file, null)
  if (!journal || !Array.isArray(journal.moved) || !Array.isArray(journal.newKeys)) {
    logger.warn(`Journal in ${staging} ist beschädigt oder unvollständig, wird übersprungen`)
    return false
  }

  // Paths are rebuilt from the journal's names, never taken from its paths:
  // it is a file on disk, and a damaged or edited one must not be able to
  // point these deletes and renames anywhere else. A name is a single plain
  // file or folder name at the top of the game folder: since settings and
  // "other" a restore parks options.txt or a mod's data folder too, and
  // accepting only the fixed folder keys skipped those, then deleted the
  // staging folder with the parked originals inside.
  const gameDir = paths.gameDir(instanceId)
  let ok = true
  for (const entry of journal.moved) {
    if (typeof entry?.key !== 'string' || !isPlainName(entry.key)) {
      // Not understood, so the staging folder must stay for a person to look at.
      logger.warn(`Unbekannter Eintrag im Journal ${staging}, Zwischenordner bleibt liegen`)
      ok = false
      continue
    }
    const item = { key: entry.key, from: join(gameDir, entry.key), to: join(staging, entry.key) }
    // The parked copy missing means the rename that would have created it
    // never ran, so `from`, whatever is there, is the untouched original.
    if (!existsSync(item.to)) continue

    // Whatever currently sits in `from` is the half extracted result of the
    // crashed restore. It is moved aside rather than deleted outright, so a
    // failure to rename the parked original back cannot lose both copies at
    // once: the aside copy is only deleted once the original is safely back.
    const aside = existsSync(item.from) ? `${item.from}.aborted-${randomUUID().slice(0, 8)}` : null
    try {
      if (aside) renameSync(item.from, aside)
      // The interrupted run may have removed `gameDir` itself.
      mkdirSync(gameDir, { recursive: true })
      renameSync(item.to, item.from)
    } catch (err) {
      ok = false
      // The rename back failed. Put the aside copy back so nothing already on
      // disk before the crash is lost, even though the recovery itself did
      // not succeed this time.
      if (aside && !existsSync(item.from)) {
        try {
          renameSync(aside, item.from)
        } catch (undoErr) {
          logger.error(`Beiseite gelegte Kopie ${aside} konnte nicht zurückbenannt werden:`, undoErr)
        }
      }
      logger.error(
        `${item.key} von ${instanceId} konnte nach einem Absturz nicht zurückgeholt werden, ` +
          `die gesicherte Kopie bleibt in ${staging} liegen:`,
        err
      )
      continue
    }

    // The original is safely back; the aside copy of the crashed extraction's
    // half finished result is no longer needed. Best effort only: a failure
    // here is a harmless leftover folder, not a reason to call this a failure.
    if (aside) {
      try {
        rmSync(aside, { recursive: true, force: true })
      } catch (cleanupErr) {
        logger.warn(`Beiseite gelegte Kopie ${aside} konnte nicht entfernt werden:`, cleanupErr)
      }
    }
  }

  for (const key of journal.newKeys) {
    if (typeof key !== 'string' || !isPlainName(key)) continue
    try {
      rmSync(join(gameDir, key), { recursive: true, force: true })
    } catch (err) {
      // Only a leftover new folder, not lost data, so this alone does not
      // hold back deleting the staging folder below.
      logger.warn(`${key} von ${instanceId} nach Absturz nicht aufgeräumt:`, err)
    }
  }

  // Something above could not be undone: the staging folder, journal
  // included, is the only record of it and stays put for the next startup
  // to try again, instead of being deleted here and losing that record.
  if (!ok) {
    lastFailedRecoveries.push({ instanceId, staging })
    return false
  }

  try {
    rmSync(staging, { recursive: true, force: true })
  } catch (err) {
    logger.warn(`Staging-Ordner ${staging} konnte nicht entfernt werden:`, err)
    lastFailedRecoveries.push({ instanceId, staging })
    return false
  }

  logger.info(`Abgebrochene Wiederherstellung für ${instanceId} nach Absturz rückgängig gemacht`)

  return true
}

export async function restoreBackup(instanceId: string, backupId: string): Promise<void> {
  // The marker is what `launch.ts` and `instances.ts` read. The instance lock
  // below only keeps two backup operations apart; it says nothing to the rest
  // of the app, so pressing Play mid restore started a game against a folder
  // that was being unpacked underneath it.
  return withInstanceLock(instanceId, () =>
    withRestoreLock(instanceId, () => restoreBackupUnlocked(instanceId, backupId))
  )
}

/**
 * Everything that must hold before a restore may touch an instance's folders.
 * Also asked before a cloud backup is downloaded into an instance, so a
 * running game is said before the whole backup comes down rather than after.
 */
export function assertRestorable(instanceId: string): void {
  // Unlike `listBackups`/`deleteBackup`, which only need `instanceId` to stay
  // inside the backups root (see `assertBackupIdSafe`), this one genuinely
  // needs a live instance: it is about to move that instance's own game
  // folder aside and unpack into it. `getInstance` throwing for an id that
  // never belonged to a real instance is exactly the guard wanted here, not
  // merely a stand-in for a path check.
  getInstance(instanceId)

  if (isRunning(instanceId)) {
    throw new Error(tr('Die Instanz läuft gerade. Beende Minecraft, bevor du eine Sicherung einspielst.', 'The instance is running. Close Minecraft before you restore a backup.'))
  }
  // `launchInstance` refuses to start while a restore is in progress
  // (`isRestoring`), but this was never the other half of that: between
  // `markStarting` and the game actually appearing as running, a launch can
  // spend minutes downloading missing files or a whole Java runtime.
  // `isRunning` is false for that entire window, so a restore begun during it
  // moved the worlds aside and unpacked an archive over a folder the launch
  // was about to write into.
  if (isStarting(instanceId)) {
    throw new Error(tr('Die Instanz wird gerade gestartet. Warte, bis das abgeschlossen ist.', 'The instance is starting right now. Wait until that is done.'))
  }

  // A repair rewrites the same subfolders (saves, config, possibly mods) a
  // restore is about to move aside and overwrite. Without this, the two could
  // run at the same time and leave half written files behind depending on
  // timing.
  if (isRepairing(instanceId)) {
    throw new Error(tr('Diese Instanz wird gerade repariert. Warte, bis das abgeschlossen ist.', 'This instance is being repaired right now. Wait until that is done.'))
  }

  // Content work (installing, updating, removing) writes into `mods` while
  // holding `withContentLock`, which a restore can include in `includes`. The
  // repair guard above does not cover this: repairing takes its own marker,
  // but ordinary content operations only take the content lock.
  if (isContentBusy(instanceId)) {
    throw new Error(
      tr('An den Mods dieser Instanz wird gerade gearbeitet. Warte, bis das abgeschlossen ist.', 'The mods of this instance are being worked on right now. Wait until that is done.')
    )
  }
}

async function restoreBackupUnlocked(instanceId: string, backupId: string): Promise<void> {
  assertRestorable(instanceId)

  const entry = readIndex(instanceId).find((e) => e.id === backupId)
  if (!entry) throw new Error(tr('Sicherung nicht gefunden', 'Backup not found'))

  const archive = backupPath(instanceId, entry.fileName)
  if (!existsSync(archive)) throw new Error(tr('Die Sicherungsdatei fehlt auf der Festplatte.', 'The backup file is missing from the disk.'))

  const instance = getInstance(instanceId)
  // `entry.includes` is data written to `backups.json` at an earlier point in
  // time, potentially by an older build or a hand edit, not necessarily
  // already-sanitized input. Filtered the same way `createBackupUnlocked`
  // filters a fresh request, for the same reason: every `join(gameDir, key)`
  // and `join(parked, key)` below trusts `key` completely.
  const sanitized = entry.includes?.length ? sanitizeIncludes(entry.includes) : []
  // Without a usable list, the archive itself says what it holds. Assuming
  // "worlds and settings" moved those aside even when it held neither.
  const includes = sanitized.length > 0 ? sanitized : await foldersInArchive(archive)
  if (includes.length === 0) {
    throw new Error(
      tr(
        'Diese Sicherung enthält keinen Ordner, den der Launcher einspielen kann, etwa saves, config oder mods.',
        'This backup holds no folder the launcher can restore, such as saves, config or mods.'
      )
    )
  }

  // Held for the whole restore, not just the safety-copy step: the archive is
  // not opened until `extractAll` near the end.
  inUse.add(entry.id)
  try {
    await withTask(
      tr('Sicherung wird eingespielt', 'Restoring backup'),
      tr(`${entry.name} wird wiederhergestellt…`, `Restoring ${entry.name}…`),
      instanceId,
      async (task) => {
        // 1. Prove the archive is readable BEFORE touching a single game file.
        // `existsSync` above only says the file is there, not that it is intact.
        task.update(tr('Sicherung wird geprüft…', 'Checking backup…'), null)
        let entryCount = 0
        // The top-level names inside the archive, for `other`: it moves aside
        // whatever is there now and brings back whatever the archive holds.
        const archiveNames = new Set<string>()
        try {
          const listed = await listEntriesStreaming(archive)
          entryCount = listed.length
          for (const item of listed) archiveNames.add(item.name.replace(/\\/g, '/').split('/')[0])
        } catch (err) {
          throw new Error(
            tr(
              `Die Sicherung ist beschädigt und wurde nicht eingespielt. Deine Daten sind unverändert. (${err instanceof Error ? err.message : String(err)})`,
              `The backup is damaged and was not restored. Your data is unchanged. (${err instanceof Error ? err.message : String(err)})`
            )
          )
        }
        if (entryCount === 0) {
          throw new Error(tr('Die Sicherung ist leer und wurde nicht eingespielt. Deine Daten sind unverändert.', 'The backup is empty and was not restored. Your data is unchanged.'))
        }

        // 2. Safety net. A failure here used to be logged and ignored, which is
        // exactly the situation where the restore must NOT continue.
        task.update(tr('Aktueller Stand wird gesichert…', 'Backing up the current state…'), null)
        // Every entry at the top of the game folder this restore replaces.
        const targets = pathsFor(includes, [...topLevelNames(paths.gameDir(instanceId)), ...archiveNames])
        const hasCurrentData = targets.some((name) => existsSync(join(paths.gameDir(instanceId), name)))
        if (hasCurrentData) {
          try {
            // Unlocked on purpose: this restore already holds the instance
            // lock, and the public entry point would wait on itself forever.
            await createBackupUnlocked(instanceId, {
              name: tr('Automatisch vor Wiederherstellung', 'Automatic, before restore'),
              // Its own kind, outside the automatic cleanup: as one of the
              // backups after every play session it was deleted within a few
              // sessions, and the restore could no longer be undone.
              reason: 'pre-restore',
              includes
            })
          } catch (err) {
            // Empty folders hold nothing a restore could overwrite.
            if (err instanceof NothingToBackUpError) {
              logger.info(`Keine Sicherheitskopie vor der Wiederherstellung nötig, ${instanceId} hat nichts zu sichern`)
            } else throw new Error(
              tr(
                `Die Sicherheitskopie des aktuellen Stands ist fehlgeschlagen, deshalb wurde nichts überschrieben. Deine Daten sind unverändert. (${err instanceof Error ? err.message : String(err)})`,
                `Backing up the current state failed, so nothing was overwritten. Your data is unchanged. (${err instanceof Error ? err.message : String(err)})`
              )
            )
          }
        }

        task.update(tr('Dateien werden zurückgespielt…', 'Restoring files…'), null)
        const gameDir = paths.gameDir(instanceId)

        // 3. Move the current folders aside instead of deleting them, so a failed
        // extraction can be rolled back. Deleted files still disappear, because
        // the folders are gone before the archive is unpacked.
        const parked = join(paths.instanceBackups(instanceId), `restore-${randomUUID().slice(0, 8)}`)
        const moved: { key: string; from: string; to: string }[] = []

        // Written before a single folder is touched: if the process dies
        // anywhere below, this is what tells `recoverInterruptedRestores` on
        // the next startup what was about to happen and how to undo it,
        // instead of the parked originals sitting there forever unexplained.
        const plan = targets.map((key) => ({ key, from: join(gameDir, key), to: join(parked, key) }))
        // Decided now, before anything moves: only these may be removed again
        // if the restore fails.
        const newKeys = targets.filter((key) => !existsSync(join(gameDir, key)))
        writeJsonAtomic(journalFile(parked), {
          moved: plan.filter((item) => existsSync(item.from)),
          newKeys
        } satisfies RestoreJournal)

        try {
          for (const { key, from, to } of plan) {
            if (!existsSync(from)) continue
            renameSync(from, to)
            moved.push({ key, from, to })
          }

          await extractAllSlowly(
            archive,
            gameDir,
            (done, total) => {
              task.update(tr(`Wird entpackt… ${done} von ${total}`, `Unpacking… ${done} of ${total}`), total > 0 ? done / total : null)
            },
            // Cancelling now actually stops the unpacking. It used to only set
            // a flag nobody read, so the run carried on over the user's files
            // and finished with "Fertig". A cancel here lands in the catch
            // below, which puts the previous state back.
            () => task.throwIfCancelled(),
            // Only the parked folders may be overwritten. Without this an
            // archive with entries outside `includes` (an older build, a hand
            // edit of the zip) wrote into folders that were never moved aside
            // and never backed up either.
            new Set(targets)
          )
        } catch (err) {
          // Put everything back exactly as it was.
          const stranded: string[] = []
          // Subset of `stranded` where the current (partially extracted)
          // folder could not even be removed, so it is still sitting in
          // `gameDir` on top of the untouched original stuck in `parked`.
          const strandedLeftover: string[] = []
          for (const item of moved) {
            let removedCurrent = false
            try {
              rmSync(item.from, { recursive: true, force: true })
              removedCurrent = true
              renameSync(item.to, item.from)
            } catch (rollbackErr) {
              logger.error(`Rollback von ${item.key} fehlgeschlagen:`, rollbackErr)
              // Noted, not just logged. Whatever could not be renamed back is
              // still sitting in the staging folder, and that folder used to be
              // deleted a few lines below no matter what. A single locked
              // directory was therefore enough to destroy the user's only
              // remaining copy while the message below promised the opposite.
              stranded.push(item.key)
              if (!removedCurrent) strandedLeftover.push(item.key)
            }
          }

          // Folders the backup introduces that the instance did not have are
          // never in `moved`, so a partial extraction would leave them behind
          // while the message below promises the previous state is back.
          //
          // Taken from what existed before the restore began, not from what
          // is missing in `moved`: a rename that failed above (Explorer or a
          // scanner inside the folder) also kept a folder out of `moved`, and
          // this loop then deleted the user's untouched original, along with
          // every folder after it that had not been moved yet.
          const newLeftover: string[] = []
          for (const key of newKeys) {
            try {
              rmSync(join(gameDir, key), { recursive: true, force: true })
            } catch (cleanupErr) {
              logger.error(`Aufräumen von ${key} fehlgeschlagen:`, cleanupErr)
              newLeftover.push(key)
            }
          }

          // Only expendable once every folder is genuinely back. If a rename
          // failed, the staging folder holds the sole surviving copy of that
          // data and deleting it here would be the one truly unrecoverable
          // step in this function.
          if (stranded.length === 0) {
            try {
              rmSync(parked, { recursive: true, force: true })
            } catch {
              // best effort
            }
          }

          const reason = `(${userFacingReason(err)})`

          // Only this case may say the previous state is truly back: every
          // parked folder was renamed back and nothing new was left behind.
          if (stranded.length === 0 && newLeftover.length === 0) {
            // Cancelled by the user, with everything back as it was: that is
            // a cancel, not a failure worth a red message.
            if (err instanceof TaskCancelledError) throw err
            throw new Error(
              tr(
                `Die Wiederherstellung ist fehlgeschlagen, der vorherige Stand wurde zurückgeholt. ${reason}`,
                `The restore failed, the previous state was brought back. ${reason}`
              )
            )
          }

          const details: string[] = []
          if (strandedLeftover.length > 0) {
            details.push(
              tr(
                `${strandedLeftover.join(', ')} konnte(n) nicht zurückgeholt werden; der alte Stand liegt unverändert in ${parked}, im Instanzordner selbst kann aber noch ein unvollständig entpackter Rest der Wiederherstellung liegen`,
                `${strandedLeftover.join(', ')} could not be brought back; the old state is unchanged in ${parked}, but a partly unpacked leftover of the restore may still be in the instance folder itself`
              )
            )
          }
          const strandedMissing = stranded.filter((key) => !strandedLeftover.includes(key))
          if (strandedMissing.length > 0) {
            details.push(
              tr(
                `${strandedMissing.join(', ')} konnte(n) nicht zurückgeholt werden; der alte Stand liegt unverändert in ${parked} und fehlt im Moment im Instanzordner`,
                `${strandedMissing.join(', ')} could not be brought back; the old state is unchanged in ${parked} and is currently missing from the instance folder`
              )
            )
          }
          if (newLeftover.length > 0) {
            details.push(
              tr(
                `${newLeftover.join(', ')} gab es vorher nicht und konnte(n) nicht wieder entfernt werden; dort liegt jetzt möglicherweise ein unvollständig entpackter Rest der Sicherung`,
                `${newLeftover.join(', ')} did not exist before and could not be removed again; a partly unpacked leftover of the backup may now be there`
              )
            )
          }

          throw new Error(
            tr(
              `Die Wiederherstellung ist fehlgeschlagen, und der vorherige Stand wurde NICHT vollständig zurückgeholt. ${details.join('. ')}. Schließe Minecraft und alles, was auf den Instanzordner zugreift, und ordne die genannten Ordner von Hand. ${reason}`,
              `The restore failed, and the previous state was NOT fully brought back. ${details.join('. ')}. Close Minecraft and everything that accesses the instance folder, and sort the named folders by hand. ${reason}`
            )
          )
        }

        // 4. Only now is the old state expendable. Marked finished before
        // anything is deleted: the journal and the folder used to go in one
        // step, and a scanner holding the journal left it behind, so the next
        // start took this finished restore for an interrupted one and undid it.
        let marked = false
        try {
          writeFileSync(join(parked, FINISHED_MARK), '')
          marked = true
        } catch (err) {
          logger.warn(`Zwischenordner ${parked} konnte nicht als abgeschlossen markiert werden:`, err)
        }
        try {
          // Without the mark only the journal's absence tells the next start
          // to keep its hands off, so it goes first.
          if (!marked) rmSync(journalFile(parked), { force: true, maxRetries: 3, retryDelay: 200 })
          removeFinishedStaging(parked)
        } catch (err) {
          // Cleaned up on the next start, never undone.
          logger.warn(`Zwischenordner ${parked} nach der Wiederherstellung nicht aufgeräumt:`, err)
        }
        logger.info(`Sicherung ${entry.fileName} in ${instance.name} eingespielt`)
      }
    )
  } finally {
    inUse.delete(entry.id)
  }
}

/**
 * Removes one backup.
 *
 * Runs under the same per-instance lock as creating and restoring, and
 * respects the same `inUse` marker. Without both it was a second door into
 * exactly the hazard those were built for: deleting an archive while a restore
 * was still reading it, or slipping between another operation's read and write
 * of the index and silently dropping a just-created entry.
 */
export async function deleteBackup(instanceId: string, backupId: string): Promise<void> {
  assertBackupIdSafe(instanceId)
  return withInstanceLock(instanceId, async () => {
    // For writing: a locked index read as empty, the backup was "not found",
    // and the button said it was deleted while the file stayed.
    const entries = readIndex(instanceId, true)
    const entry = entries.find((e) => e.id === backupId)
    if (!entry) return

    if (inUse.has(entry.id)) {
      throw new Error(tr('Diese Sicherung wird gerade eingespielt und kann nicht gelöscht werden.', 'This backup is being restored right now and cannot be deleted.'))
    }

    rmSync(backupPath(instanceId, entry.fileName), { force: true })
    writeIndex(
      instanceId,
      entries.filter((e) => e.id !== backupId)
    )
    logger.info(`Sicherung ${entry.fileName} gelöscht`)
  })
}

/**
 * Folder holding one instance's backups, for the "open folder" button.
 *
 * `paths.instanceBackups` is a plain `join`, with no check that `instanceId`
 * names a real instance. `getInstance` throws on an unknown id, which is
 * enough here: a real instance id comes out of `slugify()` in instances.ts and
 * can never contain a slash or a dot, so nothing crafted to escape the backups
 * folder ever matches a cached instance. Without this, an id with ".."
 * segments could resolve to a different launcher-owned folder entirely, and
 * `shell.openPath` behind this same button runs a `.exe` on Windows instead of
 * merely showing it.
 */
export function backupFolder(instanceId: string): string {
  if (tryGetInstance(instanceId)) return paths.instanceBackups(instanceId)
  // The backups of a deleted instance stay listed, and opening their folder
  // failed with "existiert nicht". Allowed for a plain folder name that
  // really is a folder, which keeps the reasoning above intact.
  const dir = paths.instanceBackups(instanceId)
  if (!/^[\p{L}\p{N}_-]+$/u.test(instanceId) || !existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new Error(tr('Diesen Sicherungsordner gibt es nicht.', 'This backup folder does not exist.'))
  }
  return dir
}
