import { BrowserWindow, app, dialog, nativeTheme, screen, shell } from 'electron'
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { EVENTS } from '@shared/ipc'
import { initLogger, log } from './logger'
import { ensureRootLayout, paths } from './paths'
import { getSettings, isSettingsUnreadable, saveSettings, takeInstanceBehaviourMigration } from './store'
import { getLanguage, setLanguage, tr } from '@shared/i18n'
import { emit, navigate, notify, setMainWindow, getMainWindow} from './events'
import { registerIpc } from './ipc'
import { launchInstance } from './core/launch'
import { failedRestoreRecoveries, recoverInterruptedRestores } from './core/backups'
import { adoptRunningFromDisk, onAdoptedEnded, ownRunningCount, pruneAdopted, runningCount, startingCount } from './core/running'
import { watchSleep } from './core/sleep'
import { cleanTempFiles, restoreParkedRepairFiles } from './core/repair'
import { cancelTask, listTasks } from './tasks'
import { sweepStagingDirs } from './core/java'
import { loadInstances, migrateInstanceLaunchBehaviour, recordSession, tryGetInstance } from './core/instances'
import { UpdateCheckOfflineError, checkUpdates } from './core/content'
import { parseDeepLink, parseLaunchArgs, registerProtocol } from './core/shortcuts'
import { appIconPng, integrateLinuxDesktop } from './core/linuxDesktop'
import { announceUpdate, disposeUpdater, initUpdater } from './core/updater'
import { refreshBeta } from './core/beta'
import {
  disposeRecording,
  flushRecording,
  getRecordingState,
  initRecording,
  isFinalisingRecording
} from './core/recording'
import { reportError, sendPendingReports } from './core/reports'
import { quitAborted, showLauncherWindow } from './gameLogWindow'

/** `app.isPackaged` is the only reliable dev/production signal in Electron. */
const isDev = !app.isPackaged

initLogger(isDev ? 'debug' : 'info')
const logger = log('app')

/**
 * An instance the app was asked to launch, and where that request came from.
 *
 * A desktop shortcut this app itself created (`--launch=<slug>`) is trusted
 * without asking, exactly as clicking "Spielen" in the launcher is. A
 * `launchgabi://launch/<id>` link can come from any website, so that origin
 * asks for a confirmation before the instance actually starts.
 */
interface PendingLaunch {
  instanceId: string
  origin: 'shortcut' | 'link'
}

/**
 * Instances the app was asked to launch through a shortcut or deep link,
 * oldest first.
 *
 * A single slot here meant a second shortcut or link arriving before the
 * renderer was ready silently overwrote the first, which then never
 * launched at all. A queue keeps every one of them and drains them in the
 * order they arrived.
 */
let pendingLaunches: PendingLaunch[] = []

/**
 * Deep links that arrived before there was a window to send them to,
 * oldest first.
 *
 * `navigate` drops silently when no window exists, and that is reachable in
 * normal use: on macOS a `launchgabi://` URL can start the app cold via
 * `open-url`, and closing the last window there keeps the app alive, so more
 * than one link can arrive with nothing to receive them. Same reasoning as
 * `pendingLaunches`: a single slot let a second link overwrite the first.
 */
let pendingRoutes: string[] = []

/**
 * False until the renderer has had time to subscribe to main-process events.
 *
 * A window object exists the instant `createWindow` returns, long before the
 * page inside it has loaded and attached its listeners. Startup arguments are
 * handled on the very next line, so a shortcut or a `launchgabi://` link that
 * started the launcher cold was acted on against a window that was not
 * listening yet: the navigation went nowhere and the launch progress never
 * reached the interface, leaving the user looking at the home screen while
 * Minecraft started behind it. Anything aimed at the renderer waits for this.
 */
let bootSettled = false

/** Set once a pending recording has been given its chance to finish. */
let quitFlushed = false
let quitDisposed = false

/** True once the renderer can be expected to receive what it is sent. */
function rendererReachable(): boolean {
  return bootSettled && getMainWindow() !== null
}

/** Delivers a route now, or queues it until the renderer can receive it. */
function routeOrQueue(target: string): void {
  if (rendererReachable()) {
    navigate(target)
    return
  }
  pendingRoutes.push(target)
  logger.info(`Deep Link ${target} vorgemerkt, die Oberfläche ist noch nicht bereit`)
}

