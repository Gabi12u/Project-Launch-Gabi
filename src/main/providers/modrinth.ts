import type {
  ContentDependency,
  ContentType,
  LoaderId,
  ProjectDetails,
  ProjectVersion,
  SearchQuery,
  SearchResultItem
} from '@shared/types'
import { fetchJson, fetchJsonCached } from '../core/net'
import { log } from '../logger'
import { gameVersionMatches, sameVersionLine } from '../core/gameVersions'

const logger = log('modrinth')
const API = 'https://api.modrinth.com/v2'

/* ------------------------------------------------------------------ *
 * API shapes
 * ------------------------------------------------------------------ */

interface ModrinthSearchHit {
  project_id: string
  slug: string
  title: string
  description: string
  author: string
  categories: string[]
  display_categories?: string[]
  versions: string[]
  downloads: number
  follows: number
  icon_url?: string
  date_modified: string
  project_type: string
  license?: string
}

interface ModrinthSearchResponse {
  hits: ModrinthSearchHit[]
  offset: number
  limit: number
  total_hits: number
}

interface ModrinthProject {
  id: string
  slug: string
  title: string
  description: string
  body: string
  categories: string[]
  loaders: string[]
  game_versions: string[]
  downloads: number
  followers: number
  icon_url?: string
  project_type: string
  license?: { id: string; name: string }
  source_url?: string
  issues_url?: string
  discord_url?: string
  wiki_url?: string
  donation_urls?: { platform: string; url: string }[]
  gallery?: { url: string; title?: string; featured: boolean }[]
  team: string
}

interface ModrinthVersion {
  id: string
  project_id: string
  name: string
  version_number: string
  version_type: 'release' | 'beta' | 'alpha'
  game_versions: string[]
  loaders: string[]
  date_published: string
  changelog?: string
  downloads: number
  dependencies: {
    project_id?: string
    version_id?: string
    dependency_type: 'required' | 'optional' | 'incompatible' | 'embedded'
  }[]
  files: {
    url: string
    filename: string
    primary: boolean
    size: number
    hashes: { sha1?: string; sha512?: string }
  }[]
}

interface ModrinthTeamMember {
  user: { username: string }
  role: string
}

/* ------------------------------------------------------------------ *
 * Mapping helpers
 * ------------------------------------------------------------------ */

const PROJECT_TYPE: Record<ContentType | 'modpack', string> = {
  mod: 'mod',
  resourcepack: 'resourcepack',
  shaderpack: 'shader',
  datapack: 'datapack',
  modpack: 'modpack'
}

function toContentType(projectType: string): ContentType | 'modpack' {
  switch (projectType) {
    case 'resourcepack':
      return 'resourcepack'
    case 'shader':
      return 'shaderpack'
    case 'datapack':
      return 'datapack'
    case 'modpack':
      return 'modpack'
    default:
      return 'mod'
  }
}

const SORT_INDEX: Record<SearchQuery['sort'], string> = {
  relevance: 'relevance',
  downloads: 'downloads',
  follows: 'follows',
  updated: 'updated',
  newest: 'newest'
}

/** Undated entries sort last rather than jumping to the top as NaN would. */
function time(value?: string): number {
  const parsed = value ? Date.parse(value) : Number.NaN
  return Number.isNaN(parsed) ? 0 : parsed
}

function buildFacets(query: SearchQuery): string {
  const facets: string[][] = [[`project_type:${PROJECT_TYPE[query.type]}`]]

  if (query.gameVersion) facets.push([`versions:${query.gameVersion}`])

  // Resource packs and shaders are loader independent; filtering them by
  // loader would return nothing.
  if (query.loader && query.loader !== 'vanilla' && (query.type === 'mod' || query.type === 'modpack')) {
    // Quilt runs Fabric mods, so a project only tagged "fabric" must still
    // match. An inner array is an OR group in Modrinth's facet syntax.
    facets.push(
      query.loader === 'quilt' ? ['categories:quilt', 'categories:fabric'] : [`categories:${query.loader}`]
    )
  }

  for (const category of query.categories ?? []) {
    facets.push([`categories:${category}`])
  }

  return JSON.stringify(facets)
}

