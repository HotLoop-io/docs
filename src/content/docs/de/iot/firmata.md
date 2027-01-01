---
title: "Arduino-E/A"
description: "Schließen Sie einen Arduino an, und seine Pins werden zu Tags. Schalter lesen, Relais schalten, LED dimmen, Servo drehen oder I2C lesen, über USB oder TCP."
---

Ein Arduino an einem USB-Kabel wird Teil des Werks. Laden Sie den Sketch StandardFirmata, der mit der Arduino-IDE kommt, und fügen Sie die Platine zu HotLoop hinzu. Ihre Pins sind dann Tags. Lesen Sie einen Schalter, steuern Sie ein Relais, dimmen Sie eine LED, drehen Sie einen Servo oder lesen Sie einen Sensor am I2C-Bus. Auf dem Host läuft nichts außer HotLoop.

Es funktioniert mit dem Arduino Uno und jeder anderen Platine mit Firmata-Firmware. Verbinden Sie sich über USB-Seriell oder über einen TCP-Socket für Platinen im Netzwerk.

## Eine Platine in drei Schritten hinzufügen

1. Spielen Sie StandardFirmata auf die Platine (Datei, Beispiele, Firmata, StandardFirmata).
2. Fügen Sie ein Gerät mit dem Protokoll `firmata` hinzu. Die Adresse ist eine der folgenden:

* Ein serieller Port, etwa `/dev/ttyACM0` oder `serial:/dev/ttyUSB0`.
* `host:port`, für eine Platine im Netzwerk.

3. Jede Option ist optional. Ein vollständiger Satz sieht so aus: `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`.

`bootWaitMs` ist, wie lange auf eine Platine gewartet wird, die beim Öffnen ihres Ports neu startet. StandardFirmata läuft mit 57600, neuere Sketche nutzen 115200.

HotLoop fragt die Platine, was sie hat, und legt ein schreibgeschütztes Tag an für:

* Jeden digitalen Pin (`D2`, `D3`, ... wie die Platine sie nummeriert).
* Jeden analogen Eingang (`A0` bis `A5` bei einem Uno).

Die Pins 0 und 1 sind die serielle Leitung und bleiben unberührt.

## Pin-Adressen sagen, was jeder Pin tut

| Adresse | Was es ist |
|---|---|
| `D13` | ein digitaler Pin: ein Eingang, bis eine Person ihn zum Schreiben freigibt und schreibt, dann ein Ausgang |
| `D2:in`, `D2:pullup` | ein Eingang, auf Wunsch mit aktiviertem Pull-up |
| `D13:out` | von Anfang an ein Ausgang, der seinen Wert über eine Wiederverbindung behält |
| `D9:pwm` | ein PWM-Ausgang, von 0 bis zum Höchstwert des Pins (255 auf einem Uno) |
| `D10:servo` | ein Servo, 0 bis 180 Grad |
| `A0` | ein analoger Eingang, der Rohwert (0 bis 1023 auf einem Uno); die Skalierung des Tags macht daraus Volt oder Grad |
| `I2C:0x48:0x00:2` | 2 Bytes aus Register 0 des I2C-Geräts an 0x48, als eine Zahl |

I2C-Schreibvorgänge senden Register und Wert in genau dieser Zahl von Bytes. Geben Sie `I2C:0x40:0x01:1` zum Schreiben frei und schreiben Sie 126, um Register 1 auf 0x7E zu setzen. Lassen Sie das Register weg (`I2C:0x48::2`) bei einem Gerät, das keines hat. Ein Gerät, das nicht antwortet, liefert schlechte Qualität mit der Adresse im Grund, nie eine veraltete Zahl.

## Eine ausgefallene Platine erscheint innerhalb einer Abfrage als weg

Ein digitaler Eingang meldet sich nur, wenn er sich ändert, also sehen ein ruhiger Pin und eine tote Platine gleich aus. HotLoop fragt die Platine bei jeder Abfrage nach ihrer Protokollversion. Die Platine antwortet immer, also erscheint eine Platine, die verschwunden ist, innerhalb einer Abfrage als weg. HotLoop bemerkt eine Platine, die von selbst neu startet, denn sie meldet ihre Firmware ungefragt. Es richtet dann jeden Pin neu ein.

Jeder Schreibzugriff läuft wie jeder andere über Safe writes, und ein Pin, den Sie nicht scharf geschaltet haben, wird nie angesteuert.