/** Delivers every queued route in the order it arrived. */
function consumePendingRoute(): void {
  if (!rendererReachable()) return
  while (pendingRoutes.length > 0) {
    // Shifted out before navigating: `navigate` is synchronous here, but
    // leaving the entry in place until afterwards would let a re-entrant
    // call (unlikely, but cheap to rule out) deliver it twice.
    const target = pendingRoutes.shift() as string
    navigate(target)
  }
}

/**
 * Asks the next start to run without graphics acceleration, see
 * `reloadAfterFailure`. Declared above the `bootstrap()` call below, which
 * runs while this module is still loading: further down, reading it there
 * failed before it existed, and the promised safe start never happened.
 */
const SAFE_GRAPHICS_MARKER = 'graphics-safe-mode-once'

/* ------------------------------------------------------------------ *
 * Single instance
 * ------------------------------------------------------------------ */

const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  // A second start just hands its arguments to the running instance.
  logger.info('Bereits laufende Instanz gefunden, beende diesen Start')
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    // The main window, not just any: the live-log window may be the first.
    const win = getMainWindow() ?? BrowserWindow.getAllWindows()[0]
    if (win) {
      if (win.isMinimized()) win.restore()
      if (!win.isVisible()) win.show()
      win.focus()
    }
    handleStartupArgs(argv)
  })

  bootstrap()
}

/* ------------------------------------------------------------------ *
 * Window
 * ------------------------------------------------------------------ */

/** The size the layout is made for, and the smallest it is tested at. */
const WINDOW_SIZE = { width: 1360, height: 860 }
const WINDOW_MIN = { width: 1040, height: 660 }

/**
 * The minimum size, never larger than the space a display has. With Windows
 * scaling at 125 % or 150 % that space shrinks in the units windows are
 * measured in: on 1366x768 at 125 % it is about 1093x582. A fixed minimum of
 * 1040x660 then won over the smaller start size Electron picks, and the
 * window hung over the screen edge with the close button outside.
 */
function minimumFor(area: Electron.Rectangle): { width: number; height: number } {
  return { width: Math.min(WINDOW_MIN.width, area.width), height: Math.min(WINDOW_MIN.height, area.height) }
}

