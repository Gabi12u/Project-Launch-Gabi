import { randomUUID } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type {
  AvailableUpdate,
  CompatibilityIssue,
  ContentItem,
  ContentType,
  Instance,
  LoaderVersion,
  ProjectVersion
} from '@shared/types'
import {
  assertWorldExists,
  contentDir,
  contentFileName,
  contentPath,
  placeDatapackInWorld,
  worldExists,
  removeDatapackFromWorld
} from '../paths'
import { getSettings } from '../store'
import { log } from '../logger'
import { renamePackSelection } from './packSelection'
import { notify } from '../events'
import { Task, withTask } from '../tasks'
import { downloadFile, HttpError, NetworkError, sha1File } from './net'
import {
  addContent,
  getInstance,
  persist,
  removeContentRecord,
  setLoaderVersion,
  syncContentWithDisk,
  toggleContent
} from './instances'
import { bestVersionFor, curseforge, getVersion, getVersions, modrinth } from '../providers'
import { listLoaderVersions } from '../loaders'
import { compareMaven, compareVersions, modVersionOf } from './crashHelp'
import { createBackup, NothingToBackUpError } from './backups'
import { assertNotCopying, withContentLock, withItemLock } from './contentLock'
import { dependencyForOtherLoader, flattenName } from './compat'
import { readJarMetadata } from './modMetadata'
import { checksLoader, downloadChecked } from './loaderRequirement'
import { isSafeAutoFix } from '@shared/fixes'
import { locale, tr } from '@shared/i18n'

const logger = log('content')

/**
 * True when both paths address the same file on this platform.
 *
 * Windows and macOS fold case in the filesystem, so `Mod.jar` and `mod.jar`
 * are one and the same file there. A plain string comparison called them
 * different, and the replace step below then deleted the file it had just
 * written.
 */
function samePath(a: string, b: string): boolean {
  const left = resolve(a)
  const right = resolve(b)
  return process.platform === 'linux' ? left === right : left.toLowerCase() === right.toLowerCase()
}

/**
 * Installs already running for a project, keyed per instance.
 *
 * Two mods that share a dependency, installed in quick succession, both looked
 * it up, both saw it missing and both installed it. Each pass minted its own
 * record id, and the later `addContent` dropped the earlier one — leaving the
 * first caller holding an id that no longer exists, so toggling or removing
 * that entry failed afterwards. Sharing the in-flight promise makes the second
 * caller wait for the first instead.
 */
const inFlight = new Map<string, { versionKey: string; promise: Promise<ContentItem[]> }>()

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function typeFromProjectType(type: ContentType | 'modpack'): ContentType {
  return type === 'modpack' ? 'mod' : type
}

function targetDir(instanceId: string, type: ContentType): string {
  const dir = contentDir(instanceId, type)
  mkdirSync(dir, { recursive: true })
  return dir
}


function toContentItem(
  version: ProjectVersion,
  type: ContentType,
  meta: { name: string; author?: string; iconUrl?: string; summary?: string; pageUrl?: string },
  fileName: string,
  enabled: boolean
): ContentItem {
  return {
    id: randomUUID(),
    type,
    provider: version.provider,
    fileName,
    name: meta.name,
    version: version.versionNumber,
    versionId: version.versionId,
    projectId: version.projectId,
    author: meta.author,
    summary: meta.summary,
    iconUrl: meta.iconUrl,
    pageUrl: meta.pageUrl,
    sha1: version.sha1,
    size: version.size,
    enabled,
    gameVersions: version.gameVersions,
    loaders: version.loaders,
    dependencies: version.dependencies,
    installedAt: Date.now(),
    releasedAt: version.releasedAt,
    update: null
  }
}

/* ------------------------------------------------------------------ *
 * Installing
 * ------------------------------------------------------------------ */

export interface InstallContentOptions {
  instanceId: string
  provider: 'modrinth' | 'curseforge'
  projectId: string
  /** Install a specific version instead of the best match. */
  versionId?: string
  type?: ContentType
  /** Internal: prevents infinite recursion through dependency chains. */
  visited?: Set<string>
  task?: Task
  /** Skip dependency installation (used when the user picked "nur diese Datei"). */
  skipDependencies?: boolean
  /** Worlds (folder names under saves/) a datapack should be copied into. Ignored for every other content type. */
  worlds?: string[]
  /** Internal: installed as another project's required dependency. */
  asDependency?: boolean
  /**
   * Hold `versionId` (`keepVersion`) when a newer fitting version exists. Set
   * for a version the user picked by hand, and for one the crash help put in
   * place because another mod needs exactly that one.
   */
  holdIfOlder?: boolean
}

/**
 * Installs a project into an instance, pulling in required dependencies.
 * Returns every item that ended up being installed.
 */
export async function installContent(options: InstallContentOptions): Promise<ContentItem[]> {
  const { instanceId, provider, projectId } = options
  const visited = options.visited ?? new Set<string>()
  const key = `${provider}:${projectId}`

  if (visited.has(key)) return []
  visited.add(key)

  // Shared across concurrent callers. `visited` only guards recursion within
  // one call, so two separate installs that need the same dependency both got
  // this far and both installed it, and the second record replaced the first.
  //
  // One install per project and instance at a time. A caller asking for the
  // same version joins the running one; a caller asking for a different
  // version waits for it and then installs its own, instead of running side
  // by side and leaving two records for one project.
  const versionKey = options.versionId ?? 'latest'
  const lockKey = `${instanceId}|${key}`
  const running = inFlight.get(lockKey)
  if (running && running.versionKey === versionKey) return running.promise

  const previous = running ? running.promise.catch(() => undefined) : Promise.resolve()
  const promise = previous
    .then(() => withContentLock(instanceId, () => installContentOnce(options, visited)))
    .finally(() => {
      if (inFlight.get(lockKey)?.promise === promise) inFlight.delete(lockKey)
    })
  inFlight.set(lockKey, { versionKey, promise })
  return promise
}

