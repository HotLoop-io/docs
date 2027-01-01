---
title: "Instalar HotLoop Flow con Podman o Helm"
description: "Ejecute HotLoop Flow con Podman o Quadlet, en Kubernetes con Helm o desde el código. Arranca bloqueado: defina antes una contraseña de administrador."
sidebar:
  label: "Instalación"
---

Ponga HotLoop Flow en marcha en una caja o en todo un clúster, con la cuenta de administrador y el secreto de credenciales ya configurados. HotLoop Flow {{flow}} es la versión actual. Se publica como `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, una imagen para amd64 y arm64 (la de amd64 pesó 45.64 MB según Podman en la 2.8.0), además de un chart de Helm y el código fuente para compilarlo usted mismo.

La imagen es distroless, se ejecuta como usuario sin privilegios y no lleva shell, así que quien no debería estar ahí no tiene nada a lo que acceder. Elija su camino: Podman para una caja, Quadlet para convertirlo en servicio, Helm para un clúster.

Flow arranca bloqueado. Necesita una cuenta de administrador, porque un flujo puede ejecutar comandos. También necesita un secreto de credenciales, que cifra cada contraseña de broker y de base de datos guardada con sus flujos. Cada camino de abajo configura ambos.

El contexto y los cables duraderos viven en un archivo SQLite, `state.db`, en el volumen de datos, así que un reinicio los conserva. Conserve ese volumen. Con `persistence.enabled` en false en el chart, sobrevive a un reinicio del contenedor pero no a la sustitución del pod.

## Podman

Primero genere un hash de contraseña. La imagen no tiene shell, así que el hash es un subcomando del propio binario. Rechaza cualquier contraseña de menos de ocho caracteres.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Después genere el secreto de credenciales y guárdelo donde lo siga encontrando dentro de un año:

```bash
openssl rand -hex 32
```

Después ejecútelo. Ponga ambos valores entre comillas simples. Un hash bcrypt está lleno de signos de dólar, y su shell los interpretaría si no.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Abra `http://localhost:1880/` e inicie sesión como `admin`. `/health` responde con la versión en cuanto el proceso está en marcha, y `/ready` dice si el runtime realmente arrancó.

Guarde ese secreto. Todo lo que Flow cifra en el volumen solo se puede leer con él. Si recrea el contenedor con otro distinto, cada contraseña de broker guardada se pierde. Parece un arranque limpio hasta que MQTT deja de autenticarse.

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

Un servicio de usuario arranca con el sistema y sobrevive a su sesión cuando el lingering está activado para su cuenta: `loginctl enable-linger`. Con el lingering activado, sigue funcionando después de cerrar sesión y tras un reinicio.

## Helm

El chart funciona en cualquier Kubernetes, k3s incluido.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

El chart genera la contraseña de administrador y el secreto de credenciales en la primera instalación. En cada actualización los vuelve a leer del Secret existente, así que sus credenciales guardadas siguen siendo legibles. Las notas de instalación muestran cómo leer la contraseña. Para la versión indicada arriba:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

El usuario es `admin`.

Una versión es una instancia, y el chart fija `replicaCount: 1`, lo que mantiene una única fuente de verdad para la instancia. Cada instancia guarda el estado de los flujos y conexiones activas con brokers y PLC. Dos pods detrás de un mismo Service se suscribirían los dos y escribirían los dos, y InfluxDB guardaría cada lectura dos veces. Para ejecutar más, instale otra versión con sus propios flujos. Dos versiones también pueden compartir un trabajo, con un arrendamiento que deja escribir en los equipos a solo una de ellas a la vez, como en [una espera en caliente con arrendamiento](/es/flow/failover/).

Además es pequeño. El `resources.preset` por defecto es `small`, que solicita 10m de CPU y 64Mi de memoria. El proceso de Flow midió 16.6 MiB residentes en reposo, así que cabe en un nodo de borde con 64Mi de sobra. La solicitud por defecto de 512Mi del chart de node-red se quedaría en Pending ahí.

El pod se ejecuta como uid 65532 sobre un sistema de archivos raíz de solo lectura, sin escalada de privilegios, con seccomp `RuntimeDefault` y todas las capacidades de Linux eliminadas, incluida la de descubrimiento.

El chart tiene tres modos de red:

| Modo | Qué obtiene | Instancias por nodo |
|---|---|---|
| `cluster` | Una ClusterIP y lo que el clúster enrute. El valor por defecto, y la respuesta correcta salvo que necesite la capa 2. | Ilimitadas |
| `host` | Las interfaces, la tabla ARP y el dominio de difusión del host. | Una, porque el puerto es del nodo |
| `macvlan` | Su propia MAC e IP en la VLAN de destino, en el mismo segmento que los PLC. Necesita Multus. | Ilimitadas |

