---
title: "SDK für Connectors"
description: "Beschreiben Sie eine Web-API in einer Datei, und jeder Aufruf wird zum Schritt: veröffentlichte Spezifikation, Werkzeuge zum Testen und ein Index zum Teilen."
---

Ein Connector ist eine Datei, die sagt, wie eine Web-API aufgerufen wird. Sie sagt, wo die API liegt, wie man sich anmeldet, was jeder Aufruf annimmt und was er antwortet. Cascade macht aus jeder Operation einen Schritt, ohne Code, den man schreiben oder ausführen muss. Das Format ist veröffentlicht (`connector schema` gibt sein JSON Schema aus) und versioniert. Ein von irgendjemandem geschriebener Connector läuft daher auf jedem Cascade, das dieselbe Version liest, gleich, und die Binärdatei enthält die Werkzeuge, um einen zu schreiben, zu testen, zu veröffentlichen und zu installieren.

Ein Connector kann, was ein HTTP-Schritt kann: eine API mit einer Anmeldung aufrufen. Was er hinzufügt, ist ein benannter Aufruf, Eingaben, die im Editor ein Formular sind, eine Anmeldung, die ein eigener Zugangsdatentyp ist, und das Teilen als Datei.

## Wo sie liegen

Connector-Dateien werden einmal beim Start aus `HOTLOOP_CASCADE_CONNECTORS_DIR` gelesen (standardmäßig der Ordner `connectors` im Datenverzeichnis). Eine Datei, die sich nicht lesen lässt, wird mit einer Warnung im Log übersprungen, die sagt, was mit ihr nicht stimmt, während der Rest lädt. Starten Sie neu, um eine Änderung zu übernehmen. `hotloop-cascade connector list` sagt, was im Ordner liegt. Jede Operation ist ein Schritttyp namens `<connector>.<operation>`. Die Zugangsdaten des Connectors, falls er welche hat, sind ein eigener Zugangsdatentyp im Bildschirm Credentials.

Jeder Aufruf geht durch die Egress-Richtlinie, eine API in Ihrem Werksnetz muss also erlaubt sein (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Ein Connector erreicht nur die eine Basisadresse, die er nennt, und ein Pfad kann sie nicht verlassen.

## Die Datei

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** ist `none`, `bearer` (`field` enthält das Token), `header` (`name` und `field`), `query` (`name` und `field`) oder `basic`. Beim letzten benennen `username` und `password` die Felder der Zugangsdaten. Secrets bleiben in den Zugangsdaten; die Datei enthält nie eines.

**params** sind die Eingaben einer Operation und werden zum Formular des Schritts. `in` sagt, wohin jede geht. `path` füllt `{name}` im Pfad, maskiert, und muss erforderlich sein. Die anderen Orte sind `query`, `header` und `body`, das ein Feld des gesendeten JSON-Objekts ist. `kind` ist `string` (der Standard), `text`, `number`, `integer`, `boolean`, `object`, `list` oder `options` (mit `options: [a, b]`). Ein Objekt oder eine Liste geht in den Body. Ein Wert, der nicht zu seiner Art passt, oder ein erforderlicher leerer stoppt den Schritt, bevor etwas gesendet wird. Wie jede Schritteingabe kann ein Parameter ein Ausdruck sein.

**result** sagt, wo die Elemente sind. Ohne `result` ist die Antwort das Element. Ein blanker Wert ist `{"value": ...}`, Text ist `{"body": ...}` und eine leere Antwort ist `{"status": 204}`. `path` ist ein Punktpfad in die Antwort. Mit `each: true` wird die Liste dort zu einem Element pro Eintrag, so gibt ein Schritt viele Elemente aus. Eine Antwort, die `null` ist, wo eine Liste sein sollte, ist eine leere Liste.

**paginate** läuft für Sie durch eine Liste, für ein GET mit `result.each`. `type: cursor` sendet den Cursor im Query-Parameter `param` und liest den nächsten aus der Antwort bei `next`. Es stoppt, wenn er leer ist oder fehlt. `type: page` zählt ab `start` (1) hoch und stoppt bei einer Seite ohne Elemente. Beide stoppen bei `maxPages` (100).

Ein fehlgeschlagener Aufruf ist ein fehlgeschlagener Schritt mit dem, was die API sagte, einsortiert, wie es die eingebauten Connectoren tun. Die Wiederholungsrichtlinie des Schritts wiederholt ein 429 oder 5xx, lässt ein 4xx und beachtet ein `Retry-After`. Die URL kommt nie in eine Meldung, weil sie einen Schlüssel tragen kann.

## Einen schreiben

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` führt die Operation so aus, wie ein Schritt es täte, mit demselben Code, und gibt pro Element eine JSON-Zeile aus.

## Veröffentlichen und installieren

Ein Index ist eine statische Datei, die jeder neben den Connector-Dateien hosten kann, ohne dass dahinter etwas läuft:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` liest jede Connector-Datei im Ordner, prüft jede und listet sie mit je einem SHA-256 auf. Legen Sie den Ordner auf einen beliebigen Webserver. Auf einem Cascade-Host:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` holt den Index, wählt die Version (standardmäßig die neueste) und holt die Datei von neben dem Index. Es lehnt die Datei ab, wenn ihr Hash nicht der des Index ist oder ihr Name und ihre Version nicht die angeforderten sind. Dann prüft es die Datei gegen die Spezifikation und schreibt sie erst danach ins Connector-Verzeichnis. Starten Sie Cascade neu, um sie zu laden. Sie nennen den Index einmal, wenn Sie `install` ausführen, und Cascade holt nie von sich aus einen.