/**
 * `searchedAs` is the kind the search asked for. Modrinth lists many popular
 * data packs (VeinMiner, Terralith, Tectonic) as a mod too and names "mod" as
 * their type even in a data pack search, so "Installieren" in the data pack
 * tab put the mod into the mods folder with its dependencies and never asked
 * for a world. The search facet already guarantees the project has the kind
 * that was asked for.
 */
function mapHit(hit: ModrinthSearchHit, searchedAs?: ContentType | 'modpack'): SearchResultItem {
  const type = searchedAs ?? toContentType(hit.project_type)
  return {
    provider: 'modrinth',
    projectId: hit.project_id,
    slug: hit.slug,
    name: hit.title,
    summary: hit.description,
    author: hit.author,
    iconUrl: hit.icon_url,
    downloads: hit.downloads,
    follows: hit.follows,
    updatedAt: hit.date_modified,
    // Every array below is defaulted: these come straight off the API, and one
    // missing field used to throw out of the whole search rather than costing
    // this single entry its categories.
    categories: hit.display_categories ?? hit.categories ?? [],
    gameVersions: hit.versions ?? [],
    loaders: (hit.categories ?? []).filter((c) =>
      ['fabric', 'forge', 'neoforge', 'quilt'].includes(c)
    ),
    pageUrl: `https://modrinth.com/${hit.project_type}/${hit.slug}`,
    type
  }
}

