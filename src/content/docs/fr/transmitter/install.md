---
title: "Installer HotLoop Transmitter"
description: "Installez la bibliothèque dans le dépôt de bibliothèques CODESYS, ajoutez-la à votre projet et résolvez toute erreur de bloc grâce au tableau."
---

Il vous faut CODESYS 3.5 SP22 ou ultérieur et un runtime dont la cible dispose des composants SysSocket et SysTimeRtc. Les runtimes CODESYS Control pour Linux SL ont les deux. SysTimeRtc est nouveau dans la 1.1.0, pour l'horodatage.

## Tout installer d'un coup avec CODESYS Installer

Depuis la 1.1.0, la version inclut aussi `HotLoopTransmitter-1.3.0.package`, que vous trouvez sur https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Installez-le avec CODESYS Installer dans l'IDE : Tools, CODESYS Installer. Ou passez la fenêtre et utilisez sa ligne de commande, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. L'Installer place la bibliothèque dans le dépôt de bibliothèques de ce profil, sous la société HotLoop. Passez ensuite à l'étape 3 ci-dessous. Le paquet est la même bibliothèque que le fichier `.library`, dans un ZIP que l'Installer sait lire, donc les deux voies donnent la même bibliothèque.

## Installer depuis le fichier de la bibliothèque, pas à pas

1. Téléchargez `HotLoopTransmitter-1.3.0.library` depuis https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library, et vérifiez-le avec `SHA256SUMS` dans le même dossier (`sha256sum -c SHA256SUMS`).
2. Dans l'IDE CODESYS : Tools, Library Repository, Install, puis choisissez le fichier. Elle est maintenant dans le dépôt sous la société HotLoop.
3. Dans votre projet, ouvrez le Library Manager de l'application, Add Library, et choisissez HotLoop Transmitter. SysSocket, SysTimeRtc et leurs bibliothèques d'interface arrivent avec elle comme dépendances et ne demandent rien de votre part.
4. Déclarez un `HLTX.FB_HLTX_Publisher`, ajoutez vos champs, appelez-le à chaque cycle (le README donne l'exemple).
5. Téléchargez vers le contrôleur. La destination doit être joignable depuis le réseau du contrôleur ; pour le multicast, les commutateurs du réseau doivent acheminer le groupe.

Le fichier `.compiled-library` est la même bibliothèque sans son code source. Installez celui-ci pour garder le Structured Text caché dans le Library Manager. Il se trouve dans le même dossier, sous le nom `HotLoopTransmitter-1.3.0.compiled-library`.

Tout écouteur UDP sur le port de destination vous montre ce qui arrive. Un petit programme Go fait très bien l'affaire, car il écoute sur un port ou rejoint un groupe multicast. Il affiche chaque datagramme sous forme d'une ligne de JSON avec son hexadécimal.

## Ajoutez HotLoop Alarms pour les alarmes propres à l'automate

Depuis la 1.2.0, le même dossier contient aussi `HotLoopAlarms-1.0.0.0.library` et `HotLoopAlarms-1.0.0.0.compiled-library`. C'est la bibliothèque pour les alarmes propres à un automate. Installez l'un ou l'autre comme la bibliothèque Transmitter et ajoutez-le au Library Manager de l'application. Le projet a besoin d'une Alarm Configuration, et HotLoop 4.23.6 et ultérieur lit le bloc.

## Corrigez une erreur de bloc avec le tableau

| `eError` | Signification | À faire |
|---|---|---|
| `NoFields` | aucun champ n'a été ajouté | appelez une méthode `Add` avant d'activer |
| `BadInterval` | `tPublishingInterval` est inférieur à 1 ms | renseignez-le |
| `BadAddress` | `sDestination` n'est pas une adresse IPv4 en notation pointée | corrigez-la |
| `SocketCreate`, `SocketOption` | le runtime a refusé un appel de socket ; `diLastSocketResult` donne son code | le bloc réessaie seul après `tRetry` |
| `TooBig` | les champs ne tiennent pas dans 1472 octets | publiez-en moins, ou utilisez deux éditeurs avec des writer id différents |
| `BadField` | une adresse stockée a été effacée | `Clear()` puis ajoutez de nouveau les champs |