function createWindow(): BrowserWindow {
  const area = screen.getPrimaryDisplay().workArea
  const minimum = minimumFor(area)
  const window = new BrowserWindow({
    width: Math.min(WINDOW_SIZE.width, area.width),
    height: Math.min(WINDOW_SIZE.height, area.height),
    minWidth: minimum.width,
    minHeight: minimum.height,
    show: false,
    frame: false,
    backgroundColor: '#0a0b12',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    autoHideMenuBar: true,
    // Windows and macOS take the icon from the installed app. On Linux the
    // window brings its own, or the panel shows a generic one.
    ...(process.platform === 'linux' ? { icon: appIconPng() ?? undefined } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // The preload only touches `contextBridge` and `ipcRenderer`, so nothing
      // here needs the unsandboxed Node access that turning this off buys —
      // it would only widen the blast radius of a renderer-side compromise.
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      // The renderer loads mod icons straight from Modrinth/CurseForge CDNs.
      webSecurity: true,
      // Chromium throttles timers and rendering in a window the user cannot
      // see, and this window is behind a fullscreen game for the entire length
      // of every recording. The capture, the encoder's slice timer and the
      // handover to the main process all live in that renderer, so the default
      // turned exactly the case this feature exists for into the slowest one.
      backgroundThrottling: false,
      additionalArguments: [`--gabi-lang=${getLanguage()}`]
    }
  })

  setMainWindow(window)

  // Moved to another display, or the scaling changed while open: the minimum
  // follows the display the window is on now.
  const refitMinimum = (): void => {
    if (window.isDestroyed()) return
    const next = minimumFor(screen.getDisplayMatching(window.getBounds()).workArea)
    const [width, height] = window.getMinimumSize()
    if (width !== next.width || height !== next.height) window.setMinimumSize(next.width, next.height)
  }
  window.on('moved', refitMinimum)
  screen.on('display-metrics-changed', refitMinimum)
  window.on('closed', () => screen.removeListener('display-metrics-changed', refitMinimum))

  window.on('ready-to-show', () => {
    // Minimized into the taskbar rather than never shown: a window that was
    // never shown has no taskbar entry, and the launcher was then only
    // reachable by starting it a second time.
    if (getSettings().startMinimized) window.minimize()
    else window.show()
    // A window can also appear long after startup, for instance when the dock
    // icon is clicked on macOS. Any deep link waiting since then is delivered
    // here rather than only by the one-shot timer during boot.
    consumePendingRoute()
    // Same for a launch waiting on a window. On macOS the app stays alive with
    // no window at all, so a shortcut can arrive with nothing to show it.
    void consumePendingLaunch()
  })

  const pushWindowState = (): void => emit(EVENTS.windowState, { maximized: window.isMaximized() })
  window.on('maximize', pushWindowState)
  window.on('unmaximize', pushWindowState)

  // The close button used to always quit the whole app, so a running game
  // ended up quitting with it, since Minecraft is a child of this process.
  // While a game runs or starts, closing hides the launcher instead, the same
  // hide it already does the moment a game starts, and `handleWindowRestore`
  // (launch.ts) brings it back once the last one ends. That holds for every
  // "Beim Spielstart" choice: "close" is shown as "Launcher minimieren", and
  // treating it as "quit along with the game" killed the game unsaved.
  window.on('close', (event) => {
    // A launch still preparing (no process yet) is just as much a reason to
    // keep it alive as one already running: quitting now would cut a download
    // or a Java install off mid way with nothing left to finish it.
    // Only games this session started count. One left over from before a
    // restart has no exit handler here, so nothing ever brought the hidden
    // launcher back, and it went on running invisibly. Quitting does not
    // touch that game; it is adopted again on the next start.
    if (ownRunningCount() > 0 || startingCount() > 0) {
      event.preventDefault()
      window.hide()
      quitAborted()
      return
    }
    // A repair, an import, a backup or a download still running was cut off
    // without a word. A repair in particular leaves a mod set aside under
    // another name until it is done.
    if (quitConfirmed) return
    const busy = listTasks().filter((task) => task.state === 'running')
    if (busy.length === 0) return
    event.preventDefault()
    quitAborted()
    void dialog
      .showMessageBox(window, {
        type: 'warning',
        buttons: [tr('Trotzdem beenden', 'Quit anyway'), tr('Weiterlaufen lassen', 'Keep running')],
        defaultId: 1,
        cancelId: 1,
        title: tr('Es läuft noch etwas', 'Something is still running'),
        message:
          busy.length === 1
            ? tr(`„${busy[0].title}“ läuft noch.`, `"${busy[0].title}" is still running.`)
            : tr(`${busy.length} Aufgaben laufen noch, etwa „${busy[0].title}“.`, `${busy.length} tasks are still running, for example "${busy[0].title}".`),
        detail: tr(
          'Beim Beenden werden sie abgebrochen. Was sie schon geändert haben, wird dabei so weit wie möglich zurückgenommen.',
          'Quitting cancels them. Whatever they already changed is undone as far as possible.'
        )
      })
      .then(async ({ response }) => {
        if (response !== 0 || window.isDestroyed()) return
        quitConfirmed = true
        // Cancelled first, so their own clean-up (a repair putting a mod
        // back) gets a moment to run before the process ends.
        for (const task of busy) cancelTask(task.id)
        const until = Date.now() + 5000
        while (Date.now() < until && listTasks().some((task) => task.state === 'running')) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
        if (!window.isDestroyed()) window.close()
      })
  })

  window.on('closed', () => setMainWindow(null))

  // The window keeps the preload API, so it must never leave its own page:
  // anything else would hand that API to whatever loaded instead.
  window.webContents.on('will-navigate', (event, url) => {
    try {
      const target = new URL(url)
      const current = new URL(window.webContents.getURL())
      const samePage =
        target.protocol === 'file:'
          ? current.protocol === 'file:' && target.pathname === current.pathname
          : target.origin === current.origin
      if (samePage) return
    } catch {
      // unparsable target: refuse below
    }
    event.preventDefault()
  })

  // External links never open inside the app window.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      // A machine with no default browser association rejects this, and an
      // unhandled rejection here would take the launcher down over a link click.
      void shell.openExternal(url).catch((err: unknown) => {
        logger.error(`Link konnte nicht geöffnet werden (${url}):`, err)
      })
    }
    return { action: 'deny' }
  })

  const failedToLoad = (err: unknown): void => {
    // A missing or quarantined renderer bundle would otherwise reject silently
    // and leave the user with an invisible window and nothing in the log.
    logger.error('Oberfläche konnte nicht geladen werden:', err)
    dialog.showErrorBox(
      tr('Launch Gabi konnte nicht starten', 'Launch Gabi could not start'),
      tr('Die Programmoberfläche konnte nicht geladen werden. Eine Neuinstallation behebt das in der Regel.', 'The program interface could not be loaded. Reinstalling usually fixes this.')
    )
    // The window was never shown, so nothing closes it: the process stayed
    // alive invisibly, held the single-instance lock, and every new start
    // only produced an empty window.
    app.quit()
  }

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    void window.loadURL(process.env['ELECTRON_RENDERER_URL']).catch(failedToLoad)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html')).catch(failedToLoad)
  }

  // F12 opens the devtools in development; Ctrl+R reloads the renderer.
  window.webContents.on('before-input-event', (_event, input) => {
    if (input.type !== 'keyDown') return
    if (input.key === 'F12' && isDev) window.webContents.toggleDevTools()
    if ((input.control || input.meta) && input.key.toLowerCase() === 'r' && isDev) {
      window.webContents.reload()
    }
  })

  // A hang is different from a crash: the process is still there, just not
  // pumping its event loop, so 'render-process-gone' (registered on `app`
  // below, where its typings actually live) never fires for this case. Given
  // long enough, a forced reload beats leaving the user stuck with an
  // unusable window.
  let unresponsiveTimer: NodeJS.Timeout | null = null
  window.on('unresponsive', () => {
    logger.warn('Oberfläche reagiert nicht mehr')
    unresponsiveTimer ??= setTimeout(() => {
      unresponsiveTimer = null
      if (window.isDestroyed()) return
      logger.error('Oberfläche reagiert seit 10s nicht, lade neu')
      reportError('renderer:unresponsive', new Error('webContents unresponsive for 10s'))
      reloadAfterFailure(window.webContents)
    }, 10_000)
  })
  window.on('responsive', () => {
    if (unresponsiveTimer) {
      clearTimeout(unresponsiveTimer)
      unresponsiveTimer = null
      logger.info('Oberfläche reagiert wieder')
    }
  })

  return window
}

