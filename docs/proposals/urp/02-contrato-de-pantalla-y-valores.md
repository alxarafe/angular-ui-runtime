# URP-DATA-001 — Definición de pantalla, instancia y valores

**Estado:** modelo candidato para implementar esquemas JSON y pruebas; no publicado. Véase [índice](README.md).

## 1. Familia de mensajes

Todos los mensajes candidatos poseen `protocol: "urp/1"` y un `kind` discriminador. Requisitos compartidos: JSON UTF-8, sin claves duplicadas, con tamaño/profundidad acotados, sin propiedades ejecutables, identidades estables y rechazo de referencias inexistentes. La gramática concreta de identificadores, longitudes máximas y límites de recursos se cerrará en JSON Schema y verificadores semánticos.

| `kind` | Contenido | Uso |
| --- | --- | --- |
| `screen.definition` | Identidad, campos, colecciones, layout, acciones, capacidades | Generable y cacheable |
| `screen.instance` | Instancia, revisión de estructura/registro, datos | Se actualiza por registro |
| `renderer.capabilities` | Perfil de capacidades y extensiones soportadas | Negociación |
| `field.edit`, `row.add`, `row.remove`, `row.move` | Intenciones de edición | Eventos locales del cliente |
| `action.request` | Operación identificada, precondiciones y cambios | Envío a handler autorizado |
| `action.result` | Estado, errores, revisión y cambios reconocidos | Resultado de una operación |

## 2. `screen.definition`

**Ejemplo mínimo candidato:**

```json
{
  "protocol": "urp/1",
  "kind": "screen.definition",
  "screenId": "clientes.editor",
  "revision": "def-a81f32",
  "requiredCapabilities": ["forms", "numeric.exact"],
  "fields": {
    "nombre": { "type": "STRING", "label": "Nombre", "required": true, "maxLength": 120 },
    "activo": { "type": "BOOLEAN", "label": "Activo", "nullable": false }
  },
  "collections": {},
  "layout": {
    "kind": "form",
    "children": [
      { "kind": "section", "id": "general", "children": [
        { "kind": "field", "bind": "nombre" },
        { "kind": "field", "bind": "activo" }
      ] },
      { "kind": "actions", "items": ["save", "cancel"] }
    ]
  },
  "actions": [
    { "id": "save", "kind": "submit" },
    { "id": "cancel", "kind": "cancel" }
  ]
}
```

La `revision` identifica una definición efectiva inmutable, no la versión del registro de datos. El ejemplo usa etiquetas literales solo para facilitar lectura; el contrato final deberá concretar las referencias a recursos de traducción y sus reglas de resolución.

### Nodos de presentación (catálogo objetivo)

- **Contenedores:** `screen`, `form`, `section`, `group`, `row`, `column`, `tabs`, `panel`, `dialog`.
- **Contenido:** `text`, `image`, `icon`, `link`, `separator`, `help`.
- **Campos y datos:** `field`, `collection`, `list-grid`, `detail-grid`, `tree`.
- **Navegación:** `menu`, `toolbar`, `breadcrumb`.
- **Interacción:** `actions`, `selector`, `upload`.
- **Aplicación:** `extension` con identidad local registrada y fallback seguro.

El catálogo completo es **objetivo**, no requisitos del primer perfil MVP. Cada versión debe publicar lista exhaustiva de nodos admitidos, atributos, reglas de composición y combinaciones prohibidas. Los campos, colecciones y acciones referenciados deben estar declarados, ser visibles para ese contexto y figurar como mucho donde su política de montaje lo permita.

### Tipos de campo y validación

La semántica de los tipos compartidos no se inventará en URP si puede reutilizarse del diccionario aprobado: `STRING`, `TEXT`, `INTEGER`, `DECIMAL`, `BOOLEAN`, `UUID`, `DATE`, `TIME`, `DATETIME`, `ENUM`, `BINARY`. Es indispensable fijar perfiles de precisión y representación transportable, no depender de `number` en JS. Las restricciones del contrato de presentación representan condiciones **efectivas para la UI**: el backend las verifica de nuevo al ejecutar acciones. Obligatorio (`required`) y nulable (`nullable`) no significan lo mismo.