async function installContentOnce(
  options: InstallContentOptions,
  visited: Set<string>
): Promise<ContentItem[]> {
  const { instanceId, provider, projectId } = options
  assertNotCopying(instanceId)

  const instance = getInstance(instanceId)
  const installed: ContentItem[] = []

  const project =
    provider === 'modrinth' ? await modrinth.getProject(projectId) : await curseforge.getProject(projectId)

  const type = options.type ?? typeFromProjectType(project.type)

  // A dependency id only means something within its own provider, so the
  // same library installed from the other platform (Fabric API from Modrinth,
  // required by a CurseForge mod) was not recognised and a second copy was
  // installed, which the loader then refuses to start with. Compared by name
  // across providers, the way compat.ts already does for its warning.
  if (options.asDependency) {
    const wantedName = flattenName(project.name)
    // Or by the id a hand-dropped jar declares, which usually is the
    // project's slug: "fabric-api" for Fabric API.
    const wantedSlug = flattenName(project.slug ?? '')
    const twin = instance.content.find(
      (c) =>
        c.type === type &&
        c.provider !== provider &&
        ((wantedName !== '' && flattenName(c.name) === wantedName) ||
          (wantedSlug !== '' && (c.modIds ?? []).some((modId) => flattenName(modId) === wantedSlug)))
    )
    if (twin) {
      logger.info(`Abhängigkeit ${project.name} ist schon von ${twin.provider} installiert, übersprungen`)
      return []
    }
    // Or a mod standing in for it under another name: Quilted Fabric API
    // declares itself as "fabric-api", and a second copy of Fabric API was
    // installed next to it.
    // A mod installed a moment ago is only read by the next folder scan, so
    // its jar is asked directly then.
    let standIn: ContentItem | undefined
    for (const c of wantedSlug !== '' && type === 'mod' ? instance.content : []) {
      if (c.type !== 'mod' || !c.enabled) continue
      const provided = c.provides ?? (await readJarMetadata(join(contentDir(instanceId, 'mod'), c.fileName)))?.provides ?? []
      if (provided.some((other) => flattenName(other) === wantedSlug)) {
        standIn = c
        break
      }
    }
    if (standIn) {
      logger.info(`Abhängigkeit ${project.name} wird schon von ${standIn.name} bereitgestellt, übersprungen`)
      return []
    }
  }

  // Datapacks: validated up front, before any network request, so a bad world
  // name fails fast instead of after a download that then has nowhere to go.
  // Every other content type ignores `options.worlds` outright.
  let worlds = type === 'datapack' ? Array.from(new Set(options.worlds ?? [])) : undefined
  if (worlds) {
    for (const world of worlds) assertWorldExists(instanceId, world)
  }

  // Pick the version -------------------------------------------------
  let version: ProjectVersion | null = null
  if (options.versionId) {
    version = await getVersion(provider, projectId, options.versionId)
  } else {
    version = await bestVersionFor(provider, projectId, instance.mcVersion, instance.loader, type)
  }

  if (!version) {
    throw new Error(
      tr(
        `Für ${project.name} gibt es keine Version für Minecraft ${instance.mcVersion} (${instance.loader}).`,
        `There is no version of ${project.name} for Minecraft ${instance.mcVersion} (${instance.loader}).`
      )
    )
  }

  // Download ---------------------------------------------------------
  const dir = targetDir(instanceId, type)
  options.task?.update(tr(`${project.name} wird geladen…`, `Downloading ${project.name}…`), null)

  // A Fabric mod goes through the cache first and is checked against the
  // instance's Fabric Loader before it reaches the mods folder. Without a
  // chosen version, an older one that fits stands in for the newest.
  let checked: PreparedUpdate | null = null
  try {
    if (checksLoader(instance, type)) {
      const chosen = version
      checked = await downloadFittingLoader(
        instance,
        project.name,
        chosen,
        options.versionId
          ? null
          : async () => (await getVersions(provider, projectId, instance.mcVersion, instance.loader)).filter((v) => v.versionId !== chosen.versionId),
        options.task?.signal
      )
      version = checked.version
    }
  } catch (err) {
    if (provider === 'curseforge' && err instanceof HttpError && (err.status === 403 || err.status === 404)) {
      throw new Error(
        tr(
          `${project.name} lässt sich nicht direkt herunterladen, der Autor erlaubt das nur über die CurseForge-Seite.`,
          `${project.name} cannot be downloaded directly, the author only allows that through the CurseForge page.`
        ),
        { cause: err }
      )
    }
    throw err
  }
  const destination = contentPath(dir, version.fileName)

  try {
    if (checked) moveInto(checked.file, destination)
    else {
      // With the task's signal: "Abbrechen" used to wait for the file to finish.
      await downloadFile(
        {
          url: version.downloadUrl,
          path: destination,
          sha1: version.sha1,
          size: version.size
        },
        undefined,
        3,
        options.task?.signal
      )
    }
  } catch (err) {
    if (checked) rmSync(checked.file, { force: true })
    // CurseForge answers with a fallback CDN link when an author disabled
    // third-party distribution (see `curseforge.ts`'s `fallbackDownloadUrl`),
    // and that link reliably 403s. The raw "HTTP 403 ..." otherwise reached
    // the user with nothing pointing at why.
    if (provider === 'curseforge' && err instanceof HttpError && (err.status === 403 || err.status === 404)) {
      throw new Error(
        tr(
          `${project.name} lässt sich nicht direkt herunterladen, der Autor erlaubt das nur über die CurseForge-Seite.`,
          `${project.name} cannot be downloaded directly, the author only allows that through the CurseForge page.`
        ),
        { cause: err }
      )
    }
    throw err
  }

  // Replace an older file of the same project ------------------------
  //
  // Matched on the project first, and on the file name as a fallback. The
  // project match alone missed anything imported by hand: a jar dropped into
  // the folder is registered as local content with no project id at all, so
  // installing the tracked version of that same mod later found nothing to
  // replace and left both side by side. Comparing the bare file name catches
  // that case, since a hand-imported jar and the release it came from
  // normally carry the same name.
  const bare = (name: string): string =>
    (name.endsWith('.disabled') ? name.slice(0, -'.disabled'.length) : name).toLowerCase()
  const wanted = bare(version.fileName)

  // Scoped to the same content type throughout: resource packs, shader
  // packs, datapacks and mods live in separate folders but were compared
  // here on bare file name alone. A shader pack and a datapack that happen
  // to share a generic name like "pack.zip" matched each other, and
  // installing one deleted the file and record of the completely unrelated
  // other.
  // Matched on projectId + provider alone, without regard to file name, so a
  // release whose file happens to be named the same as the one it replaces
  // (or a straight re-download of the same version) still counts as "the
  // same project's old entry" and its world assignments carry over. The
  // `samePath` check below is what actually protects the freshly written
  // file from deletion in that case.
  const previous = getInstance(instanceId).content.find(
    (c) =>
      c.type === type &&
      ((c.projectId === projectId && c.provider === provider) ||
        (!c.projectId && bare(c.fileName) === wanted))
  )

  // A reinstall of a project that is already present (e.g. through "Version
  // wählen") keeps its enabled state; a fresh install with nothing to replace
  // is enabled by default. Without this, the new record was always marked
  // enabled, which silently turned a disabled mod back on the moment its file
  // was replaced.
  const enabled = previous ? previous.enabled : true

  // The file downloaded above always lands under its bare name (`destination`
  // above). If the project stays disabled, it is renamed onto the
  // ".disabled" name here, before anything else reads or writes it, so the
  // item's recorded fileName and the file actually on disk can never
  // disagree. Mirrors what `applyUpdateOnce` does for the same reason.
  const finalFileName = enabled ? contentFileName(version.fileName) : `${contentFileName(version.fileName)}.disabled`
  const finalDestination = contentPath(dir, finalFileName)
  if (!samePath(destination, finalDestination)) {
    renameSync(destination, finalDestination)
  }

  if (previous) {
    const previousId = previous.id
    // Under the same per-item lock remove, toggle and update take. The retry
    // below waits, and a remove or toggle of the old entry finishing in that
    // gap was undone or left an untracked file behind.
    await withItemLock(previousId, async () => {
      // Read again under the lock: removed meanwhile means nothing to replace,
      // toggled meanwhile means its file now has the other name.
      const previous = getInstance(instanceId).content.find((c) => c.id === previousId)
      if (!previous) return
      const oldPath = contentPath(contentDir(instanceId, previous.type), previous.fileName)
      // Only when it is genuinely another file. A release that changed nothing
      // but the capitalisation of its file name would otherwise have this
      // delete the download that just completed.
      if (!samePath(oldPath, finalDestination)) {
        // Retried once before giving up, same reasoning as `removeContentOnce`:
        // a scanner or indexer briefly holding the old file open. Unlike that
        // path, giving up here must not go on to record the new file anyway.
        // That would leave the fresh download on disk untracked while the old
        // record stayed put. The freshly downloaded file is removed instead, so
        // the only lasting change from a failed replace is "try again".
        try {
          rmSync(oldPath, { force: true })
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 200))
          try {
            rmSync(oldPath, { force: true })
          } catch (err) {
            rmSync(finalDestination, { force: true })
            throw new Error(
              tr(
                `${previous.name} konnte nicht ersetzt werden, die alte Datei wird noch von einem anderen Programm verwendet. Versuche es erneut.`,
                `${previous.name} could not be replaced, the old file is still in use by another program. Try again.`
              ),
              { cause: err }
            )
          }
        }
      }
      // A datapack swapped for another version through "Version wählen" keeps
      // its worlds; the old file's world copies go, the new one takes their
      // place. Only while the previous entry was enabled: a disabled datapack
      // has no world copies to remove in the first place, matching
      // `applyUpdateOnce`.
      // Resource packs and shaders are selected in the game by file name. The
      // update path already carries the choice over; swapping the version
      // here left the old name selected, and the pack was off next start.
      if (previous.enabled && (previous.type === 'resourcepack' || previous.type === 'shaderpack')) {
        renamePackSelection(instanceId, previous.type, previous.fileName, finalFileName)
      }
      if (previous.type === 'datapack' && previous.worlds && previous.worlds.length > 0) {
        if (previous.enabled) {
          const oldName = previous.fileName.endsWith('.disabled')
            ? previous.fileName.slice(0, -'.disabled'.length)
            : previous.fileName
          for (const world of previous.worlds) removeDatapackFromWorld(instanceId, world, oldName)
        }
        // Only when the caller named no worlds at all; an explicit empty choice
        // in the picker means "in no world" and is kept.
        if (options.worlds === undefined) worlds = previous.worlds
      }
      removeContentRecord(instanceId, previous.id)
    })
  }

  const item = toContentItem(
    version,
    type,
    {
      name: project.name,
      author: project.author,
      iconUrl: project.iconUrl,
      summary: project.summary,
      pageUrl: project.pageUrl
    },
    finalFileName,
    enabled
  )
  // An older version picked on purpose. Left unheld, the launch prompt offered
  // the newer one again on every start, and "Jetzt aktualisieren" undid the
  // pick. Decided with the update check's own lookup, so held means exactly
  // "the check would have flagged this".
  if (options.holdIfOlder && options.versionId) {
    try {
      const newest = await bestVersionFor(provider, projectId, instance.mcVersion, instance.loader, type)
      if (newest && isNewer(newest, item)) item.keepVersion = true
    } catch (err) {
      // The download just worked, so this is rare. Held anyway: the user
      // asked for this version, and a hold is easy to lift again.
      logger.warn(`Neueste Version von ${project.name} nicht geprüft, Version bleibt festgehalten:`, err)
      item.keepVersion = true
    }
  }
  // World copies happen only while the item is enabled, the same rule
  // `applyUpdateOnce` and `toggleContent` apply: a disabled datapack has no
  // copies at all and only gets them once switched back on. The intended
  // assignment is still recorded either way.
  // Worlds carried over from a previous version may have been deleted since.
  if (worlds) worlds = worlds.filter((world) => worldExists(instanceId, world))
  if (worlds && worlds.length > 0) {
    if (enabled) {
      item.worlds = placeIntoWorlds(instanceId, worlds, finalDestination, item.fileName, project.name)
    } else {
      item.worlds = worlds
    }
  } else if (worlds) {
    item.worlds = worlds
  }

  addContent(instanceId, item)
  installed.push(item)
  logger.info(`${project.name} ${version.versionNumber} in ${instanceId} installiert`)

  // Dependencies -----------------------------------------------------
  if (!options.skipDependencies && getSettings().autoInstallDependencies) {
    const required = version.dependencies.filter((d) => d.type === 'required')

    for (const dependency of required) {
      // A required dependency the provider could no longer resolve, for
      // example a withdrawn version: nothing to install, but worth saying.
      if (!dependency.projectId) {
        notify(
          'warning',
          tr(`${project.name}: Abhängigkeit fehlt`, `${project.name}: dependency missing`),
          tr(
            'Eine benötigte Erweiterung ist beim Anbieter nicht mehr erhältlich. Ohne sie startet das Spiel unter Umständen nicht.',
            'A required dependency is no longer available from the provider. The game may not start without it.'
          )
        )
        continue
      }

      // Scoped to this same provider, matching compat.ts's own dependency
      // check: a dependency's project id only means anything within the
      // provider it came from, and CurseForge's plain numeric ids can in
      // principle collide with a Modrinth id that has nothing to do with it.
      // Without the scope, such a coincidence would read as "already
      // installed" and silently skip a genuinely missing requirement.
      const already = getInstance(instanceId).content.find(
        (c) => c.projectId === dependency.projectId && c.provider === provider
      )
      if (already) {
        if (!already.enabled) await enableDependency(instanceId, already, project.name)
        continue
      }
      // Modrinth names the dependencies of every loader build together, so a
      // Fabric mod can list one that exists only for Forge. It could never be
      // installed here, and the game does not need it.
      if (await dependencyForOtherLoader(provider, dependency.projectId, getInstance(instanceId))) {
        logger.info(`Abhängigkeit ${dependency.projectId} von ${project.name} gibt es nur für andere Mod-Loader, übersprungen`)
        continue
      }

      try {
        options.task?.update(tr('Abhängigkeit wird installiert…', 'Installing dependency…'), null)
        const sub = await installContent({
          instanceId,
          provider,
          projectId: dependency.projectId,
          versionId: dependency.versionId,
          // The dependency's own type decides its folder: a resource pack or
          // shader needing a mod used to install that mod as a pack, where it
          // did nothing. Only a datapack's own required datapacks stay
          // datapacks (they are looked up the same way) and go into the same worlds.
          type: type === 'datapack' ? 'datapack' : undefined,
          worlds: type === 'datapack' ? item.worlds : undefined,
          visited,
          task: options.task,
          asDependency: true
        })
        installed.push(...sub)
      } catch (err) {
        // Surfaced, not just logged. This dependency is declared as required,
        // so hiding the failure behind a success message leaves the user with
        // a mod that cannot start and no hint why.
        logger.warn(`Abhängigkeit ${dependency.projectId} konnte nicht installiert werden:`, err)
        notify(
          'warning',
          tr(`${project.name}: Abhängigkeit fehlt`, `${project.name}: dependency missing`),
          tr(
            'Eine benötigte Erweiterung konnte nicht geladen werden. Ohne sie startet das Spiel unter Umständen nicht.',
            'A required dependency could not be downloaded. The game may not start without it.'
          )
        )
      }
    }
  }

  return installed
}