/* ------------------------------------------------------------------ *
 * Startup
 * ------------------------------------------------------------------ */

/** Recent reloads after a crash or hang, see `reloadAfterFailure`. */
const recentReloads: number[] = []
/** Set once the user confirmed quitting with tasks still running. */
let quitConfirmed = false

/**
 * Reloads the interface after a crash or a hang, but not endlessly. One that
 * crashes on every load (a graphics driver, a damaged GPU cache) reloaded
 * without end: a flickering window and a fresh error report each time. After
 * three in a minute it stops, says so, and asks the next start to run
 * without graphics acceleration, the usual way out.
 */
function reloadAfterFailure(contents: Electron.WebContents): void {
  const now = Date.now()
  while (recentReloads.length > 0 && now - recentReloads[0] > 60_000) recentReloads.shift()
  if (recentReloads.length >= 3) {
    logger.error('Oberfläche stürzt wiederholt ab, kein weiteres Neuladen')
    try {
      writeFileSync(join(app.getPath('userData'), SAFE_GRAPHICS_MARKER), '', 'utf8')
    } catch (err) {
      logger.warn('Markierung für den sicheren Grafikmodus nicht geschrieben:', err)
    }
    dialog.showErrorBox(
      tr('Die Oberfläche stürzt immer wieder ab', 'The interface keeps crashing'),
      tr(
        'Launch Gabi hört auf, sie neu zu laden. Schließe den Launcher und starte ihn neu, er startet dann einmal ohne Grafikbeschleunigung. Laufende Spiele sind davon nicht betroffen.',
        'Launch Gabi stops reloading it. Close the launcher and start it again, it then starts once without graphics acceleration. Running games are not affected.'
      )
    )
    return
  }
  recentReloads.push(now)
  if (!contents.isDestroyed()) contents.reload()
}

