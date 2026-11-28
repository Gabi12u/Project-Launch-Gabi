import { useSyncExternalStore } from 'react'
import type { AppNotification } from '@shared/ipc'
import { DEFAULT_LAUNCHER_SETTINGS } from '@shared/defaults'
import type {
  Account,
  CompatibilityReport,
  InstanceSummary,
  LauncherSettings,
  LaunchStatus,
  RecordingState,
  TaskProgress
} from '@shared/types'
import { tr } from '@shared/i18n'

/* ------------------------------------------------------------------ *
 * A minimal external store. React subscribes through useSyncExternalStore,
 * so no state library is needed for an app of this size.
 * ------------------------------------------------------------------ */

export interface AppState {
  route: string
  ready: boolean
  settings: LauncherSettings
  instances: InstanceSummary[]
  accounts: Account[]
  tasks: TaskProgress[]
  launchStatus: Record<string, LaunchStatus>
  toasts: LocalToast[]
  maximized: boolean
  /** Set while the modal for creating an instance is open. */
  createOpen: boolean
  /** Set while the Ctrl+K command palette is open. */
  paletteOpen: boolean
  /**
   * Set to request the account modal from outside the sidebar, e.g. from a
   * toast action. The sidebar owns the actual dialog and watches this flag.
   */
  accountModalOpen: boolean
  /**
   * Populated when a launch was stopped by compatibility problems, or right
   * after the mod loader refused to start and said why (`afterCrash`).
   */
  compatGate: {
    instanceId: string
    instanceName: string
    report: CompatibilityReport
    afterCrash?: { loader: string }
  } | null
  /** Populated when a launch is paused to ask about outdated mods first. */
  modUpdateGate: { instanceId: string; instanceName: string; count: number } | null
  /** Instances whose launch is currently being prepared in the UI. */
  starting: string[]
  /** What the screen recorder is doing, for the indicator in the title bar. */
  recording: RecordingState
  /**
   * Version of a downloaded update waiting for a restart, else null.
   *
   * Global rather than local to the settings view, because the point is to be
   * visible from anywhere: the one toast announcing it disappears after a few
   * seconds, and someone who leaves the launcher running in the background
   * never saw it again.
   */
  updateReady: string | null
}

const initial: AppState = {
  route: '/home',
  ready: false,
  settings: { ...DEFAULT_LAUNCHER_SETTINGS },
  instances: [],
  accounts: [],
  tasks: [],
  launchStatus: {},
  toasts: [],
  maximized: false,
  createOpen: false,
  paletteOpen: false,
  accountModalOpen: false,
  compatGate: null,
  modUpdateGate: null,
  starting: [],
  recording: { active: false, instanceId: null, startedAt: null, bytes: 0 },
  updateReady: null
}

let state: AppState = initial
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

export function getState(): AppState {
  return state
}

