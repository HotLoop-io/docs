---
title: "Стартирайте Cascade на Podman или k3s"
description: "Стартирайте Cascade с Podman Quadlet или с Helm на k3s, върху SQLite или Postgres, с проверката на състоянието, която ползват единиците и пробите на чарта."
---

Изберете инсталацията, която пасва на вашия завод: Podman Quadlet на една машина или Helm chart на k3s. На хост с Podman `deploy/quadlet` съдържа systemd единици. Един файл и един том са Cascade върху SQLite. `deploy/quadlet/postgres` събира сървъра, един worker и PostgreSQL в отделна мрежа. И двете стартират при зареждане, рестартират се при грешка и работят само за четене, без root и без нито една capability. README файлът го описва стъпка по стъпка.

За да изтеглите версия ръчно:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

Единиците следват `:stable`, а таймерът за автоматично обновяване на Podman ги обновява.

На k3s `charts/hotloop-cascade` е Helm чартът:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

Chart-ът поставя етикетите, които чете таблото на EmberNET, върху Service и върху подовете на редактора. Затова Cascade, инсталиран от магазина, се показва в Running Apps с бутон LAUNCH. Задайте `gui.appName`, `gui.port` и `gui.displayName`, за да промените какво показва.

Това е един под върху SQLite с един том. Добавете `--set split=true` с PostgreSQL, за да го разделите на подове за API, webhook и worker, които мащабирате поотделно. Използвайте `--set postgresql.enabled=true` за база данни, която chart-ът стартира, или `externalDatabase.existingSecret` за вашата. Ключът, който запечатва съхранените идентификационни данни, се създава при първата инсталация. Ключът надживява изданието, защото изчезнал ключ би оставил всички данни в запазена база без изход. Направете резервно копие.

`hotloop-cascade healthcheck` пита собствената крайна точка за състояние на работещия сървър и приключва с 0 или 1. Единиците на Quadlet и пробите на чарта използват крайните точки зад нея.