/* ------------------------------------------------------------------ *
 * Removing
 * ------------------------------------------------------------------ */

/**
 * Every other write in this file holds `withContentLock` while it touches the
 * content folder, specifically so `syncContentWithDisk` skips its scan rather
 * than reconciling a folder mid-rewrite. This one did not: deleting a mod
 * while a scan was mid-flight (opening the instance page, a compatibility
 * check, an update check, all of which trigger one) let the scan's own,
 * already-in-progress read of the old directory listing win the race and
 * write the "deleted" mod straight back into the record the moment it
 * finished, undoing the removal without any error to explain why.
 */
export function removeContent(instanceId: string, contentId: string): Promise<Instance> {
  return withContentLock(instanceId, () => withItemLock(contentId, () => removeContentOnce(instanceId, contentId)))
}

async function removeContentOnce(instanceId: string, contentId: string): Promise<Instance> {
  assertNotCopying(instanceId)
  const instance = getInstance(instanceId)
  const item = instance.content.find((c) => c.id === contentId)
  if (!item) return instance

  const file = contentPath(contentDir(instanceId, item.type), item.fileName)

  // Retried once before giving up, same as the update path: the usual reason
  // a delete fails is a scanner or indexer holding the file open for a
  // moment. Unlike that path, a failure here must not drop the record anyway
  // — doing so would leave the file behind with nothing tracking it, and the
  // next scan would register it as a "new" mod, which is exactly the
  // reappearing-after-deletion symptom this is fixing, not something to
  // reintroduce for the case the retry does not cover.
  try {
    rmSync(file, { force: true })
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 200))
    try {
      rmSync(file, { force: true })
    } catch (err) {
      throw new Error(
        tr(
          `${item.name} konnte nicht gelöscht werden, die Datei wird noch von einem anderen Programm verwendet.`,
          `${item.name} could not be deleted, the file is still in use by another program.`
        ),
        { cause: err }
      )
    }
  }

  if (item.type === 'datapack' && item.worlds && item.worlds.length > 0) {
    const bare = item.fileName.endsWith('.disabled') ? item.fileName.slice(0, -'.disabled'.length) : item.fileName
    for (const world of item.worlds) removeDatapackFromWorld(instanceId, world, bare)
  }

  logger.info(`${item.name} aus ${instanceId} entfernt`)
  return removeContentRecord(instanceId, contentId)
}

/* ------------------------------------------------------------------ *
 * Importing local files
 * ------------------------------------------------------------------ */

/**
 * Copies a jar/zip into the instance and tries to identify it by hash so it
 * still participates in update checks.
 */
export async function importContentFile(
  instanceId: string,
  sourceFile: string,
  type: ContentType
): Promise<ContentItem> {
  return withContentLock(instanceId, () => importContentFileOnce(instanceId, sourceFile, type))
}

async function importContentFileOnce(
  instanceId: string,
  sourceFile: string,
  type: ContentType
): Promise<ContentItem> {
  assertNotCopying(instanceId)
  const dir = targetDir(instanceId, type)
  const fileName = basename(sourceFile)
  // Validated through the same helper every other write path uses. Joining
  // the raw name straight in bypassed the checks against NTFS alternate data
  // streams, reserved device names and the like that `contentFileName` exists
  // to catch.
  let destination: string
  try {
    destination = contentPath(dir, fileName)
  } catch {
    throw new Error(
      tr(
        `„${fileName}“ ist als Dateiname nicht erlaubt. Bitte die Datei vorher umbenennen.`,
        `"${fileName}" is not allowed as a file name. Please rename the file first.`
      )
    )
  }

  copyFileSync(sourceFile, destination)

  const hash = await sha1File(destination)
  const identified = await modrinth.lookupByHash(hash)

  // Recognised by its hash, but the project details may still fail to load
  // (a rate limit, a blip). That used to fail the whole import while the file
  // already sat in the folder; it is recorded as a local file instead.
  let project: Awaited<ReturnType<typeof modrinth.getProject>> | null = null
  if (identified) {
    try {
      project = await modrinth.getProject(identified.projectId)
    } catch (err) {
      logger.warn(`Angaben zu ${fileName} nicht abrufbar, wird als lokale Datei erfasst:`, err)
    }
  }

  let item: ContentItem
  if (identified && project) {
    item = toContentItem(
      identified,
      type,
      {
        name: project.name,
        author: project.author,
        iconUrl: project.iconUrl,
        summary: project.summary,
        pageUrl: project.pageUrl
      },
      fileName,
      true
    )
  } else {
    item = {
      id: randomUUID(),
      type,
      provider: 'local',
      fileName,
      name: fileName.replace(/\.(jar|zip)$/i, '').replace(/[-_]/g, ' '),
      version: '',
      sha1: hash,
      size: statSync(destination).size,
      enabled: true,
      gameVersions: [],
      loaders: [],
      dependencies: [],
      installedAt: Date.now()
    }
  }

  addContent(instanceId, item)
  return item
}

/* ------------------------------------------------------------------ *
 * Recognising local files
 * ------------------------------------------------------------------ */

/** Size and modification time, the cheap way to tell a file changed. */
function fileStamp(file: string): string {
  const stats = statSync(file)
  return `${stats.size}:${Math.round(stats.mtimeMs)}`
}

/**
 * Turns local files Modrinth knows into ordinary Modrinth entries.
 *
 * A mod dropped into the folder by hand, or taken over from another
 * launcher, is registered by the folder scan as "local", with no project
 * behind it. The update check, a version change and the repair all work
 * from that project, so such a mod never got an update and stayed on its
 * old Minecraft version for good, even when it is on Modrinth. Its checksum
 * says exactly which file it is.
 *
 * Only a version's main file counts. Modrinth also answers for a version's
 * extra files, and two files of one version recorded as the same project
 * looked like a mod installed twice, so the repair deleted one of them.
 *
 * An entry recognised this way is looked at again once its file changes on
 * disk: the user put it there and may swap it by hand, and the record must
 * follow the file instead of the repair putting the old one back.
 *
 * One request for all files. A file Modrinth does not know is remembered by
 * size and modification time and only asked about again once it changes. A
 * file that got no answer is left as it is. Returns how many entries were
 * recognised.
 */
