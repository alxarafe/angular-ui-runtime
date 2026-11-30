# URP-IO-001 — Eventos, acciones, resultados y reconciliación

**Estado:** propuesta de contrato bidireccional; pendiente de aprobación, esquemas y pruebas. [Índice](README.md).

## 1. Separar evento local de solicitud remota

No todas las pulsaciones deben convertirse en tráfico de red. URP modela dos niveles:

- **Intención del usuario:** el renderizador comunica cambios, interacciones y peticiones a la aplicación coordinadora. Puede resolverse enteramente en memoria.
- **Operación de aplicación:** la aplicación decide si ejecutar una acción, valida y solicita una operación al handler o backend correspondiente. No se confunde con `fetch`, POST ni un endpoint obligatorio.

El renderizador no conoce transacciones SQL, autorización, llamadas de negocio ni cómo persistir. La aplicación no debe interpretar si el usuario pulsó un checkbox concreto o botones Sí/No: recibe un valor booleano o un borrador de edición normalizado.

## 2. Sobre común de evento

```json
{
  "protocol": "urp/1",
  "kind": "field.edit",
  "instanceId": "edit-42",
  "eventId": "evt-001",
  "path": [{ "kind": "property", "name": "nombre" }],
  "input": { "kind": "raw", "text": "Empresa Ejemplo SL" }
}
```

Campos propuestos: `protocol`, `kind`, `instanceId`, `eventId`, destino tipado cuando proceda y carga del evento. El `eventId` permite correlación y diagnóstico local; **no** constituye por sí solo idempotencia de una operación de negocio.

### Eventos de edición previstos

| `kind` | Significado | Resultado esperado |
| --- | --- | --- |
| `field.edit` | Borrador o nuevo valor de un campo | Aplicación actualiza su estado de edición |
| `field.touched` | Finaliza una interacción editable | Política de mensajes `touched` |
| `row.add` | Solicita añadir fila con clave o identidad provisional | Actualiza documento y estructura |
| `row.remove` | Solicita retirar fila identificada | Retira sus errores, foco y referencias obsoletas |
| `row.move` | Solicita reordenar una fila identificada | Conserva identidad y contenido |
| `action.requested` | Solicita acción declarada (`save`, `cancel`, etc.) | Aplicación decide cómo tramitarla |
| `navigation.requested` | Solicita navegar hacia destino autorizado | Aplicación/router decide |
| `selection.changed` | Cambio de selección de lista u objeto | Estado de selección de la aplicación |

Los eventos visuales puros, como despliegue de una sección, pueden permanecer en el motor y no tienen que atravesar toda la pila. Si el contrato necesita persistir ese estado, se definirá un perfil de eventos de visualización.

**Entrada de campo** candidata:

```json
{ "kind": "raw", "text": "12," }
```

```json
{ "kind": "value", "slot": { "state": "value", "value": "12.50" } }
```

Un borrador `raw` no es un dato de negocio aceptado. Los textos exactos pueden conservar ceros finales, notación incompleta y puntuación local; los cambios normalizados solo se consolidan según reglas explícitas. La interpretación decimal interna no debe depender del formato visual del tema.

## 3. Operaciones de modificación del documento

Para producir solicitudes de acciones usaremos cambios tipados por ruta. Operaciones candidatas:

- `set`: escribir ranura de campo mediante `value`.
- `row.add`: añadir fila con identidad, posición explícita y valores admitidos.
- `row.remove`: eliminar fila por clave estable.
- `row.move`: mover fila por clave estable y referencia `before` (o `null` al final).

Una colección **desordenada** no admite operación `row.move`. Una fila inexistente o duplicada, una referencia a propiedad no permitida y una operación contraria a la definición efectiva deben rechazarse sin cambios parciales.

Ejemplo de borrador de cambios:

```json
[
  { "op": "set", "path": [{ "kind": "property", "name": "nombre" }],
    "value": { "state": "value", "value": "Empresa Ejemplo SL" } },
  { "op": "set", "path": [
      { "kind": "property", "name": "lineas" },
      { "kind": "row", "key": "L001" },
      { "kind": "property", "name": "cantidad" }
    ], "value": { "state": "value", "value": "3.750" } }
]
```

La aplicación mantiene una fuente de verdad editable, resuelve los eventos y deriva los cambios. **No** deben mantenerse paralelamente dos borradores independientes, uno en URP y otro en AUR, sin una regla de autoridad y reconciliación explícita.

## 4. Solicitud de acción

```json
{
  "protocol": "urp/1",
  "kind": "action.request",
  "requestId": "req-101",
  "instanceId": "edit-42",
  "actionId": "save",
  "definitionRevision": "def-a81f32",
  "baseRecordRevision": "v17",
  "changes": [
    { "op": "set", "path": [{ "kind": "property", "name": "nombre" }],
      "value": { "state": "value", "value": "Empresa Ejemplo SL" } }
  ]
}
```

