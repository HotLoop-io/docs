---
title: "Versionshinweise: HotLoop for CODESYS 0.3.13"
description: "Das Chart umhüllt HotLoop 4.27.1. Das Volume für Kameraaufnahmen liegt auf dem eigenen Speicher des Knotens. Die Images enthalten amd64, arm64 und arm/v7."
sidebar:
  label: "0.3.13"
---

## Was sich geändert hat

- Das Chart umhüllt HotLoop 4.27.1, drei Minor-Versionen nach 0.3.12.

- Fünf Volumes liegen ohne jede Einstellung auf local-path: die Datenbank, das OPC-UA-Zertifikat, die Weiterleitungswarteschlange, die Sicherungen und die Kameraaufnahmen.

- Das Image von HotLoop enthält amd64, arm64 und arm/v7.

HotLoop 4.27.1 kommt mit seinen Kameraaufnahmen auf Ihren CODESYS-Knoten. Sie liegen wie die anderen vier Volumes auf dem eigenen Speicher des Knotens, sodass nichts auf eine Storage-Klasse wartet, die niemand angelegt hat.

0.3.13 wurde auf einem echten Cluster neben einer echten CODESYS-Runtime im Netz des Knotens installiert. Der Provisioner legte das Gerät, seinen Alarm und sein Bild ohne jeden Handgriff an. Die Variablen der SPS lasen sich gut, und beide Pods und die Runtime kamen nach dem Löschen von selbst zurück.

Installieren Sie es von hotloop.io/hotloop-codesys/ oder aus dem EmberCORE App Store.