export async function identifyLocalContent(instanceId: string): Promise<number> {
  const candidates = getInstance(instanceId).content.filter((c) => c.provider === 'local' || !c.projectId || c.recognisedFrom)
  if (candidates.length === 0) return 0

  const hashes = new Map<string, { hash: string; stamp: string }>()
  for (const item of candidates) {
    try {
      const file = contentFilePath(instanceId, item)
      const stamp = fileStamp(file)
      if (item.recognisedFrom ? item.recognisedFrom === stamp : item.unrecognisedFrom === stamp) continue
      hashes.set(item.id, { hash: (await sha1File(file)).toLowerCase(), stamp })
    } catch {
      // Missing or locked right now; the folder scan and the next check deal with it.
    }
  }
  if (hashes.size === 0) return 0

  let lookup: Awaited<ReturnType<typeof modrinth.lookupByHashes>>
  try {
    // One retry only: this runs before the update check and the version
    // change, and without a connection those should not wait on it.
    lookup = await modrinth.lookupByHashes([...hashes.values()].map((h) => h.hash), 1)
  } catch (err) {
    logger.warn('Lokale Dateien konnten nicht bei Modrinth nachgeschlagen werden:', err)
    return 0
  }
  const mainFile = (hash: string): ProjectVersion | null => {
    const version = lookup.found.get(hash)
    return version && version.sha1?.toLowerCase() === hash ? version : null
  }
  const projects = await modrinth.projectBasics(
    [...hashes.values()].map((h) => mainFile(h.hash)?.projectId ?? '').filter(Boolean)
  )

  return withContentLock(instanceId, async () => {
    const current = getInstance(instanceId)
    let recognised = 0
    const content = current.content.map((item): ContentItem => {
      const looked = hashes.get(item.id)
      if (!looked || !lookup.answered.has(looked.hash)) return item
      // Neither turned into an entry by something else in the meantime nor
      // swapped on disk while Modrinth was asked.
      const handPlaced = item.provider === 'local' || !item.projectId
      if (!handPlaced && !item.recognisedFrom) return item
      let stamp: string
      try {
        stamp = fileStamp(contentFilePath(instanceId, item))
      } catch {
        return item
      }
      if (stamp !== looked.stamp) return item

      const version = mainFile(looked.hash)
      if (!version) {
        if (handPlaced) return { ...item, unrecognisedFrom: stamp }
        // A recognised file swapped by hand for one Modrinth does not know:
        // a local file again, nothing about the old version still applies.
        return {
          ...item,
          provider: 'local',
          projectId: undefined,
          versionId: undefined,
          version: '',
          sha1: undefined,
          size: Number(stamp.split(':')[0]),
          gameVersions: [],
          loaders: [],
          dependencies: [],
          releasedAt: undefined,
          recognisedFrom: undefined,
          unrecognisedFrom: stamp,
          update: null
        }
      }
      if (handPlaced || item.versionId !== version.versionId) recognised++
      const project = projects.get(version.projectId)
      return {
        ...item,
        provider: 'modrinth',
        projectId: version.projectId,
        versionId: version.versionId,
        version: version.versionNumber,
        name: project?.name ?? item.name,
        summary: project?.summary ?? item.summary,
        iconUrl: project?.iconUrl ?? item.iconUrl,
        pageUrl: project?.pageUrl ?? item.pageUrl,
        sha1: looked.hash,
        size: Number(stamp.split(':')[0]),
        gameVersions: version.gameVersions,
        loaders: version.loaders,
        dependencies: version.dependencies,
        releasedAt: version.releasedAt,
        recognisedFrom: stamp,
        unrecognisedFrom: undefined,
        update: null
      }
    })
    persist({ ...current, content })
    if (recognised > 0) logger.info(`${recognised} lokale ${recognised === 1 ? 'Datei' : 'Dateien'} in ${current.name} bei Modrinth erkannt`)
    return recognised
  })
}

/* ------------------------------------------------------------------ *
 * Updates
 * ------------------------------------------------------------------ */

/** Compares release dates because version strings are not sortable in practice. */
/** Moves a file from the cache into place, copying where a rename cannot. */
function moveInto(file: string, destination: string): void {
  try {
    renameSync(file, destination)
  } catch {
    copyFileSync(file, destination)
    rmSync(file, { force: true })
  }
}

/**
 * Downloads `version` of a Fabric mod into the cache and checks what it asks
 * of Fabric Loader. Modrinth and CurseForge do not say, only the file does:
 * Fabric Language Kotlin 1.14 needs 0.19.5, and on 0.19.3 the game no longer
 * started. When it does not fit, the newest of `alternatives` that does is
 * taken instead, stable releases first and at most three more downloads.
 * Throws, naming what is needed, when nothing fits.
 */
async function downloadFittingLoader(
  instance: Instance,
  name: string,
  version: ProjectVersion,
  alternatives: (() => Promise<ProjectVersion[]>) | null,
  signal?: AbortSignal
): Promise<PreparedUpdate> {
  const first = await downloadChecked(version, instance, signal)
  if ('file' in first) return { file: first.file, version }
  logger.warn(`${name} ${version.versionNumber} braucht Fabric Loader ${first.needs}, die Instanz hat ${instance.loaderVersion}`)
  if (alternatives) {
    const others = (await alternatives()).sort((a, b) => new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime())
    const ordered = [...others.filter((v) => v.releaseType === 'release'), ...others.filter((v) => v.releaseType !== 'release')]
    for (const candidate of ordered.slice(0, 3)) {
      const tried = await downloadChecked(candidate, instance, signal)
      if ('file' in tried) {
        logger.info(`Stattdessen ${name} ${candidate.versionNumber}, passt zum Fabric Loader ${instance.loaderVersion}`)
        return { file: tried.file, version: candidate }
      }
    }
  }
  throw new Error(
    tr(
      `${name} ${version.versionNumber} braucht Fabric Loader ${first.needs}, diese Instanz hat ${instance.loaderVersion}. Über „Version ändern“ lässt sich ein neuerer Fabric Loader einstellen.`,
      `${name} ${version.versionNumber} needs Fabric Loader ${first.needs}, this instance has ${instance.loaderVersion}. A newer Fabric Loader can be set through "Change version".`
    )
  )
}

function isNewer(candidate: ProjectVersion, current: ContentItem): boolean {
  if (!current.versionId) return true
  if (candidate.versionId === current.versionId) return false
  // Once the installed version's own release date is known, compare against
  // that directly. The old installedAt-based rule never noticed a newer
  // release after a deliberate downgrade, since installedAt only records when
  // the (older) file was put in place, not when it was actually released, so
  // the downgrade always looked more recent than the release it undid.
  // Records written before this field existed have no releasedAt and fall
  // back to the old rule.
  if (current.releasedAt) {
    return new Date(candidate.releasedAt).getTime() > new Date(current.releasedAt).getTime()
  }
  return new Date(candidate.releasedAt).getTime() > current.installedAt - 24 * 60 * 60 * 1000
}

/**
 * A newer stable build of the instance's own loader for its Minecraft
 * version. Nothing ever offered the loader an update: an instance stayed on
 * the build it was created with until a mod updated past it refused to start.
 * Undefined when there is none, or the lookup failed.
 */
async function newerLoaderBuild(instance: Instance): Promise<string | undefined> {
  // An empty build means "the newest" and is resolved at every start.
  if (instance.loader === 'vanilla' || !instance.loaderVersion) return undefined
  let builds: LoaderVersion[]
  try {
    builds = await listLoaderVersions(instance.loader, instance.mcVersion)
  } catch (err) {
    // Not known this time, so what was known stays. Returning nothing here
    // took the notice away after a single failed lookup.
    logger.warn(`Versionen von ${instance.loader} für ${instance.mcVersion} nicht geprüft:`, err)
    return instance.loaderUpdate
  }
  const compare = instance.loader === 'forge' || instance.loader === 'neoforge' ? compareMaven : compareVersions
  // Forge lists some builds as "1.20.1-47.2.0".
  const own = (version: string): string => modVersionOf(version, instance.mcVersion) ?? version
  const newest = builds.filter((build) => build.stable).sort((a, b) => compare(own(b.version), own(a.version)))[0]
  if (!newest || compare(own(newest.version), own(instance.loaderVersion)) <= 0) return undefined
  return newest.version
}

/** Thrown when an update check stopped because there was no connection at all. */
export class UpdateCheckOfflineError extends Error {}

export function toAvailableUpdate(candidate: ProjectVersion): AvailableUpdate {
  return {
    versionId: candidate.versionId,
    versionNumber: candidate.versionNumber,
    fileName: contentFileName(candidate.fileName),
    downloadUrl: candidate.downloadUrl,
    sha1: candidate.sha1,
    size: candidate.size,
    changelog: candidate.changelog,
    releasedAt: candidate.releasedAt
  }
}

