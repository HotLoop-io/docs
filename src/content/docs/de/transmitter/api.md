---
title: "Transmitter-API: jeder Eingang, jede Methode"
description: "Schlagen Sie jeden Eingang, Ausgang und jede Methode des Publisher-Funktionsbausteins von HotLoop Transmitter nach und konfigurieren Sie ohne Raten."
---

Alles liegt im Namensraum `HLTX`, und der Baustein heißt `HLTX.FB_HLTX_Publisher`.

## Eingänge: den Publisher konfigurieren

| Eingang | Typ | Standard | Bedeutung |
|---|---|---|---|
| `bEnable` | BOOL | FALSE | TRUE öffnet den Socket und beginnt zu veröffentlichen. FALSE schließt ihn und setzt den Baustein auf `Disabled` zurück, was auch einen `ConfigError` löscht |
| `sDestination` | STRING(15) | `127.0.0.1` | IPv4-Adresse in Punktschreibweise: ein Unicast-Host oder eine Multicast-Gruppe von 224.0.0.0 bis 239.255.255.255 |
| `uiPort` | UINT | 4840 | UDP-Zielport. 4840 ist der von OPC UA registrierte |
| `sLocalAddress` | STRING(15) | leer | nur Multicast: die Adresse der Schnittstelle, über die gesendet wird. Leer lässt das Betriebssystem wählen |
| `usiMulticastTTL` | USINT | 1 | Multicast-Time-to-live |
| `uiPublisherId` | UINT | 1 | PublisherId, als UInt16 gesendet |
| `uiWriterGroupId` | UINT | 1 | WriterGroupId |
| `uiDataSetWriterId` | UINT | 1 | DataSetWriterId |
| `tPublishingInterval` | TIME | T#100MS | Zeit zwischen Nachrichten. Minimum T#1MS. Der Baustein kann nur in einem Zyklus senden, die tatsächliche Rate ist also das Intervall, aufgerundet auf ein ganzzahliges Vielfaches der Zykluszeit der aufrufenden Task |
| `eEncoding` | `E_HLTX_Encoding` | `Variant` | `Variant` oder `RawData`. Im deaktivierten Zustand ändern |
| `udiGroupVersion` | UDINT | 1 | GroupVersion im Gruppen-Header |
| `udiConfigMajor`, `udiConfigMinor` | UDINT | 1, 0 | ConfigurationVersion des DataSets. Erhöhen Sie das Major, sobald sich die Feldliste ändert |
| `bTimestamp` | BOOL | TRUE | versieht jede Nachricht mit der Zeit der SPS-Uhr, in der NetworkMessage und der DataSetMessage (auf die Millisekunde genau, siehe `WIRE-FORMAT.md`). FALSE sendet die Bytes von 1.0.0, 17 Bytes kürzer |
| `bDeltaFrames` | BOOL | FALSE | Nur Variant-Kodierung. Sendet zwischen den Key Frames einen Data Delta Frame (nur die geänderten Felder, jedes mit seinem Index) und einen KeepAlive, wenn sich nichts geändert hat. FALSE sendet jedes Mal einen vollständigen Key Frame, den jeder Subscriber liest. Ein Subscriber, der Delta Frames verwirft, zeigt eine Änderung erst beim nächsten Key Frame |
| `uiKeyFrameEvery` | UINT | 10 | mit `bDeltaFrames`: alle so viele Nachrichten ein vollständiger Key Frame, damit ein Subscriber, der später dazukam, das ganze Bild innerhalb dieser Spanne hat |
| `bHighResTimestamp` | BOOL | TRUE | stempelt mit der Millisekundenzeit der Uhr, wenn die Runtime sie hat. FALSE stempelt ganze Sekunden, wie 1.1.0 es tat |
| `tRetry` | TIME | T#2S | wie lange gewartet wird, bevor der Socket nach zehn fehlgeschlagenen Sendungen in Folge neu geöffnet wird |

## Ausgänge: Zustand und Zähler des Bausteins lesen

