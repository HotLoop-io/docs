---
title: "Typisierte Leitungen"
description: "Setzen Sie ein JSON Schema auf den json-Knoten und prüfen Sie Nachrichten auf der Leitung: Eine falsche Form landet im Catch-Knoten, der jedes Feld nennt."
---

Eine Nachricht mit der falschen Form ist der Fehler, den wir auf einer laufenden Linie am wenigsten wollen. Eine Temperatur, die als Zeichenkette `"hot"` ankommt, eine fehlende `id`, eine Zahl, wo eine Liste sein sollte: Jeder dieser Fälle lässt den Flow weiterlaufen, während weiter unten etwas still das Falsche tut. Flow löst dieses Problem mit JSON Schema in drei Schritten.

## Schema am `json`-Knoten

Geben Sie dem `json`-Knoten in seinen Einstellungen ein Schema, und jeder Wert, den er verarbeitet, wird dagegen geprüft. Ein passender Wert geht weiter, ein unpassender geht an einen Catch-Knoten und bleibt dort stehen. Der Fehler nennt jedes fehlerhafte Feld:

```
does not match the schema: payload.temp: got string, want number; payload.id: missing property "id"
```

`msg.schemaError` trägt dasselbe als Liste von `{path, keyword, message}`-Objekten, für einen Catch-Knoten, der danach weiterleitet. Pfade werden so geschrieben, wie ein Change-Knoten sie schreibt: `payload.sensors[2].temp`.

Hat der Knoten in seinen Einstellungen kein Schema und eine Nachricht bringt `msg.schema` mit, validiert der Knoten stattdessen dagegen, so wie der `json`-Knoten von Node-RED. Eine Nachricht, die besteht, verliert `msg.schema`, eine, die durchfällt, behält es, und das Schema aus den Einstellungen gewinnt, wenn beide da sind.

- Das Schema ist JSON Schema Draft 2020-12, es sei denn, es nennt mit `$schema` einen anderen Draft. Die Drafts 4, 6, 7 und 2019-09 werden akzeptiert.
- Ein ungültiges Schema in den Einstellungen lässt das Deploy mit der Begründung des Validators scheitern. Ein ungültiges `msg.schema` ist ein Fehler an dieser Nachricht.
- Ein Schema ist in sich geschlossen. Ein `$ref` auf eine andere URL oder eine Datei wird abgelehnt und nie geladen, sodass sich eine Edge-Box ohne Weg nach draußen wie jede andere verhält.
- `format` wird für die Formate geprüft, die der Validator kennt, und für den Rest ignoriert, wie bei den meisten Validatoren.
- Ein Flow ohne irgendein Schema verhält sich genau wie zuvor.

Alles andere in Flow, das einen Wert gegen ein Schema prüfen muss, nutzt dasselbe Paket.

## Schemas an Ports

Jeder Knoten kann angeben, was er annimmt und was jeder Ausgangsport verspricht. Das sind zwei optionale Schlüssel am Knoten, die in der Flow-Datei stehen. Jedes andere Werkzeug, das sie liest, ignoriert sie, sodass ein Flow, der sie trägt, weiterhin Byte für Byte verlustfrei hin und zurück geht:

```json
{"id":"sensor","type":"function","outputs":2,"wires":[["limit"],[]],
 "ew_outSchemas":[{"type":"object","properties":{"payload":{"type":"object",
   "required":["temp"],"properties":{"temp":{"type":"number"}}}}}, null]},
{"id":"limit","type":"switch","wires":[[],[]],
 "ew_inSchema":{"type":"object","required":["topic"]}}
```

`ew_inSchema` ist das, was der Knoten annimmt. `ew_outSchemas` ist eine Liste mit einem Schema oder `null` für jeden Ausgangsport. Ein Schema beschreibt die ganze Nachricht, der Payload ist also `properties.payload`. Schlüssel, die mit einem Unterstrich beginnen, `_msgid` und die übrige interne Buchführung der Runtime, bleiben aus dem heraus, was das Schema sieht, und ein geschlossenes Schema muss sie nicht nennen. Es sind JSON Schemas wie beim `json`-Knoten, und dasselbe Paket prüft sie.

**Eine Unstimmigkeit, die der Editor sehen kann, wird beim Deploy abgelehnt.** Wenn beide Enden einer Leitung ein Schema angeben und keine Nachricht beide erfüllen kann, wird das Deployment abgelehnt, bevor ein Byte geschrieben wird, genau wie das Test-Gate. Die Antwort ist ein 422, nichts wird neu gestartet oder gespeichert, und der Audit-Trail hält `deploy.refused` mit dem Grund `typed wires` fest.

```
the deploy was refused because of 1 typed wire problem, and the flows already running are untouched; junction "sensor" (sensor) output 1 -> "limit" (limit): payload.temp: the sender sends string and the receiver takes number
```

