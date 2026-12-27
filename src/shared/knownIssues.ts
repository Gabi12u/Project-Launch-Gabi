/**
 * Problems that are known but not yet out of the world.
 *
 * The counterpart to the changelog: that one says what is done, this one says
 * what is not. Both exist so a user can find out what is going on without
 * asking, and so nobody has to guess whether a fault they hit is already known.
 *
 * Two rules, and they are the whole point of the file:
 *
 *   1. Nothing goes in here that has not actually been observed. A guess
 *      presented as a known problem is worse than saying nothing at all.
 *   2. An entry leaves only when it is genuinely resolved, not when it becomes
 *      inconvenient. `fixed` is a real state with a version attached, so
 *      "behoben" can be checked rather than believed.
 */

export type IssueState = 'investigating' | 'fixing' | 'fixed' | 'limitation'

export interface KnownIssue {
  id: string
  title: string
  /** Plain language, for someone who is not going to read a stack trace. */
  detail: string
  state: IssueState
  /** ISO date the problem was first noticed. */
  since: string
  /** Empty means it affects every system. */
  platforms?: ('Windows' | 'macOS' | 'Linux')[]
  /** For `fixed`: the version that carries the fix. */
  fixedIn?: string
}

export const ISSUE_STATE_LABEL: Record<IssueState, string> = {
  investigating: 'Wird untersucht',
  fixing: 'Wird behoben',
  fixed: 'Behoben',
  limitation: 'Bekannte Grenze'
}

