---
title: "Instalar HotLoop Transmitter"
description: "Instale la biblioteca en el repositorio de CODESYS, añádala a su proyecto y resuelva cualquier error de bloque con la tabla de soluciones."
---

Necesita CODESYS 3.5 SP22 o posterior y un runtime cuyo target tenga los componentes SysSocket y SysTimeRtc. Los runtimes CODESYS Control para Linux SL tienen ambos. SysTimeRtc es nuevo en 1.1.0 y aporta la marca de tiempo.

## Instale todo de una vez con CODESYS Installer

Desde la 1.1.0 la versión incluye también `HotLoopTransmitter-1.3.0.package`, que encuentra en https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Instálelo con CODESYS Installer en el IDE: Tools, CODESYS Installer, o prescinda de la ventana y use su línea de comandos, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. El Installer coloca la biblioteca en el repositorio de ese perfil, bajo la empresa HotLoop, así que pasa al paso 3. Ambas vías dan la misma biblioteca, porque el paquete es el archivo `.library` dentro de un ZIP que el Installer lee.

## Instale desde el archivo de la biblioteca, paso a paso

1. Descargue `HotLoopTransmitter-1.3.0.library` desde https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library y compruébelo con `SHA256SUMS` de la misma carpeta (`sha256sum -c SHA256SUMS`).
2. En el IDE de CODESYS: Tools, Library Repository, Install, elija el archivo y queda en el repositorio bajo la empresa HotLoop.
3. En su proyecto, abra el Library Manager de la aplicación, Add Library, y elija HotLoop Transmitter. SysSocket, SysTimeRtc y sus bibliotecas de interfaz vienen con ella como dependencias y no necesitan nada de usted.
4. Declare un `HLTX.FB_HLTX_Publisher`, añada sus campos y llámelo en cada ciclo (el README tiene el ejemplo).
5. Descargue al controlador, cuya red debe alcanzar el destino; para multicast, los conmutadores de la red deben transportar el grupo.

El archivo `.compiled-library` es la misma biblioteca sin su código fuente, en la misma carpeta que `HotLoopTransmitter-1.3.0.compiled-library`. Instale ese para mantener oculto el Structured Text.

Cualquier receptor UDP en el puerto de destino le muestra lo que llega. Un programa pequeño en Go funciona bien, porque escucha en un puerto o se une a un grupo multicast. Imprime cada datagrama como una línea de JSON con su hexadecimal.

## Añada HotLoop Alarms para las alarmas propias del PLC

Desde la 1.2.0, la misma carpeta contiene también `HotLoopAlarms-1.0.0.0.library` y `HotLoopAlarms-1.0.0.0.compiled-library`, la biblioteca para las alarmas propias de un PLC. Instale cualquiera de las dos igual que la biblioteca Transmitter y añádala al Library Manager de la aplicación. El proyecto necesita una Alarm Configuration, y HotLoop 4.23.6 y posteriores leen el bloque.

## Resuelva un error de bloque con la tabla

| `eError` | Significado | Qué hacer |
|---|---|---|
| `NoFields` | no se añadió ningún campo | llame a un método `Add` antes de habilitar |
| `BadInterval` | `tPublishingInterval` es menor de 1 ms | defínalo |
| `BadAddress` | `sDestination` no es una dirección IPv4 con puntos | corríjala |
| `SocketCreate`, `SocketOption` | el runtime rechazó una llamada de socket; `diLastSocketResult` tiene su código | el bloque reintenta por sí solo tras `tRetry` |
| `TooBig` | los campos no caben en 1472 bytes | publique menos, o use dos publicadores con distintos writer id |
| `BadField` | se borró una dirección guardada | `Clear()` y añada los campos de nuevo |