/** A replacement file already downloaded and checked, with the version it is. */
export interface PreparedUpdate {
  file: string
  version: ProjectVersion
}

export async function checkUpdates(instanceId: string, task?: Task, announceFailures = true): Promise<Instance> {
  await syncContentWithDisk(instanceId)
  // Local files Modrinth knows become normal entries first, or they could
  // never show an update.
  try {
    await identifyLocalContent(instanceId)
  } catch (err) {
    logger.warn('Lokale Dateien nicht nachgeschlagen:', err)
  }
  const instance = getInstance(instanceId)

  // A held version is not asked about at all, and the loop below clears any
  // marker it still carries, so nothing offers to undo the hold.
  const managed = instance.content.filter(
    (c) => c.provider !== 'local' && c.projectId && !c.keepVersion
  )

  const updated: ContentItem[] = []
  let index = 0
  // Without a connection every mod failed on its own, each after several
  // retries, which for a large pack took minutes and then reported "no
  // updates". A few failures in a row without any answer end the check.
  let unanswered = 0
  let gaveUp = false
  // Answers that were not "no connection" but still no answer: a missing or
  // rejected CurseForge key, a rate limit, a server error. Each used to count
  // as "no update", and the page said "Alles aktuell".
  const unchecked: { name: string; reason: string }[] = []
  // Counted apart from `unanswered`, which resets: with only one or two mods
  // the three-in-a-row limit was never reached, and a check without a single
  // answer ended with "Alles aktuell".
  let answered = 0
  const unreachable: string[] = []

  for (const item of instance.content) {
    if (item.keepVersion) {
      updated.push({ ...item, update: null })
      continue
    }
    if (!managed.includes(item) || gaveUp) {
      updated.push(item)
      continue
    }

    index++
    task?.update(tr(`Prüfe ${item.name}…`, `Checking ${item.name}…`), index / Math.max(managed.length, 1))

    try {
      const candidate = await bestVersionFor(
        item.provider as 'modrinth' | 'curseforge',
        item.projectId as string,
        instance.mcVersion,
        instance.loader,
        item.type
      )

      if (candidate && isNewer(candidate, item)) {
        updated.push({ ...item, update: toAvailableUpdate(candidate) })
      } else {
        updated.push({ ...item, update: null })
      }
      unanswered = 0
      answered++
    } catch (err) {
      logger.warn(`Update-Prüfung für ${item.name} fehlgeschlagen:`, err)
      updated.push(item)
      // Only failures that never reached a server count. A missing or
      // rejected CurseForge key is an answer, and counting it ended the whole
      // check with "no connection" while the internet was fine.
      if (err instanceof NetworkError) {
        unreachable.push(item.name)
        if (++unanswered >= 3) gaveUp = true
      } else {
        unanswered = 0
        unchecked.push({ name: item.name, reason: err instanceof Error ? err.message : String(err) })
      }
    }
  }

  // The loop above makes one network call per mod, so on a large pack it runs
  // for many seconds — long enough for the user to remove or toggle a mod, or
  // for an `applyUpdate` to finish. Writing `updated` wholesale would revert
  // whatever happened in the meantime, so the freshly read list decides which
  // items still exist and only the update marker is merged onto them.
  const scanned = new Map(updated.map((item) => [item.id, item]))
  // The loader itself, looked up before the merge below, which must not wait
  // on the network between reading the record and writing it back.
  // Nothing reached a server at all: the same as giving up, however few mods
  // there were.
  const offline = gaveUp || (unreachable.length > 0 && answered === 0 && unchecked.length === 0)
  if (!offline) {
    for (const name of unreachable) {
      unchecked.push({
        name,
        reason: tr('Keine Verbindung zu Modrinth oder CurseForge.', 'No connection to Modrinth or CurseForge.')
      })
    }
  }
  const loaderUpdate = offline ? instance.loaderUpdate : await newerLoaderBuild(instance)
  const current = getInstance(instanceId)
  // Moved to another version or loader while this ran ("Version ändern"):
  // every marker was looked up for the old game and none of them applies.
  const sameGame =
    current.mcVersion === instance.mcVersion &&
    current.loader === instance.loader &&
    current.loaderVersion === instance.loaderVersion

  const merged = current.content.map((item) => {
    // Held while this ran: a marker found before that would undo the hold.
    if (item.keepVersion) return item.update ? { ...item, update: null } : item
    const seen = scanned.get(item.id)
    // A different version on disk means this item changed underneath us; a
    // marker computed against the old one must not be pinned to the new one.
    if (!sameGame || !seen || seen.versionId !== item.versionId) return item
    return { ...item, update: seen.update ?? null }
  })

  // Found for the game the check started with; on another one by now it
  // means nothing.
  const result = persist({ ...current, content: merged, loaderUpdate: sameGame ? loaderUpdate : current.loaderUpdate })
  const count = merged.filter((c) => c.update).length
  logger.info(`${count} Updates für ${current.name} gefunden`)
  if (unchecked.length > 0 && announceFailures && !offline) {
    const one = unchecked.length === 1
    notify(
      'warning',
      tr(
        `${unchecked.length} ${one ? 'Mod konnte' : 'Mods konnten'} nicht geprüft werden`,
        `${unchecked.length} ${one ? 'mod' : 'mods'} could not be checked`
      ),
      tr(
        `${current.name}: Für ${unchecked.slice(0, 3).map((u) => u.name).join(', ')}${unchecked.length > 3 ? ' und weitere' : ''} ist unklar, ob es Updates gibt. ${unchecked[0].reason}`,
        `${current.name}: For ${unchecked.slice(0, 3).map((u) => u.name).join(', ')}${unchecked.length > 3 ? ' and more' : ''} it is unclear whether there are updates. ${unchecked[0].reason}`
      ),
      { route: `/instances/${instanceId}` }
    )
  }
  if (offline) {
    throw new UpdateCheckOfflineError(
      tr(
        'Die Updates konnten nicht vollständig geprüft werden, weil keine Verbindung zu Modrinth oder CurseForge besteht. Prüfe deine Internetverbindung.',
        'Updates could not be fully checked because there is no connection to Modrinth or CurseForge. Check your internet connection.'
      )
    )
  }
  return result
}

export async function applyUpdate(instanceId: string, contentId: string, signal?: AbortSignal): Promise<ContentItem | null> {
  const updated = await withContentLock(instanceId, () =>
    withItemLock(contentId, () => applyUpdateOnce(instanceId, contentId, signal))
  )
  // After the item lock is released: the dependency installs take their own.
  if (updated) await installNewDependencies(instanceId, updated)
  return updated
}

/**
 * Swaps in a file a version change already downloaded, by the same steps as
 * an update. Dependencies are left to the caller, which installs them once
 * every item is swapped.
 */
export function applyPreparedUpdate(instanceId: string, contentId: string, prepared: PreparedUpdate): Promise<ContentItem | null> {
  return withContentLock(instanceId, () =>
    withItemLock(contentId, () => applyUpdateOnce(instanceId, contentId, undefined, prepared))
  )
}

/**
 * A required dependency that is installed but switched off. It counted as
 * present and stayed off, and the mod needing it did not start.
 */
async function enableDependency(instanceId: string, dependency: ContentItem, neededBy: string): Promise<void> {
  // Switched off by a version change because no version of it could be had
  // for this game. Its file is still the one for the old game, and switching
  // that back on made the game crash instead of saying why.
  if (dependency.disabledByVersionChange) {
    logger.warn(`Abhängigkeit ${dependency.name} für ${neededBy} bleibt aus, sie passt nicht zu dieser Version`)
    notify(
      'warning',
      tr(`${neededBy}: Abhängigkeit passt nicht`, `${neededBy}: dependency does not fit`),
      tr(
        `${neededBy} braucht ${dependency.name}. Das wurde beim Versionswechsel ausgeschaltet, weil es keine passende Version dafür gab, und bleibt aus.`,
        `${neededBy} needs ${dependency.name}. It was switched off during the version change because there was no fitting version of it, and stays off.`
      )
    )
    return
  }
  try {
    await toggleContent(instanceId, dependency.id, true)
    logger.info(`Abhängigkeit ${dependency.name} für ${neededBy} wieder eingeschaltet`)
    notify(
      'info',
      tr(`${dependency.name} wieder eingeschaltet`, `${dependency.name} switched back on`),
      tr(`${neededBy} braucht es, ohne startet das Spiel nicht.`, `${neededBy} needs it, the game does not start without it.`)
    )
  } catch (err) {
    logger.warn(`Abhängigkeit ${dependency.name} ließ sich nicht einschalten:`, err)
    notify(
      'warning',
      tr(`${neededBy}: Abhängigkeit ausgeschaltet`, `${neededBy}: dependency switched off`),
      tr(
        `${dependency.name} ist ausgeschaltet und ließ sich nicht einschalten. Schalte es von Hand ein, sonst startet das Spiel unter Umständen nicht.`,
        `${dependency.name} is switched off and could not be switched on. Switch it on by hand, or the game may not start.`
      )
    )
  }
}