function bootstrap(): void {
  // Asked for by `reloadAfterFailure` after repeated crashes. Only works
  // before the app is ready, and only once, so a fixed driver gets the
  // acceleration back on the start after.
  try {
    const marker = join(app.getPath('userData'), SAFE_GRAPHICS_MARKER)
    if (existsSync(marker)) {
      rmSync(marker, { force: true })
      app.disableHardwareAcceleration()
      logger.warn('Start ohne Grafikbeschleunigung nach wiederholten Abstürzen der Oberfläche')
    }
  } catch (err) {
    logger.warn('Markierung für den sicheren Grafikmodus nicht lesbar:', err)
  }

  // Without these, any stray rejection or throw anywhere in the main process
  // terminates the launcher outright — taking every running download and the
  // window with it. Logging and carrying on is nearly always the better trade
  // for a desktop app the user has work open in.
  process.on('uncaughtException', (err) => {
    logger.error('Unbehandelter Fehler im Hauptprozess:', err)
    reportError('main:uncaught', err)
  })
  process.on('unhandledRejection', (reason) => {
    logger.error('Unbehandelte Promise-Ablehnung im Hauptprozess:', reason)
    reportError('main:rejection', reason)
  })

  // A crash of the renderer itself (GPU trouble, out of memory, a native
  // fault) is a different process than the two handlers above cover, and
  // Electron does not recover from it on its own: the window keeps existing
  // but shows only its bare background colour, dark enough to read as "gone
  // black", forever, since nothing ever told it to reload.
  app.on('render-process-gone', (_event, webContents, details) => {
    if (details.reason === 'clean-exit') return
    logger.error(`Oberflächenprozess beendet (${details.reason}, Exitcode ${details.exitCode}), lade neu`)
    reportError('renderer:gone', new Error(`render-process-gone: ${details.reason} (${details.exitCode})`))
    reloadAfterFailure(webContents)
  })

  app.on('open-url', (event, url) => {
    event.preventDefault()
    handleDeepLink(url)
  })

  void app.whenReady().then(async () => {
    // Before any window or translated text exists; fixed until the next start.
    setLanguage(getSettings().language)
    if (isSettingsUnreadable()) {
      notify(
        'error',
        tr('Einstellungen gesperrt', 'Settings locked'),
        tr(
          'Ein anderes Programm hält die Einstellungsdatei fest, zum Beispiel ein Virenscanner oder OneDrive. Der Launcher nutzt vorerst die Voreinstellungen und ändert an deinen Einstellungen nichts. Starte ihn gleich neu.',
          'Another program is holding the settings file, such as a virus scanner or OneDrive. The launcher uses the defaults for now and changes nothing in your settings. Restart it in a moment.'
        ),
        { timeout: 0 }
      )
    }
    // Groups the taskbar entry and makes notifications show the app name.
    app.setAppUserModelId('gg.launchgabi.app')
    nativeTheme.themeSource = 'dark'

    try {
      ensureRootLayout()
    } catch (err) {
      logger.error('Datenverzeichnis konnte nicht angelegt werden:', err)
      // Without this an unplugged drive or a lost network share looked like
      // a launcher with no instances at all.
      notify(
        'error',
        tr('Datenordner nicht erreichbar', 'Data folder not reachable'),
        tr(
          `Der Datenordner ${paths.root()} ist nicht erreichbar. Ist das Laufwerk angeschlossen? Bis dahin fehlen deine Instanzen hier.`,
          `The data folder ${paths.root()} is not reachable. Is the drive connected? Until then your instances are missing here.`
        ),
        { timeout: 0 }
      )
    }

    // Before instances are loaded or a window exists, so a restore the
    // previous session never finished is put back together before anything
    // else can read that instance's game folder in its half moved state.
    let recoveredRestores: string[] = []
    try {
      recoveredRestores = recoverInterruptedRestores()
    } catch (err) {
      logger.error('Prüfung auf abgebrochene Wiederherstellungen fehlgeschlagen:', err)
    }

    integrateLinuxDesktop()
    registerProtocol()
    registerIpc()
    // A game that outlived a launcher restart has no exit handler here, so
    // its play time and session were never recorded. The end is noticed by
    // the regular adopted check, a few seconds late at most.
    watchSleep()
    onAdoptedEnded((game, endedAt) => {
      try {
        recordSession(game.instanceId, { startedAt: game.startedAt, endedAt, crashed: false, exitCode: null })
      } catch (err) {
        logger.warn(`Spielsitzung von ${game.instanceId} konnte nicht gespeichert werden:`, err)
      }
    })
    // Before the instances are read, so their `running` flag reflects a game
    // the previous session left behind rather than claiming nothing is up.
    adoptRunningFromDisk()
    // Before the instances are read and their folders scanned: a mod a repair
    // had set aside when the launcher closed is back before anything looks.
    try {
      restoreParkedRepairFiles()
    } catch (err) {
      logger.warn('Beiseitegelegte Dateien einer Reparatur nicht geprüft:', err)
    }
    try {
      loadInstances()
      // Skipped while the settings file could not be read: the migration
      // would compare against the defaults instead of the real setting, and
      // rewrite instances that were never meant to change.
      const previousBehaviour = isSettingsUnreadable() ? null : takeInstanceBehaviourMigration()
      if (previousBehaviour && migrateInstanceLaunchBehaviour(previousBehaviour)) {
        try {
          // Also writes the new global value getSettings holds in memory.
          saveSettings({ launchBehaviourDefaultApplied: true })
        } catch (err) {
          logger.warn('Umstellung des Startverhaltens konnte nicht abgeschlossen werden:', err)
        }
      }
      // Only meaningful once the instances are known, hence not up with the
      // adoption itself.
      pruneAdopted((id) => tryGetInstance(id) !== null)
    } catch (err) {
      // The data directory can sit on a disconnected network drive or an
      // unhydrated cloud folder. Starting with an empty list beats dying before
      // a window ever appears, with only a log line to show for it.
      logger.error('Instanzen konnten nicht geladen werden:', err)
    }

    createWindow()
    handleStartupArgs(process.argv)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
      // The Dock icon is the usual way back on macOS, also for a main window
      // hidden while a game runs.
      else showLauncherWindow()
    })

    // Give the renderer a moment to subscribe before anything is pushed.
    setTimeout(() => {
      bootSettled = true

      // Told only now: at recovery time no window existed to show it in.
      for (const instanceId of recoveredRestores) {
        const name = tryGetInstance(instanceId)?.name ?? instanceId
        notify(
          'warning',
          tr('Wiederherstellung rückgängig gemacht', 'Restore undone'),
          tr(
            `Eine abgebrochene Wiederherstellung für „${name}“ wurde rückgängig gemacht, der vorherige Stand ist zurück.`,
            `An interrupted restore for "${name}" was undone, the previous state is back.`
          )
        )
      }

      // Same reasoning: a restore the crash recovery could not finish leaves
      // the originals parked in a staging folder, and nothing else on screen
      // ever says so.
      for (const { instanceId, staging } of failedRestoreRecoveries()) {
        const name = tryGetInstance(instanceId)?.name ?? instanceId
        notify(
          'error',
          tr('Wiederherstellung unvollständig', 'Restore incomplete'),
          tr(
            `Nach einem Absturz ließ sich eine Wiederherstellung von „${name}“ nicht vollständig zurücknehmen. Die gesicherten Dateien liegen noch in ${staging}.`,
            `After a crash, a restore of "${name}" could not be fully undone. The saved files are still in ${staging}.`
          ),
          // Names the folder the user has to rescue files from; it must not
          // disappear before they had a chance to note it.
          { timeout: 0 }
        )
      }

      // A version change the launcher was closed in the middle of. The
      // instance refuses to start until it is finished or repaired, and this
      // is where the user learns why.
      try {
        for (const instance of loadInstances()) {
          const pending = instance.pendingVersionChange
          if (!pending) continue
          notify(
            'warning',
            tr('Versionswechsel unterbrochen', 'Version change interrupted'),
            tr(
              `Der Wechsel von „${instance.name}“ auf Minecraft ${pending.mcVersion} wurde nicht fertig. Starte „Version ändern“ erneut, um ihn abzuschließen, oder repariere die Instanz, um bei ${instance.mcVersion} zu bleiben.`,
              `The change of "${instance.name}" to Minecraft ${pending.mcVersion} did not finish. Run "Change version" again to complete it, or repair the instance to stay on ${instance.mcVersion}.`
            ),
            { route: `/instances/${instance.id}`, timeout: 0 }
          )
        }
      } catch (err) {
        logger.warn('Prüfung auf unterbrochene Versionswechsel fehlgeschlagen:', err)
      }

      // Each step stands alone. These write files and talk to the OS, so any
      // of them can throw on a machine with a locked config or a hostile
      // virus scanner, and an escaping error used to abandon everything
      // scheduled after it for the rest of the session: no recording hotkey,
      // no cleanup, a shortcut launch silently dropped, and nothing on screen
      // to say so.
      try {
        // Moved here from right after createWindow(): the renderer only
        // subscribes to its IPC listeners once it settles, and a cached
        // update resolving instantly used to send its status and notify()
        // before anything was listening for them.
        initUpdater()
      } catch (err) {
        logger.error('Updater konnte nicht gestartet werden:', err)
      }
      try {
        announceUpdate()
      } catch (err) {
        logger.error('Update-Hinweis fehlgeschlagen:', err)
      }
      // Once per start whether the beta key still holds, also with automatic
      // updates switched off: a revoked key is announced either way.
      void refreshBeta().catch((err) => logger.warn('Beta-Programm nicht geprüft:', err))
      try {
        // Claims the recording hotkey if a game from the previous session is
        // still up, and wires the listener that follows every later launch.
        initRecording()
      } catch (err) {
        logger.error('Aufnahmefunktion konnte nicht eingerichtet werden:', err)
      }

      // A quit or crash during a download strands its `.part` file, and nothing
      // else ever sweeps the shared library/asset trees where most of them land.
      // Not awaited: this sweeps the shared library and asset trees, and the
      // launcher has no reason to hold anything up for it.
      // Every staging folder not owned by a running install is a leftover of
      // an earlier session. Skipped while a game adopted from that session may
      // still run out of a parked folder.
      if (runningCount() === 0) sweepStagingDirs()
      // Reports a previous session could not deliver (the server down for
      // maintenance, no connection) get their second try now.
      void sendPendingReports().catch((err: unknown) => {
        logger.debug('Wartende Fehlerberichte nicht gesendet:', err)
      })
      void cleanTempFiles()
        .then((removed) => {
          if (removed > 0) logger.info(`${removed} unterbrochene Downloads aufgeräumt`)
        })
        .catch((err: unknown) => {
          logger.warn('Aufräumen unterbrochener Downloads fehlgeschlagen:', err)
        })

      void runStartupChecks()
      void consumePendingLaunch()
      consumePendingRoute()
    }, 1200)
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })

  app.on('before-quit', (event) => {
    // A recording still has a slice buffered in the renderer's encoder, and
    // closing the file outright threw away the last seconds of it. The quit is
    // held back once, just long enough to ask for that slice.
    if (!quitFlushed && getRecordingState().active) {
      event.preventDefault()
      logger.info('Beenden wartet kurz auf die laufende Aufnahme')
      void flushRecording().finally(() => {
        quitFlushed = true
        app.quit()
      })
      return
    }

    // Second pass backstop. The flush above had its window, but if the file
    // is still open the process must not simply go away: closing the handle is
    // what actually finishes the recording, and the old code fired it off
    // without waiting for it.
    if (!quitDisposed && (getRecordingState().active || isFinalisingRecording())) {
      event.preventDefault()
      quitDisposed = true
      logger.info('Beenden schliesst die Aufnahmedatei noch ab')
      void disposeRecording().finally(() => app.quit())
      return
    }

    disposeUpdater()
    void disposeRecording()
    // Minecraft keeps running on its own and is adopted again on the next
    // start. It used to be killed here for "Launcher minimieren", with no
    // chance to save the world.
  })
}

