/**
 * English text for the known-issues list, keyed by id.
 *
 * A companion, not a replacement: `knownIssues.ts` stays the German source
 * of truth, the one this project's own rules require every real problem to
 * land in first. This file only supplies the English wording for the same
 * entries, so translating never means retyping the facts.
 *
 * `knownIssuesLocalized()` falls back to the German text for any id missing
 * here, which should never happen once every entry carries a translation,
 * but a missing key must show something true rather than nothing at all.
 */

import type { LanguageId } from './types'
import { KNOWN_ISSUES, ISSUE_STATE_LABEL, type IssueState, type KnownIssue } from './knownIssues'

export const ISSUE_STATE_LABEL_EN: Record<IssueState, string> = {
  investigating: 'Being investigated',
  fixing: 'Being fixed',
  fixed: 'Fixed',
  limitation: 'Known limitation'
}

export const KNOWN_ISSUES_EN: Record<string, { title: string; detail: string }> = {
  'mod-entfernen-kommt-zurueck': {
    title: 'A removed mod could reappear on its own',
    detail:
      'Removing was the one change to an instance\u2019s mods that did not hold back a mod-list scan ' +
      'running at the same time. If a removal landed inside such a scan, triggered by something as ' +
      'ordinary as opening the instance page or an update check, the scan could write the just-removed ' +
      'mod straight back into the list from its not-yet-vanished state on disk. Since 1.0.16, removing ' +
      'holds the scan back until it is done, exactly as installing and updating always did. The repair ' +
      'function also cleans up any leftover duplicates from earlier occurrences while it is at it.'
  },
  'launcher-schwarz-bei-spielstart': {
    title: 'Launcher turns completely black and stops responding when the game starts',
    detail:
      'Starting Minecraft from the launcher could turn the launcher window completely black, after ' +
      'which it no longer responded to anything. The cause was a crash or hang in the interface layer ' +
      'itself, one it never recovered from: the window stayed on screen showing nothing but its empty ' +
      'background colour, unresponsive, without the launcher noticing or fixing it on its own. What ' +
      'exactly crashed the interface at that moment is not fully settled. Since 1.0.16 the launcher ' +
      'reloads itself the moment this is detected.'
  },
  'gamepass-keine-lizenz': {
    title: 'Game Pass accounts were turned away as "no licence"',
    detail:
      'Anyone with Minecraft through Xbox Game Pass could not sign in: the launcher reported "This ' +
      'account does not own a Minecraft Java Edition licence." The account was never the problem. The ' +
      'launcher asked Microsoft for a list of entitlements and treated an empty list as no ownership, ' +
      'but that list does not come back reliably filled for Game Pass, even when the account is fully ' +
      'entitled to play. The decision is now made from the player profile instead: if Microsoft returns ' +
      'a player name, the account can play. If the name is still missing, the message now names the ' +
      'right next step, and that step differs for Game Pass compared to a purchase.'
  },
  'login-http-400': {
    title: 'Sign-in ends with error 400',
    detail:
      'On some accounts, Microsoft sign-in broke off with error 400. The cause was that the launcher ' +
      'signed in with the official Minecraft launcher\u2019s application id: Microsoft is increasingly ' +
      'refusing that shared application for third-party programs, and the rejection landed the moment ' +
      'someone finished signing in in the browser. Since 1.0.17 the launcher at least shows this case in ' +
      'plain language, with a readable message alongside the technical code instead of the raw error ' +
      'line. A dedicated application has existed since September 8, 2026, and on September 11, 2026 the ' +
      'full sign-in path was measured through by hand: device code, sign-in, Xbox Live, Xbox ' +
      'authorisation and Minecraft itself all accept it without issue, with no approval form ever turning ' +
      'out to be needed. Anyone who already has the launcher installed is switched onto the dedicated ' +
      'application automatically on the next start. A session that is already signed in is unaffected and ' +
      'keeps running under the application it originally signed in with.'
  },
  'anmeldung-falsches-system': {
    title: 'A changed setting could break sign-in for good',
    detail:
      'When renewing a sign-in in the background, the launcher used the application id currently sitting ' +
      'in Settings, not the one the account had originally signed in with. If that setting was changed, ' +
      'or reset through "Reset settings," every further renewal went to the wrong system and failed from ' +
      'then on with error 400, only for that one account and with no visible reason.'
  },
  'vorstart-befehl-haengt': {
    title: 'A hanging pre-launch command blocked the instance for good',
    detail:
      'Anyone with a custom command set to run before the game starts had that instance stuck on ' +
      '"starting" indefinitely if the command itself hung, for example while waiting on a network ' +
      'reply. Neither a timeout nor the cancel button caught this, and the instance could then neither ' +
      'start, nor be repaired, nor have its mods changed until the launcher was restarted.'
  },
  'fehlerbericht-datenschutz-luecken': {
    title: 'A few pieces of data in crash reports were not reliably removed',
    detail:
      'Cleaning a crash report before sending was missing a rule against IP addresses, even though the ' +
      'consent dialog promises exactly that. On top of that, a Windows username with an umlaut or ' +
      'similar character at the edge went unrecognised, an email address could be left half-removed ' +
      'instead of gone entirely depending on rule order, and an upper-case path like C:\\USERS\\... slipped ' +
      'through.'
  },
  'wiederherstellung-riskant': {
    title: 'Restoring a backup can lose data',
    detail:
      'Before restoring, the launcher moves the existing state aside and brings it back if unpacking ' +
      'fails. If bringing it back failed in turn, for instance because Windows still had a folder open, ' +
      'the set-aside state was deleted anyway while the message claimed everything had been restored. On ' +
      'top of that, the game could be started during a restore, straight into a half-unpacked world ' +
      'folder, and the cancel button had no effect. A full backup of the prior state is still created ' +
      'automatically immediately before every restore.'
  },
  'instanz-startet-nie-wieder': {
    title: 'An instance suddenly refuses to start',
    detail:
      'If preparing a launch failed very early, the "starting" marker stayed in place. After that, the ' +
      'instance could neither start nor have its mods changed, with no visible reason and no error ' +
      'message, until the launcher was restarted. Because internal ids of deleted instances get reused ' +
      'later, a freshly created instance could inherit the problem.'
  },
  'reparatur-verwirft-mods': {
    title: 'Repair can discard a freshly installed mod',
    detail:
      'The repair function remembers the mod list at the start and writes it back in full at the end. If ' +
      'a mod was installed or updated in the meantime, which can easily take minutes for a large ' +
      'download, its entry disappeared again. The file itself stayed on disk and was later picked up ' +
      'again as an unknown local mod with no known source or version.'
  },
  'aufnahme-abgeschnitten': {
    title: 'Recordings can be cut short at the end',
    detail:
      'Closing the launcher while a recording was running could let it quit before the file finished ' +
      'writing. The last stretch was then missing, without any message, since the window was already ' +
      'gone. If the disk filled up during a recording, the recording could also hang instead of stopping ' +
      'cleanly.'
  },
  'instanz-loeschen-waehrend-arbeit': {
    title: 'Deleting during a launch or mod work was possible',
    detail:
      'Deleting an instance only checked whether the game was already running. A launch in progress, or ' +
      'a mod installation in progress, did not stop it, so the folder could vanish while something was ' +
      'still writing into it.'
  },
  'update-hinweis-einmalig': {
    title: 'The notice about a ready update was easy to miss',
    detail:
      'A downloaded update announced itself exactly once, with a banner that disappeared on its own ' +
      'after a few seconds and never came back. Anyone leaving the launcher open in the background only ' +
      'found out by checking Settings themselves.'
  },
  'mods-doppelt': {
    title: 'Mods appear twice in the list',
    detail:
      'During an update the same mod could show up twice in the list. The cause was a timing window: the ' +
      'new file was already on disk but not yet recorded, and a scan landing in that exact moment treated ' +
      'it as an unknown second mod. Perfectly ordinary actions, like opening the instance page, could ' +
      'trigger it.'
  },
  'einfrieren-linux': {
    title: 'The launcher freezes completely at times',
    detail:
      'Several tasks scanned folders in a blocking way and ran on their own, such as the disk-usage ' +
      'display after every session and the cleanup on every start. While one of these ran, the window ' +
      'did not respond at all. Every system is affected; it stands out more on Linux, where encrypted or ' +
      'network-mounted home folders come into play more often.'
  },
  'wrapper-exec': {
    title: 'A wrapper command can take the game out of tracking',
    detail:
      'If a custom wrapper command starts Java in the background instead of replacing itself with it via ' +
      'exec, the launcher considers the game finished as soon as the wrapper itself exits. Mod changes ' +
      'then stop being locked. This cannot be repaired: there is no reliable way to reach a detached ' +
      'process. As of 1.0.14 this case is detected and reported, and the field in Settings names the ' +
      'condition.'
  },
  'mac-linux-ungetestet': {
    title: 'macOS and Linux are barely tested',
    detail:
      'Installers exist for both systems and are built for every release. Whether sign-in and launching ' +
      'the game work reliably there has not yet been checked systematically by anyone. macOS also lacks ' +
      'a signature, so the system shows a warning on first launch there and automatic updates do not work.'
  },
  'windows-ungesigniert': {
    title: 'Windows warns about the program on first launch',
    detail:
      'Launch Gabi has no code signing certificate for Windows. Such a certificate costs money on an ' +
      'ongoing basis, and for a private, free project the decision was made deliberately not to buy one. ' +
      'Without a signature, Windows SmartScreen treats every new version as unknown at first and shows ' +
      'the message "Windows protected your PC" with the note "Unknown publisher" on the very first ' +
      'launch. This is not a malfunction of the launcher but a permanent consequence of the missing ' +
      'signature, appearing again with every new version. Anyone who sees the message clicks "More info" ' +
      'and then "Run anyway", after which Launch Gabi starts normally. The same missing signature has a ' +
      'second, less visible consequence: the built-in updater normally also checks an Authenticode ' +
      'signature before installing an update. Without a certificate there is no such signature to check, ' +
      'so this second safeguard has nothing to do. What remains is comparing the checksum from the ' +
      'release manifest, which comes from the same release as the installer file itself and is therefore ' +
      'not an independent second source.'
  },
  'tokens-ohne-verschluesselung': {
    title: 'Missing encryption of login tokens was invisible',
    detail:
      'The launcher encrypts the Microsoft login token before saving it, using the operating system’s ' +
      'own encryption. When the system does not offer that, which can happen mainly on some Linux ' +
      'installations without a configured keyring, the launcher stores the token as plain text instead. ' +
      'Until now that only showed up in the internal log file, which no user normally opens. A ' +
      'notification now appears in that case, and the accounts section of Settings shows a persistent ' +
      'notice for as long as at least one saved account is affected. The underlying limit itself does not ' +
      'change: without encryption from the system, plain text remains the only alternative to refusing to ' +
      'save the sign in at all.'
  },
  'update-deaktivierte-mod-wird-aktiv': {
    title: 'Updating a disabled mod turns it back on',
    detail:
      'When a switched-off mod is updated, the freshly downloaded file lands on disk without the ' +
      '".disabled" suffix, even though the internal record still says switched off. The next scan of the ' +
      'folder goes by the real file and records the mod as enabled, with no message shown. A mod that was ' +
      'deliberately switched off because of a crash or an incompatibility can therefore quietly come back ' +
      'after an automatic update and cause the same fault again.'
  },
  'java-tausch-nicht-atomar': {
    title: 'A Java switch can destroy both the old and the newly downloaded version',
    detail:
      'When a downloaded Java version is put into place, the existing folder is deleted first and the ' +
      'freshly unpacked folder is then moved into its spot. If that second step fails, for example ' +
      'because a virus scanner or a backup program is holding a file inside the new folder open at that ' +
      'moment, the old, previously working installation is already gone, and the cleanup step afterwards ' +
      'removes the new folder as well. Both are then lost, and the Java version has to be downloaded ' +
      'again from scratch.'
  },
  'alte-assets-ohne-pruefung': {
    title: 'Very old Minecraft versions do not check copied files for completeness',
    detail:
      'For Minecraft versions before 1.6, assets are copied into an older folder layout. This only checks ' +
      'whether a file already exists at the destination, not whether it is complete. If the launcher ' +
      'breaks off during this copy, for instance from a crash or a power loss, an incomplete file is left ' +
      'behind and gets skipped as already done on every further launch. This only shows up on very old ' +
      'versions, as a missing sound or texture, with no error message.'
  },
  'loeschen-ohne-reparatur-sperre': {
    title: 'Deleting an instance does not check whether a repair is running',
    detail:
      'Before deleting an instance, the launcher checks whether it is running, starting, having its mods ' +
      'worked on, or having a backup restored. A repair in progress is not among these checks. Deleting ' +
      'an instance during its own repair leaves the repair writing into the folder that was just removed, ' +
      'partially recreating it. Because freed internal ids get reused later, a freshly created instance ' +
      'can end up with a non-empty folder made of these leftovers.'
  },
  'reparatur-wiederherstellung-ungesperrt': {
    title: 'Repair and restoring a backup can interfere with each other',
    detail:
      'A repair does not check whether a backup is currently being restored for the same instance, and a ' +
      'restore does not check the other way around whether a repair or mod work is in progress. Starting ' +
      'both at once for the same instance has them write into the same subfolders as worlds and settings. ' +
      'Depending on timing, this can leave half written world or configuration files.'
  },
  'reparatur-trifft-fremde-instanz': {
    title: 'Repairing one instance can disrupt the launch of another on the same Minecraft version',
    detail:
      'Native libraries are kept in one folder per Minecraft version, shared by every instance on that ' +
      'version. Repair only recognises an instance as in use once it is already running, not one that is ' +
      'in the middle of starting, for example while native libraries are being unpacked or a custom pre ' +
      'launch command is still running. Repairing a different instance on the same version during that ' +
      'window clears the shared folder, and the starting instance can crash without its native libraries, ' +
      'even though nothing about it was changed.'
  },
  'duplizieren-ohne-sperre': {
    title: 'Duplicating an instance checks no lock at all',
    detail:
      'Unlike deleting, duplicating an instance does not check whether it is running, starting, having ' +
      'its mods worked on, or having a backup restored before copying the folder. If one of these is ' +
      'happening at the same time, the resulting copy can contain missing, half written or inconsistent ' +
      'files, with no message shown. This only becomes noticeable once the copy is started later.'
  },
  'mod-umschalten-ohne-sperre': {
    title: 'Switching a mod on or off bypasses the lock for content changes',
    detail:
      'Installing, removing, updating and repairing content all hold the same lock while they run, so ' +
      'they cannot overwrite each other. Switching a mod on or off does not hold that lock and is not ' +
      'caught by the check in its own command either. If this happens right while an installation, ' +
      'update or repair is running in the background for the same instance, whichever saves last ' +
      'overwrites the other one’s change, without a warning.'
  },
  'versionspruefung-wirkungslos': {
    title: 'A check when locating installed loader versions has no effect',
    detail:
      'When locating an already installed loader folder, a check is meant to rule out mistakenly using a ' +
      'folder from another instance that shares the same loader version but a different Minecraft ' +
      'version. Because of how two conditions are combined, this check never actually applies in ' +
      'practice: the result always comes out positive regardless of the Minecraft version comparison. ' +
      'Rare in practice, since Forge and NeoForge version numbers are usually tied to one specific ' +
      'Minecraft version, but in an unlucky case an instance would start with the wrong version profile.'
  },
  'konten-falscher-typ-nach-login': {
    title: 'The account list could crash after signing in',
    detail:
      'After a successful Microsoft sign-in or creating an offline profile, the launcher internally sent ' +
      'just the new account instead of the full account list to the interface, even though that full ' +
      'list is exactly what is expected as the result. The sidebar, the header and the setup wizard all ' +
      'read from that list immediately for things like "find the active account" or "how many accounts ' +
      'are there," which can crash the entire interface when a single account arrives instead of a list. ' +
      'That would hit precisely the moment every new person goes through the first time they open the ' +
      'launcher.'
  },
  'forge-installer-pfad-traversal': {
    title: 'A tampered Forge or NeoForge installer could place files anywhere on disk',
    detail:
      'When setting up Forge or NeoForge, the launcher reads a list of data paths out of the installer ' +
      'itself and unpacks them into its own working folder. A path starting with a forward slash was ' +
      'taken over unchecked, while the launcher deliberately applies a safeguard against exactly this ' +
      'kind of path at comparable spots in the same code. An installer with a suitably crafted path ' +
      'could have placed a file outside the intended folder, for instance in Windows’ startup folder. ' +
      'The installer itself comes from the official Forge or NeoForge address, so the risk only exists ' +
      'if that source itself were compromised.'
  },
  'loader-versionid-pfad-traversal': {
    title: 'An unsanitised id from the network could escape a folder while setting up a loader',
    detail:
      'Fabric, Quilt, Forge and NeoForge all return a version id while setting up, which the launcher ' +
      'turns into both a folder name and a file name without sanitising that id first. If that id came ' +
      'from a compromised metadata server or a tampered installer with slashes built in, the file it ' +
      'produced could have landed outside the folder meant for version data.'
  },
  'ordner-oeffnen-ohne-instanzpruefung': {
    title: 'Opening a folder did not check the instance it was given, and could launch a program instead',
    detail:
      'The commands for opening a backup or instance folder built the target path directly from the id ' +
      'they were given, without checking that the id actually belonged to an existing instance. On ' +
      'Windows, the system tool used for this does not just reveal an executable file, it runs it. With ' +
      'a suitably built id, this could have started a file living anywhere in the data directory, such ' +
      'as one of the Java versions the launcher manages itself. This exact check already exists at a ' +
      'neighbouring spot in the same code, deliberately added there before; it was simply still missing ' +
      'here.'
  },
  'instanzlisten-ohne-existenzpruefung': {
    title: 'Worlds, screenshots and recordings were listed without checking the instance',
    detail:
      'Unlike almost every other instance-related command, the commands for listing worlds, screenshots ' +
      'and recordings did not first check whether the given id actually belonged to an existing ' +
      'instance. For a deleted instance whose folder happens to still sit on disk for some reason, this ' +
      'could read and display content that should no longer be reachable.'
  },
  'installation-ohne-sperre': {
    title: 'Setting up an instance again checked none of the usual locks',
    detail:
      'Repair and restore both check extensively before starting whether the instance is currently ' +
      'running, starting, or otherwise busy, with the explicit reasoning that shared files could ' +
      'otherwise be damaged. The comparable function for setting up an instance again has none of these ' +
      'checks, even though it touches the same files. Triggered while the same instance is already ' +
      'running, it could write libraries or native files out from under a running game.'
  },
  'curseforge-seitengroesse-falsch': {
    title: 'Querying versions on CurseForge often only saw the last fifty files',
    detail:
      'When querying every file of a project on CurseForge, the launcher incorrectly asked for two ' +
      'hundred entries per page. CurseForge never returns more than fifty at this endpoint, no matter ' +
      'how many are requested. This always broke the query off after the first page; for a project with ' +
      'many files, the launcher only ever saw the fifty most recently uploaded ones, mixed across every ' +
      'Minecraft version and loader. If the right file for the wanted version was not among those fifty, ' +
      'the launcher either installed the wrong one or wrongly reported that no matching version existed. ' +
      'A comment in the same code already describes this exact problem as fixed, just with the wrong ' +
      'number.'
  },
  'einstellungen-vor-speichern-uebernommen': {
    title: 'A changed setting took effect before it was actually saved',
    detail:
      'When saving a setting, the launcher adopted the new state in memory immediately, before the write ' +
      'to disk was confirmed. If that write failed, for instance because Windows briefly locked the file ' +
      'through a virus scanner or search indexing, the launcher believed for the rest of the session that ' +
      'the change was active, even though the old state still sat on disk. After a restart the change was ' +
      'then quietly gone again. Particularly awkward for the data directory: a failed write made the ' +
      'launcher immediately act as if everything lived at the new location, without the preparation that ' +
      'would actually require having happened.'
  },
  'forge-abbruch-stoppt-prozess-nicht': {
    title: 'Cancelling a Forge install did not stop the running Java process',
    detail:
      'During the last steps of a Forge or NeoForge install, short Java processes run that assemble ' +
      'files. Unlike downloads within the same operation, a cancellation was not passed on to these ' +
      'processes. Cancelling the install while one of them runs has the interface report the operation ' +
      'as finished, while the Java process keeps running in the background and keeps writing into ' +
      'folders shared by every instance.'
  },
  'beschaedigter-installer-blockiert-dauerhaft': {
    title: 'A corrupted Forge installer download blocked every further attempt',
    detail:
      'If the checksum of a Forge or NeoForge installer cannot be fetched, the launcher deliberately lets ' +
      'the install continue anyway, unchecked. If the downloaded file was actually corrupted but not ' +
      'empty, for instance because an error page of a matching size was served instead of the real file, ' +
      'that corrupted file stayed in the cache and was taken as already present on every further attempt ' +
      'from then on. Every retry then failed the same way, until someone cleared the cache by hand.'
  },
  'log-dateien-mit-benutzername': {
    title: 'Log files carry the Windows username, unlike crash reports',
    detail:
      'Crash reports deliberately and explicitly remove names, paths and other personal details before ' +
      'going anywhere. The ordinary log file, which writes while the game starts, while Java installs or ' +
      'while a shortcut gets created, does not: it carries full file paths, and on Windows those paths ' +
      'carry the username. Anyone sharing their log to get help unintentionally hands over their Windows ' +
      'name along with it. On top of that there is no size limit, so a very long session can let the file ' +
      'grow without bound.'
  },
  'geraetecode-anzeige-vertauscht': {
    title: 'A displayed sign-in code could belong to an already cancelled attempt',
    detail:
      'Cancelling a running Microsoft sign-in and immediately starting a new one, for instance for a ' +
      'second account, can in rare cases have the reply from the first, already cancelled attempt arrive ' +
      'late and overwrite the new code already on screen. The actual sign-in itself is unaffected and ' +
      'keeps running for the right account, no accounts or tokens ever get mixed up. But a code can ' +
      'briefly be shown that belongs to nothing anymore, and entering it in the browser would lead ' +
      'nowhere.'
  },
  'plattform-antwort-unzureichend-abgesichert': {
    title: 'Unexpected responses from Modrinth or CurseForge were not guarded everywhere',
    detail:
      'In several places when querying Modrinth and CurseForge, the launcher relied on certain fields in ' +
      'the response always being present and sortable, even though comparable spots in the same code ' +
      'already account for that not being guaranteed, especially for older entries. A missing field like ' +
      'that can break an entire project’s version list instead of just discarding the one affected entry. ' +
      'On top of that, a missing release date sorted the affected version to an unpredictable spot ' +
      'instead of reliably to the end, and a mapping table on the CurseForge side misclassified one kind ' +
      'of dependency, which currently has no visible effect yet.'
  },
  'oberflaeche-ohne-auffangnetz': {
    title: 'The interface has no safety net against unexpected data from the main process',
    detail:
      'The account bug listed above had a deeper cause that remains on its own: the interface never ' +
      'checks whether a reply arriving over IPC actually has the expected shape before adopting it into ' +
      'the shared state. There was also no catch-all layer anywhere in the program for unexpected errors ' +
      'while drawing the interface. If any spot threw because an assumption about the shape of some data ' +
      'did not hold, the entire screen went blank, with no way to recover short of a restart. That was ' +
      'the gap through which the now fixed account bug could turn into a crash in the first place. Since ' +
      '1.0.18 a catch-all layer intercepts any error while drawing: the affected view shows a notice with ' +
      'the technical message and a way back to Home, while the rest of the window (navigation, running ' +
      'tasks, open windows) keeps working. If something breaks outside the view itself, a second, outer ' +
      'layer catches the whole window instead. The other half of the original finding remains open: ' +
      'individual IPC replies still are not checked for shape before being adopted. An error like that no ' +
      'longer blanks the window, but it can still happen.'
  },
  'update-erneut-suchen-verdeckt-fertiges-update': {
    title: 'Checking for updates again could hide an update that was already ready',
    detail:
      'With an update already downloaded and waiting for a restart, the "Check now" button in Settings ' +
      'stayed clickable regardless. The automatic background check had an explicit safeguard against ' +
      'putting an already finished update back to "checking," the manual search through this button did ' +
      'not have the same safeguard. Searching again at that moment could make the notice about the ' +
      'waiting update and the restart button disappear, even though the downloaded update still sat there ' +
      'unchanged. The safeguard now applies to both paths alike, and clicking "Check now" in that state ' +
      'instead reports that an update is already waiting or already downloading.'
  },
  'lokaler-bau-mit-absturzprotokollen': {
    title: 'A hand-built installer can carry crash logs with your own username',
    detail:
      'Building the launcher by hand on your own machine instead of through the official release, while ' +
      'crash logs happen to sit in the same folder (for instance from the mod folder’s Java toolchain), ' +
      'the build settings did not reliably exclude them. Such logs can carry the Windows username and ' +
      'local paths. Measured, not assumed, using electron-builder’s own file filter rather than just ' +
      'reading the pattern: the exclusion rule added earlier reliably excludes a crash log in the project ' +
      'root, where it actually appears, and one that accidentally ends up inside the mod folder as well. ' +
      'The official, published version was never affected either way: it is built on a clean machine ' +
      'through the automated release and cannot contain files like that in the first place.'
  },
  'aufgabenanzeige-bleibt-stehen': {
    title: 'The task panel no longer goes away once any job has finished',
    detail:
      'The small panel at the bottom for running jobs (downloading, repairing, installing) is meant to ' +
      'keep a finished entry on screen for about three seconds and then fade it out. The timer for that is ' +
      'cleared again by its own state change before it can fire. A finished or cancelled job therefore ' +
      'stays in the panel for good, and the panel itself does not disappear for the rest of the session. ' +
      'Failed jobs also have no button to dismiss them, only running ones do. The main process does forget ' +
      'an old job after a short while, but does not tell the interface, so the list keeps growing in the ' +
      'background over a session.'
  },
  'rechtsklickmenue-beim-scrollen': {
    title: 'The right-click menu stays put while scrolling and can act on the wrong instance',
    detail:
      'Right-clicking an instance or a mod to open its menu and then scrolling the list moves the content ' +
      'underneath away while the menu stays where it is. It then sits over a different row than the one it ' +
      'was opened for. Choosing an entry such as "Repair" or "Favourite" at that point acts on the ' +
      'original instance, not the one the menu now appears over. The menu closes on a window resize, but ' +
      'not on scroll. Separately, the keyboard selection inside the menu jumps back to the first entry on ' +
      'every background refresh.'
  },
  'konto-entfernen-ohne-rueckfrage': {
    title: 'An account can be removed with a single click and no confirmation',
    detail:
      'The accounts window shows a bin icon next to every account. Clicking it removes the account right ' +
      'away, with no confirmation and no way to undo it. Hit the icon by accident and the account is gone ' +
      'and has to be added back through the full Microsoft sign-in. If the removal fails in the ' +
      'background, there is no feedback about it.'
  },
  'fehlerbericht-frage-wegklicken': {
    title: 'Dismissing the crash-report question turns it off for good',
    detail:
      'On the first start after setup the launcher asks once whether crash reports may be sent. Closing ' +
      'that window with Escape, a click outside it or the X, rather than using one of the two buttons, is ' +
      'treated exactly like an explicit "No thanks": crash reports are turned off and the question does ' +
      'not come back. Anyone who only meant to dismiss it and decide later has to turn the setting back on ' +
      'by hand under Settings, Crash reports.'
  },
  'einstellungen-schreiben-bei-jeder-aenderung': {
    title: 'Sliders and the JVM arguments field write to disk on every smallest change',
    detail:
      'The sliders in Settings (memory, concurrent downloads, number of automatic backups) and the text ' +
      'field for JVM arguments save every intermediate step immediately. Dragging a slider from one end to ' +
      'the other triggers dozens of separate writes, every character in the arguments field one more. Each ' +
      'of those is a full, atomic rewrite of the settings file in the main process. On a slow disk, or ' +
      'with antivirus scanning every file, the slider stutters noticeably and the interface hitches ' +
      'briefly. The file is not corrupted by this, the writes run one after another.'
  },
  'escape-schliesst-mehrere-fenster': {
    title: 'Escape closes two stacked windows at once',
    detail:
      'Every window in the launcher listens for the Escape key on its own, without checking whether it is ' +
      'the topmost one. With two windows open on top of each other, such as a mod detail view and above it ' +
      'the picker for a specific version, one press of Escape closes both at once instead of just the top ' +
      'one. You then do not land back in the detail view but all the way out of the flow.'
  },
  'entdecken-modpack-nicht-als-installiert': {
    title: 'In "Discover" an already installed modpack is not recognised as installed',
    detail:
      'On the "Discover" page the launcher compares the listed modpacks against the existing instances ' +
      'using two different spellings of the project id. The comparison therefore never matches. A modpack ' +
      'you have already installed as an instance keeps showing "Install" instead of "Installed", and the ' +
      'button stays clickable. A second click creates a second, complete instance of the same modpack.'
  },
  'loader-abfrage-ohne-fehlerhinweis': {
    title: 'If the mod-loader lookup fails, every loader shows as unavailable',
    detail:
      'When creating an instance the wizard looks up which mod loaders exist for the chosen Minecraft ' +
      'version (Fabric, NeoForge, Forge, Quilt). If one of those lookups fails, for instance during a ' +
      'brief network drop or when the metadata service is unreachable, the affected loader is silently ' +
      'listed as "no version available". If all four lookups fail, it looks as though this Minecraft ' +
      'version has no loader at all. There is no hint that the lookup merely failed and that trying again ' +
      'might help.'
  },
  'mod-update-entfernen-wettlauf': {
    title: 'Updating a mod while removing it at the same time could bring the removed mod back',
    detail:
      'The lock that coordinates changes to an instance’s mods is a counter, not a real mutual ' +
      'exclusion: it only tells outside code that something is happening, but does not keep two ' +
      'concurrent calls for the same mod apart. If an update for a mod was still running while the same ' +
      'mod was removed, the already-downloaded new file could survive with no record left pointing at ' +
      'it. The next folder reconciliation then found that file and treated it as a new, local mod, ' +
      'bringing back exactly the mod the user had just removed. This is a separate, previously unknown ' +
      'path to the same symptom as the already-fixed "A removed mod could reappear on its own" issue, ' +
      'through a different trigger. Updating and removing the same mod now necessarily run one after ' +
      'the other instead of at the same time.'
  },
  'inhalt-typ-uebergreifende-kollision': {
    title: 'A resource pack, shader pack and datapack with the same name could delete each other',
    detail:
      'The check for whether a newly installed file replaces an existing one compared only the bare ' +
      'file name, not the kind of content. Resource packs, shader packs, datapacks and mods live in ' +
      'separate folders but often carry generic names like "pack.zip". If such a name happened to match ' +
      'an existing item of a completely different type, that item’s file was deleted and its record ' +
      'removed from the list, even though it had nothing to do with what was just installed. The ' +
      'comparison now also takes the content type into account everywhere this happened.'
  },
  'abhaengigkeit-anbieter-uebergreifend': {
    title: 'A missing required dependency of a mod could go unnoticed',
    detail:
      'When automatically installing missing dependencies, only the project id was compared, not the ' +
      'provider as well. CurseForge assigns plain numeric ids, Modrinth short strings; a coincidental ' +
      'match between a CurseForge and a Modrinth id would have made a genuinely missing dependency read ' +
      'as already installed and skipped the install attempt, with no message at all. The same risk was ' +
      'already recognised and guarded against elsewhere, in the compatibility check, but was missed ' +
      'here. The comparison now checks the provider here too.'
  },
  'absturzerkennung-ignoriert-signal': {
    title: 'A real crash on macOS or Linux was not recognised as a crash',
    detail:
      'Whether an ended game counted as a crash depended only on its exit code. A process terminated by ' +
      'an operating system signal, for instance on a genuine memory access violation or when the ' +
      'operating system kills it for running out of memory, reports no code at all rather than a ' +
      'specific one. That exact value used to be read as an ordinary, clean exit. The result: no crash ' +
      'notice, no red badge, and the session history permanently read "no crash" even though one had ' +
      'happened. Only macOS and Linux are affected; Windows has no signal of this kind. The check now ' +
      'also takes the signal into account, confirmed with a dedicated test run against a process ' +
      'genuinely terminated by a signal.'
  },
  'start-meldet-erfolg-vor-fehler': {
    title: 'A failed launch could briefly read as successful',
    detail:
      'After the Java process started, several steps ran without waiting for anything: recording play ' +
      'time, the "running" status, and reporting success back to the caller. If the launch actually ' +
      'failed, for instance because a wrapper or Java file had been moved or deleted in the meantime, ' +
      'Node only reports that failure one step later than those steps could have known about. That ' +
      'briefly reported success, updated an instance’s last-played time even though the game never ' +
      'ran, before the status display corrected itself moments later. Confirmed with a dedicated test ' +
      'run against a genuinely failing launch: the launcher now waits until the process has actually ' +
      'come up before treating it as a success.'
  },
  'eingestellte-java-version-ungeprueft': {
    title: 'A fixed but wrong Java version led to an unclear crash with no hint why',
    detail:
      'If an instance has its own Java path set, that one is always used as long as the installation ' +
      'there runs at all, regardless of whether it is the Java version this Minecraft version actually ' +
      'needs. Automatic Java selection checks exactly that carefully and reports a mismatch clearly; the ' +
      'fixed path bypassed that check entirely. The result was an unclear technical error on launch, ' +
      'with no hint at the real cause. The fixed path is still used, that stays unchanged on purpose, ' +
      'but a mismatch is now logged and reported to the user.'
  },
  'instanz-aktualisieren-ungefiltert': {
    title: 'Instance edits from the interface were not limited to safe fields in the main process',
    detail:
      'The function that saves an instance’s name, description, appearance and settings accepted an ' +
      'arbitrary partial object for that and wrote it unchecked into the stored instance. Today’s ' +
      'interface only ever sends harmless fields here, but a future bug elsewhere could have used the ' +
      'same path to change the version, loader or install status too, in the middle of an active install ' +
      'or repair, leaving the stored record out of step with what is actually installed. The function ' +
      'now only accepts the fields it is actually meant for.'
  },
  'verknuepfung-ueberschreibt-fremde-datei': {
    title: 'A desktop shortcut could overwrite a different, same-named file',
    detail:
      'A created desktop shortcut’s file name was based purely on the instance’s name, with no check ' +
      'for whether something already sat at that location. Two instances with the same or a similar ' +
      'name, or an existing, unrelated file with the same name already on the desktop, were silently ' +
      'overwritten as a result. The shortcut now checks whether a file already at that location already ' +
      'belongs to the same instance; if not, a numbered name is used instead.'
  },
  'aufnahme-falsches-fenster': {
    title: 'With several instances running at once, recording could grab the wrong window',
    detail:
      'Recording picks its capture source by window title, the first window with "Minecraft" in it. ' +
      'With several instances running at the same time, that could be a different window than the one ' +
      'recording was started for, with no error at all. The selection now prefers a window whose title ' +
      'contains the started instance’s own Minecraft version. That considerably narrows the common ' +
      'case of different versions, but does not fully solve it: two instances on the exact same ' +
      'Minecraft version running at once still cannot be told apart reliably by window title.'
  },
  'curseforge-kategorien-verschluckt-fehler': {
    title: 'A missing CurseForge key made the category list simply look empty',
    detail:
      'Unlike search, which explicitly checks for and reports a missing CurseForge API key, the same ' +
      'failure while loading the category list was silently swallowed into an empty list. Without a key ' +
      'set, CurseForge’s category filter therefore just showed nothing, with no explanation why. A ' +
      'missing key is now reported the same way search already does.'
  },
  'netzwerk-fehler-unvollstaendig': {
    title: 'Modrinth error messages were needlessly unclear, and rate-limit wait times were ignored',
    detail:
      'Two related gaps in the same spot: first, error parsing read several known fields from an error ' +
      'response, but not the field Modrinth actually sends its error text in, so every Modrinth error ' +
      'showed up as a bare technical code. Second, on a rate limit (error 429) the launcher always ' +
      'waited a fixed, short amount of time instead of honouring the actual wait time Modrinth or ' +
      'CurseForge sent in the response headers, giving up after roughly three seconds even when the ' +
      'service would have been ready again moments later. Both are fixed now.'
  },
  'cache-verwirft-frische-daten': {
    title: 'A write failure while caching could discard freshly fetched data',
    detail:
      'If writing the cached copy of a version list to disk failed, for instance because there was no ' +
      'space left, that was treated the same as a failed network request: the old, stale cache was used ' +
      'instead, even though the actual request had just successfully delivered fresh data. A write ' +
      'failure while caching is now only logged, the freshly fetched data is used regardless.'
  },
  'datei-import-verwirft-erfolge': {
    title: 'Adding several files at once could lose every one of them over a single broken file',
    detail:
      'When several mod or pack files were selected at once and importing one of them failed, for ' +
      'instance because it was corrupted, the whole operation aborted with an error. Files from the same ' +
      'selection that had already been added successfully were lost from the response, even though they ' +
      'really had been added. Each file is now handled on its own: successful ones are kept, a failed ' +
      'one is reported without discarding the rest.'
  },
  'duplikat-fix-zeigt-falsches-element': {
    title: 'The notice about a duplicate mod could highlight a different item than the fix removed',
    detail:
      'For a mod installed twice, the compatibility check highlights one of the two copies, and the ' +
      'matching automatic fix removes one of them. Which copy was highlighted and which one the fix ' +
      'actually removed could end up different, purely because of the order in which the code computed ' +
      'the two values. No data loss, since a genuine duplicate was removed either way, but potentially ' +
      'confusing. Both now reliably point at the same, older copy.'
  },
  'vorstart-befehl-kein-sigkill': {
    title: 'A pre-launch command that ignores a graceful stop could keep running as an orphan',
    detail:
      'If a configured pre-launch command ran too long, or the launch was cancelled, it used to be ' +
      'stopped gently exactly once. A command that ignores or traps that signal stayed alive as an ' +
      'invisible background process, even though the launcher had already reported the launch as ' +
      'stopped or cancelled. The same two-stage approach (gentle first, forced after a short grace ' +
      'period) has long existed for stopping the game itself; it was missing here. A pre-launch command ' +
      'now gets the same forcing second stage.'
  },
  'download-ohne-pruefsumme-vertraut': {
    title: 'An incompletely downloaded file with no checksum was trusted as complete for good',
    detail:
      'A downloaded file that came with neither a checksum nor a known size counted as complete as soon ' +
      'as it was not empty. If a download broke off incomplete at that point, for instance through a hard ' +
      'interruption mid-transfer, the broken file was accepted as present on the next start and never ' +
      'downloaded again. This limit remains for loader libraries and stays noted in the code as such, ' +
      'there is no official checksum there to compare against. For downloading the Java runtime itself, ' +
      'where the same used to apply, the actual file size is now looked up from Adoptium beforehand and ' +
      'used for verification, both while downloading and when a file already on disk is checked.'
  },
  'java-installation-abbruch-nicht-verdrahtet': {
    title: 'A cancel could be ineffective for a shared Java installation',
    detail:
      'If two instances wait on the same Java installation at once, they share one download. If the ' +
      'second instance cancelled its own launch while the first kept going, its cancel signal was not ' +
      'connected to the download actually in progress: the second instance’s "Cancel" button looked like ' +
      'it worked while the download kept running in the background, and worse, the second instance simply ' +
      'kept waiting until the shared installation finished or failed on its own, regardless of what its ' +
      'own cancel button said. Every waiting instance now has its own, immediately effective cancel; the ' +
      'shared installation itself keeps running as long as at least one other instance is still waiting on ' +
      'it, and only actually stops once nobody is left waiting.'
  },
  'java-installation-verwirft-bei-umbenennen': {
    title: 'A single, transient file error could discard an entire, finished Java installation',
    detail:
      'At the end of a Java installation, the fully extracted and verified folder is moved into its final ' +
      'place. If exactly that last step failed once, for instance because antivirus software briefly held ' +
      'one of the freshly extracted files open, the entire already-downloaded and extracted installation ' +
      'was deleted and started completely over on the next attempt, instead of just retrying that one ' +
      'step. Such a rename attempt is now retried once after a short wait before giving up, proven with a ' +
      'genuinely, briefly locked file.'
  },
  'fehlende-bibliothek-ohne-download-feld': {
    title: 'The check for missing libraries could overlook some cases',
    detail:
      'The check for whether Java libraries needed at launch are actually present only looked at entries ' +
      'that carry a download address. Some version definitions, mainly known from Forge and NeoForge, ' +
      'list libraries with no address of their own because the installer places them itself. If such a ' +
      'file was genuinely missing, it was silently skipped instead of reported as missing, resulting in an ' +
      'unclear error in the middle of launching. Confirmed with a real example of this exact pattern: of ' +
      'two deliberately missing libraries, the old check reported only one, the corrected check both. It ' +
      'now checks every needed library regardless of whether a download address is known.'
  },
  'ordner-abgleich-typ-uebergreifend': {
    title: 'A resource pack, shader pack and datapack with the same name could get swapped during disk reconciliation',
    detail:
      'The ongoing reconciliation between the mod/pack list and what is actually in the folders (run ' +
      'before every launch, every repair, and every compatibility check, among others) compared files by ' +
      'their bare name only, not their type. Resource packs, shader packs and datapacks live in separate ' +
      'folders but often carry generic names like "pack.zip". If two of them happened to share a name, ' +
      'their records got swapped: one folder’s file ended up carrying the other’s metadata, with the ' +
      'wrong type and a shared id. Three related spots with exactly this pattern were already fixed; this ' +
      'fourth one, responsible for the ongoing reconciliation, was still open.'
  },
  'instanz-speichern-vor-bestaetigung-uebernommen': {
    title: 'An instance edit could take effect in memory even though it never reached disk',
    detail:
      'Saving an instance updated the in-memory copy before the actual write to disk was confirmed. If ' +
      'the write failed, for instance because antivirus or an indexer briefly held the file, the launcher ' +
      'kept running with the unsaved state for the rest of the session while the file on disk still held ' +
      'the old one. Only a restart exposed this, when the change had quietly vanished. The exact same ' +
      'pattern had already been found and fixed once for general settings, but was missed for instances. ' +
      'The write now happens first, the in-memory copy only afterwards.'
  },
  'loeschen-verliert-daten-trotz-fehlermeldung': {
    title: 'Deleting could irreversibly remove an instance’s game data and still report failure',
    detail:
      'Deleting an instance removed the actual instance folder (worlds, mods, screenshots) and its ' +
      'backups folder in one combined attempt. If only removing the backups folder failed, for instance ' +
      'because antivirus briefly held a backup file open, the launcher reported the deletion as failed, ' +
      'even though the actual game data was already irreversibly gone by that point. The instance stayed ' +
      'visible in the library, with an internal state no longer matching the files that actually existed. ' +
      'The two steps are now handled separately: if only the backups folder fails, the instance still ' +
      'counts as deleted, and a leftover backups folder is merely logged.'
  },
  'duplizieren-ohne-sperre-waehrend-kopie': {
    title: 'Deleting or repairing an instance while it was being duplicated could produce a broken copy',
    detail:
      'Before duplicating an instance, the launcher checks once whether it is currently running, ' +
      'starting, being repaired, or having its mods worked on. The actual copy afterwards, which can take ' +
      'several seconds for a large modpack or world, held no lock of its own. In that window, a delete or ' +
      'repair of the same source instance could begin while it was still being copied from, potentially ' +
      'producing an incomplete or inconsistent copy. The copy now marks itself busy for its entire ' +
      'duration.'
  },
  'inhalt-hinzufuegen-gross-kleinschreibung': {
    title: 'Re-adding a mod with different capitalisation in the file name could create a duplicate entry',
    detail:
      'Windows and macOS do not distinguish file names by case, but the comparison when adding a content ' +
      'item did. Re-importing an already tracked mod under a different capitalisation of its file name ' +
      '(such as "Mod.jar" instead of "mod.jar", the same physical file) failed to recognise the old ' +
      'record, leaving two lines for the same file until the next disk reconciliation merged them. The ' +
      'comparison is now case-insensitive, matching how the same flow already treats it elsewhere.'
  },
  'reparatur-uebergeht-beschaedigte-lokale-datei': {
    title: 'Repair detected a corrupted, hand-added file but did nothing about it and reported no error',
    detail:
      'For a hand-added mod file with no known source, repair checks its existing checksum. If the file ' +
      'was missing, its record was correctly removed. If it was present but simply corrupted (checksum no ' +
      'longer matches), nothing happened at all: no repair, since there is nothing to re-download for a ' +
      'file with no known source, but also no mention in the final report. The report could therefore ' +
      'read "fine" or "repaired" even though a demonstrably corrupted file sat untouched on disk. This ' +
      'case is now listed in the report as not automatically fixable.'
  },
  'reparatur-meldet-installiert-trotz-fehler': {
    title: 'Repair marked an instance as fully installed even when individual steps had failed',
    detail:
      'At the end of a repair, the instance was always saved as fully installed, regardless of whether ' +
      'any of the eight repair steps itself counted as failed. A network outage in the middle of the core ' +
      'steps (game files, assets, Java) left the instance genuinely incomplete while the saved state still ' +
      'said "fully installed", contradicting its own report right below it. The flag now depends on ' +
      'whether the repair actually completed without a failure; on a failure, the previous state is left ' +
      'unchanged rather than wrongly set to installed.'
  },
  'reparatur-java-pruefung-veralteter-stand': {
    title: 'A Java setting changed during an active repair was still checked against the old value',
    detail:
      'Repair read an instance’s settings once at the very start and worked from that one snapshot for ' +
      'its entire run, which can take several minutes for a larger instance. If someone changed that ' +
      'instance’s fixed Java path or Java version override while it was running, the repair’s Java step ' +
      'still checked against the old setting and could report "Java fine" even though the newly saved ' +
      'setting was never checked at all. This one step now re-reads the settings immediately before the ' +
      'actual check, exactly as the mod step of the same repair already did.'
  },
  'quilt-neueste-version-falsch-ausgewaehlt': {
    title: 'Setting up an instance with Quilt could pick an old prerelease instead of the latest stable version',
    detail:
      'Contrary to what the code assumed, Quilt’s own server for loader versions carries no field marking ' +
      'a version as stable, and the list does not come back in any meaningful order either. Measured ' +
      'live: for an ordinary Minecraft version, an old beta build sat first in the list, with genuinely ' +
      'newer, real releases further back. "Latest stable version" used to be read straight off that first ' +
      'entry, so setting up a new instance with Quilt effectively depended on luck rather than the actual ' +
      'newest version. The list is now sorted by version number itself, and a genuine prerelease is ' +
      'recognised by its name, not by a field Quilt never sends. Fabric is unaffected; its own ' +
      'designation of the recommended version remains authoritative.'
  },
  'forge-installer-url-fuer-alte-versionen-kaputt': {
    title: 'Forge installation failed for several older, commonly modded Minecraft versions',
    detail:
      'Some older Forge releases sit on the official server under a path carrying an extra name suffix. ' +
      'That suffix was stripped while building the version list, to match the version against Forge’s ' +
      'separately maintained list of "recommended" versions, but was never added back when actually ' +
      'downloading the installer. Measured live: the resulting address responded "not found", the ' +
      'correct one, with the suffix, succeeded. This hit exactly the version Forge itself recommends for ' +
      'several older, especially widely modded Minecraft versions (among them 1.7.10, 1.8.9, 1.9.4). ' +
      'Anyone setting up an instance with Forge for one of these versions could not download the ' +
      'installer.'
  },
  'loader-fehler-wird-verschluckt': {
    title: 'A failed mod-loader version lookup was already swallowed by Fabric, Quilt, Forge and NeoForge themselves',
    detail:
      'The instance wizard recently started telling "no loader available for this version" apart from ' +
      '"the lookup itself failed", with a hint and a retry button for the second case. That distinction ' +
      'could never actually trigger: the four functions that perform the real lookup for Fabric, Quilt, ' +
      'Forge and NeoForge each caught every error themselves and silently returned an empty list before ' +
      'the wizard ever got to see the difference. A genuine network problem therefore still looked like a ' +
      'plain absence for all four supported loaders, with none of the intended hint. A failure is now ' +
      'passed through to the wizard instead of being hidden at this point.'
  },
  'safejoin-laufwerkswurzel-bricht': {
    title: 'The central path safeguard could reject every path when the data directory sat directly on a drive root',
    detail:
      'The function that checks every path built from untrusted sources (archives, loader metadata) ' +
      'against escaping its allowed folder compared the result against that folder with a separator ' +
      'always appended. If the allowed folder itself sits directly on a drive or share root (a dedicated ' +
      'drive just for Minecraft data, say), its resolved path already carries a separator, doubling it in ' +
      'the comparison and, as a result, rejecting every path, even a completely harmless one. No known ' +
      'caller uses such a root folder today, so this had no effect so far, but a dedicated drive as a data ' +
      'directory is a real, plausible setup. The comparison now works regardless of whether the allowed ' +
      'folder already carries a trailing separator.'
  },
  'versions-id-reservierter-name': {
    title: 'A version id from a loader metadata server with a reserved Windows name could abort installation hard',
    detail:
      'Windows refuses certain names ("con", "aux", "nul", among others) as file or folder names, ' +
      'regardless of case or file extension. That is already guarded against for instance names, but the ' +
      'same guard was missing for the version id a Fabric/Quilt metadata server or a Forge installer ' +
      'profile supplies. Such an id is used directly as a folder and file name; if it happened to match, ' +
      'or a tampered source deliberately supplied, one of these reserved names, installation aborted on ' +
      'Windows with a raw, confusing filesystem error instead of one of the clear messages this install ' +
      'path otherwise gives. The same guard already used for instance names now applies here too.'
  },
  'schliessen-beendet-laufendes-spiel': {
    title: 'Closing the launcher window could end a running game along with it, even though it was meant to keep going',
    detail:
      'The window’s close button always fully quit the launcher. With an instance running at the ' +
      'time, Minecraft ended up quitting along with it in practice, even when Settings, Game Launch had ' +
      'the option set to keep a running game going. The button simply never checked that setting. It now ' +
      'does: with at least one instance running and nothing explicitly set to close it along with the ' +
      'launcher, the window is now only hidden instead of quitting the launcher, exactly the way it ' +
      'already works for the automatic hide while playing. It reappears on its own once the last running ' +
      'game has ended.'
  },
  'fabric-quilt-pruefsumme-verworfen': {
    title: 'A checksum Fabric or Quilt supplied was never read',
    detail:
      'For libraries that bring their own maven address instead of a ready-made download URL, the usual ' +
      'case for Fabric and Quilt, the launcher built the download with no checksum and no expected size, ' +
      'even though both sit right next to each other in the very same loader metadata. The internal data ' +
      'type for these libraries simply did not know the fields existed. Anyone able to reach or intercept ' +
      'the Fabric or Quilt maven server could have substituted a wrong file for either of the two most ' +
      'used loaders without the launcher noticing. The checksum is now carried through and checked ' +
      'whenever the source supplies one.'
  },
  'zip-entpacken-ohne-groessendeckel': {
    title: 'A modpack with one heavily compressed file could crash the launcher',
    detail:
      'When unpacking a modpack’s extra files (for instance custom configs from a .mrpack or a CurseForge ' +
      'package), every file was fully unpacked into memory without first checking how large it would ' +
      'actually become. A single, deliberately tiny but extremely heavily compressed file inside an ' +
      'otherwise ordinary-looking modpack could have demanded several gigabytes of memory during import ' +
      'and crashed the launcher. Every extraction point in the program now checks the declared size ' +
      'against a limit first.'
  },
  'instanzbild-pfad-nicht-abgesichert': {
    title: 'A custom instance icon or background could in theory escape its intended folder',
    detail:
      'The function that turns a stored icon or background reference into an actual file path used a ' +
      'plain path join at this one spot instead of the checked function used everywhere else in the ' +
      'program for exactly this purpose. A reference containing "../" segments could have pointed at a ' +
      'file outside the icon folder. Nothing in the launcher’s ordinary use could trigger this, only an ' +
      'unusual value forced in from outside. The spot now uses the same checked function as the rest of ' +
      'the program.'
  },
  'java-test-kanal-ohne-einschraenkung': {
    title: 'An internal channel never used by the interface could run any file at all',
    detail:
      'A technical channel meant to check a Java installation at a given path only checked that some ' +
      'file existed there, then ran it. There was no check that it was actually a Java installation. ' +
      'This channel was never called by the launcher’s own interface at any point. Since it still ' +
      'existed, it was removed entirely rather than merely restricted. The actual Java detection, which ' +
      'only ever checks paths it found itself, is unaffected.'
  },
  'sicherungs-pfad-ohne-instanzpruefung': {
    title: 'Three backup functions did not check whether the given instance actually exists',
    detail:
      'Listing backups, deleting a backup, and restoring a backup built the affected folder path ' +
      'directly from the given instance id, without first checking, the way a nearby function in the ' +
      'same area already did, that this id belongs to an instance that genuinely exists. Nothing in the ' +
      'launcher’s ordinary use could trigger this, since it always already works from an opened or ' +
      'listed, so genuine, instance there. All three now check that the instance exists first, exactly ' +
      'like the fourth, comparable spot already did.'
  },
  'download-umleitung-ohne-ziel-einschraenkung': {
    title: 'A download could be redirected to an address on the user’s own network',
    detail:
      'When a mod or modpack file is downloaded from an address that redirects to another one, the ' +
      'launcher followed that redirect without checking where it actually leads. A manipulated download ' +
      'address could have triggered a request to an address on the user’s own network (for instance the ' +
      'machine itself or another device on the same network), though nothing beyond a single, harmless ' +
      'request would have resulted. Redirects to such addresses are now refused.'
  },
  'einstellungsdatei-ohne-eingeschraenkte-rechte': {
    title: 'The settings and account files were saved without restricted file permissions',
    detail:
      'The files holding settings and account data were written with the operating system’s default ' +
      'permissions. On a machine shared between several user accounts, mainly on Linux or macOS, another ' +
      'account on the same machine could have read these files. On Windows this matters much less, due ' +
      'to the usual folder inheritance of one’s own user profile. Both files are now written readable ' +
      'only by the owning account.'
  },
  'curseforge-schluessel-unverschluesselt': {
    title: 'A custom CurseForge API key sits unencrypted in the settings file',
    detail:
      'Unlike the Microsoft sign-in data, a custom CurseForge API key that has been entered is not ' +
      'protected by the operating system’s encryption, only stored as plain text. The field only ' +
      'matters to anyone who entered their own key in the first place. Since 1.0.26 the key is ' +
      'encrypted just like the sign-in data, one already saved on the first start. Where the operating ' +
      'system offers no encryption, as on some Linux systems, it stays stored readable as before.'
  },
  'sicherung-ordner-liste-ohne-pruefung': {
    title: 'The folder list for backing up and restoring was not limited to the real backup folders',
    detail:
      'Which subfolders of an instance a backup covers (worlds, config, mods and so on) is stored as ' +
      'a short list of folder names and read back both when creating and when restoring a backup. ' +
      'This list was inserted into file paths unchecked. A list with "../" segments could therefore ' +
      'have packed a folder outside the instance when creating a backup, and moved a folder outside ' +
      'the instance when restoring one. Nothing in the launcher’s ordinary use could trigger this, ' +
      'since only the six intended folder names are ever offered there. Both spots now accept only ' +
      'those six known names, anything else is dropped.'
  },
  'instanz-aktualisieren-ohne-feldbeschraenkung': {
    title: 'Editing an instance was not limited to the fields meant for it',
    detail:
      'An instance’s name, description, group, appearance, settings and favourite status can be ' +
      'changed through a dedicated edit call. The function behind it, however, actually accepted any ' +
      'field handed to it, not only those six, because the restriction only existed as a type ' +
      'declaration, never enforced at runtime. Nothing in the launcher’s ordinary use could trigger ' +
      'this, since the interface never sends more than those six fields. The function now accepts ' +
      'only those six fields, regardless of whatever else is sent along with them.'
  },
  'inhalt-umbenennen-ohne-pruefung': {
    title: 'Enabling and disabling a mod or a pack did not check the file name',
    detail:
      'Every other spot that touches a mod, resource pack, shader pack or data pack file first reduces ' +
      'its name to a bare file name with no folder parts. Enabling and disabling one (adding or ' +
      'removing the extension Minecraft recognises as disabled) did not do that and built the path ' +
      'straight from the stored name. Nothing in the launcher’s ordinary use could trigger this, since ' +
      'a file name only ever arrives there already cleaned up. This spot now uses the same check as ' +
      'the rest of the program.'
  },
  'reparatur-abbrechen-wirkungslos': {
    title: 'A repair could not really be cancelled',
    detail:
      'Clicking Cancel only stopped the first steps of a repair. Re-downloading mods and cleaning up kept ' +
      'running in the background, and the task list even said "Done" at the end. From 1.0.20 every step ' +
      'stops on cancel, and the task list says plainly that it was cancelled.'
  },
  'reparatur-kaputte-versionsdatei': {
    title: 'The repair could not replace a damaged version file',
    detail:
      'If an instance’s version description was present but damaged, the repair noticed it but left the ' +
      'file in place, so every later attempt failed at the same spot. From 1.0.20 an unreadable version ' +
      'file is removed and downloaded again.'
  },
  'reparatur-bericht-verloren': {
    title: 'The repair stopped entirely on single errors instead of listing them in its report',
    detail:
      'Some repair steps, such as recreating the natives folder, did not catch errors. A file briefly locked ' +
      'by a virus scanner was enough to replace the step-by-step report with a bare "Repair failed". From ' +
      '1.0.20 every error shows up as its own step and the remaining steps carry on.'
  },
  'reparatur-ohne-pruefsumme': {
    title: 'The repair missed damaged files that came without a checksum',
    detail:
      'Some CurseForge mods and some libraries come without a checksum. The repair only checked that such ' +
      'files exist, not that they are intact. From 1.0.20 it compares the file size in that case and checks ' +
      'that a jar archive can actually be opened.'
  },
  'client-jar-fehlt-unklarer-absturz': {
    title: 'A missing game file led to an incomprehensible crash',
    detail:
      'If Minecraft’s own main file was missing, for example after an interrupted download, the launcher ' +
      'started the game anyway and Java stopped with a cryptic message. From 1.0.20 this is caught before ' +
      'launch and reported with a hint to repair the instance.'
  },
  'fenstergroesse-alte-versionen': {
    title: 'The configured window size had no effect before Minecraft 1.13',
    detail:
      'Width and height from the instance settings were only passed to newer Minecraft versions. Older ' +
      'versions always started at their default size. From 1.0.20 the setting applies to every version.'
  },
  'stoppen-fehlgeschlagen-absturz-verschluckt': {
    title: 'A failed stop could hide a later crash',
    detail:
      'If "Stop" could not end a game, for example because security software prevented it, the launcher ' +
      'still remembered that a stop was requested. If the same game then really crashed, that counted as ' +
      'an intended stop and no crash message appeared. From 1.0.20 a failed stop is reported and no longer ' +
      'counted as a stop.'
  },
  'java-ersatz-falsche-version': {
    title: 'With Java management switched off, an unsuitable Java could be picked',
    detail:
      'If an instance needed Java 8 and only a newer Java up to version 12 was installed, the launcher used ' +
      'that instead. That exact jump reliably crashes old Forge versions. From 1.0.20 there is no stand-in ' +
      'for Java 8 any more, just a clear message.'
  },
  'forge-versionsliste-unsortiert': {
    title: 'The list of Forge versions was not sorted properly',
    detail:
      'Forge does not deliver its version list in one consistent order. The launcher relied on it, so new ' +
      'and old builds were mixed up in the Forge build picker. From 1.0.20 the launcher sorts the list ' +
      'itself, newest first.'
  },
  'forge-installer-ohne-pruefung': {
    title: 'The Forge installer could run without a checksum',
    detail:
      'If fetching the checksum for the Forge or NeoForge installer failed, the launcher downloaded and ran ' +
      'the installer anyway. From 1.0.20 the checksum is retried several times, and without it the ' +
      'installation stops with a clear message.'
  },
  'mod-schalten-waehrend-update': {
    title: 'Toggling a mod during its update could leave an orphaned file',
    detail:
      'While a mod was updating it could still be switched on and off. When both happened together, the ' +
      'update could overwrite the change and leave a file behind that the launcher then listed as an ' +
      'unknown mod. From 1.0.20 toggling and updating wait for each other.'
  },
  'duplikat-erkennung-nach-namen': {
    title: 'The compatibility check could suggest removing an unrelated mod with the same name',
    detail:
      'Duplicate mods were detected by name alone. Two different mods sharing a name counted as a duplicate, ' +
      'and the offered fix would have deleted one of them. From 1.0.20 removal is only offered when it is ' +
      'certainly the same mod. A mere name match gets a note without a delete button.'
  },
  'instanz-kopie-ohne-bild': {
    title: 'A duplicated instance lost its custom icon and background',
    detail:
      'Duplicating copied the game files but not the instance’s own images, so the copy showed the ' +
      'default icon. From 1.0.20 icon and background are copied along.'
  },
  'instanz-kopie-waehrend-modaenderung': {
    title: 'Duplicating could collide with mod changes happening at the same time',
    detail:
      'While a large instance was being copied, mods could still be installed or updated on it. Copying ' +
      'could then fail or produce a copy with half-changed mods. From 1.0.20 mod changes wait until copying ' +
      'is done.'
  },
  'instanz-loeschen-halb': {
    title: 'Deleting an instance could leave it half deleted',
    detail:
      'If a virus scanner briefly held a file during deletion, deleting stopped halfway. The launcher kept ' +
      'showing the instance as complete even though part of its files were already gone. From 1.0.20 ' +
      'deletion is retried, and after a failure the list shows the real state.'
  },
  'mod-abgleich-bricht-ab': {
    title: 'The mod list scan stopped when a file vanished during it',
    detail:
      'If a file in the mods folder was deleted or moved right during the scan, for example by cloud sync, ' +
      'the whole scan failed. From 1.0.20 that one file is skipped.'
  },
  'gross-kleinschreibung-doppelte-mods': {
    title: 'Two mod files differing only in upper and lower case were mixed up',
    detail:
      'When two such files sat in the same folder, both got the same entry. Removing or toggling one then ' +
      'hit both entries although only one file changed. From 1.0.20 each file gets its own entry.'
  },
  'update-nach-rueckstufung': {
    title: 'After a deliberate downgrade, no updates were shown any more',
    detail:
      'Installing an older version of a mod through "Choose version" often meant no update was ever shown ' +
      'for that mod again. The comparison used the install time instead of the release date of the ' +
      'installed version. From 1.0.20 the release date counts.'
  },
  'versionswechsel-alte-datei-bleibt': {
    title: 'Switching a mod’s version could leave the old file behind',
    detail:
      'If the old file was briefly locked while switching to another version, it stayed next to the new ' +
      'one. Two files of the same mod make Minecraft crash on the next start. From 1.0.20 the deletion is ' +
      'retried, and if it still fails the new file is not left half registered.'
  },
  'modrinth-abhaengigkeit-verschwindet': {
    title: 'A required dependency could drop out without a warning',
    detail:
      'If a Modrinth mod pointed to a dependency whose version had since been withdrawn, that dependency ' +
      'silently fell off the list. The warning that the game may not start without it therefore never ' +
      'appeared. From 1.0.20 it does.'
  },
  'curseforge-modpack-fehlende-dateien-still': {
    title: 'A CurseForge modpack import kept quiet about missing mods',
    detail:
      'If single files of a modpack were no longer available on CurseForge, that only showed briefly in the ' +
      'task list and was gone before the import finished. From 1.0.20 a message naming the missing mods ' +
      'stays visible.'
  },
  'import-version-ungeprueft': {
    title: 'The Minecraft version from imported modpacks and folders was not checked',
    detail:
      'On import, the stated Minecraft version was taken over unchecked and later used as a folder name. A ' +
      'crafted modpack could have used that to reach paths outside the launcher folder. From 1.0.20 such ' +
      'values are rejected.'
  },
  'import-installiert-ohne-spieldateien': {
    title: 'An imported instance could count as installed although game files were missing',
    detail:
      'An import ran two setups side by side, one for Minecraft itself and one for the mods. If the first ' +
      'failed, the second could still mark the instance as ready, and the first launch failed for no ' +
      'visible reason. From 1.0.20 an instance only counts as installed once both succeeded.'
  },
  'kopie-haengt-bei-einrichtung': {
    title: 'A copy made during setup stayed stuck',
    detail:
      'Duplicating an instance while it was still being set up produced a copy that showed "setting up" ' +
      'forever. From 1.0.20 duplicating is only possible once setup is finished.'
  },
  'wiederherstellung-rueckabwicklung-unvollstaendig': {
    title: 'A failed restore could leave leftovers behind',
    detail:
      'When a restore failed, the launcher sometimes reported that the previous state was back although ' +
      'half-extracted folders remained. From 1.0.20 the message says exactly what could not be cleaned up.'
  },
  'sicherung-folgt-verknuepfungen': {
    title: 'Backups containing linked folders could not be restored',
    detail:
      'If a backed-up folder contained a link pointing outside the instance, the backup was still created ' +
      'as successful but could never be restored. From 1.0.20 such links are skipped and reported while ' +
      'backing up.'
  },
  'wiederherstellung-entpackt-alles': {
    title: 'A restore could write more than had been protected beforehand',
    detail:
      'Restoring always extracted the whole archive, while only the folders listed in the backup’s index ' +
      'were protected and rolled back. With older backups the two could differ. From 1.0.20 only what is ' +
      'protected gets extracted.'
  },
  'sicherungen-behalten-nicht-rueckwirkend': {
    title: 'Lowering the number of kept backups only took effect later',
    detail:
      'When the number of automatic backups to keep was lowered, older backups stayed until the same ' +
      'instance got its next one. From 1.0.20 they are cleaned up right away.'
  },
  'aufnahme-falsche-instanz': {
    title: 'With two games running, the recording key recorded the wrong one',
    detail:
      'With two instances running, the key always recorded the one started first, not the one started last ' +
      'that is usually being played. The message did not name the instance. From 1.0.20 the most recently ' +
      'started one is recorded and named in the message.'
  },
  'verknuepfungen-zwei-links-verloren': {
    title: 'Two Launch Gabi links opened in quick succession: the first one got lost',
    detail:
      'If two links or shortcuts arrived almost at once while the program was starting, the second ' +
      'overwrote the first. From 1.0.20 both are carried out in order.'
  },
  'datenverzeichnis-ungueltig-gespeichert': {
    title: 'A data folder the launcher could not write to was accepted anyway',
    detail:
      'Choosing a data folder in the settings that the launcher is not allowed to write to still saved the ' +
      'choice, after which all instances seemed to have vanished. From 1.0.20 the folder is checked first ' +
      'and the old one stays if there is a problem.'
  },
  'anmeldung-verschluesselung-wechsel': {
    title: 'An unnecessary sign-in when the system’s encryption changed',
    detail:
      'Whether sign-in data is stored encrypted was noted only once for two separate keys. If the system’s ' +
      'encryption, such as the keyring on Linux, was available one time and not the next, the note no ' +
      'longer matched and a new sign-in was needed. From 1.0.20 it is noted for each key separately.'
  },
  'startseite-wieder-aktiviert': {
    title: 'The custom start screen switched itself back on after being deselected in Minecraft',
    detail:
      'Deactivating the start screen pack inside Minecraft had it silently reactivated on the next launch. ' +
      'From 1.0.20 the launcher respects that choice.'
  },
  'escape-schliesst-zwei-fenster': {
    title: 'Escape in quick search also closed the window underneath',
    detail:
      'With a window open, such as the Microsoft sign-in, and quick search (Ctrl+K) on top of it, Escape ' +
      'closed both at once and cancelled the sign-in. From 1.0.20 Escape only closes quick search.'
  },
  'zahlen-mit-punkt': {
    title: 'In the German interface, sizes showed a point instead of a comma',
    detail:
      'File and memory sizes appeared as "1.5 GB" instead of the German "1,5 GB". From 1.0.20 they use German ' +
      'notation.'
  },
  'assistent-ungueltige-kombination': {
    title: 'The wizard could create an instance with a loader version that does not exist',
    detail:
      'While the wizard was still checking which loaders exist for a Minecraft version, the instance could ' +
      'already be created, even with a combination that does not exist. From 1.0.20 it only continues once ' +
      'the check is done and the choice is valid.'
  },
  'assistent-snapshot-bleibt': {
    title: 'The wizard kept a snapshot selected after snapshots were hidden',
    detail:
      'If a snapshot was selected and snapshots were then hidden, it stayed selected out of sight and was ' +
      'created that way. From 1.0.20 the choice jumps to the newest regular version instead.'
  },
  'arbeitsspeicher-regler-ohne-grenze': {
    title: 'The memory slider allowed more than the computer has',
    detail:
      'The memory sliders went up to 16 or 32 GB depending on where they were, regardless of installed ' +
      'memory. From 1.0.20 every slider ends at the memory actually present.'
  },
  'datapacks-ohne-wirkung': {
    title: 'Installed datapacks had no effect in any world',
    detail:
      'Datapacks went into a collection folder of the instance and showed as installed. Minecraft only ' +
      'reads datapacks from a world\u2019s own folder, though, and they were never copied there. From 1.0.20 ' +
      'the launcher asks which world a datapack should go into, and already installed datapacks can be ' +
      'assigned to a world afterwards.'
  },
  'sicherung-grosse-welten-speicher': {
    title: 'Backing up large worlds could freeze or crash the launcher',
    detail:
      'Creating a backup loaded the entire content into memory at once and only wrote it at the end. With ' +
      'worlds of several gigabytes there was not enough memory for that. From 1.0.20 it is written file by ' +
      'file, whatever the size.'
  },
  'wiederherstellung-absturz-daten-versteckt': {
    title: 'After a crash during a restore, the worlds sat hidden in the backup folder',
    detail:
      'A restore first moves the existing folders aside. If the launcher or the computer crashed right then, ' +
      'those folders stayed in a hidden holding folder and nothing brought them back, which looked like lost ' +
      'worlds. From 1.0.20 the launcher notices this on the next start and restores the previous state.'
  },
  'sicherung-ohne-fortschritt': {
    title: 'Backups and restores showed no progress',
    detail:
      'While a backup was created or restored, only a spinner turned. With large worlds that looked like a ' +
      'frozen window. From 1.0.20 the task list shows the progress.'
  },
  'jvm-argumente-anfuehrungszeichen': {
    title: 'Java arguments with quotes in the middle of a value arrived broken',
    detail:
      'An argument like -Dpath="C:\\Program Files\\x" was passed to Java with a leftover quote, and the launch ' +
      'failed for no visible reason. From 1.0.20 quotes are removed properly anywhere in the argument.'
  },
  'datenordner-wechsel-waehrend-spiel': {
    title: 'The data folder could be changed while a game was running',
    detail:
      'Changing the data folder in the settings while Minecraft was running made the launcher lose track of ' +
      'the running game: stopping it and the live log no longer worked. From 1.0.20 the change is only ' +
      'possible once no game is running.'
  },
  'ordner-oeffnen-laufwerkswurzel': {
    title: '"Open folder" failed when the data folder sat directly on a drive',
    detail:
      'With the data folder directly on a drive such as D:\\, every button that opens a folder claimed the ' +
      'path was outside the launcher folders. From 1.0.20 they work there too.'
  },
  'curseforge-download-gesperrt-rohe-meldung': {
    title: 'A CurseForge mod that cannot be downloaded showed only a technical error',
    detail:
      'Some authors do not allow downloads through other programs on CurseForge. Installing such a mod only ' +
      'showed a raw HTTP message. From 1.0.20 the launcher explains that the mod is only available from its ' +
      'CurseForge page.'
  },
  'kompatibilitaet-einzeln-waehrend-alle': {
    title: 'Fixes in the compatibility window could be started twice',
    detail:
      'While "Fix all automatically" was running, the individual fix buttons stayed clickable. Both runs ' +
      'then got in each other\u2019s way and the window could show the wrong state. From 1.0.20 the buttons ' +
      'are locked while a fix runs.'
  },
  'startseite-spielen-tastatur': {
    title: 'The play button on the home page tiles could not be reached by keyboard',
    detail:
      'On the "Recently played" tiles an instance could only be started or stopped directly with the mouse. ' +
      'From 1.0.20 the keyboard works too.'
  },
  'log-datei-tageswechsel': {
    title: 'The launcher log did not move to a new day and stopped after errors',
    detail:
      'If the launcher stayed open past midnight, it kept writing to the previous day\u2019s log file. After a ' +
      'brief write error, such as a full disk, it logged nothing at all until restarted. From 1.0.20 each day ' +
      'starts a new file, and writing is retried after an error.'
  },
  'versionsauswahl-hervorhebung-fehlt': {
    title: 'The version picker did not highlight the installed version',
    detail:
      'The currently installed version was meant to be highlighted in the list, but the highlight was ' +
      'missing. From 1.0.20 it shows.'
  },
  'einstellungen-ungespeichert-blitzt': {
    title: 'After saving instance settings, "unsaved changes" flashed up briefly',
    detail:
      'If saving corrected a value, such as an empty window width, the unsaved changes bar appeared briefly ' +
      'although everything was saved. Not any more from 1.0.20.'
  },
  'startseite-snapshot-paketformat': {
    title: 'The custom start screen said "made for another version" on snapshots',
    detail:
      'On Minecraft snapshot versions the start screen pack was built with too old a pack format, and ' +
      'Minecraft showed a note about it. From 1.0.20 snapshots get the right format as well.'
  },
  'java-download-ohne-pruefsumme': {
    title: 'Downloaded Java was accepted without a checksum',
    detail:
      'When the launcher installed Java itself, it only compared the file with its size, not with the ' +
      'checksum Adoptium provides. A Java version altered on the way would have been run unnoticed on ' +
      'every game start. From 1.0.20 the checksum is verified, and nothing is installed without a ' +
      'matching one.'
  },
  'modpack-vorschau-speicher': {
    title: 'A crafted modpack file could take up a lot of memory',
    detail:
      'Opening a .mrpack or CurseForge file unpacked its description file without a size limit. A ' +
      'small crafted file could take up hundreds of megabytes already in the preview, and archives ' +
      'with a huge number of files were unpacked without a cap. From 1.0.20 fixed limits apply there ' +
      'too.'
  },
  'startbefehle-ohne-bestaetigung': {
    title: 'Custom launch commands and Java paths ran without a confirmation of their own',
    detail:
      'A wrapper command, a pre-launch command or a custom Java path ran as soon as it was in the ' +
      'instance settings, the Java path already when opening the instance page. They could not be set ' +
      'from outside, but a future flaw in the interface could have used them directly. From 1.0.20 the ' +
      'launcher asks in a window of its own before a new or changed command runs for the first time.'
  },
  'dateinamen-versteckte-datenstroeme': {
    title: 'File names with a colon could attach hidden data to mods',
    detail:
      'A file name like "mod.jar:something", from a mod provider or a modpack, was not rejected. ' +
      'Windows creates a hidden data stream on the file for that, invisible in Explorer. From 1.0.20 ' +
      'such names are rejected.'
  },
  'mrpack-downloads-beliebige-server': {
    title: 'Modrinth modpacks could download files from any server',
    detail:
      'A .mrpack file can bring download addresses for its mods. The launcher did not check that they ' +
      'point to the servers Modrinth allows and also accepted unencrypted addresses. From 1.0.20 the ' +
      'allowed server list from the Modrinth specification applies, and only encrypted connections.'
  },
  'anmeldung-fehler-im-protokoll': {
    title: 'Error responses from the Microsoft sign-in were written to the log unredacted',
    detail:
      'When signing in failed, the launcher wrote the server’s response to its log file, and it can ' +
      'contain the account’s email address. Error reports also kept part of sign-in tokens. From ' +
      '1.0.20 both are redacted.'
  },
  'link-startet-ohne-rueckfrage': {
    title: 'A Launch Gabi link from a website started an instance without asking',
    detail:
      'A link of the form launchgabi://launch/... started the named instance directly as soon as the ' +
      'browser passed it on. From 1.0.20 the launcher asks first whether the instance should really ' +
      'start. Your own desktop shortcuts still start without asking.'
  },
  'verknuepfung-reservierter-name': {
    title: 'A desktop shortcut for an instance named "CON" or similar could not be created',
    detail:
      'Windows reserves names such as CON, NUL or COM1. If an instance had such a name, creating its ' +
      'shortcut failed with an unclear message. From 1.0.20 the shortcut gets an adjusted name ' +
      'instead.'
  },
  'anmeldung-erneuern-verliert-token': {
    title: 'A brief connection drop while renewing the sign-in could sign an account out for good',
    detail:
      'Renewing the sign-in makes requests to Microsoft, Xbox and Minecraft one after another. If one ' +
      'of the later requests failed, the freshly issued Microsoft key was lost while the old one was ' +
      'already invalid. The next attempt then required a full new sign-in for no visible reason.'
  },
  'quilt-findet-fabric-mods-nicht': {
    title: 'Quilt instances did not find or install mods tagged only for Fabric',
    detail:
      'Quilt can load Fabric mods, and the launcher also shows such versions as compatible. Search ' +
      'still filtered them out, "Install latest" reported no matching version, and updates for such ' +
      'mods were never shown.'
  },
  'fenster-schliessen-bricht-start-ab': {
    title: 'Closing the window while a game was still being prepared silently aborted the launch',
    detail:
      'While a game is still downloading files or Java, no game process exists yet. Closing the window ' +
      'in that phase quit the whole launcher, and the launch vanished without a message.'
  },
  'live-log-bleibt-nach-fehler-offen': {
    title: 'The live log window stayed open when the launch failed before the game started',
    detail:
      'If a launch failed before Minecraft ran, for example without a selected account or because of a ' +
      'compatibility block, the live log window stayed open showing "No output yet" and had to be ' +
      'closed by hand every time.'
  },
  'live-log-springt-nach-unten': {
    title: 'The live log kept jumping to the bottom while scrolling up',
    detail:
      'While the game was writing output, every new line pulled the view back to the end. Older lines, ' +
      'such as an error while loading mods, were hard to read.'
  },
  'instanz-einstellungen-gehen-verloren': {
    title: 'Unsaved instance settings were lost when switching tabs',
    detail:
      'Changing something in an instance’s settings and then switching to another tab lost the changes ' +
      'without any warning.'
  },
  'eigenes-bild-wird-zurueckgesetzt': {
    title: 'A custom instance image was reset on the next save',
    detail:
      'After choosing "Custom image", the next save of the instance settings or "Remove background" ' +
      'replaced the new image with the previous icon again.'
  },
  'arbeitsspeicher-ueber-ram': {
    title: 'PCs with little memory got more assigned than they have',
    detail:
      'On a computer with less than 4 GB, the slider during setup and when creating an instance showed ' +
      'a fitting value, but 4 GB were saved, which can make the game fail to start.'
  },
  'mod-update-doppelt-startbar': {
    title: 'In the mods overview a running update could be started a second time',
    detail:
      'Clicking "Update" on two mods in quick succession removed the spinner from the first one. Its ' +
      'button became clickable again while the update was still running, and a second click started it ' +
      'again in parallel.'
  },
  'mod-update-gleicher-dateiname': {
    title: 'Mods that keep the same file name never showed an update',
    detail:
      'Some mods publish new versions under the same file name. The launcher took such a version for ' +
      'the one already installed and never offered the update.'
  },
  'lokale-datei-nicht-entfernbar': {
    title: 'An added file with certain names could no longer be removed',
    detail:
      'On macOS and Linux, "Add files" accepted files such as "con.jar" or names with a trailing ' +
      'space. Afterwards they could neither be disabled nor removed, and the size display of the whole ' +
      'instance stopped working.'
  },
  'shader-warnung-fehlt': {
    title: 'The "shaders without a shader mod" warning was missing for some mod files',
    detail:
      'If any mod’s name happened to contain "iris", "oculus" or "optifine", the launcher assumed a ' +
      'shader mod was present. Shader packs then did nothing, without the compatibility check pointing ' +
      'it out.'
  },
  'jetzt-updaten-ohne-pruefung': {
    title: '"Update now" before launching skipped the compatibility check afterwards',
    detail:
      'After updating outdated mods from the prompt before launching, the game started without ' +
      'checking again. If an update made two mods incompatible, there was no warning anymore.'
  },
  'verknuepfung-doppelklick-fehler': {
    title: 'Double-clicking a desktop shortcut reported a launch error',
    detail:
      'When a second launch request arrived while the first was still running, the launcher tried to ' +
      'start the instance twice and showed "could not be started" although the game started normally.'
  },
  'konten-still-verloren': {
    title: 'A damaged accounts file silently deleted all saved accounts',
    detail:
      'If the file with the accounts or settings could not be read, for example after a power cut, the ' +
      'launcher started empty without notice and overwrote the file on the next save. Recovering it ' +
      'was no longer possible afterwards.'
  },
  'mrpack-export-ohne-sha512': {
    title: 'Exported .mrpack files were missing a required checksum',
    detail:
      'The Modrinth format requires a SHA-512 checksum next to SHA-1 for every file. The export only ' +
      'wrote SHA-1, so other launchers or Modrinth itself could reject the pack or warn about it.'
  },
  'java-auswahl-zeigt-automatisch': {
    title: 'A pinned Java version that no longer exists was shown as "Automatic"',
    detail:
      'If the Java installation pinned for an instance was removed or moved, the selection showed ' +
      '"Manage automatically" while the old path still applied and the launch failed on it.'
  },
  'einstellung-nicht-gespeichert-angezeigt': {
    title: 'A setting that was not saved stayed visible in the interface',
    detail:
      'If saving a slider setting failed, for example because the file was locked, the error message ' +
      'disappeared again while the slider kept showing the new value.'
  },
  'installieren-link-oeffnet-mod-nicht': {
    title: '"Install with Launch Gabi" did not open the chosen mod',
    detail:
      'An install link from a mod page only led to the general search. Which mod was meant got lost, ' +
      'and you had to search for it yourself.'
  },
  'sortierung-nach-mehr-laden': {
    title: 'Search sorting was wrong after "Load more"',
    detail:
      'With Modrinth and CurseForge together, newly loaded results were only sorted among themselves ' +
      'and appended at the bottom. A newer or more popular entry could end up below older ones.'
  },
  'update-installiert-beta': {
    title: 'An automatic update could choose a beta over a stable version',
    detail:
      'If there was no mod version for the exact Minecraft version, the launcher took the newest one ' +
      'from the same version line, even when that was a beta or alpha and a stable version was ' +
      'available.'
  },
  'forge-gleichzeitig-pruefsummenfehler': {
    title: 'Two Forge instances created at the same time could report a false checksum error',
    detail:
      'If two instances with the same Forge or NeoForge build were created shortly after each other, ' +
      'both installations wrote to the same files at once. One could report "written incorrectly" or ' +
      'leave a damaged file behind.'
  },
  'quilt-aeltere-beta': {
    title: 'For new Minecraft versions Quilt could suggest an older beta',
    detail:
      'While only beta builds of Quilt or Fabric existed for a Minecraft version, they were not sorted ' +
      'by their number. An older beta instead of the newest one could be suggested.'
  },
  'aufnahme-stoppt-nicht': {
    title: 'A recording kept running after the game ended if the launcher was restarted in between',
    detail:
      'If a game kept running across a launcher restart and was recorded in fullscreen, the launcher ' +
      'did not notice the game ending. The recording kept filming the empty desktop until the ' +
      'configured maximum length.'
  },
  'aufnahme-beim-beenden-unvollstaendig': {
    title: 'A just finished recording could stay incomplete when closing the launcher',
    detail:
      'Quitting the launcher right after stopping a recording could lose the last seconds or the ' +
      'length information, without any hint that the file was incomplete.'
  },
  'aufnahme-fremdes-fenster': {
    title: 'Recording could capture another window with "Minecraft" in its title',
    detail:
      'The launcher simply looked for a window whose title contains "Minecraft". A browser tab or ' +
      'video with that word could be recorded instead of the game.'
  },
  'abbrechen-haengt-bei-assets': {
    title: 'Cancelling could hang for minutes while loading the asset list',
    detail:
      'The list of game resources was the only file loaded without a way to cancel. On a slow ' +
      'connection "Cancel" only reacted there after several minutes.'
  },
  'downloads-ignorieren-wartezeit': {
    title: 'Large installs could fail needlessly when servers were overloaded',
    detail:
      'When a server asked to wait for a certain time, the launcher ignored it for file downloads and ' +
      'retried too quickly. All attempts could then fail with "Download failed".'
  },
  'update-neustart-ohne-hinweis': {
    title: 'An already downloaded update could restart the launcher without a visible notice',
    detail:
      'If an update was already downloaded, it could be installed right after start before the ' +
      'interface was ready. The "restarting shortly" notice was lost, and the window briefly ' +
      'disappeared without explanation.'
  },
  'sicherung-waehrend-reparatur': {
    title: 'A backup could contain half-written mods',
    detail:
      'A backup could be created while a repair or a mod update was writing files. It could then ' +
      'contain an incomplete mod file that causes problems when restored.'
  },
  'verknuepfung-langer-name': {
    title: 'Shortcuts for instances with a very long name could not be created',
    detail:
      'A very long instance name, for example from a modpack, was used as the file name without ' +
      'shortening it. Windows rejected that, and the message did not say why.'
  },
  'ordnerimport-abgebrochen-unvollstaendig': {
    title: 'A cancelled folder import left an instance that looked complete',
    detail:
      'When importing an instance folder was cancelled, the instance stayed with the files copied so ' +
      'far and looked like a normal instance. Worlds or mods in it could be incomplete.'
  },
  'meldung-hinzufuegen-ohne-umlaut': {
    title: 'In the German interface, an error message spelled a word without its umlaut',
    detail:
      'Trying to add files to an instance while the game was running showed a message with a ' +
      'misspelled German word.'
  },
  'changelog-farben-fehlen': {
    title: 'Dates and short descriptions in the changelog were not set apart',
    detail:
      'In the changelog, for screenshots without a preview and in expanded error reports, dates and ' +
      'secondary text were meant to appear dimmed. The colors for that were never defined, so the ' +
      'text appeared in the normal color.'
  },
  'suche-tooltip-fehlt': {
    title: 'The "Ctrl K" hint on the title bar search button never appeared',
    detail:
      'The search button at the top of the window was meant to show its keyboard shortcut on hover. ' +
      'The hint was set but never displayed.'
  },
  'mod-entfernen-ohne-rueckfrage': {
    title: 'A mod could be deleted by a misclick without confirmation',
    detail:
      'The trash button next to a mod’s on/off switch deleted the file immediately and permanently, ' +
      'without asking. In long lists a misclick lost the mod.'
  },
  'datenordner-wechsel-ohne-warnung': {
    title: 'Changing the data folder made it look as if all instances had disappeared',
    detail:
      'After changing the data folder the launcher immediately showed the new, empty folder. That ' +
      'existing instances are not moved was only mentioned afterwards in a briefly visible message.'
  },
  'fehlermeldung-technischer-vorspann': {
    title: 'Error messages started with a technical prefix',
    detail:
      'Many error messages of the launcher began with "Error invoking remote method ..." before the ' +
      'actual text. Also, cancelling a Microsoft sign-in showed an error message although it was ' +
      'only cancelled.'
  },
  'versionswahl-schaltet-mod-ein': {
    title: 'Choosing another version turned a disabled mod back on',
    detail:
      'Choosing a different version of a disabled mod via "Choose version..." turned it back on, and ' +
      'it was loaded on the next start without any notice.'
  },
  'sicherung-abbrechen-wirkungslos': {
    title: '"Cancel" had no effect while creating a backup',
    detail:
      'A running backup could not be cancelled. It ran to the end and then reported itself as ' +
      'finished.'
  },
  'import-abbrechen-spaet-wirkungslos': {
    title: 'An import could no longer be cancelled after downloading',
    detail:
      'When importing a modpack or folder, "Cancel" only worked while files were still being ' +
      'downloaded or copied. After that the import kept going and ended as finished.'
  },
  'sicherung-gesperrte-datei': {
    title: 'A world file locked during a backup aborted it with a system message',
    detail:
      'If Minecraft saved a world right during a backup, the backup could abort with an English system ' +
      'message containing the full file path including the Windows user name.'
  },
  'instanz-einstellungen-verlust-navigation': {
    title: 'Unsaved instance settings were lost without asking when leaving the page',
    detail:
      'Changing an instance\'s settings and then going elsewhere via "All instances" or the sidebar ' +
      'lost the changes without warning.'
  },
  'fenster-bleibt-minimiert': {
    title: 'The launcher stayed minimized after the game ended',
    detail:
      'With the launch behavior set to "Minimize the launcher", the window did not come back after the ' +
      'game ended but stayed in the taskbar.'
  },
  'assistent-loader-version-zurueckgesetzt': {
    title: 'The create wizard reset a hand-picked loader version',
    detail:
      'After "Try again" for the loaders, the loader version selection silently jumped back to the ' +
      'recommended one. The instance was then created with a different version than chosen.'
  },
  'export-ohne-datapacks': {
    title: 'The .mrpack export silently left out data packs',
    detail:
      'Exporting an instance as a modpack did not include installed data packs, and there was no ' +
      'notice about it.'
  },
  'schalter-ohne-fehlermeldung': {
    title: 'A mod\'s on/off switch and "Search Java again" showed no errors',
    detail:
      'If turning a mod on or off with the switch in the list failed, or the Java search in the ' +
      'instance settings, visibly nothing happened.'
  },
  'account-teilweise-beschaedigt': {
    title: 'A partly damaged account disappeared without notice',
    detail:
      'If single fields of an entry were missing from the accounts file, that account was silently ' +
      'dropped on start.'
  },
  'abbrechen-in-wartezeit': {
    title: 'Cancelling did not react for up to 30 seconds between two download attempts',
    detail:
      'While the launcher waited for the next attempt after a failed download, "Cancel" only took ' +
      'effect after that wait was over.'
  },
  'reparatur-waehrend-start': {
    title: 'A repair could replace files while another instance with the same version was starting',
    detail:
      'If a second instance with the same Minecraft version started while a repair was already ' +
      'running, the repair could replace shared game files and disturb that start.'
  },
  'snapshots-2021-java': {
    title: 'Snapshots from autumn 2021 got Java 16 instead of 17',
    detail:
      'For snapshots leading up to Minecraft 1.18, the launcher chose Java 16 when Mojang gave no Java ' +
      'version. These versions need Java 17.'
  },
  'gruppen-gross-klein': {
    title: 'Groups differing only in upper and lower case were shown separately',
    detail:
      'If two instances were grouped as "Modded" and "modded", they appeared in two separate groups ' +
      'instead of one.'
  },
  'alte-versionen-leerzeichen-pfad': {
    title: 'Minecraft up to 1.12.2 did not start when the data folder contained a space',
    detail:
      'For old versions, including Forge modpacks for 1.7.10 or 1.12.2, a folder path with a space was ' +
      'split into several launch arguments. This already affects the default folder when the Windows ' +
      'user name contains a space.'
  },
  'startverhalten-global-wirkungslos': {
    title: 'The global launch behavior had no effect on existing instances',
    detail:
      'Every instance copied the setting when it was created. A later change in the settings therefore ' +
      'only reached newly created instances. Instances now follow the global setting until something ' +
      'else is chosen for them.'
  },
  'duplizieren-halbe-kopie': {
    title: 'A failed duplicate left an invisible half copy behind',
    detail:
      'If duplicating an instance failed, for example because the disk was full, the started folder ' +
      'stayed behind. It was not visible in the launcher but still took up disk space.'
  },
  'export-abbrechen-wirkungslos': {
    title: '"Cancel" had no effect when exporting as a modpack',
    detail:
      'A running export could not be cancelled. It ran to the end.'
  },
  'sicherung-fehlertext-pfad': {
    title: 'Some backup error messages showed the full file path',
    detail:
      'If recording a backup or a restore failed because of a locked file, the message contained an ' +
      'English system message including the full path and Windows user name.'
  },
  'instanzdatei-beschaedigt': {
    title: 'A damaged instance file made the instance unusable or was silently overwritten',
    detail:
      'If an instance\'s instance.json was damaged, depending on the damage its page could no longer be ' +
      'opened, the end of the game was not detected, or the file was replaced by an empty one without ' +
      'notice. An unreadable file is now set aside with a notice.'
  },
  'knoepfe-ohne-fehlermeldung-2': {
    title: 'Some buttons showed no message on an error',
    detail:
      'Custom icon, background image, remove background, reset settings, change data folder and ' +
      'selecting an account visibly did nothing when they failed.'
  },
  'dialog-tab-taste': {
    title: 'The Tab key could leave open dialogs',
    detail:
      'In every dialog, the Tab key moved past the last element onto the page behind it, where buttons ' +
      'could then be used although the dialog covered them.'
  },
  'mod-entfernen-waehrend-versionswechsel': {
    title: 'A mod removed during a version change could come back',
    detail:
      'If a mod was removed or toggled while "Choose version" was running for it and the old file was ' +
      'briefly locked, it came back afterwards or left an untracked file behind.'
  },
  'abhaengigkeit-doppelt-anderer-anbieter': {
    title: 'A dependency was installed twice when it came from the other provider',
    detail:
      'If a required library such as Fabric API was already installed from Modrinth, a CurseForge mod ' +
      'fetched it again from CurseForge. With two copies the game usually does not start.'
  },
  'update-ohne-neue-abhaengigkeit': {
    title: 'A mod update did not install newly required dependencies',
    detail:
      'If the new version of a mod needed an additional library, only the mod file was replaced. The ' +
      'game might then not start, without any visible reason.'
  },
  'client-id-alte-ersetzt': {
    title: 'A manually entered old Microsoft client ID was silently replaced',
    detail:
      'Entering the official Minecraft Launcher\'s client ID under Settings, Accounts made the launcher ' +
      'save its own instead, without notice.'
  },
  'java-rest-abgebrochene-installation': {
    title: 'Leftovers of a cancelled Java install stayed behind and could be offered as Java',
    detail:
      'If a Java download was interrupted, a half extracted folder stayed behind until Java was ' +
      'installed again at some point. Until then the Java search tried it every time, and a nearly ' +
      'complete leftover could show up in the selection and later disappear from under an instance.'
  },
  'seitensprache-englisch-deutsch': {
    title: 'In English, the launcher still reported German as its language to the system',
    detail:
      'After switching to English, the interface kept German as its language setting. Screen readers ' +
      'therefore read the English text with German pronunciation.'
  },
  'neustart-startet-instanz-erneut': {
    title: 'A restart from the settings started an instance again',
    detail:
      'If the launcher had been opened through an instance\'s desktop shortcut, the restart after a ' +
      'language switch took over that call and started the instance again, without asking.'
  },
  'datapack-geloeschte-welt': {
    title: 'A deleted world came back as an empty world through a data pack',
    detail:
      'If a data pack was assigned to a world and the world was deleted in Explorer, the launcher ' +
      'recreated its folder when the data pack was switched on or off, updated or changed version. The ' +
      'empty world then appeared in the list and could not be removed in the launcher.'
  },
  'sicherung-zeitstempel': {
    title: 'After restoring a backup, "Last played" and the screenshot order were wrong',
    detail:
      'Backups stored the time of the backup for every file instead of its real modification date, and ' +
      'restoring gave every file the current time. Worlds then all looked just played, and screenshots ' +
      'were in random order.'
  },
  'anmeldung-abgelaufen-rohtext': {
    title: 'An expired Microsoft sign-in showed an English error text from Microsoft',
    detail:
      'When an account\'s sign-in expired, for example after 90 days without use or after a password ' +
      'change, starting a game showed a long English text from Microsoft instead of the notice to sign ' +
      'in again.'
  },
  'anmeldung-netzwerk-abbruch': {
    title: 'A brief network drop aborted the Microsoft sign-in',
    detail:
      'If the connection dropped for a moment during sign-in, for example when switching Wi-Fi, the ' +
      'whole process aborted with a technical message although the sign-in code was still valid.'
  },
  'account-sitzung-abgelaufen-falsch': {
    title: '"Session expired" was shown on accounts that worked fine',
    detail:
      'The account list showed this notice on every Microsoft account that had not started a game for ' +
      'about a day. The sign-in renews itself on the next start in that case, though.'
  },
  'screenshots-tab-leer': {
    title: 'The screenshots section sometimes stayed empty',
    detail:
      'If a screenshot was being written or briefly locked by a virus scanner while the section was ' +
      'opened, it showed no screenshots at all although they were there.'
  },
  'java-32bit-gewaehlt': {
    title: 'An existing 32-bit Java was used instead of installing a suitable one',
    detail:
      'If the only matching Java installation was a 32-bit version, the launcher used it even with ' +
      'automatic Java management. With more than about 1.5 GB of memory the game then did not start.'
  },
  'java-pfad-fehlt-ohne-hinweis': {
    title: 'A pinned Java path that no longer existed was replaced without notice',
    detail:
      'If the Java pinned in an instance was uninstalled or moved, the launcher silently started with ' +
      'a different Java. A resulting error could hardly be traced back to the cause.'
  },
  'update-waehrend-aufgabe': {
    title: 'A launcher update could cancel running downloads and tasks',
    detail:
      'Installing an update only waited for running games, not for downloads, imports or backups. ' +
      'Those then aborted without notice and had to be started again.'
  },
  'update-fehler-rohtext': {
    title: 'A failed update check showed a technical message',
    detail:
      'Under Settings, Updates, a failed check showed the raw, mostly English error text, for example ' +
      'about a missing internet connection.'
  },
  'neoforge-neue-versionen': {
    title: 'NeoForge could not be chosen for Minecraft 26.1 and newer',
    detail:
      'Since Minecraft names its versions by year, the launcher found no NeoForge versions for 26.1, ' +
      '26.2 and 26.3 and showed NeoForge as unavailable, although they exist. NeoForge pre-releases ' +
      'also counted as stable.'
  },
  'curseforge-shader-nach-loader': {
    title: 'Shaders, resource packs and data packs from CurseForge were filtered by mod loader',
    detail:
      'When searching with the version filter on, the launcher also restricted CurseForge shaders, ' +
      'resource packs and data packs to the instance\'s loader. These have no loader, so the CurseForge ' +
      'results were largely missing.'
  },
  'update-1020-instanz-startverhalten': {
    title: 'The update to 1.0.20 reset a deliberately chosen "Keep the launcher open" on instances',
    detail:
      'On the first start of 1.0.20, every instance set to "Keep the launcher open" was switched to ' +
      '"As in the settings", even where that was set on purpose. Anyone affected sets it again in the ' +
      'instance settings. From the next version on, such deliberate settings are kept when upgrading.'
  },
  'zahlen-punkt-statt-komma': {
    title: 'Download progress showed numbers with a point instead of a comma in German',
    detail:
      'When downloading game files, Java and modpacks, and in the notice after a recording, German ' +
      'showed sizes as 150.3 MB instead of 150,3 MB.'
  },
  'vorab-pruefung-haengt': {
    title: 'The pre-launch check stayed on "Loading" for good after an error',
    detail:
      'If the check on the instance page failed once, for example through a brief network drop, the ' +
      '"Before launch" section then showed "Loading" forever, and the mod compatibility section ' +
      'disappeared entirely. Nothing showed that a new check was needed.'
  },
  'zuletzt-gespielt-neue-instanz': {
    title: 'An instance never played was labelled "Last played" on the home page',
    detail:
      'After creating the first instance, the home page showed "Last played" above it and "Last ' +
      'played: never" right below.'
  },
  'log-leeren-kommt-zurueck': {
    title: '"Clear" in an instance log did not stick',
    detail:
      'After "Clear" in the Log tab, all old lines came back as soon as another tab was opened and the ' +
      'log was switched back to.'
  },
  'loeschen-reparieren-erst-nach-bestaetigung-abgelehnt': {
    title: 'Deleting and repairing a busy instance only failed after the confirmation',
    detail:
      'While an instance was starting, being set up or getting mods, "Delete" and "Repair" could still ' +
      'be clicked and confirmed. Only then came the message that it was not possible right now. ' +
      '"Duplicate" was already greyed out in the same situation.'
  },
  'duplizieren-falsche-meldung': {
    title: 'A second click on "Duplicate" said the mods were being worked on',
    detail:
      'While an instance was still being duplicated, another attempt replied that the mods were being ' +
      'worked on, instead of saying that the instance is being copied right now.'
  },
  'datei-gesperrt-beiseite': {
    title: 'A briefly locked instance, settings or account file was set aside as damaged',
    detail:
      'If a virus scanner or cloud service briefly held one of these files at startup, the launcher ' +
      'set it aside as if it were broken. An instance then showed up as an empty "Unnamed" instance ' +
      'without mods and play time, or settings and accounts were missing.'
  },
  'spielende-gesperrte-datei': {
    title: 'The launcher sometimes did not come back after the game ended',
    detail:
      'If the play time could not be saved when Minecraft closed because the instance file was locked ' +
      'at that moment, the rest was skipped: the state stayed on "running", and a hidden launcher did ' +
      'not come back.'
  },
  'spielzeit-nach-neustart': {
    title: 'Play time across a launcher restart was not counted',
    detail:
      'If Minecraft kept running while the launcher restarted, for example for an update, that session ' +
      'was never added to the play time and "Last played".'
  },
  'bilder-bleiben-liegen': {
    title: 'Old instance images stayed on disk',
    detail:
      'Every new custom icon or background image of an instance added another file, old ones were ' +
      'never deleted, not even when removing the background. Duplicating copied all of them along.'
  },
  'datenordner-waehrend-einrichtung': {
    title: 'The data folder could be changed while a new instance was still being set up',
    detail:
      'If the data folder was changed while a freshly created instance was still downloading, that ' +
      'instance disappeared without notice, and its half downloaded files stayed in the old folder.'
  },
  'abhaengigkeit-falscher-ordner': {
    title: 'Dependencies of resource packs and shaders landed in the wrong folder',
    detail:
      'If a resource pack or shader needed a mod, that mod was installed as a resource pack or shader ' +
      'too. It then sat in the wrong folder, had no effect, and no check noticed.'
  },
  'umbenannte-datei-verliert-infos': {
    title: 'A mod file renamed in Explorer lost its origin',
    detail:
      'If a mod or pack file was renamed by hand, the launcher only saw it as a local file without ' +
      'origin, and updates were no longer found. For data packs, old copies stayed in the worlds.'
  },
  'launcher-versteckt-altes-spiel': {
    title: 'The launcher stayed hidden while a game from an earlier session was running',
    detail:
      'If a game from before a launcher restart was still running, the hidden launcher did not come ' +
      'back after another game ended, not even when the old game ended later.'
  },
  'log-beenden-vor-start': {
    title: '"Stop" in the log window had no effect before the game started',
    detail:
      'During preparation, meaning while downloading, installing Java or unpacking, the log window ' +
      'showed the "Stop" button, but clicking it did nothing.'
  },
  'log-zustand-leer': {
    title: 'The state badge in the log window sometimes stayed empty',
    detail:
      'If an instance started faster than the log window opened, the state such as "Running" was ' +
      'missing at the top for the whole session.'
  },
  'absturz-code-null': {
    title: 'The session history showed "Crash (code null)"',
    detail:
      'If Minecraft was ended by the system on macOS or Linux, the history showed "code null" instead ' +
      'of an understandable note.'
  },
  'curseforge-import-ohne-herkunft': {
    title: 'Mods from imported CurseForge modpacks counted as local files',
    detail:
      'After importing a CurseForge modpack, none of its mods were linked to CurseForge. Updates and ' +
      'the compatibility check never applied to them.'
  },
  'export-fehlende-ordner': {
    title: 'Exporting as a modpack left out folders such as kubejs or defaultconfigs',
    detail:
      'When exporting an instance as a modpack, only config and the content folders were included. ' +
      'Scripts, default configs and similar folders many modpacks need were missing from the exported ' +
      'pack.'
  },
  'aufnahme-erscheint-nicht': {
    title: 'A finished recording did not show up in the open recordings tab',
    detail:
      'If a recording was already running when the tab was opened, it did not show up there after it ' +
      'ended until the tab was opened again.'
  },
  'bestaetigung-bleibt-offen': {
    title: 'Confirmation dialogs stayed open after an error',
    detail:
      'If deleting an instance or restoring or deleting a backup failed, the confirmation dialog ' +
      'stayed open and had to be closed by hand.'
  },
  'automatisch-sichern-wirkungslos': {
    title: '"Back up automatically" did not create any backups',
    detail:
      'The switch in the settings promised regular backups of the worlds, but none was ever created. ' +
      'Anyone relying on it had no backup.'
  },
  'sicherungsliste-ueberschrieben': {
    title: 'A damaged backup list was silently overwritten',
    detail:
      'If an instance\'s backup list was damaged, the next backup overwrote it without notice. All ' +
      'older backups were no longer reachable in the launcher afterwards.'
  },
  'update-sicherungen-unbegrenzt': {
    title: 'Backups before mod updates were never cleaned up',
    detail:
      'Every "Update all" created a backup of the worlds that was never deleted. Over time they took ' +
      'up disk space without limit.'
  },
  'dateien-oeffnen-haertung': {
    title: 'The block against opening foreign programs depended on the changeable data folder',
    detail:
      'The launcher only opens files from its own folders. That boundary could be moved through the ' +
      'data folder setting. This was only exploitable if foreign code was already running in the ' +
      'interface. Programs and scripts are now never opened at all.'
  },
  'java-unter-spiel-geloescht': {
    title: 'A Java reinstall could crash a running game',
    detail:
      'If a Java managed by the launcher was reinstalled while a game was running with it, the ' +
      'launcher deleted the old folder right away. Minecraft could then crash in the middle of the ' +
      'session.'
  },
  'arbeitsspeicher-ueber-maximum': {
    title: 'Instance settings could save more memory than available',
    detail:
      'If an instance had more memory set than the computer has, for example after an import, the ' +
      'slider showed the maximum, but the old too high value was saved. The game then did not start.'
  },
  'java-kein-paket-meldung': {
    title: 'If no Java package existed for the computer, it said "Try again later"',
    detail:
      'If a Java version does not exist for a system at all, the launcher still reported a temporary ' +
      'error that never went away.'
  },
  'vorabpruefung-java-26': {
    title: 'The pre-launch check showed Java 8 instead of Java 25 for Minecraft 26',
    detail:
      'If the version file could not be loaded yet, the pre-launch display guessed a too old Java ' +
      'version for the new Minecraft versions. The actual launch was not affected.'
  },
  'anmeldung-offline-rohtext': {
    title: 'Signing in without internet showed an English error',
    detail:
      'Anyone trying to sign in with Microsoft without a connection only saw "fetch failed" instead of ' +
      'a note about the missing connection.'
  },
  'schluessel-ungeschuetzt-kein-hinweis': {
    title: 'The notice about unprotected sign-in data could be missing',
    detail:
      'If the system\'s encryption only became available later, the long-lived sign-in key stayed ' +
      'unencrypted while the notice in the settings already disappeared.'
  },
  'skin-leer': {
    title: 'If a skin did not load, the profile picture stayed empty',
    detail:
      'If an account\'s skin was unreachable, for example without internet, the profile picture in the ' +
      'sidebar and the account list stayed empty instead of showing the initials.'
  },
  'viele-installationen-traege': {
    title: 'With many simultaneous installs the interface became sluggish',
    detail:
      'With many installs running at the same time, the downloads slowed each other down, and the ' +
      'interface responded with a noticeable delay.'
  },
  'launcher-haengt-bei-log-flut': {
    title: 'With large modpacks the launcher hung after a few minutes or restarted its interface',
    detail:
      'If Minecraft wrote very many log lines at once, for example warnings while loading the textures ' +
      'of many mods, the launcher sent every line to its windows one by one. The log window and the ' +
      'launcher could not keep up, stopped responding and were reloaded after a while. The log also ' +
      'showed the messages as raw XML.'
  },
  'minimieren-beendet-spiel': {
    title: 'With "Minimize the launcher", closing the launcher could kill the running game',
    detail:
      'If "Minimize the launcher" was set for game starts and the launcher was closed while Minecraft ' +
      'ran, it ended the game along with it, without a chance to save. Only with the log window open ' +
      'did the game survive, but then the launcher could not be opened again until the game ended.'
  },
  'doppelter-mod-zwei-quellen': {
    title: 'The same mod from Modrinth and CurseForge stopped the game from starting without a hint',
    detail:
      'If a mod was installed once from Modrinth and once from CurseForge, that only counted as a ' +
      'warning, which was not shown when playing. Minecraft then did not start because the mod loader ' +
      'found the same mod ID twice.'
  },
  'curseforge-pakete-im-modordner': {
    title: 'CurseForge modpacks put resource packs and shaders into the mods folder',
    detail:
      'If a CurseForge modpack contained resource packs or shaders, the import put them into the mods ' +
      'folder. They had no effect there and did not show up in the content list either.'
  },
  'java-32bit-eigener-pfad': {
    title: 'A pinned 32-bit Java with a lot of memory did not start the game, with no hint',
    detail:
      'If a 32-bit Java was picked by hand for an instance with more than about 1.5 GB of memory, ' +
      'Minecraft stopped right away. The launcher gave no warning, although it respects the same limit ' +
      'when it picks Java itself.'
  },
  'anmeldeseite-im-netz': {
    title: 'Behind a Wi-Fi sign-in page the launcher showed cryptic errors',
    detail:
      'If a network, for example in a hotel, at school or on a train, redirected requests to its own ' +
      'sign-in page, an English error like "Unexpected token" appeared. The Forge version list then ' +
      'also claimed there was no version.'
  },
  'abbrechen-wartet-auf-andere-installation': {
    title: 'Cancelling could hang when two installs needed the same file',
    detail:
      'If two installs loaded the same file at once, such as a shared library, the second one only ' +
      'reacted to "Cancel" once the first was done with that file. That could take minutes.'
  },
  'entdecken-unpassende-version-ohne-hinweis': {
    title: 'The Discover project window gave no hint about versions that do not fit',
    detail:
      'With "Compatible only" turned off there, all versions looked the same. A version for another ' +
      'loader or Minecraft version could be picked and installed without any warning.'
  },
  'sicherung-ab-2gb-nicht-einspielbar': {
    title: 'Backups of 2 GB or more could not be restored',
    detail:
      'A backup of 2 GB or more, for example of a large world, could be created, but when restoring it ' +
      'the launcher said it was damaged. The backup itself is intact and can be restored with the fix. ' +
      'Large backups below that size also made the launcher hang noticeably while restoring.'
  },
  'screenshots-frieren-launcher-ein': {
    title: 'Many screenshots briefly froze the launcher when opening the recordings',
    detail:
      'If an instance held thousands of screenshots, the whole launcher stood still for a moment when ' +
      'opening the Recordings tab and after every finished recording, almost a second with 5000 ' +
      'pictures. Downloads and the live log paused along with it.'
  },
  'duplizieren-mit-verknuepfung': {
    title: 'Duplicating failed when the instance contained a folder link',
    detail:
      'If someone had redirected for example the saves or shaderpacks folder to another drive with a ' +
      'link, duplicating stopped with a raw error and created no copy.'
  },
  'launcher-verschwindet-bei-altem-spiel': {
    title: 'With a game from an earlier session still running, the launcher could not be closed',
    detail:
      'If a Minecraft started before a launcher restart was still running, closing the launcher only ' +
      'hid it. It did not come back after that game ended either and kept running invisibly until it ' +
      'was opened again.'
  },
  'entdecken-namen-abgeschnitten': {
    title: 'Project names in Discover were cut off after a few letters',
    detail:
      'At the normal window size the Install button sat next to the text of the result cards and left ' +
      'the name hardly any room. Names and authors ended after a few letters, and the date wrapped ' +
      'over several lines.'
  },
  'neoforge-installer-bei-jedem-start': {
    title: 'NeoForge instances set up NeoForge again before every start',
    detail:
      'For NeoForge on Minecraft 1.20.2 and newer the launcher did not recognise the NeoForge version ' +
      'that was already installed and ran the installer again before every start, every repair and ' +
      'every pre-launch check. Starting took much longer, did not work at all without internet and ' +
      'could disturb a second NeoForge game that was running.'
  },
  'forge-mods-gleicher-name-doppelt': {
    title: 'Two different Forge mods with the same name counted as installed twice',
    detail:
      'Since 1.0.21 the pre-launch check reads the mod ID from the files. For Forge and NeoForge it ' +
      'also read the dependency entries. Two different mods with the same name therefore counted as ' +
      'the same mod, the game could not be started, and "Remove older file" would have deleted one of ' +
      'them.'
  },
  'update-sicherungen-mitgeloescht': {
    title: 'Backups before mod updates were deleted along with the automatic backups',
    detail:
      'Since 1.0.21 backups taken before mod updates count towards the same limit as the automatic ' +
      'backups after every play session. The first new backup therefore deleted older backups taken ' +
      'before mod updates, and after a few play sessions the newest one as well.'
  },
  'alte-anmeldung-abgemeldet': {
    title: 'Accounts from very old versions could be signed out after an update',
    detail:
      'Anyone signed in with version 1.0.13 or older who updated straight to a newer version could be ' +
      'signed out at the next game start. The sign-in was renewed with the new Launch Gabi ' +
      'application, although it still belonged to the old one.'
  },
  'texte-unuebersetzt-falsch': {
    title: 'In the German interface, some labels showed in English or were worded wrongly',
    detail:
      'Version types such as "snapshot", "release" or "beta" were shown untranslated, after a game it ' +
      'said "Play time: 1 minutes", and with a filter but no search term it said "There is no matching ' +
      'instance for """.'
  },
  'bedienung-kleine-fehler': {
    title: 'Minor usability faults: notices vanished too fast, deleting without asking, misleading hints',
    detail:
      'Important error notices, for example after the game crashed, vanished after a few seconds. ' +
      '"Delete all" for error reports did not ask first. A search without results among installed ' +
      'content said "Nothing installed", copying the log gave no feedback, a new backup went to the ' +
      'first instance despite a filter, Enter did not confirm a question, and a single mod update made ' +
      'the mod overview jump back to the top.'
  },
  'modrinth-pakete-ohne-version': {
    title: 'Resource packs, shaders and data packs from Modrinth could not be installed in instances with a mod loader',
    detail:
      'In an instance with Fabric, Forge, NeoForge or Quilt, "Install" found no fitting version for ' +
      'resource packs, shaders and data packs from Modrinth, because the launcher filtered them by mod ' +
      'loader. Only picking a specific version in the project window worked. Updates were never shown ' +
      'for such content.'
  },
  'update-pack-abgewaehlt': {
    title: 'After updating a resource pack or shader it was no longer selected in the game',
    detail:
      'An update replaces the file, and the new file name usually contains the new version number. ' +
      'Minecraft and Iris no longer found the selected pack afterwards and turned it off without a ' +
      'hint.'
  },
  'alle-aktualisieren-fehler-verschwiegen': {
    title: '"Update all" kept failed updates quiet',
    detail:
      'If single updates failed, for example because of a locked file or a network error, the launcher ' +
      'only reported the number of successful ones. Which ones failed and why was shown nowhere.'
  },
  'sicherheitskopie-vor-wiederherstellung-geloescht': {
    title: 'The safety copy before a restore was deleted after a few play sessions',
    detail:
      'Before restoring a backup the launcher saves a copy of the current state. It counted as an ' +
      'automatic backup and was cleaned up after a few play sessions. After that the restore could no ' +
      'longer be undone.'
  },
  'screenshots-volle-groesse': {
    title: 'The Recordings tab loaded screenshots at full size',
    detail:
      'For the preview the launcher sent up to 40 screenshots at full resolution to the interface. ' +
      'With large pictures the tab took a long time and used hundreds of megabytes of memory.'
  },
  'speichern-gesperrt-rohfehler': {
    title: 'A briefly locked folder could stop saving with a raw error',
    detail:
      'If a virus scanner or OneDrive held one of the launcher\'s files for a moment, saving an ' +
      'instance or the settings stopped at once with a technical message such as "EPERM" instead of ' +
      'retrying briefly.'
  },
  'welten-liste-abweichend': {
    title: 'The Worlds tab showed folders without a world and left out linked worlds',
    detail:
      'Every folder in "saves" appeared as a world, even one with no save in it. A world placed in ' +
      '"saves" as a link was missing instead, although Minecraft shows it. The same applied to ' +
      'choosing worlds for data packs.'
  },
  'aufnahme-loeschen-rohfehler': {
    title: 'An open recording could not be deleted and only reported a technical error',
    detail:
      'If a recording was open in another program, such as a video player, "Delete" failed with a ' +
      'message like "EBUSY" without saying why.'
  },
  'texte-mehrzahl-englisch': {
    title: 'Counts with the wrong plural and clumsy English texts',
    detail:
      'With exactly one item it said, for example, "1 files OK" or "1 compatibility notes". In the ' +
      'English interface some texts read like literal translations, such as "taken over" instead of ' +
      '"imported", and the question before using a custom Java path called it a command.'
  },
  'screenreader-seite-reiter-fortschritt': {
    title: 'Screen readers were not told which page and tab are selected',
    detail:
      'The current page in the sidebar, the selected tab of an instance and the progress of downloads ' +
      'were only shown by color. Some selection and search fields had no name, and the focus ring in ' +
      'input fields was hard to see on dark backgrounds.'
  },
  'accounts-datei-gesperrt': {
    title: 'A briefly locked accounts file could delete all saved accounts',
    detail:
      'If a virus scanner or OneDrive was holding the file with the accounts, the launcher read it as ' +
      'empty. If something was saved at that moment, such as a new offline profile, switching accounts ' +
      'or a renewed sign-in, all other accounts were gone and had to be signed in again.'
  },
  'start-ohne-internet-abgelaufen': {
    title: 'Without internet the game would not start at all once the sign-in had expired',
    detail:
      'The Minecraft sign-in is valid for about a day. Once it had expired and Microsoft could not be ' +
      'reached, the launch stopped, although singleplayer works without internet.'
  },
  'anmeldung-serverfehler-abbruch': {
    title: 'A single server error at Microsoft aborted the sign-in',
    detail:
      'If Microsoft answered with a server error just once during the sign-in with the code, the whole ' +
      'sign-in was lost and only a technical message such as "HTTP 503" appeared.'
  },
  'anwendungs-id-feld': {
    title: 'A cleared application ID field made signing in impossible',
    detail:
      'Clearing the field for a custom Microsoft application ID, as a hint suggested, made signing in ' +
      'impossible afterwards. A space at the end of a pasted ID led to a confusing error, and the text ' +
      'in the settings still described the old default.'
  },
  'xbox-sperre-hinweis': {
    title: 'Banned or restricted Xbox accounts got a wrong hint',
    detail:
      'If an account was banned by Xbox, restricted from online play by parental controls, or had not ' +
      'yet accepted the Xbox terms of use, the hint only said to sign in on xbox.com. That helped in ' +
      'none of these cases.'
  },
  'skin-anzeige-verzoegert': {
    title: 'A new skin only showed in the launcher after a restart',
    detail:
      'When renewing the sign-in, the launcher also fetches the current skin. The display in the ' +
      'launcher only learned about it at the next start of the program.'
  },
  'natives-zweite-instanz': {
    title: 'A second instance of the same version up to 1.16 would not start while the first was running',
    detail:
      'With two instances on the same Minecraft version up to and including 1.16, starting the second ' +
      'one tried to overwrite files the running game was using. Windows refuses that, and the launch ' +
      'stopped with a technical message.'
  },
  'reparatur-tmp-in-welten': {
    title: 'Repair also deleted .tmp and .part files in worlds and settings',
    detail:
      'When cleaning up old download leftovers, the repair searched the whole game folder of an ' +
      'instance, worlds and mod settings included, and deleted every older file ending in .tmp or ' +
      '.part there, even if it belonged to a world or a mod.'
  },
  'sicherung-ueber-1gb-datei': {
    title: 'Backups containing a single file over 1 GB could not be restored',
    detail:
      'If a world contained a single very large file, such as the Distant Horizons database, the ' +
      'backup could be created but not restored. This only showed when it was needed.'
  },
  'export-fehlende-dateien': {
    title: 'Exporting as a modpack left out locked files without a hint',
    detail:
      'If another program held a file during the export, or a link was in the folder, it was missing ' +
      'from the finished modpack. The launcher still reported a successful export.'
  },
  'datapack-fremde-datei': {
    title: 'A data pack could delete your own file with the same name in a world',
    detail:
      'If a world already held a different file with the same name as a data pack from the launcher, ' +
      'the launcher still remembered the world. Turning the data pack off, removing or updating it ' +
      'later then deleted that other file.'
  },
  'ausschalten-ueberschreibt': {
    title: 'Turning a mod off could overwrite a disabled file with the same name',
    detail:
      'If a mod and a disabled file with the same name (ending in .disabled) were in the folder, ' +
      'turning the mod off overwrote the existing file without asking.'
  },
  'stopp-ohne-speichern': {
    title: '"Stop" ended Minecraft on Windows at once, without saving the world',
    detail:
      'On Windows, "Stop" forced the game to end immediately. Minecraft got no chance to save the ' +
      'world, and progress since the last automatic save could be lost.'
  },
  'versionsdatei-beschaedigt': {
    title: 'A damaged version file only gave a confusing message at launch',
    detail:
      'If the description file of a Minecraft version was damaged, for example after a crash or with a ' +
      'full disk, the launch only showed "Unexpected end of JSON input". The launcher did not download ' +
      'the file again and did not say that "Repair" helps.'
  },
  'vorschau-installiert-loader': {
    title: 'Opening a Forge or NeoForge instance could install the loader without notice',
    detail:
      'If the installed loader of a Forge or NeoForge instance was missing, just opening its page ' +
      'started the installation in the background, with nothing shown and no way to cancel.'
  },
  'fremde-instanz-argumente': {
    title: 'Java arguments and environment variables of a foreign instance ran without asking',
    detail:
      'Commands before launch, wrappers and custom Java paths ask before they first run. Java ' +
      'arguments that load extra program code, and environment variables, did not. An instance taken ' +
      'over from someone else could thereby run its own code at launch.'
  },
  'umleitung-schluessel': {
    title: 'On a redirect, access keys could go to a different server',
    detail:
      'If a server redirected a request to a different address, the launcher sent the CurseForge key ' +
      'or the Minecraft sign-in along, and a redirect to an unencrypted address was followed as well.'
  },
  'fehlerbericht-pfad-doppelt': {
    title: 'Error reports could contain the name of the Windows user folder',
    detail:
      'Error reports hide the name of the user folder. If a path appeared in the report in a ' +
      'particular technical notation with doubled backslashes, the name stayed visible.'
  },
  'einstellungen-gesperrt-zurueckgesetzt': {
    title: 'A briefly locked settings file could reset all settings',
    detail:
      'If a virus scanner or OneDrive held the settings file at startup, the launcher ran on the ' +
      'defaults and wrote them into the file shortly after. A custom data folder, the CurseForge key ' +
      'and all other settings were then gone, and the instances seemed to have vanished.'
  },
  'zuruecksetzen-ersteinrichtung': {
    title: '"Reset settings" restarted the first-run setup and deleted the CurseForge key',
    detail:
      'After a reset, the first-run setup appeared again, the questions about error reports and the ' +
      'custom start screen came back, and an entered CurseForge key was deleted. The dialog had only ' +
      'said that the settings return to their defaults.'
  },
  'wichtige-hinweise-verdraengt': {
    title: 'Notices meant to stay could be pushed out by newer ones',
    detail:
      'Some notices are meant to stay, for example after the game crashed or when an update is ready. ' +
      'When several notices arrived at once, they still disappeared.'
  },
  'launcher-update-hinweise': {
    title: 'Notices about launcher updates were missing or misleading',
    detail:
      'Without automatic download, a found update was announced nowhere. Turning on automatic updates ' +
      'only took effect after a restart. The notice "installed on the next start" also appeared when ' +
      'automatic installation was off, and every error said "update server not reachable".'
  },
  'minimiert-unsichtbar': {
    title: '"Start minimized" made the launcher invisible',
    detail:
      'With this setting the launcher started without any window and without a taskbar entry. The only ' +
      'way back was starting it a second time.'
  },
  'datenordner-nicht-erreichbar': {
    title: 'An unreachable data folder looked like an empty launcher',
    detail:
      'If the data folder was on an unplugged drive or a disconnected network share, the launcher ' +
      'simply showed no instances, without any hint at the reason.'
  },
  'einrichtung-anzeige-haengt': {
    title: 'After creating an instance, "Setting up" stayed on screen',
    detail:
      'The page of a new instance kept showing "Setting up" after setup had finished, and Play, ' +
      'Duplicate, Delete and Repair stayed locked until the page was left and opened again.'
  },
  'log-reiter-springt': {
    title: 'The Log tab kept jumping to the bottom while reading',
    detail:
      'Anyone scrolling up in the log to read something was put back at the end with every new line. ' +
      'Also, two identical lines in quick succession were merged into one.'
  },
  'aufgaben-fertig-wiederholt': {
    title: 'Finished tasks kept reappearing in the task area',
    detail:
      'While one task was still running after another had finished, the finished task flashed up again ' +
      'every few seconds, for up to 20 seconds.'
  },
  'mods-uebersicht-veraltet': {
    title: 'The mod overview showed outdated locks and emptied on a single error',
    detail:
      'The update buttons followed the state from when the overview was opened, not whether a game is ' +
      'running right now. With duplicated instances the spinner showed in both rows, and a single ' +
      'instance that could not be loaded made the whole list look empty.'
  },
  'kleinere-anzeigefehler-oktober': {
    title: 'Smaller display errors in search, updates and the settings',
    detail:
      '"Load more" skipped results after an error. The project window showed the old version after an ' +
      'install. With two updates at once, one spinner disappeared too early. On Home the background ' +
      'picture of another instance could stay. An unsaved CurseForge key was lost when saving the ' +
      'application ID. "Back up" and "Export" could be triggered twice.'
  },
  'suche-fehler-wie-leer': {
    title: 'A failed search looked like "Nothing found"',
    detail:
      'If Modrinth or CurseForge did not answer, the search showed "Nothing found", and a project that ' +
      'could not be loaded said "No matching version". Both sounded as if the content did not exist.'
  },
  'netzwerkfehler-englisch': {
    title: 'Without a connection, technical English messages such as "fetch failed" appeared',
    detail:
      'Without an internet connection, or with a server answering too slowly, search, installation and ' +
      'the update check only showed "fetch failed" or "This operation was aborted".'
  },
  'updatepruefung-offline': {
    title: 'Without internet the update check took very long and then reported no updates',
    detail:
      'The check tried every mod several times on its own. With many mods this took minutes, and in ' +
      'the end it said there were no updates, instead of that they could not be checked.'
  },
  'curseforge-schluessel-abgelehnt': {
    title: 'A wrong CurseForge key only showed "HTTP 403" with an address',
    detail:
      'If CurseForge rejected the entered key, a technical message with a long address appeared, ' +
      'without a hint that the key is the problem.'
  },
  'modpack-vorabversion': {
    title: 'A modpack straight from the search could install a pre-release and could not be cancelled',
    detail:
      'Without a chosen version the launcher took the newest file, even if it was an alpha or beta. ' +
      '"Cancel" did not stop the modpack download.'
  },
  'deutsche-texte-uneinheitlich': {
    title: 'Inconsistent terms and small language errors in German texts',
    detail:
      'In the German interface, the same thing had different names in different places, and some ' +
      'messages referred to buttons or tabs that are named differently. With exactly one line, second ' +
      'or file, the plural was used.'
  },
  'automatische-sicherung-still': {
    title: 'A failed automatic backup after playing went unnoticed',
    detail:
      'After every play session the launcher backs up the worlds when this is turned on. If that ' +
      'failed, for example because the game still held the files for a moment, it was only written to ' +
      'the log. You assumed you were backed up.'
  },
  'sicherungsliste-beschaedigt': {
    title: 'If the list of backups was damaged, all earlier backups disappeared from view',
    detail:
      'The backups themselves stay in the instance\'s folder, but no longer show up in the launcher and ' +
      'cannot be restored there. This only happens when the list itself gets damaged, for example by a ' +
      'disk fault. Since 1.0.26 the launcher then rebuilds the list from its last good version and the ' +
      'backup files in the folder, so every backup shows up again and can be restored.'
  },
  'modpack-aus-suche-unvollstaendig': {
    title: 'A modpack installed straight from "Discover" was left without its settings and configs',
    detail:
      'When installing a modpack straight from the search, the launcher deleted the downloaded file ' +
      'while the import was still running. The mods were downloaded, but configs, settings and other ' +
      'files shipped with the modpack were missing, and the instance did not count as fully installed.'
  },
  'abgleich-waehrend-wiederherstellung': {
    title: 'During a restore the details of all mods could be lost',
    detail:
      'When restoring a backup with mods while staying on the instance page, the launcher compared the ' +
      'mods folder while it was briefly set aside. It took all mods as removed. Afterwards the files ' +
      'came back, but without their source and version, and updates were no longer found for them.'
  },
  'mods-aenderbar-waehrend-reparatur': {
    title: 'Mods could be changed during a restore or a repair',
    detail:
      'Mods could be installed, removed or switched on and off while a backup was being restored or ' +
      'the instance was being repaired. The change could get lost or stay half done, leaving the mods ' +
      'folder and the mod list out of step.'
  },
  'abgleich-ueberschreibt-aenderung': {
    title: 'A change just made to the mods could be undone',
    detail:
      'The launcher regularly compares the mod list with the mods folder, for example when an instance ' +
      'is opened. If an install or an update finished at exactly that moment, the comparison could ' +
      'afterwards save its older state. A freshly installed mod then showed up without its source and ' +
      'version, and updates were no longer found for it.'
  },
  'loeschen-waehrend-sicherung': {
    title: 'An instance could be deleted while it was being backed up or exported',
    detail:
      'The backup or export then carried on with partly deleted files and could be saved as a ' +
      'seemingly complete file that was in fact missing worlds or mods.'
  },
  'datenordner-wechsel-waehrend-arbeit': {
    title: 'The data folder could be switched while an instance was being worked on',
    detail:
      'If an instance was being duplicated or a change to mods was running, for example an install ' +
      'from the search, the switch was still allowed, because neither counted as a task. That work ' +
      'then kept writing into the old folder, and its result was missing from the new one.'
  },
  'duplikat-ohne-letzte-aenderung': {
    title: 'Changes made while duplicating were missing from the copy',
    detail:
      'The copy took the instance settings from the moment duplicating started. Anyone who changed for ' +
      'example the memory or the Java settings while the copy was running found that change only in ' +
      'the original, not in the copy.'
  },
  'import-zu-frueh-fertig': {
    title: 'An import counted as finished before it was',
    detail:
      'As soon as Minecraft itself was set up, an imported instance showed "Play", even while mods and ' +
      'files were still being copied or downloaded. Starting it at that moment ran with half a ' +
      'modpack. If the import failed, the instance could still count as fully installed afterwards.'
  },
  'ordner-import-fehler-verschwiegen': {
    title: 'Importing a folder could leave files out without saying so',
    detail:
      'Files that could not be copied, for example because the disk was full or another program kept ' +
      'them locked, were skipped silently, and the import reported success. Linked folders in the ' +
      'source arrived as broken links, and skipped links were only mentioned in the log file.'
  },
  'minecraft-ordner-falsche-version': {
    title: 'Importing a .minecraft folder sometimes detected the wrong version',
    detail:
      'If several versions were there, the alphabetically first one with a mod loader won, not the one ' +
      'played last. Older Forge folders like "1.12.2-forge1.12.2-14.23.5.2860" were not recognised as ' +
      'Forge at all, and the instance was created without a mod loader.'
  },
  'import-gdlauncher-modrinth-forge': {
    title: 'Forge instances from GDLauncher and the Modrinth App could not be set up',
    detail:
      'Both programs store the Forge version together with the Minecraft version. The launcher took ' +
      'that over unchanged and then looked for a Forge version that does not exist, so setting up the ' +
      'instance after the import failed.'
  },
  'curseforge-import-ohne-mods': {
    title: 'A CurseForge modpack could count as finished without a single mod',
    detail:
      'If CurseForge could not be reached during the import, every request for the mod list failed. ' +
      'The import still carried on and reported success in the end, with an instance that had no mods ' +
      'at all.'
  },
  'curseforge-datapacks-in-mods': {
    title: 'Data packs from CurseForge modpacks ended up in the mods folder',
    detail:
      'A CurseForge modpack that ships data packs put them into the mods folder. They had no effect ' +
      'there and did not show up as data packs in the instance either.'
  },
  'modpack-archiv-backslash': {
    title: 'Some modpack archives were unpacked without their configs',
    detail:
      'Some programs write zip files with backslashes in the paths. For such modpacks configs, ' +
      'settings and other included files were missing after the import, although the preview had still ' +
      'counted them. On top of that a file from another folder with the same name could receive the ' +
      'details of a mod.'
  },
  'duplikat-handabgelegt-unerkannt': {
    title: 'A mod placed by hand was not recognised as a duplicate',
    detail:
      'If a mod from the search and the same mod file placed by hand were both in the mods folder, the ' +
      'compatibility check saw no conflict, because the file was only recorded under its file name. It ' +
      'said the game could start, and the mod loader then stopped the start over the duplicate mod.'
  },
  'abhaengigkeit-handabgelegt-fehlt': {
    title: 'A dependency placed by hand counted as missing',
    detail:
      'If a required dependency such as Fabric API was in the mods folder as a file placed by hand, ' +
      'the check still reported it as missing and blocked the start. The fix button then installed a ' +
      'second copy, which really did stop the game from starting.'
  },
  'falsche-unterversion-installiert': {
    title: 'Mods for a different patch version were installed without a word',
    detail:
      'If there was no mod version for an instance\'s Minecraft version, the launcher took any one from ' +
      'the same line, for example one for 1.20.6 in an instance with 1.20.1. Such mods mostly do not ' +
      'load, and the compatibility check still called them compatible. The same applied to ' +
      'dependencies, updates and "Find matching version".'
  },
  'abhaengigkeit-ausgeschaltet-unbehebbar': {
    title: 'A dependency that was switched off could not be fixed with the button',
    detail:
      'If a required dependency was installed but switched off, the fix button downloaded it again and ' +
      'left it switched off. It reported success, and the same error came straight back.'
  },
  'handabgelegt-falscher-loader-unerkannt': {
    title: 'Mods placed by hand for a different mod loader were not recognised',
    detail:
      'A file placed into the mods folder by hand was recorded without any details about mod loader ' +
      'and version. A Forge mod in a Fabric instance therefore went unnoticed by the compatibility ' +
      'check, and the list showed just the file name instead of the mod\'s name.'
  },
  'unvertraeglich-nur-eine-version': {
    title: 'An incompatibility with one version of a mod blocked every start',
    detail:
      'Some mods are incompatible with one specific version of another mod only. The check treated ' +
      'that as if every version were affected, and blocked the start even with versions that work ' +
      'fine.'
  },
  'forge-mods-neoforge-1201-blockiert': {
    title: 'Forge mods in a NeoForge instance for 1.20.1 blocked the start',
    detail:
      'NeoForge for Minecraft 1.20.1 loads most Forge mods of that version. The check still called ' +
      'them unsuitable and did not let the game start.'
  },
  'datenpaket-von-hand-geloescht': {
    title: 'A data pack placed by hand could be deleted by the launcher',
    detail:
      'If the same data pack had already been placed in a world by hand and was then assigned to that ' +
      'world in the launcher, the launcher took the existing file for its own. Switching the pack off ' +
      'or removing it then deleted that file too.'
  },
  'reparatur-loader-dateien-fehlen': {
    title: '"Repair" did not help when files produced by the mod loader were missing',
    detail:
      'Forge and NeoForge produce files of their own during installation, such as a patched Minecraft ' +
      'client. If one of them was missing, for example after a virus scanner, the start reported ' +
      'missing libraries and pointed to "Repair". The repair did not check exactly those files, ' +
      'though, reported everything as fine, and the start failed again.'
  },
  'neoforge-1201-jeder-start-neu': {
    title: 'NeoForge for Minecraft 1.20.1 was set up again before every start',
    detail:
      'The launcher did not recognise an already installed NeoForge version for 1.20.1, because it is ' +
      'stored under a Forge name. The whole installation therefore ran again before every start and ' +
      'every repair, which could delay the start by minutes. If a Forge and a NeoForge instance ' +
      'happened to have the same build number, they overwrote each other\'s version file.'
  },
  'fabric-profil-fehlt-start-unmoeglich': {
    title: 'If the Fabric or Quilt profile was missing, the instance no longer started',
    detail:
      'If the first setup of Fabric or Quilt had failed or the versions folder had been cleaned up, ' +
      'the launcher did not fetch the profile again on start, as it does for Forge. The start stopped ' +
      'with "Minecraft version is unknown".'
  },
  'reparatur-installiert-forge-unsichtbar': {
    title: 'The repair reinstalled Forge or NeoForge invisibly',
    detail:
      'If the version file of Forge or NeoForge was missing, the reinstall inside the repair ran ' +
      'without any progress and without a way to cancel, often for several minutes. Afterwards the ' +
      'repair reported the mod loader as present, as if nothing had happened.'
  },
  'forge-abbruch-trifft-spielstart': {
    title: 'A cancelled task could cancel a running game start along with it',
    detail:
      'If a game start and a setup or repair needed the same Forge installation at the same time and ' +
      'the setup was cancelled, the game start stopped as well and reported "Cancelled", although ' +
      'nobody had cancelled it.'
  },
  'forge-fuer-jede-instanz-neu': {
    title: 'Forge and NeoForge were installed again for every new instance',
    detail:
      'Even if another instance had already installed the same Forge or NeoForge version, creating a ' +
      'new instance ran the whole installation once more, often for several minutes. If the other ' +
      'instance was running at the time, the setup could fail on Windows over locked files.'
  },
  'neoforge-beta-als-empfohlen': {
    title: 'NeoForge suggested a beta version as recommended',
    detail:
      'The recommended NeoForge version was simply the newest one, even if it was a beta while stable ' +
      'versions were available. New instances then got a beta without a word. The order of the ' +
      'versions was not sorted by number either.'
  },
  'wiederherstellung-loescht-originale': {
    title: 'A failed restore could delete the current worlds',
    detail:
      'If the launcher could not set a folder aside while restoring a backup, for example because ' +
      'Explorer or a virus scanner was inside it, it was meant to roll everything back. Instead it ' +
      'deleted the original folders still in place, as if they were new, and still reported that the ' +
      'previous state was back. The automatic safety copy taken before the restore was kept.'
  },
  'leere-sicherungen-verdraengen-echte': {
    title: 'Empty backups counted as successful and pushed out real ones',
    detail:
      'An instance without worlds of its own, for example one only played on servers, produced an ' +
      'empty backup that was reported as successful and could not be restored later. With automatic ' +
      'backups after playing, such empty backups pushed out the older ones that really held the worlds ' +
      'after a few sessions.'
  },
  'beschaedigte-instanzdatei-wird-vanilla': {
    title: 'A damaged instance file turned the instance into an empty vanilla instance',
    detail:
      'If an instance\'s file was damaged, for example after a power cut, the launcher set it aside and ' +
      'showed an unnamed instance with vanilla and the newest Minecraft version instead. Clicking ' +
      '"Play" then started that version with the existing worlds, which Minecraft may convert to the ' +
      'new version on the way. Play time and where the mods came from were missing too, and "Repair" ' +
      'did not help, because it does not know the original version. It happens most often when the ' +
      'PC goes off hard shortly after a game ends, because that is when the launcher saves the instance.'
  },
  'beschaedigte-einstellungen-datenordner-weg': {
    title: 'A damaged settings file reset the data folder',
    detail:
      'If the settings file was damaged, the launcher started as on a fresh install, with the default ' +
      'data folder and the setup from the beginning. Anyone using a data folder of their own then saw ' +
      'no instances, although they were still there.'
  },
  'verknuepfung-ueberschreibt-andere-instanz': {
    title: 'A desktop shortcut could overwrite the one of another instance',
    detail:
      'If two instances had the same name, the shortcut of one could replace the existing one of the ' +
      'other, because the launcher only told them apart by the start of their ID. On top of that the ' +
      'success message appeared twice when creating one.'
  },
  'sicherung-verwaist-bei-gesperrter-liste': {
    title: 'With a locked backup list, a finished backup stayed behind invisibly',
    detail:
      'If the list of backups was locked by another program at that moment, the backup failed only ' +
      'after packing. The finished file then stayed in the folder without showing up in the list or ' +
      'ever being cleaned up.'
  },
  'sicherung-loeschen-ohne-wirkung': {
    title: 'Deleting a backup reported success without deleting anything',
    detail:
      'If the list of backups was locked while deleting, the launcher did not find the backup and ' +
      'still reported "Backup deleted". The file stayed fully in place.'
  },
  'abbruch-als-fehler-gemeldet': {
    title: 'A cancel by the user was reported as an error',
    detail:
      'Cancelling a backup, an export or a restore yourself showed a red error message such as "Backup ' +
      'failed", as if something had gone wrong.'
  },
  'duplizieren-hinterlaesst-kopie': {
    title: 'A failed duplicate could leave an invisible copy behind',
    detail:
      'If the new instance could not be saved after copying, for example because of a locked file, the ' +
      'fully copied folder stayed behind without showing up in the list. It took up disk space and was ' +
      'never cleaned up.'
  },
  'welten-fehler-als-leer': {
    title: 'If the worlds could not be read, it said "No worlds yet"',
    detail:
      'If listing the worlds of an instance failed, the "Worlds" tab showed the same view as for an ' +
      'instance without worlds instead of naming the error.'
  },
  'sicherung-geloeschter-instanz': {
    title: 'Backups of deleted instances could neither be restored nor opened',
    detail:
      'Backups of a deleted instance stayed in the list, with the buttons to restore them and to open ' +
      'their folder. Both failed with "Instance does not exist".'
  },
  'export-datei-gleichen-namens-fehlt': {
    title: 'A file with the same name could be missing from a modpack export',
    detail:
      'If a file of your own, for example a data pack, had the same file name as a resource pack from ' +
      'Modrinth, the export left it out, because it compared only the name and not the folder. It was ' +
      'missing from the finished modpack without any notice.'
  },
  'bat-befehl-spawn-einval': {
    title: 'A .bat or .cmd file as pre-launch command or wrapper failed',
    detail:
      'On Windows the system refuses to start .bat and .cmd files directly since a security change. ' +
      'Such a script as pre-launch command or wrapper therefore stopped the game start with the ' +
      'cryptic message "spawn EINVAL".'
  },
  'stopp-uebernommenes-spiel-gibt-frei': {
    title: '"Stop" on a game from an earlier session freed the instance while it kept running',
    detail:
      'If Minecraft was still running when the launcher restarted, the instance did show "Running", ' +
      'but clicking "Stop" only removed the entry. The game kept running, the instance counted as ' +
      'free, and a second start on the same world was possible.'
  },
  'neustart-pc-instanz-gesperrt': {
    title: 'After restarting the PC an instance could be locked for up to 18 hours',
    detail:
      'If the PC went off while Minecraft was running, the launcher took any other program with the ' +
      'same process number for the old game on its next start. The instance then reported "Minecraft ' +
      'is still running from an earlier session" and could not be started.'
  },
  'spielzeit-ohne-launcher-verloren': {
    title: 'Play time was lost if the game ended while the launcher was closed',
    detail:
      'If Minecraft outlived the launcher, for example after a launcher crash or update, and ended ' +
      'before it was running again, that session was never counted. The instance\'s play time then ' +
      'lacked it without any notice.'
  },
  'startpruefung-falsches-java': {
    title: 'The pre-launch check showed a different Java than the launch used',
    detail:
      'With automatic Java management the overview before launch showed an installed, newer Java, ' +
      'while the launch itself downloaded and used the matching one. If Java was missing entirely or a ' +
      'custom path still needed approval, it said "Loading" for good, although nothing was loading.'
  },
  'log-zeigt-alte-sitzung': {
    title: 'The log of a new start began with the lines of the previous one',
    detail:
      'After a crash and a new start the live log first showed the old crash and only below it the new ' +
      'session. Whether the game had crashed again could not be told at a glance.'
  },
  'apostroph-in-befehlen': {
    title: 'An apostrophe in paths or arguments broke the command apart',
    detail:
      'A single apostrophe, for example in "C:\\Users\\O\'Brien\\..." as pre-launch command or in a Java ' +
      'argument, split the value in two at that point. Two apostrophes in different parts even ' +
      'swallowed the text in between.'
  },
  'spielzeit-zaehlt-standby': {
    title: 'Standby and hibernation counted as play time',
    detail:
      'If a laptop went into standby with the game open, all the time until it woke up counted as ' +
      'played. A night in standby turned into an eight-hour session that way.'
  },
  'beenden-waehrend-reparatur-mod-weg': {
    title: 'Closing the launcher during a repair could make a mod disappear',
    detail:
      'A repair briefly sets a damaged mod aside while it downloads it again. If the launcher was ' +
      'closed or crashed at exactly that moment, the mod stayed behind under another name, was missing ' +
      'in the game and vanished from the list on the next scan. The launcher also did not ask on ' +
      'closing whether tasks were still running.'
  },
  'reparatur-laedt-neueste-version': {
    title: 'The repair replaced a mod with the newest instead of the installed version',
    detail:
      'If a mod was missing or damaged, the repair downloaded the newest matching version, even if an ' +
      'older one had been installed on purpose. The list still showed the old version afterwards. A ' +
      'mod that was switched off got switched on again in the process, and cancelling in the middle of ' +
      'a repair could lose the details of mods already replaced.'
  },
  'reparatur-ressourcenpakete': {
    title: 'The repair could not fix resource packs, shaders or data packs',
    detail:
      'In instances with a mod loader the repair never found a matching version for damaged resource ' +
      'packs, shaders and data packs, and reported them as incompatible.'
  },
  'oberflaeche-laedt-nicht-unsichtbar': {
    title: 'If the interface could not load, an invisible launcher stayed behind',
    detail:
      'If a file of the interface was missing, for example because a virus scanner removed it, an ' +
      'error message appeared. The launcher then kept running invisibly, and every new start only ' +
      'showed an empty window until it was ended in the Task Manager.'
  },
  'oberflaeche-neulade-schleife': {
    title: 'An interface that kept crashing reloaded endlessly',
    detail:
      'If the interface crashed while loading, for example because of a graphics driver, the launcher ' +
      'reloaded it right away, without any limit. The window then flickered for good, and an error ' +
      'report was created every time.'
  },
  'aufnahmetaste-still': {
    title: 'The recording key stayed silent on an error',
    detail:
      'If a recording could not start, for example because the recordings folder was not writable, ' +
      'pressing the key simply did nothing. If the recording covered the whole screen because the game ' +
      'window was not found, the notice did not say so.'
  },
  'alle-beheben-loescht-mods': {
    title: '"Fix all automatically" could delete mods placed by hand',
    detail:
      'If two mods placed by hand had the same name, the check suggested looking at it yourself, ' +
      'because they can also be two different mods. "Fix all automatically" still deleted one of them. ' +
      'On top of that, fixing stopped as soon as a problem had already been solved by an earlier fix.'
  },
  'update-pruefung-fehler-verschwiegen': {
    title: 'Failed update checks showed up as "All up to date"',
    detail:
      'If a mod could not be checked for updates, for example because of a missing CurseForge key or ' +
      'because Modrinth refused too many requests, the launcher still showed "All up to date". Updates ' +
      'were missed that way without any notice.'
  },
  'welten-auswahl-geloeschte-welt': {
    title: 'A deleted world blocked the world selection of a data pack',
    detail:
      'If a world a data pack was assigned to had been deleted meanwhile, the selection could no ' +
      'longer be saved. The message named the deleted world, which could not be unticked.'
  },
  'versionswahl-zu-streng': {
    title: '"Choose version" showed matching versions as unsuitable',
    detail:
      'The version picker of a mod required exactly the same Minecraft version and showed a version ' +
      'for 1.21 in an instance with 1.21.1 as unsuitable, although the install had picked it itself. ' +
      'For mods that were switched off the installed version was not marked.'
  },
  'version-waehlen-paket-abgewaehlt': {
    title: 'After "Choose version" a resource pack or shader was deselected in the game',
    detail:
      'If a selected resource pack or shader was swapped for another version through "Choose version", ' +
      'the game still had the old file name. The pack was switched off without notice on the next ' +
      'start.'
  },
  'datei-hinzufuegen-meldet-fehler': {
    title: '"Add file" reported an error although the file was already copied',
    detail:
      'If Modrinth recognised an added file but loading its details failed, "Import failed" appeared. ' +
      'The file was in the folder anyway and showed up later as an unknown mod. The button was also ' +
      'active while the game was running.'
  },
  'umschalten-gesperrte-datei': {
    title: 'Switching on and off failed on briefly locked files',
    detail:
      'If a virus scanner briefly held a mod open, switching it on or off failed right away with a ' +
      'technical message that contained the Windows user name. Other actions try again a moment later ' +
      'in that case.'
  },
  'download-nicht-abbrechbar': {
    title: 'Downloads during install and update could not be cancelled',
    detail:
      '"Cancel" waited during an install or an update until the file being downloaded was finished. ' +
      'With a stalled connection that could take several minutes. If the connection dropped, an ' +
      'English technical message appeared.'
  },
  'entdecken-modpacks-gefiltert': {
    title: '"Discover" showed modpacks only for the version of the first instance',
    detail:
      'Modpacks bring their own instance, but were filtered by the Minecraft version and mod loader of ' +
      'the instance chosen at the moment. Most modpacks were missing from the first page that way. ' +
      'Without any instance modpacks could not be installed at all, although the notice promised it.'
  },
  'entdecken-installieren-bei-laufendem-spiel': {
    title: 'Install buttons were active while the game was running',
    detail:
      'In "Discover" and in the project window "Install" stayed active while the target instance was ' +
      'running, and only failed after the click. In the mods tab the buttons vanished without ' +
      'explanation instead.'
  },
  'startbildschirm-alte-versionen': {
    title: 'The custom start screen was never activated on Minecraft 1.6 to 1.12',
    detail:
      'Minecraft before 1.13 lists resource packs under a different name than newer versions. The ' +
      'custom start screen was created there, but never switched on.'
  },
  'anmeldefehler-bei-einrichtung-unsichtbar': {
    title: 'Sign-in errors during the first setup were not shown',
    detail:
      'If signing in with Microsoft failed during the first setup, the sign-in window simply went back ' +
      'without an error message. Success messages were missing there too. Shortcuts like Ctrl+N worked ' +
      'during the setup and opened windows unexpectedly afterwards.'
  },
  'snapshot-einstellung-ohne-wirkung': {
    title: 'The setting "Show snapshots in the version list" had no effect',
    detail:
      'The wizard for new instances always started without snapshots, whatever was chosen in the ' +
      'settings.'
  },
  'oberflaeche-kleinere-anzeigefehler': {
    title: 'Several displays said something other than what actually applied',
    detail:
      'The home page showed "STARTING..." while an instance was only being set up, and its small play ' +
      'button stayed active. "Restore" was active for running instances and only failed after the ' +
      'confirmation. Many failed tasks hid a new, running one. Recordings and version lists that could ' +
      'not be loaded looked empty. Hyphens vanished from descriptions, and window widths below 640 ' +
      'became 854 without notice.'
  },
  'fehlerbericht-ip-hinweis-falsch': {
    title: 'The notice on error reports promised the IP address would not be stored',
    detail:
      'Anyone who allows error reports also sends them to the Launch Gabi server, and it stores the IP ' +
      'address with every report. The notice said the opposite and did not name the recipients. On top ' +
      'of that, names of instances and worlds as well as paths outside the user folder could appear in ' +
      'reports.'
  },
  'ordnerimport-verknuepfungskette': {
    title: 'A folder import could copy outside files through chained links',
    detail:
      'If an imported folder contained a link that pointed outside through a second link, the import ' +
      'on Windows without link permission copied the files at the target along, for example from your ' +
      'own Documents folder. They ended up in the instance and later in backups and exports.'
  },
  'linux-kein-menueeintrag': {
    title: 'On Linux there is no entry in the application menu, and the icon in the panel disappears after every update',
    detail:
      'On Linux, Launch Gabi could only be started by opening the AppImage file itself, because the ' +
      'launcher created no entry in the application menu. On top of that, the file carries the version ' +
      'number in its name. Every update deletes it and puts it back under a new name, so an icon pinned ' +
      'to the panel disappeared after every update.'
  },
  'linux-verknuepfung-temporaerer-pfad': {
    title: 'On Linux, desktop shortcuts to instances did not start',
    detail:
      'A shortcut or start script (start.sh) for an instance pointed on Linux to a folder that only ' +
      'exists while the launcher is running. Once the launcher was closed, clicking it did nothing.'
  },
  'cloud-anmeldung-vor-zustimmung': {
    title: 'The Backups page signed in to the cloud before you had accepted the note',
    detail:
      'Just opening Backups with a Microsoft account made the launcher confirm the sign-in with Mojang ' +
      'and sign in to the Launch Gabi cloud with the Minecraft name. That created an entry for the ' +
      'account there, even if you never wanted to use cloud backups and had not seen the note about ' +
      'them yet. Nothing was uploaded.'
  },
  'cloud-herunterladen-falsches-ziel': {
    title: 'When downloading a cloud backup, an unrelated instance with the same name was preselected',
    detail:
      'If an instance on this PC happened to have the same name as the one in the cloud backup, the ' +
      'launcher suggested restoring the backup into it without comparing the Minecraft version and mod ' +
      'loader. A choice already made, "Create as a new instance", could also jump back on its own. If ' +
      'the instance was running, the message about it only came after the whole backup had been ' +
      'downloaded.'
  },
  'cloud-webseite-ordner-fehlen': {
    title: 'A backup uploaded on cloud.launchgabi.com could clear away worlds and settings when restored',
    detail:
      'Backups uploaded through the website carry no list of their folders. The launcher therefore ' +
      'restored them as if they held worlds and settings: it moved those two folders of the instance ' +
      'aside but only unpacked what really sat under those names in the archive. If the archive held ' +
      'something else, worlds and settings were missing afterwards. The automatic safety copy taken ' +
      'before still had them.'
  },
  'cloud-downloads-sammeln-sich': {
    title: 'Downloaded cloud backups stayed on the PC forever',
    detail:
      'Every download put a full copy of the cloud backup into the backups of the instance. Unlike ' +
      'automatic backups, these copies were never cleaned up.'
  },
  'instanz-loeschen-verschwindet': {
    title: 'After a failed delete, the instance vanished from the list while its worlds stayed behind',
    detail:
      'If another program held a file of the instance while deleting it, the file with the settings of ' +
      'the instance was often already gone. The launcher rightly reported that deleting did not fully ' +
      'work, but then no longer showed the instance at all. A second attempt was impossible that way, ' +
      'and worlds and mods stayed invisible on the disk.'
  },
  'uebernommenes-spiel-fremde-pid': {
    title: 'An instance could get stuck as "still running from an earlier session"',
    detail:
      'If a game was still running when the launcher restarted, the launcher remembered it by its ' +
      'process number. If Windows handed that number to another program after the game ended, the ' +
      'instance kept counting as running until that program ended. It could not be started meanwhile, ' +
      'and launcher updates waited too. "Stop" lifted the block.'
  },
  'anmeldung-xbox-ausfall-kein-start': {
    title: 'If Xbox Live briefly failed while renewing the sign-in, the game would not start at all',
    detail:
      'When the sign-in has expired, the launcher renews it in several steps before starting. If ' +
      'Microsoft did not answer, the game still started with the stored session, so at least ' +
      'singleplayer worked. If only the later steps at Xbox Live or Minecraft did not answer, the ' +
      'start was aborted with a technical error message instead.'
  },
  'bat-wrapper-sonderzeichen': {
    title: 'A .bat or .cmd script as a wrapper could alter paths and arguments',
    detail:
      'A script used as a wrapper or as a command before launch runs through cmd.exe on Windows. If a ' +
      'path or an argument contained a percent sign, a quote, a ^ or a !, it reached Java changed. A ' +
      'folder name like "100%" could prevent the start that way.'
  },
  'mrpack-updates-fehlen': {
    title: 'After importing a Modrinth modpack, updates of its mods that were already out were not found',
    detail:
      'When importing an .mrpack file, the launcher did not keep track of when the bundled mod versions ' +
      'were released. The update check therefore treated everything published before the day of the ' +
      'import as up to date and only reported updates released afterwards.'
  },
  'curseforge-import-pakete-in-mods': {
    title: 'When importing a CurseForge modpack, resource packs and shaders could end up in the mods folder',
    detail:
      'Whether a file from a CurseForge modpack is a mod, a resource pack or a shader, the launcher asks ' +
      'CurseForge. If that one request failed, for example because CurseForge was overloaded, every file ' +
      'landed in the mods folder without a word. Resource packs and shaders then had no effect in game.'
  },
  'java-download-macos-linux-startet-nicht': {
    title: 'On macOS and Linux, a Java downloaded by the launcher could not be started',
    detail:
      'If the right Java version is missing, the launcher downloads it itself. On macOS and Linux it ' +
      'unpacked it without the permission to run the program file and tried it out right afterwards. ' +
      'That always failed with "Java 25 was downloaded but cannot be started" or the same message for ' +
      'another version. Minecraft 26.1 and newer is hit hardest, because hardly anyone has Java 25 ' +
      'installed already. Until the fix, installing Java 25 yourself and choosing it in the instance ' +
      'settings helps.'
  },
  'cloud-limit-1-5-gb': {
    title: 'The cloud still took at most 1.5 GB per backup instead of up to 5 GB',
    detail:
      'Since 1.0.23 up to 5 GB are meant to fit into the cloud in total, even in a single backup. That is ' +
      'what the notes on what is new say. The cloud server, however, still ran with the old limit: the ' +
      'launcher refused a backup over 1.5 GB as too large, and Backups still showed 1.5 GB as the maximum ' +
      'size. The change on the server was finished but not yet put in place. Since 1 November 2026 it applies ' +
      'on the server, for every version from 1.0.23. The launcher needs no update for this, it follows ' +
      'whatever the server allows.'
  },
  'lokale-mods-ohne-updates': {
    title: 'Mods not installed through the search never got updates and stayed old on a version change',
    detail:
      'A mod placed in the folder by hand or taken over from another launcher shows as "Local" under ' +
      'Installed. For such mods the launcher never looked for updates, even when they are on Modrinth, ' +
      'and "Change version" left them unchanged. After a move to 26.2, a mod for 1.21.11 could stay in ' +
      'the instance this way, with no sign that it is out of date. "Repair" could not replace it either.'
  },
  'versionswechsel-serverfehler-mods-aus': {
    title: 'If Modrinth or CurseForge answered with an error during "Change version", mods were switched off',
    detail:
      'If Modrinth or CurseForge was overloaded or answered with an error during a version change, the ' +
      'affected mods counted as not checkable and were switched off. The change still went through, and in ' +
      'the worst case the instance ended up on the new version without its mods. Switched off mods can be ' +
      'switched on again under Installed.'
  },
  'versionswechsel-gleichzeitig': {
    title: 'Right after "Change version" started, a second change or a game start could still go through',
    detail:
      'Between confirming and the actual start of a version change there was a short moment in which the ' +
      'instance did not count as busy yet. A second change, a game start or a repair could begin in that ' +
      'moment and work on the mods at the same time as the change.'
  },
  'versionswechsel-alte-updates': {
    title: 'After "Change version", updates for the old Minecraft version could be offered',
    detail:
      'If an update check was running during a version change, for example because the instance page was ' +
      'open, it afterwards recorded updates it had looked up for the old version. "Update" then installed a ' +
      'build for the old version.'
  },
  'versionswechsel-zurueck-bleibt-aus': {
    title: 'Switching back to the previous version left switched off mods off',
    detail:
      'Mods that "Change version" switches off because there is no build for the new version stayed off ' +
      'even after changing back to the old version. The overview counted them among the items that ' +
      'already fit.'
  },
  'versionswechsel-kleine-fehler': {
    title: 'Smaller faults in "Change version" and in the Java failure reason',
    detail:
      'After a version change, the instance page only showed newly installed dependencies once it was ' +
      'opened again. The final message also counted mods as switched off that were already off or could ' +
      'not be switched off. If the lookup of the current mod loader failed, the dialog silently jumped to ' +
      'Vanilla. A newer beta of a mod could be swapped for an older release. Also, the reason why a ' +
      'downloaded Java does not start was shown in German in the English interface.'
  },
  'versionswechsel-unterbrochen': {
    title: 'If the launcher was closed during "Change version", the instance was left half changed',
    detail:
      'If the launcher ended while "Change version" was swapping the mods, for example through a crash or a ' +
      'PC switched off, the instance stayed on the old version while some mods were already for the new ' +
      'one. The game then crashed on start, with no hint at why. A second change to the same version ' +
      'completes it. A staging folder was also left behind in the cache.'
  },
  'sicherer-grafikmodus-greift-nicht': {
    title: 'After repeated interface crashes the launcher did not start without graphics acceleration as announced',
    detail:
      'If the interface crashes three times within a minute, the launcher stops reloading it and announces ' +
      'that the next start runs once without graphics acceleration. That is the usual way out when a graphics ' +
      'driver makes the interface crash. At the next start, however, reading that note already failed because ' +
      'of a bug in the program. The launcher therefore started with graphics acceleration again, and the ' +
      'interface crashed again.'
  },
  'einstellungen-java-zu-breit': {
    title: 'In a small window the Java page of the settings stuck out to the right',
    detail:
      'Settings, Java & performance lists the Java installations found, with their path. An ordinary path ' +
      'such as that of an Eclipse Adoptium installation was wider than the room in a small window and ' +
      'pushed the whole page out to the right. The "Manage Java automatically" switch was cut off, and the ' +
      'cards and the memory slider ran up to the window edge.'
  },
  'filterfeld-zusammengedrueckt': {
    title: 'The filter field under "Installed" was squeezed down to one letter',
    detail:
      'On an instance page, Installed has a field for filtering next to the tabs for mods, resource packs, ' +
      'shaders and data packs. At the usual window size only the magnifier and one letter of it were left, ' +
      'at other sizes it slid under the sorting. In the smallest window the search field under Instances ' +
      'was also so narrow that its placeholder broke off.'
  },
  'kleine-darstellungsfehler-oberflaeche': {
    title: 'Minor display glitches in the interface',
    detail:
      'On Home, "Recently played" cut off the number of mods, and longer names ended early. Transparent ' +
      'buttons such as "Back" in the setup assistant showed only half a frame at the top. In the version ' +
      'list of a project the Stable and Beta badges sat further left or right depending on the date. ' +
      'Switching between sections of the settings or tabs of an instance shifted the content by a few ' +
      'pixels, depending on whether a scroll bar was showing. "Still to download" showed the size with a ' +
      'dot instead of a comma in German, and a lone cell in the "Before launch" grid left a grey area ' +
      'next to it.'
  },
  'einrichtung-anmeldung-unsichtbar': {
    title: 'During setup, "Add account" seemed to do nothing',
    detail:
      'In the last step of the setup at first start, "Add account" opens the sign-in window. It opened ' +
      'behind the setup assistant, though, and stayed invisible, so the button seemed not to react. The ' +
      'same went for "Manage" when an account was already signed in, and for notifications shown during ' +
      'setup. Skipping the step and signing in from the sidebar afterwards worked as usual.'
  },
  'abhaengigkeit-anderer-loader': {
    title: 'For some mods the launcher tried to install a dependency for another mod loader, which always failed',
    detail:
      'Some mods list the dependencies of every mod loader together on Modrinth. Zoomify for Fabric names ' +
      'KotlinLangForge that way, which only exists for Forge and NeoForge. The launcher tried to download that ' +
      'dependency too when installing, and the compatibility check showed it as missing with a button to fix ' +
      'it. The button failed every time with "There is no version of KotlinLangForge for Minecraft 26.2 ' +
      '(fabric)". The game itself does not need this dependency, the note can be ignored. Since 1.0.26 the ' +
      'launcher recognises such dependencies, does not install them and no longer reports them as missing.'
  },
  'aeltere-modversion-update-frage': {
    title: 'After switching a mod to an older version, the launcher asked about an update before every start',
    detail:
      'Anyone who deliberately put an older version of a mod in place through "Choose version" got the ' +
      '"Mods are outdated" notice before every start and had to press "Not now" each time. The launcher did ' +
      'not remember the choice. "Update now" and "Update all" also set the mod back to the newest version, ' +
      'undoing the switch. Until the fix, the older version stays as long as you choose "Not now" on that notice.'
  },
  'seite-nach-automatisch-beheben-veraltet': {
    title: 'After "Fix automatically" the instance page still showed the old state',
    detail:
      'Anyone who pressed Play on an instance page and chose "Fix automatically" in the "Problem found" window ' +
      'kept seeing the previous state in the mod list and under mod compatibility, such as the problem already ' +
      'solved or a missing mod that had long been installed. It was fixed all the same. Leaving the page and ' +
      'opening it again showed the right state.'
  },
  'java-25-knopf-fehlt': {
    title: 'Java & performance could not download Java 25, which Minecraft 26 needs',
    detail:
      'Anyone who turned off "Manage Java automatically" could only get Java 8, 17 and 21 there. Minecraft 26.1 ' +
      'and newer needs Java 25, though. With automatic management on, the launcher downloads Java 25 by itself, ' +
      'so nothing showed there.'
  },
  'ram-hinweis-nennt-windows': {
    title: 'The memory hint named Windows on macOS and Linux too',
    detail:
      'Under Java & performance, the memory setting said to leave at least 2 to 4 GB for Windows, on the Mac ' +
      'and on Linux as well. It meant the operating system in use.'
  },
  'altes-java-ohne-hilfsrechte': {
    title: 'On macOS and Linux, Minecraft and mods could not open other programs',
    detail:
      'A Java the launcher downloaded before version 1.0.25 got a helper file without permission to run. ' +
      'Minecraft started all the same, but anything that calls another program from inside the game failed ' +
      'with "posix_spawn failed, error: 13" in the log: for example opening links and folders from the game, ' +
      "Essential's update window or Sodium's graphics card detection. Java downloaded since 1.0.25 is fine, " +
      'but one already there was never corrected.'
  },
  'java-16-fehlt-fuer-1-17': {
    title: 'Minecraft 1.17 and 1.17.1 did not start because Java 16 could not be downloaded',
    detail:
      'Minecraft 1.17 and 1.17.1 need Java 16. The launcher downloads Java itself on start, but asks for a ' +
      'slim runtime that does not exist for Java 16 on any system. The start therefore stopped with "There ' +
      'is no Java 16 package for this system", on Windows, macOS and Linux. Workaround: download "Java 17" ' +
      'under Settings, Java, and pick it as the Java version in the instance settings. Minecraft 1.17 also ' +
      'runs on Java 17. Since 1.0.26 the launcher downloads the full Java 16 in that case.'
  },
  'loader-abfrage-alte-version-netzfehler': {
    title: 'For Minecraft versions without Fabric or Quilt, the wizard reported a connection error',
    detail:
      'Choosing a version that Fabric or Quilt do not exist for when creating an instance, such as 1.12.2, ' +
      '1.8.9 or a snapshot, showed "Lookup failed" for both, with a note that this was probably the ' +
      'internet connection. "Try again" never helped, because these loaders simply do not exist for that ' +
      'version. Forge, NeoForge and Vanilla could still be chosen.'
  },
  'absturzhilfe-fabric-api-fehlt-ganz': {
    title: 'With Fabric API missing entirely, crash help sent you on a search with no result',
    detail:
      'When the game crashed because Fabric API was missing, crash help only named one of its parts, such ' +
      'as "fabric-resource-loader-v0", and suggested searching for it under "Find content". It is not ' +
      'there, and there was no button to fix it. Even after installing Fabric API, the start stayed ' +
      'blocked. Workaround: install Fabric API under "Find content", then choose "Start anyway".'
  },
  'quilt-fabric-api-nicht-erkannt': {
    title: 'In Quilt instances, Quilted Fabric API was not recognised as Fabric API',
    detail:
      'Quilted Fabric API presents itself to other mods as Fabric API. The launcher did not know that: when ' +
      'a mod required Fabric API, it downloaded Fabric API on top during the install, and with automatic ' +
      'dependency downloads turned off, the check before the start blocked with "requires Fabric API". ' +
      'Workaround: "Start anyway".'
  },
  'sicherung-bei-offener-welt': {
    title: 'A backup always failed while a world was open in the game',
    detail:
      'Minecraft locks a small file named session.lock in every open world. The backup could not read it ' +
      'and stopped with "was locked by another program during the backup". It worked from the game’s ' +
      'main menu or with the game closed. A restore does not need this file.'
  },
  'fehlerbericht-ipv6-adressen': {
    title: 'Error reports did not remove IPv6 addresses written in short form',
    detail:
      'Before sending, the launcher removes IP addresses from an error report. IPv6 addresses in the usual ' +
      'short form with "::", such as 2001:db8::1, were not recognised and stayed in the report. This only ' +
      'affects reports that contain such an address, for example after a connection error.'
  },
  'beta-verlassen-update-bleibt': {
    title: 'After leaving the beta programme, a beta update already on offer stayed',
    detail:
      'Leaving the beta programme while a beta was already offered or downloaded as an update kept it on ' +
      'offer, and it could still be installed until the launcher was restarted. The notice when leaving ' +
      'promised the normal updates again from then on.'
  },
  'welten-reiter-nach-spielen-veraltet': {
    title: 'The "Worlds" tab did not show new worlds after playing',
    detail:
      'Staying on the "Worlds" tab of an instance page while playing showed neither new worlds nor the new ' +
      'size or "Last played" afterwards. Only switching tabs showed the current state. The same went for ' +
      'screenshots in the "Recordings" tab.'
  },
  'forge-installer-bibliotheken-doppelt': {
    title: 'Forge could not be installed on a PC where it had never been set up',
    detail:
      'The Forge installer needs some libraries in several versions at once for its steps. The launcher ' +
      'downloaded only the first version of each, and the setup stopped with "Forge installation step 1 ' +
      'failed" and a long technical message. Reproduced with Forge for Minecraft 1.20.1. The installers of ' +
      'all checked Forge and NeoForge versions from 1.16.5 on list their libraries the same way. Since 1.0.26 ' +
      'the launcher downloads every version the installer needs; Forge 1.20.1 and NeoForge 21.1 then set up ' +
      'on an empty PC.'
  },
  'cloud-download-sofort-weggeraeumt': {
    title: 'A cloud backup vanished right after downloading it into an existing instance',
    detail:
      'When an instance already held two backups downloaded from the cloud that were newer than the one ' +
      'just downloaded, the launcher cleaned the new one away before it was restored. The restore then said ' +
      '"Backup not found". The backup in the cloud stayed.'
  },
  'startskript-umlaute-im-pfad': {
    title: 'An instance\u2019s start script did not find the launcher when the Windows user name has umlauts',
    detail:
      'The start.bat file the launcher can create for an instance contains the path to the launcher. When ' +
      'that path holds an umlaut or another special character, as in C:\\Users\\Jürgen, Windows read it ' +
      'wrongly, and a double-click started nothing. A script created before has to be created again once ' +
      'after the update.'
  },
  'modpack-ungueltiger-dateiname': {
    title: 'A single file with a name not allowed on Windows stopped the whole modpack import',
    detail:
      'Modpacks built on Linux or macOS can hold file names with characters such as ? | " < > *. Windows does ' +
      'not allow such names, and the import stopped at that one file instead of skipping it. Files already ' +
      'unpacked stayed in the game folder.'
  },
  'offline-start-blockiert-abhaengigkeit': {
    title: 'Without internet, the check before the start could block the game with "requires P7dR8mSH"',
    detail:
      'When a required dependency was put into the mods folder by hand or came from the other provider, such ' +
      'as Fabric API from Modrinth for a CurseForge mod, the check recognises it only by its name, which it ' +
      'looks up online. Without a connection it reported the dependency as missing, with an unreadable id ' +
      'instead of the name, and blocked the start. Workaround: "Start anyway".'
  },
  'modpack-zip-bombe': {
    title: 'A crafted modpack could freeze the launcher and fill the memory',
    detail:
      'An archive can state a size of zero for a file that grows to gigabytes when unpacked. The launcher\u2019s ' +
      'size check relied on that statement. Merely opening such a crafted modpack of 1.5 MB made the launcher ' +
      'hang for about 20 seconds and take more than 3 GB of memory, a bigger one correspondingly longer. ' +
      'Only affects modpacks from an unknown source.'
  },
  'ordner-import-verknuepfung-schleife': {
    title: 'Importing a folder with a link to itself copied everything many times over',
    detail:
      'When an instance folder from another launcher held a folder link (junction) pointing to a folder above ' +
      'it, the import followed it again and again and copied worlds and mods about twenty times, up to the ' +
      'maximum path length or a full disk.'
  },
  'curseforge-viele-dateien': {
    title: 'For CurseForge mods with very many files, the launcher did not find some versions',
    detail:
      'The launcher reads at most 750 files of a CurseForge project. Big mods have more, Just Enough Items ' +
      'for example over 3800. Whatever lies beyond was not seen, and the launcher then said "no version for ' +
      'this Minecraft version" although there is one, or offered no update. Workaround: install the same mod ' +
      'from Modrinth if it is there. Since 1.0.26 the launcher asks CurseForge for its own Minecraft version ' +
      'specifically, and for a particular file directly.'
  },
  'modpack-ueber-2-gb': {
    title: 'Modpacks over 2 GB could not be imported',
    detail:
      'A valid modpack larger than 2 GB, for example with bundled worlds, was refused with "This is not a ' +
      'valid .mrpack archive". To check it, the launcher reads the whole archive into memory, which only ' +
      'works up to 2 GB. Since 1.0.26 it reads large modpacks file by file.'
  },
  'tote-verbindung-vier-minuten': {
    title: 'With a connection that never answered, the launcher waited about four minutes',
    detail:
      'When the internet connection hung without reporting an error, as on Wi-Fi with a sign-in page or with ' +
      'bad reception, the launcher tried a request four times with a minute of waiting each before it fell ' +
      'back to its stored data. The version picker or the start hung that long. Measured: 243 seconds. Since ' +
      '1.0.26 it falls back to the stored data after 20 seconds at most.'
  },
  'apple-silicon-minecraft-1-18': {
    title: 'On Macs with an Apple chip, Minecraft 1.18 to 1.18.2 did not start',
    detail:
      'These versions ship their graphics libraries for Intel processors only. On a Mac with an Apple chip ' +
      'the launcher downloads a Java for Apple chips, which cannot load those libraries. Mojang’s own ' +
      'launcher takes an Intel Java for these versions, which runs through Rosetta. The same hits older ' +
      'versions when a Java 8 for Apple chips is installed. Minecraft 1.19 and newer are not affected. ' +
      'Workaround: install a Java 17 for Intel (x64) and pick it in the instance settings.'
  },
  'appimage-ubuntu-24': {
    title: 'On Ubuntu 24.04 and newer, the launcher did not start as an AppImage',
    detail:
      'Since 24.04, Ubuntu allows certain protection features only with a permission of their own, which an ' +
      'AppImage cannot bring along. The launcher’s interface therefore stops before the first window. ' +
      'This affects every program built on Electron like the launcher. Workaround: start the launcher from ' +
      'the terminal with the option --no-sandbox.'
  },
  'mac-ampelknoepfe-ueber-titel': {
    title: 'On the Mac, the window buttons sat on top of the “Launch Gabi” lettering',
    detail:
      'macOS draws the three round buttons for closing, minimising and zooming in the top left corner of the ' +
      'window. The launcher left only a narrow margin there, so the buttons sat right on top of the “Launch ' +
      'Gabi” lettering and the indicators next to it, such as “Minecraft is running”. Everything still worked, ' +
      'it was just hard to read. Since 1.0.26 the lettering starts to the right of the buttons.'
  },
  'mac-alte-versionen-kein-fenster': {
    title: 'On the Mac, Minecraft versions before 1.13 opened no window',
    detail:
      'Versions before 1.13, verified with 1.12.2, did start on the Mac, the music could even be heard, but the game ' +
      'window never appeared and no icon showed up in the Dock. On the Mac the launcher always passed a ' +
      'setting that only the graphics library of Minecraft 1.13 and later needs. The older library of the ' +
      'versions before cannot open its window with it. Since 1.0.26 only versions from 1.13 on get this setting.'
  },
  'mac-tastenkuerzel-strg': {
    title: 'On the Mac, the launcher named shortcuts with Ctrl instead of Cmd',
    detail:
      'The search in the sidebar showed “Ctrl K”, the command palette “Ctrl N”, and the problem report said ' +
      'pictures could be pasted with Ctrl+V. On the Mac these shortcuts belong on the Cmd key, and that is ' +
      'where they worked. Since 1.0.26 the Mac shows ⌘ or Cmd.'
  },
  'beta-beitritt-429-falscher-rat': {
    title: 'When joining the beta after too many attempts, the launcher advised signing in again',
    detail:
      'Anyone who joined the beta programme, left it and tried to join again shortly after got “Mojang ' +
      'refused the confirmation (HTTP 429). Sign in again in the launcher”. But 429 means Mojang has just ' +
      'received too many requests in a short time, and signing in again does not help with that. ' +
      'Workaround: wait a few minutes and then try again. Since 1.0.26 the launcher says exactly that.'
  },
  'mac-beta-download-haengt': {
    title: 'On the Mac, downloading a beta stood still forever on a hanging connection',
    detail:
      'Beta testers fetch a new beta on the Mac with a button of its own. If no more data arrived halfway ' +
      'through the download without the connection breaking, the launcher waited without end. The percentage ' +
      'stood still, and a new attempt only worked after restarting the launcher. Since 1.0.26 the download ' +
      'stops after a minute without data and can be started again right away.'
  },
  'hintergrund-dauerlast': {
    title: 'The moving background kept the processor and graphics busy, even when nobody did anything',
    detail:
      'As long as the launcher window was in front, the small cubes in the background kept moving without ' +
      'pause. That kept the graphics and the processor busy, even on a page nobody was using. On laptops this ' +
      'costs battery and keeps the fan running. With the window in the background everything stood still as ' +
      'intended. Since 1.0.26 the background stops after 15 seconds without input and moves on with the next ' +
      'mouse movement.'
  },
  'kleinere-fehler-oberflaeche-november': {
    title: 'Smaller faults in the interface from the review in November',
    detail:
      'Very long instance names ran out of the large header on the instance page and on Home and were cut ' +
      'off mid word, and the cards did not show the full name on hover. The command palette (Ctrl+K) showed ' +
      'a group heading above almost every row. In the settings the "Change" button next to the storage ' +
      'location was cut off in a small window in English. And "Discover" warned on every visit that ' +
      'CurseForge was not connected, although nobody had chosen CurseForge. Small grey hint texts had too ' +
      'little contrast, toasts vanished even while being read, and after closing the command palette the ' +
      'keyboard focus was nowhere. All fixed since 1.0.26.'
  },
  'kleinere-fehler-tiefensuche-3': {
    title: 'Smaller faults from the third deep search in November',
    detail:
      'The snapshots 22w18a and 22w19a could not be installed on Windows and macOS. Files from a modpack named ' +
      'like nul, aux.txt or with a trailing dot could no longer be deleted in Explorer. Importing a real ' +
      '.minecraft folder also copied its Java runtimes and the official launcher\u2019s account file into the ' +
      'instance, and when a version without a mod loader was played there last but mods were in the folder, ' +
      'an older version with a loader was chosen. Read-only files stayed read-only after an import. "Reset ' +
      'settings" forgot the consent to cloud backups. With snapshots, the version picker showed only the ' +
      'newest 200 entries without saying so. The automatic backup after playing was skipped with a warning ' +
      'when mods were installed right afterwards. A Forge build that no longer exists said "try again later". ' +
      'Without internet, the check before the start showed the wrong Java version for some snapshots. The ' +
      'custom start screen (beta) got a wrong pack format for snapshots and April Fools versions.'
  },
  'kleinere-fehler-tiefensuche-13-november': {
    title: 'Smaller faults from the second deep search in November',
    detail:
      'When a virus scanner briefly held a mod while it was switched on or off, an install at the same ' +
      'moment could vanish from the mod list. "Cancel" during a game start no longer worked once the files ' +
      'were checked, and Minecraft started anyway. The pre-launch command already ran before the ' +
      'environment variables and the wrapper command were asked about. When Java could not be started, an ' +
      'English system message with the file path showed. A wrapper command that exited right away was ' +
      'written to the log in full. Cancelling "Get Java" after the download did nothing, Java was installed ' +
      'anyway, and trying again at once could get in the way of the cancelled install. A cloud backup with ' +
      'an unknown mod loader was created as a new instance that could never be set up, and the download ' +
      'still counted as a success. When the connection stalled without an error during an upload or ' +
      'download, the task hung until cancelled by hand. An instance without a fixed loader build was ' +
      'exported as a modpack without a loader version, which other launchers and this one refused, and ' +
      'the launcher’s own start screen pack went along in the export. When the file with the accounts ' +
      'was damaged, every Microsoft account had to be signed in again. Choosing an account just removed in ' +
      'a second view made another account active, one that was never chosen. A crafted launchgabi link ' +
      'from a web page could slip extra details into the launcher’s navigation. When the NeoForge or ' +
      'Forge server sent an unexpected answer once, NeoForge showed "Lookup failed" for up to half an hour, ' +
      'and Forge lost its "recommended" mark for up to an hour. The "Change version" preview counted mods ' +
      'switched off by hand among those the change switches off. When the launcher was closed in the middle ' +
      'of a version change, mods stayed switched off without coming back on when changing back. Whatever ' +
      'was typed into the instance settings while saving ran counted as saved and was lost without a ' +
      'question when leaving the page. The check before the start could show the old state again shortly ' +
      'after a change. When a data pack failed to install, the world picker closed and the chosen worlds ' +
      'were gone. Under "Discover", a project still showed "Installing" after switching the target instance. ' +
      'Starting again very quickly after a crash, the still running analysis of the old crash could block ' +
      'the new start. When an old automatic backup could not be deleted during the cleanup, backups already ' +
      'deleted stayed in the list. Joining the beta programme while an update check was running showed the ' +
      'beta only at the next check, hours later. Deleting an instance while it was still being set up and ' +
      'creating one of the same name right away made the new one count as set up once the old setup ' +
      'ended. When quitting was turned down because a game was still running, the launcher window did not ' +
      'come back after the log window was closed.'
  },
  'mod-update-braucht-neueren-loader': {
    title: 'A mod update could install a version that needs a newer Fabric Loader',
    detail:
      'Modrinth does not say which mod loader a new version needs at least. That is how Fabric Language ' +
      'Kotlin 1.14 reached instances with Fabric Loader 0.19.3, while it needs 0.19.5 or newer, and Minecraft ' +
      'no longer started. Workaround: right-click the mod, "Choose version…" and take the previous version, ' +
      'or move the instance to a newer Fabric Loader through "Change version". Since 1.0.26 the launcher reads ' +
      'from the file itself which Fabric Loader it needs before every update and install, and otherwise takes ' +
      'the newest version that fits.'
  },
  'absturzhilfe-version-braucht-neueren-loader': {
    title: 'The crash help could suggest a mod version that itself needs a newer Fabric Loader',
    detail:
      'When a mod needed a newer version of another mod, the crash help suggested the newest fitting one ' +
      'without checking which Fabric Loader that version needs itself. For Fabric Language Kotlin that was ' +
      '1.14, which needs Fabric Loader 0.19.5, and the game crashed again. Only affects the beta ' +
      '1.0.26-beta.3. Workaround: right-click, "Choose version…" and take the highest version that still ' +
      'fits your own Fabric Loader. Since 1.0.26 the crash help only suggests versions that fit the ' +
      'instance\'s Fabric Loader.'
  },
  'versionswechsel-festgehaltene-mods': {
    title: '"Change version" swapped kept mods even when they already fitted',
    detail:
      'Anyone who kept a mod on a version through the right-click menu and then only changed the mod ' +
      'loader or moved to a fitting Minecraft version got the mod swapped for the newest version anyway, ' +
      'and the hold was gone. Only affects the 1.0.26 betas.'
  },
  'cloud-backup-falsche-version': {
    title: 'A cloud backup carried the Minecraft version the instance had at upload, not the one of the backup',
    detail:
      'When an instance was moved with "Change version" after a backup was made and that older backup was ' +
      'only uploaded afterwards, the cloud showed the new version. Downloading it as a new instance then ' +
      'created an instance with the wrong Minecraft version and the old mods, which did not start. From ' +
      '1.0.26 on every new backup remembers its version. Older backups do not know it and still carry the ' +
      'version the instance has at upload.'
  },
  'cloud-backup-ohne-mods-unklar': {
    title: 'Uploading and downloading cloud backups never said that a default backup holds no mods',
    detail:
      'Without a selection, a backup only holds worlds and settings. Anyone who put such a backup in the ' +
      'cloud and downloaded it as a new instance on another PC got an instance without mods, with no note ' +
      'about it anywhere beforehand.'
  },
  'absturzhilfe-fabric-api-module': {
    title: 'The crash help took parts of Fabric API for files added by hand',
    detail:
      'When a mod needed a newer version of a part of Fabric API, such as "fabric-rendering-v1", the crash ' +
      'help said the file had been added by hand and offered no button. Updating Fabric API itself would ' +
      'have been right. Only affects the 1.0.26 betas.'
  },
  'befehl-vor-start-haengt': {
    title: 'A "command before start" with a lot of output held up the game start for five minutes',
    detail:
      'When the own command before the start printed a lot of text, such as a sync script, it got stuck, ' +
      'because the launcher never read its output. The start then waited five minutes and gave up. The ' +
      "command's output was not in the log either."
  },
  'java-argument-jar-ohne-rueckfrage': {
    title: 'Own Java arguments that start another program ran without asking',
    detail:
      'Java arguments that load foreign program code ask before the first start. "-jar" and "-m" were ' +
      'missing from that check. An instance from a foreign source with such an argument could have started ' +
      'another program instead of Minecraft.'
  },
  'wiederherstellung-rueckgaengig-nach-neustart': {
    title: 'When cleaning up after a restore failed, the next start undid the restore',
    detail:
      'When a virus scanner held a file in the staging folder after a successful restore, the note of a ' +
      'running restore stayed there. The next start of the launcher took it for an interrupted one and ' +
      'brought back the state from before, without a word. Staging folders left half deleted were never ' +
      'cleaned up either.'
  },
  'mod-update-alte-datei-bleibt': {
    title: 'When the old file could not be deleted during a mod update, the mod was there twice',
    detail:
      'When a virus scanner, for example, held the old file of a mod, the update still reported success. ' +
      'The old file stayed in the mods folder, showed up as a second mod at the next sync, and the game ' +
      'did not start with the duplicate.'
  },
  'instanzseite-nach-spielen-veraltet': {
    title: 'The page of an instance still showed the old play time after playing',
    detail:
      'Anyone who played from the page of an instance and stayed there afterwards kept seeing the state ' +
      'from before the game under statistics and "Before you play", such as play time, sessions and "Last ' +
      'played". Only leaving and reopening it showed the right state.'
  },
  'leere-loader-version-immer-neueste': {
    title: 'Instances without a fixed loader version got the newest mod loader at every start, unasked',
    detail:
      'When the first setup of an instance failed before it could fix the version of the mod loader, for ' +
      'example an import without internet, that version stayed empty. Later starts and repairs then took ' +
      'the newest loader every time without remembering it, and quietly set up every new Forge and ' +
      'NeoForge build.'
  },
  'reparatur-abgebrochener-loader-wechsel': {
    title: 'Repair reported an interrupted change of mod loader as solved, while mods for both loaders stayed mixed',
    detail:
      'When "Change version" from one mod loader to another on the same Minecraft version was cut off, ' +
      'for example by closing the launcher, the repair only checked the Minecraft version of the mods. The ' +
      'mods already swapped for the other loader stayed, and the game crashed afterwards.'
  },
  'kleinere-fehler-tiefensuche-november': {
    title: 'A number of smaller bugs, found in a deep search in November',
    detail:
      'Backups were named after the time in UTC instead of your own. After a crash on macOS and Linux the ' +
      'message said "code null". A link to a section of the settings did nothing on the second click. ' +
      'Shortcuts opened windows on top of an open dialog. "Play" in the command search gave no feedback for ' +
      'an instance that was starting. "Remove background" left the "unsaved" bar standing. "Get Java" ' +
      'showed no progress. A switched off dependency was ' +
      'not switched back on when installing. A modpack with an unknown mod loader was quietly imported as ' +
      'vanilla. Error reports turned four part version numbers into an IP address. Anyone who left the beta ' +
      'programme during a renewal was back in afterwards.'
  },
  'kleinere-fehler-absturzhilfe-beta': {
    title: 'Smaller bugs of the crash help and the loader notice in the betas',
    detail:
      'A "mod missing" suggestion stayed after the mod had been installed by hand. After a very quick ' +
      'restart the report of the previous crash could appear. When two mods needed different versions of ' +
      'the same mod, only the first was taken into account. The notice about a newer mod loader vanished ' +
      'when its lookup failed once, and its button did not check whether a repair or restore was running. ' +
      'Only affects the 1.0.26 betas.'
  },
  'akzent-knoepfe-schwer-lesbar': {
    title: 'White text on colored buttons was hard to read, and barely readable with light accent colors',
    detail:
      'Main buttons such as "New instance" and "Play", the buttons inside notices and the circle with the ' +
      'question mark always carry white text on the chosen accent color. With light accent colors such as ' +
      'yellow, orange, green or turquoise the difference is so small that the text is barely readable, and ' +
      'even the default purple stays below the usual minimum. On top of that, links and accent badges ' +
      'stayed purple whatever accent color was chosen. Until it is fixed: pick a darker accent color, for ' +
      'example blue, under Settings, Appearance.'
  },
  'update-pruefung-offline-alles-aktuell': {
    title: '"Check for updates" reported "Everything is up to date" without an internet connection',
    detail:
      'When an instance had only one or two mods from Modrinth or CurseForge, the update check reported ' +
      '"Everything is up to date" after a few seconds without an internet connection, although it could not ' +
      'check a single mod. The notice about the missing connection only came after three failed mods in a ' +
      'row. To be sure, check again once the connection is back.'
  },
  'data-packs-als-mod-installiert': {
    title: 'In the "Data Packs" tab many entries were installed as a mod without asking for the world',
    detail:
      'Modrinth lists many popular data packs, such as VeinMiner, Terralith or Tectonic, as a mod at the ' +
      'same time. The launcher took over that classification even when they were found in the "Data Packs" ' +
      'tab. "Install" then put the mod version together with its dependencies such as the Fabric API into ' +
      'the instance’s mods folder, instead of asking for the world and adding the data pack there. In an ' +
      'instance with a matching mod loader the mod version usually works the same, in a vanilla instance it ' +
      'has no effect.'
  },
  'einrichtung-ohne-titelleiste': {
    title: 'During the first-time setup the window could not be moved, minimized or closed',
    detail:
      'The launcher draws its own title bar with the window buttons. On the setup pages at the very first ' +
      'start it was missing, so the window could not be moved, minimized or closed with the mouse there. ' +
      'Workaround: finish or skip the setup, after that the title bar is there. Closing also works with ' +
      'Alt+F4 or via the icon in the taskbar.'
  },
  'fenster-groesser-als-bildschirm': {
    title: 'With enlarged Windows display scaling the window reached past the edge of the screen',
    detail:
      'The window has a fixed minimum size. When Windows enlarges the display, for example to 125 % or 150 ' +
      '%, this minimum size is enlarged too and on smaller screens becomes bigger than the space Windows ' +
      'has available. Measured on a 1440x900 screen at 150 %: the window was 131 pixels too wide and 141 ' +
      'pixels too tall, and the close button was off screen. Affected are for example 1366x768 from 125 % ' +
      'and 1920x1080 from 175 %. Workaround: maximize the window (double-click the title bar or Windows key ' +
      '+ arrow up), then it fits.'
  },
  'neue-instanz-leere-suche-weiter': {
    title: 'New instance: a version search without results still let you continue',
    detail:
      'When the search in the first step found no version, the list stayed empty without any notice. "Next" ' +
      'could still be clicked and carried the previously chosen, now invisible version into the next step. ' +
      'Without paying attention you could create a different version than intended. The chosen version is ' +
      'shown at the top of the next step, where it can be checked.'
  },
  'neue-instanz-schliesst-ohne-rueckfrage': {
    title: 'New instance: Esc or a click outside the window discarded all input without asking',
    detail:
      'The new instance wizard closed immediately at any step on Esc, on the cross or on a click outside ' +
      'the window. Version, mod loader, name, icon and memory were then gone, without asking whether you ' +
      'really wanted to cancel.'
  },
  'kontextmenue-tastatur-falscher-eintrag': {
    title: 'With the keyboard, the right-click menu of an instance could run the wrong entry',
    detail:
      'The menu that a right-click on an instance opens never received the keyboard focus. Pressing Tab and ' +
      'then Enter while the menu was open did not run the button that had the focus, but the highlighted ' +
      'menu entry. The first entry is "Play", so the game could start instead of, for example, "Mark as ' +
      'favorite". Used with the mouse, this does not happen.'
  },
  'modpack-import-englische-meldung': {
    title: 'Importing a modpack showed a raw technical message for a damaged file',
    detail:
      'Choosing a damaged ZIP file during import showed the raw message "ADM-ZIP: Invalid or unsupported ' +
      'zip format. No END header found". For a file without modpack content it only said that ' +
      '"modrinth.index.json" was missing, without saying what to do instead. In both cases it means: the ' +
      'file is not a modpack or is incomplete. Workaround: download the modpack again, as .mrpack from ' +
      'Modrinth or as a ZIP from CurseForge.'
  },
  'einrichtung-java-nur-schalter': {
    title: 'In the first-time setup, "Manage Java automatically" could only be changed with the small switch',
    detail:
      'The "Manage Java automatically" row in the second step of the first-time setup lit up as soon as ' +
      'the mouse was over it, like the clickable cards elsewhere in the launcher. Clicking the text or the ' +
      'card did nothing, though, only the small switch on the right reacted. Anyone who clicked the text ' +
      'kept automatic Java management without noticing. Workaround: check Settings, Java & performance and ' +
      'change the switch there.'
  },
  'mojang-freetype-fix-nicht-geladen': {
    title: "Mojang's security update for Minecraft 26.1 to 26.3 did not reach Launch Gabi",
    detail:
      'On 25 November 2026 Mojang replaced the FreeType font library in Minecraft 26.1, 26.2 and 26.3 ' +
      'with a fixed build. The old one has a hole known as "Minecraft2Shell": a crafted resource pack ' +
      'offered by a server can run foreign code on the PC through a font. Mojang did not release a new ' +
      'version number for this, it only changed the version file. Launch Gabi downloads a version file ' +
      'only the first time, though, and always uses the stored one after that. Anyone who had loaded one ' +
      'of these versions in Launch Gabi before 25 November kept starting it with the old library. For ' +
      'Minecraft 1.20.5 to 1.21.11 Mojang has not replaced the library so far. Workaround: only accept ' +
      'resource packs from servers you trust. Minecraft asks before downloading, unless you allowed them ' +
      'for a server in the server list for good.'
  },
  'backup-ohne-einstellungen-und-serverliste': {
    title: "Backups and cloud backups did not include the game settings and the server list",
    detail:
      'A backup only holds the folders you pick: worlds, config, mods, resource packs, shaders and ' +
      'screenshots. The file options.txt with graphics settings and key bindings and the file servers.dat ' +
      'with the server list are in none of these folders, so they never came along. Anyone who downloads ' +
      'a cloud backup on another PC, or restores the backup of a deleted instance, gets the worlds and ' +
      'mods back, but default settings and an empty server list. "Config" only means the config folder of ' +
      'the mods. Workaround: take the two files from the instance folder by hand.'
  },
  'details-pakete-keine-version': {
    title: "In the detail window, resource packs, shaders and data packs found no version for instances with a mod loader",
    detail:
      'Opening the details of a resource pack, a shader or a data pack from Modrinth in Discover or in ' +
      'the "Find content" tab of an instance with Fabric, Forge, NeoForge or Quilt showed "There is no ' +
      'release for Minecraft ...". The filter "Compatible only" required every version to name the mod ' +
      'loader of the instance. Only mods do that, resource packs name "minecraft" there, shaders for ' +
      'example "iris" and data packs "datapack". The same applied in the right-click menu of an installed ' +
      'pack under "Choose version…". The "Install" button on the card in the list was not affected. ' +
      'Workaround: turn off the filter "Compatible only" in the detail window and choose the version for ' +
      'your Minecraft version.'
  },
  'duplizieren-ohne-rueckmeldung': {
    title: "Duplicating a large instance ran for a long time without any feedback",
    detail:
      'Through the right-click menu in the instance list, the launcher showed nothing while duplicating ' +
      'until the copy was finished, no progress and no entry among the running tasks. For an instance ' +
      'with large worlds, many mods or resource packs this easily takes a minute, 48 seconds were ' +
      'measured for 727 MB in 8000 files. During that time it looked as if the click had done nothing, ' +
      'and the copy only appeared in the list at the end. Closing the launcher before that left no copy. ' +
      'Workaround: after the click, wait until the message "Instance duplicated" appears.'
  },
  'absturzhilfe-konflikt-nur-ausschalten': {
    title: "The crash help only offered to switch a mod off when two mods did not work together, instead of a fitting version",
    detail:
      'When Fabric reported at launch that a mod does not work with certain versions of another mod, for ' +
      'example MaLiLib 0.29.7 and Sodium before 0.9.1, the crash help only looked for a newer version of ' +
      'the first mod. If there was none, it suggested switching it off, even when an update of the other ' +
      'mod would have solved the problem. Workaround: update the other mod. If its version is held, first ' +
      'choose "Allow updates again" in its right-click menu.'
  },
  'update-ohne-vertraeglichkeitspruefung': {
    title: "\"Install updates\" put in mod versions that rule out another installed mod",
    detail:
      'A mod update was only checked against the Minecraft version and the Fabric Loader, not against ' +
      'whether the new version explicitly rules out another installed mod. That is how MaLiLib 0.29.7 got ' +
      'into an instance with Sodium 0.9.0 held, although MaLiLib 0.29.7 does not work with Sodium before ' +
      '0.9.1, and the game no longer started afterwards. Workaround: update the other mod as well, or set ' +
      'the updated mod back with "Choose version…" in its right-click menu.'
  },
  'neoforge-start-modules-export-package': {
    title: 'NeoForge and Forge instances stopped at launch with "Modules minecraft and … export package"',
    detail:
      'The launcher put the Minecraft game file into the launch command under its own name, such as ' +
      '1.21.8.jar. NeoForge and Forge from Minecraft 1.17 only skip that file when it is named after the ' +
      'loader version. Minecraft was therefore loaded twice, and Java stopped the launch, with or without ' +
      'mods. The game log then said "java.lang.module.ResolutionException: Modules minecraft and _1._21._8 ' +
      'export package …" or "Module minecraft contains package …". Reproduced with NeoForge for 1.21.1 and ' +
      '1.21.8 and with Forge for 1.20.1. Forge up to 1.16.5 was not affected. There is no workaround inside ' +
      'the launcher.'
  },
  'ordner-import-unlesbare-ordner': {
    title: "The folder import silently left out unreadable subfolders such as saves",
    detail:
      'When the launcher could not read a subfolder while taking over an instance from Prism, MultiMC or ' +
      'a .minecraft folder, for instance because it belongs to another user on Linux or macOS, it skipped ' +
      'it without a word and reported the import as finished. The worlds or settings inside were then ' +
      'missing from the new instance. A special file such as a named pipe in the folder made the import ' +
      'hang. Workaround: give your own user read permission on the folder before importing.'
  }
}

/**
 * `KNOWN_ISSUES` with title and detail swapped to English where a
 * translation exists. German fills any gap, since a missing translation
 * must never turn into a missing problem.
 */
export function knownIssuesLocalized(lang: LanguageId): KnownIssue[] {
  if (lang === 'de') return KNOWN_ISSUES
  return KNOWN_ISSUES.map((issue) => {
    const en = KNOWN_ISSUES_EN[issue.id]
    return en ? { ...issue, title: en.title, detail: en.detail } : issue
  })
}

export function issueStateLabel(lang: LanguageId, state: IssueState): string {
  return lang === 'en' ? ISSUE_STATE_LABEL_EN[state] : ISSUE_STATE_LABEL[state]
}
