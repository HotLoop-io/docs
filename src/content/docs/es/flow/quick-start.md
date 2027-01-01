---
title: "Inicio rápido: Flow en el puerto 1880"
description: "Compile o ejecute HotLoop Flow, defina la cuenta de administrador y el secreto de credenciales que necesita, y abra el editor en el puerto 1880."
---

Haga que Flow sirva su editor en el puerto 1880, con la cuenta de administrador y el secreto de credenciales que necesita para arrancar. Compílelo desde el código fuente:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Compile primero el editor. El paquete se incrusta con `go:embed`, así que una compilación de Go solo tiene éxito cuando el paquete existe. Cada binario que produce lleva el editor dentro.

O ejecute la imagen publicada y sáltese la compilación:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Genere el hash con `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. La imagen es distroless y corre sin root, sin shell dentro. No hay nada en lo que hacer `exec` y nada desde donde pivotar.

Abra <http://localhost:1880> para construir el flujo en el editor. O deje un `flows.json` en el directorio de datos y reinicie. El editor es Astro con islas de Svelte sobre un lienzo de TypeScript puro y SVG nativo. Se compila a archivos estáticos dentro del binario, así que funciona en un equipo sin internet. Leído de `web/dist/_astro` después de `npm run build`, su tamaño es:

- JS: 62.5 kB comprimido con gzip, 190.7 kB minificado
- CSS: 6.8 kB comprimido con gzip, 30.1 kB minificado

## Todos los comandos que ejecuta el binario

| Comando | Qué hace |
|---|---|
| `hotloop-flow` | Sirve el runtime, la API de administración y el editor. Es el valor por defecto. |
| `hotloop-flow -config <path>` | Lo mismo, desde un archivo YAML. También lee `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | Hash bcrypt de una contraseña. Acepta `-password` o `HOTLOOP_FLOW_PASSWORD`. Rechaza cualquier cosa de menos de 8 caracteres. |
| `hotloop-flow import <flows.json>` | Informa de lo que pasaría antes de desplegarlo. |
| `hotloop-flow diff <old> <new>` | Diff nodo a nodo de dos archivos de flujo. También es el controlador de diff y difftool de git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Crea una clave de editor, firma un [plugin](/es/flow/plugins/) y ejecuta todas las comprobaciones que hace un servidor al cargarlo, diciendo por qué lo rechazaría. |
| `hotloop-flow test <tests.yaml>` | Ejecuta [pruebas de flujos](/es/flow/tests/) en proceso. `-junit` para CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Muestra el diff frente a una instancia en marcha y luego despliega con una nota. Para CI/CD. |
| `hotloop-flow export` | El archivo de flujo en ejecución, byte a byte, o `-deployment N` del historial. |
| `hotloop-flow token` | Un token de API nuevo y el hash que se configura para él. |
| `hotloop-flow bench` | El banco de pruebas que produjo [las cifras](/es/flow/overview/#las-cifras). |
| `hotloop-flow version` | La versión. |
