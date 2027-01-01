---
title: "Importe un workflow y vea qué revisar"
description: "Importe un workflow existente a Cascade y lea el informe de lo que se traslada y lo que llega desactivado."
---

Traiga a Cascade los workflows que ya construyó, con un informe de lo que pasó y de lo que necesita su atención.

Ejecute esto para convertir un workflow exportado como JSON desde otra herramienta:

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

Traslada lo que reconoce con certeza: los pasos que conoce y las lecturas de campos en sus ajustes. Todo lo demás llega desactivado, y sus ajustes originales esperan en sus notas. El informe enumera cada caso y el motivo. Nunca convierte una expresión JavaScript en una suposición de lo que quiso decir. Nunca trae credenciales, porque una exportación no las incluye, y por eso el informe indica qué ranura necesita cuál. Después `workflows import workflow.yaml` lo incorpora.