| Ausgang | Typ | Bedeutung |
|---|---|---|
| `eState` | `E_HLTX_State` | `Disabled`, `Running`, `Backoff` (wartet auf das Neuöffnen des Sockets) oder `ConfigError` (siehe `eError`; nichts wird gesendet) |
| `eError` | `E_HLTX_Error` | `None`, `NoFields`, `BadInterval`, `BadAddress`, `SocketCreate`, `SocketOption`, `TooBig`, `BadField` |
| `bActive` | BOOL | TRUE, solange Nachrichten hinausgehen |
| `udiSent` | UDINT | an das Netz übergebene Nachrichten |
| `udiSendErrors` | UDINT | Sendungen, die das Betriebssystem abgelehnt oder gekürzt hat |
| `udiSkipped` | UDINT | verpasste Veröffentlichungs-Slots, weil die Task zu spät lief |
| `uiMessageSize` | UINT | Bytes der letzten Nachricht |
| `diLastSocketResult` | UDINT | der letzte Runtime-Fehlercode eines Socket-Aufrufs, 0 ist in Ordnung |
| `diLastClockResult` | UDINT | das letzte Ergebnis beim Lesen der SPS-Uhr für einen Zeitstempel, 0 ist in Ordnung. Ist es nicht 0, geht die Nachricht ohne Zeitstempel hinaus |
| `bDeltaActive` | BOOL | TRUE, solange Delta Frames verwendet werden: `bDeltaFrames` ist an, das DataSet ist Variant und die Felder passen in die 4096 Byte große Kopie der vorherigen Werte |
| `udiDeltaSent`, `udiKeepAliveSent` | UDINT | gesendete Data Delta Frames und KeepAlive-Nachrichten |
| `bStampHighRes` | BOOL | TRUE, wenn der Zeitstempel der letzten Nachricht die Millisekundenzeit der Uhr trug, FALSE, wenn er auf ganze Sekunden zurückfiel oder ohne Zeitstempel ging |
| `udiLastCallUs`, `udiMaxCallUs` | UDINT | Mikrosekunden im letzten Aufruf des Bausteins und der längste seit Aktivierung oder `Clear()` |
| `udiMaxEncodeUs`, `udiMaxSendUs` | UDINT | die längste Zeit für den Aufbau einer Nachricht und im Sendeaufruf selbst, seit Aktivierung oder `Clear()` |

## Methoden: die zu veröffentlichenden Felder hinzufügen

Fügen Sie die Felder einmal vor dem ersten Aufruf hinzu, in der Reihenfolge, in der ein Empfänger sie lesen soll. Jede Methode liefert TRUE, wenn das Feld angenommen wurde. Bis zu 128 Felder.

| Methode | Fügt hinzu |
|---|---|
| `AddBool(pValue)`, `AddSInt`, `AddUSInt`, `AddInt`, `AddUInt`, `AddDInt`, `AddUDInt`, `AddLInt`, `AddULInt`, `AddReal`, `AddLReal`, `AddTime` | einen Skalar. `pValue` ist `ADR(variable)` |
| `AddString(pValue, uiMaxLen)` | einen STRING. `uiMaxLen` ist das N in `STRING(N)` |
| `AddWString(pValue, uiMaxLen)` | ein WSTRING, als UTF-8 gesendet. `uiMaxLen` ist das N in `WSTRING(N)` |
| `AddDataSet(uiWriterId, udiConfigMajor)` | beginnt ein weiteres DataSet in derselben NetworkMessage: die danach hinzugefügten Felder gehören dazu. In jedem Veröffentlichungsintervall trägt eine NetworkMessage dann eine DataSetMessage je DataSet, sodass mehrere Writer ein Datagramm teilen. Bis zu 8 DataSets; Delta Frames sind aus, sobald es mehr als eines gibt |
| `SetStatus(pStatus)` | gibt dem zuletzt hinzugefügten Feld einen Status. `pStatus` ist `ADR` eines UDINT mit einem OPC-UA-StatusCode. Solange er nicht 0 ist, geht das Feld als dieser StatusCode statt seines Werts hinaus (Variant-Kodierung), und ein Empfänger liest es als schlechte Qualität. 0 sendet den Wert. RawData hat keinen Status, ein RawData-Publisher sendet also weiter den Wert |
| `AddArray(pFirst, eType, uiCount)` | ein Array aus `uiCount` Elementen jedes Typs außer STRING und WSTRING. `pFirst` ist `ADR(array[first])` |
| `AddField(pData, eType, uiCount, uiMaxLen)` | die allgemeine Form, die die anderen aufrufen |
| `Clear()` | vergisst die Feldliste und die maximale Aufrufzeit |