/* ------------------------------------------------------------------ *
 * Shortcuts & deep links
 * ------------------------------------------------------------------ */

function handleStartupArgs(argv: string[]): void {
  const intent = parseLaunchArgs(argv)
  if (intent) {
    pendingLaunches.push({ instanceId: intent.instanceId, origin: 'shortcut' })
    void consumePendingLaunch()
  }

  const url = argv.find((arg) => arg.startsWith('launchgabi://'))
  if (url) handleDeepLink(url)
}

function handleDeepLink(url: string): void {
  const link = parseDeepLink(url)
  logger.info(`Deep Link: ${url} -> ${link.action}`)

  switch (link.action) {
    case 'launch':
      if (link.instanceId) {
        pendingLaunches.push({ instanceId: link.instanceId, origin: 'link' })
        void consumePendingLaunch()
      }
      break
    case 'instance':
      if (link.instanceId) routeOrQueue(`/instances/${link.instanceId}`)
      break
    case 'install':
      if (link.projectId) routeOrQueue(`/discover?project=${link.provider}:${link.projectId}`)
      break
    default:
      break
  }
}

/**
 * True while a call to `consumePendingLaunch` is already draining the queue.
 *
 * The function is called from several places (boot, window ready, a new
 * shortcut or link arriving) and awaits a dialog and a full launch per item,
 * so a second call could easily start before the first one returns. Both
 * would then race the same array with `shift()`, and the confirmation dialog
 * for a link could show twice for one entry. This makes an overlapping call
 * a no-op instead: the already-running loop below picks up anything pushed
 * in the meantime on its next iteration.
 */
