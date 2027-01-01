---
title: "Бърз старт: Flow на порт 1880"
description: "Изградете или стартирайте HotLoop Flow, задайте админ акаунта и тайната за идентификационни данни, от които се нуждае, и отворете редактора на порт 1880."
---

Накарайте Flow да сервира своя редактор на порт 1880, с админ акаунта и тайната за идентификационни данни, които му трябват за старт. Изградете го от изходния код:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Първо изградете редактора. Пакетът се вгражда с `go:embed`, така че Go компилацията успява едва когато пакетът съществува. Всеки двоичен файл, който създава, носи редактора в себе си.

Или стартирайте публикувания образ и прескочете изграждането:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Генерирайте хеша с `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. Образът е distroless и работи без root, без шел вътре. Няма в какво да се направи `exec` и няма от къде да се мине нататък.

Отворете <http://localhost:1880>, за да изградите потока в редактора. Или сложете `flows.json` в директорията с данни и рестартирайте. Редакторът е Astro със Svelte острови върху платно от чист TypeScript и роден SVG. Изгражда се в статични файлове в двоичния файл, така че работи на устройство без интернет. Прочетен от `web/dist/_astro` след `npm run build`, размерът му е:

- JS: 62.5 kB със gzip, 190.7 kB минифициран
- CSS: 6.8 kB със gzip, 30.1 kB минифициран

## Всяка команда, която двоичният файл изпълнява

| Команда | Какво прави |
|---|---|
| `hotloop-flow` | Обслужва средата за изпълнение, административния API и редактора. По подразбиране. |
| `hotloop-flow -config <path>` | Същото, от YAML файл. Чете и `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | bcrypt хеш за парола. Приема `-password` или `HOTLOOP_FLOW_PASSWORD`. Отказва всичко под 8 знака. |
| `hotloop-flow import <flows.json>` | Съобщава какво би станало, преди да го внедрите. |
| `hotloop-flow diff <old> <new>` | Diff възел по възел на два файла с потоци. Също diff драйвер и difftool на git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Прави ключ на издател, подписва [плъгин](/bg/flow/plugins/) и изпълнява всяка проверка, която сървърът прави при зареждане, като казва защо би го отказал. |
| `hotloop-flow test <tests.yaml>` | Изпълнява [тестове на потоци](/bg/flow/tests/) в процеса. `-junit` за CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Показва diff спрямо работеща инстанция, после внедрява с бележка. За CI/CD. |
| `hotloop-flow export` | Работещият файл с потоци, байт по байт, или `-deployment N` от историята. |
| `hotloop-flow token` | Нов API токен и хешът, който се конфигурира за него. |
| `hotloop-flow bench` | Бенчмарк средата, която произведе [числата](/bg/flow/overview/#числата). |
| `hotloop-flow version` | Версията. |