Der Baustein behält die Adressen, die Sie ihm geben. Rufen Sie nach einer Online-Änderung, die Variablen verschiebt, also `Clear()` auf und fügen Sie die Felder neu hinzu. WORD, DWORD und LWORD gehen über die gleich große Methode als UINT, UDINT und ULINT hinein.

## Einmal pro Zyklus aus einer einzigen Task aufrufen

Rufen Sie die Instanz einmal pro Zyklus aus einer einzigen Task auf. Rufen Sie eine Instanz nicht aus zwei Tasks auf. Mehrere Publisher in einem Programm sind in Ordnung, und jeder hat seinen eigenen Socket; geben Sie jedem seine eigene Writer-Group-ID und DataSetWriter-ID.

## FB_HLTX_TaskInfo: die Zykluszeiten einer Task lesen

Ein Baustein liest die eigenen Task-Statistiken der Runtime, die Zahlen des CODESYS-Task-Monitors, in einfache Variablen. Die Zykluszeit einer Task erreicht so HotLoop, EmberCORE und jeden OPC-UA-Client als Variable Ihres Programms. Nennen Sie die Instanz `HLTX_Task<name>`: HotLoop liest sie wie jede Variable, HotLoop for CODESYS behält jede `HLTX_Task`-Variable ohne Änderung am Profil, und EmberCORE führt die Task unter den Zykluszeiten dieser Runtime auf.

```iecst
GVL_Scan.HLTX_TaskMain : HLTX.FB_HLTX_TaskInfo;   // export it in the Symbol Configuration

// at the end of the program that runs in the task
GVL_Scan.HLTX_TaskMain();
```

| Ausgang | Bedeutung |
|---|---|
| `sTaskName` | der Name der Task, in der der Baustein läuft |
| `udiIntervalUs` | die eingestellte Zykluszeit der Task in Mikrosekunden (0 bei freilaufender oder ereignisgesteuerter Task) |
| `udiCycleUs` | wie lange das Programm im vorigen Zyklus brauchte, in Mikrosekunden |
| `udiAvgUs` | mittlere Zykluszeit seit dem letzten Zurücksetzen der Statistik durch die Runtime |
| `udiMaxUs` | längste Zykluszeit seitdem |
| `udiMinUs` | kürzeste Zykluszeit seitdem |
| `diJitterUs` | der Jitter der Task jetzt in Mikrosekunden, negativ, wenn ein Zyklus zu früh begann |
| `diJitterMinUs`, `diJitterMaxUs` | kleinster und größter Jitter seitdem |
| `udiCycleCount` | Zyklen, die die Task gelaufen ist |
| `bValid` | TRUE, sobald der Baustein die Task gelesen hat |
| `udiResult` | das eigene Ergebnis der Runtime beim letzten Lesen, 0 ist in Ordnung |

### Eine Instanz pro Task

Rufen Sie eine Instanz pro Task einmal je Zyklus am Ende eines Programms auf, das in dieser Task läuft, damit `udiCycleUs` der gerade beendete Zyklus ist. Der Baustein liest Zähler und schreibt nichts in die Runtime. Geben Sie jeder Task eine eigene Instanz: Eine Instanz, die aus zwei Tasks aufgerufen wird, meldet die Task, die sie zuletzt aufgerufen hat.
