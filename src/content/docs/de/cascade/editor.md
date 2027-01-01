---
title: "Der Cascade-Editor"
description: "Der Editor steckt in der Cascade-Binärdatei: Ordner, Arbeitsfläche, Schritt-für-Schritt-Läufe, Zugangsdaten, Projekte, Benutzer, Audit, Einstellungen."
---

Der Editor steckt in der Binärdatei, also gibt es nichts weiter zu starten, und er lädt nirgendwoher etwas nach. Öffnen Sie die Adresse, auf der der Server lauscht, und melden Sie sich an. Es ist eine Astro-App mit Svelte-Inseln, beim Bau des Images zu statischen Dateien gebaut. Sie nutzt dieselben Farben und Schriften wie jeder andere HotLoop-Bildschirm und folgt Ihrem System, hell oder dunkel, bis Sie wählen.

![Workflows in Ordnern](/synced/cascade/docs/screenshots/workflows.png)

Workflows leben in Projekten. Die Workflows eines Projekts liegen in Ordnern, die so tief verschachtelt sind wie Ihr Werk, von Bereich über Linie bis Zelle. Ein Workflow wechselt die Ordner über seine eigene Zeile.

![Die Arbeitsfläche, ein Schritt ausgewählt und seine Einstellungen daneben](/synced/cascade/docs/screenshots/editor.png)
![Dasselbe im Dunkelmodus](/synced/cascade/docs/screenshots/editor-dark.png)

Die Arbeitsfläche ist da, wo sie immer war. Ziehen Sie von einem Ausgang zu einem Eingang, verschieben Sie einen Schritt, drücken Sie `Ctrl+S` zum Speichern und `Delete`, um einen Schritt zu entfernen. Run to here führt aus, was auf dem Bildschirm steht, ungespeichert, bis zum gewählten Schritt. Es zeigt, was der Schritt ausgegeben hat, als Tabelle, als Felder oder als JSON. Sie können diese Ausgabe anheften, damit der Schritt nicht mehr läuft, während Sie die folgenden bauen. Jedes Feld nimmt einen Ausdruck an und zeigt, was er beim letzten Testlauf ergibt. Ein Speichern über das einer anderen Person wird gemeldet, nicht befolgt.

![Eine fehlgeschlagene Ausführung, so gezeichnet, wie sie lief](/synced/cascade/docs/screenshots/run.png)

Ein Lauf wird mit dem Ergebnis jedes Schritts gezeichnet. Wiederholen Sie ihn ab dem fehlgeschlagenen Schritt oder ab einem beliebigen, oder debuggen Sie ihn im Editor gegen Änderungen. Die Schritte vor dem, den Sie wiederholen, behalten, was sie getan haben, sodass ein Schreibvorgang, der schon stattfand, nicht zweimal stattfindet. Eine Person kann nachträglich einen Daumen hoch oder runter, eine Notiz und Tags an einem Lauf hinterlassen. Die Liste der Ausführungen findet Läufe darüber.

![Ausführungen, mit dem, was Leute darüber gesagt haben](/synced/cascade/docs/screenshots/executions.png)
![Auswertungen der letzten sieben Tage](/synced/cascade/docs/screenshots/insights.png)
![Rollen](/synced/cascade/docs/screenshots/roles.png)
![Schwärzungsrichtlinien](/synced/cascade/docs/screenshots/redaction.png)

Der Rest der Governance-Arbeit liegt unter Settings. Dazu gehören Rollen und wer sie hält, Schwärzungsrichtlinien (ein Workflow wählt eine in seinen Einstellungen, im Editor), externe Secret-Anbieter, Log-Streaming sowie Anmeldung und SCIM. Ein Eigentümer oder Administrator ändert sie. Alle anderen lesen, was sie dürfen, und bekommen nie eine Schaltfläche angeboten, die der Server ablehnen würde, und der Server lehnt sie trotzdem ab.

Vier Bildschirme stehen neben den Workflows. Zugangsdaten werden in ihrem eigenen Projekt angelegt, geöffnet, geändert, mit anderen Projekten geteilt und gelöscht. Ein geheimes Feld wird einmal eingegeben, und der Bildschirm sagt nur, dass es gesetzt ist. Projects hält fest, wer in welchem ist und als was, und die Dienstkontoschlüssel, mit denen sich eine dauerhafte Integration anmeldet. Ihr Konto (die Adresse in der oberen Leiste) erstellt und widerruft Ihre API-Schlüssel, mit denen sich die REST-API und der MCP-Server anmelden. Es ändert auch Ihr Passwort. Für Eigentümer und Administratoren hat Settings die allgemeinen Einstellungen (zweiter Faktor, der Fehler-Workflow). Users legt Personen an, schaltet sie ab und lässt einen Eigentümer eine löschen, deren Anmeldungen und Schlüssel dabei verschwinden, während ihre Workflows bleiben. Das Audit-Log wird dort gelesen, gefiltert und auf Manipulation geprüft. Die Anmeldung ist derselbe Editor unter `/login` und behält Single Sign-on, Verzeichnisanmeldung, Passkeys und Wiederherstellungscodes.

![Zugangsdaten, das Geheimnis wird nie angezeigt](/synced/cascade/docs/screenshots/credentials.png)
![Projekte und wer in einem ist](/synced/cascade/docs/screenshots/projects.png)
![Das Audit-Protokoll und die Prüfung, dass es unversehrt ist](/synced/cascade/docs/screenshots/audit.png)
![Ihr Konto und seine API-Schlüssel](/synced/cascade/docs/screenshots/account.png)

Für Sie heißt das: Alles, was Cascade kann, können Sie von diesem Bildschirm aus tun, auf einem Werksrechner ohne Internet, ohne eine Zeile curl.

Der Editor spricht die Sprache dessen, der davorsteht. Die Auswahl in der oberen Leiste (und auf der Anmeldeseite) listet jede Sprache unter ihrem eigenen Namen. Sie merkt sich die Wahl in diesem Browser und beginnt beim ersten Mal in der Sprache Ihres Browsers. Schritttitel und ihre Hilfe, Zugangsdatentypen, die Schaltflächen, die Ablehnungen des Servers, Datumsangaben, Zahlen und Dauern erscheinen in der gewählten Sprache. Arabisch läuft von rechts nach links, während die Workflow-Arbeitsfläche wie für alle von links nach rechts gezeichnet bleibt. Eine Sprache wird nur angeboten, wenn jedes ihrer Wörter vorhanden ist. `web/src/i18n/check.mjs` lässt den Build scheitern, wenn eine Zeile, ein Platzhalter oder eine Pluralform fehlt, und `web/scripts/i18n-scan.mjs` lässt ihn bei Text scheitern, der direkt in einen Bildschirm getippt wurde. Die Wörter liegen in `web/src/i18n/locales/<language>/`. Ein Go-Test prüft jeden Schritttyp und jede Ablehnung, die der Server dazubekommt, gegen sie. Die eigene Ausgabe eines Laufs und alles, was ein von einem Schritt aufgerufenes Programm sagte, wird so gezeigt, wie es aufgezeichnet wurde.

Für Sie heißt das: Ihre Bediener lesen den Bildschirm in ihrer eigenen Sprache, und ein neuer Bildschirm kann nicht mit einer Zeile Englisch erscheinen, die niemand übersetzt hat.
