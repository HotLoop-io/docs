---
title: "Instalar HotLoop Flow con Podman o Helm"
description: "Ejecute HotLoop Flow con Podman o Quadlet, en Kubernetes con Helm o desde el código. Arranca bloqueado: defina antes una contraseña de administrador."
sidebar:
  label: "Instalación"
---

HotLoop Flow {{flow}} es la versión actual. Se entrega como `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, una imagen para amd64 y arm64 (la de amd64 midió 45.64 MB según Podman en 2.8.0), además de un chart de Helm y el código fuente para compilarlo usted mismo. 2.9.0, 2.9.1, 2.10.0, 2.11.0, 2.12.0, 2.13.0, 2.14.0, 2.15.0, 2.16.0, 2.16.2, 2.16.3, 2.16.4, 2.16.5, 2.16.6, 2.18.7, 2.19.0, 2.20.0 y 2.22.0 son solo amd64, y 2.10.2, 2.11.1, 2.12.1, 2.13.1, 2.14.1, 2.15.1, 2.16.1, 2.18.8, 2.19.1, 2.20.1 y 2.23.1 se compilan para amd64 y arm64 (2.10.1 tiene chart pero no imagen, así que nunca la fije), de modo que una placa o una máquina arm64 que se quedó en 2.13.1 puede pasar a 2.23.1. La imagen es distroless, se ejecuta como usuario sin privilegios y no tiene shell, así que no hay nada donde entrar, ni para usted ni para quien no debería estar ahí. En esta página no hay camino con Docker ni Compose: Podman para una máquina, Quadlet para convertirlo en servicio, Helm para un clúster.

Flow arranca bloqueado. Se niega a ejecutarse sin una cuenta de administrador, porque un flujo puede ejecutar comandos. Y se niega a ejecutarse sin un secreto de credenciales, que cifra todas las contraseñas de brokers y bases de datos guardadas con sus flujos. Todos los caminos de abajo definen ambos.

Desde 2.2.0 el contexto y los cables duraderos viven en un archivo SQLite, `state.db`, en el volumen de datos, de modo que un reinicio ya no los borra. Conserve ese volumen. Con `persistence.enabled` en false en el chart, sobrevive al reinicio de un contenedor y no a la sustitución de un pod.

## Podman

Genere primero un hash de contraseña. La imagen no tiene shell, así que el hash es un subcomando del propio binario, y rechaza cualquier cosa de menos de ocho caracteres.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Después genere el secreto de credenciales y guárdelo donde lo siga encontrando dentro de un año:

```bash
openssl rand -hex 32
```

Luego ejecútelo. Ambos valores van entre comillas simples, porque un hash bcrypt está lleno de signos de dólar y, si no, su shell se los comerá.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Abra `http://localhost:1880/` e inicie sesión como `admin`. `/health` responde con la versión en cuanto el proceso está en marcha, y `/ready` dice si el runtime realmente arrancó.

Conserve ese secreto. Todo lo que Flow cifra en el volumen solo se puede leer con él. Si recrea el contenedor con otro, todas las contraseñas de brokers guardadas desaparecen, y parece un arranque limpio hasta justo el momento en que MQTT deja de autenticarse.

## Quadlet

