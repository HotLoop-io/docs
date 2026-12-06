---
title: "Arduino-E/A"
description: "Schließen Sie einen Arduino an, und seine Pins werden zu Tags. Schalter lesen, Relais schalten, LED dimmen, Servo drehen oder I2C lesen, über USB oder TCP."
---

Ein Arduino am USB-Kabel wird Teil der Anlage. Laden Sie den StandardFirmata-Sketch aus der Arduino IDE. Fügen Sie die Platine in HotLoop hinzu, und ihre Pins sind Tags. Lesen Sie einen Schalter, schalten Sie ein Relais, dimmen Sie eine LED, drehen Sie einen Servo oder lesen Sie einen Sensor am I2C-Bus. Auf dem Host läuft nichts außer HotLoop.

Es funktioniert mit dem Arduino Uno und jeder anderen Platine mit Firmata-Firmware. Verbinden Sie sich über USB-Seriell oder über einen TCP-Socket für Platinen im Netzwerk.

## Platine hinzufügen

1. Spielen Sie StandardFirmata auf die Platine (Datei, Beispiele, Firmata, StandardFirmata).
2. Fügen Sie ein Gerät mit dem Protokoll `firmata` hinzu. Die Adresse ist der serielle Port, etwa `/dev/ttyACM0` oder `serial:/dev/ttyUSB0`. Für eine Platine im Netzwerk nutzen Sie `host:port`.
3. Die Optionen, alle optional: `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. 57600 ist die Geschwindigkeit von StandardFirmata. Neuere Sketches nutzen 115200. `bootWaitMs` ist die Wartezeit für eine Platine, die beim Öffnen ihres Ports neu startet.

HotLoop fragt die Platine, was sie hat. Es legt für jeden digitalen Pin ein schreibgeschütztes Tag an (`D2`, `D3`, ... so, wie die Platine sie nummeriert). Auch für jeden analogen Eingang legt es eines an (`A0` bis `A5` auf einem Uno). Die Pins 0 und 1 sind die serielle Leitung und bleiben unberührt.

## Pins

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

## Immer ehrlich

Ein digitaler Eingang meldet nur, wenn er sich ändert, daher sehen ein ruhiger Pin und eine tote Platine gleich aus. HotLoop fragt die Platine bei jeder Abfrage nach ihrer Protokollversion. Die Platine antwortet immer, sodass eine verschwundene Platine innerhalb einer Abfrage als weg erscheint. Eine Platine, die von allein neu startet, wird bemerkt (sie meldet ungefragt ihre Firmware), und HotLoop richtet alle Pins neu ein.

Jeder Schreibvorgang läuft wie jeder andere über Safe writes, und ein Pin, den Sie nicht freigegeben haben, wird nie angesteuert.
