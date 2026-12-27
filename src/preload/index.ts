import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { EVENTS, IPC } from '@shared/ipc'

/**
 * Electron prefixes every error thrown in a main-process handler with
 * "Error invoking remote method '<channel>': Error: ". The launcher's own
 * messages are meant to be shown as they are, so that prefix is removed here.
 */
function cleanIpcError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error)
  return new Error(message.replace(/^Error invoking remote method '[^']*': (?:[A-Za-z]*Error: )?/, ''))
}

/** Wraps `ipcRenderer.invoke` so call sites read like plain async functions. */
const call =
  <T>(channel: string) =>
  (...args: unknown[]): Promise<T> =>
    (ipcRenderer.invoke(channel, ...args) as Promise<T>).catch((error: unknown) => {
      throw cleanIpcError(error)
    })

/**
 * Subscribes to a push channel and returns the unsubscribe function.
 * Payloads are typed on the renderer side through `@shared/api`.
 */
function on(channel: string, listener: (payload: never) => void): () => void {
  const handler = (_event: Electron.IpcRendererEvent, ...args: unknown[]): void =>
    listener(args[0] as never)
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}

// Passed in by the main process through additionalArguments.
const langArg = process.argv.find((arg) => arg.startsWith('--gabi-lang='))

const api = {
  language: langArg === '--gabi-lang=en' ? 'en' : 'de',
  window: {
    minimize: () => ipcRenderer.send(IPC.windowMinimize),
    maximize: () => ipcRenderer.send(IPC.windowMaximize),
    close: () => ipcRenderer.send(IPC.windowClose),
    showLauncher: () => ipcRenderer.send(IPC.windowShowLauncher),
    isMaximized: call(IPC.windowIsMaximized)
  },

  app: {
    info: call(IPC.appInfo),
    openExternal: call(IPC.appOpenExternal),
    openPath: call(IPC.appOpenPath),
    pickDirectory: call(IPC.appPickDirectory),
    pickFile: call(IPC.appPickFile),
    stats: call(IPC.appStats),
    relaunch: call(IPC.appRelaunch)
  },

  settings: {
    get: call(IPC.settingsGet),
    set: call(IPC.settingsSet),
    reset: call(IPC.settingsReset)
  },

  instances: {
    list: call(IPC.instanceList),
    get: call(IPC.instanceGet),
    create: call(IPC.instanceCreate),
    update: call(IPC.instanceUpdate),
    setLoaderVersion: call(IPC.instanceSetLoaderVersion),
    remove: call(IPC.instanceDelete),
    duplicate: call(IPC.instanceDuplicate),
    importFolder: call(IPC.instanceImportFolder),
    openFolder: call(IPC.instanceOpenFolder),
    createShortcut: call(IPC.instanceCreateShortcut),
    repair: call(IPC.instanceRepair),
    planVersionChange: call(IPC.instanceVersionPlan),
    changeVersion: call(IPC.instanceChangeVersion),
    install: call(IPC.instanceInstall),
    setIconImage: call(IPC.instanceSetIconImage),
    setBackground: call(IPC.instanceSetBackground),
    worlds: call(IPC.instanceWorlds),
    screenshots: call(IPC.instanceScreenshots),
    recordings: call(IPC.instanceRecordings),
    deleteRecording: call(IPC.instanceDeleteRecording)
  },

  reports: {
    list: call(IPC.reportsList),
    clear: call(IPC.reportsClear),
    openFolder: call(IPC.reportsOpenFolder),
    status: call(IPC.reportsStatus),
    record: call(IPC.reportsFromRenderer),
    send: call(IPC.reportsSend)
  },

  recording: {
    state: call(IPC.recordingState),
    toggle: call(IPC.recordingToggle),
    chunk: call(IPC.recordingChunk),
    poster: call(IPC.recordingPoster),
    finished: call(IPC.recordingFinished),
    failed: call(IPC.recordingFailed)
  },

  launch: {
    preflight: call(IPC.launchPreflight),
    start: call(IPC.launchStart),
    stop: call(IPC.launchStop),
    status: call(IPC.launchStatus),
    logs: call(IPC.launchLogs)
  },

  versions: {
    minecraft: call(IPC.versionsMinecraft),
    loader: call(IPC.versionsLoader)
  },

  java: {
    list: call(IPC.javaList),
    detect: call(IPC.javaDetect),
    install: call(IPC.javaInstall)
  },

  accounts: {
    list: call(IPC.accountList),
    loginMicrosoft: call(IPC.accountLoginMicrosoft),
    loginOffline: call(IPC.accountLoginOffline),
    remove: call(IPC.accountRemove),
    setActive: call(IPC.accountSetActive),
    cancelLogin: call(IPC.accountCancelLogin)
  },

  providers: {
    search: call(IPC.providerSearch),
    project: call(IPC.providerProject),
    versions: call(IPC.providerVersions),
    categories: call(IPC.providerCategories)
  },

  content: {
    install: call(IPC.contentInstall),
    remove: call(IPC.contentRemove),
    toggle: call(IPC.contentToggle),
    keepVersion: call(IPC.contentKeepVersion),
    checkUpdates: call(IPC.contentCheckUpdates),
    update: call(IPC.contentUpdate),
    updateAll: call(IPC.contentUpdateAll),
    importFile: call(IPC.contentImportFile),
    // Only the preload can turn a dropped File into its path; since Electron
    // 32 the renderer no longer sees `File.path`.
    importDropped: (instanceId: string, type: string, files: File[]) =>
      call(IPC.contentImportPaths)(
        instanceId,
        type,
        files.map((file) => webUtils.getPathForFile(file)).filter((path) => path !== '')
      ),
    compatibility: call(IPC.contentCompatibility),
    applyFix: call(IPC.contentApplyFix),
    setDatapackWorlds: call(IPC.contentSetDatapackWorlds)
  },

  imports: {
    analyzeFolder: call(IPC.importAnalyzeFolder),
    analyzeFile: call(IPC.importAnalyzeFile),
    verify: call(IPC.importVerify)
  },

  modpacks: {
    import: call(IPC.modpackImport),
    export: call(IPC.modpackExport),
    installFromProvider: call(IPC.modpackInstallFromProvider)
  },

  backups: {
    list: call(IPC.backupList),
    create: call(IPC.backupCreate),
    restore: call(IPC.backupRestore),
    remove: call(IPC.backupDelete),
    openFolder: call(IPC.backupOpenFolder)
  },

  cloud: {
    overview: call(IPC.cloudOverview),
    upload: call(IPC.cloudUpload),
    download: call(IPC.cloudDownload),
    remove: call(IPC.cloudRemove),
    removeAccount: call(IPC.cloudRemoveAccount)
  },

  news: {
    list: call(IPC.newsList)
  },

  tasks: {
    list: call(IPC.taskList),
    cancel: call(IPC.taskCancel)
  },

  updates: {
    status: call(IPC.updateStatus),
    check: call(IPC.updateCheck),
    download: call(IPC.updateDownload),
    install: call(IPC.updateInstall)
  },

  beta: {
    status: call(IPC.betaStatus),
    join: call(IPC.betaJoin),
    leave: call(IPC.betaLeave),
    download: call(IPC.betaDownload)
  },

  events: {
    onTask: (fn: (payload: never) => void) => on(EVENTS.taskUpdate, fn),
    onTaskRemoved: (fn: (payload: never) => void) => on(EVENTS.taskRemoved, fn),
    onInstanceChanged: (fn: (payload: never) => void) => on(EVENTS.instanceChanged, fn),
    onLaunchStatus: (fn: (payload: never) => void) => on(EVENTS.launchStatus, fn),
    onLogLine: (fn: (payload: never) => void) =>
      on(EVENTS.logLines, ((lines: never[]) => {
        for (const line of lines) fn(line)
      }) as (payload: never) => void),
    onLogLines: (fn: (payload: never) => void) => on(EVENTS.logLines, fn),
    onDeviceCode: (fn: (payload: never) => void) => on(EVENTS.deviceCode, fn),
    onAccountsChanged: (fn: (payload: never) => void) => on(EVENTS.accountsChanged, fn),
    onNotification: (fn: (payload: never) => void) => on(EVENTS.notification, fn),
    onNavigate: (fn: (payload: never) => void) => on(EVENTS.navigate, fn),
    onWindowState: (fn: (payload: never) => void) => on(EVENTS.windowState, fn),
    onUpdateStatus: (fn: (payload: never) => void) => on(EVENTS.updateStatus, fn),
    onBetaStatus: (fn: (payload: never) => void) => on(EVENTS.betaStatus, fn),
    onRecordingStart: (fn: (payload: never) => void) => on(EVENTS.recordingStart, fn),
    onRecordingStop: (fn: (payload: never) => void) => on(EVENTS.recordingStop, fn),
    onRecordingState: (fn: (payload: never) => void) => on(EVENTS.recordingState, fn),
    onCrashHelp: (fn: (payload: never) => void) => on(EVENTS.crashHelp, fn)
  }
}

// contextIsolation is on, so the API has to go through the bridge.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('gabi', api)
  } catch (error) {
    console.error('Bridge konnte nicht exponiert werden:', error)
  }
} else {
  // @ts-expect-error fallback for a non-isolated context
  window.gabi = api
}