Er lehnt nur ab, was er beweisen kann. Abgelehnt werden unterschiedliche Typen im selben Feld, ein Wert außerhalb von `enum` oder Bereich des anderen Endes, ein Feld, das der Empfänger verlangt und das das geschlossene Schema des Senders ausschließt, und ein Feld, das der Sender immer schickt und das das geschlossene Schema des Empfängers verweigert. Ein Sender, der ein vom Empfänger verlangtes Feld einfach nicht erwähnt, wird nicht abgelehnt, denn die Nachricht kann es sehr wohl tragen. Ein Schema mit `$ref`, `allOf`, `anyOf`, `oneOf`, `not` oder `if` wird an dieser Stelle nicht angezweifelt. Eine falsche Ablehnung stoppt ein Deployment ohne Grund, und was er nicht beweisen kann, fängt trotzdem die Laufzeitprüfung ab. Ein Schema, das sich nicht kompilieren lässt, oder ein `ew_outSchemas`, das länger ist als die Ausgänge des Knotens, wird genauso abgelehnt. Rollbacks werden nicht geprüft, aus demselben Grund, aus dem Tests sie nicht sperren.

**Die Literale eines Inject-Knotens zählen als Typ.** Ein Inject hat kein eigenes Schema, und was er sicher setzt, ist so gut wie eines. Ist ein Inject direkt mit einem Knoten mit `ew_inSchema` verbunden, wird der literale Payload, und jede andere literale Eigenschaft, die er setzt, beim Deploy gegen dieses Schema geprüft. Ein Literal, das der Empfänger nie annehmen kann, wird genauso abgelehnt, mit demselben 422 und demselben `deploy.refused` im Audit-Trail:

```
inject "reading" (i1) output 1 -> "limit" (l1): payload: the inject sets "hot", which the receiver does not take: got string, want number
```

Geprüft wird nur ein Literal: eine Zeichenkette, eine Zahl, ein Boolean oder JSON. Ein Zeitstempel, eine Umgebungsvariable, Flow- oder globaler Kontext, eine andere Nachrichteneigenschaft, JSONata, ein Buffer oder ein regulärer Ausdruck ist erst bekannt, wenn der Knoten auslöst, also überspringt die Prüfung ihn und rät nie. Eine verlangte Eigenschaft, die der Inject nicht setzt, ist ebenfalls kein Konflikt, denn ein nicht statischer Wert kann sie setzen. Beurteilt wird nur die Leitung vom Inject zum Knoten. Ein Literal, das zuerst durch einen anderen Knoten läuft, bleibt der Laufzeitprüfung überlassen. Der Editor zeichnet denselben Konflikt auf dieser Leitung.

**Eine Unstimmigkeit, die der Editor nicht sehen kann, geht an einen Catch-Knoten und an eine Metrik.** Eine Nachricht, die an einem Knoten ankommt und sein `ew_inSchema` verletzt, erreicht den Knoten nie. Eine Nachricht, die einen Port verlässt und sein Schema verletzt, wird beim Sender gestoppt und nie zugestellt. In beiden Fällen wird sie als Fehler von dem Knoten ausgelöst, der das Schema hielt. Der Catch-Knoten erhält den Pfad jedes fehlerhaften Felds in `msg.error.message` und als Liste in `msg.error.violations`, jeweils `{path, keyword, message}`:

```
the message does not match the schema of output 1: payload.temp: got string, want number
```

`hotloop_flow_node_schema_mismatches_total` zählt sie pro Knoten und zählt auch die Abweichungen des `json`-Knotens. Ein Knoten ohne Schemas kostet eine nil-Prüfung, und ein Flow ohne Schemas verhält sich genau wie zuvor.

## Typen an den Leitungen, im Editor

Eine Leitung mit einem Typ an einem der beiden Enden trägt ihn. Der Editor schreibt den Typ auf die Leitung, in die Mitte der Kurve. Er zeigt den Typ des Senders in wenigen Zeichen (`payload {temp: number}`) und die ganze Geschichte, wenn Sie mit der Maus über die Leitung fahren.

- **Beide Enden deklarieren einen Typ und stimmen überein:** grüne Umrandung, der Typ des Senders.
- **Nur ein Ende deklariert einen:** gestrichelt und abgedunkelt, damit Sie sehen, wo eine Leitung noch untypisiert ist.
- **Beide geben einen an und können nie übereinstimmen:** Die Leitung und ihr Label werden rot und nennen das Feld, `≠ payload.temp`. Der Tooltip enthält den Grund der Runtime. Das Deployment würde es ablehnen, und Sie sehen es jetzt, bevor Sie auf Deploy klicken.

Das Rot ist keine Vermutung des Editors. Er fragt die Runtime, mit `POST /flows/types`, die dieselbe Prüfung ausführt, mit der das Deployment ablehnt. Arbeitsfläche und Deployment können sich daher nicht widersprechen. Der Editor fragt nur, wenn etwas auf der Arbeitsfläche ein Schema hat, kurz nach der letzten Änderung. Ein Flow ohne Schemas macht keinen Aufruf und zeichnet nichts Neues.

Setzen Sie die Typen im Dialog eines Knotens unter **Types**: ein Eingangsschema und eines für jeden Ausgangsport. Leer bedeutet kein Typ, und ein Knoten, den Sie nie typisiert haben, bekommt die Schlüssel nicht. Etwas zu schreiben, das kein JSON oder kein Objekt ist, wird im Dialog abgelehnt.