Para un servicio que arranca con el sistema y se reinicia solo. Necesita Podman 4.4 o posterior. Ponga los secretos en un archivo que solo usted pueda leer:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Luego describa el contenedor a systemd. Guarde esto como `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

Un servicio de usuario solo arranca con el sistema, y solo sobrevive a su sesión, si el lingering está activado para su cuenta: `loginctl enable-linger`. Si se lo salta, funciona bien hasta que cierra la sesión o la máquina se reinicia.

## Helm

El chart funciona en cualquier Kubernetes, k3s incluido.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

El chart genera la contraseña de administrador y el secreto de credenciales en la primera instalación, y lee ambos del Secret existente en cada actualización, de modo que una actualización nunca rota el secreto bajo sus credenciales guardadas. Las notas de instalación imprimen cómo leer la contraseña. Para la versión anterior:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

El usuario es `admin`. Antes de 2.0.2 esa contraseña generada nunca funcionaba, porque el hash que comprobaba la aplicación se hizo a partir de una contraseña aleatoria distinta de la que guardó el chart. Actualizar una versión instalada así lo arregla en el sitio, y ni la contraseña ni el secreto de credenciales cambian.

Una versión es una instancia, y el chart fija `replicaCount: 1`, que mantiene una única fuente de verdad para la instancia. Cada instancia guarda el estado de los flujos y conexiones vivas con brokers y PLC. Dos pods detrás de un mismo Service se suscribirían y escribirían los dos, e InfluxDB guardaría en silencio cada lectura dos veces. Para ejecutar más, instale otra versión con sus propios flujos. Dos versiones también pueden compartir un trabajo, con un arrendamiento que deja escribir en el equipo a una sola de ellas a la vez: [un respaldo en caliente con arrendamiento](/es/flow/failover/).

También es pequeño. El `resources.preset` por defecto es `small`, que solicita 10m de CPU y 64Mi de memoria. El proceso de Flow midió 16.6 MiB residentes en reposo, así que se planifica en un nodo de borde con 64Mi libres, donde la solicitud por defecto de 512Mi del chart de node-red se quedaría en Pending.

El pod se ejecuta con uid 65532 sobre un sistema de archivos raíz de solo lectura, sin escalada de privilegios, con seccomp `RuntimeDefault` y todas las capacidades de Linux eliminadas, descubrimiento incluido. Hasta 2.0.4 el chart añadía `NET_RAW` y `NET_ADMIN` siempre que el descubrimiento estaba activado, para barridos ARP que nadie llegó a escribir. 2.0.5 lo dejó, y no necesita cambiar nada de lo que haya definido.

El chart tiene tres modos de red:

| Modo | Qué obtiene | Instancias por nodo |
|---|---|---|
| `cluster` | Una ClusterIP y lo que el clúster enrute. El valor por defecto, y la respuesta correcta salvo que necesite la capa 2. | Ilimitadas |
| `host` | Las interfaces, la tabla ARP y el dominio de difusión del host. | Una, porque el puerto es del nodo |
| `macvlan` | Su propia MAC e IP en la VLAN de destino, en el mismo segmento que los PLC. Necesita Multus. | Ilimitadas |

`macvlan` es la razón de que existan los modos, porque escanear una red de PLC no sirve de nada desde un pod que solo ve lo que el clúster le enruta. Es seguro para varias instancias y está justo en ese segmento, sin colisiones de puertos porque cada instancia lleva su propia dirección. El [README de Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) cubre los modos y los preajustes de recursos por completo.

:::note[Dónde se ha ejecutado el chart]
El chart se ha instalado y ejercitado en un clúster k3s de cuatro nodos, en el modo de red `cluster` por defecto: inicio de sesión, un flujo desplegado a través de la API, ese flujo sobreviviendo al reinicio de un pod, actualizaciones y un despliegue desde la App Store de EmberNet a través de Fleet. Los modos `host` y `macvlan` se renderizan, pasan lint y se rechazan cuando están mal configurados, y se han ejecutado en hardware real (2026-11-17).
:::

## Una VLAN por pestaña

2.9.0 permite que una pestaña, un subflujo o un solo nodo vincule sus conexiones a una interfaz de red, de modo que un Flow puede tener una pestaña por cada máquina en un equipo cuyo único puerto lleva una VLAN para cada una, incluso cuando todas las VLAN tienen la misma subred y las mismas direcciones de dispositivo. La forma por pestaña es la variable de entorno `FLOW_NETWORK_INTERFACE` en la pestaña, y todos los nodos cliente de ella la heredan. 2.9.1 añade el mismo campo al nodo `modbus-server`, de modo que dos servidores pueden escuchar en la misma dirección y puerto, uno por VLAN.

El pod tiene que ver la interfaz de la VLAN, así que ejecútelo con la red del host: `network.mode: host` en el chart, o `Network=host` en una unidad Quadlet. Vincular un socket a una interfaz no necesita ninguna capacidad en Linux 5.7 y posteriores. En un kernel más antiguo necesita `CAP_NET_RAW`, y el valor del chart `bindToInterface.netRaw` (por defecto `false`) añade esa única capacidad y nada más. Se probó en un laboratorio de dos espacios de nombres de red que comparten `192.168.1.0/24`, y no se ejecutó nada en la red de una planta.

## Desde la App Store de EmberNet

No lo necesita, y no hay ningún paso de EmberNet en ninguna parte para ejecutar Flow. Pero el chart lleva las etiquetas que busca la App Store de EmberNet, así que si ya ejecuta EmberCORE, Flow está en su catálogo y aparece como un icono.

Para un tenant en su propio clúster, EmberCORE lo despliega a través de Fleet, que requiere EmberCORE 4.9.37 o posterior. Las versiones anteriores creaban un bundle de Fleet que no instalaba nada. Desde Flow 2.0.3 el chart pone las etiquetas de tenant de EmberCORE en todo lo que crea.

Desde 2.0.4 el icono desplegado muestra bien su nombre e icono. El pod y el Service llevan la anotación `embernet.ai/app-icon`, que por defecto es el icono del propio chart, de modo que EmberCORE deja de adivinar un icono a partir del nombre de la versión, que nunca coincidía. Defina `embernet.appIcon` para usar el suyo, y sírvalo con `Access-Control-Allow-Origin`, o el icono aparece en blanco. La etiqueta `embernet.ai/app-name` es ahora el nombre del chart, no el de la versión. La instancia sigue en `app.kubernetes.io/instance` y en el nombre del Service, y ningún selector cambió, así que actualizar en el sitio no da problemas.

Las [notas de la versión](https://hotloop.io/releases/flow/) tienen todas las versiones hasta 0.1.0.

## Desde el código fuente

Necesita Go y Node. El editor se compila primero y se incrusta en el binario con `go:embed`, así que una compilación de Go sin él falla por un patrón que falta en lugar de entregarle un binario sin editor.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

El directorio de datos por defecto es `/data`, que es correcto en un contenedor y probablemente no lo que quiere en su portátil, así que apúntelo a otro sitio:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Si viene de Emberwire 0.1.0

2.x es una ruptura limpia: 0.1.0 no tenía usuarios a los que romper, y una capa de compatibilidad sin usuarios es solo un sitio donde viven los errores. Las variables `EMBERWIRE_*` ahora son `HOTLOOP_FLOW_*`, los dos tipos de nodo de configuración de base de datos son `hotloop-flow-influxdb` y `hotloop-flow-postgres`, los módulos WASM exportan `hotloop_flow_*`, las métricas son `hotloop_flow_*` y la cabecera de despliegue es `HotLoop-Flow-Deployment-Rev`.

Un archivo de credenciales de 0.1.0 no se puede leer. Desde 2.0.1 Flow lo dice al arrancar: nombra el archivo, dice que lo escribió Emberwire y le indica que lo aparte y vuelva a introducir las credenciales. La imagen 0.1.0 sigue en `ghcr.io/embernet-ai/emberwire:0.1.0`, y las [notas de la versión](https://hotloop.io/releases/flow/) enumeran cada ruptura.