export function mapVersion(version: ModrinthVersion): ProjectVersion | null {
  // Returning null drops just this version; reading the arrays unguarded threw
  // out of `getVersions` and made the entire project unopenable because one
  // legacy entry was missing a field.
  const files = Array.isArray(version.files) ? version.files : []
  const file = files.find((f) => f.primary) ?? files[0]
  if (!file) return null

  // Entries carrying only a `version_id` are kept, not dropped. Modrinth
  // allows pinning a dependency to one exact version without naming its
  // project, and filtering those away meant a genuinely required companion
  // mod was never installed and never even reported as missing. The project
  // id is filled in afterwards by `resolveVersionOnlyDependencies`.
  const dependencies: ContentDependency[] = (version.dependencies ?? [])
    .filter((d) => d.project_id || d.version_id)
    .map((d) => ({
      projectId: (d.project_id ?? '') as string,
      versionId: d.version_id ?? undefined,
      type: d.dependency_type
    }))

  return {
    provider: 'modrinth',
    versionId: version.id,
    projectId: version.project_id,
    name: version.name,
    versionNumber: version.version_number,
    releaseType: version.version_type,
    // Defaulted like `mapHit` above: one missing field used to throw out of
    // the whole search instead of costing just this one entry.
    gameVersions: version.game_versions ?? [],
    loaders: version.loaders ?? [],
    downloadUrl: file.url,
    fileName: file.filename,
    sha1: file.hashes?.sha1,
    sha512: file.hashes?.sha512,
    size: file.size,
    releasedAt: version.date_published,
    changelog: version.changelog,
    dependencies
  }
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export async function search(query: SearchQuery): Promise<{ items: SearchResultItem[]; total: number }> {
  const params = new URLSearchParams({
    query: query.query,
    facets: buildFacets(query),
    index: SORT_INDEX[query.sort],
    offset: String(query.offset),
    limit: String(query.limit)
  })

  const response = await fetchJson<ModrinthSearchResponse>(`${API}/search?${params.toString()}`)
  // Cast, not validated — a changed or partial body would otherwise throw on
  // `.map` and take the whole merged search down with it, instead of leaving
  // the other provider's results standing.
  const hits = Array.isArray(response.hits) ? response.hits : []
  return { items: hits.map((hit) => mapHit(hit, query.type)), total: response.total_hits ?? hits.length }
}

export async function getProject(projectId: string): Promise<ProjectDetails> {
  const project = await fetchJson<ModrinthProject>(`${API}/project/${projectId}`)

  let author = ''
  try {
    const team = await fetchJsonCached<ModrinthTeamMember[]>(
      `${API}/team/${project.team}/members`,
      `modrinth-team-${project.team}`,
      6 * 60 * 60 * 1000
    )
    author = team.find((m) => m.role === 'Owner')?.user.username ?? team[0]?.user.username ?? ''
  } catch {
    // author is cosmetic
  }

  const versions = await getVersions(projectId)

  return {
    provider: 'modrinth',
    projectId: project.id,
    slug: project.slug,
    name: project.title,
    summary: project.description,
    description: project.body,
    author,
    iconUrl: project.icon_url,
    downloads: project.downloads,
    follows: project.followers,
    categories: project.categories,
    gameVersions: project.game_versions,
    loaders: project.loaders,
    pageUrl: `https://modrinth.com/${project.project_type}/${project.slug}`,
    type: toContentType(project.project_type),
    gallery: (project.gallery ?? []).map((g) => ({ url: g.url, title: g.title })),
    license: project.license?.name ?? project.license?.id,
    sourceUrl: project.source_url,
    issuesUrl: project.issues_url,
    discordUrl: project.discord_url,
    wikiUrl: project.wiki_url,
    donationUrls: project.donation_urls,
    versions
  }
}

/**
 * Fills in the project id of dependencies that named only a version.
 *
 * One bulk request covers the whole batch, and it only runs when such an entry
 * actually occurs, which is rare. An optional dependency that cannot be
 * resolved is dropped. A required one stays with its empty project id, so
 * content.ts can still warn that it is missing instead of never hearing of it.
 */
async function resolveVersionOnlyDependencies(versions: ProjectVersion[]): Promise<void> {
  const missing = new Set<string>()
  for (const version of versions) {
    for (const dependency of version.dependencies) {
      if (!dependency.projectId && dependency.versionId) missing.add(dependency.versionId)
    }
  }
  if (missing.size === 0) return

  const byVersionId = new Map<string, string>()
  try {
    const ids = JSON.stringify([...missing])
    const fetched = await fetchJson<{ id?: string; project_id?: string }[]>(
      `${API}/versions?ids=${encodeURIComponent(ids)}`
    )
    if (Array.isArray(fetched)) {
      for (const entry of fetched) {
        if (entry?.id && entry.project_id) byVersionId.set(entry.id, entry.project_id)
      }
    }
  } catch (err) {
    logger.warn('Abhaengigkeiten mit reiner Versions-ID nicht aufloesbar:', err)
  }

  for (const version of versions) {
    version.dependencies = version.dependencies
      .map((dependency) => {
        if (dependency.projectId) return dependency
        const resolved = dependency.versionId ? byVersionId.get(dependency.versionId) : undefined
        if (resolved) return { ...dependency, projectId: resolved }
        if (dependency.type === 'required') return dependency
        return null
      })
      .filter((dependency): dependency is ContentDependency => dependency !== null)
  }
}

export async function getVersions(
  projectId: string,
  gameVersion?: string,
  loader?: LoaderId
): Promise<ProjectVersion[]> {
  const params = new URLSearchParams()
  if (gameVersion) params.set('game_versions', JSON.stringify([gameVersion]))
  if (loader && loader !== 'vanilla') params.set('loaders', JSON.stringify([loader]))

  const suffix = params.toString() ? `?${params.toString()}` : ''
  const versions = await fetchJson<ModrinthVersion[]>(`${API}/project/${projectId}/version${suffix}`)

  // Guarded like the sibling endpoints. Every version lookup runs through
  // here, so a 200 with an unexpected shape (an error object, an outage page)
  // threw straight out of the function instead of degrading to "no versions".
  if (!Array.isArray(versions)) {
    logger.warn(`Unerwartete Antwort fuer Versionen von ${projectId}`)
    return []
  }

  const mapped = versions
    .map(mapVersion)
    .filter((v): v is ProjectVersion => v !== null)
    .sort((a, b) => time(b.releasedAt) - time(a.releasedAt))

  await resolveVersionOnlyDependencies(mapped)
  return mapped
}

/**
 * Among a set of already loader-matching candidates, keeps only the ones that
 * declare Quilt itself when at least one does. Quilt also runs Fabric mods,
 * so both stay in `loaderOk`, but a native Quilt build should still win over
 * a Fabric-only one when both exist.
 */
function preferNativeQuilt(versions: ProjectVersion[], loader: LoaderId): ProjectVersion[] {
  if (loader !== 'quilt') return versions
  const native = versions.filter((v) => v.loaders.includes('quilt'))
  return native.length > 0 ? native : versions
}

/**
 * Picks the newest version that fits the instance. Falls back to a version
 * matching only the loader so a mod that lists `1.21` still resolves for
 * `1.21.1` when the author has not updated the metadata yet.
 */
export async function bestVersionFor(
  projectId: string,
  gameVersion: string,
  loader: LoaderId,
  type: ContentType = 'mod'
): Promise<ProjectVersion | null> {
  const all = await getVersions(projectId)

  // Only mods are tied to a mod loader. Resource packs list "minecraft",
  // shaders "iris" or "optifine" and data packs "datapack" as their loader,
  // so the filter found nothing for them in any modded instance, and
  // "Installieren" failed while updates never showed up.
  //
  // A data pack only takes the files published as one: a project that is a
  // mod and a data pack at once lists both, and the newest was often the
  // mod's jar, which then went into a world as a data pack.
  const loaderOk = (v: ProjectVersion): boolean =>
    type === 'datapack' ? v.loaders.length === 0 || v.loaders.includes('datapack') :
    type !== 'mod' ||
    loader === 'vanilla' ||
    v.loaders.length === 0 ||
    v.loaders.includes(loader) ||
    (loader === 'quilt' && v.loaders.includes('fabric'))

  const exact = preferNativeQuilt(
    all.filter((v) => v.gameVersions.includes(gameVersion) && loaderOk(v)),
    loader
  )
  if (exact.length > 0) {
    return exact.find((v) => v.releaseType === 'release') ?? exact[0]
  }

  // A release the project was not tagged for, but that is the same game for
  // it: a hotfix such as 1.20.1 for 1.20. Any 1.20.x used to count, so a
  // 1.20.1 instance got a 1.20.6 build that does not load there. Resource
  // packs and shaders rarely break between patch releases and keep the
  // wider rule.
  const close = (g: string): boolean =>
    type === 'resourcepack' || type === 'shaderpack' ? sameVersionLine(gameVersion, g) : gameVersionMatches(gameVersion, g)
  const nearby = preferNativeQuilt(
    all.filter((v) => loaderOk(v) && v.gameVersions.some(close)),
    loader
  )
  if (nearby.length > 0) return nearby.find((v) => v.releaseType === 'release') ?? nearby[0]

  return null
}

/**
 * When each of these versions was released, by version id. Asked in batches
 * of 100, the most one request carries. Versions the answer leaves out, or a
 * request that fails, are simply missing from the result.
 */
export async function releaseDates(versionIds: string[]): Promise<Map<string, string>> {
  const dates = new Map<string, string>()
  const ids = [...new Set(versionIds.filter(Boolean))]
  for (let i = 0; i < ids.length; i += 100) {
    try {
      const batch = JSON.stringify(ids.slice(i, i + 100))
      const fetched = await fetchJson<{ id?: string; date_published?: string }[]>(
        `${API}/versions?ids=${encodeURIComponent(batch)}`
      )
      if (!Array.isArray(fetched)) continue
      for (const entry of fetched) {
        if (entry?.id && entry.date_published) dates.set(entry.id, entry.date_published)
      }
    } catch (err) {
      logger.warn('Erscheinungsdaten von Versionen nicht abrufbar:', err)
    }
  }
  return dates
}

/**
 * Looks many files up by sha1 in one request per hundred.
 *
 * `found` maps a hash to its version, `answered` holds every hash Modrinth
 * actually gave an answer about: a hash in `answered` but not in `found` is
 * a file Modrinth does not know, one missing from both got no answer (a
 * failed batch, an odd reply) and must not be taken as unknown. Throws only
 * when not a single batch was answered.
 */
export async function lookupByHashes(
  hashes: string[],
  retries = 3
): Promise<{ found: Map<string, ProjectVersion>; answered: Set<string> }> {
  const found = new Map<string, ProjectVersion>()
  const answered = new Set<string>()
  const unique = [...new Set(hashes.map((h) => h.toLowerCase()))]
  let lastError: unknown = null
  for (let i = 0; i < unique.length; i += 100) {
    const batch = unique.slice(i, i + 100)
    try {
      const answer = await fetchJson<Record<string, ModrinthVersion>>(
        `${API}/version_files`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hashes: batch, algorithm: 'sha1' })
        },
        retries
      )
      if (!answer || typeof answer !== 'object' || Array.isArray(answer)) {
        throw new Error('Unerwartete Antwort bei der Sammelabfrage von Prüfsummen')
      }
      for (const hash of batch) answered.add(hash)
      for (const [hash, version] of Object.entries(answer)) {
        const mapped = version ? mapVersion(version) : null
        if (mapped) found.set(hash.toLowerCase(), mapped)
      }
    } catch (err) {
      lastError = err
      logger.warn('Sammelabfrage von Prüfsummen fehlgeschlagen:', err)
    }
  }
  if (answered.size === 0 && lastError) throw lastError
  return { found, answered }
}