/**
 * A new version can require something the old one did not. An update only
 * swapped the file, so the game then failed to start with nothing pointing
 * at why. Pulled in the same way a fresh install pulls its dependencies.
 */
export async function installNewDependencies(instanceId: string, item: ContentItem): Promise<void> {
  if (!getSettings().autoInstallDependencies) return
  if (item.provider !== 'modrinth' && item.provider !== 'curseforge') return
  const provider = item.provider
  for (const dependency of item.dependencies ?? []) {
    if (dependency.type !== 'required' || !dependency.projectId) continue
    const already = getInstance(instanceId).content.find(
      (c) => c.projectId === dependency.projectId && c.provider === provider
    )
    if (already) {
      if (!already.enabled) await enableDependency(instanceId, already, item.name)
      continue
    }
    // Same rule as a fresh install: a dependency for another loader's build.
    if (await dependencyForOtherLoader(provider, dependency.projectId, getInstance(instanceId))) {
      logger.info(`Abhängigkeit ${dependency.projectId} von ${item.name} gibt es nur für andere Mod-Loader, übersprungen`)
      continue
    }
    try {
      await installContent({
        instanceId,
        provider,
        projectId: dependency.projectId,
        versionId: dependency.versionId,
        // Same rule as the install path: the dependency's own type decides.
        type: item.type === 'datapack' ? 'datapack' : undefined,
        asDependency: true
      })
    } catch (err) {
      logger.warn(`Abhängigkeit ${dependency.projectId} nach Update nicht installiert:`, err)
      notify(
        'warning',
        tr(`${item.name}: Abhängigkeit fehlt`, `${item.name}: dependency missing`),
        tr(
          'Eine benötigte Erweiterung konnte nicht geladen werden. Ohne sie startet das Spiel unter Umständen nicht.',
          'A required dependency could not be downloaded. The game may not start without it.'
        )
      )
    }
  }
}

async function applyUpdateOnce(
  instanceId: string,
  contentId: string,
  signal?: AbortSignal,
  prepared?: PreparedUpdate
): Promise<ContentItem | null> {
  assertNotCopying(instanceId)
  const instance = getInstance(instanceId)
  const item = instance.content.find((c) => c.id === contentId)
  if (!item || !(prepared ?? item.update)) return null

  // A Fabric mod is downloaded and checked against the instance's Fabric
  // Loader before it goes anywhere near the mods folder, where a file of the
  // same name would already be overwritten. When the offered version needs a
  // newer loader, the newest version in between that fits is taken instead.
  if (!prepared && item.update && item.projectId && item.provider !== 'local' && checksLoader(instance, item.type)) {
    const provider = item.provider as 'modrinth' | 'curseforge'
    const projectId = item.projectId
    try {
      const offered = await getVersion(provider, projectId, item.update.versionId)
      if (offered) {
        prepared = await downloadFittingLoader(
          instance,
          item.name,
          offered,
          async () =>
            (await getVersions(provider, projectId, instance.mcVersion, instance.loader)).filter(
              (v) => v.versionId !== offered.versionId && isNewer(v, item)
            ),
          signal
        )
      }
    } catch (err) {
      if (provider === 'curseforge' && err instanceof HttpError && (err.status === 403 || err.status === 404)) {
        throw new Error(
          tr(
            `Das Update für ${item.name} lässt sich nicht direkt herunterladen, der Autor erlaubt das nur über die CurseForge-Seite.`,
            `The update for ${item.name} cannot be downloaded directly, the author only allows that through the CurseForge page.`
          ),
          { cause: err }
        )
      }
      throw err
    }
  }
  const update = prepared ? toAvailableUpdate(prepared.version) : item.update
  if (!update) return null

  const dir = targetDir(instanceId, item.type)
  // Downloaded under its bare name first. Whether ".disabled" belongs on it
  // depends on the enabled state as read fresh below, which is not known for
  // sure until after the download, so this is only a staging location.
  const downloadPath = contentPath(dir, update.fileName)

  try {
    if (prepared) moveInto(prepared.file, downloadPath)
    else {
      await downloadFile(
        {
          url: update.downloadUrl,
          path: downloadPath,
          sha1: update.sha1,
          size: update.size
        },
        undefined,
        3,
        signal
      )
    }
  } catch (err) {
    // Same distribution lock as on install: an author can disable third-party
    // downloads for a later file of an already installed mod.
    if (item.provider === 'curseforge' && err instanceof HttpError && (err.status === 403 || err.status === 404)) {
      throw new Error(
        tr(
          `Das Update für ${item.name} lässt sich nicht direkt herunterladen, der Autor erlaubt das nur über die CurseForge-Seite.`,
          `The update for ${item.name} cannot be downloaded directly, the author only allows that through the CurseForge page.`
        ),
        { cause: err }
      )
    }
    throw err
  }

  // Re-read: the download above took time, and the entry may have been
  // toggled meanwhile. Working from the snapshot taken before it would undo
  // that toggle and delete a file that has since been renamed.
  const current = getInstance(instanceId).content.find((c) => c.id === contentId)

  // The new file is in place before the record says so. If a later step
  // throws, it has to go again, or the next folder scan finds two versions
  // of the same mod and the game refuses to start. Never the old file
  // itself, which an update with an unchanged name has just overwritten.
  const discardStaged = (path: string): void => {
    const old = item.fileName.endsWith('.disabled') ? item.fileName.slice(0, -'.disabled'.length) : item.fileName
    if (samePath(path, contentPath(dir, old)) || samePath(path, contentPath(dir, `${old}.disabled`))) return
    try {
      rmSync(path, { force: true })
    } catch (err) {
      logger.warn(`Neue Datei ${path} nach fehlgeschlagenem Update nicht entfernt:`, err)
    }
  }

  if (!current) {
    discardStaged(downloadPath)
    return null
  }

  const next: ContentItem = {
    ...current,
    // Built on the freshly read record, and the enabled flag is carried over
    // rather than forced to true, so an update cannot silently re-enable a
    // mod the user just switched off.
    fileName: current.enabled
      ? contentFileName(update.fileName)
      : `${contentFileName(update.fileName)}.disabled`,
    version: update.versionNumber,
    versionId: update.versionId,
    sha1: update.sha1,
    size: update.size,
    installedAt: Date.now(),
    releasedAt: update.releasedAt,
    update: null,
    // Read again from the new jar by the next folder scan.
    modIds: undefined,
    provides: undefined,
    modIdsFrom: undefined,
    // The launcher wrote this file, it is no longer the one placed by hand.
    recognisedFrom: undefined,
    // A newer file replaced the one that was held, so the hold is over. Only
    // "Version ändern" gets here for a held mod: it swaps every mod for one
    // made for the new game, and the old pick means nothing there.
    keepVersion: undefined
  }

  // Dependencies can change between versions. Asked here, before any file
  // moves: from moving the old file aside to writing the record nothing may
  // wait on the network, or a launcher closed in between left the record
  // naming a file that was gone.
  try {
    const fresh = prepared
      ? prepared.version
      : await getVersion(item.provider as 'modrinth' | 'curseforge', item.projectId as string, next.versionId as string)
    if (fresh) {
      next.dependencies = fresh.dependencies
      next.gameVersions = fresh.gameVersions
      next.loaders = fresh.loaders
    }
  } catch {
    // keep the old metadata
  }

  // The file downloaded above always sits under its bare name. If the mod is
  // disabled, `next.fileName` carries the ".disabled" suffix, but the file on
  // disk does not yet, so it is renamed onto that exact name here, before the
  // record is written. Skipping this step is exactly how a mod the user just
  // turned off came back on: the disk held an active jar while the record
  // claimed it was off, and the next folder scan in `syncContentWithDisk`
  // trusts the disk and flips the record back to enabled on its own.
  const destination = contentPath(dir, next.fileName)
  if (!samePath(downloadPath, destination)) {
    try {
      renameSync(downloadPath, destination)
    } catch (err) {
      discardStaged(downloadPath)
      throw err
    }
  }

  const oldPath = contentPath(dir, current.fileName)
  const stale = samePath(oldPath, destination) ? null : oldPath

  // The old file is moved out of the way before anything else changes. It
  // used to be deleted at the very end, and a delete that failed (a scanner
  // holding the jar) was only logged: the update reported success, the old
  // jar stayed next to the new one, and the game refused to start with the
  // duplicate. Now a file that cannot be moved stops the update cleanly.
  // The ".replaced" name is no jar, so neither the folder scan nor the game
  // looks at it should deleting it fail later on.
  let aside: string | null = null
  if (stale && existsSync(stale)) {
    const target = `${stale}.${randomUUID().slice(0, 8)}.replaced`
    try {
      await renameWithRetry(stale, target)
      aside = target
    } catch (err) {
      discardStaged(destination)
      throw new Error(
        tr(
          `Die alte Datei von ${item.name} ist gerade gesperrt, etwa von einem Virenscanner oder dem laufenden Spiel. Das Update wurde zurückgenommen, versuche es gleich noch einmal.`,
          `The old file of ${item.name} is locked right now, for example by a virus scanner or the running game. The update was undone, try again in a moment.`
        ),
        { cause: err }
      )
    }
  }
  // Puts the old file back where it was, for every way out below that fails.
  const restoreAside = (): void => {
    if (!aside || !stale) return
    try {
      renameSync(aside, stale)
    } catch (err) {
      logger.error(`Alte Datei ${aside} konnte nicht zurückbenannt werden:`, err)
    }
  }

  // World copies: only touched while the item is enabled. A disabled datapack
  // has none to begin with, since `toggleContent` removes them on disable and
  // only restores them the next time it is switched back on.
  if (next.type === 'datapack' && current.enabled && current.worlds && current.worlds.length > 0) {
    const bare = (name: string): string =>
      name.endsWith('.disabled') ? name.slice(0, -'.disabled'.length) : name
    // A world deleted since it was assigned is dropped, not recreated.
    const live = current.worlds.filter((world) => worldExists(instanceId, world))
    try {
      for (const world of live) removeDatapackFromWorld(instanceId, world, bare(current.fileName))
      next.worlds = placeIntoWorlds(instanceId, live, destination, bare(next.fileName), item.name)
    } catch (err) {
      discardStaged(destination)
      restoreAside()
      throw err
    }
  }

  // The record is written before the old file is deleted, not after. Deleting
  // first meant a delete that threw (a virus scanner, a cloud-sync client, the
  // game itself holding the jar) aborted the whole function with the new file
  // already on disk and the list still describing the old one. The next folder
  // scan then found the new file, did not recognise it, and registered it as a
  // second, separate mod.
  //
  // The filter is the other half. `addContent` has always dropped any entry
  // that collides on file name before pushing; this hand-rolled write never
  // did, so a stray record from an earlier mishap survived the update instead
  // of being absorbed by it.
  const content = getInstance(instanceId)
    .content.filter((c) => c.id === contentId || c.fileName !== next.fileName || c.type !== next.type)
    .map((c) => (c.id === contentId ? next : c))
  try {
    persist({ ...getInstance(instanceId), content })
  } catch (err) {
    discardStaged(destination)
    restoreAside()
    throw err
  }

  // The game selects resource packs and shaders by file name; a new name
  // switched off the pack the player had on. Only an active pack can be
  // selected, so a disabled one has nothing to carry over.
  if (current.enabled && (next.type === 'resourcepack' || next.type === 'shaderpack')) {
    renamePackSelection(instanceId, next.type, current.fileName, next.fileName)
  }

  if (aside) await removeStaleFile(aside)

  logger.info(`${item.name} auf ${next.version} aktualisiert`)
  return next
}