`macvlan` es la razón de que existan los modos, porque un pod que solo ve lo que el clúster le enruta no puede escanear una red de PLC. Cada instancia lleva su propia dirección, así que las instancias comparten segmento sin choques de puertos. El [README de Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) explica los modos y los perfiles de recursos al completo.

:::note[Dónde se ha ejecutado el chart]
El chart se ha instalado y probado en un clúster k3s de cuatro nodos, en el modo de red `cluster` por defecto. La prueba cubrió el inicio de sesión, un flujo desplegado por la API, ese flujo sobreviviendo a un reinicio del pod, las actualizaciones y un despliegue desde la App Store de EmberNET mediante Fleet. Los modos `host` y `macvlan` se renderizan, pasan el lint, se rechazan cuando están mal configurados y se han ejecutado en hardware real (2026-11-17).
:::

## Una VLAN por pestaña

Una pestaña, un subflujo o un solo nodo puede vincular sus conexiones a una interfaz de red. Así, un mismo Flow puede tener una pestaña por máquina en una caja cuyo único puerto transporta una VLAN para cada una, aunque todas las VLAN tengan la misma subred y las mismas direcciones de dispositivo. En una pestaña, defina la variable de entorno `FLOW_NETWORK_INTERFACE` y todos los nodos cliente de ella la heredan. El nodo `modbus-server` tiene el mismo campo, de modo que dos servidores pueden escuchar en la misma dirección y puerto, uno por VLAN.

El pod tiene que ver la interfaz VLAN, así que ejecútelo con la red del host: `network.mode: host` en el chart, o `Network=host` en una unidad de Quadlet. Vincular un socket a una interfaz no requiere ninguna capacidad en Linux 5.7 y posteriores. En un kernel anterior requiere `CAP_NET_RAW`, y el valor de chart `bindToInterface.netRaw` (por defecto `false`) añade esa capacidad y ninguna más. La prueba de laboratorio usó dos espacios de nombres de red que comparten `192.168.1.0/24`.

## Desde la App Store de EmberNET

Ejecutar Flow no requiere ningún paso de EmberNET. El chart lleva las etiquetas que busca la App Store de EmberNET, así que si ya ejecuta EmberCORE, Flow está en su catálogo y aparece como una tarjeta.

Para un tenant en su propio clúster, EmberCORE lo despliega mediante Fleet, que requiere EmberCORE 4.9.37 o posterior. El chart pone las etiquetas de tenant de EmberCORE en todo lo que crea.

La tarjeta desplegada muestra bien su nombre y su icono. El pod y el Service llevan la anotación `embernet.ai/app-icon`, que por defecto apunta al icono del propio chart, así que EmberCORE nunca tiene que adivinar un icono a partir del nombre de la versión. Defina `embernet.appIcon` para usar el suyo y sírvalo con `Access-Control-Allow-Origin`, o la tarjeta aparecerá en blanco. La etiqueta `embernet.ai/app-name` es el nombre del chart. La instancia está en `app.kubernetes.io/instance` y en el nombre del Service, y ningún selector cambió, así que actualizar en el sitio no da problemas.

Las [notas de la versión](https://hotloop.io/releases/flow/) tienen todas las versiones hasta 0.1.0.

## Desde el código fuente

Necesita Go y Node. El editor se compila primero y se incrusta en el binario con `go:embed`, así que todo binario que produce una compilación de Go lleva el editor dentro.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

El directorio de datos por defecto es `/data`, que encaja con un contenedor. En su portátil, apúntelo a otro sitio:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Si viene de Emberwire 0.1.0

La 2.x es una ruptura limpia con la 0.1.0. Las variables `EMBERWIRE_*` ahora son `HOTLOOP_FLOW_*`. Los dos tipos de nodo de configuración de base de datos son `hotloop-flow-influxdb` y `hotloop-flow-postgres`, los módulos WASM exportan `hotloop_flow_*`, las métricas son `hotloop_flow_*` y la cabecera de despliegue es `HotLoop-Flow-Deployment-Rev`.

Flow no puede leer un archivo de credenciales de la 0.1.0. Al arrancar nombra el archivo, dice que lo escribió Emberwire y le indica que lo aparte y vuelva a introducir las credenciales. La imagen 0.1.0 sigue en `ghcr.io/embernet-ai/emberwire:0.1.0`, y las [notas de la versión](https://hotloop.io/releases/flow/) enumeran cada cambio incompatible.