/** Name, icon, summary and page of several projects, without the per-project team lookup. */
export async function projectBasics(
  ids: string[]
): Promise<Map<string, { name: string; summary?: string; iconUrl?: string; pageUrl: string }>> {
  const basics = new Map<string, { name: string; summary?: string; iconUrl?: string; pageUrl: string }>()
  const unique = [...new Set(ids.filter(Boolean))]
  for (let i = 0; i < unique.length; i += 100) {
    try {
      const batch = JSON.stringify(unique.slice(i, i + 100))
      const projects = await fetchJson<ModrinthProject[]>(`${API}/projects?ids=${encodeURIComponent(batch)}`)
      if (!Array.isArray(projects)) continue
      for (const project of projects) {
        if (!project?.id || typeof project.title !== 'string') continue
        basics.set(project.id, {
          name: project.title,
          summary: project.description,
          iconUrl: project.icon_url,
          pageUrl: `https://modrinth.com/${project.project_type}/${project.slug}`
        })
      }
    } catch (err) {
      logger.warn('Projektangaben nicht abrufbar:', err)
    }
  }
  return basics
}

/** Looks a file up by hash — used to identify manually added jars. */
export async function lookupByHash(sha1: string): Promise<ProjectVersion | null> {
  try {
    const version = await fetchJson<ModrinthVersion>(`${API}/version_file/${sha1}?algorithm=sha1`)
    return mapVersion(version)
  } catch {
    return null
  }
}

export async function getCategories(type: ContentType | 'modpack'): Promise<string[]> {
  try {
    const categories = await fetchJsonCached<{ name: string; project_type: string }[]>(
      `${API}/tag/category`,
      'modrinth-categories',
      24 * 60 * 60 * 1000,
      Array.isArray
    )
    const wanted = PROJECT_TYPE[type]
    return categories
      .filter((c) => c.project_type === wanted)
      .map((c) => c.name)
      .filter((name) => !['fabric', 'forge', 'neoforge', 'quilt'].includes(name))
  } catch (err) {
    logger.warn('Kategorien konnten nicht geladen werden:', err)
    return []
  }
}