let draining = false

/** Starts every instance queued by a shortcut or deep link, in order, once the app is ready. */
async function consumePendingLaunch(): Promise<void> {
  // Left pending rather than dropped when the renderer cannot receive yet: the
  // timer during boot calls this again, and by then the progress, the log
  // window and the compatibility dialog all have somewhere to appear.
  if (!app.isReady() || !rendererReachable()) return
  if (draining) return
  draining = true

  try {
    while (pendingLaunches.length > 0) {
      // Shifted out before launching, so a launch that throws still lets the
      // rest of the queue drain instead of getting stuck behind it forever.
      const { instanceId, origin } = pendingLaunches.shift() as PendingLaunch

      const instance = tryGetInstance(instanceId)
      if (!instance) {
        logger.warn(`Verknüpfung zeigt auf unbekannte Instanz ${instanceId}`)
        notify('error', tr('Instanz nicht gefunden', 'Instance not found'), tr(`Die Verknüpfung verweist auf "${instanceId}".`, `The shortcut points to "${instanceId}".`))
        continue
      }

      // A shortcut this app created itself asks nothing, the same as clicking
      // "Spielen" would not. A `launchgabi://launch/<id>` link can come from any
      // website a browser happens to visit, so that one origin gets a
      // confirmation before anything actually starts.
      if (origin === 'link') {
        const win = getMainWindow()
        // A dialog parented to a hidden or minimised window can end up out of
        // sight on Windows, leaving the launch waiting on a box nobody sees.
        if (win && !win.isDestroyed()) {
          if (win.isMinimized()) win.restore()
          if (!win.isVisible()) win.show()
          win.focus()
        }
        const result = await dialog.showMessageBox(win as BrowserWindow, {
          type: 'question',
          title: tr('Instanz starten?', 'Start instance?'),
          message: tr('Instanz starten?', 'Start instance?'),
          detail: tr(
            `Launch Gabi soll die Instanz „${instance.name}“ starten. Der Aufruf kam über einen Link. Starten?`,
            `Launch Gabi is asked to start the instance "${instance.name}". The request came from a link. Start it?`
          ),
          buttons: [tr('Starten', 'Start'), tr('Abbrechen', 'Cancel')],
          defaultId: 1,
          cancelId: 1,
          noLink: true
        })
        if (result.response !== 0) {
          logger.info(`Start über Link für ${instance.name} abgelehnt`)
          continue
        }
      }

      navigate(`/instances/${instanceId}`)
      logger.info(`Starte ${instance.name} über ${origin === 'link' ? 'Link' : 'Verknüpfung'}`)

      try {
        await launchInstance({ instanceId })
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        notify('error', tr(`${instance.name} konnte nicht gestartet werden`, `${instance.name} could not be started`), message)
      }
    }
  } finally {
    draining = false
  }
}

/* ------------------------------------------------------------------ *
 * Background checks
 * ------------------------------------------------------------------ */

async function runStartupChecks(): Promise<void> {
  const settings = getSettings()
  if (!settings.checkContentUpdatesOnStart) return

  const instances = loadInstances().filter((i) => i.installed && i.content.length > 0)

  let total = 0
  for (const instance of instances) {
    try {
      // Quiet: a check that could not reach every mod is said when the user
      // asks for one, not for every instance at every start.
      const updated = await checkUpdates(instance.id, undefined, false)
      total += updated.content.filter((c) => c.update).length
    } catch (err) {
      logger.debug(`Update-Prüfung für ${instance.name} übersprungen:`, err)
      // No connection: every further instance would only wait for the same.
      if (err instanceof UpdateCheckOfflineError) break
    }
  }

  if (total > 0 && settings.notifyOnUpdates) {
    notify(
      'info',
      tr(`${total} ${total === 1 ? 'Update' : 'Updates'} verfügbar`, `${total} ${total === 1 ? 'update' : 'updates'} available`),
      tr('Öffne eine Instanz, um sie zu aktualisieren.', 'Open an instance to update it.'),
      { route: '/instances' }
    )
  }
}
