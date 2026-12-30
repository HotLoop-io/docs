---
title: "Notas de versión: HotLoop Cascade 1.9.6"
description: "Qué trae HotLoop Cascade 1.9.6, qué cambia al actualizar y qué conviene leer antes de tocar una planta en marcha."
sidebar:
  label: "1.9.6"
---

## Qué es esto

1.9.6 abre Cascade dentro del panel de EmberNet con tu sesión ya iniciada. El panel responde por ti en cada petición, así que nadie escribe una contraseña dos veces.

## Qué cambió

- **Inicio de sesión desde el panel.** Dale a Cascade la clave pública del panel y comprueba la cabecera firmada que envía el panel. Tu rol del panel pasa a ser tu rol en Cascade, y un cambio en el panel llega en tu siguiente petición.
- **Una sola comprobación en todo HotLoop.** Gateway, Flow y Cascade verifican el token del panel con el mismo código, así que una corrección llega a los tres.
- **Se abre en el marco del panel.** Con el inicio de sesión desde el panel activo, las páginas del editor se cargan dentro del panel. Todo lo demás de la política de contenido sigue como estaba.
- **Valores del chart.** El chart recibe la clave pública en `embernetSignin`, la monta y avisa al panel de que inicia la sesión de las personas.
- **Junto a tus otros inicios de sesión.** Las cuentas locales, OIDC, LDAP, SAML y SCIM funcionan igual que antes.

## Actualizar y volver atrás

Sin migraciones. `helm upgrade` a la 1.9.6, o deje que `:stable` actualice las unidades Quadlet. Volver a la 1.9.5 es seguro, porque nada cambió en la base de datos.