/**
 * Renames a file, trying a few times over about a second: the usual reason
 * this fails is a scanner or indexer holding the file open for a moment.
 */
async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      renameSync(from, to)
      return
    } catch (err) {
      if (attempt >= 4) throw err
      await new Promise((resolveWait) => setTimeout(resolveWait, 250))
    }
  }
}

/**
 * Deletes the old file an update moved aside, without ever failing the
 * update. Tried three times over half a second, since a scanner holding it
 * lets go after a moment. Left over, it is no jar, nothing loads it, and the
 * next folder scan sweeps it.
 */
async function removeStaleFile(path: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      rmSync(path, { force: true })
      return
    } catch (err) {
      if (attempt >= 3) {
        logger.warn(`Alte Datei ${path} konnte nicht entfernt werden:`, err)
        return
      }
      await new Promise((resolveWait) => setTimeout(resolveWait, 250))
    }
  }
}

/* ------------------------------------------------------------------ *
 * Datapack world assignment
 * ------------------------------------------------------------------ */

/**
 * Changes which worlds a datapack's copy lives in.
 *
 * The staged file in the datapacks folder is untouched either way; only the
 * per-world copies are added or removed, and only while the item is enabled.
 * A disabled datapack has no world copies at all (`toggleContent` already
 * removes them), so the new list simply takes effect the next time it is
 * switched back on.
 */
export async function setDatapackWorlds(
  instanceId: string,
  contentId: string,
  worlds: string[]
): Promise<ContentItem | null> {
  return withContentLock(instanceId, () =>
    withItemLock(contentId, () => setDatapackWorldsOnce(instanceId, contentId, worlds))
  )
}

async function setDatapackWorldsOnce(
  instanceId: string,
  contentId: string,
  worlds: string[]
): Promise<ContentItem | null> {
  assertNotCopying(instanceId)
  const instance = getInstance(instanceId)
  const item = instance.content.find((c) => c.id === contentId)
  if (!item) return null
  if (item.type !== 'datapack') {
    throw new Error(tr('Nur Data Packs können Welten zugeordnet werden.', 'Only data packs can be assigned to worlds.'))
  }

  // Names are still checked, but a world deleted since it was assigned is
  // dropped rather than refused: it had no checkbox left in the picker, so
  // the selection could never be saved again.
  let next = Array.from(new Set(worlds)).filter((world) => {
    if (worldExists(instanceId, world)) return true
    if ((item.worlds ?? []).includes(world)) return false
    assertWorldExists(instanceId, world)
    return false
  })

  if (item.enabled) {
    const previous = item.worlds ?? []
    const bare = item.fileName.endsWith('.disabled') ? item.fileName.slice(0, -'.disabled'.length) : item.fileName
    const source = contentPath(targetDir(instanceId, 'datapack'), item.fileName)

    for (const world of previous) {
      if (!next.includes(world)) removeDatapackFromWorld(instanceId, world, bare)
    }
    const added = next.filter((world) => !previous.includes(world))
    const placed = placeIntoWorlds(instanceId, added, source, bare, item.name)
    next = next.filter((world) => previous.includes(world) || placed.includes(world))
  }
  // If disabled, no copies exist to add or remove; the assignment is only
  // recorded and takes effect once the datapack is enabled again.

  const updated: ContentItem = { ...item, worlds: next }
  const content = instance.content.map((c) => (c.id === contentId ? updated : c))
  persist({ ...instance, content })
  logger.info(`${item.name}: Welten aktualisiert (${next.length})`)
  return updated
}

/**
 * Copies a datapack into the given worlds and returns the ones the launcher
 * now manages. A world it could not be copied into is left out, and so is
 * one where the very same file already sat: that one was put there by hand,
 * and recording it made a later switch-off or removal delete the user's own
 * copy. Both are said.
 */
function placeIntoWorlds(instanceId: string, worlds: string[], source: string, fileName: string, name: string): string[] {
  const managed: string[] = []
  const failed: string[] = []
  const alreadyThere: string[] = []
  for (const world of worlds) {
    const placed = placeDatapackInWorld(instanceId, world, source, fileName)
    if (placed === 'copied') managed.push(world)
    else if (placed === 'present') alreadyThere.push(world)
    else failed.push(world)
  }
  warnWorldCopyFailed(name, failed)
  if (alreadyThere.length > 0) {
    notify(
      'info',
      tr(`${name}: liegt schon in der Welt`, `${name}: already in the world`),
      tr(
        `In ${alreadyThere.map((w) => `„${w}“`).join(', ')} liegt dieses Data Pack schon. Der Launcher lässt die vorhandene Datei, wie sie ist, und verwaltet sie nicht, damit er sie später nicht löscht.`,
        `This data pack is already in ${alreadyThere.map((w) => `"${w}"`).join(', ')}. The launcher leaves the existing file as it is and does not manage it, so it never deletes it later.`
      )
    )
  }
  return managed
}

/** Tells the user which worlds a datapack could not be copied into, if any. */
function warnWorldCopyFailed(name: string, failed: string[]): void {
  if (failed.length === 0) return
  notify(
    'warning',
    tr(`${name}: nicht in alle Welten kopiert`, `${name}: not copied into all worlds`),
    tr(
      `In ${failed.map((w) => `„${w}“`).join(', ')} konnte das Data Pack nicht abgelegt werden. Entweder liegt dort schon eine andere Datei mit demselben Namen, oder die Datei ist gerade gesperrt.`,
      `The data pack could not be placed in ${failed.map((w) => `"${w}"`).join(', ')}. Either another file with the same name is already there, or the file is locked right now.`
    )
  )
}

export async function updateAll(instanceId: string): Promise<number> {
  // Held across the whole batch, not just per mod. Between two mods the folder
  // is momentarily consistent, but the batch as a whole is not, and a launch
  // slipping into one of those gaps would load a half-updated mod set.
  return withContentLock(instanceId, () => updateAllOnce(instanceId))
}