Las estructuras anidadas deben poder representar objetos, colecciones en objetos y colecciones anidadas dentro de filas identificadas por claves estables. Una columna de tabla puede disponer de un acceso directo a una propiedad inmediata sin que eso limite el modelo de rutas del protocolo.

## 3. `screen.instance`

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
  "collections": {}
}
```

La instancia referencia la definición exacta sobre la que debe interpretarse. Un cambio incompatible de definición requiere reconciliación explícita: no reutilizar sin más la edición activa frente a una estructura distinta.

## 4. Representación exacta de valores

El candidato de **ranura de valor** es una unión discriminada:

```json
{ "state": "absent" }
```

```json
{ "state": "null" }
```

```json
{ "state": "value", "value": "" }
```

```json
{ "state": "value", "value": "12345678901234567890.123456" }
```

```json
{ "state": "value", "value": true }
```

Reglas propuestas:

1. `absent` significa **no presente** y no debe convertirse silenciosamente en `null` ni en cadena vacía. La ausencia de una propiedad JSON y una ranura explícita `absent` necesitan semánticas distintas según contexto; no se permitirán ambigüedades en un documento aprobado.
2. `null` es un valor explícito sujeto a nulabilidad.
3. `""` es una cadena presente, aunque la validación pueda rechazarla como obligatoria.
4. `DECIMAL` e `INTEGER` exactos usan **cadenas**, con una gramática canónica por tipo. No convertir a números de precisión limitada antes de validar/comparar.
5. `BOOLEAN` usa `true`/`false` JSON, nunca etiquetas localizadas como sustitutos del valor.
6. Fecha/hora usan texto con semántica de calendario y huso declarada. `DATETIME` con offset no debe convertirse a hora local silenciosamente.
7. `BINARY` requiere codificación segura y tamaño limitado; la política de objetos grandes puede remitir a recursos externos en vez de incrustarlos.
8. Borradores aún inválidos **no** son ranuras ya aceptadas: viajan como eventos `input.raw` o permanecen localmente hasta validación. Se mantienen los caracteres escritos, sin truncar ni normalizar de forma oculta.

## 5. Rutas tipadas

Representación propuesta:

```json
[
  { "kind": "property", "name": "lineas" },
  { "kind": "row", "key": "L001" },
  { "kind": "property", "name": "cantidad" }
]
```

`property` identifica una propiedad de objeto; `row` identifica la fila por una clave estable, no por índice. El esquema debe comprobar alternancia válida, acceso a miembros del modelo, ausencia de filas fantasma y restricciones de identidad. Las rutas pueden asemejarse a las de AUR, pero son **definiciones neutrales de URP**, no una importación de TypeScript.

Una operación sobre una fila retirada debe rechazarse o reconciliarse explícitamente. Reordenar filas no debe cambiar la identidad del campo al que apuntan un error o una edición.

## 6. Presentación versus datos

El runtime puede elegir widget según tema; la definición debe restringirse a requerimientos **semánticos**: admitir valor booleano, opción nula si aplica, accesibilidad, teclado, readonly, disabled y feedback. Las pistas visuales optativas nunca pueden alterar el dominio del dato. Un widget personalizado debe cumplir el mismo contrato de edición o declarar una capacidad adicional necesaria.

## 7. Decisiones por cerrar antes del JSON Schema

- Semántica exacta de instancia parcial y campos no recibidos, especialmente datos diferidos o paginados.
- Relación entre campos de `fields`, definiciones reutilizables, objetos y colecciones anidadas.
- Política de locales, catálogos remotos y listas con paginación.
- DSL limitada y segura de visibilidad/habilitación (o estados derivados suministrados por aplicación).
- Límites cuantitativos de tamaño, profundidad, imagen, filas y referencias.
- Normalización de etiquetas, errores de definición y recursos estáticos.

Estas decisiones **deben** resolverse y probarse antes de considerar un formato URP aprobado; no deben decidirse implícitamente al escribir un adaptador AUR.