export function setState(patch: Partial<AppState> | ((current: AppState) => Partial<AppState>)): void {
  const next = typeof patch === 'function' ? patch(state) : patch
  state = { ...state, ...next }
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Subscribes to the whole store; the state object is replaced on every write. */
export function useStore(): AppState {
  return useSyncExternalStore(subscribe, getState, getState)
}

/* ------------------------------------------------------------------ *
 * Routing
 * ------------------------------------------------------------------ */

/**
 * Lets a view intercept navigate() while it holds unsaved edits. Only one
 * guard can be active at a time, since only one view can be the reason
 * navigation is blocked right now. The guard receives the target route and
 * returns true to let the navigation through, or false to block it, in
 * which case the target is remembered so the blocking view can send the
 * user there once it has resolved things, via `proceedPendingNavigation()`.
 *
 * This is what makes navigate() the single choke point every route change
 * goes through, including a route pushed from the main process, the sidebar,
 * the command palette or any plain link, so a view no longer has to guard
 * one button by hand while every other way out quietly discards its edits.
 */
type NavigationGuard = (target: string) => boolean

let navigationGuard: NavigationGuard | null = null
let pendingRoute: string | null = null

export function setNavigationGuard(guard: NavigationGuard | null): void {
  navigationGuard = guard
  if (!guard) pendingRoute = null
}

/**
 * Sends the user to the route a guard most recently blocked, if any,
 * bypassing the guard itself. Used once the blocking view has resolved
 * whatever caused it to block (e.g. the user chose to discard unsaved
 * changes), since calling `navigate()` again at that point would still find
 * the same guard registered and be blocked a second time.
 */
export function proceedPendingNavigation(): void {
  const target = pendingRoute
  pendingRoute = null
  if (target === null) return
  navigationGuard = null
  navigate(target)
}

export function navigate(route: string): void {
  if (state.route === route) return
  if (navigationGuard && !navigationGuard(route)) {
    pendingRoute = route
    return
  }
  setState({ route })
  // Views scroll independently; a fresh route should start at the top.
  requestAnimationFrame(() => {
    document.querySelector('.view')?.scrollTo({ top: 0 })
  })
}

export interface ParsedRoute {
  section: string
  param?: string
  query: URLSearchParams
}

export function parseRoute(route: string): ParsedRoute {
  const [path, search = ''] = route.split('?')
  const segments = path.split('/').filter(Boolean)
  return {
    section: segments[0] ?? 'home',
    param: segments[1],
    query: new URLSearchParams(search)
  }
}

/* ------------------------------------------------------------------ *
 * Toasts
 * ------------------------------------------------------------------ */

export interface ToastAction {
  label: string
  primary?: boolean
  onClick: () => void
}

/**
 * A toast with buttons, for the rare case that needs a real answer rather
 * than a click-through link. Renderer-only: `onClick` is a closure and could
 * never survive the IPC boundary, which is why this lives beside `toast()`
 * instead of on `AppNotification` itself.
 */
export interface LocalToast extends AppNotification {
  actions?: ToastAction[]
}

let toastCounter = 0

/**
 * While the pointer or the keyboard focus rests on the toasts, none of them
 * times out. A longer message vanished under the pointer mid sentence.
 */
let toastsHeld = false

export function holdToasts(held: boolean): void {
  toastsHeld = held
}

function dismissLater(id: string, timeout: number): void {
  setTimeout(function attempt() {
    if (toastsHeld) setTimeout(attempt, 1500)
    else dismissToast(id)
  }, timeout)
}

/**
 * Appends a toast, keeping at most 4, but never evicting one that is still
 * waiting on an answer (one with `actions`). Without this, a card asking a
 * real question could be pushed out by four ordinary notifications arriving
 * around the same time, disappearing before anyone had a chance to answer
 * it, with no error and nothing to show it ever happened.
 */
function appendToast(current: LocalToast[], item: LocalToast): LocalToast[] {
  const withNew = [...current, item]
  if (withNew.length <= 4) return withNew

  // Pinned: a card waiting on an answer, and one the sender asked to stay
  // (timeout 0), such as a crash or a restore that needs attention.
  const isPinned = (t: LocalToast): boolean => Boolean(t.actions && t.actions.length > 0) || t.timeout === 0
  const pinned = withNew.filter(isPinned)
  const plain = withNew.filter((t) => !isPinned(t))
  const room = 4 - pinned.length
  // `slice(-0)` behaves like `slice(0)` in JS (returns everything), so a
  // room of exactly 0 has to be handled separately rather than falling
  // through to a negative-index slice.
  const keptPlain = room > 0 ? plain.slice(-room) : []
  const keepIds = new Set([...pinned, ...keptPlain].map((t) => t.id))
  // Filtered from `withNew` rather than concatenated, so the original
  // arrival order is preserved instead of moving every pinned card to front.
  return withNew.filter((t) => keepIds.has(t.id))
}

export function toast(
  kind: AppNotification['kind'],
  title: string,
  message?: string,
  timeout = kind === 'error' ? 12000 : 5200
): void {
  const item: AppNotification = { id: `t${++toastCounter}`, kind, title, message, timeout }
  setState((current) => ({ toasts: appendToast(current.toasts, item) }))

  if (timeout > 0) dismissLater(item.id, timeout)
}

/** Like `toast()`, but with one or two buttons instead of a dismiss-only card. */
export function promptToast(
  kind: AppNotification['kind'],
  title: string,
  message: string,
  actions: ToastAction[],
  timeout = 60000
): void {
  const item: LocalToast = { id: `t${++toastCounter}`, kind, title, message, timeout, actions }
  setState((current) => ({ toasts: appendToast(current.toasts, item) }))

  if (timeout > 0) dismissLater(item.id, timeout)
}

export function pushNotification(notification: AppNotification): void {
  setState((current) => ({ toasts: appendToast(current.toasts, notification) }))
  // Errors stay longer: they usually say what to do next, and 6.5 seconds
  // were gone before most people had read them.
  const timeout = notification.timeout ?? (notification.kind === 'error' ? 12000 : 6500)
  if (timeout > 0) dismissLater(notification.id, timeout)
}

export function dismissToast(id: string): void {
  // The last one gone: nothing is under the pointer any more, and a hold
  // left over from a card removed beneath it would keep the next ones forever.
  if (getState().toasts.every((t) => t.id === id)) toastsHeld = false
  setState((current) => ({ toasts: current.toasts.filter((t) => t.id !== id) }))
}

/** Reports a rejected IPC call without every call site repeating the try/catch. */
/**
 * A cancel the user asked for, as it arrives from the main process: the
 * task's own message, with Electron's "Error invoking remote method ...:"
 * prefix in front.
 */
const CANCELLED = /(^|: )(Vorgang abgebrochen|Task cancelled)$/

export function toastError(error: unknown, fallback = tr('Es ist ein Fehler aufgetreten', 'An error occurred')): void {
  const message = error instanceof Error ? error.message : String(error)
  // Shown as a red "failed" message for twelve seconds, as if something had
  // gone wrong.
  if (CANCELLED.test(message)) {
    toast('info', tr('Abgebrochen', 'Cancelled'), undefined, 4000)
    return
  }
  toast('error', fallback, message, 12000)
}

/* ------------------------------------------------------------------ *
 * Data refreshers
 * ------------------------------------------------------------------ */

// Coalesced: while one request runs, any number of further calls collapse
// into a single follow-up. An "Update all" or an import sends a burst of
// change events, and each used to fetch the whole list again. A caller that
// arrives mid-request still waits for the follow-up, so it sees its own change.
let instancesInFlight: Promise<void> | null = null
let instancesAgain = false

export function refreshInstances(): Promise<void> {
  if (instancesInFlight) {
    instancesAgain = true
    return instancesInFlight
  }
  const run = (async () => {
    do {
      instancesAgain = false
      try {
        setState({ instances: await window.gabi.instances.list() })
      } catch (err) {
        // A caller that arrived meanwhile still gets its own attempt.
        toastError(err, tr('Instanzen konnten nicht geladen werden', 'Instances could not be loaded'))
      }
    } while (instancesAgain)
  })()
  instancesInFlight = run
  // Cleared only once settled, and only if it is still this run: clearing
  // inside the body could happen before the assignment above.
  void run.finally(() => {
    if (instancesInFlight === run) instancesInFlight = null
  })
  return run
}

export async function refreshAccounts(): Promise<void> {
  try {
    setState({ accounts: await window.gabi.accounts.list() })
  } catch (err) {
    toastError(err, tr('Accounts konnten nicht geladen werden', 'Accounts could not be loaded'))
  }
}

export async function refreshSettings(): Promise<LauncherSettings> {
  const settings = await window.gabi.settings.get()
  setState({ settings })
  applyTheme(settings)
  return settings
}

/**
 * Saves settings and reports whether it worked.
 *
 * Deliberately does not throw: nearly every caller is a toggle that fires this
 * and forgets it, and a rejection there would surface as an unhandled promise.
 * But swallowing the failure entirely was worse — callers that awaited it read
 * the absence of an exception as success, so a refused save still produced a
 * success message. The boolean lets those few callers tell the difference.
 */
export async function saveSettings(patch: Partial<LauncherSettings>): Promise<boolean> {
  try {
    const settings = await window.gabi.settings.set(patch)
    setState({ settings })
    applyTheme(settings)
    return true
  } catch (err) {
    toastError(err, tr('Einstellung konnte nicht gespeichert werden', 'Setting could not be saved'))
    return false
  }
}

/** Writes theme, accent and motion preference onto the document root. */
export function applyTheme(settings: LauncherSettings): void {
  const root = document.documentElement
  root.dataset.theme = settings.theme
  root.dataset.motion = settings.reduceMotion ? 'reduced' : 'full'

  const accent = settings.accentColor || '#7c5cff'
  const accent2 = shiftHue(accent, 28)
  root.style.setProperty('--accent', accent)
  root.style.setProperty('--accent-2', accent2)
  // Text on the accent was always white: 1.3:1 on yellow or orange, and
  // below 4.5:1 even on the default purple. Buttons and badges with text now
  // take a fill and a text colour worked out for the chosen accent.
  const fill = readableFill(accent, accent2)
  root.style.setProperty('--accent-fill', fill.from)
  root.style.setProperty('--accent-fill-2', fill.to)
  root.style.setProperty('--on-accent', fill.text)
  // Links and accent badges stayed purple whatever accent was chosen.
  root.style.setProperty('--text-accent', readableAccentText(accent))
  root.style.setProperty('--accent-soft', withAlpha(accent, 0.16))
  root.style.setProperty('--accent-line', withAlpha(accent, 0.42))
  root.style.setProperty('--accent-glow', withAlpha(accent, 0.55))
}

/* ------------------------------------------------------------------ *
 * Colour helpers
 * ------------------------------------------------------------------ */

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const value = parseInt(full, 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

type Rgb = [number, number, number]
const WHITE: Rgb = [255, 255, 255]
const BLACK: Rgb = [0, 0, 0]
/** Dark text on light accents, the same tone as the app background. */
const TEXT_ON_LIGHT = '#10111a'
/**
 * A card as accent text sits on it: the dark themes all land close to this
 * once their translucent surfaces are laid over the background.
 */
const CARD = '#1a1b23'
/** WCAG's 4.5:1 for normal text, with a little room for rounding. */
const MIN_CONTRAST = 4.55

function mixHex(hex: string, toward: Rgb, amount: number): string {
  const rgb = hexToRgb(hex)
  return `#${rgb.map((c, i) => Math.round(c + (toward[i] - c) * amount).toString(16).padStart(2, '0')).join('')}`
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((value) => {
    const c = value / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/**
 * The gradient and the text colour for text on the accent, readable at
 * 4.5:1 on both ends of the gradient. White stays wherever a little black
 * in the fill is enough (purple, blue, magenta); lighter accents get dark
 * text instead, which keeps them their own colour rather than turning them
 * muddy.
 */
function readableFill(from: string, to: string): { from: string; to: string; text: string } {
  const fits = (text: string, a: string, b: string): boolean => contrast(text, a) >= MIN_CONTRAST && contrast(text, b) >= MIN_CONTRAST
  for (let step = 0; step <= 20; step++) {
    const a = mixHex(from, BLACK, step / 100)
    const b = mixHex(to, BLACK, step / 100)
    if (fits('#ffffff', a, b)) return { from: a, to: b, text: '#ffffff' }
  }
  for (let step = 0; step <= 100; step++) {
    const a = mixHex(from, WHITE, step / 100)
    const b = mixHex(to, WHITE, step / 100)
    if (fits(TEXT_ON_LIGHT, a, b)) return { from: a, to: b, text: TEXT_ON_LIGHT }
  }
  return { from, to, text: TEXT_ON_LIGHT }
}

/**
 * The accent as text on the dark cards, lightened just enough to read at
 * 4.5:1, also on an accent badge, whose tinted background is a little
 * lighter than the card.
 */
function readableAccentText(accent: string): string {
  const badge = mixHex(CARD, hexToRgb(accent) as Rgb, 0.16)
  for (let step = 0; step <= 100; step++) {
    const text = mixHex(accent, WHITE, step / 100)
    if (contrast(text, badge) >= MIN_CONTRAST + 0.05) return text
  }
  return '#ffffff'
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Derives the secondary accent so gradients stay in the same colour family. */
function shiftHue(hex: string, degrees: number): string {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min

  let h = 0
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))

  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }

  h = (h + degrees) % 360

  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2

  let rgb: [number, number, number]
  if (h < 60) rgb = [c, x, 0]
  else if (h < 120) rgb = [x, c, 0]
  else if (h < 180) rgb = [0, c, x]
  else if (h < 240) rgb = [0, x, c]
  else if (h < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]

  const toHex = (v: number): string =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')

  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`
}
