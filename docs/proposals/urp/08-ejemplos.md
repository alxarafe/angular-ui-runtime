# URP-EXAMPLES-001 — Ejemplos trazables de la propuesta

**Estado:** ejemplos de diseño ilustrativos. No son fixtures certificados ni sustituyen los JSON Schemas pendientes. Todos usan sintaxis candidata `urp/1`; consulte el [índice](README.md) y [contrato de datos](02-contrato-de-pantalla-y-valores.md).

## A. Login con imagen, usuario, contraseña y botón

### Definición candidata

```json
{
  "protocol": "urp/1",
  "kind": "screen.definition",
  "screenId": "auth.login",
  "revision": "login-def-001",
  "requiredCapabilities": ["forms", "content.image", "sensitive.input"],
  "fields": {
    "usuario": { "type": "STRING", "label": "Usuario", "required": true },
    "clave": { "type": "STRING", "label": "Contraseña", "required": true,
      "handling": "secret" }
  },
  "collections": {},
  "layout": {
    "kind": "form",
    "children": [
      { "kind": "image", "id": "candado", "source": "assets/candado.png",
        "alt": "", "role": "decorative" },
      { "kind": "field", "bind": "usuario" },
      { "kind": "field", "bind": "clave" },
      { "kind": "actions", "items": ["entrar"] }
    ]
  },
  "actions": [{ "id": "entrar", "kind": "submit" }]
}
```

**Aclaraciones:**

- No se ha aprobado todavía `handling: "secret"`, la capacidad `sensitive.input` ni la política de activos. Esta propuesta señala expresamente lo que falta diseñar. No se debe implementar este login como demo «segura» usando simplemente un campo normal serializado.
- `assets/candado.png` es referencia a recurso de aplicación. Su resolución, caché y política de origen deberán ser definidas por el perfil de recursos.
- El tema AUR decide disposición y estilo; Solúcar podría registrar una imagen o control propios si el contrato habilita una extensión. El login no necesita ARP ni persistencia CRUD.
- La `screen.instance` de login **no debería incluir la contraseña**. Esta se mantiene en un control efímero fuera del ciclo normal de snapshots y se entrega a un handler seguro; pendiente de especificar la envoltura exacta, canal y auditoría.
- La respuesta del servidor al login debe evitar filtrar existencia de usuarios y tratar la autenticación fuera de cualquier inferencia de permisos desde la interfaz.

### Prueba de temas propuesta

El mismo login podría representarse por AUR con el candado centrado y campos verticales, por RUR con disposición lateral o por VUR en otra distribución. Los nombres, valores semánticos y acción `entrar` son idénticos. No se asegura que esas presentaciones ya estén implementadas.

## B. Ficha de cliente con colección de líneas

### Definición reutilizable

```json
{
  "protocol": "urp/1",
  "kind": "screen.definition",
  "screenId": "clientes.editor",
  "revision": "def-a81f32",
  "requiredCapabilities": ["forms", "collections.keyed", "numeric.exact"],
  "fields": {
    "nombre": { "type": "STRING", "label": "Nombre", "required": true, "maxLength": 120 },
    "activo": { "type": "BOOLEAN", "label": "Activo", "nullable": false }
  },
  "collections": {
    "lineas": {
      "ordered": true,
      "fields": {
        "producto": { "type": "STRING", "label": "Producto", "required": true },
        "cantidad": { "type": "DECIMAL", "label": "Cantidad", "scale": 3,
          "nullable": false }
      }
    }
  },
  "layout": {
    "kind": "form",
    "children": [
      {
        "kind": "section", "id": "general",
        "children": [
          { "kind": "field", "bind": "nombre" },
          { "kind": "field", "bind": "activo" }
        ]
      },
      { "kind": "collection", "bind": "lineas",
        "presentation": "detail-grid", "columns": ["producto", "cantidad"] },
      { "kind": "actions", "items": ["save", "cancel"] }
    ]
  },
  "actions": [
    { "id": "save", "kind": "submit" },
    { "id": "cancel", "kind": "cancel" }
  ]
}
```

La `collection` aquí representa una unidad de datos con identidad de fila, no un compromiso de que todos los temas dibujen una tabla idéntica. Un tema puede representar líneas como tabla o tarjetas según reglas de capacidad y accesibilidad acordadas.

### Instancia de un cliente