export const KNOWN_ISSUES: KnownIssue[] = [
  {
    id: 'mod-entfernen-kommt-zurueck',
    title: 'Ein entfernter Mod konnte von selbst wieder auftauchen',
    detail:
      'Entfernen war die einzige Änderung an den Mods einer Instanz, die nicht mit einem gleichzeitigen ' +
      'Abgleich der Mod-Liste mit der Festplatte zusammengehalten wurde. Fiel ein Entfernen genau in einen ' +
      'solchen Abgleich, etwa durch das Öffnen der Instanzseite oder eine Update-Prüfung, konnte der ' +
      'Abgleich den gerade entfernten Mod anhand seines noch nicht verschwundenen Standes erneut in die ' +
      'Liste schreiben. Seit 1.0.16 hält das Entfernen den Abgleich zurück, bis es fertig ist, genau wie ' +
      'es Installieren und Aktualisieren schon immer taten. Die Reparaturfunktion räumt bei dieser ' +
      'Gelegenheit auch schon vorhandene Dubletten aus früheren Fällen auf.',
    state: 'fixed',
    since: '2026-09-02',
    fixedIn: '1.0.16'
  },
  {
    id: 'launcher-schwarz-bei-spielstart',
    title: 'Launcher wird beim Spielstart komplett schwarz und reagiert nicht mehr',
    detail:
      'Startet man Minecraft aus dem Launcher heraus, konnte das Launcher-Fenster vollständig schwarz ' +
      'werden und ließ sich danach nicht mehr bedienen. Ursache war ein Absturz oder Hänger der ' +
      'Programmoberfläche selbst, für den es keine Erholung gab: das Fenster blieb bestehen, zeigte aber ' +
      'nur noch seine leere Hintergrundfarbe und reagierte auf nichts mehr, ohne dass der Launcher das ' +
      'bemerkte oder von selbst behob. Was genau die Oberfläche in diesem Moment zum Absturz brachte, ist ' +
      'nicht abschließend geklärt. Seit 1.0.16 lädt sich der Launcher in diesem Fall von selbst neu.',
    state: 'fixed',
    since: '2026-09-02',
    fixedIn: '1.0.16'
  },
  {
    id: 'gamepass-keine-lizenz',
    title: 'Game Pass wurde als "keine Lizenz" abgewiesen',
    detail:
      'Wer Minecraft über den Xbox Game Pass hat, konnte sich nicht anmelden: der Launcher meldete ' +
      '"Dieses Konto besitzt keine Minecraft-Java-Edition-Lizenz". Der Grund lag nicht am Konto. ' +
      'Der Launcher fragte bei Microsoft eine Liste der Berechtigungen ab und wertete eine leere ' +
      'Liste als fehlenden Besitz. Diese Liste kommt bei Game Pass aber nicht verlässlich gefüllt ' +
      'zurück, auch wenn das Konto spielen darf. Ab jetzt entscheidet das Spielerprofil: liefert ' +
      'Microsoft einen Spielernamen, kann das Konto spielen. Fehlt der Name noch, steht jetzt auch ' +
      'der richtige Weg dabei, und der ist bei Game Pass ein anderer als bei einem Kauf.',
    state: 'fixed',
    since: '2026-09-04',
    fixedIn: '1.0.17'
  },
  {
    id: 'login-http-400',
    title: 'Anmeldung endet mit Fehler 400',
    detail:
      'Bei einzelnen Konten brach die Microsoft-Anmeldung mit einem Fehler 400 ab. Ursache war, ' +
      'dass der Launcher sich mit der Anwendungs-ID des offiziellen Minecraft-Launchers anmeldete: ' +
      'Microsoft lässt diese gemeinsame Anwendung für fremde Programme zunehmend nicht mehr zu, und ' +
      'die Ablehnung kam genau in dem Moment, in dem jemand die Anmeldung im Browser abgeschlossen ' +
      'hatte. Seit 1.0.17 zeigt der Launcher diesen Fall wenigstens verständlich an, mit einer ' +
      'lesbaren Meldung samt technischem Code statt der rohen Fehlerzeile. Seit dem 8. September ' +
      '2026 gibt es eine eigene Anwendung, und am 11. September 2026 ist von Hand nachgemessen ' +
      'worden, dass der gesamte Anmeldeweg mit ihr durchläuft: Gerätecode, Anmeldung, Xbox Live, ' +
      'Xbox-Freigabe und Minecraft selbst nehmen sie ohne Weiteres an, ganz ohne das ursprünglich ' +
      'erwartete Freigabeformular. Wer den Launcher schon installiert hat, wird beim nächsten Start ' +
      'automatisch auf die eigene Anwendung umgestellt. Eine bereits angemeldete Sitzung ist davon ' +
      'nicht betroffen und läuft unter der Anwendung weiter, mit der sie sich ursprünglich angemeldet ' +
      'hat.',
    state: 'fixed',
    since: '2026-08-25',
    fixedIn: '1.0.18'
  },
  {
    id: 'anmeldung-falsches-system',
    title: 'Anmeldung konnte nach einer geänderten Einstellung dauerhaft scheitern',
    detail:
      'Beim Erneuern der Anmeldung im Hintergrund nutzte der Launcher die Anwendungs-ID, die gerade ' +
      'in den Einstellungen steht, nicht die, mit der sich das Konto ursprünglich angemeldet hatte. ' +
      'Wurde diese Einstellung geändert oder über "Einstellungen zurücksetzen" zurückgesetzt, ging ' +
      'jede weitere Erneuerung an das falsche System und scheiterte von da an immer mit Fehler 400, ' +
      'nur bei diesem einen Konto und ohne ersichtlichen Grund.',
    state: 'fixed',
    since: '2026-09-01',
    fixedIn: '1.0.14'
  },
  {
    id: 'vorstart-befehl-haengt',
    title: 'Ein hängender Vorstart-Befehl blockierte die Instanz dauerhaft',
    detail:
      'Wer in den Einstellungen einen eigenen Befehl vor dem Spielstart hinterlegt, dessen Instanz ' +
      'blieb auf unbestimmte Zeit auf "startet gerade" stehen, falls dieser Befehl selbst hängen ' +
      'blieb, etwa weil er auf eine Netzwerkantwort wartete. Weder eine Zeitgrenze noch der ' +
      'Abbrechen-Knopf griffen dabei, und die Instanz ließ sich bis zum Neustart des Launchers weder ' +
      'starten noch reparieren noch an ihren Mods ändern.',
    state: 'fixed',
    since: '2026-09-01',
    fixedIn: '1.0.14'
  },
  {
    id: 'fehlerbericht-datenschutz-luecken',
    title: 'Einzelne Daten in Fehlerberichten wurden nicht zuverlässig entfernt',
    detail:
      'Beim Säubern eines Fehlerberichts vor dem Versenden fehlte eine Regel gegen IP-Adressen, ' +
      'obwohl der Zustimmungsdialog genau das verspricht. Dazu blieb ein Windows-Benutzername mit ' +
      'Umlaut oder ähnlichen Zeichen am Rand unerkannt, eine E-Mail-Adresse konnte durch die ' +
      'Reihenfolge der Regeln unvollständig entfernt werden statt ganz zu verschwinden, und ein ' +
      'großgeschriebener Pfad wie C:\\USERS\\... rutschte durch.',
    state: 'fixed',
    since: '2026-09-01',
    fixedIn: '1.0.14'
  },
  {
    id: 'wiederherstellung-riskant',
    title: 'Wiederherstellen einer Sicherung kann Daten verlieren',
    detail:
      'Vor dem Einspielen schiebt der Launcher den bestehenden Stand zur Seite und holt ihn zurück, ' +
      'falls das Entpacken scheitert. Scheitert dabei das Zurückholen selbst, etwa weil Windows einen ' +
      'Ordner noch belegt, wurde der beiseitegelegte Stand trotzdem gelöscht und die Meldung behauptete, ' +
      'alles sei zurückgeholt. Dazu ließ sich das Spiel während einer Wiederherstellung starten, mitten ' +
      'in einen halb entpackten Weltordner hinein, und der Abbrechen-Knopf blieb wirkungslos. ' +
      'Unmittelbar vor jeder Wiederherstellung wird weiterhin automatisch eine vollständige Sicherung ' +
      'des Vorzustands angelegt.',
    state: 'fixed',
    since: '2026-08-31',
    fixedIn: '1.0.14'
  },
  {
    id: 'instanz-startet-nie-wieder',
    title: 'Eine Instanz lässt sich plötzlich nicht mehr starten',
    detail:
      'Bricht die Vorbereitung eines Starts sehr früh ab, blieb die Markierung "startet gerade" stehen. ' +
      'Danach ließ sich diese Instanz weder starten noch ihre Mods ändern, ohne erkennbaren Grund und ' +
      'ohne Fehlermeldung, bis der Launcher neu gestartet wurde. Weil interne Kennungen gelöschter ' +
      'Instanzen später erneut vergeben werden, konnte eine neu angelegte Instanz das Problem erben.',
    state: 'fixed',
    since: '2026-08-31',
    fixedIn: '1.0.14'
  },
  {
    id: 'reparatur-verwirft-mods',
    title: 'Die Reparatur kann frisch installierte Mods verwerfen',
    detail:
      'Die Reparaturfunktion merkt sich die Modliste zu Beginn und schreibt sie am Ende vollständig ' +
      'zurück. Wurde währenddessen ein Mod installiert oder aktualisiert, und das dauert bei großen ' +
      'Downloads durchaus Minuten, verschwand dessen Eintrag wieder. Die Datei blieb liegen und wurde ' +
      'später als unbekannter lokaler Mod ohne Herkunft und Version neu erfasst.',
    state: 'fixed',
    since: '2026-08-31',
    fixedIn: '1.0.14'
  },
  {
    id: 'aufnahme-abgeschnitten',
    title: 'Aufnahmen können am Ende abgeschnitten werden',
    detail:
      'Wird der Launcher geschlossen, während eine Aufnahme läuft, konnte er sich beenden, bevor die ' +
      'Datei fertig geschrieben war. Das letzte Stück fehlte dann, und weil das Fenster bereits zu war, ' +
      'ohne jede Meldung. Läuft die Festplatte während einer Aufnahme voll, blieb die Aufnahme zudem ' +
      'hängen, statt sauber abzubrechen.',
    state: 'fixed',
    since: '2026-08-31',
    fixedIn: '1.0.14'
  },
  {
    id: 'instanz-loeschen-waehrend-arbeit',
    title: 'Löschen während Start oder Mod-Arbeit war möglich',
    detail:
      'Das Löschen einer Instanz prüfte nur, ob das Spiel bereits läuft. Ein gerade laufender Start oder ' +
      'eine laufende Mod-Installation hielten es nicht auf, sodass Ordner verschwanden, während noch ' +
      'hineingeschrieben wurde.',
    state: 'fixed',
    since: '2026-08-31',
    fixedIn: '1.0.14'
  },
  {
    id: 'update-hinweis-einmalig',
    title: 'Der Hinweis auf ein fertiges Update ließ sich leicht verpassen',
    detail:
      'Ein heruntergeladenes Update meldete sich genau einmal mit einer Einblendung, die nach wenigen ' +
      'Sekunden von selbst verschwand, und danach nie wieder. Wer den Launcher im Hintergrund offen ' +
      'lässt, erfuhr davon nur noch, wenn er von sich aus in die Einstellungen sah.',
    state: 'fixed',
    since: '2026-08-31',
    fixedIn: '1.0.14'
  },
  {
    id: 'mods-doppelt',
    title: 'Mods erscheinen doppelt in der Liste',
    detail:
      'Beim Aktualisieren konnte derselbe Mod zweimal in der Liste auftauchen. Grund war ein ' +
      'Zeitfenster: die neue Datei lag bereits auf der Platte, war aber noch nicht eingetragen, ' +
      'und ein Abgleich in genau diesem Moment hielt sie für einen unbekannten zweiten Mod. ' +
      'Ausgelöst wurde das von ganz gewöhnlichen Handlungen wie dem Öffnen der Instanzseite.',
    state: 'fixed',
    since: '2026-08-30',
    fixedIn: '1.0.14'
  },
  {
    id: 'einfrieren-linux',
    title: 'Der Launcher friert zeitweise komplett ein',
    detail:
      'Mehrere Vorgänge durchsuchten Ordner blockierend und liefen dabei von selbst, etwa die ' +
      'Speicherplatzanzeige nach jeder Sitzung und das Aufräumen bei jedem Start. Solange das ' +
      'lief, reagierte das Fenster gar nicht. Betroffen sind alle Systeme, unter Linux fällt es ' +
      'stärker auf, weil dort häufiger verschlüsselte oder über Netzwerk eingebundene ' +
      'Benutzerordner im Spiel sind.',
    state: 'fixed',
    since: '2026-08-30',
    fixedIn: '1.0.14'
  },
  {
    id: 'wrapper-exec',
    title: 'Wrapper-Befehl kann das Spiel aus der Verfolgung nehmen',
    detail:
      'Startet ein eigener Wrapper-Befehl Java im Hintergrund, statt sich per exec davon ersetzen ' +
      'zu lassen, hält der Launcher das Spiel für beendet, sobald der Wrapper fertig ist. ' +
      'Mod-Änderungen sind dann nicht mehr gesperrt. Reparieren lässt sich das nicht: es gibt ' +
      'keinen verlässlichen Weg zu einem abgekoppelten Prozess. Der Fall wird ab 1.0.14 erkannt ' +
      'und gemeldet, und das Feld in den Einstellungen nennt die Bedingung.',
    state: 'limitation',
    since: '2026-08-30',
    platforms: ['Linux']
  },
  {
    id: 'mac-linux-ungetestet',
    title: 'macOS und Linux sind kaum erprobt',
    detail:
      'Es gibt Installationsdateien für beide Systeme, und sie werden bei jeder Version gebaut. ' +
      'Ob Anmeldung und Spielstart dort durchgehend funktionieren, hat aber noch niemand ' +
      'systematisch geprüft. Unter macOS fehlt zusätzlich eine Signatur, deshalb erscheint beim ' +
      'ersten Start eine Warnung des Systems und die automatische Aktualisierung greift dort nicht.',
    state: 'limitation',
    since: '2026-08-17',
    platforms: ['macOS', 'Linux']
  },
  {
    id: 'windows-ungesigniert',
    title: 'Windows warnt beim ersten Start vor dem Programm',
    detail:
      'Launch Gabi hat kein Code-Signing-Zertifikat für Windows. Ein solches Zertifikat kostet ' +
      'laufend Geld, und für ein privates, kostenloses Projekt wurde bewusst darauf verzichtet, ' +
      'eines zu kaufen. Ohne Signatur stuft der SmartScreen-Filter von Windows jede neue Version ' +
      'zunächst als unbekannt ein und zeigt beim allerersten Start die Meldung "Windows hat den PC ' +
      'geschützt" mit dem Hinweis "Unbekannter Herausgeber". Das ist keine Fehlfunktion des ' +
      'Launchers, sondern eine dauerhafte Folge der fehlenden Signatur, die mit jeder neuen Version ' +
      'erneut erscheint. Wer die Meldung sieht, klickt auf "Weitere Informationen" und danach auf ' +
      '"Trotzdem ausführen", danach startet Launch Gabi ganz normal. Dieselbe fehlende Signatur hat ' +
      'eine zweite, weniger sichtbare Folge: Der eingebaute Updater prüft Updates normalerweise auch ' +
      'per Authenticode-Signatur, bevor er sie installiert. Ohne Zertifikat gibt es keine solche ' +
      'Signatur zu prüfen, diese zweite Kontrolle bleibt also wirkungslos. Es bleibt beim Abgleich der ' +
      'Prüfsumme aus der Versionsdatei, die aus demselben Release stammt wie die Installationsdatei ' +
      'selbst und deshalb keine unabhängige zweite Quelle ist.',
    state: 'limitation',
    since: '2026-09-08',
    platforms: ['Windows']
  },
  {
    id: 'tokens-ohne-verschluesselung',
    title: 'Fehlende Verschlüsselung von Anmeldetoken war unsichtbar',
    detail:
      'Der Launcher verschlüsselt das Microsoft-Anmeldetoken vor dem Speichern über die ' +
      'Verschlüsselung des Betriebssystems. Bietet das System diese nicht an, was vor allem auf ' +
      'manchen Linux-Installationen ohne eingerichteten Schlüsselbund vorkommen kann, legt der ' +
      'Launcher das Token stattdessen als Klartext ab. Bisher stand das nur in der internen ' +
      'Protokolldatei, die kein Nutzer normalerweise öffnet. Jetzt erscheint in diesem Fall eine ' +
      'Benachrichtigung, und der Kontobereich der Einstellungen zeigt dauerhaft einen Hinweis, ' +
      'solange mindestens ein gespeichertes Konto betroffen ist. An der zugrunde liegenden Grenze ' +
      'ändert das nichts: ohne eine Verschlüsselung des Systems bleibt der Klartext die einzige ' +
      'Alternative dazu, die Anmeldung gar nicht erst zu speichern.',
    state: 'limitation',
    since: '2026-09-08'
  },
  {
    id: 'update-deaktivierte-mod-wird-aktiv',
    title: 'Aktualisieren einer deaktivierten Mod schaltet sie wieder ein',
    detail:
      'Wird eine ausgeschaltete Mod aktualisiert, landet die neu heruntergeladene Datei auf der ' +
      'Festplatte ohne die Endung ".disabled", obwohl der interne Eintrag weiterhin "ausgeschaltet" ' +
      'sagt. Der nächste Abgleich mit dem Ordnerinhalt richtet sich nach der echten Datei und trägt ' +
      'die Mod als eingeschaltet ein, ohne dass eine Meldung erscheint. Eine Mod, die bewusst wegen ' +
      'eines Absturzes oder einer Unverträglichkeit ausgeschaltet wurde, kann dadurch nach einer ' +
      'automatischen Aktualisierung unbemerkt wieder mitladen und denselben Fehler erneut auslösen.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'java-tausch-nicht-atomar',
    title: 'Ein Java-Wechsel kann sowohl die alte als auch die neu geladene Version vernichten',
    detail:
      'Beim Einspielen einer heruntergeladenen Java-Version wird der bisherige Ordner zuerst gelöscht ' +
      'und danach der frisch entpackte Ordner an seine Stelle verschoben. Schlägt dieser zweite ' +
      'Schritt fehl, zum Beispiel weil ein Virenscanner oder ein Backup-Programm in diesem Moment ' +
      'eine Datei im neuen Ordner offen hält, ist die alte, bisher funktionierende Installation ' +
      'bereits weg, und der Aufräumschritt danach entfernt zusätzlich den neuen Ordner. Beide Stände ' +
      'sind dann verloren, und die Java-Version muss vollständig neu heruntergeladen werden.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'alte-assets-ohne-pruefung',
    title: 'Sehr alte Minecraft-Versionen prüfen kopierte Dateien nicht auf Vollständigkeit',
    detail:
      'Für Minecraft-Versionen vor 1.6 werden Assets in eine ältere Ordnerstruktur kopiert. Dabei ' +
      'wird nur geprüft, ob am Ziel bereits eine Datei liegt, nicht ob sie vollständig ist. Bricht der ' +
      'Launcher während dieses Kopiervorgangs ab, etwa durch einen Absturz oder einen Stromausfall, ' +
      'bleibt eine unvollständige Datei liegen und wird bei jedem weiteren Start als bereits erledigt ' +
      'übersprungen. Bemerkbar macht sich das nur bei sehr alten Versionen, als fehlender Sound oder ' +
      'fehlende Textur, ohne dass eine Fehlermeldung erscheint.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'loeschen-ohne-reparatur-sperre',
    title: 'Löschen einer Instanz prüft nicht, ob gerade eine Reparatur läuft',
    detail:
      'Vor dem Löschen einer Instanz prüft der Launcher, ob sie gerade läuft, startet, an ihren Mods ' +
      'gearbeitet wird oder eine Sicherung eingespielt wird. Eine laufende Reparatur gehört nicht zu ' +
      'diesen Prüfungen. Wird eine Instanz genau während ihrer eigenen Reparatur gelöscht, schreibt ' +
      'die Reparatur weiter in den bereits entfernten Ordner und legt ihn dabei teilweise wieder an. ' +
      'Da freigewordene interne Kennungen später erneut vergeben werden, kann eine neu angelegte ' +
      'Instanz auf einen nicht leeren, aus alten Resten bestehenden Ordner treffen.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'reparatur-wiederherstellung-ungesperrt',
    title: 'Reparatur und Wiederherstellung einer Sicherung können sich gegenseitig stören',
    detail:
      'Eine Reparatur prüft nicht, ob für dieselbe Instanz gerade eine Sicherung eingespielt wird, und ' +
      'eine Wiederherstellung prüft umgekehrt nicht, ob gerade repariert wird oder an den Mods ' +
      'gearbeitet wird. Werden beide Vorgänge gleichzeitig für dieselbe Instanz angestoßen, schreiben ' +
      'sie in dieselben Unterordner wie Welten und Einstellungen. Je nach Zeitpunkt kann das zu halb ' +
      'geschriebenen Welt- oder Konfigurationsdateien führen.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'reparatur-trifft-fremde-instanz',
    title: 'Reparatur einer Instanz kann den Start einer anderen mit derselben Minecraft-Version stören',
    detail:
      'Native Bibliotheken werden pro Minecraft-Version in einem gemeinsamen Ordner abgelegt, den sich ' +
      'alle Instanzen mit dieser Version teilen. Die Reparatur erkennt nur eine bereits laufende ' +
      'Instanz als "in Benutzung", nicht eine, die sich gerade mitten im Start befindet, etwa während ' +
      'die nativen Bibliotheken entpackt oder ein eigener Vorstart-Befehl noch läuft. Wird in diesem ' +
      'Zeitfenster eine andere Instanz mit derselben Version repariert, leert die Reparatur den ' +
      'gemeinsamen Ordner, und die startende Instanz kann ohne ihre nativen Bibliotheken abstürzen, ' +
      'obwohl an ihr selbst nichts verändert wurde.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'duplizieren-ohne-sperre',
    title: 'Duplizieren einer Instanz prüft überhaupt keine Sperre',
    detail:
      'Anders als Löschen prüft das Duplizieren einer Instanz nicht, ob sie gerade läuft, gestartet ' +
      'wird, an ihren Mods gearbeitet wird oder eine Sicherung eingespielt wird, bevor der Ordner ' +
      'kopiert wird. Läuft währenddessen einer dieser Vorgänge, kann die entstehende Kopie fehlende, ' +
      'halb geschriebene oder widersprüchliche Dateien enthalten, ohne dass eine Meldung erscheint. ' +
      'Bemerkbar wird das erst, wenn die Kopie später gestartet wird.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'mod-umschalten-ohne-sperre',
    title: 'Eine Mod ein- oder auszuschalten umgeht die Sperre für Inhalts-Änderungen',
    detail:
      'Installieren, Entfernen, Aktualisieren und Reparieren von Inhalten halten während ihrer Laufzeit ' +
      'dieselbe Sperre, damit sie sich nicht gegenseitig überschreiben. Eine Mod ein- oder ' +
      'auszuschalten hält diese Sperre nicht und wird auch von der Prüfung im entsprechenden Befehl ' +
      'nicht erfasst. Geschieht das genau während im Hintergrund eine Installation, Aktualisierung ' +
      'oder Reparatur derselben Instanz läuft, überschreibt wer zuletzt speichert die Änderung des ' +
      'jeweils anderen Vorgangs, ohne Warnung.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'versionspruefung-wirkungslos',
    title: 'Eine Prüfung beim Auffinden installierter Loader-Versionen ist wirkungslos',
    detail:
      'Beim Auffinden eines bereits installierten Loader-Ordners soll eine Prüfung ausschließen, dass ' +
      'ein Ordner einer anderen Instanz mit derselben Loader-Version, aber einer anderen Minecraft-' +
      'Version, fälschlich verwendet wird. Durch die Reihenfolge, in der zwei Bedingungen verknüpft ' +
      'sind, greift diese Prüfung in der Praxis nie: das Ergebnis fällt unabhängig vom Vergleich mit ' +
      'der Minecraft-Version immer positiv aus. In der Praxis selten, weil Forge- und NeoForge-' +
      'Versionsnummern meist eindeutig einer Minecraft-Version zugeordnet sind, aber im ungünstigen ' +
      'Fall würde eine Instanz mit dem Versionsprofil der falschen Minecraft-Version starten.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'konten-falscher-typ-nach-login',
    title: 'Nach einer Anmeldung konnte die Kontenliste abstürzen',
    detail:
      'Nach einer erfolgreichen Microsoft-Anmeldung oder dem Anlegen eines Offline-Profils schickte ' +
      'der Launcher intern das neue Konto allein statt der vollständigen Kontenliste an die ' +
      'Oberfläche, obwohl genau diese Liste als Ergebnis erwartet wird. Seitenleiste, Kopfzeile und ' +
      'der Einrichtungsassistent lesen aus dieser Liste sofort Dinge wie "das aktive Konto finden" ' +
      'oder "wie viele Konten gibt es", was bei einem einzelnen Konto statt einer Liste zum Absturz ' +
      'der gesamten Oberfläche führen kann. Betroffen wäre damit ausgerechnet der Moment, den jede ' +
      'neue Person beim ersten Öffnen des Launchers durchläuft.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'forge-installer-pfad-traversal',
    title: 'Ein manipulierter Forge- oder NeoForge-Installer konnte Dateien an beliebiger Stelle ablegen',
    detail:
      'Beim Einrichten von Forge oder NeoForge liest der Launcher eine Liste von Datenpfaden aus dem ' +
      'Installer selbst und entpackt sie in einen eigenen Arbeitsordner. Ein Pfad, der mit einem ' +
      'Schrägstrich beginnt, wurde dabei ungeprüft übernommen, während der Launcher an vergleichbaren ' +
      'Stellen im selben Code bewusst eine Schutzfunktion gegen genau solche Pfade einsetzt. Ein ' +
      'Installer mit einem entsprechend präparierten Pfad hätte eine Datei außerhalb des vorgesehenen ' +
      'Ordners ablegen können, zum Beispiel im Autostart-Ordner von Windows. Der Installer selbst ' +
      'kommt von der offiziellen Forge- beziehungsweise NeoForge-Adresse, das Risiko besteht also nur, ' +
      'wenn diese Quelle selbst kompromittiert wäre.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'loader-versionid-pfad-traversal',
    title: 'Eine unbereinigte Kennung aus dem Netz konnte beim Einrichten eines Loaders einen Pfad verlassen',
    detail:
      'Fabric, Quilt, Forge und NeoForge liefern beim Einrichten eine Versionskennung, aus der der ' +
      'Launcher sowohl einen Ordnernamen als auch einen Dateinamen bildet, ohne diese Kennung vorher ' +
      'zu bereinigen. Käme diese Kennung von einem kompromittierten Metadatenserver oder einem ' +
      'manipulierten Installer mit eingebauten Schrägstrichen, hätte die dabei erzeugte Datei ' +
      'außerhalb des vorgesehenen Ordners für Versionsdaten landen können.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'ordner-oeffnen-ohne-instanzpruefung',
    title: 'Ordner öffnen prüfte die übergebene Instanz nicht und konnte dadurch ein Programm starten',
    detail:
      'Die Befehle zum Öffnen des Sicherungs- oder Instanzordners bauten den Zielpfad direkt aus der ' +
      'übergebenen Kennung, ohne zu prüfen, dass diese Kennung wirklich zu einer bestehenden Instanz ' +
      'gehört. Unter Windows öffnet das verwendete Systemwerkzeug eine ausführbare Datei nicht nur an, ' +
      'es startet sie. Mit einer entsprechend aufgebauten Kennung ließe sich dadurch eine Datei ' +
      'starten, die irgendwo im Datenverzeichnis liegt, etwa eine der vom Launcher selbst verwalteten ' +
      'Java-Versionen. Genau diese Prüfung gibt es an einer benachbarten Stelle im selben Code bereits, ' +
      'dort wurde sie schon einmal bewusst ergänzt, hier fehlte sie noch.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'instanzlisten-ohne-existenzpruefung',
    title: 'Welten, Screenshots und Aufnahmen wurden ohne Prüfung der Instanz aufgelistet',
    detail:
      'Anders als fast jeder andere Befehl rund um eine Instanz prüften die Befehle zum Auflisten von ' +
      'Welten, Bildschirmfotos und Aufnahmen nicht zuerst, ob die übergebene Kennung überhaupt zu einer ' +
      'bestehenden Instanz gehört. Bei einer gelöschten Instanz, deren Ordner aus irgendeinem Grund ' +
      'noch auf der Platte liegt, könnten dadurch Inhalte gelesen und angezeigt werden, die eigentlich ' +
      'nicht mehr zugänglich sein sollten.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'installation-ohne-sperre',
    title: 'Eine Instanz neu einrichten prüfte keine der üblichen Sperren',
    detail:
      'Reparatur und Wiederherstellung prüfen vor Beginn ausführlich, ob die Instanz gerade läuft, ' +
      'startet oder anderweitig beschäftigt ist, mit der ausdrücklichen Begründung, dass sonst ' +
      'gemeinsam genutzte Dateien beschädigt werden könnten. Die vergleichbare Funktion zum erneuten ' +
      'Einrichten einer Instanz hat keine dieser Prüfungen, obwohl sie dieselben Dateien anfasst. Wird ' +
      'sie ausgelöst, während dieselbe Instanz bereits läuft, könnten Bibliotheken oder native Dateien ' +
      'unter einem laufenden Spiel weggeschrieben werden.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'curseforge-seitengroesse-falsch',
    title: 'Die Versionsabfrage bei CurseForge sah oft nur die letzten fünfzig Dateien',
    detail:
      'Beim Abfragen aller Dateien eines Projekts bei CurseForge verlangte der Launcher fälschlich ' +
      'zweihundert Einträge pro Seite. CurseForge liefert an dieser Stelle aber nie mehr als fünfzig, ' +
      'unabhängig davon, wie viele angefragt werden. Dadurch brach die Abfrage immer nach der ersten ' +
      'Seite ab, bei einem Projekt mit vielen Dateien sah der Launcher nur die fünfzig zuletzt ' +
      'hochgeladenen, über alle Minecraft-Versionen und Loader hinweg gemischt. Fehlte die passende ' +
      'Datei für die gewünschte Version darunter, installierte der Launcher entweder eine falsche oder ' +
      'meldete fälschlich, es gebe keine passende Version. Ein Kommentar im selben Code beschreibt ' +
      'genau dieses Problem bereits als behoben, nur eben mit der falschen Zahl.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'einstellungen-vor-speichern-uebernommen',
    title: 'Eine geänderte Einstellung galt schon, bevor sie wirklich gespeichert war',
    detail:
      'Beim Speichern einer Einstellung übernahm der Launcher den neuen Stand sofort im Arbeitsspeicher, ' +
      'bevor das Schreiben auf die Festplatte bestätigt war. Schlägt dieses Schreiben fehl, zum ' +
      'Beispiel weil Windows die Datei kurzzeitig durch einen Virenscanner oder die Suchindizierung ' +
      'sperrt, denkt der Launcher für den Rest der Sitzung, die Änderung sei aktiv, obwohl auf der ' +
      'Platte weiterhin der alte Stand liegt. Nach einem Neustart ist die Änderung dann kommentarlos ' +
      'wieder weg. Besonders unangenehm beim Datenverzeichnis: Ein fehlgeschlagenes Schreiben ließ den ' +
      'Launcher sofort so tun, als läge alles am neuen Ort, ohne dass die dafür nötigen Vorbereitungen ' +
      'tatsächlich stattgefunden hätten.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'forge-abbruch-stoppt-prozess-nicht',
    title: 'Abbrechen einer Forge-Installation stoppte den laufenden Java-Prozess nicht',
    detail:
      'Während der letzten Schritte einer Forge- oder NeoForge-Installation laufen kurze Java-Prozesse, ' +
      'die Dateien zusammenbauen. Anders als bei Downloads im selben Vorgang wurde ein Abbruch-Wunsch ' +
      'nicht an diese Prozesse weitergereicht. Bricht jemand die Installation währenddessen ab, meldet ' +
      'die Oberfläche den Vorgang zwar als beendet, der Java-Prozess läuft aber im Hintergrund weiter ' +
      'und schreibt dabei in Ordner, die von mehreren Instanzen gemeinsam genutzt werden.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'beschaedigter-installer-blockiert-dauerhaft',
    title: 'Ein beschädigt heruntergeladener Forge-Installer blockierte jeden weiteren Versuch',
    detail:
      'Kann die Prüfsumme eines Forge- oder NeoForge-Installers nicht abgerufen werden, lässt der ' +
      'Launcher die Installation bewusst trotzdem weiterlaufen, ungeprüft. War die heruntergeladene ' +
      'Datei dabei tatsächlich beschädigt, aber nicht leer, etwa weil statt der echten Datei eine ' +
      'Fehlerseite passender Größe ausgeliefert wurde, blieb diese beschädigte Datei im Zwischenspeicher ' +
      'liegen und wurde von da an bei jedem weiteren Versuch als bereits vorhanden angenommen. Jeder ' +
      'erneute Versuch schlug dadurch auf dieselbe Weise fehl, bis jemand den Zwischenspeicher von Hand ' +
      'leerte.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'log-dateien-mit-benutzername',
    title: 'Protokolldateien enthalten den Windows-Benutzernamen, anders als Fehlerberichte',
    detail:
      'Fehlerberichte entfernen bewusst und ausdrücklich Namen, Pfade und andere persönliche Angaben, ' +
      'bevor sie irgendwohin geschickt werden. Die normale Protokolldatei, die beim Spielstart, bei ' +
      'einer Java-Installation oder beim Anlegen einer Verknüpfung mitschreibt, tut das nicht: Sie ' +
      'enthält volle Dateipfade, und die enthalten unter Windows den Benutzernamen. Wer sein Protokoll ' +
      'für eine Fehlersuche weitergibt, gibt damit unbeabsichtigt auch seinen Windows-Namen preis. ' +
      'Zusätzlich fehlt eine Größenbegrenzung, eine sehr lange Sitzung kann die Datei unbegrenzt ' +
      'wachsen lassen.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'geraetecode-anzeige-vertauscht',
    title: 'Ein angezeigter Anmeldecode konnte zu einer schon abgebrochenen Anmeldung gehören',
    detail:
      'Bricht jemand eine gerade laufende Microsoft-Anmeldung ab und startet sofort eine neue, etwa für ' +
      'ein zweites Konto, kann in seltenen Fällen die Antwort der ersten, bereits abgebrochenen ' +
      'Anmeldung noch eintreffen und den bereits angezeigten neuen Anmeldecode überschreiben. Die ' +
      'eigentliche Anmeldung bleibt davon unberührt und läuft weiterhin für das richtige Konto, es ' +
      'kommt zu keiner Vermischung von Konten oder Tokens. Es kann aber kurzzeitig ein Code angezeigt ' +
      'werden, der zu nichts mehr gehört und im Browser eingegeben ins Leere liefe.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'plattform-antwort-unzureichend-abgesichert',
    title: 'Unerwartete Antworten von Modrinth oder CurseForge waren nicht überall abgesichert',
    detail:
      'An mehreren Stellen beim Abfragen von Modrinth und CurseForge verließ sich der Launcher darauf, ' +
      'dass bestimmte Felder in der Antwort immer vorhanden und richtig sortierbar sind, obwohl an ' +
      'vergleichbaren Stellen im selben Code bereits bekannt ist, dass das nicht garantiert ist, ' +
      'insbesondere bei älteren Einträgen. Fehlt ein solches Feld, kann die gesamte Versionsliste eines ' +
      'Projekts abbrechen, statt nur den einen betroffenen Eintrag zu verwerfen. Zusätzlich sortierte ' +
      'ein fehlendes Veröffentlichungsdatum die betroffene Version an eine unvorhersehbare Stelle statt ' +
      'zuverlässig ans Ende, und eine Zuordnungstabelle bei CurseForge ordnete eine Abhängigkeitsart ' +
      'falsch zu, was aktuell aber noch keine sichtbare Auswirkung hat.',
    state: 'fixed',
    since: '2026-09-08',
    fixedIn: '1.0.18'
  },
  {
    id: 'oberflaeche-ohne-auffangnetz',
    title: 'Die Oberfläche hat kein Auffangnetz gegen unerwartete Daten aus dem Main-Prozess',
    detail:
      'Der Konten-Fehler weiter oben in dieser Liste hatte eine tiefere Ursache, die für sich genommen ' +
      'bestehen bleibt: Die Oberfläche prüft an keiner Stelle, ob eine über IPC ankommende Antwort ' +
      'wirklich die erwartete Form hat, bevor sie sie in den gemeinsamen Zustand übernimmt. Es gab im ' +
      'gesamten Programm zudem keine Auffangebene für unerwartete Fehler beim Zeichnen der Oberfläche. ' +
      'Warf irgendeine Stelle einen Fehler, weil eine Annahme über die Form von Daten nicht zutraf, ' +
      'wurde der gesamte Bildschirm leer, ohne Möglichkeit zur Erholung außer einem Neustart. Das war die ' +
      'Lücke, durch die der behobene Konten-Fehler überhaupt zum Absturz werden konnte. Seit 1.0.18 fängt ' +
      'eine solche Auffangebene jeden Fehler beim Zeichnen ab: die betroffene Ansicht zeigt einen ' +
      'Hinweis mit der technischen Meldung und einen Weg zurück zur Startseite, der Rest des Fensters ' +
      '(Navigation, laufende Vorgänge, offene Fenster) bleibt bedienbar. Bricht etwas außerhalb der ' +
      'eigentlichen Ansicht, fängt eine zweite, äußere Ebene das ganze Fenster auf. Ungelöst bleibt der ' +
      'andere Teil des ursprünglichen Befunds: einzelne IPC-Antworten werden weiterhin nicht auf ihre Form ' +
      'geprüft, bevor sie übernommen werden. Ein solcher Fehler führt jetzt also nicht mehr zu einem ' +
      'leeren Fenster, kann aber weiterhin auftreten.',
    state: 'fixed',
    since: '2026-09-10',
    fixedIn: '1.0.18'
  },
  {
    id: 'update-erneut-suchen-verdeckt-fertiges-update',
    title: 'Erneut nach Updates suchen konnte ein bereits fertiges Update verdecken',
    detail:
      'Ist ein Update bereits heruntergeladen und wartet auf den Neustart, blieb der Knopf "Jetzt ' +
      'suchen" in den Einstellungen trotzdem anklickbar. Der automatische Hintergrund-Check hatte eine ' +
      'ausdrückliche Absicherung dagegen, ein bereits fertiges Update nicht zurück auf "wird geprüft" zu ' +
      'stellen, die manuelle Suche über diesen Knopf hatte dieselbe Absicherung nicht. Eine erneute Suche ' +
      'in diesem Moment konnte den Hinweis auf das wartende Update und den Neustart-Knopf verschwinden ' +
      'lassen, obwohl das heruntergeladene Update unverändert bereitlag. Die Absicherung gilt jetzt für ' +
      'beide Wege gleichermaßen, und ein Klick auf "Jetzt suchen" in diesem Zustand meldet stattdessen, ' +
      'dass ein Update bereits bereitliegt oder gerade lädt.',
    state: 'fixed',
    since: '2026-09-10',
    fixedIn: '1.0.18'
  },
  {
    id: 'lokaler-bau-mit-absturzprotokollen',
    title: 'Ein von Hand erstellter Installer kann Absturzprotokolle mit dem eigenen Benutzernamen enthalten',
    detail:
      'Wird der Launcher nicht über die offizielle Veröffentlichung, sondern von Hand auf dem eigenen ' +
      'Rechner gebaut, während im selben Ordner zufällig Absturzprotokolle liegen (zum Beispiel von der ' +
      'Java-Werkzeugkette des mod-Ordners), schlossen die Bauvorgaben diese Dateien nicht zuverlässig ' +
      'aus. Solche Protokolle können den Windows-Benutzernamen und lokale Pfade enthalten. Nachgemessen ' +
      'statt vermutet, mit electron-builders eigenem Datei-Filter statt nur gelesenem Muster: Die zuvor ' +
      'ergänzte Ausschlussregel schließt ein Absturzprotokoll im Projektstamm, dort wo es tatsächlich ' +
      'entsteht, zuverlässig aus, ebenso eines, das versehentlich im mod-Ordner landet. Die offizielle, ' +
      'veröffentlichte Version war davon ohnehin nie betroffen: Sie entsteht auf einem sauberen Rechner ' +
      'über die automatische Veröffentlichung und kann solche Dateien gar nicht erst enthalten.',
    state: 'fixed',
    since: '2026-09-10',
    fixedIn: '1.0.18',
    platforms: ['Windows']
  },
  {
    id: 'aufgabenanzeige-bleibt-stehen',
    title: 'Die Aufgabenanzeige verschwindet nicht mehr, sobald einmal ein Vorgang fertig ist',
    detail:
      'Die kleine Anzeige unten für laufende Vorgänge (Herunterladen, Reparieren, Installieren) soll einen ' +
      'fertigen Eintrag noch etwa drei Sekunden zeigen und dann ausblenden. Der Timer dafür wird jedoch ' +
      'durch die eigene Zustandsänderung sofort wieder abgeräumt, bevor er auslösen kann. Ein fertiger oder ' +
      'abgebrochener Vorgang bleibt dadurch dauerhaft in der Anzeige stehen, und die Anzeige selbst geht für ' +
      'den Rest der Sitzung nicht mehr weg. Fehlgeschlagene Vorgänge haben zusätzlich keinen Knopf zum ' +
      'Wegklicken, nur laufende. Der Hauptprozess vergisst einen alten Vorgang zwar nach kurzer Zeit, sagt ' +
      'das der Oberfläche aber nicht, also wächst die Liste im Hintergrund eine Sitzung lang weiter.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'rechtsklickmenue-beim-scrollen',
    title: 'Das Rechtsklick-Menü bleibt beim Scrollen stehen und kann die falsche Instanz treffen',
    detail:
      'Öffnet man mit Rechtsklick das Menü an einer Instanz oder einem Mod und scrollt dann die Liste, ' +
      'wandert der Inhalt darunter weg, das Menü bleibt aber an seiner Stelle. Es steht dann über einer ' +
      'anderen Zeile als der, für die es geöffnet wurde. Wählt man jetzt einen Eintrag wie "Reparieren" ' +
      'oder "Favorit", wirkt er auf die ursprüngliche Instanz, nicht auf die, über der das Menü gerade zu ' +
      'sehen ist. Das Menü schließt sich bei einer Größenänderung des Fensters, aber nicht beim Scrollen. ' +
      'Nebenbei springt die Tastaturauswahl im Menü bei jeder Aktualisierung im Hintergrund zurück auf den ' +
      'ersten Eintrag.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'konto-entfernen-ohne-rueckfrage',
    title: 'Ein Konto lässt sich mit einem einzigen Klick ohne Rückfrage entfernen',
    detail:
      'Im Konten-Fenster steht neben jedem Konto ein Mülleimer-Symbol. Ein Klick darauf entfernt das Konto ' +
      'sofort, ohne Sicherheitsabfrage und ohne die Möglichkeit, es rückgängig zu machen. Trifft man das ' +
      'Symbol versehentlich, ist das Konto weg und muss über die vollständige Microsoft-Anmeldung neu ' +
      'hinzugefügt werden. Schlägt das Entfernen im Hintergrund fehl, gibt es dazu keine Rückmeldung.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'fehlerbericht-frage-wegklicken',
    title: 'Die Frage nach Fehlerberichten wegzuklicken schaltet sie dauerhaft ab',
    detail:
      'Beim ersten Start nach dem Einrichten fragt der Launcher einmalig, ob Fehlerberichte gesendet werden ' +
      'dürfen. Schließt man dieses Fenster mit Escape, mit einem Klick daneben oder über das Kreuz, statt ' +
      'einen der beiden Knöpfe zu benutzen, wird das genauso gewertet wie ein ausdrückliches "Nein, danke": ' +
      'Fehlerberichte werden abgeschaltet, und die Frage kommt nicht wieder. Wer das Fenster nur wegklicken ' +
      'und später entscheiden wollte, muss die Einstellung von Hand unter Einstellungen, Fehlerberichte ' +
      'wieder einschalten.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'einstellungen-schreiben-bei-jeder-aenderung',
    title: 'Schieberegler und das Feld für JVM-Argumente schreiben bei jeder kleinsten Änderung auf die Festplatte',
    detail:
      'Die Schieberegler in den Einstellungen (Arbeitsspeicher, gleichzeitige Downloads, Anzahl ' +
      'automatischer Sicherungen) und das Textfeld für die JVM-Argumente speichern jede Zwischenstufe ' +
      'sofort. Einen Regler von einem Ende zum anderen zu ziehen löst dutzende einzelne Schreibvorgänge ' +
      'aus, jeder Buchstabe im Argumente-Feld einen weiteren. Jeder davon ist ein vollständiges, sicherndes ' +
      'Neuschreiben der Einstellungsdatei im Hauptprozess. Auf einer langsamen Festplatte oder wenn ein ' +
      'Virenschutz jede Datei mitprüft, ruckelt der Regler dadurch spürbar und die Oberfläche stockt kurz. ' +
      'Die Datei geht dabei nicht kaputt, die Schreibvorgänge laufen nacheinander ab.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'escape-schliesst-mehrere-fenster',
    title: 'Escape schließt zwei übereinanderliegende Fenster auf einmal',
    detail:
      'Jedes Fenster im Launcher hört für sich auf die Escape-Taste, ohne zu prüfen, ob es das oberste ist. ' +
      'Sind zwei Fenster übereinander offen, etwa die Detailansicht eines Mods und darüber die Auswahl ' +
      'einer bestimmten Version, schließt ein Druck auf Escape beide gleichzeitig, statt nur das obere. Man ' +
      'landet dann nicht wieder in der Detailansicht, sondern ganz aus dem Vorgang heraus.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'entdecken-modpack-nicht-als-installiert',
    title: 'In "Entdecken" wird ein bereits installiertes Modpack nicht als installiert erkannt',
    detail:
      'Auf der Seite "Entdecken" vergleicht der Launcher die angezeigten Modpacks mit den vorhandenen ' +
      'Instanzen in zwei unterschiedlichen Schreibweisen der Projektkennung. Der Vergleich geht deshalb nie ' +
      'auf. Ein Modpack, das man bereits als Instanz installiert hat, wird weiter mit "Installieren" ' +
      'angezeigt statt mit "Installiert", und der Knopf bleibt anklickbar. Ein zweiter Klick legt eine ' +
      'zweite, vollständige Instanz desselben Modpacks an.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'loader-abfrage-ohne-fehlerhinweis',
    title: 'Schlägt die Abfrage der Mod-Loader fehl, erscheinen alle Loader als nicht verfügbar',
    detail:
      'Beim Anlegen einer Instanz fragt der Assistent für die gewählte Minecraft-Version ab, welche ' +
      'Mod-Loader es dafür gibt (Fabric, NeoForge, Forge, Quilt). Schlägt eine dieser Abfragen fehl, zum ' +
      'Beispiel bei kurzer Netzunterbrechung oder wenn der Metadaten-Dienst nicht erreichbar ist, wird der ' +
      'betroffene Loader stillschweigend als "keine Version verfügbar" geführt. Fallen alle vier Abfragen ' +
      'aus, sieht es so aus, als gäbe es für diese Minecraft-Version überhaupt keinen Loader. Einen Hinweis, ' +
      'dass die Abfrage nur fehlgeschlagen ist und ein erneuter Versuch helfen könnte, gibt es nicht.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'mod-update-entfernen-wettlauf',
    title: 'Ein Mod aktualisieren und gleichzeitig entfernen konnte den entfernten Mod zurückbringen',
    detail:
      'Die Sperre, die Änderungen an den Mods einer Instanz koordiniert, ist ein Zähler, kein echtes ' +
      'gegenseitiges Ausschließen: sie sagt nur nach außen, dass gerade etwas läuft, hält aber zwei ' +
      'gleichzeitige Aufrufe für denselben Mod nicht auseinander. Lief ein Update für einen Mod noch, ' +
      'während derselbe Mod entfernt wurde, konnte die bereits heruntergeladene, neue Datei liegen ' +
      'bleiben, ohne dass ein Eintrag in der Mod-Liste noch darauf zeigte. Der nächste Ordner-Abgleich ' +
      'fand diese Datei dann als vermeintlich neuen, lokalen Mod wieder und brachte damit genau den Mod ' +
      'zurück, den der Nutzer gerade entfernt hatte. Das ist ein eigener, bisher unbekannter Weg zu ' +
      'demselben Symptom wie der bereits behobene Fehler "Ein entfernter Mod konnte von selbst wieder ' +
      'auftauchen", über einen anderen Auslöser. Update und Entfernen desselben Mods laufen jetzt ' +
      'zwangsläufig nacheinander statt gleichzeitig.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'inhalt-typ-uebergreifende-kollision',
    title: 'Resourcepack, Shader und Data Pack mit gleichem Namen konnten sich gegenseitig löschen',
    detail:
      'Der Abgleich, ob eine neu installierte Datei eine bereits vorhandene ersetzt, verglich nur den ' +
      'bloßen Dateinamen, nicht die Art des Inhalts. Resourcepacks, Shader, Data Packs und ' +
      'Mods liegen zwar in getrennten Ordnern, tragen aber oft generische Namen wie "pack.zip". Traf ' +
      'ein solcher Name zufällig auf einen bereits vorhandenen Inhalt eines völlig anderen Typs, wurde ' +
      'dessen Datei gelöscht und sein Eintrag aus der Liste entfernt, obwohl er mit dem gerade ' +
      'installierten Inhalt nichts zu tun hatte. Der Vergleich berücksichtigt jetzt an allen drei ' +
      'betroffenen Stellen auch den Inhaltstyp.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'abhaengigkeit-anbieter-uebergreifend',
    title: 'Eine fehlende Pflicht-Abhängigkeit eines Mods konnte übersehen werden',
    detail:
      'Beim automatischen Installieren fehlender Abhängigkeiten wurde nur die Projekt-Kennung ' +
      'verglichen, nicht zusätzlich der Anbieter. CurseForge vergibt reine Zahlen als Kennung, ' +
      'Modrinth kurze Zeichenketten; eine zufällige Übereinstimmung zwischen einer CurseForge- und ' +
      'einer Modrinth-Kennung hätte eine tatsächlich fehlende Abhängigkeit fälschlich als bereits ' +
      'installiert gewertet und den Installationsversuch übersprungen, ohne jede Meldung. Genau dieses ' +
      'Risiko wurde an anderer Stelle in der Kompatibilitätsprüfung bereits erkannt und dort ' +
      'entsprechend eingeschränkt, hier aber übersehen. Der Vergleich prüft jetzt auch hier den ' +
      'Anbieter mit.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'absturzerkennung-ignoriert-signal',
    title: 'Ein echter Absturz unter macOS oder Linux wurde nicht als Absturz erkannt',
    detail:
      'Ob ein beendetes Spiel als Absturz gilt, hing nur am Beendigungscode. Ein Prozess, der durch ein ' +
      'Betriebssystem-Signal beendet wird, etwa bei einem echten Speicherzugriffsfehler oder wenn das ' +
      'Betriebssystem ihm mangels Arbeitsspeicher den Prozess entzieht, liefert dabei keinen Code, ' +
      'sondern den Wert für "kein Code". Genau dieser Wert wurde bisher als gewöhnliches, sauberes ' +
      'Ende gewertet. Die Folge: kein Absturz-Hinweis, kein rotes Abzeichen, und in der ' +
      'Sitzungs-Historie stand dauerhaft "kein Absturz", obwohl einer stattgefunden hatte. Betroffen ' +
      'sind ausschließlich macOS und Linux, unter Windows gibt es diese Art Signal nicht. Die Prüfung ' +
      'berücksichtigt jetzt auch das Signal, mit einem eigenen Testlauf gegen einen wirklich per ' +
      'Signal beendeten Prozess bestätigt.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18',
    platforms: ['macOS', 'Linux']
  },
  {
    id: 'start-meldet-erfolg-vor-fehler',
    title: 'Ein fehlgeschlagener Start konnte kurzzeitig als erfolgreich gelten',
    detail:
      'Nach dem Start des Java-Prozesses liefen mehrere Schritte, ohne auf irgendetwas zu warten: die ' +
      'Spielzeit-Erfassung, der Status "läuft" und die Rückmeldung an den Aufruf, der Start sei ' +
      'geglückt. Schlägt der Start aber tatsächlich fehl, etwa weil eine Wrapper- oder Java-Datei ' +
      'zwischenzeitlich verschoben oder gelöscht wurde, meldet Node diesen Fehler erst einen Schritt ' +
      'später, als es die oben genannten, bereits gelaufenen Schritte erwarten konnten. Dadurch wurde ' +
      'kurzzeitig ein Erfolg gemeldet, der letzte Spielzeitpunkt einer Instanz aktualisiert, obwohl das ' +
      'Spiel nie lief, bevor die Statusanzeige sich kurz darauf selbst korrigierte. Mit einem eigenen ' +
      'Testlauf gegen einen wirklich fehlschlagenden Start bestätigt: der Launcher wartet jetzt, bis ' +
      'der Prozess wirklich angelaufen ist, bevor er das als Erfolg wertet.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'eingestellte-java-version-ungeprueft',
    title: 'Eine fest eingestellte, falsche Java-Version führte zu einem unklaren Absturz ohne Hinweis',
    detail:
      'Hat eine Instanz einen eigenen Java-Pfad eingestellt, wird dieser immer verwendet, sofern die ' +
      'Installation dort überhaupt läuft, unabhängig davon, ob es die von dieser Minecraft-Version ' +
      'benötigte Java-Version ist. Die automatische Java-Auswahl prüft genau das sorgfältig und meldet ' +
      'eine Abweichung deutlich, der fest eingestellte Pfad umging diese Prüfung vollständig. Die Folge ' +
      'war ein unklarer technischer Fehler beim Start, ohne jeden Hinweis auf die eigentliche Ursache. ' +
      'Der fest eingestellte Pfad wird weiterhin verwendet, das ändert sich bewusst nicht, aber eine ' +
      'Abweichung wird jetzt protokolliert und dem Nutzer gemeldet.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'instanz-aktualisieren-ungefiltert',
    title: 'Instanz-Änderungen aus der Oberfläche waren im Hauptprozess nicht auf ungefährliche Felder begrenzt',
    detail:
      'Die Funktion, die Namen, Beschreibung, Aussehen und Einstellungen einer Instanz speichert, nahm ' +
      'dafür ein beliebiges Teilobjekt entgegen und schrieb es ungeprüft in die gespeicherte Instanz. ' +
      'Die heutige Oberfläche schickt hier nur unbedenkliche Felder, ein künftiger Fehler an anderer ' +
      'Stelle hätte über denselben Weg aber auch Version, Loader oder den Installationsstatus verändern ' +
      'können, mitten in einer laufenden Installation oder Reparatur, und die gespeicherten Angaben ' +
      'damit von den tatsächlich installierten Dateien abweichen lassen. Die Funktion akzeptiert jetzt ' +
      'nur noch die tatsächlich vorgesehenen Felder.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'verknuepfung-ueberschreibt-fremde-datei',
    title: 'Eine Desktop-Verknüpfung konnte eine andere, gleichnamige Datei überschreiben',
    detail:
      'Der Dateiname einer erzeugten Desktop-Verknüpfung richtete sich ausschließlich nach dem Namen ' +
      'der Instanz, ohne zu prüfen, ob am Zielort schon etwas anderes liegt. Zwei Instanzen mit ' +
      'gleichem oder ähnlichem Namen, oder eine bereits vorhandene, unabhängige Datei mit demselben ' +
      'Namen auf dem Schreibtisch, wurden dadurch stillschweigend überschrieben. Die Verknüpfung prüft ' +
      'jetzt, ob eine bereits vorhandene Datei am Zielort schon zur selben Instanz gehört; ist das ' +
      'nicht der Fall, wird stattdessen ein durchnummerierter Name verwendet.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'aufnahme-falsches-fenster',
    title: 'Bei mehreren gleichzeitig laufenden Instanzen konnte die Aufnahme das falsche Fenster erwischen',
    detail:
      'Die Aufnahme sucht sich ihre Bildquelle über den Fenstertitel, das erste Fenster mit ' +
      '"Minecraft" darin. Liefen mehrere Instanzen gleichzeitig, konnte das ein anderes Fenster sein ' +
      'als das der Instanz, für die die Aufnahme gestartet wurde, ohne jede Fehlermeldung. Die Auswahl ' +
      'bevorzugt jetzt ein Fenster, dessen Titel die Minecraft-Version der gestarteten Instanz enthält. ' +
      'Das verkleinert das Problem für den häufigen Fall unterschiedlicher Versionen deutlich, löst es ' +
      'aber nicht vollständig: laufen zwei Instanzen mit exakt derselben Minecraft-Version gleichzeitig, ' +
      'lässt sich über den Fenstertitel weiterhin nicht zuverlässig zwischen ihnen unterscheiden.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'curseforge-kategorien-verschluckt-fehler',
    title: 'Ein fehlender CurseForge-Schlüssel ließ die Kategorie-Liste einfach leer erscheinen',
    detail:
      'Anders als bei der Suche, die einen fehlenden CurseForge-API-Schlüssel ausdrücklich prüft und ' +
      'meldet, wurde derselbe Fehler beim Laden der Kategorien-Liste still zu einer leeren Liste ' +
      'verschluckt. Ohne hinterlegten Schlüssel zeigte der Kategorie-Filter für CurseForge dadurch ' +
      'einfach nichts an, ohne jede Erklärung, warum. Der fehlende Schlüssel wird jetzt genauso wie bei ' +
      'der Suche gemeldet.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'netzwerk-fehler-unvollstaendig',
    title: 'Fehlermeldungen von Modrinth waren unnötig unklar, Wartezeiten bei Anfrage-Begrenzung wurden ignoriert',
    detail:
      'Zwei verwandte Lücken in derselben Stelle: Erstens las die Fehlerauswertung mehrere bekannte ' +
      'Felder aus einer Fehlerantwort aus, aber nicht das Feld, in dem Modrinth seinen eigentlichen ' +
      'Fehlertext mitschickt, sodass jeder Modrinth-Fehler nur als nackter technischer Code erschien. ' +
      'Zweitens wartete der Launcher bei einer Anfrage-Begrenzung (Fehler 429) immer eine feste, kurze ' +
      'Zeit, statt die von Modrinth oder CurseForge im Antwort-Kopf mitgeschickte, tatsächlich nötige ' +
      'Wartezeit zu beachten, und gab nach rund drei Sekunden auf, obwohl der Dienst kurz darauf schon ' +
      'wieder bereit gewesen wäre. Beides ist jetzt korrigiert.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'cache-verwirft-frische-daten',
    title: 'Ein Schreibfehler beim Zwischenspeichern konnte frisch geladene Daten verwerfen',
    detail:
      'Schlug das Schreiben der zwischengespeicherten Kopie einer Versions-Liste auf die Festplatte ' +
      'fehl, zum Beispiel weil kein Platz mehr da war, wurde das genauso behandelt wie ein ' +
      'fehlgeschlagener Netzwerkabruf: es griff der alte, veraltete Zwischenspeicher, obwohl die ' +
      'eigentliche Abfrage gerade erfolgreich neue Daten geliefert hatte. Ein Schreibfehler beim ' +
      'Zwischenspeichern wird jetzt nur noch protokolliert, die frisch geladenen Daten werden trotzdem ' +
      'verwendet.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'datei-import-verwirft-erfolge',
    title: 'Beim Hinzufügen mehrerer Dateien auf einmal ließ eine kaputte Datei alle anderen verschwinden',
    detail:
      'Wurden mehrere Mod- oder Paket-Dateien auf einmal ausgewählt und schlug der Import einer davon ' +
      'fehl, etwa weil sie beschädigt war, brach der gesamte Vorgang mit einer Fehlermeldung ab. Bereits ' +
      'erfolgreich hinzugefügte Dateien aus derselben Auswahl gingen dabei aus der Rückmeldung verloren, ' +
      'obwohl sie tatsächlich hinzugefügt worden waren. Jede Datei wird jetzt einzeln behandelt: ' +
      'erfolgreiche Dateien werden übernommen, eine fehlgeschlagene wird gemeldet, ohne die anderen zu ' +
      'verwerfen.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'duplikat-fix-zeigt-falsches-element',
    title: 'Der Hinweis auf einen doppelt installierten Mod konnte ein anderes Element hervorheben als der Fix entfernte',
    detail:
      'Bei doppelt installierten Mods hebt die Kompatibilitätsprüfung eines der beiden Elemente hervor, ' +
      'und der zugehörige automatische Fix entfernt eines von ihnen. Welches Element hervorgehoben ' +
      'wurde und welches der Fix tatsächlich entfernte, konnten wegen der Reihenfolge, in der der Code ' +
      'beide Werte ermittelte, auseinanderfallen. Kein Datenverlust, da ohnehin ein echtes Duplikat ' +
      'entfernt wurde, aber potenziell verwirrend. Beide zeigen jetzt zuverlässig auf dasselbe, ältere ' +
      'Element.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'vorstart-befehl-kein-sigkill',
    title: 'Ein Vorstart-Befehl, der ein sanftes Beenden ignoriert, konnte als verwaister Prozess weiterlaufen',
    detail:
      'Läuft ein eingestellter Befehl vor dem eigentlichen Start zu lange oder wird der Start ' +
      'abgebrochen, wurde er bisher nur einmal sanft beendet. Ignoriert oder fängt der Befehl dieses ' +
      'Signal ab, blieb er als unsichtbarer Prozess im Hintergrund am Leben, obwohl der Launcher den ' +
      'Start bereits als beendet oder abgebrochen gemeldet hatte. Genau diese Stufe (erst sanft, dann ' +
      'nach kurzer Frist erzwungen beenden) gibt es beim Beenden des Spiels selbst schon lange, hier ' +
      'fehlte sie noch. Ein Vorstart-Befehl bekommt jetzt dieselbe zweite, erzwingende Stufe.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'download-ohne-pruefsumme-vertraut',
    title: 'Eine unvollständig heruntergeladene Datei ohne Prüfsumme wurde dauerhaft für vollständig gehalten',
    detail:
      'Kam eine heruntergeladene Datei ganz ohne Prüfsumme und ohne bekannte Dateigröße daher, galt sie ' +
      'als vollständig, sobald sie überhaupt nicht leer war. Brach ein Download an dieser Stelle ' +
      'unvollständig ab, etwa durch einen harten Abbruch mitten im Vorgang, wurde die kaputte Datei beim ' +
      'nächsten Start als vorhanden akzeptiert und nie erneut geladen. Für Loader-Bibliotheken bleibt ' +
      'diese Grenze bestehen und ist im Code weiterhin als bekannt vermerkt, dort gibt es keine amtliche ' +
      'Prüfsumme, gegen die verglichen werden könnte. Für den Download der Java-Laufzeit selbst, wo das ' +
      'bisher ebenso zutraf, wird jetzt vorab die tatsächliche Dateigröße bei Adoptium abgefragt und zur ' +
      'Prüfung herangezogen, sowohl beim Herunterladen als auch bei einer bereits vorhandenen Datei.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'java-installation-abbruch-nicht-verdrahtet',
    title: 'Ein Abbruch konnte bei geteilter Java-Installation wirkungslos bleiben',
    detail:
      'Warten zwei Instanzen gleichzeitig auf dieselbe Java-Installation, teilen sie sich einen Download. ' +
      'Brach die zweite Instanz ihren eigenen Start ab, während die erste weiterlief, war ihr ' +
      'Abbruch-Signal nicht mit dem tatsächlich laufenden Download verbunden: der "Abbrechen"-Knopf der ' +
      'zweiten Instanz täuschte Wirkung vor, während im Hintergrund weiter heruntergeladen wurde, und ' +
      'schlimmer noch, die zweite Instanz wartete selbst einfach weiter, bis die geteilte Installation von ' +
      'selbst fertig oder fehlgeschlagen war, ganz gleich, was ihr eigener Abbruch-Knopf sagte. Jede ' +
      'wartende Instanz hat jetzt ihren eigenen, sofort wirksamen Abbruch; die geteilte Installation selbst ' +
      'läuft weiter, solange noch mindestens eine andere Instanz auf sie wartet, und wird nur dann ' +
      'tatsächlich gestoppt, wenn niemand mehr auf sie wartet.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'java-installation-verwirft-bei-umbenennen',
    title: 'Ein einzelner, vorübergehender Dateifehler konnte eine fertige Java-Installation komplett verwerfen',
    detail:
      'Am Ende einer Java-Installation wird der fertig entpackte und geprüfte Ordner an seinen ' +
      'endgültigen Platz verschoben. Schlug genau dieser letzte Schritt einmal fehl, zum Beispiel weil ein ' +
      'Virenschutz eine der frisch entpackten Dateien kurz geöffnet hielt, wurde die gesamte, bereits ' +
      'heruntergeladene und entpackte Installation gelöscht und beim nächsten Versuch komplett neu ' +
      'begonnen, statt nur diesen einen Schritt zu wiederholen. Ein solcher Umbenennungs-Versuch wird ' +
      'jetzt einmal nach kurzer Wartezeit wiederholt, bevor aufgegeben wird, mit einer echten, ' +
      'kurzzeitig gesperrten Datei nachgewiesen.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'fehlende-bibliothek-ohne-download-feld',
    title: 'Die Prüfung auf fehlende Bibliotheken konnte manche Fälle übersehen',
    detail:
      'Die Prüfung, ob für den Start benötigte Java-Bibliotheken tatsächlich vorhanden sind, schaute nur ' +
      'bei Einträgen nach, die eine Download-Adresse mitbringen. Manche Versions-Angaben, bekannt vor ' +
      'allem von Forge und NeoForge, führen Bibliotheken ohne eigene Adresse, weil sie vom Installer ' +
      'selbst an Ort und Stelle abgelegt werden. Fehlte eine solche Datei tatsächlich, wurde sie beim ' +
      'Start stillschweigend übergangen, statt als fehlend gemeldet zu werden, mit einem unklaren Fehler ' +
      'mitten im Spielstart als Folge. Mit einem echten Beispiel dieses genauen Musters bestätigt: von ' +
      'zwei absichtlich fehlenden Bibliotheken meldete die alte Prüfung nur eine, die korrigierte ' +
      'Prüfung beide. Sie schaut jetzt bei jeder benötigten Bibliothek nach, unabhängig davon, ob eine ' +
      'Download-Adresse bekannt ist.',
    state: 'fixed',
    since: '2026-09-11',
    fixedIn: '1.0.18'
  },
  {
    id: 'ordner-abgleich-typ-uebergreifend',
    title: 'Resourcepack, Shader und Data Pack mit gleichem Namen konnten beim Ordner-Abgleich vertauscht werden',
    detail:
      'Der laufende Abgleich zwischen der Mod-/Paket-Liste und dem tatsächlichen Ordnerinhalt (unter ' +
      'anderem vor jedem Start, bei jeder Reparatur und jeder Kompatibilitätsprüfung) verglich Dateien ' +
      'nur nach ihrem bloßen Namen, nicht nach ihrem Typ. Resourcepack, Shader und Data Pack ' +
      'liegen zwar in getrennten Ordnern, tragen aber oft generische Namen wie "pack.zip". Trugen zwei ' +
      'davon zufällig denselben Namen, wurden ihre Datensätze vertauscht: der eine Ordner zeigte auf die ' +
      'Metadaten des jeweils anderen, mit falschem Typ und geteilter Kennung. Drei verwandte Stellen mit ' +
      'genau diesem Muster wurden bereits behoben, diese vierte, für den laufenden Abgleich zuständige ' +
      'Stelle war noch offen.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'instanz-speichern-vor-bestaetigung-uebernommen',
    title: 'Eine Instanz-Änderung konnte im Speicher gelten, obwohl sie nie auf die Festplatte kam',
    detail:
      'Beim Speichern einer Instanz wurde der Stand im Arbeitsspeicher übernommen, bevor der ' +
      'eigentliche Schreibvorgang auf die Festplatte bestätigt war. Schlug das Schreiben fehl, etwa weil ' +
      'ein Virenschutz oder Indexdienst die Datei kurz gesperrt hielt, blieb der Launcher für den Rest ' +
      'der Sitzung mit dem ungespeicherten Stand weiterlaufen, während die Datei auf der Festplatte noch ' +
      'den alten Stand trug. Erst ein Neustart des Launchers deckte das auf, wenn die Änderung dann ' +
      'kommentarlos wieder verschwunden war. Genau dieses Muster wurde für die allgemeinen Einstellungen ' +
      'bereits einmal gefunden und behoben, für Instanzen aber übersehen. Jetzt wird zuerst geschrieben, ' +
      'erst danach im Speicher übernommen.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'loeschen-verliert-daten-trotz-fehlermeldung',
    title: 'Löschen konnte die Spieldaten einer Instanz unwiderruflich entfernen und trotzdem "fehlgeschlagen" melden',
    detail:
      'Instanz löschen entfernte zuerst den eigentlichen Instanzordner (Welten, Mods, Screenshots) und ' +
      'danach den zugehörigen Sicherungsordner in einem gemeinsamen Versuch. Schlug ausschließlich das ' +
      'Entfernen des Sicherungsordners fehl, etwa weil ein Virenschutz gerade eine Sicherungsdatei ' +
      'offen hielt, meldete der Launcher das Löschen als fehlgeschlagen, obwohl die eigentlichen ' +
      'Spieldaten zu diesem Zeitpunkt bereits unwiderruflich weg waren. Die Instanz blieb dabei in der ' +
      'Bibliothek sichtbar, mit einem inneren Stand, der nicht mehr zu den tatsächlich vorhandenen ' +
      'Dateien passte. Beide Schritte werden jetzt einzeln behandelt: schlägt nur der Sicherungsordner ' +
      'fehl, gilt die Instanz als gelöscht, und lediglich ein übrig gebliebener Sicherungsordner wird ' +
      'protokolliert.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'duplizieren-ohne-sperre-waehrend-kopie',
    title: 'Eine Instanz löschen oder reparieren, während sie gerade dupliziert wird, konnte eine kaputte Kopie erzeugen',
    detail:
      'Bevor eine Instanz dupliziert wird, prüft der Launcher einmalig, ob sie gerade läuft, startet, ' +
      'repariert wird oder an ihren Mods gearbeitet wird. Der eigentliche Kopiervorgang danach, bei ' +
      'großen Modpacks oder Welten durchaus mehrere Sekunden, hielt aber selbst keine Sperre. In diesem ' +
      'Fenster konnte ein Löschen oder eine Reparatur derselben Quell-Instanz beginnen, während noch ' +
      'aus ihrem Ordner kopiert wurde, was eine unvollständige oder inkonsistente Kopie zur Folge haben ' +
      'konnte. Der Kopiervorgang meldet sich jetzt für seine gesamte Dauer selbst als beschäftigt.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'inhalt-hinzufuegen-gross-kleinschreibung',
    title: 'Ein erneut hinzugefügter Mod mit anderer Groß-/Kleinschreibung im Dateinamen konnte doppelt geführt werden',
    detail:
      'Windows und macOS unterscheiden bei Dateinamen nicht zwischen Groß- und Kleinschreibung, der ' +
      'Vergleich beim Hinzufügen eines Inhalts tat es aber doch. Wurde ein bereits erfasster Mod erneut ' +
      'importiert, dabei aber mit anderer Schreibweise seines Dateinamens (etwa "Mod.jar" statt ' +
      '"mod.jar", tatsächlich dieselbe Datei), erkannte der Vergleich den alten Datensatz nicht wieder, ' +
      'und zwei Zeilen für dieselbe physische Datei standen in der Liste, bis der nächste Ordner-Abgleich ' +
      'sie zusammenführte. Der Vergleich ist jetzt wie an anderer Stelle im selben Ablauf ' +
      'groß-/kleinschreibungsunabhängig.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'reparatur-uebergeht-beschaedigte-lokale-datei',
    title: 'Die Reparatur erkannte eine beschädigte, von Hand hinzugefügte Datei, tat aber nichts damit und meldete keinen Fehler',
    detail:
      'Für eine von Hand hinzugefügte Mod-Datei ohne bekannte Quelle prüft die Reparatur die vorhandene ' +
      'Prüfsumme. War die Datei nicht auffindbar, wurde ihr Eintrag korrekt entfernt. War sie aber ' +
      'vorhanden und lediglich beschädigt (Prüfsumme stimmt nicht mehr), geschah gar nichts: keine ' +
      'Reparatur, da es für eine Datei ohne bekannte Quelle nichts zum erneuten Herunterladen gibt, aber ' +
      'auch keine Meldung im Abschlussbericht. Der Bericht konnte dadurch "in Ordnung" oder "repariert" ' +
      'anzeigen, obwohl eine nachweislich beschädigte Datei unangetastet auf der Festplatte blieb. ' +
      'Dieser Fall wird jetzt im Bericht als nicht automatisch reparierbar aufgeführt.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'reparatur-meldet-installiert-trotz-fehler',
    title: 'Die Reparatur markierte eine Instanz als vollständig installiert, selbst wenn einzelne Schritte fehlgeschlagen waren',
    detail:
      'Am Ende einer Reparatur wurde die Instanz immer als vollständig installiert gespeichert, unabhängig ' +
      'davon, ob einer der acht Reparaturschritte selbst als fehlgeschlagen galt. Ein Netzwerkausfall ' +
      'mitten in den Kern-Schritten (Spieldateien, Ressourcen, Java) ließ die Instanz damit tatsächlich ' +
      'unvollständig zurück, während der gespeicherte Zustand trotzdem "vollständig installiert" sagte, ' +
      'im Widerspruch zum eigenen Bericht direkt darunter. Die Markierung hängt jetzt davon ab, ob die ' +
      'Reparatur wirklich ohne Fehlschlag durchlief; bei einem Fehlschlag bleibt der vorherige Stand ' +
      'unverändert, statt fälschlich auf "installiert" gesetzt zu werden.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'reparatur-java-pruefung-veralteter-stand',
    title: 'Eine während einer laufenden Reparatur geänderte Java-Einstellung wurde noch gegen den alten Stand geprüft',
    detail:
      'Die Reparatur las die Instanz-Einstellungen einmal ganz am Anfang und arbeitete für ihre gesamte ' +
      'Dauer, bei größeren Instanzen durchaus mehrere Minuten, mit diesem einen Stand weiter. Änderte ' +
      'jemand währenddessen den fest eingestellten Java-Pfad oder die Java-Versionsvorgabe dieser ' +
      'Instanz, prüfte der Java-Schritt der laufenden Reparatur weiterhin gegen die alte Einstellung und ' +
      'konnte "Java in Ordnung" melden, obwohl die gerade gespeicherte neue Einstellung nie geprüft ' +
      'wurde. Dieser eine Schritt liest die Einstellungen jetzt unmittelbar vor der eigentlichen Prüfung ' +
      'erneut, genau wie es der Mod-Schritt derselben Reparatur schon tat.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'quilt-neueste-version-falsch-ausgewaehlt',
    title: 'Beim Einrichten mit Quilt konnte eine alte Vorabversion statt der neuesten stabilen ausgewählt werden',
    detail:
      'Anders als angenommen liefert Quilts eigener Server für Loader-Versionen kein Feld, das eine ' +
      'Version als stabil kennzeichnet, und die Liste kommt auch nicht in einer sinnvollen Reihenfolge ' +
      'zurück. Live nachgemessen: für eine gewöhnliche Minecraft-Version stand eine alte Beta-Version an ' +
      'erster Stelle, deutlich neuere, echte Veröffentlichungen weiter hinten. Die "neueste stabile ' +
      'Version" wurde bisher aus genau dieser ersten Stelle gelesen, richtete sich beim Einrichten einer ' +
      'neuen Instanz mit Quilt also nach Zufall statt nach der tatsächlich neuesten Version. Die Liste ' +
      'wird jetzt selbst nach Versionsnummer sortiert, und eine echte Vorabversion wird an ihrem ' +
      'Namen erkannt, nicht an einem Feld, das es bei Quilt gar nicht gibt. Fabric ist davon nicht ' +
      'betroffen, dessen eigene Kennzeichnung der empfohlenen Version bleibt maßgeblich.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'forge-installer-url-fuer-alte-versionen-kaputt',
    title: 'Forge-Installation schlug für mehrere ältere, häufig modifizierte Minecraft-Versionen fehl',
    detail:
      'Manche älteren Forge-Veröffentlichungen liegen auf dem offiziellen Server unter einem Pfad mit ' +
      'einem zusätzlichen Namensanhang. Dieser Anhang wurde beim Aufbau der Versionsliste entfernt, um ' +
      'die Version mit der von Forge getrennt geführten Liste "empfohlener" Versionen abzugleichen, aber ' +
      'beim eigentlichen Herunterladen des Installers nie wieder ergänzt. Live nachgemessen: die ' +
      'entstehende Adresse antwortete mit "nicht gefunden", die richtige, mit dem Anhang, mit Erfolg. ' +
      'Betroffen war ausgerechnet die von Forge selbst empfohlene Version für mehrere ältere, unter ' +
      'Mod-Nutzern besonders verbreitete Minecraft-Versionen (unter anderem 1.7.10, 1.8.9, 1.9.4). Wer ' +
      'eine Instanz mit Forge für eine dieser Versionen anlegte, konnte den Installer nicht laden.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'loader-fehler-wird-verschluckt',
    title: 'Eine fehlgeschlagene Abfrage der Mod-Loader-Versionen wurde von Fabric, Quilt, Forge und NeoForge selbst schon verschluckt',
    detail:
      'Der Instanz-Assistent unterscheidet seit Kurzem zwischen "kein Loader für diese Version verfügbar" ' +
      'und "die Abfrage ist fehlgeschlagen", mit einem Hinweis und einer Wiederholen-Schaltfläche für den ' +
      'zweiten Fall. Diese Unterscheidung konnte aber nie greifen: Die vier Funktionen, die die ' +
      'tatsächliche Abfrage für Fabric, Quilt, Forge und NeoForge durchführen, fingen selbst jeden Fehler ' +
      'ab und lieferten still eine leere Liste zurück, bevor der Assistent den Unterschied überhaupt ' +
      'sehen konnte. Eine echte Netzwerkstörung sah für alle vier unterstützten Loader also weiterhin wie ' +
      'ein bloßes Fehlen aus, ganz ohne den vorgesehenen Hinweis. Ein Fehlschlag wird jetzt bis zum ' +
      'Assistenten durchgereicht statt an dieser Stelle verschwiegen.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'safejoin-laufwerkswurzel-bricht',
    title: 'Die zentrale Pfad-Absicherung konnte bei einem Datenverzeichnis direkt auf einer Laufwerkswurzel jeden Pfad ablehnen',
    detail:
      'Die Funktion, die jeden aus nicht vertrauenswürdigen Quellen (Archive, Loader-Metadaten) ' +
      'gebauten Pfad gegen ein Verlassen des erlaubten Ordners prüft, verglich das Ergebnis gegen den ' +
      'erlaubten Ordner mit einem stets angehängten Trennzeichen. Liegt der erlaubte Ordner selbst direkt ' +
      'auf einer Laufwerks- oder Freigabewurzel (zum Beispiel ein eigenes Laufwerk nur für Minecraft-Daten), ' +
      'trägt dessen aufgelöster Pfad bereits ein Trennzeichen, wodurch der Vergleich verdoppelt und in ' +
      'der Folge jeder, auch ein völlig harmloser, Pfad abgelehnt wurde. Kein bekannter Aufrufer nutzt ' +
      'heute ein solches Wurzelverzeichnis, insofern hatte das bisher keine Auswirkung, aber ein eigenes ' +
      'Laufwerk als Datenverzeichnis ist eine reale, naheliegende Einrichtung. Der Vergleich funktioniert ' +
      'jetzt unabhängig davon, ob der erlaubte Ordner selbst schon ein Trennzeichen am Ende trägt.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18'
  },
  {
    id: 'versions-id-reservierter-name',
    title: 'Eine von einem Loader-Metadatenserver gelieferte Versions-Kennung mit reserviertem Windows-Namen konnte die Installation hart abbrechen lassen',
    detail:
      'Windows verweigert bestimmte Namen (etwa "con", "aux", "nul") als Datei- oder Ordnernamen, ' +
      'unabhängig von Groß-/Kleinschreibung oder Dateiendung. Für Instanznamen ist das bereits ' +
      'abgesichert, für die Versions-Kennung, die ein Fabric-/Quilt-Metadatenserver oder ein ' +
      'Forge-Installer-Profil liefert, fehlte dieselbe Absicherung. Eine solche Kennung wird direkt als ' +
      'Ordner- und Dateiname verwendet; träfe sie zufällig oder durch eine manipulierte Quelle auf einen ' +
      'dieser reservierten Namen, bräche die Installation unter Windows mit einer rohen, unverständlichen ' +
      'Dateisystem-Fehlermeldung ab statt mit einer der sonst üblichen, klaren Meldungen. Dieselbe ' +
      'Absicherung wie bei Instanznamen gilt jetzt auch hier.',
    state: 'fixed',
    since: '2026-09-12',
    fixedIn: '1.0.18',
    platforms: ['Windows']
  },
  {
    id: 'schliessen-beendet-laufendes-spiel',
    title: 'Das Launcher-Fenster zu schließen konnte ein laufendes Spiel mit beenden, obwohl es weiterlaufen sollte',
    detail:
      'Der Schließen-Knopf des Fensters führte immer zum vollständigen Beenden des Launchers. Lief dabei ' +
      'gerade eine Instanz, endete Minecraft in der Praxis mit, selbst wenn unter Einstellungen, ' +
      'Spielstart die Option stand, laufende Spiele weiterlaufen zu lassen. Der Knopf hat die Einstellung ' +
      'schlicht nie geprüft. Er tut es jetzt: Läuft mindestens eine Instanz und ist nicht ausdrücklich ' +
      'eingestellt, sie beim Beenden mit zu schließen, wird das Fenster nur noch versteckt statt den ' +
      'Launcher zu beenden, genau wie es beim automatischen Verstecken während des Spielens schon ' +
      'funktioniert. Es taucht von selbst wieder auf, sobald das letzte laufende Spiel beendet wurde.',
    state: 'fixed',
    since: '2026-09-13',
    fixedIn: '1.0.18'
  },
  {
    id: 'fabric-quilt-pruefsumme-verworfen',
    title: 'Eine von Fabric oder Quilt mitgelieferte Prüfsumme wurde nie gelesen',
    detail:
      'Für Bibliotheken, die ihre eigene Maven-Adresse statt eine fertige Download-URL mitbringen, ' +
      'genau der übliche Fall bei Fabric und Quilt, baute der Launcher den Download ohne Prüfsumme und ' +
      'ohne erwartete Größe auf, obwohl beides im selben Datensatz der Loader-Metadaten direkt daneben ' +
      'steht. Der interne Datentyp für diese Bibliotheken kannte die Felder schlicht nicht. Wer den ' +
      'Fabric- oder Quilt-Maven-Server erreichen oder unterwegs abfangen kann, hätte dadurch für die ' +
      'beiden am häufigsten genutzten Loader eine falsche Datei unterschieben können, ohne dass der ' +
      'Launcher es bemerkt hätte. Die Prüfsumme wird jetzt mit übernommen und geprüft, wenn die Quelle ' +
      'sie mitliefert.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20'
  },
  {
    id: 'zip-entpacken-ohne-groessendeckel',
    title: 'Ein Modpack mit einer stark komprimierten Datei konnte den Launcher zum Absturz bringen',
    detail:
      'Beim Entpacken der Zusatzdateien eines Modpacks (zum Beispiel eigene Konfigurationen aus einem ' +
      '.mrpack oder einem CurseForge-Paket) wurde jede Datei vollständig in den Arbeitsspeicher entpackt, ' +
      'ohne vorher zu prüfen, wie groß sie nach dem Entpacken tatsächlich wird. Eine einzelne, absichtlich ' +
      'winzige, aber extrem stark komprimierte Datei in einem ganz gewöhnlich aussehenden Modpack hätte so ' +
      'beim Import mehrere Gigabyte Speicher anfordern und den Launcher zum Absturz bringen können. Jede ' +
      'Entpackstelle im Programm prüft die deklarierte Größe jetzt vorher gegen eine Obergrenze.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanzbild-pfad-nicht-abgesichert',
    title: 'Ein eigenes Instanz-Icon oder ein eigener Hintergrund konnte theoretisch aus dem vorgesehenen Ordner ausbrechen',
    detail:
      'Die Funktion, die aus dem gespeicherten Verweis eines Icons oder Hintergrundbilds den echten ' +
      'Dateipfad baut, nutzte an dieser einen Stelle einen einfachen Pfad-Zusammenbau statt der im ' +
      'restlichen Programm überall verwendeten, geprüften Funktion dafür. Ein Verweis mit "../"-Anteilen ' +
      'hätte auf eine Datei außerhalb des Icon-Ordners zeigen können. Über die normale Bedienung des ' +
      'Launchers war das nicht auslösbar, nur über einen ungewöhnlichen, von außen erzwungenen Wert. Die ' +
      'Stelle nutzt jetzt dieselbe geprüfte Funktion wie der Rest des Programms.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20'
  },
  {
    id: 'java-test-kanal-ohne-einschraenkung',
    title: 'Ein interner, in der Oberfläche nirgends verwendeter Kanal konnte jede beliebige Datei ausführen',
    detail:
      'Ein technischer Kanal, mit dem sich eine Java-Installation an einem bestimmten Pfad prüfen lässt, ' +
      'kontrollierte nur, ob am angegebenen Pfad überhaupt eine Datei liegt, danach wurde sie ausgeführt. ' +
      'Es gab keine Prüfung, ob es sich tatsächlich um eine Java-Installation handelt. Dieser Kanal wurde ' +
      'zu keinem Zeitpunkt von der Oberfläche des Launchers selbst aufgerufen. Da er trotzdem vorhanden ' +
      'war, wurde er vollständig entfernt statt nur eingeschränkt. Die eigentliche Java-Erkennung, die ' +
      'immer nur die eigenen, selbst ermittelten Installationspfade prüft, ist davon nicht betroffen.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherungs-pfad-ohne-instanzpruefung',
    title: 'Drei Funktionen der Datensicherung prüften nicht, ob die angegebene Instanz überhaupt existiert',
    detail:
      'Sicherungen auflisten, eine Sicherung löschen und eine Sicherung wiederherstellen bauten den ' +
      'betroffenen Ordnerpfad direkt aus der übergebenen Instanz-Kennung, ohne vorher wie an anderer ' +
      'Stelle im selben Bereich zu prüfen, dass diese Kennung zu einer wirklich vorhandenen Instanz ' +
      'gehört. Über die normale Bedienung des Launchers war das nicht auslösbar, da dort immer schon eine ' +
      'geöffnete oder aufgelistete, also echte Instanz zugrunde liegt. Alle drei Stellen prüfen jetzt ' +
      'zuerst, ob die Instanz existiert, genau wie es an der vierten, vergleichbaren Stelle schon der ' +
      'Fall war.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20'
  },
  {
    id: 'download-umleitung-ohne-ziel-einschraenkung',
    title: 'Ein Download konnte über eine Umleitung auf eine Adresse im eigenen Netzwerk gelenkt werden',
    detail:
      'Wird eine Mod- oder Modpack-Datei von einer Adresse heruntergeladen, die auf eine andere Adresse ' +
      'umleitet, folgte der Launcher dieser Umleitung ohne zu prüfen, wohin sie tatsächlich zeigt. Eine ' +
      'manipulierte Downloadadresse hätte so eine Anfrage an eine Adresse im eigenen Netzwerk des Nutzers ' +
      'auslösen können (zum Beispiel den eigenen Rechner selbst oder ein Gerät im selben Netzwerk), ohne ' +
      'dass davon mehr als eine einzelne, harmlose Anfrage ausging. Umleitungen auf solche Adressen werden ' +
      'jetzt abgelehnt.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20'
  },
  {
    id: 'einstellungsdatei-ohne-eingeschraenkte-rechte',
    title: 'Die Einstellungs- und Kontodatei wurden ohne eingeschränkte Dateirechte gespeichert',
    detail:
      'Die Dateien, in denen Einstellungen und Kontodaten liegen, wurden mit den vom Betriebssystem ' +
      'vergebenen Standardrechten geschrieben. Auf einem Rechner, den sich mehrere Benutzerkonten teilen, ' +
      'vor allem unter Linux oder macOS, hätte dadurch ein anderes Benutzerkonto auf demselben Rechner ' +
      'diese Dateien lesen können. Unter Windows ist das durch die übliche Ordnervererbung des eigenen ' +
      'Benutzerprofils deutlich weniger relevant. Beide Dateien werden jetzt nur noch für das eigene ' +
      'Benutzerkonto lesbar geschrieben.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.20',
    platforms: ['macOS', 'Linux']
  },
  {
    id: 'curseforge-schluessel-unverschluesselt',
    title: 'Der eigene CurseForge-API-Schlüssel liegt unverschlüsselt in der Einstellungsdatei',
    detail:
      'Anders als die Microsoft-Anmeldedaten wird ein eingetragener eigener CurseForge-API-Schlüssel ' +
      'nicht über die Verschlüsselung des Betriebssystems geschützt, sondern als Klartext gespeichert. ' +
      'Das Feld ist nur für Nutzer relevant, die von sich aus einen eigenen Schlüssel eingetragen haben. ' +
      'Seit 1.0.26 wird der Schlüssel genauso verschlüsselt wie die Anmeldedaten, ein schon ' +
      'gespeicherter beim ersten Start. Wo das Betriebssystem keine Verschlüsselung anbietet, etwa auf ' +
      'manchen Linux-Systemen, bleibt er wie bisher lesbar gespeichert.',
    state: 'fixed',
    since: '2026-09-20',
    fixedIn: '1.0.26'
  },
  {
    id: 'sicherung-ordner-liste-ohne-pruefung',
    title: 'Die Ordnerliste beim Sichern und Wiederherstellen war nicht auf die echten Sicherungsordner eingeschränkt',
    detail:
      'Welche Unterordner einer Instanz eine Sicherung umfasst (Welten, Konfiguration, Mods und so ' +
      'weiter) wird als kurze Liste von Ordnernamen gespeichert und beim Sichern wie beim ' +
      'Wiederherstellen wieder gelesen. Diese Liste wurde ungeprüft in Dateipfade eingesetzt. Eine ' +
      'Liste mit "../"-Anteilen hätte deshalb sowohl beim Erstellen einer Sicherung einen Ordner ' +
      'außerhalb der Instanz einpacken als auch beim Wiederherstellen einen Ordner außerhalb der ' +
      'Instanz verschieben können. Über die normale Bedienung des Launchers war das nicht auslösbar, ' +
      'da dort immer nur die sechs vorgesehenen Ordnernamen zur Auswahl stehen. Beide Stellen lassen ' +
      'jetzt ausschließlich diese sechs bekannten Namen zu, alles andere wird verworfen.',
    state: 'fixed',
    since: '2026-09-21',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanz-aktualisieren-ohne-feldbeschraenkung',
    title: 'Eine Instanz zu bearbeiten war nicht auf die dafür vorgesehenen Felder eingeschränkt',
    detail:
      'Name, Beschreibung, Gruppe, Aussehen, Einstellungen und Favoritenstatus einer Instanz lassen ' +
      'sich über ein eigenes Bearbeiten-Feld ändern. Die Funktion dahinter übernahm aber tatsächlich ' +
      'jedes Feld, das ihr übergeben wurde, nicht nur diese sechs, weil die Beschränkung nur als ' +
      'Typ-Angabe bestand, aber nicht zur Laufzeit erzwungen wurde. Über die normale Bedienung des ' +
      'Launchers war das nicht auslösbar, da die Oberfläche dort nie mehr als diese sechs Felder ' +
      'sendet. Die Funktion übernimmt jetzt ausschließlich noch diese sechs Felder, unabhängig davon, ' +
      'was sonst noch mitgeschickt wird.',
    state: 'fixed',
    since: '2026-09-21',
    fixedIn: '1.0.20'
  },
  {
    id: 'inhalt-umbenennen-ohne-pruefung',
    title: 'Einen Mod oder ein Paket ein- und auszuschalten prüfte den Dateinamen nicht ab',
    detail:
      'Jede andere Stelle, die eine Mod-, Resourcepack-, Shader- oder Data-Pack-Datei anfasst, ' +
      'reduziert deren Namen zuerst auf einen reinen Dateinamen ohne Ordneranteile. Das Ein- und ' +
      'Ausschalten (das Anhängen bzw. Entfernen der Endung, mit der Minecraft eine deaktivierte Datei ' +
      'erkennt) tat das nicht und baute den Pfad direkt aus dem gespeicherten Namen zusammen. Über die ' +
      'normale Bedienung des Launchers war das nicht auslösbar, da ein Dateiname dort immer schon ' +
      'bereinigt zustande kommt. Diese Stelle nutzt jetzt dieselbe Prüfung wie der Rest des Programms.',
    state: 'fixed',
    since: '2026-09-21',
    fixedIn: '1.0.20'
  },
  {
    id: 'reparatur-abbrechen-wirkungslos',
    title: 'Eine Reparatur ließ sich nicht wirklich abbrechen',
    detail:
      'Ein Klick auf Abbrechen stoppte nur die ersten Schritte einer Reparatur. Das Neuladen von Mods und ' +
      'das Aufräumen liefen im Hintergrund weiter, und die Aufgabenanzeige meldete am Ende sogar „Fertig“. ' +
      'Ab 1.0.20 hält jeder Schritt beim Abbrechen an, und die Anzeige sagt ehrlich, dass abgebrochen wurde.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'reparatur-kaputte-versionsdatei',
    title: 'Die Reparatur konnte eine beschädigte Versionsdatei nicht ersetzen',
    detail:
      'War die Versionsbeschreibung einer Instanz vorhanden, aber beschädigt, erkannte die Reparatur das ' +
      'zwar, ließ die Datei aber liegen. Jeder weitere Versuch scheiterte deshalb an derselben Stelle. ' +
      'Ab 1.0.20 wird eine unlesbare Versionsdatei entfernt und neu geladen.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'reparatur-bericht-verloren',
    title: 'Die Reparatur brach bei einzelnen Fehlern ganz ab, statt sie im Bericht zu nennen',
    detail:
      'Einige Schritte der Reparatur, etwa das Neuanlegen des Natives-Ordners, fingen einen Fehler nicht ' +
      'ab. Eine kurz von einem Virenscanner gesperrte Datei reichte, und statt des Schritt-für-Schritt-' +
      'Berichts erschien nur „Reparatur fehlgeschlagen“. Ab 1.0.20 landet jeder Fehler als eigener Schritt ' +
      'im Bericht, und die übrigen Schritte laufen weiter.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'reparatur-ohne-pruefsumme',
    title: 'Die Reparatur übersah beschädigte Dateien, für die keine Prüfsumme bekannt war',
    detail:
      'Manche Mods von CurseForge und manche Bibliotheken kommen ohne Prüfsumme. Solche Dateien prüfte die ' +
      'Reparatur nur darauf, ob sie vorhanden sind, nicht ob sie heil sind. Ab 1.0.20 vergleicht sie in ' +
      'diesem Fall die Dateigröße und prüft, ob sich ein Jar-Archiv überhaupt öffnen lässt.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'client-jar-fehlt-unklarer-absturz',
    title: 'Eine fehlende Spieldatei führte zu einem unverständlichen Absturz',
    detail:
      'Fehlte die Hauptdatei von Minecraft selbst, etwa nach einem abgebrochenen Download, startete der ' +
      'Launcher das Spiel trotzdem, und Java brach mit einer kryptischen Meldung ab. Ab 1.0.20 wird das vor ' +
      'dem Start erkannt und mit dem Hinweis gemeldet, die Instanz zu reparieren.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'fenstergroesse-alte-versionen',
    title: 'Die eingestellte Fenstergröße wirkte bei Minecraft vor 1.13 nicht',
    detail:
      'Breite und Höhe aus den Instanz-Einstellungen wurden nur an neuere Minecraft-Versionen übergeben. ' +
      'Ältere Versionen starteten immer in ihrer Standardgröße. Ab 1.0.20 gilt die Einstellung für alle ' +
      'Versionen.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'stoppen-fehlgeschlagen-absturz-verschluckt',
    title: 'Ein fehlgeschlagenes Beenden konnte einen späteren Absturz verschleiern',
    detail:
      'Ließ sich ein Spiel über „Stoppen“ nicht beenden, etwa weil ein Schutzprogramm das verhinderte, ' +
      'merkte sich der Launcher trotzdem, dass ein Stopp gewünscht war. Stürzte dasselbe Spiel danach ' +
      'wirklich ab, galt das als gewolltes Beenden, und es erschien keine Absturzmeldung. Ab 1.0.20 wird ' +
      'ein fehlgeschlagenes Beenden gemeldet und nicht mehr als Stopp gezählt.',
    state: 'fixed',
    since: '2026-09-24',
    platforms: ['Windows'],
    fixedIn: '1.0.20'
  },
  {
    id: 'java-ersatz-falsche-version',
    title: 'Bei ausgeschalteter Java-Verwaltung konnte ein unpassendes Java gewählt werden',
    detail:
      'Brauchte eine Instanz Java 8 und war nur ein neueres Java bis Version 12 installiert, nahm der ' +
      'Launcher dieses ersatzweise. Genau dieser Sprung lässt alte Forge-Versionen zuverlässig abstürzen. ' +
      'Ab 1.0.20 gibt es für Java 8 keinen Ersatz mehr, sondern eine klare Meldung.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'forge-versionsliste-unsortiert',
    title: 'Die Liste der Forge-Versionen war nicht richtig sortiert',
    detail:
      'Forge liefert seine Versionsliste nicht durchgehend in einer Reihenfolge. Der Launcher verließ sich ' +
      'darauf, und in der Auswahl eines Forge-Builds lagen neue und alte Versionen durcheinander. Ab 1.0.20 ' +
      'sortiert der Launcher die Liste selbst, die neueste steht oben.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'forge-installer-ohne-pruefung',
    title: 'Der Forge-Installer konnte ohne Prüfsumme ausgeführt werden',
    detail:
      'Scheiterte das Abrufen der Prüfsumme für den Forge- oder NeoForge-Installer, lud der Launcher den ' +
      'Installer trotzdem und führte ihn aus. Ab 1.0.20 wird die Prüfsumme mehrfach versucht, und ohne sie ' +
      'bricht die Installation mit einer verständlichen Meldung ab.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'mod-schalten-waehrend-update',
    title: 'Ein Mod, der während eines Updates ein- oder ausgeschaltet wurde, konnte eine verwaiste Datei hinterlassen',
    detail:
      'Während ein Mod aktualisiert wurde, ließ er sich weiter ein- und ausschalten. Fiel beides zusammen, ' +
      'konnte das Update die Änderung überschreiben und eine Datei zurücklassen, die der Launcher danach ' +
      'als fremden Mod aufführte. Ab 1.0.20 warten Umschalten und Update aufeinander.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'duplikat-erkennung-nach-namen',
    title: 'Die Kompatibilitätsprüfung konnte einen fremden, gleichnamigen Mod zum Entfernen vorschlagen',
    detail:
      'Doppelt installierte Mods wurden allein am Namen erkannt. Zwei verschiedene Mods mit gleichem Namen ' +
      'galten so als Dublette, und die angebotene Korrektur hätte einen davon gelöscht. Ab 1.0.20 wird nur ' +
      'dann Entfernen angeboten, wenn es sicher derselbe Mod ist. Bei bloß gleichem Namen gibt es einen ' +
      'Hinweis ohne Löschknopf.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanz-kopie-ohne-bild',
    title: 'Eine kopierte Instanz verlor ihr eigenes Symbol und ihren Hintergrund',
    detail:
      'Beim Duplizieren wurden die Spieldateien kopiert, die eigenen Bilder der Instanz aber nicht. Die ' +
      'Kopie zeigte danach das Standardsymbol. Ab 1.0.20 werden Symbol und Hintergrund mitkopiert.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanz-kopie-waehrend-modaenderung',
    title: 'Duplizieren konnte mit gleichzeitigen Mod-Änderungen zusammenstoßen',
    detail:
      'Während eine große Instanz kopiert wurde, ließen sich an ihr weiter Mods installieren oder ' +
      'aktualisieren. Das Kopieren konnte dann abbrechen oder eine Kopie mit halb geänderten Mods ' +
      'erzeugen. Ab 1.0.20 warten Mod-Änderungen, bis das Kopieren fertig ist.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanz-loeschen-halb',
    title: 'Das Löschen einer Instanz konnte sie halb gelöscht zurücklassen',
    detail:
      'Hielt ein Virenscanner beim Löschen kurz eine Datei fest, brach das Löschen mittendrin ab. Der ' +
      'Launcher zeigte die Instanz danach weiter vollständig an, obwohl ein Teil ihrer Dateien schon fehlte. ' +
      'Ab 1.0.20 wird das Löschen mehrfach versucht, und nach einem Fehlschlag zeigt die Liste den ' +
      'tatsächlichen Stand.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'mod-abgleich-bricht-ab',
    title: 'Der Abgleich der Mod-Liste brach ab, wenn währenddessen eine Datei verschwand',
    detail:
      'Wurde eine Datei im Mods-Ordner genau während des Abgleichs gelöscht oder verschoben, etwa durch ' +
      'eine Cloud-Synchronisierung, brach der gesamte Abgleich ab. Ab 1.0.20 wird diese eine Datei ' +
      'übersprungen.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'gross-kleinschreibung-doppelte-mods',
    title: 'Zwei Mod-Dateien, die sich nur in Groß- und Kleinschreibung unterschieden, wurden verwechselt',
    detail:
      'Lagen zwei solche Dateien im selben Ordner, bekamen beide denselben Eintrag. Entfernen oder ' +
      'Umschalten des einen traf dann beide Einträge, obwohl nur eine Datei geändert wurde. Ab 1.0.20 ' +
      'bekommt jede Datei ihren eigenen Eintrag.',
    state: 'fixed',
    since: '2026-09-22',
    platforms: ['macOS', 'Linux'],
    fixedIn: '1.0.20'
  },
  {
    id: 'update-nach-rueckstufung',
    title: 'Nach einem bewussten Zurückstufen wurden keine Updates mehr angezeigt',
    detail:
      'Wer über „Version wählen“ eine ältere Version eines Mods installierte, bekam für diesen Mod danach ' +
      'oft nie wieder ein Update angezeigt. Verglichen wurde mit dem Installationszeitpunkt statt mit dem ' +
      'Erscheinungsdatum der installierten Version. Ab 1.0.20 zählt das Erscheinungsdatum.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'versionswechsel-alte-datei-bleibt',
    title: 'Beim Wechsel der Mod-Version konnte die alte Datei liegen bleiben',
    detail:
      'Wurde die alte Datei beim Wechsel auf eine andere Version kurz gesperrt, blieb sie neben der neuen ' +
      'liegen. Zwei Dateien desselben Mods lassen Minecraft beim nächsten Start abstürzen. Ab 1.0.20 wird ' +
      'das Löschen wiederholt, und gelingt es nicht, bleibt die neue Datei nicht halb eingetragen zurück.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'modrinth-abhaengigkeit-verschwindet',
    title: 'Eine benötigte Abhängigkeit konnte ohne Warnung wegfallen',
    detail:
      'Verwies ein Modrinth-Mod auf eine Abhängigkeit, deren Version inzwischen zurückgezogen war, fiel ' +
      'diese Abhängigkeit still aus der Liste. Die Warnung, dass ohne sie das Spiel womöglich nicht startet, ' +
      'erschien deshalb nie. Ab 1.0.20 erscheint sie.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'curseforge-modpack-fehlende-dateien-still',
    title: 'Ein CurseForge-Modpack-Import verschwieg fehlende Mods',
    detail:
      'Waren einzelne Dateien eines Modpacks bei CurseForge nicht mehr erhältlich, stand das nur kurz in ' +
      'der Aufgabenanzeige und war verschwunden, bevor der Import fertig war. Ab 1.0.20 bleibt dazu eine ' +
      'Meldung stehen, die die fehlenden Mods nennt.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'import-version-ungeprueft',
    title: 'Die Minecraft-Version aus importierten Modpacks und Ordnern wurde nicht geprüft',
    detail:
      'Beim Import wurde die angegebene Minecraft-Version ungeprüft übernommen und später als Ordnername ' +
      'verwendet. Ein präpariertes Modpack hätte darüber Pfade außerhalb des Launcher-Ordners ansprechen ' +
      'können. Ab 1.0.20 werden solche Angaben abgelehnt.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'import-installiert-ohne-spieldateien',
    title: 'Eine importierte Instanz konnte als installiert gelten, obwohl Spieldateien fehlten',
    detail:
      'Beim Import liefen zwei Einrichtungen nebeneinander, eine für Minecraft selbst und eine für die ' +
      'Mods. Scheiterte die erste, konnte die zweite die Instanz trotzdem als fertig markieren, und der ' +
      'erste Start schlug ohne erkennbaren Grund fehl. Ab 1.0.20 gilt eine Instanz erst als installiert, ' +
      'wenn beides geklappt hat.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'kopie-haengt-bei-einrichtung',
    title: 'Eine Kopie, die während der Einrichtung entstand, hing dauerhaft',
    detail:
      'Wurde eine Instanz dupliziert, während sie noch eingerichtet wurde, zeigte die Kopie für immer ' +
      '„wird eingerichtet“. Ab 1.0.20 ist Duplizieren erst nach der Einrichtung möglich.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'wiederherstellung-rueckabwicklung-unvollstaendig',
    title: 'Nach einer abgebrochenen Wiederherstellung konnten Reste zurückbleiben',
    detail:
      'Scheiterte eine Wiederherstellung, meldete der Launcher in manchen Fällen, der vorherige Stand sei ' +
      'zurückgeholt, obwohl halb entpackte Ordner zurückgeblieben waren. Ab 1.0.20 nennt die Meldung genau, ' +
      'was nicht aufgeräumt werden konnte.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-folgt-verknuepfungen',
    title: 'Sicherungen mit verknüpften Ordnern ließen sich nicht wiederherstellen',
    detail:
      'Enthielt ein gesicherter Ordner eine Verknüpfung, die aus der Instanz herauszeigte, wurde die ' +
      'Sicherung trotzdem als erfolgreich erstellt, ließ sich später aber nie wiederherstellen. Ab 1.0.20 ' +
      'werden solche Verknüpfungen beim Sichern übersprungen und gemeldet.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'wiederherstellung-entpackt-alles',
    title: 'Eine Wiederherstellung konnte mehr schreiben, als vorher gesichert worden war',
    detail:
      'Beim Wiederherstellen wurde immer das ganze Archiv entpackt, geschützt und zurückgerollt wurden aber ' +
      'nur die Ordner aus dem Verzeichnis der Sicherung. Bei älteren Sicherungen konnte beides auseinander ' +
      'liegen. Ab 1.0.20 wird nur entpackt, was auch geschützt ist.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherungen-behalten-nicht-rueckwirkend',
    title: 'Eine kleinere Anzahl aufzubewahrender Sicherungen wirkte erst später',
    detail:
      'Wurde die Zahl der aufzubewahrenden automatischen Sicherungen gesenkt, blieben ältere Sicherungen ' +
      'liegen, bis für dieselbe Instanz die nächste entstand. Ab 1.0.20 wird sofort aufgeräumt.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'aufnahme-falsche-instanz',
    title: 'Bei zwei laufenden Spielen nahm die Aufnahmetaste das falsche auf',
    detail:
      'Liefen zwei Instanzen gleichzeitig, nahm die Taste immer die zuerst gestartete auf, nicht die zuletzt ' +
      'gestartete, die man meist gerade spielt. Die Meldung nannte die Instanz nicht. Ab 1.0.20 wird die ' +
      'zuletzt gestartete aufgenommen und in der Meldung genannt.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'verknuepfungen-zwei-links-verloren',
    title: 'Zwei kurz hintereinander geöffnete Launch-Gabi-Links: der erste ging verloren',
    detail:
      'Kamen während des Programmstarts zwei Links oder Verknüpfungen fast gleichzeitig an, überschrieb der ' +
      'zweite den ersten. Ab 1.0.20 werden beide der Reihe nach ausgeführt.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'datenverzeichnis-ungueltig-gespeichert',
    title: 'Ein nicht beschreibbarer Datenordner wurde trotzdem übernommen',
    detail:
      'Wählte man in den Einstellungen einen Datenordner, in den der Launcher nicht schreiben darf, wurde ' +
      'die Wahl trotzdem gespeichert. Danach wirkten alle Instanzen verschwunden. Ab 1.0.20 wird der Ordner ' +
      'vorher geprüft, und bei einem Problem bleibt der alte bestehen.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'anmeldung-verschluesselung-wechsel',
    title: 'Eine unnötige Neuanmeldung, wenn sich die Verschlüsselung des Systems änderte',
    detail:
      'Ob die Anmeldedaten verschlüsselt gespeichert sind, wurde für zwei getrennte Schlüssel nur einmal ' +
      'vermerkt. Stand die Verschlüsselung des Systems, etwa der Schlüsselbund unter Linux, einmal zur ' +
      'Verfügung und einmal nicht, passte der Vermerk nicht mehr, und man musste sich neu anmelden. Ab ' +
      '1.0.20 wird das für jeden Schlüssel einzeln vermerkt.',
    state: 'fixed',
    since: '2026-09-24',
    platforms: ['Linux'],
    fixedIn: '1.0.20'
  },
  {
    id: 'startseite-wieder-aktiviert',
    title: 'Die eigene Startseite schaltete sich nach dem Abwählen in Minecraft wieder ein',
    detail:
      'Wer das Startseiten-Paket in Minecraft selbst deaktivierte, bekam es beim nächsten Start ' +
      'stillschweigend wieder aktiviert. Ab 1.0.20 respektiert der Launcher diese Wahl.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'escape-schliesst-zwei-fenster',
    title: 'Escape in der Schnellsuche schloss auch das Fenster darunter',
    detail:
      'War ein Fenster offen, zum Beispiel die Microsoft-Anmeldung, und darüber die Schnellsuche (Strg+K), ' +
      'schloss Escape beide auf einmal und brach die Anmeldung ab. Ab 1.0.20 schließt Escape nur die ' +
      'Schnellsuche.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'zahlen-mit-punkt',
    title: 'Größenangaben zeigten einen Punkt statt eines Kommas',
    detail:
      'Datei- und Speichergrößen erschienen als „1.5 GB“ statt „1,5 GB“. Ab 1.0.20 stehen sie in deutscher ' +
      'Schreibweise da.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'assistent-ungueltige-kombination',
    title: 'Im Assistenten ließ sich eine Instanz mit einer nicht vorhandenen Loader-Version anlegen',
    detail:
      'Während der Assistent noch prüfte, welche Loader es für eine Minecraft-Version gibt, ließ sich die ' +
      'Instanz bereits anlegen, auch mit einer Kombination, die es gar nicht gibt. Ab 1.0.20 geht es erst ' +
      'weiter, wenn die Prüfung fertig und die Wahl gültig ist.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'assistent-snapshot-bleibt',
    title: 'Im Assistenten blieb nach dem Ausblenden der Snapshots eine Snapshot-Version gewählt',
    detail:
      'War eine Snapshot-Version gewählt und wurden die Snapshots danach ausgeblendet, blieb sie unsichtbar ' +
      'gewählt und wurde so angelegt. Ab 1.0.20 springt die Wahl dann auf die neueste reguläre Version.',
    state: 'fixed',
    since: '2026-09-22',
    fixedIn: '1.0.20'
  },
  {
    id: 'arbeitsspeicher-regler-ohne-grenze',
    title: 'Der Arbeitsspeicher-Regler erlaubte mehr, als der Rechner hat',
    detail:
      'Die Regler für den Arbeitsspeicher gingen je nach Stelle bis 16 oder 32 GB, unabhängig vom ' +
      'eingebauten Speicher. Ab 1.0.20 enden alle Regler beim tatsächlich vorhandenen Arbeitsspeicher.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'datapacks-ohne-wirkung',
    title: 'Installierte Data Packs hatten in keiner Welt eine Wirkung',
    detail:
      'Data Packs landeten in einem Sammelordner der Instanz und wurden als installiert angezeigt. Minecraft ' +
      'liest Data Packs aber nur aus dem Ordner einer Welt, und von dort kopiert wurden sie nie. Ab 1.0.20 ' +
      'fragt der Launcher beim Installieren, in welche Welt ein Data Pack soll, und bereits installierte ' +
      'Data Packs lassen sich nachträglich einer Welt zuordnen.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-grosse-welten-speicher',
    title: 'Sicherungen großer Welten konnten den Launcher einfrieren oder abstürzen lassen',
    detail:
      'Beim Erstellen einer Sicherung wurde der gesamte Inhalt gleichzeitig in den Arbeitsspeicher geladen ' +
      'und erst am Ende geschrieben. Bei Welten mit mehreren Gigabyte reichte der Speicher dafür nicht. Ab ' +
      '1.0.20 wird Datei für Datei geschrieben, unabhängig von der Größe.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'wiederherstellung-absturz-daten-versteckt',
    title: 'Nach einem Absturz während einer Wiederherstellung lagen die Welten versteckt im Sicherungsordner',
    detail:
      'Eine Wiederherstellung schiebt die bisherigen Ordner erst beiseite. Stürzte der Launcher oder der ' +
      'Rechner genau dann ab, blieben diese Ordner in einem versteckten Zwischenordner liegen, und nichts ' +
      'holte sie zurück. Für den Nutzer sah das wie verlorene Welten aus. Ab 1.0.20 erkennt der Launcher ' +
      'das beim nächsten Start und stellt den vorherigen Stand wieder her.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-ohne-fortschritt',
    title: 'Sicherungen und Wiederherstellungen zeigten keinen Fortschritt',
    detail:
      'Während eine Sicherung erstellt oder wiederhergestellt wurde, drehte sich nur ein Kreis. Bei großen ' +
      'Welten wirkte das wie ein eingefrorenes Fenster. Ab 1.0.20 zeigt die Aufgabenanzeige den Fortschritt.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'jvm-argumente-anfuehrungszeichen',
    title: 'Java-Argumente mit Anführungszeichen mitten im Wert kamen kaputt an',
    detail:
      'Ein Argument wie -Dpfad="C:\\Program Files\\x" wurde mit einem übrig gebliebenen Anführungszeichen ' +
      'an Java übergeben, und der Start schlug ohne verständlichen Grund fehl. Ab 1.0.20 werden ' +
      'Anführungszeichen überall im Argument richtig entfernt.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'datenordner-wechsel-waehrend-spiel',
    title: 'Der Datenordner ließ sich wechseln, während ein Spiel lief',
    detail:
      'Wurde der Datenordner in den Einstellungen geändert, während Minecraft lief, verlor der Launcher den ' +
      'Bezug zum laufenden Spiel: Stoppen und das Live-Log funktionierten nicht mehr. Ab 1.0.20 ist der ' +
      'Wechsel erst möglich, wenn kein Spiel mehr läuft.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'ordner-oeffnen-laufwerkswurzel',
    title: '„Ordner öffnen“ scheiterte, wenn der Datenordner direkt auf einem Laufwerk lag',
    detail:
      'Lag der Datenordner direkt auf einem Laufwerk wie D:\\, meldeten alle Knöpfe zum Öffnen eines Ordners, ' +
      'der Pfad liege außerhalb der Launcher-Ordner. Ab 1.0.20 funktionieren sie auch dort.',
    state: 'fixed',
    since: '2026-09-24',
    platforms: ['Windows'],
    fixedIn: '1.0.20'
  },
  {
    id: 'curseforge-download-gesperrt-rohe-meldung',
    title: 'Ein nicht herunterladbarer CurseForge-Mod zeigte nur eine technische Fehlermeldung',
    detail:
      'Manche Autoren erlauben auf CurseForge keine Downloads über andere Programme. Beim Installieren ' +
      'eines solchen Mods erschien nur eine rohe HTTP-Meldung. Ab 1.0.20 erklärt der Launcher, dass der Mod ' +
      'nur über die CurseForge-Seite erhältlich ist.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'kompatibilitaet-einzeln-waehrend-alle',
    title: 'Im Kompatibilitätsfenster ließen sich Korrekturen doppelt anstoßen',
    detail:
      'Während „Alle automatisch beheben“ lief, blieben die einzelnen Knöpfe zum Beheben klickbar. Beide ' +
      'Abläufe kamen sich dann in die Quere, und die Anzeige konnte einen falschen Stand zeigen. Ab 1.0.20 ' +
      'sind die Knöpfe gesperrt, solange eine Korrektur läuft.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'startseite-spielen-tastatur',
    title: 'Der Spielen-Knopf auf den Kacheln der Startseite war per Tastatur nicht erreichbar',
    detail:
      'Auf den Kacheln unter „Zuletzt gespielt“ ließ sich eine Instanz nur mit der Maus direkt starten oder ' +
      'stoppen. Ab 1.0.20 geht das auch mit der Tastatur.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'log-datei-tageswechsel',
    title: 'Das Protokoll des Launchers wechselte nicht auf einen neuen Tag und brach nach Fehlern ab',
    detail:
      'Blieb der Launcher über Mitternacht geöffnet, schrieb er weiter in die Protokolldatei des Vortags. ' +
      'Nach einem kurzen Schreibfehler, etwa einer vollen Festplatte, protokollierte er bis zum Neustart gar ' +
      'nichts mehr. Ab 1.0.20 beginnt jeden Tag eine neue Datei, und nach einem Fehler wird es erneut versucht.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'versionsauswahl-hervorhebung-fehlt',
    title: 'In der Versionsauswahl war die installierte Version nicht hervorgehoben',
    detail:
      'Die gerade installierte Version sollte in der Liste farblich markiert sein, die Markierung fehlte ' +
      'aber. Ab 1.0.20 ist sie sichtbar.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'einstellungen-ungespeichert-blitzt',
    title: 'Nach dem Speichern von Instanz-Einstellungen blitzte kurz „ungespeicherte Änderungen“ auf',
    detail:
      'Wurde beim Speichern ein Wert korrigiert, etwa eine leere Fensterbreite, erschien kurz die Leiste für ' +
      'ungespeicherte Änderungen, obwohl alles gespeichert war. Ab 1.0.20 nicht mehr.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'startseite-snapshot-paketformat',
    title: 'Die eigene Startseite meldete bei Snapshots „für eine andere Version gemacht“',
    detail:
      'Bei Snapshot-Versionen von Minecraft wurde das Startseiten-Paket mit einem zu alten Paketformat ' +
      'erstellt, und Minecraft zeigte dazu einen Hinweis. Ab 1.0.20 wird auch bei Snapshots das passende ' +
      'Format gewählt.',
    state: 'fixed',
    since: '2026-09-24',
    fixedIn: '1.0.20'
  },
  {
    id: 'java-download-ohne-pruefsumme',
    title: 'Heruntergeladenes Java wurde ohne Prüfsumme übernommen',
    detail:
      'Wenn der Launcher Java selbst installiert, verglich er die Datei nur mit ihrer Größe, nicht mit ' +
      'der Prüfsumme, die Adoptium mitliefert. Eine unterwegs veränderte Java-Version wäre so ' +
      'unbemerkt bei jedem Spielstart ausgeführt worden. Ab 1.0.20 wird die Prüfsumme geprüft, und ' +
      'ohne passende Prüfsumme wird nichts installiert.',
    state: 'fixed',
    since: '2026-09-25',
    fixedIn: '1.0.20'
  },
  {
    id: 'modpack-vorschau-speicher',
    title: 'Eine präparierte Modpack-Datei konnte sehr viel Arbeitsspeicher belegen',
    detail:
      'Beim Öffnen einer .mrpack- oder CurseForge-Datei wurde deren Beschreibungsdatei ohne ' +
      'Größengrenze entpackt. Eine kleine, präparierte Datei konnte so schon in der Vorschau Hunderte ' +
      'Megabyte belegen, und Archive mit sehr vielen Dateien wurden ohne Obergrenze entpackt. Ab ' +
      '1.0.20 gelten auch dort feste Grenzen.',
    state: 'fixed',
    since: '2026-09-25',
    fixedIn: '1.0.20'
  },
  {
    id: 'startbefehle-ohne-bestaetigung',
    title: 'Eigene Startbefehle und Java-Pfade liefen ohne eigene Rückfrage',
    detail:
      'Ein Wrapper-Befehl, ein Befehl vor dem Start oder ein eigener Java-Pfad wurden ausgeführt, ' +
      'sobald sie in den Instanz-Einstellungen standen, der Java-Pfad schon beim Öffnen der ' +
      'Instanzseite. Von außen ließen sie sich nicht setzen, aber eine künftige Lücke in der ' +
      'Oberfläche hätte sie direkt nutzen können. Ab 1.0.20 fragt der Launcher in einem eigenen ' +
      'Fenster nach, bevor ein neuer oder geänderter Befehl zum ersten Mal läuft.',
    state: 'fixed',
    since: '2026-09-25',
    fixedIn: '1.0.20'
  },
  {
    id: 'dateinamen-versteckte-datenstroeme',
    title: 'Dateinamen mit Doppelpunkt konnten versteckte Daten an Mods anhängen',
    detail:
      'Ein Dateiname wie „mod.jar:etwas“, von einem Mod-Anbieter oder aus einem Modpack, wurde nicht ' +
      'abgelehnt. Windows legt dafür einen versteckten Datenstrom an der Datei an, der im Explorer ' +
      'nicht zu sehen ist. Ab 1.0.20 werden solche Namen abgelehnt.',
    state: 'fixed',
    since: '2026-09-25',
    platforms: ['Windows'],
    fixedIn: '1.0.20'
  },
  {
    id: 'mrpack-downloads-beliebige-server',
    title: 'Modrinth-Modpacks durften Dateien von beliebigen Servern laden',
    detail:
      'Eine .mrpack-Datei kann Download-Adressen für ihre Mods mitbringen. Der Launcher prüfte nicht, ' +
      'ob diese auf die von Modrinth erlaubten Server zeigen, und nahm auch unverschlüsselte Adressen ' +
      'an. Ab 1.0.20 gilt die Liste erlaubter Server aus der Modrinth-Spezifikation, und nur ' +
      'verschlüsselte Verbindungen.',
    state: 'fixed',
    since: '2026-09-25',
    fixedIn: '1.0.20'
  },
  {
    id: 'anmeldung-fehler-im-protokoll',
    title: 'Fehlerantworten der Microsoft-Anmeldung standen ungeschwärzt im Protokoll',
    detail:
      'Scheiterte die Anmeldung, schrieb der Launcher die Antwort des Servers in seine Protokolldatei, ' +
      'und darin kann die E-Mail-Adresse des Kontos stehen. In Fehlerberichten blieb außerdem ein Teil ' +
      'von Anmelde-Tokens stehen. Ab 1.0.20 wird beides geschwärzt.',
    state: 'fixed',
    since: '2026-09-25',
    fixedIn: '1.0.20'
  },
  {
    id: 'link-startet-ohne-rueckfrage',
    title: 'Ein Launch-Gabi-Link von einer Webseite startete eine Instanz ohne Rückfrage',
    detail:
      'Ein Link der Form launchgabi://launch/... startete die genannte Instanz direkt, sobald der ' +
      'Browser ihn weitergab. Ab 1.0.20 fragt der Launcher vorher nach, ob die Instanz wirklich ' +
      'gestartet werden soll. Eigene Desktop-Verknüpfungen starten weiter ohne Rückfrage.',
    state: 'fixed',
    since: '2026-09-25',
    fixedIn: '1.0.20'
  },
  {
    id: 'verknuepfung-reservierter-name',
    title: 'Eine Desktop-Verknüpfung für eine Instanz namens „CON“ oder ähnlich ließ sich nicht anlegen',
    detail:
      'Windows reserviert Namen wie CON, NUL oder COM1. Hieß eine Instanz so, scheiterte das Anlegen ' +
      'der Verknüpfung mit einer unverständlichen Meldung. Ab 1.0.20 bekommt die Verknüpfung dann ' +
      'einen abgewandelten Namen.',
    state: 'fixed',
    since: '2026-09-25',
    platforms: ['Windows'],
    fixedIn: '1.0.20'
  },
  {
    id: 'anmeldung-erneuern-verliert-token',
    title: 'Ein kurzer Verbindungsabbruch beim Erneuern der Anmeldung konnte ein Konto dauerhaft abmelden',
    detail:
      'Beim Erneuern der Anmeldung stellt der Launcher nacheinander Anfragen an Microsoft, Xbox und ' +
      'Minecraft. Scheiterte eine der späteren Anfragen, ging der gerade neu ausgestellte ' +
      'Microsoft-Schlüssel verloren, während der alte schon ungültig war. Beim nächsten Versuch musste ' +
      'man sich dann komplett neu anmelden, ohne erkennbaren Grund.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'quilt-findet-fabric-mods-nicht',
    title: 'Quilt-Instanzen fanden und installierten keine Mods, die nur für Fabric markiert sind',
    detail:
      'Quilt kann Fabric-Mods laden, und der Launcher zeigt solche Versionen auch als passend an. Die ' +
      'Suche filterte sie trotzdem heraus, „Neueste installieren“ meldete keine passende Version, und ' +
      'Updates für solche Mods wurden nie angezeigt.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'fenster-schliessen-bricht-start-ab',
    title: 'Das Fenster zu schließen, während ein Spiel noch vorbereitet wurde, brach den Start still ab',
    detail:
      'Solange ein Spiel noch Dateien oder Java lädt, läuft noch kein Spielprozess. Das Schließen des ' +
      'Fensters beendete in dieser Phase den ganzen Launcher, und der Start verschwand ohne Meldung.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'live-log-bleibt-nach-fehler-offen',
    title: 'Das Live-Log-Fenster blieb offen, wenn der Start schon vor dem Spiel scheiterte',
    detail:
      'Scheiterte ein Start, bevor Minecraft lief, etwa ohne ausgewähltes Konto oder wegen einer ' +
      'Kompatibilitätssperre, blieb das Live-Log-Fenster mit „Noch keine Ausgabe“ stehen und musste ' +
      'jedes Mal von Hand geschlossen werden.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'live-log-springt-nach-unten',
    title: 'Das Live-Log sprang beim Hochscrollen immer wieder nach unten',
    detail:
      'Solange das Spiel Ausgaben schrieb, zog jede neue Zeile die Ansicht ans Ende zurück. Ältere ' +
      'Zeilen, etwa eine Fehlermeldung beim Laden der Mods, ließen sich so kaum lesen.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanz-einstellungen-gehen-verloren',
    title: 'Ungespeicherte Instanz-Einstellungen gingen beim Wechsel des Reiters verloren',
    detail:
      'Wer in den Einstellungen einer Instanz etwas änderte und dann auf einen anderen Reiter ' +
      'wechselte, fand die Änderungen beim Zurückkommen nicht mehr vor. Eine Warnung gab es nicht.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'eigenes-bild-wird-zurueckgesetzt',
    title: 'Ein eigenes Instanzbild wurde beim nächsten Speichern wieder zurückgesetzt',
    detail:
      'Nach „Eigenes Bild“ überschrieb das nächste Speichern der Instanz-Einstellungen oder ' +
      '„Hintergrund entfernen“ das neue Bild wieder mit dem vorherigen Symbol.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'arbeitsspeicher-ueber-ram',
    title: 'Auf PCs mit wenig Arbeitsspeicher wurden mehr als vorhanden eingestellt',
    detail:
      'Auf einem Rechner mit weniger als 4 GB zeigte der Regler bei der Einrichtung und beim Erstellen ' +
      'einer Instanz einen passenden Wert an. Gespeichert wurden aber 4 GB, was den Start des Spiels ' +
      'scheitern lassen kann.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'mod-update-doppelt-startbar',
    title: 'In der Mod-Übersicht ließ sich ein laufendes Update ein zweites Mal starten',
    detail:
      'Wer schnell hintereinander bei zwei Mods auf „Update“ klickte, sah beim ersten Mod den ' +
      'Ladekreis verschwinden. Der Knopf war wieder klickbar, obwohl das Update noch lief, und ein ' +
      'zweiter Klick startete es parallel noch einmal.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'mod-update-gleicher-dateiname',
    title: 'Mods mit gleichbleibendem Dateinamen bekamen nie ein Update angezeigt',
    detail:
      'Manche Mods veröffentlichen neue Versionen unter demselben Dateinamen. Der Launcher hielt eine ' +
      'solche Version für die bereits installierte und bot das Update nie an.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'lokale-datei-nicht-entfernbar',
    title: 'Eine hinzugefügte Datei mit bestimmten Namen ließ sich nicht mehr entfernen',
    detail:
      'Über „Dateien hinzufügen“ ließen sich auf macOS und Linux Dateien wie „con.jar“ oder mit ' +
      'Leerzeichen am Ende übernehmen. Danach ließen sie sich weder deaktivieren noch entfernen, und ' +
      'die Größenanzeige der ganzen Instanz fiel aus.',
    state: 'fixed',
    since: '2026-09-26',
    platforms: ['macOS', 'Linux'],
    fixedIn: '1.0.20'
  },
  {
    id: 'shader-warnung-fehlt',
    title: 'Die Warnung „Shader ohne Shader-Mod“ fehlte bei manchen Moddateien',
    detail:
      'Enthielt der Name irgendeines Mods zufällig „iris“, „oculus“ oder „optifine“, ging der Launcher ' +
      'von einem Shader-Mod aus. Shaderpacks blieben dann wirkungslos, ohne dass die ' +
      'Kompatibilitätsprüfung darauf hinwies.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'jetzt-updaten-ohne-pruefung',
    title: '„Jetzt updaten“ vor dem Start übersprang danach die Kompatibilitätsprüfung',
    detail:
      'Nach dem Aktualisieren veralteter Mods über den Hinweis vor dem Spielstart startete das Spiel ' +
      'ohne erneute Prüfung. Machte ein Update zwei Mods unverträglich, gab es keine Warnung mehr.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'verknuepfung-doppelklick-fehler',
    title: 'Ein Doppelklick auf eine Desktop-Verknüpfung meldete einen Startfehler',
    detail:
      'Kam eine zweite Startanfrage an, während die erste noch lief, versuchte der Launcher die ' +
      'Instanz zweimal zu starten und zeigte „konnte nicht gestartet werden“, obwohl das Spiel normal ' +
      'startete.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'konten-still-verloren',
    title: 'Eine beschädigte Kontendatei löschte still alle gespeicherten Konten',
    detail:
      'Ließ sich die Datei mit den Konten oder Einstellungen nicht lesen, etwa nach einem ' +
      'Stromausfall, startete der Launcher ohne Hinweis leer und überschrieb die Datei beim nächsten ' +
      'Speichern. Eine Rettung war danach nicht mehr möglich.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'mrpack-export-ohne-sha512',
    title: 'Exportierte .mrpack-Dateien fehlte eine vorgeschriebene Prüfsumme',
    detail:
      'Das Modrinth-Format verlangt für jede Datei neben SHA-1 auch eine SHA-512-Prüfsumme. Der Export ' +
      'schrieb nur SHA-1, sodass andere Launcher oder Modrinth selbst den Pack ablehnen oder warnen ' +
      'konnten.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'java-auswahl-zeigt-automatisch',
    title: 'Eine fest gewählte, inzwischen fehlende Java-Version wurde als „Automatisch“ angezeigt',
    detail:
      'Wurde die in einer Instanz fest eingestellte Java-Installation entfernt oder verschoben, zeigte ' +
      'die Auswahl „Automatisch verwalten“, obwohl der alte Pfad weiter galt und der Start daran ' +
      'scheiterte.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'einstellung-nicht-gespeichert-angezeigt',
    title: 'Eine nicht gespeicherte Einstellung blieb in der Oberfläche stehen',
    detail:
      'Scheiterte das Speichern einer Einstellung mit Schieberegler, zum Beispiel wegen einer ' +
      'gesperrten Datei, verschwand die Fehlermeldung wieder, der Regler zeigte aber weiter den neuen ' +
      'Wert.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'installieren-link-oeffnet-mod-nicht',
    title: '„Mit Launch Gabi installieren“ öffnete nicht den gewählten Mod',
    detail:
      'Ein Installations-Link von einer Mod-Seite führte nur zur allgemeinen Suche. Welcher Mod ' +
      'gemeint war, ging verloren, und man musste ihn selbst suchen.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'sortierung-nach-mehr-laden',
    title: 'Die Sortierung der Suche stimmte nach „Mehr laden“ nicht mehr',
    detail:
      'Mit Modrinth und CurseForge gleichzeitig wurden neu geladene Ergebnisse nur untereinander ' +
      'sortiert und unten angehängt. Ein neuerer oder beliebterer Eintrag konnte so unter älteren ' +
      'stehen.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'update-installiert-beta',
    title: 'Ein automatisches Update konnte eine Beta statt einer stabilen Version wählen',
    detail:
      'Gab es für die genaue Minecraft-Version keine passende Mod-Version, nahm der Launcher die ' +
      'neueste aus derselben Versionsreihe, auch wenn das eine Beta oder Alpha war und eine stabile ' +
      'Version daneben lag.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'forge-gleichzeitig-pruefsummenfehler',
    title: 'Zwei gleichzeitig erstellte Forge-Instanzen konnten einen falschen Prüfsummenfehler melden',
    detail:
      'Wurden zwei Instanzen mit demselben Forge- oder NeoForge-Build kurz nacheinander angelegt, ' +
      'liefen beide Installationen gleichzeitig in dieselben Dateien. Eine davon konnte „fehlerhaft ' +
      'geschrieben“ melden oder eine Datei beschädigt zurücklassen.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'quilt-aeltere-beta',
    title: 'Für neue Minecraft-Versionen konnte Quilt eine ältere Beta vorschlagen',
    detail:
      'Solange es für eine Minecraft-Version nur Beta-Builds von Quilt oder Fabric gab, wurden diese ' +
      'nicht nach ihrer Nummer sortiert. Vorgeschlagen wurde dann unter Umständen eine ältere statt ' +
      'der neuesten Beta.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'aufnahme-stoppt-nicht',
    title: 'Eine Aufnahme lief nach dem Spielende weiter, wenn der Launcher zwischendurch neu gestartet wurde',
    detail:
      'Lief ein Spiel über einen Neustart des Launchers weiter und wurde im Vollbild aufgenommen, ' +
      'bemerkte der Launcher das Spielende nicht. Die Aufnahme filmte den leeren Desktop bis zur ' +
      'eingestellten Höchstdauer weiter.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'aufnahme-beim-beenden-unvollstaendig',
    title: 'Eine gerade beendete Aufnahme konnte beim Schließen des Launchers unvollständig bleiben',
    detail:
      'Wer direkt nach dem Stoppen einer Aufnahme den Launcher beendete, konnte die letzten Sekunden ' +
      'oder die Längenangabe verlieren, ohne Hinweis auf eine unvollständige Datei.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'aufnahme-fremdes-fenster',
    title: 'Die Aufnahme konnte ein anderes Fenster mit „Minecraft“ im Titel filmen',
    detail:
      'Gesucht wurde einfach ein Fenster, in dessen Titel „Minecraft“ vorkommt. Ein Browser-Tab oder ' +
      'Video mit diesem Wort konnte so statt des Spiels aufgenommen werden.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'abbrechen-haengt-bei-assets',
    title: 'Abbrechen konnte beim Laden der Asset-Liste minutenlang hängen',
    detail:
      'Die Liste der Spielressourcen wurde als einzige Datei ohne Abbruchmöglichkeit geladen. Bei ' +
      'langsamer Verbindung reagierte „Abbrechen“ dort erst nach mehreren Minuten.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'downloads-ignorieren-wartezeit',
    title: 'Große Installationen konnten bei überlasteten Servern unnötig scheitern',
    detail:
      'Bittet ein Server darum, eine bestimmte Zeit zu warten, hielt sich der Launcher bei ' +
      'Dateidownloads nicht daran und versuchte es zu schnell erneut. So konnten alle Versuche ' +
      'scheitern und „Download fehlgeschlagen“ melden.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'update-neustart-ohne-hinweis',
    title: 'Ein bereits geladenes Update konnte den Launcher ohne sichtbaren Hinweis neu starten',
    detail:
      'War ein Update schon heruntergeladen, konnte es direkt nach dem Start installiert werden, bevor ' +
      'die Oberfläche bereit war. Der Hinweis „startet gleich neu“ ging dann verloren, und das Fenster ' +
      'verschwand kurz ohne Erklärung.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-waehrend-reparatur',
    title: 'Eine Sicherung konnte halb geschriebene Mods enthalten',
    detail:
      'Eine Sicherung ließ sich anlegen, während eine Reparatur oder ein Mod-Update gerade Dateien ' +
      'schrieb. Sie konnte dann eine unvollständige Mod-Datei enthalten, die beim Wiederherstellen ' +
      'Probleme macht.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'verknuepfung-langer-name',
    title: 'Verknüpfungen für Instanzen mit sehr langem Namen ließen sich nicht anlegen',
    detail:
      'Ein sehr langer Instanzname, etwa aus einem Modpack, wurde ungekürzt als Dateiname verwendet. ' +
      'Windows lehnte das ab, und die Meldung nannte den Grund nicht.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'ordnerimport-abgebrochen-unvollstaendig',
    title: 'Ein abgebrochener Ordnerimport hinterließ eine scheinbar fertige Instanz',
    detail:
      'Wurde der Import eines Instanzordners abgebrochen, blieb die Instanz mit den bis dahin ' +
      'kopierten Dateien stehen und sah aus wie eine normale Instanz. Welten oder Mods konnten darin ' +
      'unvollständig sein.',
    state: 'fixed',
    since: '2026-09-26',
    fixedIn: '1.0.20'
  },
  {
    id: 'meldung-hinzufuegen-ohne-umlaut',
    title: 'Eine Fehlermeldung schrieb „hinzufuegen“ ohne Umlaut',
    detail:
      'Wer bei laufendem Spiel Dateien zu einer Instanz hinzufügen wollte, bekam die Meldung „Dateien ' +
      'hinzufuegen ist nicht möglich …“ mit falsch geschriebenem Wort.',
    state: 'fixed',
    since: '2026-09-27',
    fixedIn: '1.0.20'
  },
  {
    id: 'changelog-farben-fehlen',
    title: 'Datum und Kurzbeschreibung im Änderungsverlauf waren nicht abgesetzt',
    detail:
      'Im Änderungsverlauf, bei Screenshots ohne Vorschau und in aufgeklappten Fehlerberichten sollten ' +
      'Datum und Nebentexte gedämpft erscheinen. Die dafür vorgesehenen Farben waren nirgends ' +
      'festgelegt, der Text erschien deshalb in der normalen Farbe.',
    state: 'fixed',
    since: '2026-09-27',
    fixedIn: '1.0.20'
  },
  {
    id: 'suche-tooltip-fehlt',
    title: 'Der Hinweis „Strg K“ am Suchknopf der Titelleiste erschien nie',
    detail:
      'Der Suchknopf oben im Fenster sollte beim Darüberfahren die Tastenkombination zeigen. Der ' +
      'Hinweis war zwar hinterlegt, wurde aber nie angezeigt.',
    state: 'fixed',
    since: '2026-09-27',
    fixedIn: '1.0.20'
  },
  {
    id: 'mod-entfernen-ohne-rueckfrage',
    title: 'Ein Mod ließ sich mit einem Fehlklick ohne Rückfrage löschen',
    detail:
      'Der Papierkorb neben dem An/Aus-Schalter eines Mods löschte die Datei sofort und endgültig, ' +
      'ohne Nachfrage. Bei langen Listen führte ein Fehlklick so zum Verlust des Mods.',
    state: 'fixed',
    since: '2026-09-27',
    fixedIn: '1.0.20'
  },
  {
    id: 'datenordner-wechsel-ohne-warnung',
    title: 'Das Ändern des Datenordners wirkte, als seien alle Instanzen verschwunden',
    detail:
      'Nach „Datenordner ändern“ zeigte der Launcher sofort den neuen, leeren Ordner. Dass die ' +
      'vorhandenen Instanzen nicht mit umgezogen werden, stand erst danach in einer kurz sichtbaren ' +
      'Meldung.',
    state: 'fixed',
    since: '2026-09-27',
    fixedIn: '1.0.20'
  },
  {
    id: 'fehlermeldung-technischer-vorspann',
    title: 'Fehlermeldungen begannen mit einem englischen technischen Vorspann',
    detail:
      'Viele Fehlermeldungen des Launchers fingen mit „Error invoking remote method …“ an, bevor ' +
      'der eigentliche Text kam. Außerdem erschien beim Abbrechen einer Microsoft-Anmeldung eine ' +
      'Fehlermeldung, obwohl nur abgebrochen wurde.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'versionswahl-schaltet-mod-ein',
    title: 'Eine andere Version zu wählen schaltete einen ausgeschalteten Mod wieder ein',
    detail:
      'Wählte man über „Version wählen…“ eine andere Version eines ausgeschalteten Mods, war er danach ' +
      'wieder eingeschaltet und wurde beim nächsten Start geladen, ohne Hinweis.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-abbrechen-wirkungslos',
    title: '„Abbrechen“ beim Erstellen einer Sicherung hatte keine Wirkung',
    detail:
      'Eine laufende Sicherung ließ sich nicht abbrechen. Sie lief bis zum Ende weiter und meldete ' +
      'sich danach als fertig.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'import-abbrechen-spaet-wirkungslos',
    title: 'Ein Import ließ sich nach dem Herunterladen nicht mehr abbrechen',
    detail:
      'Beim Import eines Modpacks oder Ordners wirkte „Abbrechen“ nur, solange noch heruntergeladen ' +
      'oder kopiert wurde. Danach lief der Import weiter und endete als abgeschlossen.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-gesperrte-datei',
    title: 'Eine während der Sicherung gesperrte Weltdatei brach die Sicherung mit einer Systemmeldung ab',
    detail:
      'Speicherte Minecraft eine Welt genau während einer Sicherung, konnte die Sicherung mit einer ' +
      'englischen Systemmeldung abbrechen, in der der vollständige Dateipfad samt Windows-Benutzername ' +
      'stand.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanz-einstellungen-verlust-navigation',
    title: 'Ungespeicherte Instanz-Einstellungen gingen beim Verlassen der Seite ohne Rückfrage verloren',
    detail:
      'Wer Einstellungen einer Instanz änderte und dann über „Alle Instanzen“ oder die Seitenleiste ' +
      'woandershin ging, verlor die Änderungen ohne Warnung.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'fenster-bleibt-minimiert',
    title: 'Nach dem Spielende blieb der Launcher minimiert',
    detail:
      'Stand das Verhalten beim Spielstart auf „Launcher minimieren“, kam das Fenster nach dem Ende ' +
      'des Spiels nicht wieder hervor, sondern blieb in der Taskleiste.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'assistent-loader-version-zurueckgesetzt',
    title: 'Im Erstellungs-Assistenten wurde eine selbst gewählte Loader-Version zurückgesetzt',
    detail:
      'Nach „Erneut versuchen“ bei den Loadern sprang die Auswahl der Loader-Version still auf die ' +
      'empfohlene zurück. Die Instanz wurde dann mit einer anderen Version angelegt als gewählt.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'export-ohne-datapacks',
    title: 'Der .mrpack-Export ließ Data Packs still weg',
    detail:
      'Beim Export einer Instanz als Modpack wurden installierte Data Packs nicht mitgenommen und es ' +
      'gab keinen Hinweis darauf.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'schalter-ohne-fehlermeldung',
    title: 'Der An/Aus-Schalter eines Mods und „Java neu suchen“ zeigten keine Fehler',
    detail:
      'Schlug das Ein- oder Ausschalten eines Mods über den Schalter in der Liste fehl, oder die ' +
      'Java-Suche in den Instanz-Einstellungen, passierte sichtbar einfach nichts.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'account-teilweise-beschaedigt',
    title: 'Ein teilweise beschädigter Account verschwand ohne Hinweis',
    detail:
      'Fehlten in der Kontendatei bei einem Eintrag einzelne Angaben, wurde dieser Account beim Start ' +
      'still aussortiert.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'abbrechen-in-wartezeit',
    title: 'Abbrechen reagierte zwischen zwei Download-Versuchen bis zu 30 Sekunden nicht',
    detail:
      'Wartete der Launcher nach einem fehlgeschlagenen Download auf den nächsten Versuch, wirkte ' +
      '„Abbrechen“ erst nach Ende dieser Wartezeit.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'reparatur-waehrend-start',
    title: 'Eine Reparatur konnte Dateien austauschen, während eine andere Instanz mit derselben Version startete',
    detail:
      'Startete eine zweite Instanz mit derselben Minecraft-Version, während die Reparatur schon lief, ' +
      'konnte die Reparatur gemeinsam genutzte Spieldateien ersetzen und den Start stören.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'snapshots-2021-java',
    title: 'Snapshots aus dem Herbst 2021 bekamen Java 16 statt 17',
    detail:
      'Für Snapshots auf dem Weg zu Minecraft 1.18 wählte der Launcher Java 16, wenn Mojang keine ' +
      'Java-Version angab. Diese Versionen brauchen Java 17.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'gruppen-gross-klein',
    title: 'Gruppen mit unterschiedlicher Groß- und Kleinschreibung wurden getrennt angezeigt',
    detail:
      'Hießen zwei Instanzen „Modded“ und „modded“, erschienen sie in zwei getrennten Gruppen statt in ' +
      'einer.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'alte-versionen-leerzeichen-pfad',
    title: 'Minecraft bis 1.12.2 startete nicht, wenn der Datenordner ein Leerzeichen enthielt',
    detail:
      'Bei alten Versionen, auch Forge-Modpacks für 1.7.10 oder 1.12.2, wurde ein Ordnerpfad mit ' +
      'Leerzeichen in mehrere Startargumente zerlegt. Das trifft schon den Standardordner, wenn der ' +
      'Windows-Benutzername ein Leerzeichen hat.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'startverhalten-global-wirkungslos',
    title: 'Das globale Verhalten beim Spielstart wirkte nicht auf bestehende Instanzen',
    detail:
      'Jede Instanz übernahm die Einstellung beim Anlegen fest. Eine spätere Änderung unter ' +
      'Einstellungen erreichte deshalb nur neu angelegte Instanzen. Instanzen folgen jetzt der ' +
      'globalen Einstellung, bis man bei ihnen selbst etwas anderes wählt.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'duplizieren-halbe-kopie',
    title: 'Ein fehlgeschlagenes Duplizieren ließ eine unsichtbare halbe Kopie zurück',
    detail:
      'Brach das Duplizieren einer Instanz ab, etwa weil der Speicher voll war, blieb der angefangene ' +
      'Ordner liegen. Im Launcher war er nicht zu sehen und belegte trotzdem Speicherplatz.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'export-abbrechen-wirkungslos',
    title: '„Abbrechen“ beim Export als Modpack hatte keine Wirkung',
    detail:
      'Ein laufender Export ließ sich nicht abbrechen. Er lief bis zum Ende weiter.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'sicherung-fehlertext-pfad',
    title: 'Einige Fehlermeldungen bei Sicherungen zeigten den vollständigen Dateipfad',
    detail:
      'Scheiterte das Eintragen einer Sicherung oder eine Wiederherstellung an einer gesperrten Datei, ' +
      'stand in der Meldung eine englische Systemmeldung samt vollständigem Pfad und ' +
      'Windows-Benutzername.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'instanzdatei-beschaedigt',
    title: 'Eine beschädigte Instanzdatei machte die Instanz unbrauchbar oder wurde still überschrieben',
    detail:
      'War die Datei instance.json einer Instanz beschädigt, ließ sich deren Seite je nach Schaden ' +
      'nicht mehr öffnen, das Spielende wurde nicht erkannt, oder die Datei wurde ohne Hinweis durch ' +
      'eine leere ersetzt. Eine unlesbare Datei wird jetzt mit Hinweis beiseitegelegt.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'knoepfe-ohne-fehlermeldung-2',
    title: 'Einige Knöpfe zeigten bei einem Fehler keine Meldung',
    detail:
      'Eigenes Icon, Hintergrundbild, Hintergrund entfernen, Einstellungen zurücksetzen, Datenordner ' +
      'ändern und das Auswählen eines Accounts taten bei einem Fehler sichtbar einfach nichts.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'dialog-tab-taste',
    title: 'Mit der Tab-Taste kam man aus offenen Dialogen heraus',
    detail:
      'In jedem Dialog sprang die Tab-Taste nach dem letzten Element auf die Seite dahinter, wo sich ' +
      'Knöpfe dann bedienen ließen, obwohl der Dialog sie verdeckte.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'mod-entfernen-waehrend-versionswechsel',
    title: 'Ein während eines Versionswechsels entfernter Mod konnte zurückkommen',
    detail:
      'Wurde ein Mod entfernt oder umgeschaltet, während für ihn gerade „Version wählen“ lief und die ' +
      'alte Datei kurz gesperrt war, war er danach wieder da oder hinterließ eine nicht erfasste ' +
      'Datei.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'abhaengigkeit-doppelt-anderer-anbieter',
    title: 'Eine Abhängigkeit wurde doppelt installiert, wenn sie vom anderen Anbieter stammte',
    detail:
      'War eine benötigte Bibliothek wie die Fabric API schon von Modrinth installiert, holte ein ' +
      'CurseForge-Mod sie noch einmal von CurseForge. Mit zwei Kopien startet das Spiel in der Regel ' +
      'nicht.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'update-ohne-neue-abhaengigkeit',
    title: 'Ein Mod-Update installierte neu benötigte Abhängigkeiten nicht',
    detail:
      'Brauchte die neue Version eines Mods eine zusätzliche Bibliothek, wurde nur die Mod-Datei ' +
      'ersetzt. Das Spiel startete danach unter Umständen nicht, ohne erkennbaren Grund.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'client-id-alte-ersetzt',
    title: 'Eine von Hand eingetragene alte Microsoft-Client-ID wurde still ersetzt',
    detail:
      'Trug man unter Einstellungen, Accounts die Client-ID des offiziellen Minecraft Launchers ein, ' +
      'speicherte der Launcher stattdessen seine eigene, ohne Hinweis.',
    state: 'fixed',
    since: '2026-09-28',
    fixedIn: '1.0.20'
  },
  {
    id: 'java-rest-abgebrochene-installation',
    title: 'Reste einer abgebrochenen Java-Installation blieben liegen und konnten als Java angeboten werden',
    detail:
      'Brach das Herunterladen von Java ab, blieb ein halb entpackter Ordner zurück, bis irgendwann ' +
      'wieder Java installiert wurde. Bis dahin probierte die Java-Suche ihn jedes Mal aus, und ein ' +
      'fast fertiger Rest konnte in der Auswahl auftauchen und später unter einer Instanz ' +
      'verschwinden.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.20'
  },
  {
    id: 'seitensprache-englisch-deutsch',
    title: 'Auf Englisch meldete der Launcher dem System weiter Deutsch als Sprache',
    detail:
      'Nach dem Wechsel auf Englisch blieb die Sprachangabe der Oberfläche auf Deutsch. ' +
      'Bildschirmleser lasen den englischen Text deshalb mit deutscher Aussprache vor.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'neustart-startet-instanz-erneut',
    title: 'Ein Neustart aus den Einstellungen startete eine Instanz erneut',
    detail:
      'Wurde der Launcher über die Desktop-Verknüpfung einer Instanz geöffnet, übernahm der Neustart ' +
      'nach einem Sprachwechsel diesen Aufruf und startete die Instanz noch einmal, ohne Rückfrage.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'datapack-geloeschte-welt',
    title: 'Eine gelöschte Welt tauchte durch ein Data Pack als leere Welt wieder auf',
    detail:
      'War einer Welt ein Data Pack zugeordnet und wurde die Welt im Explorer gelöscht, legte der ' +
      'Launcher beim Ein- oder Ausschalten, Aktualisieren oder Versionswechsel des Data Packs ihren ' +
      'Ordner neu an. Die leere Welt erschien danach in der Liste und ließ sich im Launcher nicht ' +
      'entfernen.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'sicherung-zeitstempel',
    title: 'Nach dem Wiederherstellen einer Sicherung stimmten „Zuletzt gespielt“ und die Reihenfolge der Screenshots nicht mehr',
    detail:
      'Sicherungen speicherten für jede Datei den Zeitpunkt der Sicherung statt ihres echten ' +
      'Änderungsdatums, und beim Wiederherstellen bekam jede Datei den aktuellen Zeitpunkt. Welten ' +
      'wirkten danach alle gerade gespielt, und Screenshots standen in zufälliger Reihenfolge.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'anmeldung-abgelaufen-rohtext',
    title: 'Eine abgelaufene Microsoft-Anmeldung zeigte eine englische Fehlermeldung von Microsoft',
    detail:
      'Lief die Anmeldung eines Accounts ab, etwa nach 90 Tagen ohne Nutzung oder nach einer ' +
      'Passwortänderung, erschien beim Spielstart ein langer englischer Text von Microsoft statt des ' +
      'Hinweises, sich neu anzumelden.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'anmeldung-netzwerk-abbruch',
    title: 'Ein kurzer Netzwerkaussetzer brach die Microsoft-Anmeldung ab',
    detail:
      'Fiel die Verbindung während der Anmeldung für einen Moment aus, zum Beispiel beim WLAN-Wechsel, ' +
      'brach der ganze Vorgang mit einer technischen Meldung ab, obwohl der Anmeldecode noch gültig ' +
      'war.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'account-sitzung-abgelaufen-falsch',
    title: '„Sitzung abgelaufen“ stand auch an Accounts, die einwandfrei funktionierten',
    detail:
      'Die Account-Liste zeigte diesen Hinweis an jedem Microsoft-Account, mit dem seit etwa einem Tag ' +
      'kein Spiel gestartet wurde. Die Anmeldung erneuert sich in diesem Fall aber beim nächsten Start ' +
      'von selbst.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'screenshots-tab-leer',
    title: 'Der Screenshot-Bereich blieb manchmal leer',
    detail:
      'Wurde ein Screenshot gerade geschrieben oder von einem Virenscanner kurz gesperrt, während man ' +
      'den Bereich öffnete, zeigte er gar keine Screenshots an, obwohl sie vorhanden waren.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'java-32bit-gewaehlt',
    title: 'Ein vorhandenes 32-Bit-Java wurde genommen statt ein passendes zu installieren',
    detail:
      'War die einzige passende Java-Installation eine 32-Bit-Version, verwendete der Launcher sie ' +
      'auch bei automatischer Java-Verwaltung. Mit mehr als etwa 1,5 GB Arbeitsspeicher startete das ' +
      'Spiel dann nicht.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'java-pfad-fehlt-ohne-hinweis',
    title: 'Ein fest eingestellter Java-Pfad, den es nicht mehr gab, wurde ohne Hinweis ersetzt',
    detail:
      'Wurde das in einer Instanz fest eingestellte Java deinstalliert oder verschoben, startete der ' +
      'Launcher still mit einem anderen Java. Ein daraus folgender Fehler ließ sich so kaum auf die ' +
      'Ursache zurückführen.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'update-waehrend-aufgabe',
    title: 'Ein Launcher-Update konnte laufende Downloads und Aufgaben abbrechen',
    detail:
      'Das Einspielen eines Updates wartete nur auf laufende Spiele, nicht auf Downloads, Importe oder ' +
      'Sicherungen. Diese brachen dann ohne Hinweis ab und mussten neu gestartet werden.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'update-fehler-rohtext',
    title: 'Eine fehlgeschlagene Update-Prüfung zeigte eine technische Meldung',
    detail:
      'Unter Einstellungen, Updates stand bei einer fehlgeschlagenen Prüfung der rohe, meist englische ' +
      'Fehlertext, etwa zu einer fehlenden Internetverbindung.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'neoforge-neue-versionen',
    title: 'NeoForge war für Minecraft 26.1 und neuer nicht wählbar',
    detail:
      'Seit Minecraft seine Versionen nach Jahreszahlen benennt, fand der Launcher für 26.1, 26.2 und ' +
      '26.3 keine NeoForge-Versionen und zeigte NeoForge als nicht verfügbar an, obwohl es sie gibt. ' +
      'Vorabversionen von NeoForge galten außerdem als stabil.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'curseforge-shader-nach-loader',
    title: 'Shader, Resourcepacks und Data Packs von CurseForge wurden nach dem Mod-Loader gefiltert',
    detail:
      'Bei der Suche mit eingeschaltetem Versionsfilter schränkte der Launcher auch Shader, ' +
      'Resourcepacks und Data Packs von CurseForge auf den Loader der Instanz ein. Diese Inhalte ' +
      'haben keinen Loader, deshalb fehlten die CurseForge-Treffer weitgehend.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'update-1020-instanz-startverhalten',
    title: 'Das Update auf 1.0.20 setzte ein bewusst gewähltes „Launcher offen lassen“ bei Instanzen zurück',
    detail:
      'Beim ersten Start von 1.0.20 wurde jede Instanz mit „Launcher offen lassen“ auf „Wie in den ' +
      'Einstellungen“ umgestellt, auch wenn das bei ihr absichtlich so eingestellt war. Wer das ' +
      'betrifft, stellt es in den Einstellungen der Instanz neu ein. Ab der nächsten Version bleiben ' +
      'solche bewussten Einstellungen beim Umstieg erhalten.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'zahlen-punkt-statt-komma',
    title: 'Download-Fortschritte zeigten Zahlen mit Punkt statt Komma',
    detail:
      'Beim Herunterladen von Spieldateien, Java und Modpacks sowie in der Meldung nach einer Aufnahme ' +
      'standen Größen auf Deutsch als 150.3 MB statt 150,3 MB.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'vorab-pruefung-haengt',
    title: 'Die Prüfung vor dem Start blieb nach einem Fehler dauerhaft auf „Wird geladen“',
    detail:
      'Schlug die Prüfung auf der Instanzseite einmal fehl, etwa durch einen kurzen Netzwerkaussetzer, ' +
      'zeigte der Bereich „Vor dem Start“ danach für immer „Wird geladen“, und die Mod-Kompatibilität ' +
      'verschwand ganz. Dass man neu prüfen muss, war nirgends zu sehen.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'zuletzt-gespielt-neue-instanz',
    title: 'Eine noch nie gespielte Instanz hieß auf der Startseite „Zuletzt gespielt“',
    detail:
      'Nach dem Anlegen der ersten Instanz stand auf der Startseite „Zuletzt gespielt“ darüber und ' +
      'direkt darunter „Zuletzt gespielt: nie“.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'log-leeren-kommt-zurueck',
    title: '„Leeren“ im Log einer Instanz hielt nicht',
    detail:
      'Nach „Leeren“ im Log-Tab kamen alle alten Zeilen zurück, sobald man einen anderen Tab öffnete ' +
      'und wieder zum Log wechselte.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'loeschen-reparieren-erst-nach-bestaetigung-abgelehnt',
    title: 'Löschen und Reparieren einer beschäftigten Instanz scheiterten erst nach der Rückfrage',
    detail:
      'Während eine Instanz startete, eingerichtet wurde oder Mods bekam, ließen sich „Löschen“ und ' +
      '„Reparieren“ trotzdem anklicken und bestätigen. Erst danach kam die Meldung, dass es gerade ' +
      'nicht geht. „Duplizieren“ war in derselben Lage schon ausgegraut.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'duplizieren-falsche-meldung',
    title: 'Ein zweiter Klick auf „Duplizieren“ meldete, an den Mods werde gearbeitet',
    detail:
      'Lief das Duplizieren einer Instanz noch, antwortete ein weiterer Versuch mit dem Hinweis, an ' +
      'den Mods werde gerade gearbeitet, statt zu sagen, dass die Instanz gerade kopiert wird.',
    state: 'fixed',
    since: '2026-09-29',
    fixedIn: '1.0.21'
  },
  {
    id: 'datei-gesperrt-beiseite',
    title: 'Eine kurz gesperrte Instanz-, Einstellungs- oder Account-Datei wurde als beschädigt beiseitegelegt',
    detail:
      'Hielt beim Start ein Virenscanner oder ein Cloud-Dienst eine dieser Dateien kurz fest, legte ' +
      'der Launcher sie beiseite, als wäre sie kaputt. Eine Instanz erschien dann als leere ' +
      '„Unbenannt“-Instanz ohne Mods und Spielzeit, Einstellungen oder Accounts fehlten.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'spielende-gesperrte-datei',
    title: 'Nach dem Spielende kam der Launcher manchmal nicht zurück',
    detail:
      'Konnte die Spielzeit beim Beenden von Minecraft nicht gespeichert werden, weil die Instanzdatei ' +
      'gerade gesperrt war, brach der Rest ab: Der Zustand blieb auf „läuft“, und ein ausgeblendeter ' +
      'Launcher kam nicht wieder hervor.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'spielzeit-nach-neustart',
    title: 'Spielzeit über einen Launcher-Neustart hinweg wurde nicht gezählt',
    detail:
      'Lief Minecraft weiter, während der Launcher neu gestartet wurde, zum Beispiel für ein Update, ' +
      'wurde diese Spielsitzung nie in die Spielzeit und „Zuletzt gespielt“ übernommen.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'bilder-bleiben-liegen',
    title: 'Alte Instanz-Bilder blieben auf der Festplatte liegen',
    detail:
      'Jedes neue eigene Icon oder Hintergrundbild einer Instanz legte eine weitere Datei an, alte ' +
      'wurden nie gelöscht, auch nicht beim Entfernen des Hintergrunds. Beim Duplizieren wurden sie ' +
      'alle mitkopiert.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'datenordner-waehrend-einrichtung',
    title: 'Der Datenordner ließ sich wechseln, während eine neue Instanz noch eingerichtet wurde',
    detail:
      'Wurde der Datenordner geändert, solange eine gerade angelegte Instanz noch lud, verschwand ' +
      'diese Instanz ohne Hinweis, und ihre halb geladenen Dateien blieben im alten Ordner.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'abhaengigkeit-falscher-ordner',
    title: 'Abhängigkeiten von Resourcepacks und Shadern landeten im falschen Ordner',
    detail:
      'Brauchte ein Resourcepack oder Shader einen Mod, wurde dieser Mod ebenfalls als Resourcepack ' +
      'oder Shader installiert. Er lag dann im falschen Ordner, wirkte nicht, und keine Prüfung ' +
      'bemerkte es.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'umbenannte-datei-verliert-infos',
    title: 'Eine im Explorer umbenannte Mod-Datei verlor ihre Herkunft',
    detail:
      'Wurde eine Mod- oder Pack-Datei von Hand umbenannt, erkannte der Launcher sie nur noch als ' +
      'lokale Datei ohne Herkunft, Updates fanden sich nicht mehr. Bei Data Packs blieben alte Kopien ' +
      'in den Welten liegen.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'launcher-versteckt-altes-spiel',
    title: 'Der Launcher blieb versteckt, wenn noch ein Spiel aus einer früheren Sitzung lief',
    detail:
      'Lief noch ein Spiel von vor einem Launcher-Neustart, kam der ausgeblendete Launcher nach dem ' +
      'Ende eines anderen Spiels nicht zurück, auch nicht, als das alte Spiel später endete.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'log-beenden-vor-start',
    title: '„Beenden“ im Log-Fenster wirkte vor dem Spielstart nicht',
    detail:
      'Während der Vorbereitung, also beim Herunterladen, Java-Installieren oder Entpacken, zeigte das ' +
      'Log-Fenster den Knopf „Beenden“, ein Klick tat aber nichts.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'log-zustand-leer',
    title: 'Das Zustandsschild im Log-Fenster blieb manchmal leer',
    detail:
      'Startete eine Instanz schneller, als das Log-Fenster aufging, fehlte oben der Zustand wie ' +
      '„Läuft“ für die ganze Sitzung.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'absturz-code-null',
    title: 'Im Spielverlauf stand „Absturz (Code null)“',
    detail:
      'Wurde Minecraft auf macOS oder Linux vom System beendet, zeigte der Verlauf „Code null“ statt ' +
      'eines verständlichen Hinweises.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'curseforge-import-ohne-herkunft',
    title: 'Mods aus importierten CurseForge-Modpacks galten als lokale Dateien',
    detail:
      'Nach dem Import eines CurseForge-Modpacks waren alle Mods ohne Verbindung zu CurseForge. ' +
      'Updates und die Kompatibilitätsprüfung griffen für sie nie.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'export-fehlende-ordner',
    title: 'Der Export als Modpack ließ Ordner wie kubejs oder defaultconfigs weg',
    detail:
      'Beim Export einer Instanz als Modpack kamen nur config und die Inhaltsordner mit. Skripte, ' +
      'Standardeinstellungen und ähnliche Ordner, die viele Modpacks brauchen, fehlten im exportierten ' +
      'Paket.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'aufnahme-erscheint-nicht',
    title: 'Eine fertige Aufnahme erschien nicht im geöffneten Aufnahmen-Tab',
    detail:
      'Lief eine Aufnahme schon, als man den Tab öffnete, tauchte sie nach dem Ende dort nicht auf, ' +
      'bis man den Tab neu öffnete.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'bestaetigung-bleibt-offen',
    title: 'Bestätigungsfenster blieben nach einem Fehler offen',
    detail:
      'Schlug das Löschen einer Instanz oder das Wiederherstellen oder Löschen einer Sicherung fehl, ' +
      'blieb das Fenster mit der Rückfrage stehen und musste von Hand geschlossen werden.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'automatisch-sichern-wirkungslos',
    title: '„Automatisch sichern“ legte keine Sicherungen an',
    detail:
      'Der Schalter in den Einstellungen versprach regelmäßige Sicherungen der Welten, es wurde aber ' +
      'nie eine angelegt. Wer sich darauf verlassen hat, hatte keine Sicherung.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'sicherungsliste-ueberschrieben',
    title: 'Eine beschädigte Sicherungsliste wurde still überschrieben',
    detail:
      'War die Liste der Sicherungen einer Instanz beschädigt, überschrieb die nächste Sicherung sie ' +
      'ohne Hinweis. Alle älteren Sicherungen waren danach im Launcher nicht mehr erreichbar.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'update-sicherungen-unbegrenzt',
    title: 'Sicherungen vor Mod-Updates wurden nie aufgeräumt',
    detail:
      'Vor jedem „Alle aktualisieren“ entstand eine Sicherung der Welten, die nie gelöscht wurde. Mit ' +
      'der Zeit belegten sie ohne Grenze Speicherplatz.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'dateien-oeffnen-haertung',
    title: 'Die Sperre gegen das Öffnen fremder Programme hing am änderbaren Datenordner',
    detail:
      'Der Launcher öffnet nur Dateien aus seinen eigenen Ordnern. Diese Grenze ließ sich über die ' +
      'Einstellung des Datenordners verschieben. Ausnutzbar war das nur, wenn in der Oberfläche schon ' +
      'fremder Code lief. Programme und Skripte werden jetzt grundsätzlich nicht mehr geöffnet.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'java-unter-spiel-geloescht',
    title: 'Eine Java-Neuinstallation konnte ein laufendes Spiel abstürzen lassen',
    detail:
      'Wurde ein vom Launcher verwaltetes Java neu installiert, während ein Spiel damit lief, löschte ' +
      'der Launcher den alten Ordner sofort. Minecraft konnte dann mitten in der Sitzung abstürzen.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'arbeitsspeicher-ueber-maximum',
    title: 'Die Instanz-Einstellungen konnten mehr Arbeitsspeicher speichern als vorhanden',
    detail:
      'Stand bei einer Instanz mehr Arbeitsspeicher als der Rechner hat, etwa nach einem Import, ' +
      'zeigte der Regler das Maximum, gespeichert wurde aber der alte zu hohe Wert. Das Spiel startete ' +
      'dann nicht.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'java-kein-paket-meldung',
    title: 'Fehlte ein Java-Paket für den Rechner, hieß es „Versuche es später erneut“',
    detail:
      'Gibt es eine Java-Version für ein System gar nicht, meldete der Launcher trotzdem einen ' +
      'vorübergehenden Fehler, der nie verschwand.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'vorabpruefung-java-26',
    title: 'Die Prüfung vor dem Start zeigte für Minecraft 26 Java 8 statt Java 25',
    detail:
      'Konnte die Versionsdatei noch nicht geladen werden, schätzte die Anzeige vor dem Start für die ' +
      'neuen Minecraft-Versionen eine zu alte Java-Version. Der eigentliche Start war davon nicht ' +
      'betroffen.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'anmeldung-offline-rohtext',
    title: 'Die Anmeldung ohne Internet zeigte einen englischen Fehler',
    detail:
      'Wer sich ohne Verbindung mit Microsoft anmelden wollte, bekam nur „fetch failed“ zu sehen statt ' +
      'eines Hinweises auf die fehlende Verbindung.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'schluessel-ungeschuetzt-kein-hinweis',
    title: 'Der Hinweis auf ungeschützt gespeicherte Anmeldedaten konnte fehlen',
    detail:
      'Wurde die Verschlüsselung des Systems erst später verfügbar, blieb der langlebige ' +
      'Anmeldeschlüssel unverschlüsselt, während der Hinweis in den Einstellungen schon verschwand.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'skin-leer',
    title: 'Lud ein Skin nicht, blieb das Profilbild leer',
    detail:
      'War der Skin eines Accounts nicht erreichbar, zum Beispiel ohne Internet, blieb das Profilbild ' +
      'in der Seitenleiste und der Account-Liste leer statt die Initialen zu zeigen.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'viele-installationen-traege',
    title: 'Bei vielen gleichzeitigen Installationen reagierte die Oberfläche träge',
    detail:
      'Liefen viele Installationen gleichzeitig, bremsten sich die Downloads gegenseitig, und die ' +
      'Oberfläche reagierte mit spürbarer Verzögerung.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'launcher-haengt-bei-log-flut',
    title: 'Bei großen Modpacks hing der Launcher nach einigen Minuten oder startete die Oberfläche neu',
    detail:
      'Schrieb Minecraft sehr viele Log-Zeilen auf einmal, etwa Warnungen beim Laden der Texturen ' +
      'vieler Mods, schickte der Launcher jede Zeile einzeln an seine Fenster. Log-Fenster und ' +
      'Launcher kamen nicht mehr hinterher, reagierten nicht und wurden nach einiger Zeit neu geladen. ' +
      'Das Log zeigte die Meldungen außerdem als rohes XML.',
    state: 'fixed',
    since: '2026-09-30',
    fixedIn: '1.0.21'
  },
  {
    id: 'minimieren-beendet-spiel',
    title: 'Mit „Launcher minimieren“ konnte das Schließen des Launchers das laufende Spiel hart beenden',
    detail:
      'War beim Spielstart „Launcher minimieren“ eingestellt und wurde der Launcher geschlossen, ' +
      'während Minecraft lief, beendete er das Spiel sofort mit, ohne dass es noch speichern konnte. ' +
      'Nur bei offenem Log-Fenster blieb das Spiel am Leben, dann ließ sich der Launcher aber bis zum ' +
      'Spielende nicht mehr öffnen.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'doppelter-mod-zwei-quellen',
    title: 'Derselbe Mod von Modrinth und CurseForge verhinderte den Spielstart ohne Hinweis',
    detail:
      'War ein Mod einmal von Modrinth und einmal von CurseForge installiert, galt das nur als ' +
      'Warnung, die beim Spielen nicht angezeigt wurde. Minecraft startete dann nicht, weil der ' +
      'Mod-Loader dieselbe Mod-ID doppelt fand.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'curseforge-pakete-im-modordner',
    title: 'CurseForge-Modpacks legten Resourcepacks und Shader in den Mod-Ordner',
    detail:
      'Enthielt ein CurseForge-Modpack Resourcepacks oder Shader, landeten diese beim Import im ' +
      'Mod-Ordner. Dort wirkten sie nicht und tauchten auch in der Liste der Inhalte nicht auf.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'java-32bit-eigener-pfad',
    title: 'Ein fest eingestelltes 32-Bit-Java mit viel Arbeitsspeicher startete das Spiel nicht, ohne Hinweis',
    detail:
      'Wurde für eine Instanz von Hand ein 32-Bit-Java gewählt und mehr als etwa 1,5 GB ' +
      'Arbeitsspeicher eingestellt, brach Minecraft sofort ab. Der Launcher warnte nicht, obwohl er ' +
      'dieselbe Grenze bei der automatischen Java-Wahl beachtet.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'anmeldeseite-im-netz',
    title: 'Hinter einer WLAN-Anmeldeseite zeigte der Launcher unverständliche Fehler',
    detail:
      'Leitete ein Netz, etwa im Hotel, in der Schule oder im Zug, Anfragen auf eine eigene ' +
      'Anmeldeseite um, erschien ein englischer Fehler wie „Unexpected token“. Die Forge-Versionsliste ' +
      'behauptete dann außerdem, es gebe keine Version.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'abbrechen-wartet-auf-andere-installation',
    title: 'Abbrechen konnte hängen, wenn zwei Installationen dieselbe Datei brauchten',
    detail:
      'Luden zwei Installationen gleichzeitig dieselbe Datei, etwa eine gemeinsame Bibliothek, ' +
      'reagierte die zweite erst auf „Abbrechen“, wenn die erste mit dieser Datei fertig war. Das ' +
      'konnte Minuten dauern.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'entdecken-unpassende-version-ohne-hinweis',
    title: 'Im Projektfenster von Entdecken fehlte der Hinweis auf unpassende Versionen',
    detail:
      'Wurde dort „Nur kompatible“ ausgeschaltet, sahen alle Versionen gleich aus. Eine Version für ' +
      'einen anderen Loader oder eine andere Minecraft-Version ließ sich ohne jede Warnung auswählen ' +
      'und installieren.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'sicherung-ab-2gb-nicht-einspielbar',
    title: 'Sicherungen ab 2 GB ließen sich nicht wiederherstellen',
    detail:
      'Eine Sicherung von 2 GB oder mehr, etwa einer großen Welt, ließ sich anlegen, beim ' +
      'Wiederherstellen meldete der Launcher aber, sie sei beschädigt. Die Sicherung selbst ist intakt ' +
      'und lässt sich mit der Reparatur einspielen. Auch große Sicherungen unter dieser Grenze ' +
      'ließen den Launcher beim Einspielen spürbar hängen.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'screenshots-frieren-launcher-ein',
    title: 'Viele Screenshots ließen den Launcher beim Öffnen der Aufnahmen kurz einfrieren',
    detail:
      'Lagen in einer Instanz Tausende Screenshots, stand der ganze Launcher beim Öffnen des Reiters ' +
      'Aufnahmen und nach jeder beendeten Aufnahme kurz still, bei 5000 Bildern fast eine Sekunde. ' +
      'Downloads und das Live-Log hielten dabei mit an.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'duplizieren-mit-verknuepfung',
    title: 'Duplizieren schlug fehl, wenn die Instanz eine Ordner-Verknüpfung enthielt',
    detail:
      'Hatte jemand etwa den Ordner saves oder shaderpacks per Verknüpfung auf eine andere Festplatte ' +
      'umgeleitet, brach Duplizieren mit einem rohen Fehler ab und legte keine Kopie an.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'launcher-verschwindet-bei-altem-spiel',
    title: 'Lief noch ein Spiel aus einer früheren Sitzung, ließ sich der Launcher nicht schließen',
    detail:
      'Lief ein Minecraft weiter, das vor einem Neustart des Launchers gestartet worden war, blendete ' +
      'das Schließen den Launcher nur aus. Er kam auch nach dem Ende dieses Spiels nicht wieder und ' +
      'lief unsichtbar weiter, bis man ihn erneut öffnete.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.21'
  },
  {
    id: 'entdecken-namen-abgeschnitten',
    title: 'In Entdecken waren Projektnamen auf wenige Buchstaben abgeschnitten',
    detail:
      'In der normalen Fenstergröße stand der Installieren-Knopf neben dem Text der Ergebniskarten und ' +
      'ließ dem Namen kaum Platz. Namen und Autoren endeten nach wenigen Buchstaben, und das Datum ' +
      'brach auf mehrere Zeilen um.',
    state: 'fixed',
    since: '2026-10-01',
    fixedIn: '1.0.26'
  },
  {
    id: 'neoforge-installer-bei-jedem-start',
    title: 'NeoForge-Instanzen richteten NeoForge vor jedem Start neu ein',
    detail:
      'Bei NeoForge für Minecraft 1.20.2 und neuer erkannte der Launcher die bereits installierte ' +
      'NeoForge-Version nicht und ließ den Installer vor jedem Start, jeder Reparatur und jeder ' +
      'Prüfung vor dem Start erneut laufen. Der Start dauerte dadurch deutlich länger, klappte ohne ' +
      'Internet gar nicht und konnte ein zweites laufendes NeoForge-Spiel stören.',
    state: 'fixed',
    since: '2026-10-02',
    fixedIn: '1.0.23'
  },
  {
    id: 'forge-mods-gleicher-name-doppelt',
    title: 'Zwei verschiedene Forge-Mods mit gleichem Namen galten als doppelt installiert',
    detail:
      'Seit 1.0.21 liest die Prüfung vor dem Start die Mod-ID aus den Dateien. Bei Forge und NeoForge ' +
      'las sie dabei auch die Angaben zu Abhängigkeiten mit. Zwei verschiedene Mods mit gleichem Namen ' +
      'galten dadurch als derselbe Mod, das Spiel ließ sich nicht starten, und „Ältere Datei ' +
      'entfernen“ hätte einen der beiden gelöscht.',
    state: 'fixed',
    since: '2026-10-02',
    fixedIn: '1.0.23'
  },
  {
    id: 'update-sicherungen-mitgeloescht',
    title: 'Sicherungen vor Mod-Updates wurden zusammen mit den automatischen Sicherungen gelöscht',
    detail:
      'Seit 1.0.21 zählen Sicherungen vor Mod-Updates zum selben Limit wie die automatischen ' +
      'Sicherungen nach jeder Spielsitzung. Beim ersten neuen Sichern wurden dadurch ältere ' +
      'Sicherungen vor Mod-Updates gelöscht, und nach einigen Spielsitzungen auch die neueste davon.',
    state: 'fixed',
    since: '2026-10-02',
    fixedIn: '1.0.23'
  },
  {
    id: 'alte-anmeldung-abgemeldet',
    title: 'Konten aus sehr alten Versionen konnten nach einem Update abgemeldet werden',
    detail:
      'Wer mit Version 1.0.13 oder älter angemeldet war und direkt auf eine neuere Version ' +
      'aktualisiert hat, konnte beim nächsten Spielstart abgemeldet werden. Die Anmeldung wurde mit ' +
      'der neuen Anwendung von Launch Gabi erneuert, obwohl sie noch zur alten gehörte.',
    state: 'fixed',
    since: '2026-10-02',
    fixedIn: '1.0.23'
  },
  {
    id: 'texte-unuebersetzt-falsch',
    title: 'Einige Beschriftungen standen auf Englisch oder waren falsch formuliert',
    detail:
      'Versionsarten wie „snapshot“, „release“ oder „beta“ wurden unübersetzt angezeigt, nach einem ' +
      'Spiel hieß es „Spielzeit: 1 Minuten“, und bei einem Filter ohne Suchbegriff stand „Für „“ gibt ' +
      'es keine passende Instanz“.',
    state: 'fixed',
    since: '2026-10-02',
    fixedIn: '1.0.23'
  },
  {
    id: 'bedienung-kleine-fehler',
    title: 'Kleinere Bedienfehler: Meldungen verschwanden zu schnell, Löschen ohne Rückfrage, irreführende Hinweise',
    detail:
      'Wichtige Fehlermeldungen, etwa nach einem Absturz des Spiels, verschwanden nach wenigen ' +
      'Sekunden. „Alle löschen“ bei den Fehlerberichten fragte nicht nach. Eine Suche ohne Treffer bei ' +
      'den installierten Inhalten hieß „Nichts installiert“, Kopieren des Logs gab keine Rückmeldung, ' +
      'eine neue Sicherung landete trotz Filter bei der ersten Instanz, Enter bestätigte keine ' +
      'Rückfrage, und ein einzelnes Mod-Update ließ die Mod-Übersicht an den Anfang springen.',
    state: 'fixed',
    since: '2026-10-02',
    fixedIn: '1.0.23'
  },
  {
    id: 'modrinth-pakete-ohne-version',
    title: 'Resourcepacks, Shader und Data Packs von Modrinth ließen sich in Instanzen mit Mod Loader nicht installieren',
    detail:
      'In einer Instanz mit Fabric, Forge, NeoForge oder Quilt fand „Installieren“ für Resourcepacks, ' +
      'Shader und Data Packs von Modrinth keine passende Version, weil der Launcher dort nach dem Mod ' +
      'Loader filterte. Nur die Auswahl einer bestimmten Version im Projektfenster funktionierte. ' +
      'Updates wurden für solche Inhalte nie angezeigt.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'update-pack-abgewaehlt',
    title: 'Nach dem Update eines Resourcepacks oder Shaders war er im Spiel nicht mehr ausgewählt',
    detail:
      'Ein Update ersetzt die Datei, und der neue Dateiname enthält meist die neue Versionsnummer. ' +
      'Minecraft und Iris fanden den gewählten Pack danach nicht mehr und schalteten ihn ohne Hinweis ' +
      'ab.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'alle-aktualisieren-fehler-verschwiegen',
    title: '„Alle aktualisieren“ verschwieg fehlgeschlagene Updates',
    detail:
      'Schlugen einzelne Updates fehl, etwa wegen einer gesperrten Datei oder eines Netzwerkfehlers, ' +
      'meldete der Launcher nur die Zahl der erfolgreichen. Welche fehlschlugen und warum, stand ' +
      'nirgends.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'sicherheitskopie-vor-wiederherstellung-geloescht',
    title: 'Die Sicherheitskopie vor einer Wiederherstellung wurde nach einigen Spielsitzungen gelöscht',
    detail:
      'Vor dem Einspielen einer Sicherung legt der Launcher eine Kopie des aktuellen Stands an. Sie ' +
      'zählte zu den automatischen Sicherungen und wurde nach einigen Spielsitzungen aufgeräumt. ' +
      'Danach ließ sich die Wiederherstellung nicht mehr rückgängig machen.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'screenshots-volle-groesse',
    title: 'Der Reiter Aufnahmen lud Screenshots in voller Größe',
    detail:
      'Für die Vorschau schickte der Launcher bis zu 40 Screenshots in voller Auflösung an die ' +
      'Oberfläche. Bei großen Bildern brauchte der Reiter lange und belegte Hunderte Megabyte ' +
      'Arbeitsspeicher.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'speichern-gesperrt-rohfehler',
    title: 'Ein kurz gesperrter Ordner konnte das Speichern mit einem rohen Fehler abbrechen',
    detail:
      'Hielt ein Virenscanner oder OneDrive eine Datei des Launchers einen Moment fest, brach das ' +
      'Speichern einer Instanz oder der Einstellungen sofort mit einer technischen Meldung wie „EPERM“ ' +
      'ab, statt es kurz erneut zu versuchen.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'welten-liste-abweichend',
    title: 'Der Reiter Welten zeigte Ordner ohne Welt und ließ verknüpfte Welten weg',
    detail:
      'Jeder Ordner in „saves“ erschien als Welt, auch einer ohne Spielstand darin. Eine Welt, die als ' +
      'Verknüpfung in „saves“ liegt, fehlte dagegen, obwohl Minecraft sie anzeigt. Dasselbe galt für ' +
      'die Auswahl der Welten bei Data Packs.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'aufnahme-loeschen-rohfehler',
    title: 'Eine geöffnete Aufnahme ließ sich nicht löschen und meldete nur einen technischen Fehler',
    detail:
      'War eine Aufnahme gerade in einem anderen Programm offen, etwa in einem Videoplayer, scheiterte ' +
      '„Löschen“ mit einer Meldung wie „EBUSY“, ohne zu sagen, woran es lag.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'texte-mehrzahl-englisch',
    title: 'Zahlen mit falscher Mehrzahl und holprige englische Texte',
    detail:
      'Bei genau einem Eintrag hieß es zum Beispiel „1 Dateien in Ordnung“ oder „1 Hinweise zur ' +
      'Kompatibilität“. In der englischen Oberfläche klangen einige Texte wie wörtlich übersetzt, etwa ' +
      '„taken over“ statt „imported“, und die Rückfrage vor einem eigenen Java-Pfad sprach von einem ' +
      'Befehl.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'screenreader-seite-reiter-fortschritt',
    title: 'Screenreader erfuhren nicht, welche Seite und welcher Reiter gewählt ist',
    detail:
      'Die aktuelle Seite in der Seitenleiste, der gewählte Reiter einer Instanz und der Fortschritt ' +
      'von Downloads waren nur farblich erkennbar. Einige Auswahl- und Suchfelder hatten keinen Namen, ' +
      'und der Fokusrahmen in Eingabefeldern war auf dunklem Hintergrund kaum zu sehen.',
    state: 'fixed',
    since: '2026-10-04',
    fixedIn: '1.0.23'
  },
  {
    id: 'accounts-datei-gesperrt',
    title: 'Eine kurz gesperrte Account-Datei konnte alle gespeicherten Accounts löschen',
    detail:
      'Hielt ein Virenscanner oder OneDrive die Datei mit den Accounts gerade fest, las der Launcher ' +
      'sie als leer. Wurde in diesem Moment etwas gespeichert, etwa ein neues Offline-Profil, ein ' +
      'Wechsel des Accounts oder eine erneuerte Anmeldung, waren alle anderen Accounts weg und mussten ' +
      'neu angemeldet werden.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'start-ohne-internet-abgelaufen',
    title: 'Ohne Internet ließ sich das Spiel nach Ablauf der Anmeldung gar nicht starten',
    detail:
      'Die Anmeldung bei Minecraft gilt etwa einen Tag. War sie abgelaufen und keine Verbindung zu ' +
      'Microsoft möglich, brach der Start ab, obwohl man im Einzelspieler auch ohne Internet spielen ' +
      'kann.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'anmeldung-serverfehler-abbruch',
    title: 'Ein einzelner Serverfehler bei Microsoft brach die Anmeldung ab',
    detail:
      'Antwortete Microsoft während der Anmeldung mit dem Code ein einziges Mal mit einem ' +
      'Serverfehler, war die ganze Anmeldung verloren, und es erschien nur eine technische Meldung wie ' +
      '„HTTP 503“.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'anwendungs-id-feld',
    title: 'Ein geleertes Feld für die Anwendungs-ID machte die Anmeldung unmöglich',
    detail:
      'Wer das Feld für die eigene Microsoft-Anwendungs-ID leerte, wie es ein Hinweis empfahl, konnte ' +
      'sich danach nicht mehr anmelden. Ein Leerzeichen am Ende einer eingefügten ID führte zu einem ' +
      'unverständlichen Fehler, und der Text in den Einstellungen beschrieb noch die alte ' +
      'Voreinstellung.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'xbox-sperre-hinweis',
    title: 'Gesperrte oder eingeschränkte Xbox-Konten bekamen einen falschen Hinweis',
    detail:
      'War ein Konto von Xbox gesperrt, durch den Jugendschutz für Online-Spiele eingeschränkt oder ' +
      'hatte es die Nutzungsbedingungen von Xbox noch nicht angenommen, hieß es nur, man solle sich ' +
      'auf xbox.com anmelden. Das half in keinem dieser Fälle.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'skin-anzeige-verzoegert',
    title: 'Ein neuer Skin erschien im Launcher erst nach einem Neustart',
    detail:
      'Beim Erneuern der Anmeldung holt der Launcher auch den aktuellen Skin. Die Anzeige im Launcher ' +
      'erfuhr davon aber erst beim nächsten Programmstart.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'natives-zweite-instanz',
    title: 'Eine zweite Instanz derselben Version bis 1.16 startete nicht, solange die erste lief',
    detail:
      'Liefen zwei Instanzen mit derselben Minecraft-Version bis einschließlich 1.16, versuchte der ' +
      'Start der zweiten, Dateien zu überschreiben, die das laufende Spiel gerade benutzt. Windows ' +
      'verweigert das, und der Start brach mit einer technischen Meldung ab.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'reparatur-tmp-in-welten',
    title: 'Reparieren löschte auch .tmp- und .part-Dateien in Welten und Einstellungen',
    detail:
      'Beim Aufräumen alter Download-Reste durchsuchte die Reparatur den ganzen Spielordner einer ' +
      'Instanz, auch Welten und Mod-Einstellungen, und löschte dort jede ältere Datei mit der Endung ' +
      '.tmp oder .part, auch wenn sie zu einer Welt oder einem Mod gehörte.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'sicherung-ueber-1gb-datei',
    title: 'Sicherungen mit einer einzelnen Datei über 1 GB ließen sich nicht wiederherstellen',
    detail:
      'Enthielt eine Welt eine einzelne sehr große Datei, etwa die Datenbank von Distant Horizons, ' +
      'ließ sich die Sicherung zwar anlegen, aber nicht wiederherstellen. Das zeigte sich erst, wenn ' +
      'man sie brauchte.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'export-fehlende-dateien',
    title: 'Beim Export als Modpack fehlten gesperrte Dateien ohne Hinweis',
    detail:
      'Hielt ein anderes Programm beim Export eine Datei fest, oder lag eine Verknüpfung im Ordner, ' +
      'fehlte sie im fertigen Modpack. Der Launcher meldete trotzdem einen erfolgreichen Export.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'datapack-fremde-datei',
    title: 'Ein Data Pack konnte eine eigene, gleichnamige Datei in einer Welt löschen',
    detail:
      'Lag in einer Welt schon eine andere Datei mit demselben Namen wie ein Data Pack aus dem ' +
      'Launcher, merkte sich der Launcher die Welt trotzdem. Beim späteren Ausschalten, Entfernen oder ' +
      'Aktualisieren des Data Packs löschte er dann die fremde Datei.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'ausschalten-ueberschreibt',
    title: 'Ausschalten eines Mods konnte eine gleichnamige ausgeschaltete Datei überschreiben',
    detail:
      'Lagen ein Mod und eine ausgeschaltete Datei mit demselben Namen (Endung .disabled) im Ordner, ' +
      'überschrieb das Ausschalten die vorhandene Datei ohne Nachfrage.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'stopp-ohne-speichern',
    title: '„Stopp“ beendete Minecraft unter Windows sofort, ohne die Welt zu speichern',
    detail:
      'Unter Windows erzwang „Stopp“ das Ende des Spiels sofort. Minecraft bekam keine Gelegenheit, ' +
      'die Welt zu speichern, und Fortschritt seit dem letzten automatischen Speichern konnte verloren ' +
      'gehen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'versionsdatei-beschaedigt',
    title: 'Eine beschädigte Versionsdatei brachte beim Start nur eine unverständliche Meldung',
    detail:
      'War die Beschreibungsdatei einer Minecraft-Version beschädigt, etwa nach einem Absturz oder bei ' +
      'voller Festplatte, erschien beim Start nur „Unexpected end of JSON input“. Der Launcher lud die ' +
      'Datei nicht neu und sagte auch nicht, dass „Reparieren“ hilft.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'vorschau-installiert-loader',
    title: 'Das Öffnen einer Forge- oder NeoForge-Instanz konnte den Loader unbemerkt installieren',
    detail:
      'Fehlte der installierte Loader einer Forge- oder NeoForge-Instanz, startete schon das Öffnen ' +
      'ihrer Seite die Installation im Hintergrund, ohne Anzeige und ohne Möglichkeit zum Abbrechen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'fremde-instanz-argumente',
    title: 'Java-Argumente und Umgebungsvariablen einer fremden Instanz liefen ohne Rückfrage',
    detail:
      'Befehle vor dem Start, Wrapper und eigene Java-Pfade fragen vor dem ersten Ausführen nach. ' +
      'Java-Argumente, die zusätzlichen Programmcode laden, und Umgebungsvariablen taten das nicht. ' +
      'Eine von jemand anderem übernommene Instanz konnte damit beim Start eigenen Code ausführen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'umleitung-schluessel',
    title: 'Bei einer Umleitung konnten Zugangsschlüssel an einen anderen Server gehen',
    detail:
      'Leitete ein Server eine Anfrage an eine andere Adresse weiter, schickte der Launcher den ' +
      'CurseForge-Schlüssel oder die Minecraft-Anmeldung dorthin mit, und auch eine Weiterleitung auf ' +
      'eine unverschlüsselte Adresse wurde befolgt.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'fehlerbericht-pfad-doppelt',
    title: 'Fehlerberichte konnten den Namen des Windows-Benutzerordners enthalten',
    detail:
      'In Fehlerberichten wird der Name des Benutzerordners unkenntlich gemacht. Stand ein Pfad in ' +
      'einer bestimmten technischen Schreibweise mit doppelten Schrägstrichen im Bericht, blieb der ' +
      'Name stehen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'einstellungen-gesperrt-zurueckgesetzt',
    title: 'Eine kurz gesperrte Einstellungsdatei konnte alle Einstellungen zurücksetzen',
    detail:
      'Hielt ein Virenscanner oder OneDrive die Einstellungsdatei beim Start fest, lief der Launcher ' +
      'mit den Voreinstellungen und schrieb sie kurz darauf in die Datei. Ein eigener Datenordner, der ' +
      'CurseForge-Schlüssel und alle anderen Einstellungen waren danach weg, und die Instanzen ' +
      'schienen verschwunden.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'zuruecksetzen-ersteinrichtung',
    title: '„Einstellungen zurücksetzen“ startete die Ersteinrichtung neu und löschte den CurseForge-Schlüssel',
    detail:
      'Nach dem Zurücksetzen erschien die Ersteinrichtung wieder, die Fragen zu Fehlerberichten und ' +
      'zur eigenen Startseite kamen erneut, und ein eingetragener CurseForge-Schlüssel war gelöscht. ' +
      'Der Dialog hatte nur gesagt, dass die Einstellungen zur Voreinstellung zurückkehren.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'wichtige-hinweise-verdraengt',
    title: 'Hinweise, die stehen bleiben sollten, konnten von neueren verdrängt werden',
    detail:
      'Manche Hinweise bleiben absichtlich stehen, etwa nach einem Absturz des Spiels oder wenn ein ' +
      'Update bereitliegt. Kamen mehrere Hinweise gleichzeitig, verschwanden sie trotzdem.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'launcher-update-hinweise',
    title: 'Hinweise zu Launcher-Updates fehlten oder waren irreführend',
    detail:
      'Ohne automatischen Download wurde ein gefundenes Update nirgends angekündigt. Das Einschalten ' +
      'der automatischen Updates wirkte erst nach einem Neustart. Der Hinweis „wird beim nächsten ' +
      'Start installiert“ erschien auch, wenn das automatische Installieren aus war, und jeder Fehler ' +
      'hieß „Update-Server nicht erreichbar“.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'minimiert-unsichtbar',
    title: '„Minimiert starten“ machte den Launcher unsichtbar',
    detail:
      'Mit dieser Einstellung startete der Launcher ganz ohne Fenster und ohne Eintrag in der ' +
      'Taskleiste. Zurück kam man nur durch einen zweiten Start.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'datenordner-nicht-erreichbar',
    title: 'Ein nicht erreichbarer Datenordner sah aus wie ein leerer Launcher',
    detail:
      'Lag der Datenordner auf einem abgezogenen Laufwerk oder einer getrennten Netzwerkfreigabe, ' +
      'zeigte der Launcher einfach keine Instanzen, ohne einen Hinweis auf den Grund.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'einrichtung-anzeige-haengt',
    title: 'Nach dem Erstellen einer Instanz blieb „Wird eingerichtet“ stehen',
    detail:
      'Die Seite einer neuen Instanz zeigte auch nach fertiger Einrichtung weiter „Wird eingerichtet“, ' +
      'und Spielen, Duplizieren, Löschen und Reparieren blieben gesperrt, bis man die Seite verließ ' +
      'und wieder öffnete.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'log-reiter-springt',
    title: 'Der Reiter Log sprang beim Lesen immer wieder nach unten',
    detail:
      'Wer im Log nach oben scrollte, um etwas zu lesen, wurde bei jeder neuen Zeile wieder ans Ende ' +
      'gesetzt. Außerdem fielen zwei gleiche Zeilen kurz hintereinander zu einer zusammen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'aufgaben-fertig-wiederholt',
    title: 'Fertige Aufgaben tauchten im Aufgabenbereich immer wieder auf',
    detail:
      'Lief eine Aufgabe weiter, während eine andere fertig war, blinkte die fertige Aufgabe alle paar ' +
      'Sekunden erneut auf, bis zu 20 Sekunden lang.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'mods-uebersicht-veraltet',
    title: 'Die Mod-Übersicht zeigte veraltete Sperren und leerte sich bei einem einzigen Fehler',
    detail:
      'Die Knöpfe zum Aktualisieren richteten sich nach dem Stand beim Öffnen der Übersicht, nicht ' +
      'danach, ob ein Spiel gerade läuft. Bei duplizierten Instanzen drehte sich die Anzeige in beiden ' +
      'Zeilen, und eine einzige nicht ladbare Instanz ließ die ganze Liste leer erscheinen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'kleinere-anzeigefehler-oktober',
    title: 'Kleinere Anzeigefehler beim Suchen, Aktualisieren und in den Einstellungen',
    detail:
      '„Mehr laden“ übersprang nach einem Fehler Ergebnisse. Das Projektfenster zeigte nach einer ' +
      'Installation die alte Version. Bei zwei Updates gleichzeitig verschwand eine Anzeige zu früh. ' +
      'Auf Home konnte das Hintergrundbild einer anderen Instanz stehen bleiben. Ein ungespeicherter ' +
      'CurseForge-Schlüssel ging beim Speichern der Anwendungs-ID verloren. „Sichern“ und ' +
      '„Exportieren“ ließen sich doppelt auslösen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'suche-fehler-wie-leer',
    title: 'Eine fehlgeschlagene Suche sah aus wie „Nichts gefunden“',
    detail:
      'Antwortete Modrinth oder CurseForge nicht, zeigte die Suche „Nichts gefunden“, und ein Projekt, ' +
      'das sich nicht laden ließ, hieß „Keine passende Version“. Beides klang, als gäbe es den Inhalt ' +
      'nicht.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'netzwerkfehler-englisch',
    title: 'Ohne Verbindung erschienen technische englische Meldungen wie „fetch failed“',
    detail:
      'Fehlte die Internetverbindung oder antwortete ein Server zu langsam, zeigten Suche, ' +
      'Installation und Update-Prüfung nur „fetch failed“ oder „This operation was aborted“.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'updatepruefung-offline',
    title: 'Ohne Internet dauerte die Update-Prüfung sehr lange und meldete dann keine Updates',
    detail:
      'Die Prüfung versuchte jeden Mod einzeln mehrmals. Bei vielen Mods dauerte das Minuten, und am ' +
      'Ende hieß es, es gebe keine Updates, statt dass sie nicht prüfbar waren.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'curseforge-schluessel-abgelehnt',
    title: 'Ein falscher CurseForge-Schlüssel zeigte nur „HTTP 403“ mit einer Adresse',
    detail:
      'Lehnte CurseForge den eingetragenen Schlüssel ab, erschien eine technische Meldung mit einer ' +
      'langen Adresse, ohne Hinweis, dass der Schlüssel das Problem ist.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'modpack-vorabversion',
    title: 'Ein Modpack direkt aus der Suche konnte eine Vorabversion installieren und ließ sich nicht abbrechen',
    detail:
      'Ohne ausgewählte Version nahm der Launcher die neueste Datei, auch wenn sie eine Alpha oder ' +
      'Beta war. „Abbrechen“ stoppte den Download des Modpacks nicht.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'deutsche-texte-uneinheitlich',
    title: 'Uneinheitliche Begriffe und kleine Sprachfehler in deutschen Texten',
    detail:
      'Dasselbe hieß an verschiedenen Stellen anders, etwa „Backups“ und „Sicherungen“, „Mod Loader“ ' +
      'und „Mod-Loader“, „Pre-Launch-Befehl“ und „Befehl vor dem Start“ oder „Protokoll“ und „Log“. ' +
      'Einige Meldungen verwiesen auf Knöpfe oder Reiter, die anders heißen, und bei genau einer ' +
      'Zeile, Sekunde oder Datei stand die Mehrzahl.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'automatische-sicherung-still',
    title: 'Eine fehlgeschlagene automatische Sicherung nach dem Spielen blieb unbemerkt',
    detail:
      'Nach jeder Spielsitzung sichert der Launcher die Welten, wenn das eingeschaltet ist. Schlug das ' +
      'fehl, etwa weil das Spiel die Dateien noch kurz festhielt, stand das nur im Log. Man ging davon ' +
      'aus, gesichert zu sein.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.23'
  },
  {
    id: 'sicherungsliste-beschaedigt',
    title: 'War die Liste der Sicherungen beschädigt, verschwanden alle bisherigen Sicherungen aus der Ansicht',
    detail:
      'Die Sicherungen selbst bleiben im Ordner der Instanz erhalten, tauchen aber im Launcher nicht ' +
      'mehr auf und lassen sich dort nicht wiederherstellen. Das passiert nur, wenn die Liste selbst ' +
      'beschädigt wird, etwa bei einem Festplattenfehler. Seit 1.0.26 baut der Launcher die Liste dann aus ' +
      'der letzten guten Fassung und den Sicherungsdateien im Ordner neu auf, alle Sicherungen sind wieder ' +
      'zu sehen und lassen sich einspielen.',
    state: 'fixed',
    since: '2026-10-05',
    fixedIn: '1.0.26'
  },
  {
    id: 'modpack-aus-suche-unvollstaendig',
    title: 'Ein Modpack direkt aus „Entdecken“ blieb ohne seine Einstellungen und Konfigurationen',
    detail:
      'Beim Installieren eines Modpacks direkt aus der Suche löschte der Launcher die heruntergeladene ' +
      'Datei, während der Import noch lief. Die Mods wurden geladen, aber Konfigurationen, ' +
      'Einstellungen und weitere mitgelieferte Dateien des Modpacks fehlten, und die Instanz galt ' +
      'nicht als fertig installiert.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'abgleich-waehrend-wiederherstellung',
    title: 'Während einer Wiederherstellung konnten die Angaben zu allen Mods verloren gehen',
    detail:
      'Stellte man eine Sicherung mit Mods wieder her und blieb dabei auf der Seite der Instanz, glich ' +
      'der Launcher den Mod-Ordner ab, während dieser kurz beiseitegelegt war. Er hielt alle Mods für ' +
      'entfernt. Danach kamen die Dateien zurück, aber ohne Herkunft und Version, und Updates wurden ' +
      'für sie nicht mehr gefunden.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'mods-aenderbar-waehrend-reparatur',
    title: 'Während einer Wiederherstellung oder Reparatur ließen sich Mods ändern',
    detail:
      'Mods konnten installiert, entfernt oder an- und ausgeschaltet werden, während eine Sicherung ' +
      'eingespielt oder die Instanz repariert wurde. Die Änderung konnte dabei verloren gehen oder nur ' +
      'halb ausgeführt bleiben, sodass Mod-Ordner und Mod-Liste nicht mehr zusammenpassten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'abgleich-ueberschreibt-aenderung',
    title: 'Eine gerade gemachte Änderung an den Mods konnte zurückgesetzt werden',
    detail:
      'Der Launcher gleicht die Mod-Liste regelmäßig mit dem Mod-Ordner ab, zum Beispiel beim Öffnen ' +
      'einer Instanz. Lief eine Installation oder ein Update genau in diesem Moment, konnte der ' +
      'Abgleich danach seinen älteren Stand speichern. Ein frisch installierter Mod stand dann ohne ' +
      'Herkunft und Version in der Liste, und Updates wurden für ihn nicht mehr gefunden.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'loeschen-waehrend-sicherung',
    title: 'Eine Instanz ließ sich löschen, während sie gesichert oder exportiert wurde',
    detail:
      'Die Sicherung oder der Export lief danach mit teilweise gelöschten Dateien weiter und konnte ' +
      'als scheinbar vollständige Datei gespeichert werden, der in Wahrheit Welten oder Mods fehlten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'datenordner-wechsel-waehrend-arbeit',
    title: 'Der Datenordner ließ sich wechseln, während an einer Instanz gearbeitet wurde',
    detail:
      'Lief gerade das Duplizieren einer Instanz oder eine Änderung an Mods, etwa eine Installation ' +
      'aus der Suche, war der Wechsel trotzdem erlaubt, weil beides nicht als Aufgabe zählte. Diese ' +
      'Arbeit schrieb dann weiter in den alten Ordner, und ihr Ergebnis fehlte im neuen.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'duplikat-ohne-letzte-aenderung',
    title: 'Beim Duplizieren gingen Änderungen verloren, die während des Kopierens gemacht wurden',
    detail:
      'Die Kopie bekam die Einstellungen der Instanz von dem Moment, in dem das Duplizieren begann. ' +
      'Wer während des Kopierens zum Beispiel den Arbeitsspeicher oder die Java-Einstellungen änderte, ' +
      'fand diese Änderung nur im Original, nicht in der Kopie.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'import-zu-frueh-fertig',
    title: 'Ein Import galt als fertig, bevor er es war',
    detail:
      'Sobald Minecraft selbst eingerichtet war, zeigte eine importierte Instanz „Spielen“, auch wenn ' +
      'Mods und Dateien noch kopiert oder geladen wurden. Ein Start in diesem Moment lief mit einem ' +
      'halben Modpack. Scheiterte der Import, konnte die Instanz danach trotzdem als fertig ' +
      'installiert gelten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'ordner-import-fehler-verschwiegen',
    title: 'Beim Import eines Ordners konnten Dateien fehlen, ohne dass es gemeldet wurde',
    detail:
      'Dateien, die sich nicht kopieren ließen, etwa weil die Festplatte voll war oder ein anderes ' +
      'Programm sie gesperrt hielt, wurden still übersprungen, und der Import meldete Erfolg. ' +
      'Verknüpfte Ordner in der Quelle kamen als defekte Verknüpfung an, und übersprungene ' +
      'Verknüpfungen standen nur in der Protokolldatei.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'minecraft-ordner-falsche-version',
    title: 'Beim Import eines .minecraft-Ordners wurde manchmal die falsche Version erkannt',
    detail:
      'Lagen dort mehrere Versionen, gewann die alphabetisch erste mit Mod-Loader, nicht die zuletzt ' +
      'gespielte. Ältere Forge-Ordner wie „1.12.2-forge1.12.2-14.23.5.2860“ wurden gar nicht als Forge ' +
      'erkannt, und die Instanz entstand ohne Mod-Loader.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'import-gdlauncher-modrinth-forge',
    title: 'Forge-Instanzen aus GDLauncher und der Modrinth App ließen sich nicht einrichten',
    detail:
      'Beide Programme speichern die Forge-Version zusammen mit der Minecraft-Version. Der Launcher ' +
      'übernahm das unverändert und suchte danach eine Forge-Version, die es nicht gibt, sodass die ' +
      'Einrichtung nach dem Import scheiterte.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'curseforge-import-ohne-mods',
    title: 'Ein CurseForge-Modpack konnte ohne einen einzigen Mod als fertig gelten',
    detail:
      'War CurseForge während des Imports nicht erreichbar, scheiterte jede Abfrage der Mod-Liste. Der ' +
      'Import lief trotzdem weiter und meldete am Ende Erfolg, mit einer Instanz ganz ohne Mods.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'curseforge-datapacks-in-mods',
    title: 'Datenpakete aus CurseForge-Modpacks landeten im Mod-Ordner',
    detail:
      'Ein CurseForge-Modpack, das Datenpakete mitbringt, legte sie in den Mod-Ordner. Dort wirkten ' +
      'sie nicht und tauchten auch nicht als Datenpaket in der Instanz auf.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'modpack-archiv-backslash',
    title: 'Manche Modpack-Archive wurden ohne ihre Konfigurationen entpackt',
    detail:
      'Einige Programme schreiben Zip-Dateien mit umgekehrten Schrägstrichen in den Pfaden. Bei ' +
      'solchen Modpacks fehlten nach dem Import Konfigurationen, Einstellungen und weitere ' +
      'mitgelieferte Dateien, obwohl die Vorschau sie noch gezählt hatte. Außerdem konnte eine Datei ' +
      'aus einem anderen Ordner mit gleichem Namen die Angaben eines Mods erhalten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'duplikat-handabgelegt-unerkannt',
    title: 'Ein von Hand abgelegter Mod wurde nicht als doppelt erkannt',
    detail:
      'Lag ein Mod aus der Suche und dieselbe Mod-Datei von Hand im Mod-Ordner, sah die ' +
      'Kompatibilitätsprüfung keinen Konflikt, weil die Datei nur unter ihrem Dateinamen erfasst war. ' +
      'Sie meldete „Start möglich“, und der Mod-Loader brach den Start dann wegen des doppelten Mods ' +
      'ab.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'abhaengigkeit-handabgelegt-fehlt',
    title: 'Eine von Hand abgelegte Abhängigkeit galt als fehlend',
    detail:
      'Lag eine benötigte Abhängigkeit wie Fabric API als von Hand abgelegte Datei im Mod-Ordner, ' +
      'meldete die Prüfung sie trotzdem als fehlend und blockierte den Start. Der Knopf zum Beheben ' +
      'installierte dann eine zweite Kopie, die den Start erst recht verhinderte.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'falsche-unterversion-installiert',
    title: 'Mods für eine andere Unterversion wurden ohne Hinweis installiert',
    detail:
      'Gab es für die Minecraft-Version einer Instanz keine passende Mod-Version, nahm der Launcher ' +
      'eine beliebige aus derselben Reihe, zum Beispiel eine für 1.20.6 in einer Instanz mit 1.20.1. ' +
      'Solche Mods laden meist nicht, und die Kompatibilitätsprüfung nannte sie trotzdem passend. ' +
      'Dasselbe galt für Abhängigkeiten, Updates und „Passende Version suchen“.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'abhaengigkeit-ausgeschaltet-unbehebbar',
    title: 'Eine ausgeschaltete Abhängigkeit ließ sich nicht per Knopf beheben',
    detail:
      'War eine benötigte Abhängigkeit installiert, aber ausgeschaltet, lud der Knopf zum Beheben sie ' +
      'neu herunter und ließ sie ausgeschaltet. Er meldete Erfolg, und derselbe Fehler kam sofort ' +
      'wieder.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'handabgelegt-falscher-loader-unerkannt',
    title: 'Von Hand abgelegte Mods für einen anderen Mod-Loader wurden nicht erkannt',
    detail:
      'Eine von Hand in den Mod-Ordner gelegte Datei wurde ohne jede Angabe zu Mod-Loader und Version ' +
      'erfasst. Ein Forge-Mod in einer Fabric-Instanz fiel der Kompatibilitätsprüfung deshalb nicht ' +
      'auf, und in der Liste stand nur der Dateiname statt des Mod-Namens.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'unvertraeglich-nur-eine-version',
    title: 'Eine Unverträglichkeit mit nur einer Version eines Mods blockierte jeden Start',
    detail:
      'Manche Mods vertragen sich nur mit einer bestimmten Version eines anderen Mods nicht. Die ' +
      'Prüfung behandelte das, als wäre jede Version betroffen, und blockierte den Start auch mit ' +
      'Versionen, die einwandfrei funktionieren.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'forge-mods-neoforge-1201-blockiert',
    title: 'Forge-Mods in einer NeoForge-Instanz für 1.20.1 blockierten den Start',
    detail:
      'NeoForge für Minecraft 1.20.1 lädt die meisten Forge-Mods dieser Version. Die Prüfung nannte ' +
      'sie trotzdem unpassend und ließ das Spiel nicht starten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'datenpaket-von-hand-geloescht',
    title: 'Ein von Hand abgelegtes Datenpaket konnte vom Launcher gelöscht werden',
    detail:
      'Lag dasselbe Datenpaket schon von Hand in einer Welt und ordnete man es im Launcher dieser Welt ' +
      'zu, hielt der Launcher die vorhandene Datei für seine eigene. Beim Ausschalten oder Entfernen ' +
      'des Pakets löschte er sie dann mit.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'reparatur-loader-dateien-fehlen',
    title: '„Reparieren“ half nicht, wenn vom Mod-Loader erzeugte Dateien fehlten',
    detail:
      'Forge und NeoForge erzeugen bei der Installation eigene Dateien, etwa einen angepassten ' +
      'Minecraft-Client. Fehlte eine davon, etwa nach einem Virenscanner, meldete der Start fehlende ' +
      'Bibliotheken und verwies auf „Reparieren“. Die Reparatur prüfte genau diese Dateien aber nicht, ' +
      'meldete alles in Ordnung, und der Start scheiterte wieder.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'neoforge-1201-jeder-start-neu',
    title: 'NeoForge für Minecraft 1.20.1 wurde vor jedem Start neu eingerichtet',
    detail:
      'Der Launcher erkannte eine schon installierte NeoForge-Version für 1.20.1 nicht wieder, weil ' +
      'sie unter einem Forge-Namen gespeichert wird. Vor jedem Start und jeder Reparatur lief deshalb ' +
      'die ganze Installation erneut, was den Start um Minuten verzögern konnte. Hatten eine Forge- ' +
      'und eine NeoForge-Instanz zufällig dieselbe Build-Nummer, überschrieben sie sich gegenseitig ' +
      'ihre Versionsdatei.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'fabric-profil-fehlt-start-unmoeglich',
    title: 'Fehlte das Fabric- oder Quilt-Profil, startete die Instanz nicht mehr',
    detail:
      'War die erste Einrichtung von Fabric oder Quilt gescheitert oder der Versionsordner aufgeräumt ' +
      'worden, holte der Launcher das Profil beim Start nicht nach, wie er es bei Forge tut. Der Start ' +
      'brach mit „Minecraft-Version ist unbekannt“ ab.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'reparatur-installiert-forge-unsichtbar',
    title: 'Die Reparatur installierte Forge oder NeoForge unsichtbar neu',
    detail:
      'Fehlte die Versionsdatei von Forge oder NeoForge, lief die Neuinstallation in der Reparatur ' +
      'ohne Fortschrittsanzeige und ohne Möglichkeit zum Abbrechen, oft mehrere Minuten lang. Danach ' +
      'meldete die Reparatur den Mod-Loader als vorhanden, als wäre nichts gewesen.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'forge-abbruch-trifft-spielstart',
    title: 'Ein abgebrochener Vorgang konnte einen laufenden Spielstart mit abbrechen',
    detail:
      'Brauchten ein Spielstart und eine Einrichtung oder Reparatur gleichzeitig dieselbe ' +
      'Forge-Installation und wurde die Einrichtung abgebrochen, brach auch der Spielstart ab und ' +
      'meldete „Vorgang abgebrochen“, obwohl ihn niemand abgebrochen hatte.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'forge-fuer-jede-instanz-neu',
    title: 'Forge und NeoForge wurden für jede neue Instanz erneut installiert',
    detail:
      'Auch wenn eine andere Instanz dieselbe Forge- oder NeoForge-Version schon installiert hatte, ' +
      'lief beim Anlegen einer neuen Instanz die ganze Installation noch einmal, oft mehrere Minuten. ' +
      'Lief die andere Instanz gerade, konnte die Einrichtung unter Windows an gesperrten Dateien ' +
      'scheitern.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'neoforge-beta-als-empfohlen',
    title: 'NeoForge schlug eine Beta-Version als empfohlen vor',
    detail:
      'Als empfohlene NeoForge-Version galt einfach die neueste, auch wenn sie eine Beta war und ' +
      'stabile Versionen bereitstanden. Neue Instanzen bekamen dann ohne Hinweis eine Beta. Die ' +
      'Reihenfolge der Versionen war außerdem nicht nach Nummern sortiert.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'wiederherstellung-loescht-originale',
    title: 'Eine gescheiterte Wiederherstellung konnte die aktuellen Welten löschen',
    detail:
      'Konnte der Launcher beim Einspielen einer Sicherung einen Ordner nicht beiseitelegen, etwa weil ' +
      'der Explorer oder ein Virenscanner gerade darin war, sollte er alles zurückdrehen. Dabei ' +
      'löschte er aber die noch vorhandenen Originalordner, als wären sie neu hinzugekommen, und ' +
      'meldete trotzdem, der vorherige Stand sei zurück. Die automatische Sicherheitskopie vor der ' +
      'Wiederherstellung blieb erhalten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'leere-sicherungen-verdraengen-echte',
    title: 'Leere Sicherungen galten als erfolgreich und verdrängten echte',
    detail:
      'Eine Instanz ohne eigene Welten, etwa nur auf Servern gespielt, ergab eine leere Sicherung, die ' +
      'als erfolgreich gemeldet wurde und sich später nicht einspielen ließ. Mit automatischen ' +
      'Sicherungen nach dem Spielen verdrängten solche leeren Sicherungen nach wenigen Sitzungen die ' +
      'älteren, in denen die Welten wirklich steckten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'beschaedigte-instanzdatei-wird-vanilla',
    title: 'Eine beschädigte Instanzdatei machte aus der Instanz eine leere Vanilla-Instanz',
    detail:
      'War die Datei einer Instanz beschädigt, etwa nach einem Stromausfall, legte der Launcher sie ' +
      'beiseite und zeigte stattdessen eine unbenannte Instanz mit Vanilla und der neuesten ' +
      'Minecraft-Version. Ein Klick auf „Spielen“ startete diese Version dann mit den vorhandenen ' +
      'Welten, die Minecraft dabei auf die neue Version umstellen kann. Spielzeit und die Herkunft ' +
      'der Mods fehlten ebenfalls, und „Reparieren“ half nicht, weil es die ursprüngliche Version ' +
      'nicht kennt. Am häufigsten passiert das, wenn der PC kurz nach dem Ende eines Spiels hart ' +
      'ausgeht, denn dann speichert der Launcher die Instanz.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'beschaedigte-einstellungen-datenordner-weg',
    title: 'Eine beschädigte Einstellungsdatei setzte den Datenordner zurück',
    detail:
      'War die Einstellungsdatei beschädigt, startete der Launcher wie bei einer Neuinstallation, mit ' +
      'dem Standard-Datenordner und der Einrichtung von vorn. Wer einen eigenen Datenordner nutzte, ' +
      'sah danach keine Instanzen mehr, obwohl sie noch da waren.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'verknuepfung-ueberschreibt-andere-instanz',
    title: 'Eine Desktop-Verknüpfung konnte die einer anderen Instanz überschreiben',
    detail:
      'Trugen zwei Instanzen denselben Namen, konnte die Verknüpfung der einen die bereits vorhandene ' +
      'der anderen ersetzen, weil der Launcher die beiden nur am Anfang ihrer Kennung unterschied. ' +
      'Außerdem erschien die Erfolgsmeldung beim Anlegen doppelt.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'sicherung-verwaist-bei-gesperrter-liste',
    title: 'Bei gesperrter Sicherungsliste blieb eine fertige Sicherung unsichtbar liegen',
    detail:
      'War die Liste der Sicherungen gerade von einem anderen Programm gesperrt, scheiterte die ' +
      'Sicherung erst nach dem Packen. Die fertige Datei blieb dann im Ordner liegen, ohne in der ' +
      'Liste aufzutauchen oder je aufgeräumt zu werden.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'sicherung-loeschen-ohne-wirkung',
    title: 'Das Löschen einer Sicherung meldete Erfolg, ohne etwas zu löschen',
    detail:
      'War die Liste der Sicherungen beim Löschen gerade gesperrt, fand der Launcher die Sicherung ' +
      'nicht und meldete trotzdem „Sicherung gelöscht“. Die Datei blieb vollständig erhalten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'abbruch-als-fehler-gemeldet',
    title: 'Ein Abbruch durch den Nutzer wurde als Fehler gemeldet',
    detail:
      'Brach man eine Sicherung, einen Export oder eine Wiederherstellung selbst ab, erschien eine ' +
      'rote Fehlermeldung wie „Sicherung fehlgeschlagen“, als wäre etwas schiefgegangen.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'duplizieren-hinterlaesst-kopie',
    title: 'Ein gescheitertes Duplizieren konnte eine unsichtbare Kopie hinterlassen',
    detail:
      'Ließ sich die neue Instanz nach dem Kopieren nicht speichern, etwa wegen einer gesperrten ' +
      'Datei, blieb der vollständig kopierte Ordner liegen, ohne in der Liste aufzutauchen. Er belegte ' +
      'Speicherplatz und wurde nie aufgeräumt.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'welten-fehler-als-leer',
    title: 'Ließen sich die Welten nicht lesen, hieß es „Noch keine Welten“',
    detail:
      'Scheiterte das Auflisten der Welten einer Instanz, zeigte der Reiter „Welten“ dieselbe Ansicht ' +
      'wie bei einer Instanz ohne Welten, statt den Fehler zu nennen.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'sicherung-geloeschter-instanz',
    title: 'Sicherungen gelöschter Instanzen ließen sich weder einspielen noch öffnen',
    detail:
      'Sicherungen einer gelöschten Instanz standen weiter in der Liste, mit den Knöpfen zum ' +
      'Wiederherstellen und zum Öffnen des Ordners. Beide scheiterten mit „Instanz existiert nicht“.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'export-datei-gleichen-namens-fehlt',
    title: 'Beim Modpack-Export konnte eine Datei mit gleichem Namen fehlen',
    detail:
      'Trug eine eigene Datei, etwa ein Datenpaket, denselben Dateinamen wie ein Ressourcenpaket von ' +
      'Modrinth, ließ der Export sie weg, weil er nur den Namen verglich und nicht den Ordner. Im ' +
      'fertigen Modpack fehlte sie ohne Hinweis.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'bat-befehl-spawn-einval',
    title: 'Eine .bat- oder .cmd-Datei als Befehl vor dem Start oder als Wrapper scheiterte',
    detail:
      'Unter Windows lehnt das System das direkte Starten von .bat- und .cmd-Dateien seit einer ' +
      'Sicherheitsänderung ab. Ein solches Skript als Befehl vor dem Start oder als Wrapper brach den ' +
      'Spielstart deshalb mit der unverständlichen Meldung „spawn EINVAL“ ab.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'stopp-uebernommenes-spiel-gibt-frei',
    title: '„Stoppen“ bei einem Spiel aus einer früheren Sitzung gab die Instanz frei, obwohl es weiterlief',
    detail:
      'Lief Minecraft noch, als der Launcher neu startete, zeigte die Instanz zwar „Läuft“, aber ein ' +
      'Klick auf „Stoppen“ entfernte nur den Eintrag. Das Spiel lief weiter, die Instanz galt als ' +
      'frei, und ein zweiter Start auf derselben Welt war möglich.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'neustart-pc-instanz-gesperrt',
    title: 'Nach einem Neustart des PCs konnte eine Instanz bis zu 18 Stunden gesperrt sein',
    detail:
      'Ging der PC aus, während Minecraft lief, hielt der Launcher beim nächsten Start ein beliebiges ' +
      'anderes Programm mit derselben Prozessnummer für das alte Spiel. Die Instanz meldete dann ' +
      '„Minecraft läuft noch aus einer früheren Sitzung“ und ließ sich nicht starten.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'spielzeit-ohne-launcher-verloren',
    title: 'Spielzeit ging verloren, wenn das Spiel endete, während der Launcher geschlossen war',
    detail:
      'Überlebte Minecraft den Launcher, etwa nach einem Absturz oder Update des Launchers, und ' +
      'endete, bevor er wieder lief, wurde diese Sitzung nie gezählt. Die Spielzeit der Instanz fehlte ' +
      'dann ohne Hinweis.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'startpruefung-falsches-java',
    title: 'Die Prüfung vor dem Start zeigte ein anderes Java als der Start benutzte',
    detail:
      'Mit automatischer Java-Verwaltung zeigte die Übersicht vor dem Start ein vorhandenes, neueres ' +
      'Java an, während der Start selbst das passende Java herunterlud und verwendete. Fehlte Java ' +
      'ganz oder musste ein eigener Pfad noch bestätigt werden, stand dort dauerhaft „Wird geladen“, ' +
      'obwohl nichts geladen wurde.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'log-zeigt-alte-sitzung',
    title: 'Das Log eines neuen Starts begann mit den Zeilen des vorigen',
    detail:
      'Nach einem Absturz und erneutem Start zeigte das Live-Log zuerst den alten Absturz und erst ' +
      'darunter die neue Sitzung. Ob das Spiel wieder abgestürzt war, ließ sich so nicht auf einen ' +
      'Blick erkennen.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'apostroph-in-befehlen',
    title: 'Ein Apostroph in Pfaden oder Argumenten zerlegte den Befehl',
    detail:
      'Ein einzelnes Apostroph, etwa in „C:\\Users\\O\'Brien\\…“ als Befehl vor dem Start oder in einem ' +
      'Java-Argument, teilte den Wert an dieser Stelle in zwei. Zwei Apostrophe in verschiedenen ' +
      'Teilen verschluckten sogar den Text dazwischen.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'spielzeit-zaehlt-standby',
    title: 'Standby und Ruhezustand zählten als Spielzeit',
    detail:
      'Ging ein Laptop mit offenem Spiel in den Standby, zählte die ganze Zeit bis zum Aufwachen als ' +
      'gespielt. Eine Nacht im Standby ergab so eine achtstündige Sitzung.',
    state: 'fixed',
    since: '2026-10-06',
    fixedIn: '1.0.23'
  },
  {
    id: 'beenden-waehrend-reparatur-mod-weg',
    title: 'Den Launcher während einer Reparatur zu schließen konnte einen Mod verschwinden lassen',
    detail:
      'Eine Reparatur legt einen beschädigten Mod kurz beiseite, während sie ihn neu lädt. Wurde der ' +
      'Launcher genau dann geschlossen oder stürzte ab, blieb der Mod unter einem fremden Namen ' +
      'liegen, fehlte im Spiel und verschwand beim nächsten Abgleich aus der Liste. Der Launcher ' +
      'fragte beim Schließen auch nicht nach, ob noch Aufgaben laufen.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'reparatur-laedt-neueste-version',
    title: 'Die Reparatur ersetzte einen Mod durch die neueste statt durch die installierte Version',
    detail:
      'Fehlte ein Mod oder war er beschädigt, lud die Reparatur die neueste passende Version, auch ' +
      'wenn bewusst eine ältere installiert war. In der Liste stand danach weiter die alte Version. ' +
      'Ein ausgeschalteter Mod wurde dabei wieder eingeschaltet, und ein Abbruch mitten in der ' +
      'Reparatur konnte die Angaben schon ersetzter Mods verlieren.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'reparatur-ressourcenpakete',
    title: 'Die Reparatur konnte Ressourcenpakete, Shader und Datenpakete nicht reparieren',
    detail:
      'In Instanzen mit Mod-Loader fand die Reparatur für beschädigte Ressourcenpakete, Shader und ' +
      'Datenpakete nie eine passende Version und meldete sie als inkompatibel.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'oberflaeche-laedt-nicht-unsichtbar',
    title: 'Konnte die Oberfläche nicht geladen werden, blieb ein unsichtbarer Launcher zurück',
    detail:
      'Fehlte eine Datei der Oberfläche, etwa weil ein Virenscanner sie entfernt hatte, erschien eine ' +
      'Fehlermeldung. Danach lief der Launcher unsichtbar weiter, und jeder neue Start zeigte nur ein ' +
      'leeres Fenster, bis man ihn im Task-Manager beendete.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'oberflaeche-neulade-schleife',
    title: 'Eine immer wieder abstürzende Oberfläche lud endlos neu',
    detail:
      'Stürzte die Oberfläche beim Laden ab, etwa wegen eines Grafiktreibers, lud der Launcher sie ' +
      'sofort neu, ohne Begrenzung. Das Fenster flackerte dann dauerhaft, und es wurde jedes Mal ein ' +
      'Fehlerbericht erzeugt.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'aufnahmetaste-still',
    title: 'Die Aufnahmetaste blieb bei einem Fehler stumm',
    detail:
      'Ließ sich eine Aufnahme nicht starten, etwa weil der Aufnahmeordner nicht beschreibbar war, ' +
      'passierte beim Drücken der Taste einfach nichts. Lief die Aufnahme über den ganzen Bildschirm, ' +
      'weil das Spielfenster nicht gefunden wurde, sagte der Hinweis das nicht.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'alle-beheben-loescht-mods',
    title: '„Alle automatisch beheben“ konnte von Hand abgelegte Mods löschen',
    detail:
      'Trugen zwei von Hand abgelegte Mods denselben Namen, schlug die Prüfung vor, das selbst ' +
      'nachzusehen, weil es auch zwei verschiedene Mods sein können. „Alle automatisch beheben“ ' +
      'löschte trotzdem einen davon. Außerdem brach das Beheben ab, sobald ein Fehler sich durch einen ' +
      'vorherigen schon erledigt hatte.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'update-pruefung-fehler-verschwiegen',
    title: 'Gescheiterte Update-Prüfungen erschienen als „Alles aktuell“',
    detail:
      'Ließ sich ein Mod nicht auf Updates prüfen, etwa wegen eines fehlenden CurseForge-Schlüssels ' +
      'oder weil Modrinth zu viele Anfragen ablehnte, zeigte der Launcher trotzdem „Alles aktuell“. ' +
      'Updates wurden so ohne Hinweis übersehen.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'welten-auswahl-geloeschte-welt',
    title: 'Eine gelöschte Welt blockierte die Welten-Auswahl eines Datenpakets',
    detail:
      'War eine Welt, der ein Datenpaket zugeordnet war, inzwischen gelöscht, ließ sich die Auswahl ' +
      'nicht mehr speichern. Die Meldung nannte die gelöschte Welt, die sich aber nicht abwählen ließ.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'versionswahl-zu-streng',
    title: '„Version wählen“ zeigte passende Versionen als unpassend',
    detail:
      'Die Versionsauswahl eines Mods verlangte eine exakt gleiche Minecraft-Version und zeigte eine ' +
      'Version für 1.21 in einer Instanz mit 1.21.1 als unpassend, obwohl die Installation sie selbst ' +
      'gewählt hatte. Bei ausgeschalteten Mods wurde die installierte Version nicht markiert.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'version-waehlen-paket-abgewaehlt',
    title: 'Nach „Version wählen“ war ein Ressourcenpaket oder Shader im Spiel abgewählt',
    detail:
      'Wurde ein ausgewähltes Ressourcenpaket oder ein Shader über „Version wählen“ gegen eine andere ' +
      'Version getauscht, stand im Spiel noch der alte Dateiname. Das Paket war beim nächsten Start ' +
      'ohne Hinweis ausgeschaltet.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'datei-hinzufuegen-meldet-fehler',
    title: '„Datei hinzufügen“ meldete einen Fehler, obwohl die Datei schon kopiert war',
    detail:
      'Erkannte Modrinth eine hinzugefügte Datei, scheiterte aber das Laden ihrer Angaben, erschien ' +
      '„Import fehlgeschlagen“. Die Datei lag trotzdem im Ordner und tauchte später als unbekannter ' +
      'Mod auf. Der Knopf war außerdem auch bei laufendem Spiel aktiv.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'umschalten-gesperrte-datei',
    title: 'Ein- und Ausschalten scheiterte an kurz gesperrten Dateien',
    detail:
      'Hielt ein Virenscanner einen Mod gerade kurz geöffnet, scheiterte das Ein- oder Ausschalten ' +
      'sofort mit einer technischen Meldung, die den Windows-Benutzernamen enthielt. Andere Aktionen ' +
      'versuchen es in diesem Fall kurz darauf noch einmal.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'download-nicht-abbrechbar',
    title: 'Downloads beim Installieren und Aktualisieren ließen sich nicht abbrechen',
    detail:
      '„Abbrechen“ wartete bei einer Installation oder einem Update, bis die laufende Datei fertig ' +
      'geladen war. Bei einer hängenden Verbindung konnte das mehrere Minuten dauern. Brach die ' +
      'Verbindung ab, erschien eine englische technische Meldung.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'entdecken-modpacks-gefiltert',
    title: '„Entdecken“ zeigte Modpacks nur für die Version der ersten Instanz',
    detail:
      'Modpacks bringen ihre eigene Instanz mit, wurden aber nach Minecraft-Version und Mod-Loader der ' +
      'gerade gewählten Instanz gefiltert. Die meisten Modpacks fehlten so auf der ersten Seite. Ohne ' +
      'Instanz ließen sich Modpacks gar nicht installieren, obwohl der Hinweis das versprach.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'entdecken-installieren-bei-laufendem-spiel',
    title: 'Installieren-Knöpfe waren bei laufendem Spiel aktiv',
    detail:
      'In „Entdecken“ und im Projektfenster blieb „Installieren“ aktiv, während die Zielinstanz lief, ' +
      'und scheiterte erst nach dem Klick. Im Mods-Reiter verschwanden die Knöpfe stattdessen ohne ' +
      'Erklärung.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'startbildschirm-alte-versionen',
    title: 'Die eigene Startseite wurde bei Minecraft 1.6 bis 1.12 nie aktiviert',
    detail:
      'Minecraft vor 1.13 führt Ressourcenpakete unter einem anderen Namen als neuere Versionen. Die ' +
      'eigene Startseite wurde dort zwar angelegt, aber nie eingeschaltet.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'anmeldefehler-bei-einrichtung-unsichtbar',
    title: 'Anmeldefehler bei der ersten Einrichtung wurden nicht angezeigt',
    detail:
      'Scheiterte die Anmeldung mit Microsoft während der ersten Einrichtung, schloss sich das ' +
      'Anmeldefenster einfach wieder, ohne Fehlermeldung. Auch Erfolgsmeldungen fehlten dort. ' +
      'Tastenkürzel wie Strg+N wirkten während der Einrichtung und öffneten danach unerwartet Fenster.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'snapshot-einstellung-ohne-wirkung',
    title: 'Die Einstellung „Snapshots in der Versionsliste zeigen“ wirkte nicht',
    detail:
      'Der Assistent für neue Instanzen startete immer ohne Snapshots, egal was in den Einstellungen ' +
      'gewählt war.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'oberflaeche-kleinere-anzeigefehler',
    title: 'Mehrere Anzeigen sagten etwas anderes, als tatsächlich galt',
    detail:
      'Die Startseite zeigte „STARTET…“, während eine Instanz nur eingerichtet wurde, und ihr kleiner ' +
      'Spielen-Knopf blieb dabei aktiv. „Wiederherstellen“ war bei laufenden Instanzen aktiv und ' +
      'scheiterte erst nach der Rückfrage. Viele fehlgeschlagene Aufgaben verdeckten eine neue, ' +
      'laufende. Aufnahmen und Versionslisten, die sich nicht laden ließen, sahen aus wie leer. ' +
      'Bindestriche verschwanden aus Beschreibungen, und Fensterbreiten unter 640 wurden ohne Hinweis ' +
      'zu 854.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'fehlerbericht-ip-hinweis-falsch',
    title: 'Der Hinweis zu Fehlerberichten versprach, die IP-Adresse werde nicht gespeichert',
    detail:
      'Wer Fehlerberichte erlaubt, sendet sie auch an den Launch-Gabi-Server, und der speichert die ' +
      'IP-Adresse zu jedem Bericht. Der Hinweis sagte das Gegenteil und nannte die Empfänger nicht. ' +
      'Außerdem konnten Namen von Instanzen und Welten sowie Pfade außerhalb des Benutzerordners in ' +
      'Berichten stehen.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'ordnerimport-verknuepfungskette',
    title: 'Ein Ordner-Import konnte über verkettete Verknüpfungen fremde Dateien mitkopieren',
    detail:
      'Enthielt ein importierter Ordner eine Verknüpfung, die über eine zweite Verknüpfung nach außen ' +
      'zeigte, kopierte der Import unter Windows ohne Verknüpfungsrecht die Dateien am Ziel mit, etwa ' +
      'aus dem eigenen Dokumente-Ordner. Sie landeten so in der Instanz und später in Sicherungen und ' +
      'Exporten.',
    state: 'fixed',
    since: '2026-10-08',
    fixedIn: '1.0.23'
  },
  {
    id: 'linux-kein-menueeintrag',
    title: 'Unter Linux fehlt der Eintrag im Anwendungsmenü, und das Symbol in der Leiste verschwindet nach jedem Update',
    detail:
      'Launch Gabi ließ sich unter Linux nur starten, indem man die AppImage-Datei selbst öffnete, denn ' +
      'der Launcher legte keinen Eintrag im Anwendungsmenü an. Außerdem trägt die Datei die ' +
      'Versionsnummer im Namen. Jedes Update löscht sie und legt sie unter neuem Namen wieder ab, ' +
      'deshalb verschwand ein an die Leiste angeheftetes Symbol nach jedem Update.',
    state: 'fixed',
    since: '2026-10-20',
    platforms: ['Linux'],
    fixedIn: '1.0.23'
  },
  {
    id: 'linux-verknuepfung-temporaerer-pfad',
    title: 'Unter Linux starteten Desktop-Verknüpfungen von Instanzen nicht',
    detail:
      'Eine Verknüpfung oder ein Startskript (start.sh) für eine Instanz zeigte unter Linux auf einen ' +
      'Ordner, den es nur gibt, solange der Launcher läuft. Nach dem Schließen des Launchers tat ein ' +
      'Klick darauf nichts mehr.',
    state: 'fixed',
    since: '2026-10-20',
    platforms: ['Linux'],
    fixedIn: '1.0.23'
  },
  {
    id: 'cloud-anmeldung-vor-zustimmung',
    title: 'Die Seite Sicherungen meldete sich bei der Cloud an, bevor man dem Hinweis zugestimmt hatte',
    detail:
      'Schon beim Öffnen von Sicherungen bestätigte der Launcher mit einem Microsoft-Konto die ' +
      'Anmeldung bei Mojang und meldete sich mit dem Minecraft-Namen bei der Launch-Gabi-Cloud an. ' +
      'Dort entstand dabei ein Eintrag für das Konto, auch wenn man Cloud-Backups nie nutzen wollte ' +
      'und den Hinweis dazu noch nicht gesehen hatte. Hochgeladen wurde dabei nichts.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.23'
  },
  {
    id: 'cloud-herunterladen-falsches-ziel',
    title: 'Beim Herunterladen eines Cloud-Backups war eine fremde Instanz mit gleichem Namen vorausgewählt',
    detail:
      'Hatte eine Instanz auf diesem PC zufällig denselben Namen wie die im Cloud-Backup, schlug der ' +
      'Launcher vor, das Backup dort einzuspielen, ohne Minecraft-Version und Mod-Loader zu ' +
      'vergleichen. Eine schon getroffene Wahl „Als neue Instanz anlegen“ konnte außerdem von selbst ' +
      'zurückspringen. Lief die Instanz gerade, kam die Meldung dazu erst, nachdem das ganze Backup ' +
      'heruntergeladen war.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.23'
  },
  {
    id: 'cloud-webseite-ordner-fehlen',
    title: 'Ein auf cloud.launchgabi.com hochgeladenes Backup konnte beim Einspielen Welten und Einstellungen beiseiteräumen',
    detail:
      'Über die Webseite hochgeladene Backups tragen keine Liste ihrer Ordner. Der Launcher spielte ' +
      'sie deshalb ein, als enthielten sie Welten und Einstellungen: Er räumte diese beiden Ordner der ' +
      'Instanz beiseite, entpackte aber nur, was im Archiv wirklich unter diesen Namen lag. Steckte im ' +
      'Archiv etwas anderes, fehlten danach Welten und Einstellungen. Die automatische Sicherheitskopie ' +
      'davor enthielt sie noch.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.23'
  },
  {
    id: 'cloud-downloads-sammeln-sich',
    title: 'Heruntergeladene Cloud-Backups blieben für immer auf dem PC liegen',
    detail:
      'Jedes Herunterladen legte eine vollständige Kopie des Cloud-Backups in die Sicherungen der ' +
      'Instanz. Anders als automatische Sicherungen wurden diese Kopien nie aufgeräumt.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.23'
  },
  {
    id: 'instanz-loeschen-verschwindet',
    title: 'Nach einem fehlgeschlagenen Löschen verschwand die Instanz aus der Liste, ihre Welten blieben aber liegen',
    detail:
      'Hielt beim Löschen ein anderes Programm eine Datei der Instanz fest, war die Datei mit den ' +
      'Einstellungen der Instanz oft schon weg. Der Launcher meldete richtig, dass das Löschen nicht ' +
      'vollständig geklappt hat, zeigte die Instanz danach aber gar nicht mehr an. Ein zweiter Versuch ' +
      'war so nicht möglich, und Welten und Mods blieben unsichtbar auf der Festplatte.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.23'
  },
  {
    id: 'uebernommenes-spiel-fremde-pid',
    title: 'Eine Instanz konnte als „läuft noch aus früherer Sitzung“ hängen bleiben',
    detail:
      'Lief ein Spiel beim Neustart des Launchers noch, merkte er es sich anhand der Prozessnummer. ' +
      'Gab Windows diese Nummer nach dem Ende des Spiels an ein anderes Programm weiter, galt die ' +
      'Instanz weiter als laufend, bis dieses Programm endete. Starten ließ sie sich so lange nicht, ' +
      'und auch Updates des Launchers warteten. „Beenden“ hob die Sperre auf.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.23'
  },
  {
    id: 'anmeldung-xbox-ausfall-kein-start',
    title: 'Fiel Xbox Live beim Erneuern der Anmeldung kurz aus, ließ sich das Spiel gar nicht starten',
    detail:
      'Ist die Anmeldung abgelaufen, erneuert der Launcher sie vor dem Start in mehreren Schritten. ' +
      'Antwortete dabei Microsoft nicht, startete das Spiel trotzdem mit der gespeicherten Sitzung, ' +
      'sodass wenigstens Einzelspieler ging. Antworteten erst die späteren Schritte bei Xbox Live ' +
      'oder Minecraft nicht, brach der Start dagegen mit einer technischen Fehlermeldung ab.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.25'
  },
  {
    id: 'bat-wrapper-sonderzeichen',
    title: 'Ein .bat- oder .cmd-Skript als Wrapper konnte Pfade und Argumente verfälschen',
    detail:
      'Ein Skript als Wrapper oder als Befehl vor dem Start läuft unter Windows über cmd.exe. ' +
      'Enthielt ein Pfad oder ein Argument ein Prozentzeichen, ein Anführungszeichen, ein ^ oder ein ' +
      '!, kam es bei Java verändert an. Ein Ordnername wie „100%“ konnte so den Start verhindern.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.25',
    platforms: ['Windows']
  },
  {
    id: 'mrpack-updates-fehlen',
    title: 'Nach dem Import eines Modrinth-Modpacks wurden schon erschienene Updates seiner Mods nicht gefunden',
    detail:
      'Beim Import einer .mrpack-Datei merkte sich der Launcher nicht, wann die mitgelieferten ' +
      'Versionen der Mods erschienen waren. Die Update-Prüfung hielt deshalb alles für aktuell, was ' +
      'vor dem Tag des Imports veröffentlicht wurde, und meldete erst Updates, die danach erschienen.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.25'
  },
  {
    id: 'curseforge-import-pakete-in-mods',
    title: 'Beim Import eines CurseForge-Modpacks konnten Resourcepacks und Shader im Mod-Ordner landen',
    detail:
      'Ob eine Datei aus einem CurseForge-Modpack ein Mod, ein Resourcepack oder ein Shader ist, fragt ' +
      'der Launcher bei CurseForge nach. Scheiterte diese eine Abfrage, etwa weil CurseForge gerade ' +
      'überlastet war, landeten alle Dateien ohne Hinweis im Mod-Ordner. Resourcepacks und Shader ' +
      'wirkten dann im Spiel nicht.',
    state: 'fixed',
    since: '2026-10-25',
    fixedIn: '1.0.25'
  },
  {
    id: 'java-download-macos-linux-startet-nicht',
    title: 'Unter macOS und Linux ließ sich ein vom Launcher geladenes Java nicht starten',
    detail:
      'Fehlt die passende Java-Version auf dem Rechner, lädt der Launcher sie selbst herunter. Unter ' +
      'macOS und Linux entpackte er sie dabei ohne das Recht, die Programmdatei auszuführen, und ' +
      'probierte sie gleich danach aus. Das scheiterte immer mit „Java 25 wurde geladen, lässt sich aber ' +
      'nicht starten“ oder derselben Meldung für eine andere Version. Besonders betroffen ist Minecraft ' +
      '26.1 und neuer, weil kaum jemand Java 25 schon installiert hat. Bis zur Reparatur hilft es, Java ' +
      '25 selbst zu installieren und in den Instanz-Einstellungen auszuwählen.',
    state: 'fixed',
    since: '2026-10-28',
    platforms: ['macOS', 'Linux'],
    fixedIn: '1.0.24'
  },
  {
    id: 'cloud-limit-1-5-gb',
    title: 'Die Cloud nahm weiterhin höchstens 1,5 GB pro Backup an statt bis zu 5 GB',
    detail:
      'Seit 1.0.23 sollen in die Cloud zusammen bis zu 5 GB passen, auch in einem einzigen Backup. So steht ' +
      'es in den Neuerungen. Der Cloud-Server lief aber noch mit der alten Grenze: Ein Backup über 1,5 GB ' +
      'lehnte der Launcher als zu groß ab, und unter Backups stand weiter 1,5 GB als Höchstgröße. Die ' +
      'Änderung am Server war fertig, aber noch nicht eingespielt. Seit dem 1. November 2026 gilt sie auf dem ' +
      'Server, für alle Versionen ab 1.0.23. Ein Update des Launchers braucht es dafür nicht, er richtet sich ' +
      'nach dem, was der Server erlaubt.',
    state: 'fixed',
    since: '2026-11-01',
    fixedIn: '1.0.23'
  },
  {
    id: 'lokale-mods-ohne-updates',
    title: 'Mods, die nicht über die Suche installiert wurden, bekamen nie Updates und blieben beim Versionswechsel alt',
    detail:
      'Ein Mod, der von Hand in den Ordner gelegt oder aus einem anderen Launcher übernommen wurde, steht ' +
      'unter Installiert als „Lokal“. Für solche Mods suchte der Launcher nie nach Updates, auch wenn es ' +
      'sie auf Modrinth gibt, und „Version ändern“ ließ sie unverändert. Nach einem Wechsel auf 26.2 blieb ' +
      'so etwa ein Mod für 1.21.11 in der Instanz, ohne Hinweis, dass er veraltet ist. Auch „Reparieren“ ' +
      'konnte ihn nicht ersetzen.',
    state: 'fixed',
    since: '2026-10-28',
    fixedIn: '1.0.25'
  },
  {
    id: 'versionswechsel-serverfehler-mods-aus',
    title: 'Antwortete Modrinth oder CurseForge bei „Version ändern“ mit einem Fehler, wurden Mods ausgeschaltet',
    detail:
      'War Modrinth oder CurseForge während eines Versionswechsels überlastet oder antwortete mit einem ' +
      'Fehler, galten die betroffenen Mods als nicht prüfbar und wurden ausgeschaltet. Der Wechsel lief ' +
      'trotzdem durch, und die Instanz stand im schlimmsten Fall ohne ihre Mods auf der neuen Version. ' +
      'Ausgeschaltete Mods lassen sich unter Installiert wieder einschalten.',
    state: 'fixed',
    since: '2026-10-28',
    fixedIn: '1.0.25'
  },
  {
    id: 'versionswechsel-gleichzeitig',
    title: 'Kurz nach dem Start von „Version ändern“ konnten ein zweiter Wechsel oder ein Spielstart noch durchgehen',
    detail:
      'Zwischen dem Bestätigen und dem eigentlichen Beginn eines Versionswechsels lag ein kurzer Moment, in ' +
      'dem die Instanz noch nicht als beschäftigt galt. Ein zweiter Wechsel, ein Spielstart oder eine ' +
      'Reparatur konnte in diesem Moment beginnen und gleichzeitig mit dem Wechsel an den Mods arbeiten.',
    state: 'fixed',
    since: '2026-10-28',
    fixedIn: '1.0.25'
  },
  {
    id: 'versionswechsel-alte-updates',
    title: 'Nach „Version ändern“ konnten Updates für die alte Minecraft-Version angeboten werden',
    detail:
      'Lief während eines Versionswechsels gerade eine Update-Prüfung, etwa weil die Seite der Instanz offen ' +
      'war, trug sie danach Updates ein, die sie noch für die alte Version gesucht hatte. „Aktualisieren“ ' +
      'installierte dann eine Fassung für die alte Version.',
    state: 'fixed',
    since: '2026-10-28',
    fixedIn: '1.0.25'
  },
  {
    id: 'versionswechsel-zurueck-bleibt-aus',
    title: 'Beim Zurückwechseln auf die vorige Version blieben ausgeschaltete Mods aus',
    detail:
      'Mods, die „Version ändern“ ausschaltet, weil es sie für die neue Version nicht gibt, blieben auch nach ' +
      'einem Wechsel zurück auf die alte Version ausgeschaltet. Der Überblick zählte sie dabei zu den ' +
      'Einträgen, die schon passen.',
    state: 'fixed',
    since: '2026-10-28',
    fixedIn: '1.0.25'
  },
  {
    id: 'versionswechsel-kleine-fehler',
    title: 'Kleinere Fehler bei „Version ändern“ und beim Java-Fehlergrund',
    detail:
      'Die Seite der Instanz zeigte nach einem Versionswechsel neu installierte Abhängigkeiten erst nach ' +
      'erneutem Öffnen. Die Meldung am Ende zählte auch Mods als ausgeschaltet, die schon aus waren oder ' +
      'sich nicht ausschalten ließen. Schlug die Abfrage des aktuellen Mod-Loaders fehl, sprang der Dialog ' +
      'still auf Vanilla. Eine neuere Beta eines Mods konnte gegen eine ältere Vollversion getauscht werden. ' +
      'Außerdem stand der Grund, warum ein geladenes Java nicht startet, in der englischen Oberfläche auf ' +
      'Deutsch.',
    state: 'fixed',
    since: '2026-10-28',
    fixedIn: '1.0.25'
  },
  {
    id: 'versionswechsel-unterbrochen',
    title: 'Wurde der Launcher während „Version ändern“ geschlossen, blieb die Instanz halb umgestellt zurück',
    detail:
      'Endete der Launcher, während „Version ändern“ die Mods austauschte, etwa durch einen Absturz oder ' +
      'einen ausgeschalteten PC, stand die Instanz weiter auf der alten Version, ein Teil der Mods aber schon ' +
      'auf der neuen. Das Spiel stürzte dann beim Start ab, ohne Hinweis auf den Grund. Ein zweiter Wechsel ' +
      'auf dieselbe Version schließt ihn ab. Außerdem blieb dabei ein Zwischenordner im Cache liegen.',
    state: 'fixed',
    since: '2026-10-29',
    fixedIn: '1.0.25'
  },
  {
    id: 'sicherer-grafikmodus-greift-nicht',
    title: 'Nach wiederholten Abstürzen der Oberfläche startete der Launcher nicht wie angekündigt ohne Grafikbeschleunigung',
    detail:
      'Stürzt die Oberfläche dreimal innerhalb einer Minute ab, hört der Launcher auf, sie neu zu laden, und ' +
      'kündigt an, beim nächsten Start einmal ohne Grafikbeschleunigung zu starten. Das ist der übliche Ausweg, ' +
      'wenn ein Grafiktreiber die Oberfläche abstürzen lässt. Beim nächsten Start scheiterte aber schon das ' +
      'Lesen dieser Vormerkung an einem Fehler im Programm. Der Launcher startete deshalb wieder mit ' +
      'Grafikbeschleunigung, und die Oberfläche stürzte erneut ab.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.25'
  },
  {
    id: 'einstellungen-java-zu-breit',
    title: 'In einem kleinen Fenster ragte die Java-Seite der Einstellungen rechts aus dem Fenster',
    detail:
      'Unter Einstellungen, Java & Leistung stehen die gefundenen Java-Installationen mit ihrem Pfad. Ein ' +
      'gewöhnlicher Pfad wie der einer Eclipse-Adoptium-Installation war in einem kleinen Fenster breiter ' +
      'als der Platz und schob die ganze Seite nach rechts hinaus. Der Schalter „Java automatisch ' +
      'verwalten“ war angeschnitten, und die Karten und der Regler für den Arbeitsspeicher liefen bis an ' +
      'den Fensterrand.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'filterfeld-zusammengedrueckt',
    title: 'Das Filterfeld unter „Installiert“ war auf einen Buchstaben zusammengedrückt',
    detail:
      'Auf der Seite einer Instanz steht unter Installiert neben den Reitern für Mods, Resourcepacks, ' +
      'Shader und Data Packs ein Feld zum Filtern. In der normalen Fenstergröße blieben davon nur die Lupe ' +
      'und ein Buchstabe übrig, in anderen Größen schob es sich unter die Sortierung. Im kleinsten Fenster ' +
      'war auch das Suchfeld unter Instanzen so schmal, dass sein Platzhalter abbrach.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'kleine-darstellungsfehler-oberflaeche',
    title: 'Kleinere Darstellungsfehler in der Oberfläche',
    detail:
      'Auf der Startseite brach unter „Zuletzt gespielt“ die Zahl der Mods ab, und längere Namen endeten ' +
      'früh. Durchsichtige Knöpfe wie „Zurück“ im Einrichtungsassistenten zeigten oben nur einen halben ' +
      'Rahmen. In der Versionsliste eines Projekts standen die Abzeichen Stabil und Beta je nach Datum ' +
      'unterschiedlich weit rechts. Beim Wechsel zwischen Abschnitten der Einstellungen oder Reitern einer ' +
      'Instanz verrutschte der Inhalt um einige Pixel, je nachdem, ob gerade eine Bildlaufleiste da war. ' +
      'Unter „Noch zu laden“ stand die Größe mit Punkt statt Komma, und eine allein stehende Zelle im Raster ' +
      '„Vor dem Start“ ließ daneben eine graue Fläche stehen.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'einrichtung-anmeldung-unsichtbar',
    title: 'Bei der Einrichtung tat „Account hinzufügen“ scheinbar nichts',
    detail:
      'Im letzten Schritt der Einrichtung beim ersten Start öffnet „Account hinzufügen“ das Fenster zum ' +
      'Anmelden. Es ging aber hinter dem Einrichtungsassistenten auf und blieb unsichtbar, der Knopf schien ' +
      'nicht zu reagieren. Dasselbe galt für „Verwalten“, wenn schon ein Konto angemeldet war, und für ' +
      'Meldungen, die während der Einrichtung erschienen. Wer den Schritt übersprang, konnte sich danach ' +
      'wie gewohnt über die Seitenleiste anmelden.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'abhaengigkeit-anderer-loader',
    title: 'Für manche Mods wollte der Launcher eine Abhängigkeit für einen anderen Mod-Loader installieren, was immer scheiterte',
    detail:
      'Manche Mods führen bei Modrinth die Abhängigkeiten aller Mod-Loader zusammen auf. Zoomify für Fabric ' +
      'nennt so auch KotlinLangForge, das es nur für Forge und NeoForge gibt. Der Launcher versuchte beim ' +
      'Installieren, auch diese Abhängigkeit zu laden, und die Kompatibilitätsprüfung zeigte sie als fehlend ' +
      'mit einem Knopf zum Beheben an. Der Knopf scheiterte jedes Mal mit „Für KotlinLangForge gibt es keine ' +
      'Version für Minecraft 26.2 (fabric)“. Das Spiel selbst braucht diese Abhängigkeit nicht, der Hinweis ' +
      'lässt sich ignorieren. Seit 1.0.26 erkennt der Launcher solche Abhängigkeiten, installiert sie nicht ' +
      'und meldet sie nicht mehr als fehlend.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'aeltere-modversion-update-frage',
    title: 'Nach dem Wechsel auf eine ältere Mod-Version fragte der Launcher bei jedem Start nach einem Update',
    detail:
      'Wer über „Version wählen“ bewusst eine ältere Version eines Mods eingesetzt hat, bekam vor jedem ' +
      'Spielstart den Hinweis „Mods sind veraltet“ und musste jedes Mal „Nicht jetzt“ drücken. Der Launcher ' +
      'merkte sich die Wahl nicht. „Jetzt aktualisieren“ und „Alle aktualisieren“ setzten den Mod außerdem ' +
      'wieder auf die neueste Version und machten den Wechsel so rückgängig. Bis zur Reparatur bleibt die ' +
      'ältere Version erhalten, solange du bei diesem Hinweis „Nicht jetzt“ wählst.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'seite-nach-automatisch-beheben-veraltet',
    title: 'Nach „Automatisch beheben“ zeigte die Seite der Instanz noch den alten Stand',
    detail:
      'Wer auf der Seite einer Instanz auf Spielen drückte und im Fenster „Problem gefunden“ „Automatisch ' +
      'beheben“ wählte, sah danach in der Mod-Liste und unter Mod-Kompatibilität weiter den Stand von vorher, ' +
      'etwa das schon gelöste Problem oder einen fehlenden Mod, der längst installiert war. Behoben war es ' +
      'trotzdem. Die Seite einmal verlassen und wieder öffnen zeigte den richtigen Stand.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'java-25-knopf-fehlt',
    title: 'Unter Java & Leistung ließ sich Java 25 nicht laden, das Minecraft 26 braucht',
    detail:
      'Wer „Java automatisch verwalten“ ausgeschaltet hat, konnte dort nur Java 8, 17 und 21 laden. Minecraft ' +
      '26.1 und neuer braucht aber Java 25. Mit eingeschalteter automatischer Verwaltung lädt der Launcher ' +
      'Java 25 von selbst, dort war nichts davon zu merken.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'ram-hinweis-nennt-windows',
    title: 'Der Hinweis zum Arbeitsspeicher nannte auch auf macOS und Linux Windows',
    detail:
      'Unter Java & Leistung stand beim Arbeitsspeicher, man solle mindestens 2 bis 4 GB für Windows übrig ' +
      'lassen, auch auf dem Mac und unter Linux. Gemeint war das jeweilige Betriebssystem.',
    state: 'fixed',
    since: '2026-11-02',
    fixedIn: '1.0.26'
  },
  {
    id: 'altes-java-ohne-hilfsrechte',
    title: 'Unter macOS und Linux konnten Minecraft und Mods keine anderen Programme öffnen',
    detail:
      'Ein Java, das der Launcher vor Version 1.0.25 heruntergeladen hat, bekam eine Hilfsdatei ohne das ' +
      'Recht, ausgeführt zu werden. Minecraft startete trotzdem, aber alles, was aus dem Spiel heraus ein ' +
      'anderes Programm aufruft, scheiterte mit „posix_spawn failed, error: 13“ im Log: zum Beispiel Links ' +
      'und Ordner aus dem Spiel öffnen, das Update-Fenster von Essential oder die Grafikkarten-Erkennung von ' +
      'Sodium. Seit 1.0.25 geladenes Java ist in Ordnung, ein schon vorhandenes wurde aber nicht nachgebessert.',
    state: 'fixed',
    since: '2026-11-02',
    platforms: ['macOS', 'Linux'],
    fixedIn: '1.0.26'
  },
  {
    id: 'mod-update-braucht-neueren-loader',
    title: 'Ein Mod-Update konnte eine Version einspielen, die einen neueren Fabric Loader verlangt',
    detail:
      'Modrinth sagt beim Update nicht, welchen Mod-Loader eine neue Version mindestens braucht. So kam ' +
      'etwa Fabric Language Kotlin 1.14 auf Instanzen mit Fabric Loader 0.19.3, verlangt aber 0.19.5 oder ' +
      'neuer, und Minecraft startete danach nicht mehr. Abhilfe: per Rechtsklick auf den Mod „Version ' +
      'wählen…“ und die vorherige Version nehmen, oder die Instanz über „Version ändern“ auf einen neueren ' +
      'Fabric Loader stellen. Seit 1.0.26 liest der Launcher vor jedem Update und jeder Installation aus der ' +
      'Datei selbst, welchen Fabric Loader sie braucht, und nimmt sonst die neueste Version, die passt.',
    state: 'fixed',
    since: '2026-11-03',
    fixedIn: '1.0.26'
  },
  {
    id: 'absturzhilfe-version-braucht-neueren-loader',
    title: 'Die Absturzhilfe konnte eine Mod-Version vorschlagen, die selbst einen neueren Fabric Loader braucht',
    detail:
      'Verlangte ein Mod eine neuere Version eines anderen Mods, schlug die Absturzhilfe die neueste ' +
      'passende vor, ohne zu prüfen, welchen Fabric Loader diese selbst braucht. Bei Fabric Language ' +
      'Kotlin war das 1.14, das Fabric Loader 0.19.5 verlangt, und das Spiel stürzte danach wieder ab. ' +
      'Betrifft nur die Beta 1.0.26-beta.3. Abhilfe: per Rechtsklick „Version wählen…“ die höchste Version ' +
      'nehmen, die noch zum eigenen Fabric Loader passt. Seit 1.0.26 schlägt die Absturzhilfe nur noch ' +
      'Versionen vor, die zum Fabric Loader der Instanz passen.',
    state: 'fixed',
    since: '2026-11-03',
    fixedIn: '1.0.26'
  },
  {
    id: 'versionswechsel-festgehaltene-mods',
    title: '„Version ändern“ tauschte festgehaltene Mods aus, auch wenn sie schon passten',
    detail:
      'Wer einen Mod per Rechtsklick auf einer Version festgehalten hatte und danach nur den Mod-Loader ' +
      'oder eine passende Minecraft-Version wechselte, bekam den Mod trotzdem auf die neueste Version ' +
      'getauscht, und das Festhalten war weg. Betrifft nur die Betas von 1.0.26.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'cloud-backup-falsche-version',
    title: 'Ein Cloud-Backup trug die Minecraft-Version, die die Instanz beim Hochladen hatte, nicht die der Sicherung',
    detail:
      'Wurde eine Instanz nach dem Sichern per „Version ändern“ umgestellt und die ältere Sicherung erst ' +
      'danach in die Cloud geladen, stand dort die neue Version. Beim Herunterladen als neue Instanz ' +
      'entstand dann eine Instanz mit der falschen Minecraft-Version und den Mods der alten, die nicht ' +
      'starteten. Ab 1.0.26 merkt sich jede neue Sicherung ihre Version. Sicherungen von früher kennen sie ' +
      'nicht und tragen weiter die Version, die die Instanz beim Hochladen hat.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'cloud-backup-ohne-mods-unklar',
    title: 'Beim Hoch- und Herunterladen von Cloud-Backups stand nirgends, dass eine Standard-Sicherung keine Mods enthält',
    detail:
      'Eine Sicherung enthält ohne Auswahl nur Welten und Konfiguration. Wer so eine Sicherung in die ' +
      'Cloud legte und auf einem anderen PC als neue Instanz herunterlud, bekam eine Instanz ohne Mods, ' +
      'ohne dass vorher irgendwo ein Hinweis darauf stand.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'absturzhilfe-fabric-api-module',
    title: 'Die Absturzhilfe hielt Teilmodule der Fabric API für von Hand hinzugefügte Dateien',
    detail:
      'Verlangte ein Mod eine neuere Version eines Teils der Fabric API, etwa „fabric-rendering-v1“, ' +
      'schrieb die Absturzhilfe, die Datei sei von Hand hinzugefügt, und bot keinen Knopf an. Richtig ' +
      'wäre gewesen, Fabric API selbst zu aktualisieren. Betrifft nur die Betas von 1.0.26.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'befehl-vor-start-haengt',
    title: 'Ein „Befehl vor dem Start“ mit viel Ausgabe hielt den Spielstart fünf Minuten auf',
    detail:
      'Gab der eigene Befehl vor dem Start viel Text aus, etwa ein Sync-Skript, blieb er hängen, weil ' +
      'der Launcher seine Ausgabe nie las. Der Start wartete dann fünf Minuten und brach ab. Die Ausgabe ' +
      'des Befehls stand außerdem nirgends im Log.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'java-argument-jar-ohne-rueckfrage',
    title: 'Eigene Java-Argumente, die ein anderes Programm starten, liefen ohne Rückfrage',
    detail:
      'Java-Argumente, die fremden Programmcode laden, fragen vor dem ersten Start nach. „-jar“ und ' +
      '„-m“ fehlten in dieser Prüfung. Eine Instanz aus fremder Quelle mit einem solchen Argument hätte ' +
      'damit statt Minecraft ein anderes Programm starten können.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'wiederherstellung-rueckgaengig-nach-neustart',
    title: 'Scheiterte nach einer Wiederherstellung das Aufräumen, machte der nächste Start sie rückgängig',
    detail:
      'Hielt ein Virenscanner nach einer erfolgreichen Wiederherstellung eine Datei im Zwischenordner ' +
      'fest, blieb dort der Vermerk einer laufenden Wiederherstellung liegen. Der nächste Start des ' +
      'Launchers hielt sie für abgebrochen und stellte ohne Hinweis den Stand von davor wieder her. ' +
      'Zwischenordner, die halb gelöscht liegen blieben, wurden außerdem nie aufgeräumt.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'mod-update-alte-datei-bleibt',
    title: 'Konnte bei einem Mod-Update die alte Datei nicht gelöscht werden, war der Mod danach doppelt da',
    detail:
      'Hielt etwa ein Virenscanner die alte Datei eines Mods fest, meldete das Update trotzdem Erfolg. ' +
      'Die alte Datei blieb im Mod-Ordner, tauchte beim nächsten Abgleich als zweiter Mod auf, und das ' +
      'Spiel startete mit dem Duplikat nicht.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'instanzseite-nach-spielen-veraltet',
    title: 'Die Seite einer Instanz zeigte nach dem Spielen noch die alte Spielzeit',
    detail:
      'Wer von der Seite einer Instanz aus spielte und danach dort blieb, sah unter Statistik und „Vor ' +
      'dem Start“ weiter den Stand von vor dem Spiel, etwa Spielzeit, Sitzungen und „Zuletzt gespielt“. ' +
      'Erst Verlassen und wieder Öffnen zeigte den richtigen Stand.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'leere-loader-version-immer-neueste',
    title: 'Instanzen ohne feste Loader-Version bekamen bei jedem Start ungefragt den neuesten Mod-Loader',
    detail:
      'Scheiterte die erste Einrichtung einer Instanz, bevor sie die Version des Mod-Loaders festlegen ' +
      'konnte, etwa bei einem Import ohne Internet, blieb diese leer. Spätere Starts und die Reparatur ' +
      'nahmen dann jedes Mal den neuesten Loader, ohne ihn sich zu merken, und richteten bei Forge und ' +
      'NeoForge jeden neuen Build still neu ein.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'reparatur-abgebrochener-loader-wechsel',
    title: 'Die Reparatur meldete einen abgebrochenen Wechsel des Mod-Loaders als gelöst, obwohl Mods beider Loader gemischt blieben',
    detail:
      'Wurde „Version ändern“ von einem Mod-Loader auf einen anderen bei gleicher Minecraft-Version ' +
      'mittendrin abgebrochen, etwa weil der Launcher geschlossen wurde, prüfte die Reparatur nur die ' +
      'Minecraft-Version der Mods. Die schon getauschten Mods für den anderen Loader blieben liegen, und ' +
      'das Spiel stürzte danach ab.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'kleinere-fehler-tiefensuche-november',
    title: 'Eine Reihe kleinerer Fehler, gefunden bei einer Tiefensuche im November',
    detail:
      'Sicherungen hießen nach der Uhrzeit in UTC statt der eigenen. Nach einem Absturz unter macOS und ' +
      'Linux stand „Code null“ in der Meldung. Ein Link auf einen Bereich der Einstellungen tat beim ' +
      'zweiten Klick nichts. Tastenkürzel öffneten Fenster über einem offenen Dialog. „Spielen“ in der ' +
      'Befehlssuche gab bei einer startenden Instanz keine Rückmeldung. „Hintergrund entfernen“ ließ die ' +
      'Leiste „ungespeichert“ stehen. „Java laden“ zeigte keinen Fortschritt. Eine ausgeschaltete ' +
      'Abhängigkeit wurde beim Installieren ' +
      'nicht wieder eingeschaltet. Ein Modpack mit unbekanntem Mod-Loader wurde still als Vanilla ' +
      'importiert. Fehlerberichte machten aus vierteiligen Versionsnummern eine IP-Adresse. Wer das ' +
      'Beta-Programm während einer Erneuerung verließ, war danach wieder dabei.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'kleinere-fehler-absturzhilfe-beta',
    title: 'Kleinere Fehler der Absturzhilfe und des Loader-Hinweises in den Betas',
    detail:
      'Ein Vorschlag „Mod fehlt“ blieb stehen, nachdem der Mod von Hand installiert war. Nach einem sehr ' +
      'schnellen Neustart konnte der Bericht des vorigen Absturzes erscheinen. Verlangten zwei Mods ' +
      'unterschiedliche Versionen desselben Mods, wurde nur die erste beachtet. Der Hinweis auf einen ' +
      'neueren Mod-Loader verschwand, wenn die Abfrage einmal scheiterte, und sein Knopf prüfte nicht, ob ' +
      'gerade eine Reparatur oder Wiederherstellung lief. Betrifft nur die Betas von 1.0.26.',
    state: 'fixed',
    since: '2026-11-11',
    fixedIn: '1.0.26'
  },
  {
    id: 'java-16-fehlt-fuer-1-17',
    title: 'Minecraft 1.17 und 1.17.1 starteten nicht, weil sich Java 16 nicht laden ließ',
    detail:
      'Minecraft 1.17 und 1.17.1 verlangen Java 16. Der Launcher lädt Java beim Start selbst, fragt dafür ' +
      'aber eine schlanke Laufzeit an, die es für Java 16 auf keinem System gibt. Der Start brach deshalb ' +
      'mit „Für Java 16 gibt es kein Paket für dieses System“ ab, unter Windows, macOS und Linux. Abhilfe: ' +
      'in den Einstellungen unter Java „Java 17“ laden und es in den Einstellungen der Instanz als ' +
      'Java-Version auswählen. Minecraft 1.17 läuft auch mit Java 17. Seit 1.0.26 lädt der Launcher in ' +
      'dem Fall das vollständige Java 16.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'loader-abfrage-alte-version-netzfehler',
    title: 'Für Minecraft-Versionen ohne Fabric oder Quilt meldete der Assistent einen Verbindungsfehler',
    detail:
      'Wer beim Anlegen einer Instanz eine Version wählte, für die es Fabric oder Quilt nicht gibt, etwa ' +
      '1.12.2, 1.8.9 oder einen Snapshot, sah bei beiden „Abfrage fehlgeschlagen“ und den Hinweis, das ' +
      'liege vermutlich an der Internetverbindung. „Erneut versuchen“ half nie, denn diese Loader gibt es ' +
      'für die Version schlicht nicht. Forge, NeoForge und Vanilla ließen sich davon unberührt wählen.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'absturzhilfe-fabric-api-fehlt-ganz',
    title: 'Fehlte die Fabric API ganz, schickte die Absturzhilfe auf eine Suche ohne Ergebnis',
    detail:
      'Stürzte das Spiel ab, weil die Fabric API fehlte, nannte die Absturzhilfe nur den Namen eines ' +
      'ihrer Teile, etwa „fabric-resource-loader-v0“, und riet, ihn unter „Inhalte finden“ zu suchen. ' +
      'Dort gibt es ihn nicht, und einen Knopf zum Beheben gab es nicht. Auch nach dem Installieren der ' +
      'Fabric API blieb der Start blockiert. Abhilfe: Fabric API unter „Inhalte finden“ installieren und ' +
      'dann „Trotzdem starten“ wählen.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'quilt-fabric-api-nicht-erkannt',
    title: 'In Quilt-Instanzen wurde die Quilted Fabric API nicht als Fabric API erkannt',
    detail:
      'Die Quilted Fabric API gibt sich gegenüber anderen Mods als Fabric API aus. Der Launcher wusste ' +
      'das nicht: Verlangte ein Mod die Fabric API, lud er sie beim Installieren zusätzlich, und war das ' +
      'automatische Laden von Abhängigkeiten aus, blockierte die Prüfung vor dem Start mit „benötigt ' +
      'Fabric API“. Abhilfe: „Trotzdem starten“.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'sicherung-bei-offener-welt',
    title: 'Eine Sicherung scheiterte immer, solange im Spiel eine Welt geöffnet war',
    detail:
      'Minecraft sperrt in jeder geöffneten Welt eine kleine Datei namens session.lock. Die Sicherung ' +
      'konnte sie nicht lesen und brach mit „wurde während der Sicherung von einem anderen Programm ' +
      'gesperrt“ ab. Im Hauptmenü des Spiels oder bei geschlossenem Spiel klappte es. Für eine ' +
      'Wiederherstellung wird diese Datei nicht gebraucht.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26',
    platforms: ['Windows']
  },
  {
    id: 'fehlerbericht-ipv6-adressen',
    title: 'Fehlerberichte entfernten IPv6-Adressen in Kurzschreibweise nicht',
    detail:
      'Vor dem Versenden entfernt der Launcher IP-Adressen aus einem Fehlerbericht. IPv6-Adressen in der ' +
      'üblichen Kurzschreibweise mit „::“, etwa 2001:db8::1, erkannte er nicht, sie blieben im Bericht ' +
      'stehen. Betrifft nur Berichte, die eine solche Adresse enthalten, etwa nach einem Verbindungsfehler.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'beta-verlassen-update-bleibt',
    title: 'Nach dem Verlassen des Beta-Programms blieb ein schon angebotenes Beta-Update bestehen',
    detail:
      'Wer das Beta-Programm verließ, während schon eine Beta als Update angeboten oder heruntergeladen ' +
      'war, bekam sie trotzdem weiter angeboten und konnte sie installieren, bis der Launcher neu ' +
      'gestartet wurde. Der Hinweis beim Verlassen versprach ab sofort wieder die normalen Updates.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'welten-reiter-nach-spielen-veraltet',
    title: 'Der Reiter „Welten“ zeigte nach dem Spielen nicht die neuen Welten',
    detail:
      'Wer auf der Seite einer Instanz im Reiter „Welten“ blieb, während er spielte, sah danach weder neue ' +
      'Welten noch die neue Größe oder „Zuletzt gespielt“. Erst ein Wechsel des Reiters zeigte den ' +
      'richtigen Stand. Dasselbe galt für Screenshots im Reiter „Aufnahmen“.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'kleinere-fehler-tiefensuche-13-november',
    title: 'Kleinere Fehler aus der zweiten Tiefensuche im November',
    detail:
      'Hielt ein Virenscanner einen Mod beim Ein- oder Ausschalten kurz fest, konnte eine gleichzeitige ' +
      'Installation aus der Mod-Liste verschwinden. „Abbrechen“ beim Spielstart wirkte nicht mehr, sobald ' +
      'die Dateien geprüft waren, und Minecraft startete trotzdem. Der Befehl vor dem Start lief schon, ' +
      'bevor nach Umgebungsvariablen und Wrapper-Befehl gefragt wurde. Konnte Java nicht gestartet werden, ' +
      'stand dort eine englische Systemmeldung mit dem Dateipfad. Ein Wrapper-Befehl, der sich sofort ' +
      'beendete, landete vollständig im Protokoll. Ein Abbrechen von „Java laden“ nach dem Download ' +
      'wirkte nicht, Java wurde trotzdem fertig installiert, und ein sofortiger neuer Versuch konnte sich ' +
      'mit der abgebrochenen Installation in die Quere kommen. Ein Cloud-Backup mit einem unbekannten ' +
      'Mod-Loader wurde als neue Instanz angelegt, die sich nie einrichten ließ, und das Herunterladen ' +
      'galt trotzdem als gelungen. Blieb die Verbindung beim Hoch- oder Herunterladen ohne Fehler stehen, ' +
      'hing die Aufgabe bis zum Abbrechen von Hand. Eine Instanz ohne festgelegte Loader-Version wurde als ' +
      'Modpack ohne Loader-Version exportiert, das andere Launcher und dieser selbst ablehnten, und das ' +
      'eigene Startseiten-Paket des Launchers ging im Export mit. War die Datei mit den Accounts ' +
      'beschädigt, mussten alle Microsoft-Konten neu angemeldet werden. Wählte man ein gerade entferntes ' +
      'Konto in einer zweiten Ansicht, wurde ein anderes Konto aktiv, das man nie gewählt hatte. Ein ' +
      'präparierter launchgabi-Link von einer Webseite konnte zusätzliche Angaben in die Navigation des ' +
      'Launchers schmuggeln. Schickte der NeoForge- oder Forge-Server einmal eine unerwartete Antwort, ' +
      'zeigte NeoForge bis zu einer halben Stunde lang „Abfrage fehlgeschlagen“, und Forge verlor bis zu ' +
      'einer Stunde lang die Markierung „empfohlen“. Die Vorschau von „Version ändern“ zählte von Hand ' +
      'ausgeschaltete Mods zu denen, die der Wechsel ausschaltet. Wurde der Launcher mitten in einem ' +
      'Versionswechsel geschlossen, blieben Mods ausgeschaltet, ohne beim Zurückwechseln wieder anzugehen. ' +
      'Was man in den Instanz-Einstellungen tippte, während gespeichert wurde, galt als gespeichert und ging ' +
      'beim Verlassen der Seite ohne Rückfrage verloren. Die Prüfung vor dem Start konnte kurz nach einer ' +
      'Änderung wieder den alten Stand zeigen. Scheiterte ein Datenpaket beim Installieren, schloss sich die ' +
      'Weltauswahl, und die gewählten Welten waren weg. Unter „Entdecken“ galt ein Projekt nach dem Wechsel ' +
      'der Zielinstanz auch dort als „wird installiert“. Startete man nach einem Absturz sehr schnell neu, ' +
      'konnte die noch laufende Auswertung des alten Absturzes den neuen Start blockieren. Ließ sich beim ' +
      'Aufräumen alter automatischer Sicherungen eine Datei nicht löschen, blieben schon gelöschte in der ' +
      'Liste stehen. Trat man dem Beta-Programm bei, während gerade nach Updates gesucht wurde, erschien ' +
      'die Beta erst bei der nächsten Suche Stunden später. Löschte man eine Instanz noch während ihrer ' +
      'Einrichtung und legte gleich eine gleichnamige an, galt die neue als eingerichtet, sobald die alte ' +
      'fertig war. Wurde das Beenden abgelehnt, weil noch ein Spiel lief, kam das Launcher-Fenster nach ' +
      'dem Schließen des Protokollfensters nicht zurück.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'forge-installer-bibliotheken-doppelt',
    title: 'Forge ließ sich auf einem PC, auf dem es noch nie eingerichtet war, nicht installieren',
    detail:
      'Der Forge-Installer braucht für seine Arbeitsschritte manche Bibliotheken in mehreren Versionen ' +
      'gleichzeitig. Der Launcher lud davon jeweils nur die erste Version, und die Einrichtung brach mit ' +
      '„Forge-Installationsschritt 1 fehlgeschlagen“ und einer langen technischen Meldung ab. Nachgestellt ' +
      'mit Forge für Minecraft 1.20.1. Die Installer aller geprüften Forge- und NeoForge-Versionen ab 1.16.5 ' +
      'listen ihre Bibliotheken auf dieselbe Weise. Seit 1.0.26 lädt der Launcher jede Version, die der ' +
      'Installer braucht; Forge 1.20.1 und NeoForge 21.1 ließen sich damit auf einem leeren PC einrichten.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'cloud-download-sofort-weggeraeumt',
    title: 'Ein Cloud-Backup verschwand direkt nach dem Herunterladen in eine bestehende Instanz',
    detail:
      'Lagen in einer Instanz schon zwei aus der Cloud geladene Sicherungen, die neuer waren als die gerade ' +
      'geladene, räumte der Launcher die neue sofort wieder weg, bevor sie eingespielt wurde. Die ' +
      'Wiederherstellung meldete dann „Sicherung nicht gefunden“. Die Sicherung in der Cloud blieb erhalten.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'startskript-umlaute-im-pfad',
    title: 'Das Start-Skript einer Instanz fand den Launcher nicht, wenn der Windows-Benutzername Umlaute hat',
    detail:
      'Die Datei start.bat, die der Launcher für eine Instanz anlegen kann, enthält den Pfad zum Launcher. ' +
      'Steht darin ein Umlaut oder ein anderes besonderes Zeichen, etwa in C:\\Users\\Jürgen, las Windows ' +
      'den Pfad falsch, und ein Doppelklick startete nichts. Ein schon angelegtes Skript muss nach dem Update ' +
      'einmal neu erstellt werden.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26',
    platforms: ['Windows']
  },
  {
    id: 'modpack-ungueltiger-dateiname',
    title: 'Eine einzige Datei mit einem unter Windows ungültigen Namen brach den ganzen Modpack-Import ab',
    detail:
      'Modpacks, die unter Linux oder macOS gebaut wurden, können Dateinamen mit Zeichen wie ? | " < > * ' +
      'enthalten. Windows erlaubt solche Namen nicht, und der Import brach an dieser einen Datei ab, statt sie ' +
      'zu überspringen. Schon entpackte Dateien blieben im Spielordner liegen.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26',
    platforms: ['Windows']
  },
  {
    id: 'offline-start-blockiert-abhaengigkeit',
    title: 'Ohne Internet konnte die Prüfung vor dem Start das Spiel mit „benötigt P7dR8mSH“ blockieren',
    detail:
      'Kam eine benötigte Abhängigkeit von Hand in den Mods-Ordner oder vom anderen Anbieter, etwa Fabric API ' +
      'von Modrinth für einen Mod von CurseForge, erkennt die Prüfung sie nur über ihren Namen, und den fragt ' +
      'sie im Internet nach. Ohne Verbindung meldete sie die Abhängigkeit als fehlend, mit einer ' +
      'unverständlichen Kennung statt des Namens, und blockierte den Start. Abhilfe: „Trotzdem starten“.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'modpack-zip-bombe',
    title: 'Ein präpariertes Modpack konnte den Launcher einfrieren und den Arbeitsspeicher füllen',
    detail:
      'Ein Archiv kann für eine Datei eine Größe von null angeben, die beim Entpacken auf Gigabytes ' +
      'anwächst. Die Größenprüfung des Launchers verließ sich auf diese Angabe. Schon das Öffnen eines so ' +
      'präparierten Modpacks von 1,5 MB ließ den Launcher etwa 20 Sekunden hängen und über 3 GB ' +
      'Arbeitsspeicher belegen, ein größeres entsprechend länger. ' +
      'Betrifft nur Modpacks aus unbekannter Quelle.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'ordner-import-verknuepfung-schleife',
    title: 'Der Import eines Ordners mit einer Verknüpfung auf sich selbst kopierte alles vielfach',
    detail:
      'Enthielt ein Instanzordner aus einem anderen Launcher eine Ordnerverknüpfung (Junction), die auf ' +
      'einen Ordner darüber zeigt, folgte der Import ihr immer wieder und kopierte Welten und Mods ' +
      'ungefähr zwanzigfach, bis zur maximalen Pfadlänge oder einer vollen Festplatte.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26',
    platforms: ['Windows']
  },
  {
    id: 'kleinere-fehler-tiefensuche-3',
    title: 'Kleinere Fehler aus der dritten Tiefensuche im November',
    detail:
      'Die Snapshots 22w18a und 22w19a ließen sich unter Windows und macOS nicht installieren. Dateien mit ' +
      'Namen wie nul, aux.txt oder einem Punkt am Ende aus einem Modpack ließen sich danach im Explorer ' +
      'nicht mehr löschen. Beim Import eines echten .minecraft-Ordners wurden auch dessen Java-Laufzeiten ' +
      'und die Konto-Datei des offiziellen Launchers in die Instanz kopiert, und war dort zuletzt eine ' +
      'Version ohne Mod-Loader gespielt worden, aber Mods im Ordner, wurde eine ältere Version mit Loader ' +
      'gewählt. Schreibgeschützte Dateien blieben nach dem Import schreibgeschützt. „Einstellungen ' +
      'zurücksetzen“ vergaß die Zustimmung zu Cloud-Backups. Die Versionsauswahl zeigte mit Snapshots nur ' +
      'die neuesten 200 Einträge, ohne darauf hinzuweisen. Die automatische Sicherung nach dem Spielen ' +
      'unterblieb mit einer Warnung, wenn gleich danach Mods installiert wurden. Ein nicht mehr vorhandener Forge-Build ' +
      'meldete „versuche es später erneut“. Ohne Internet zeigte die Prüfung vor dem Start bei manchen ' +
      'Snapshots die falsche Java-Version an. Die eigene Startseite (Beta) bekam bei Snapshots und ' +
      'Aprilscherz-Versionen ein falsches Paketformat.',
    state: 'fixed',
    since: '2026-11-13',
    fixedIn: '1.0.26'
  },
  {
    id: 'curseforge-viele-dateien',
    title: 'Bei CurseForge-Mods mit sehr vielen Dateien fand der Launcher manche Versionen nicht',
    detail:
      'Der Launcher liest von einem CurseForge-Projekt höchstens 750 Dateien. Große Mods haben mehr, Just ' +
      'Enough Items zum Beispiel über 3800. Was darüber hinausgeht, sah der Launcher nicht, und er meldete ' +
      'dann „keine Version für diese Minecraft-Version“, obwohl es eine gibt, oder bot kein Update an. ' +
      'Abhilfe: denselben Mod von Modrinth installieren, falls es ihn dort gibt. Seit 1.0.26 fragt der ' +
      'Launcher CurseForge gezielt nach der eigenen Minecraft-Version und eine bestimmte Datei direkt ab.',
    state: 'fixed',
    since: '2026-11-14',
    fixedIn: '1.0.26'
  },
  {
    id: 'modpack-ueber-2-gb',
    title: 'Modpacks über 2 GB ließen sich nicht importieren',
    detail:
      'Ein gültiges Modpack, das größer als 2 GB ist, etwa mit mitgelieferten Welten, wurde mit „Das ist kein ' +
      'gültiges .mrpack-Archiv“ abgelehnt. Der Launcher liest das Archiv zum Prüfen als Ganzes in den ' +
      'Speicher, und das geht nur bis 2 GB. Seit 1.0.26 liest er große Modpacks Datei für Datei.',
    state: 'fixed',
    since: '2026-11-14',
    fixedIn: '1.0.26'
  },
  {
    id: 'tote-verbindung-vier-minuten',
    title: 'Bei einer Verbindung ohne Antwort wartete der Launcher rund vier Minuten',
    detail:
      'Hing die Internetverbindung, ohne einen Fehler zu melden, etwa in einem WLAN mit Anmeldeseite oder bei ' +
      'schlechtem Empfang, versuchte der Launcher eine Abfrage viermal mit je einer Minute Wartezeit, bevor er ' +
      'auf seinen gespeicherten Stand zurückgriff. Die Versionsauswahl oder der Start hingen so lange. ' +
      'Nachgemessen: 243 Sekunden. Seit 1.0.26 greift er nach spätestens 20 Sekunden auf den gespeicherten ' +
      'Stand zurück.',
    state: 'fixed',
    since: '2026-11-14',
    fixedIn: '1.0.26'
  },
  {
    id: 'apple-silicon-minecraft-1-18',
    title: 'Auf Macs mit Apple-Chip startete Minecraft 1.18 bis 1.18.2 nicht',
    detail:
      'Diese Versionen bringen ihre Grafik-Bibliotheken nur für Intel-Prozessoren mit. Der Launcher lädt auf ' +
      'einem Mac mit Apple-Chip aber ein Java für Apple-Chips, und das kann diese Bibliotheken nicht laden. ' +
      'Mojangs eigener Launcher nimmt für diese Versionen ein Java für Intel, das über Rosetta läuft. Dasselbe ' +
      'trifft ältere Versionen, wenn ein Java 8 für Apple-Chips installiert ist. Ab Minecraft 1.19 nicht ' +
      'betroffen. Abhilfe: ein Java 17 für Intel (x64) installieren und es in den Einstellungen der Instanz ' +
      'auswählen.',
    state: 'investigating',
    since: '2026-11-14',
    platforms: ['macOS']
  },
  {
    id: 'appimage-ubuntu-24',
    title: 'Unter Ubuntu 24.04 und neuer startete der Launcher als AppImage nicht',
    detail:
      'Ubuntu erlaubt Programmen seit 24.04 bestimmte Schutzfunktionen nur noch mit einer eigenen Freigabe, ' +
      'die ein AppImage nicht mitbringen kann. Die Oberfläche des Launchers bricht deshalb schon vor dem ' +
      'ersten Fenster ab. Das betrifft alle Programme, die wie der Launcher auf Electron aufbauen. Abhilfe: ' +
      'den Launcher aus dem Terminal mit der Option --no-sandbox starten.',
    state: 'investigating',
    since: '2026-11-14',
    platforms: ['Linux']
  },
  {
    id: 'mac-ampelknoepfe-ueber-titel',
    title: 'Auf dem Mac lagen die Fensterknöpfe über dem Schriftzug „Launch Gabi“',
    detail:
      'Oben links im Fenster zeichnet macOS die drei runden Knöpfe zum Schließen, Minimieren und Vergrößern. ' +
      'Der Launcher ließ dort nur einen schmalen Rand frei, so lagen die Knöpfe genau über dem Schriftzug ' +
      '„Launch Gabi“ und über den Anzeigen daneben, etwa „Minecraft läuft“. Bedienen ließ sich alles, es ' +
      'war nur schlecht lesbar. Seit 1.0.26 beginnt der Schriftzug erst rechts neben den Knöpfen.',
    state: 'fixed',
    since: '2026-11-14',
    platforms: ['macOS'],
    fixedIn: '1.0.26'
  },
  {
    id: 'mac-alte-versionen-kein-fenster',
    title: 'Auf dem Mac öffneten Minecraft-Versionen vor 1.13 kein Fenster',
    detail:
      'Versionen vor 1.13, nachgeprüft mit 1.12.2, starteten auf dem Mac zwar, man hörte sogar die Musik, aber das ' +
      'Spielfenster erschien nie, und im Dock tauchte kein Symbol auf. Der Launcher gab beim Start auf dem ' +
      'Mac immer eine Einstellung mit, die erst die Grafik-Bibliothek ab Minecraft 1.13 braucht. Die ältere ' +
      'Bibliothek der Versionen davor kann damit ihr Fenster nicht öffnen. Seit 1.0.26 bekommen nur noch ' +
      'Versionen ab 1.13 diese Einstellung.',
    state: 'fixed',
    since: '2026-11-14',
    platforms: ['macOS'],
    fixedIn: '1.0.26'
  },
  {
    id: 'mac-tastenkuerzel-strg',
    title: 'Auf dem Mac nannte der Launcher Tastenkürzel mit Strg statt Cmd',
    detail:
      'Die Suche in der Seitenleiste zeigte „Strg K“, die Befehlspalette „Strg N“, und beim Fehlerbericht ' +
      'hieß es, Bilder ließen sich mit Strg+V einfügen. Auf dem Mac gehören diese Kürzel aber auf die ' +
      'Cmd-Taste, und dort funktionierten sie auch. Seit 1.0.26 steht auf dem Mac ⌘ beziehungsweise Cmd.',
    state: 'fixed',
    since: '2026-11-14',
    platforms: ['macOS'],
    fixedIn: '1.0.26'
  },
  {
    id: 'beta-beitritt-429-falscher-rat',
    title: 'Beim Beitritt zur Beta riet der Launcher nach zu vielen Versuchen zum neuen Anmelden',
    detail:
      'Wer dem Beta-Programm kurz nacheinander beitrat, es verließ und wieder beitreten wollte, bekam ' +
      '„Mojang hat die Bestätigung abgelehnt (HTTP 429). Melde dich im Launcher einmal neu an“. 429 heißt ' +
      'aber, dass Mojang gerade zu viele Anfragen in kurzer Zeit bekommen hat. Neu anmelden hilft dagegen ' +
      'nicht. Abhilfe: einige Minuten warten und es dann noch einmal versuchen. Seit 1.0.26 sagt der ' +
      'Launcher genau das.',
    state: 'fixed',
    since: '2026-11-14',
    fixedIn: '1.0.26'
  },
  {
    id: 'mac-beta-download-haengt',
    title: 'Auf dem Mac blieb der Download einer Beta bei einer hängenden Verbindung ewig stehen',
    detail:
      'Beta-Tester laden eine neue Beta auf dem Mac über einen eigenen Knopf. Kamen dabei mitten im ' +
      'Download keine Daten mehr an, ohne dass die Verbindung abbrach, wartete der Launcher ohne Ende. Die ' +
      'Prozentanzeige blieb stehen, und ein neuer Versuch ging erst nach einem Neustart des Launchers. Seit ' +
      '1.0.26 bricht der Download nach einer Minute ohne Daten ab und lässt sich gleich neu starten.',
    state: 'fixed',
    since: '2026-11-14',
    platforms: ['macOS'],
    fixedIn: '1.0.26'
  },
  {
    id: 'hintergrund-dauerlast',
    title: 'Der bewegte Hintergrund beschäftigte Prozessor und Grafik, auch wenn niemand etwas tat',
    detail:
      'Solange das Fenster des Launchers vorne war, bewegten sich die kleinen Würfel im Hintergrund ' +
      'ununterbrochen. Das hielt Grafik und Prozessor beschäftigt, auch auf einer Seite, die gerade niemand ' +
      'benutzte. Auf Laptops kostet das Akku und lässt den Lüfter laufen. Lag das Fenster hinten, stand ' +
      'alles still wie vorgesehen. Seit 1.0.26 hält der Hintergrund nach 15 Sekunden ohne Eingabe an und ' +
      'bewegt sich bei der nächsten Mausbewegung weiter.',
    state: 'fixed',
    since: '2026-11-15',
    fixedIn: '1.0.26'
  },
  {
    id: 'kleinere-fehler-oberflaeche-november',
    title: 'Kleinere Fehler in der Oberfläche aus der Prüfung im November',
    detail:
      'Sehr lange Instanznamen liefen auf der Instanzseite und auf Home aus dem großen Kopfbereich und ' +
      'wurden mitten im Wort abgeschnitten, auf den Karten fehlte der volle Name beim Darüberfahren. Die ' +
      'Befehlspalette (Strg+K) zeigte über fast jeder Zeile eine eigene Gruppenüberschrift. In den ' +
      'Einstellungen war der Knopf „Change“ beim Speicherort in einem kleinen Fenster auf Englisch ' +
      'abgeschnitten. Und „Entdecken“ warnte bei jedem Besuch, CurseForge sei nicht verbunden, obwohl ' +
      'niemand CurseForge ausgewählt hatte. Kleine graue Hinweistexte hatten zu wenig Kontrast, Toasts ' +
      'verschwanden auch, während man sie gerade las, und nach dem Schließen der Befehlspalette war die ' +
      'Tastatur nirgends mehr. Alles seit 1.0.26 behoben.',
    state: 'fixed',
    since: '2026-11-15',
    fixedIn: '1.0.26'
  },
  {
    id: 'akzent-knoepfe-schwer-lesbar',
    title: 'Weiße Schrift auf farbigen Knöpfen war schwer lesbar, bei hellen Akzentfarben kaum noch',
    detail:
      'Hauptknöpfe wie „Neue Instanz“ und „Spielen“, die Knöpfe in Hinweisen und der Kreis mit dem ' +
      'Fragezeichen tragen immer weiße Schrift auf der gewählten Akzentfarbe. Bei hellen Akzentfarben wie ' +
      'Gelb, Orange, Grün oder Türkis ist der Unterschied so gering, dass man die Schrift kaum lesen kann, ' +
      'und auch beim voreingestellten Lila liegt er unter dem üblichen Mindestwert. Dazu blieben Verweise ' +
      'und Akzent-Abzeichen immer lila, egal welche Akzentfarbe gewählt war. Abhilfe bis zur Reparatur: in ' +
      'den Einstellungen unter Darstellung eine dunklere Akzentfarbe wählen, etwa Blau.',
    state: 'fixed',
    since: '2026-11-20',
    fixedIn: '1.0.28'
  },
  {
    id: 'update-pruefung-offline-alles-aktuell',
    title: '„Auf Updates prüfen“ meldete ohne Internet „Alles aktuell“',
    detail:
      'Hatte eine Instanz nur einen oder zwei Mods von Modrinth oder CurseForge, meldete die Update-Prüfung ' +
      'ohne Internetverbindung nach einigen Sekunden „Alles aktuell“, obwohl sie keinen einzigen Mod prüfen ' +
      'konnte. Den Hinweis auf die fehlende Verbindung gab es erst ab drei gescheiterten Mods in Folge. Wer ' +
      'sicher gehen will, prüft erneut, sobald die Verbindung wieder steht.',
    state: 'fixed',
    since: '2026-11-22',
    fixedIn: '1.0.28'
  },
  {
    id: 'data-packs-als-mod-installiert',
    title: 'Im Reiter „Data Packs“ wurden viele Einträge als Mod installiert, ohne nach der Welt zu fragen',
    detail:
      'Modrinth führt viele beliebte Data Packs, etwa VeinMiner, Terralith oder Tectonic, gleichzeitig als ' +
      'Mod. Der Launcher übernahm diese Einordnung, auch wenn sie im Reiter „Data Packs“ gefunden wurden. ' +
      '„Installieren“ legte dann die Mod-Fassung samt ihren Abhängigkeiten wie der Fabric API in den ' +
      'Mod-Ordner der Instanz, statt nach der Welt zu fragen und das Data Pack dort einzuspielen. In einer ' +
      'Instanz mit passendem Mod-Loader wirkt die Mod-Fassung meist genauso, in einer Vanilla-Instanz ' +
      'bleibt sie wirkungslos.',
    state: 'fixed',
    since: '2026-11-22',
    fixedIn: '1.0.28'
  },
  {
    id: 'einrichtung-ohne-titelleiste',
    title: 'Während der Ersteinrichtung ließ sich das Fenster nicht verschieben, minimieren oder schließen',
    detail:
      'Der Launcher zeichnet seine Titelleiste mit den Fensterknöpfen selbst. Auf den Seiten der ' +
      'Ersteinrichtung beim allerersten Start fehlte sie, so konnte man das Fenster dort weder mit der Maus ' +
      'verschieben noch minimieren oder schließen. Abhilfe: die Einrichtung zu Ende führen oder ' +
      'überspringen, danach ist die Titelleiste da. Schließen geht auch mit Alt+F4 oder über das Symbol in ' +
      'der Taskleiste.',
    state: 'fixed',
    since: '2026-11-22',
    fixedIn: '1.0.27'
  },
  {
    id: 'fenster-groesser-als-bildschirm',
    title: 'Bei vergrößerter Windows-Anzeige ragte das Fenster über den Bildschirmrand',
    detail:
      'Das Fenster hat eine feste Mindestgröße. Ist in Windows die Anzeige vergrößert, etwa auf 125 % oder ' +
      '150 %, wird diese Mindestgröße mitvergrößert und ist auf kleineren Bildschirmen größer als der ' +
      'Platz, den Windows zur Verfügung hat. Gemessen auf einem Bildschirm mit 1440x900 bei 150 %: das ' +
      'Fenster war 131 Pixel zu breit und 141 Pixel zu hoch, der Knopf zum Schließen lag außerhalb. ' +
      'Betroffen sind etwa 1366x768 ab 125 % und 1920x1080 ab 175 %. Abhilfe: das Fenster maximieren ' +
      '(Doppelklick auf die Titelleiste oder Windows-Taste + Pfeil nach oben), dann passt es.',
    state: 'fixed',
    since: '2026-11-22',
    platforms: ['Windows'],
    fixedIn: '1.0.28'
  },
  {
    id: 'neue-instanz-leere-suche-weiter',
    title: 'Neue Instanz: eine Versionssuche ohne Treffer ließ trotzdem weiterklicken',
    detail:
      'Fand die Suche im ersten Schritt keine Version, blieb die Liste ohne jeden Hinweis leer. „Weiter“ ' +
      'blieb trotzdem anklickbar und nahm die vorher gewählte, nun unsichtbare Version mit in den nächsten ' +
      'Schritt. Wer nicht aufpasste, legte so eine andere Version an als gedacht. Die gewählte Version ' +
      'steht im nächsten Schritt oben, dort lässt sie sich prüfen.',
    state: 'fixed',
    since: '2026-11-20',
    fixedIn: '1.0.28'
  },
  {
    id: 'neue-instanz-schliesst-ohne-rueckfrage',
    title: 'Neue Instanz: Esc oder ein Klick neben das Fenster verwarf alle Eingaben ohne Rückfrage',
    detail:
      'Der Assistent für eine neue Instanz schloss sich in jedem Schritt sofort bei Esc, beim Kreuz oder ' +
      'bei einem Klick neben das Fenster. Version, Mod-Loader, Name, Symbol und Arbeitsspeicher waren dann ' +
      'weg, ohne dass gefragt wurde, ob man wirklich abbrechen will.',
    state: 'fixed',
    since: '2026-11-20',
    fixedIn: '1.0.28'
  },
  {
    id: 'kontextmenue-tastatur-falscher-eintrag',
    title: 'Mit der Tastatur konnte das Rechtsklick-Menü einer Instanz den falschen Eintrag ausführen',
    detail:
      'Das Menü, das ein Rechtsklick auf eine Instanz öffnet, bekam nie den Tastaturfokus. Drückte man bei ' +
      'offenem Menü die Tabulatortaste und dann Enter, führte der Launcher nicht den Knopf aus, auf dem der ' +
      'Fokus stand, sondern den markierten Menüeintrag. Der erste Eintrag ist „Spielen“, so konnte statt ' +
      'etwa „Als Favorit markieren“ das Spiel starten. Mit der Maus bedient tritt das nicht auf.',
    state: 'fixed',
    since: '2026-11-20',
    fixedIn: '1.0.28'
  },
  {
    id: 'modpack-import-englische-meldung',
    title: 'Beim Modpack-Import zeigte eine beschädigte Datei eine englische Technikmeldung',
    detail:
      'Wählte man beim Importieren eine beschädigte ZIP-Datei, erschien auch in der deutschen Oberfläche ' +
      'die rohe englische Meldung „ADM-ZIP: Invalid or unsupported zip format. No END header found“. Bei ' +
      'einer Datei ohne Modpack-Inhalt hieß es nur, „modrinth.index.json“ fehle, ohne zu sagen, was ' +
      'stattdessen zu tun ist. Gemeint ist in beiden Fällen: die Datei ist kein Modpack oder unvollständig. ' +
      'Abhilfe: das Modpack erneut herunterladen, als .mrpack von Modrinth oder als ZIP von CurseForge.',
    state: 'fixed',
    since: '2026-11-20',
    fixedIn: '1.0.28'
  },
  {
    id: 'einrichtung-java-nur-schalter',
    title: 'In der Ersteinrichtung ließ sich „Java automatisch verwalten“ nur über den kleinen Schalter umstellen',
    detail:
    'Die Zeile „Java automatisch verwalten“ im zweiten Schritt der Ersteinrichtung leuchtete auf, sobald ' +
    'die Maus darüber war, wie die anklickbaren Karten an anderen Stellen im Launcher. Ein Klick auf den ' +
    'Text oder die Karte tat aber nichts, nur der kleine Schalter rechts reagierte. Wer auf den Text ' +
    'geklickt hatte, behielt deshalb die automatische Java-Verwaltung, ohne es zu merken. Abhilfe: unter ' +
    'Einstellungen, Java & Leistung nachsehen und den Schalter dort umstellen.',
    state: 'fixed',
    since: '2026-11-23',
    fixedIn: '1.0.27'
  },
  {
    id: 'mojang-freetype-fix-nicht-geladen',
    title: 'Mojangs Sicherheitsupdate für Minecraft 26.1 bis 26.3 kam in Launch Gabi nicht an',
    detail:
      'Am 25. November 2026 hat Mojang in Minecraft 26.1, 26.2 und 26.3 die Schriftbibliothek FreeType ' +
      'gegen eine reparierte Fassung getauscht. Die alte hat eine Lücke, bekannt als „Minecraft2Shell“: ' +
      'Ein präpariertes Ressourcenpaket, das ein Server anbietet, kann über eine Schriftart fremden Code ' +
      'auf dem PC ausführen. Mojang hat dafür keine neue Versionsnummer herausgebracht, sondern nur die ' +
      'Versionsdatei geändert. Launch Gabi lädt eine Versionsdatei aber nur beim ersten Mal und nimmt ' +
      'danach immer die gespeicherte. Wer eine dieser Versionen schon vor dem 25. November in Launch Gabi ' +
      'geladen hatte, startete sie deshalb weiter mit der alten Bibliothek. Für Minecraft 1.20.5 bis ' +
      '1.21.11 hat Mojang die Bibliothek bisher nicht getauscht. Abhilfe: Ressourcenpakete von Servern ' +
      'nur annehmen, denen du vertraust. Minecraft fragt vor dem Herunterladen nach, außer du hast sie ' +
      'für einen Server in der Serverliste fest erlaubt.',
    state: 'fixed',
    since: '2026-11-26',
    fixedIn: '1.0.27'
  },
  {
    id: 'backup-ohne-einstellungen-und-serverliste',
    title: 'Sicherungen und Cloud-Backups nahmen Spieleinstellungen und Serverliste nicht mit',
    detail:
      'Eine Sicherung enthält nur die Ordner, die man auswählt: Welten, Konfiguration, Mods, ' +
      'Resourcepacks, Shader und Screenshots. Die Datei options.txt mit Grafik-Einstellungen und ' +
      'Tastenbelegung und die Datei servers.dat mit der Serverliste liegen in keinem dieser Ordner und ' +
      'kamen deshalb nie mit. Wer ein Cloud-Backup auf einem anderen PC herunterlädt oder die Sicherung ' +
      'einer gelöschten Instanz einspielt, bekommt Welten und Mods zurück, aber Standard-Einstellungen ' +
      'und eine leere Serverliste. „Konfiguration“ meint nur den config-Ordner der Mods. Abhilfe: die ' +
      'beiden Dateien von Hand aus dem Instanzordner mitnehmen.',
    state: 'fixed',
    since: '2026-11-28',
    fixedIn: '1.0.28'
  },
  {
    id: 'details-pakete-keine-version',
    title: 'Im Detailfenster fanden Ressourcenpakete, Shader und Data Packs bei Instanzen mit Mod-Loader keine Version',
    detail:
      'Öffnete man in Entdecken oder im Reiter „Inhalte finden“ einer Instanz mit Fabric, Forge, NeoForge ' +
      'oder Quilt die Details eines Ressourcenpakets, eines Shaders oder eines Data Packs von Modrinth, ' +
      'stand dort „Für Minecraft ... gibt es keine Veröffentlichung“. Der Filter „Nur kompatible“ ' +
      'verlangte, dass jede Version den Mod-Loader der Instanz nennt. Das tun nur Mods, Ressourcenpakete ' +
      'nennen dort „minecraft“, Shader etwa „iris“ und Data Packs „datapack“. Dasselbe galt im ' +
      'Rechtsklick-Menü eines installierten Pakets unter „Version wählen…“. Der Knopf „Installieren“ auf ' +
      'der Karte in der Liste war nicht betroffen. Abhilfe: im Detailfenster den Filter „Nur kompatible“ ' +
      'ausschalten und die Version für deine Minecraft-Version wählen.',
    state: 'fixed',
    since: '2026-11-28',
    fixedIn: '1.0.28'
  },
  {
    id: 'duplizieren-ohne-rueckmeldung',
    title: 'Duplizieren einer großen Instanz lief lange ohne jede Rückmeldung',
    detail:
      'Über das Rechtsklick-Menü in der Instanzliste zeigte der Launcher beim Duplizieren nichts an, bis ' +
      'die Kopie fertig war, keinen Fortschritt und keinen Eintrag bei den laufenden Aufgaben. Bei einer ' +
      'Instanz mit großen Welten, vielen Mods oder Ressourcenpaketen dauert das leicht eine Minute, ' +
      'gemessen wurden 48 Sekunden für 727 MB in 8000 Dateien. In dieser Zeit sah es aus, als hätte der ' +
      'Klick nichts bewirkt, und die Kopie erschien erst am Ende in der Liste. Wer den Launcher vorher ' +
      'schloss, bekam keine Kopie. Abhilfe: nach dem Klick warten, bis die Meldung „Instanz dupliziert“ ' +
      'erscheint.',
    state: 'fixed',
    since: '2026-11-28',
    fixedIn: '1.0.28'
  },
  {
    id: 'absturzhilfe-konflikt-nur-ausschalten',
    title: 'Die Absturzhilfe bot bei zwei unverträglichen Mods nur das Ausschalten an statt einer passenden Version',
    detail:
      'Meldete Fabric beim Start, dass ein Mod bestimmte Versionen eines anderen Mods nicht verträgt, ' +
      'etwa MaLiLib 0.29.7 und Sodium vor 0.9.1, suchte die Absturzhilfe nur nach einer neueren Version ' +
      'des ersten Mods. Gab es keine, schlug sie vor, ihn auszuschalten, auch wenn ein Update des anderen ' +
      'Mods das Problem gelöst hätte. Abhilfe: den anderen Mod aktualisieren. Ist seine Version ' +
      'festgehalten, vorher per Rechtsklick „Updates wieder zulassen“ wählen.',
    state: 'fixed',
    since: '2026-12-02',
    fixedIn: '1.0.28'
  },
  {
    id: 'update-ohne-vertraeglichkeitspruefung',
    title: '„Updates installieren“ spielte Mod-Versionen ein, die einen anderen installierten Mod ausschließen',
    detail:
      'Ein Mod-Update wurde nur auf die Minecraft-Version und den Fabric Loader geprüft, nicht darauf, ob ' +
      'die neue Version einen anderen installierten Mod ausdrücklich ausschließt. So kam MaLiLib 0.29.7 ' +
      'in eine Instanz mit festgehaltenem Sodium 0.9.0, obwohl MaLiLib 0.29.7 Sodium vor 0.9.1 nicht ' +
      'verträgt, und das Spiel startete danach nicht mehr. Abhilfe: den anderen Mod ebenfalls ' +
      'aktualisieren, oder den aktualisierten Mod per Rechtsklick unter „Version wählen…“ zurückstellen.',
    state: 'investigating',
    since: '2026-12-02'
  },
  {
    id: 'ordner-import-unlesbare-ordner',
    title: 'Der Ordner-Import ließ unlesbare Unterordner wie saves stillschweigend weg',
    detail:
      'Konnte der Launcher beim Übernehmen einer Instanz aus Prism, MultiMC oder einem .minecraft-Ordner ' +
      'einen Unterordner nicht lesen, etwa weil er unter Linux oder macOS einem anderen Benutzer gehört, ' +
      'übersprang er ihn ohne Hinweis und meldete den Import als abgeschlossen. Die Welten oder ' +
      'Einstellungen darin fehlten dann in der neuen Instanz. Lag im Ordner eine besondere Datei wie eine ' +
      'Named Pipe, blieb der Import hängen. Abhilfe: dem eigenen Benutzer vor dem Import die Leserechte ' +
      'am Ordner geben.',
    state: 'fixed',
    since: '2026-12-02',
    fixedIn: '1.0.28'
  },
  {
    id: 'neoforge-start-modules-export-package',
    title: 'NeoForge- und Forge-Instanzen brachen beim Start mit „Modules minecraft and … export package“ ab',
    detail:
      'Der Launcher legte die Minecraft-Spieldatei unter ihrem eigenen Namen, etwa 1.21.8.jar, in den ' +
      'Startbefehl. NeoForge und Forge ab Minecraft 1.17 überspringen diese Datei aber nur, wenn sie wie ' +
      'die Loader-Version heißt. Dadurch wurde Minecraft zweimal geladen, und Java brach den Start ab, mit ' +
      'und ohne Mods. Im Spielprotokoll stand dann „java.lang.module.ResolutionException: Modules minecraft ' +
      'and _1._21._8 export package …“ oder „Module minecraft contains package …“. Nachgestellt mit NeoForge ' +
      'für 1.21.1 und 1.21.8 sowie Forge für 1.20.1. Forge bis 1.16.5 war nicht betroffen. Im Launcher ' +
      'selbst gibt es keine Abhilfe.',
    state: 'fixed',
    since: '2026-12-27',
    fixedIn: '1.0.28'
  }
]

/** Everything that is not done yet, newest first. */
export function openIssues(): KnownIssue[] {
  return KNOWN_ISSUES.filter((issue) => issue.state !== 'fixed')
}