`actionId` refiere exclusivamente una acción **registrada y permitida** por la aplicación para esa instancia. El cliente no puede enviar un nombre de método arbitrario. `definitionRevision` evita interpretar cambios bajo una estructura inesperada. `baseRecordRevision` es una precondición de concurrencia, nunca permiso ni autenticación. `requestId` necesita una política de idempotencia en el perfil de operación (almacenamiento de resultados, caducidad y alcance); repetirlo sin esa política no garantiza exactamente una ejecución.

Los cambios de un formulario no tienen por qué ser CRUD: `actionId` puede solicitar búsqueda, exportación, vista previa o una operación empresarial declarada, sin que URP decida sus efectos.

## 5. Resultado normalizado

Estados propuestos:

| `status` | Semántica |
| --- | --- |
| `accepted` | Acción ejecutada/reconocida; puede traer revisión y cambios canónicos |
| `rejected` | Rechazo de entrada, autorización o regla de negocio; sin confirmar mutación |
| `conflict` | Incumplimiento de precondición de versión o concurrencia |
| `failed` | Fallo de servicio/infraestructura o resultado indeterminado |

El último estado **no autoriza reintento automático de acciones no idempotentes**: una pérdida de conexión puede producir resultado incierto. Se exigirá un código estructurado que distinga fallo seguro y resultado incierto cuando el perfil de transporte lo permita.

### Éxito

```json
{
  "protocol": "urp/1",
  "kind": "action.result",
  "requestId": "req-101",
  "status": "accepted",
  "recordRevision": "v18",
  "changes": [],
  "messages": [{ "code": "SAVE_OK", "severity": "info" }]
}
```

`changes: []` expresa que no se comunica ningún cambio canónico adicional, no que la petición original se haya deshecho. En un `accepted`, la aplicación debe reconciliar revisión, valores originales/actuales y dirty-state, sin borrar borradores posteriores a la solicitud.

### Rechazo con rutas de error

```json
{
  "protocol": "urp/1",
  "kind": "action.result",
  "requestId": "req-101",
  "status": "rejected",
  "errors": [
    {
      "code": "REQUIRED",
      "path": [{ "kind": "property", "name": "nombre" }],
      "severity": "error",
      "messageKey": "validation.required"
    }
  ]
}
```

El error referencia una ruta del catálogo **visible para ese contexto**; los errores globales carecen de `path`. Nunca exponer al cliente nombres de campos protegidos, stack traces ni detalles internos de la base de datos. El cliente debe poder enfocar/revelar el error si el campo está montado y es accesible; si no, presenta un mensaje de nivel superior.

### Conflicto

```json
{
  "protocol": "urp/1",
  "kind": "action.result",
  "requestId": "req-102",
  "status": "conflict",
  "code": "STALE_RECORD",
  "recordRevision": "v19"
}
```

La política de recuperación —recargar, comparar, reconciliar o cancelar— es de la aplicación. Nunca sobrescribir automáticamente el registro más reciente.

## 6. Ciclo de vida y concurrencia del cliente

1. Obtener y comprobar definición efectiva (o recuperar su revisión válida de caché).
2. Obtener `screen.instance` con revisión de registro y permisos efectivos.
3. Inicializar estado de edición y estado visual independientes; **un único origen del borrador**.
4. Procesar eventos de edición; mantener drafts exactos y validación local sin modificar automáticamente el valor aceptado.
5. Al solicitar acción, congelar una instantánea identificable; validar que no hay errores bloqueantes.
6. Enviar a handler autorizado con precondiciones y manejo de idempotencia.
7. Procesar resultado; solo `accepted` confirma efectos. Reconciliar sin perder ediciones posteriores.
8. En conflicto, activar flujo explícito; en fallo incierto, consultar estado antes de reintentar.
9. Al desmontar, proteger navegación si hay cambios y eliminar datos transitorios sensibles.

El protocolo deberá especificar si un submit puede quedar pendiente mientras el usuario continúa editando y cómo se distinguen eventos sucesivos del mismo campo. No se dejará esa decisión a comportamientos casuales de cada runtime.

## 7. Seguridad de entradas sensibles

Credenciales, OTP, claves y otros secretos no deben circular por la telemetría genérica de `field.edit`, ni entrar en `DocumentSession` persistible, snapshots, caché ni logs. Se propone un **perfil de entrada sensible**: un `field` `STRING` con `handling: "secret"`, implementado mediante control local efímero y entrega a un handler de acción autorizado mediante canal seguro específico. `handling: "secret"` **no es** un nuevo tipo publicado del diccionario ARP. La forma exacta del sobre confidencial requiere definición posterior; no se aprobará mediante una demostración que exponga la contraseña en el bus ordinario.

## 8. Pendientes normativos

- Mapeo exacto de IDs de evento, solicitud, causalidad y reintentos.
- Codificación final de estructuras nuevas/anidadas en `row.add`.
- Atomicidad y precondiciones de movimientos o cambios múltiples.
- Enmiendas por servidor y resolución de ediciones concurrentes en la misma instancia.
- Códigos, parámetros seguros e internacionalización de mensajes.
- Semántica de operaciones no persistentes y respuestas parciales/streaming.
- Perfil de inputs sensibles y políticas de ciclo de vida.

Todos requieren vectores portables de conformance, no solo documentación narrativa.