```json
{
  "protocol": "urp/1",
  "kind": "screen.instance",
  "screenId": "clientes.editor",
  "definitionRevision": "def-a81f32",
  "instanceId": "edit-42",
  "recordRevision": "v17",
  "values": {
    "nombre": { "state": "value", "value": "Empresa Ejemplo" },
    "activo": { "state": "value", "value": true }
  },
  "collections": {
    "lineas": [
      { "key": "L001", "values": {
        "producto": { "state": "value", "value": "Producto A" },
        "cantidad": { "state": "value", "value": "2.500" }
      } },
      { "key": "L002", "values": {
        "producto": { "state": "value", "value": "Producto B" },
        "cantidad": { "state": "value", "value": "7.125" }
      } }
    ]
  }
}
```

Los valores DECIMAL viajan como cadenas exactas. Los dos renders deben mostrar las mismas dos filas y conservar sus claves al cambiar el orden visual.

### Edición local sin pérdida de contenido

```json
{
  "protocol": "urp/1",
  "kind": "field.edit",
  "instanceId": "edit-42",
  "eventId": "evt-004",
  "path": [
    { "kind": "property", "name": "lineas" },
    { "kind": "row", "key": "L001" },
    { "kind": "property", "name": "cantidad" }
  ],
  "input": { "kind": "raw", "text": "3.750" }
}
```

La aplicación valida el borrador y, según reglas semánticas aprobadas, consolida el valor; el evento bruto no se convierte directamente en una escritura confiable.

### Solicitud de guardado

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
    { "op": "set", "path": [
      { "kind": "property", "name": "lineas" },
      { "kind": "row", "key": "L001" },
      { "kind": "property", "name": "cantidad" }
    ], "value": { "state": "value", "value": "3.750" } }
  ]
}
```

### Respuesta con conflicto concurrente

```json
{
  "protocol": "urp/1",
  "kind": "action.result",
  "requestId": "req-101",
  "status": "conflict",
  "code": "STALE_RECORD",
  "recordRevision": "v18"
}
```

La aplicación mantiene el borrador, explica el conflicto y decide si ofrece recarga/reconciliación; AUR/RUR/VUR no pueden sobrescribir automáticamente al otro usuario.

## C. Mismo campo, temas distintos

Definición semántica inalterada:

```json
{
  "activo": { "type": "BOOLEAN", "label": "Activo", "nullable": false }
}
```

Representaciones **posibles**, elegidas internamente por cada tema de AUR:

```text
AUR / Default:       [x] Activo
AUR / Alternative:   Activo [ON]
AUR / Cyberpunk:     Activo [SÍ | NO]
AUR / Vintage:       Activo (o) Sí ( ) No
AUR / High Contrast: [X] ACTIVO
```

Estos son bocetos de producto, no una enumeración de controles comprobados en los temas actuales. El evento producido por cualquiera de los cinco debe ser semánticamente equivalente: valor booleano `true` y la misma ruta. La misma regla rige para RUR/VUR, aunque cada uno tenga su sistema de temas.

## D. Componente propio de Solúcar

```json
{
  "kind": "extension",
  "id": "visor-documento",
  "component": "solucar.document-preview",
  "inputs": { "documentRef": "documento.actual" },
  "fallback": { "kind": "text", "value": "Vista previa no disponible" }
}
```

Este nodo no contiene Angular/JSX/Vue, pero cada aplicación puede registrar localmente una implementación distinta. Si el visor es obligatorio para la operación, la definición debe expresar capacidad requerida y no aceptar un `fallback` que cambie el significado de la acción.

## E. Prueba de equivalencia de extremo a extremo

1. ARP-PHP genera `clientes.editor`, y devuelve revisión `def-a81f32` e instancia `edit-42`.
2. AUR monta la definición mediante su adaptador; el usuario cambia `lineas/L001/cantidad` y guarda.
3. Se captura el `action.request` producido, sin convertir DECIMAL a `number`.
4. El renderizador básico HTML/JavaScript recibe **exactamente** la misma definición e instancia, realiza la misma edición y produce la misma solicitud.
5. Ambos interpretan la misma respuesta `conflict` o `rejected` y muestran información equivalente.
6. Se repite cambiando el tema AUR; la representación puede variar, pero valores/rutas/resultados no.

La primera versión que satisfaga estos pasos y la matriz mínima acordada demostraría independencia **observable**. Que se dibuje una pantalla parecida no es, por sí solo, una prueba de conformidad.