async function updateAllOnce(instanceId: string): Promise<number> {
  assertNotCopying(instanceId)
  const instance = getInstance(instanceId)

  return withTask(tr(`Updates für ${instance.name}`, `Updates for ${instance.name}`), tr('Vorbereitung…', 'Preparing…'), instanceId, async (task) => {
    if (instance.settings.backupBeforeUpdates) {
      task.update(tr('Sicherung wird erstellt…', 'Creating backup…'), null)
      try {
        await createBackup(instanceId, {
          name: tr(`Vor Mod-Update ${new Date().toLocaleDateString(locale())}`, `Before mod update ${new Date().toLocaleDateString(locale())}`),
          reason: 'pre-update',
          includes: ['saves']
        })
      } catch (err) {
        // No world yet means nothing an update could damage.
        if (!(err instanceof NothingToBackUpError)) throw err
      }
    }

    const pending = getInstance(instanceId).content.filter((c) => c.update)
    let done = 0
    const failed: { name: string; reason: string }[] = []

    for (const item of pending) {
      task.throwIfCancelled()
      task.update(tr(`${item.name} wird aktualisiert…`, `Updating ${item.name}…`), (done + failed.length) / Math.max(pending.length, 1))
      try {
        // Counted only when something was actually updated: null means the
        // item was removed or changed meanwhile.
        if (await applyUpdate(instanceId, item.id, task.signal)) done++
      } catch (err) {
        logger.error(`Update für ${item.name} fehlgeschlagen:`, err)
        failed.push({ name: item.name, reason: err instanceof Error ? err.message : String(err) })
      }
    }

    // Nothing went through: an error rather than a success toast saying
    // "0 updated", and the caller must not go on to launch as if it worked.
    if (failed.length > 0 && done === 0) {
      throw new Error(
        tr(
          `Kein Update ließ sich installieren. ${failed[0].name}: ${failed[0].reason}`,
          `No update could be installed. ${failed[0].name}: ${failed[0].reason}`
        )
      )
    }

    // Failures used to go to the log only; the user saw "N aktualisiert"
    // and was left to guess why some entries still showed an update.
    if (failed.length > 0) {
      const names = failed.slice(0, 3).map((f) => f.name).join(', ') + (failed.length > 3 ? tr(' und weitere', ' and more') : '')
      notify(
        'error',
        tr(
          `${failed.length} ${failed.length === 1 ? 'Update fehlgeschlagen' : 'Updates fehlgeschlagen'}`,
          `${failed.length} ${failed.length === 1 ? 'update failed' : 'updates failed'}`
        ),
        tr(`${names}. Grund: ${failed[0].reason}`, `${names}. Reason: ${failed[0].reason}`),
        { route: `/instances/${instanceId}?tab=content` }
      )
    }

    task.update(tr(`${done} ${done === 1 ? 'Eintrag' : 'Einträge'} aktualisiert`, `${done} ${done === 1 ? 'item' : 'items'} updated`), 1)
    return done
  })
}

/* ------------------------------------------------------------------ *
 * Holding a version
 * ------------------------------------------------------------------ */

/**
 * Holds an item at its current version, or lets updates through again.
 *
 * Letting go looks the item up right away, so a newer version shows at once
 * instead of only after the next full update check.
 */
export async function setKeepVersion(instanceId: string, contentId: string, keep: boolean): Promise<Instance> {
  const patch = (change: (item: ContentItem) => ContentItem | null): Promise<Instance> =>
    withContentLock(instanceId, () =>
      withItemLock(contentId, async () => {
        const current = getInstance(instanceId)
        const item = current.content.find((c) => c.id === contentId)
        if (!item) throw new Error(tr('Inhalt nicht gefunden', 'Content not found'))
        const next = change(item)
        if (!next) return current
        return persist({ ...current, content: current.content.map((c) => (c.id === contentId ? next : c)) })
      })
    )

  if (keep) return patch((item) => ({ ...item, keepVersion: true, update: null }))

  const released = await patch((item) => ({ ...item, keepVersion: undefined }))
  const item = released.content.find((c) => c.id === contentId)
  if (!item || item.provider === 'local' || !item.projectId) return released

  let newest: ProjectVersion | null
  try {
    newest = await bestVersionFor(item.provider, item.projectId, released.mcVersion, released.loader, item.type)
  } catch (err) {
    // The next update check finds it instead.
    logger.warn(`Update für ${item.name} nach dem Freigeben nicht geprüft:`, err)
    return released
  }
  if (!newest || !isNewer(newest, item)) return released
  const update = toAvailableUpdate(newest)
  // Held again or swapped meanwhile: the lookup no longer applies.
  return patch((now) => (now.keepVersion || now.versionId !== item.versionId ? null : { ...now, update }))
}

/* ------------------------------------------------------------------ *
 * Automatic fixes
 * ------------------------------------------------------------------ */

/** Applies the `fix` attached to a compatibility issue. */
export async function applyFix(instanceId: string, fix: NonNullable<CompatibilityIssue['fix']>): Promise<void> {
  await withContentLock(instanceId, () => runFix(instanceId, fix))
}

async function runFix(instanceId: string, fix: NonNullable<CompatibilityIssue['fix']>): Promise<void> {
  switch (fix.kind) {
    case 'install-dependency': {
      if (!fix.projectId || !fix.provider) return
      // Already there but switched off: a second download kept it switched
      // off, the fix reported success, and the same error came back.
      const switchedOff = getInstance(instanceId).content.find(
        (c) => !c.enabled && c.provider === fix.provider && c.projectId === fix.projectId
      )
      if (switchedOff) {
        await toggleContent(instanceId, switchedOff.id, true)
        return
      }
      await installContent({
        instanceId,
        provider: fix.provider,
        projectId: fix.projectId,
        type: 'mod'
      })
      return
    }

    case 'enable-content': {
      if (!fix.contentId) return
      await toggleContent(instanceId, fix.contentId, true)
      return
    }

    case 'disable-content': {
      if (!fix.contentId) return
      await toggleContent(instanceId, fix.contentId, false)
      return
    }

    case 'remove-content': {
      if (!fix.contentId) return
      await removeContent(instanceId, fix.contentId)
      return
    }

    case 'update-content': {
      if (!fix.contentId || !fix.projectId || !fix.provider) return
      const instance = getInstance(instanceId)
      const item = instance.content.find((c) => c.id === fix.contentId)
      if (!item) return

      const candidate = await bestVersionFor(
        fix.provider,
        fix.projectId,
        instance.mcVersion,
        instance.loader,
        item.type
      )
      if (!candidate) {
        throw new Error(
          tr(
            `Für ${item.name} gibt es keine Version für Minecraft ${instance.mcVersion} (${instance.loader}).`,
            `There is no version of ${item.name} for Minecraft ${instance.mcVersion} (${instance.loader}).`
          )
        )
      }

      await installContent({
        instanceId,
        provider: fix.provider,
        projectId: fix.projectId,
        versionId: candidate.versionId,
        type: item.type
      })
      return
    }

    // The crash help: the version another mod needs, often an older one, so
    // it is held there like a pick made by hand.
    case 'install-version': {
      if (!fix.contentId || !fix.projectId || !fix.provider || !fix.versionId) return
      const item = getInstance(instanceId).content.find((c) => c.id === fix.contentId)
      if (!item) return
      await installContent({
        instanceId,
        provider: fix.provider,
        projectId: fix.projectId,
        versionId: fix.versionId,
        type: item.type,
        holdIfOlder: true
      })
      return
    }

    case 'change-loader': {
      if (!fix.loaderVersion) return
      // `applyFix` holds the content lock around this.
      setLoaderVersion(instanceId, fix.loaderVersion, { holdsContentLock: true })
      return
    }

    default:
      return
  }
}

/** Fixes every automatically resolvable issue in one go. */
export async function fixAll(instanceId: string, issues: CompatibilityIssue[]): Promise<number> {
  const fixable = issues.filter(isSafeAutoFix)
  let applied = 0

  // One lock for the whole batch, so the gap between two fixes is covered too.
  return withContentLock(instanceId, async () => {
    assertNotCopying(instanceId)
    for (const issue of fixable) {
      try {
        await applyFix(instanceId, issue.fix as NonNullable<CompatibilityIssue['fix']>)
        applied++
      } catch (err) {
        logger.warn(`Fix für "${issue.title}" fehlgeschlagen:`, err)
      }
    }
    return applied
  })
}

/* ------------------------------------------------------------------ *
 * Misc
 * ------------------------------------------------------------------ */

export function contentFilePath(instanceId: string, item: ContentItem): string {
  return contentPath(contentDir(instanceId, item.type), item.fileName)
}

// contentTypeFromFile() stood here and was never called. It claimed to derive
// a content type from a file name, but shaderpacks and datapacks are `.zip`
// just like resource packs, so it silently mislabelled both — a shaderpack
// would have landed in resourcepacks/ and never triggered the
// shader-without-loader check. The folder an item sits in is what actually
// decides its type, which is how syncContentWithDisk already does it.

export function instanceContentSize(instanceId: string): number {
  const instance = getInstance(instanceId)
  let total = 0
  for (const item of instance.content) {
    // `contentFilePath` can itself throw on a bad stored file name; kept
    // inside the loop's own try/catch so one broken record cannot abort the
    // size calculation for the whole instance.
    try {
      const file = contentFilePath(instanceId, item)
      if (!existsSync(file)) continue
      total += statSync(file).size
    } catch {
      // ignore
    }
  }
  return total
}
