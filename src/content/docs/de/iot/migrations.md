---
title: "Migrationen fügen nur hinzu"
description: "Warum eine Migration nie etwas löscht, umbenennt oder im Typ ändert, damit ein missglücktes Update ohne Datenverlust aufs letzte Release zurückgeht."
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

Ein schlechtes Update sollte Sie einen Rollback kosten und sonst nichts, und genau das tut es, denn eine Migration fügt nur hinzu. Sie löscht, benennt oder typisiert nie etwas um. Sie verschärft nie eine Spalte oder eine Constraint, über die das letzte Release schreibt, und sie löscht nie Daten. Das ist die ganze Regel, und ein Test lässt den Build fehlschlagen, wenn eine Migration sie bricht.

## Warum das vorherige Release immer auf dem neuen Schema laufen kann

Jede Box folgt `:stable`, und das Auto-Update von Podman bewegt sie. Migriert ein Release die Datenbank und besteht dann seinen Health-Check nicht, wird das Update zurückgerollt. Das vorherige Release startet dann auf dem Schema, das das neue hinterlassen hat. Eine Migration lässt sich mit dem Update nicht zurückrollen. Das vorherige Release muss also auf dem neuen Schema funktionieren. Versprechen lässt sich das nur mit einem neuen Schema, das alles enthält, was das alte enthielt, in derselben Form. Es nimmt dieselben Schreibzugriffe an.

Fügen Sie eine Spalte hinzu, und das alte Release schaut sie nie an. Löschen Sie eine, und die erste Abfrage des alten Releases ist ein Fehler. Das passiert in einer Anlage, um drei Uhr nachts, ohne dass etwas zum Zurückrollen übrig ist.

Das Helm-Chart hat dasselbe Problem. `helm rollback` spielt das alte Image zurück, lässt die Datenbank aber dort, wohin das neue sie bewegt hat.

## Eine Änderung, die ein Löschen zu brauchen scheint, wird durch Hinzufügen gelöst

Eine Migration kann nicht löschen. Eine Änderung, die ein Löschen zu brauchen scheint, fügt das Neue hinzu und lässt das Alte in Ruhe.

- **Eine Spalte umbenennen.** Fügen Sie die neue Spalte mit einem Standardwert hinzu, und das neue Release liest die neue und schreibt beide. Die alte Spalte bleibt für immer ungenutzt bestehen.
- **Einen Typ ändern.** Genauso: eine neue Spalte des neuen Typs, das neue Release schreibt in beide, die alte Spalte bleibt.
- **Eine Spalte, die jetzt NOT NULL sein muss.** Erzwingen Sie es in der Anwendung, denn eine Constraint, die wirklich nötig ist, kommt auf eine neue Tabelle.
- **Eine Tabelle stilllegen.** Hören Sie auf, sie zu benutzen, und sie bleibt.
- **Alte Daten aufräumen.** Das macht die Anwendung zur Laufzeit (die Aufbewahrung tut das bereits), keine Migration.

Tote Spalten kosten ein paar Bytes. Eine Migration, die sich nicht rückgängig machen lässt, neben einem Release, das sich zurückrollen lässt, kostet eine Anlage.

## Die Sperre: Eine Anwendung verweigert ein Schema, dem man nicht trauen kann

Hinzufügen ist für ein Release sicher, nicht für immer. Ein Release ist nur auf dem Schema direkt nach ihm erprobt. Deshalb zählt die App, wie weit die Datenbank voraus ist.

`schema_migrations` hält neben jeder Migration fest, welches Release sie angewendet hat (`app_version`). Beim Start, bevor sie etwas anfasst, vergleicht die App die Migrationen in der Datenbank mit denen, die in sie eingebaut sind:

| Die Datenbank hat | Was passiert |
|---|---|
| Nichts, was dieses Release nicht kennt | Startet |
| Migrationen von einem neueren Release | Startet, mit einer Warnung, die beide Versionen nennt. Das ist ein zurückgerolltes Update. Es migriert nichts, und das neuere Release findet sein Schema bei der Rückkehr schon vor |
| Migrationen von zwei oder mehr neueren Releases | Verweigert den Start und nennt dieses Release, die neueste Migration, die es kennt, die neueste in der Datenbank und die Releases, die sie geschrieben haben |

Die Verweigerung lautet:

```
refusing to start: this database's schema is more than one release ahead of
HotLoop 4.18.10. 0022_x.sql is the newest migration this release knows, and the
database has 2 it does not (up to 0024_z.sql), written by 4.19.0 and 4.20.0.
Only the release right after this one is known to work on that schema. Start
HotLoop 4.20.0 or newer against this database (an update to :stable gets
there), or restore a backup taken by HotLoop 4.18.10 or earlier
```

Auf einer Box, die `:stable` folgt, behebt das nächste Update es. Das liegt daran, dass `:stable` zum neuesten Release wechselt, das jede Migration kennt. Die Unit steht auf "activating", bis es so weit ist. Wir lassen sie dort stehen, weil eine Box, die steht und sagt warum, besser ist als eine, die läuft und falsch liegt.

Der Guard läuft, ob der Start migriert oder nicht (`HOTLOOP_DB_MIGRATE`). Er läuft auch bei einer Wiederherstellung, die die Datenbank genauso öffnet. Eine Datenbank aus der Zeit vor dem Guard hat keine Spalte `app_version`. Sie kann keine Migration halten, die neuer ist als das Release, das sie liest, und startet deshalb. Die Spalte wird beim ersten Start eines Releases mit dem Guard hinzugefügt.

## Vor dem Ausliefern muss das vorherige Release auf der neuen Datenbank laufen

Bevor ein Release ausgeliefert wird, starten wir das vorherige Release auf der Datenbank, die das neue migriert hat. Es muss sich anmelden, Geräte und Tags lesen, durch das Gate schreiben und die Historie lesen. Schafft es das nicht, wird das Release nicht ausgeliefert.
