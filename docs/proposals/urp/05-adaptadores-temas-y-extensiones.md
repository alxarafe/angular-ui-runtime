# URP-ADAPTER-001 — Motores, temas y extensiones

**Estado:** propuesta de guía; no existe aún un adaptador URP publicado. [Índice](README.md).

## 1. Objetivo del adaptador

Transformar `ScreenDefinition` y `ScreenInstance` en las entradas **públicas** del runtime elegido; convertir los eventos del runtime en `ClientEvent` y los resultados de acciones en presentaciones de errores/estado. Un adaptador no debe convertirse en una segunda capa de reglas de negocio ni almacenar otra copia incompatible del borrador.

```text
                  URP neutral
     definición  <->  adaptador  <->  runtime + tema
     instancia   <->  estado visible
     eventos     <->  interacciones visuales
     resultado   <->  mensajes, foco, reconciliación
```

La aplicación puede invocar AUR directamente sin URP. Un cliente URP puede usar un renderizador distinto y no importar paquetes AUR.

## 2. Integración AUR: puertos actuales comprobados

| URP (propuesto) | AUR (API existente) | Responsabilidad del adaptador |
| --- | --- | --- |
| `fields`/acciones efectivos | `FormDefinition`, `ContextAction` | Crear catálogo AUR válido y autorizado |
| Árbol de secciones/grupos | `FormLayout`, `FormComposition` | Traducir orden/layout; resolver nodos no equivalentes |
| Rutas con propiedad/fila | `ValuePath` | Mapear segmentos y claves estables |
| Estado exacto de documento | `DocumentSession`, `DocumentState` | Establecer **una** fuente autoritativa del borrador |
| Validación y errores | `bindDocumentEditor`, `presentDocumentEditor`, `FeedbackSummary` | Traducir errores de URP y rutas revelables |
| Colecciones | `FormCollection`, `DetailGrid` | Catálogo explícito y contexto de filas |
| Acciones y menús | `actionSelected`, contratos de menú | Traducir intención, no ejecutar negocio |
| Contenido de aplicación | `FormSlot` | Montar componentes locales registrados |
| Tema | `ThemeService`, paquetes de temas | Resolver widget y marco visual sin alterar datos |

**Limitación comprobada:** una columna GRID actual representa una propiedad inmediata de una fila; las hojas profundas requieren rutas FORM explícitas y colecciones anidadas independientes. Esto no restringe el modelo neutral, pero un adaptador debe diagnosticar un layout que el runtime no pueda representar fielmente. Los `FormSlot` actuales alojan plantillas Angular compiladas localmente; no son un intérprete seguro de plantillas de servidor.

AUR tiene actualmente paquetes APF privados (runtime `@alxarafe/ui-runtime` y temas por separado), no un paquete 0.9 oficialmente publicado. La publicación y versionado seguirán una decisión de release independiente de URP.

## 3. Selección de control por tema

El campo neutral declara `type: "BOOLEAN"`. No codifica `checkbox` como su identidad. Ejemplo conceptual **dentro del mismo AUR**:

| Tema | Representación ilustrativa |
| --- | --- |
| Default | Checkbox |
| Alternative | Interruptor |
| Cyberpunk | Selector Sí / No |
| Vintage | Botones de opción |
| High Contrast | Checkbox de contraste reforzado |

Esta tabla es de **posibilidades de diseño**, no una afirmación de que los cinco temas actuales implementen ya esas variantes. El contrato de tema debe garantizar el valor `true`/`false`/`null` cuando proceda, accesibilidad, habilitación, validación y rutas de feedback, incluso si cambia el tipo de widget. Cambiar tema no debe reescribir datos, perder borradores ni recrear innecesariamente estado de edición.

El tema también puede situar navegación lateral, superior o contextual. Las diferencias de composición estructural son legítimas siempre que se mantengan los destinos y acciones. Una preferencia visual del cliente solo obliga al runtime si se negocia como capacidad requerida.

## 4. Registro de extensiones de Solúcar

Una pantalla URP puede referenciar una extensión mediante identidad semántica:

```json
{
  "kind": "extension",
  "id": "visor-documento",
  "component": "solucar.document-preview",
  "inputs": { "documentRef": "documento.actual" },
  "fallback": { "kind": "text", "value": "Vista previa no disponible" }
}
```

`component` es una **clave de registro**, nunca una ruta para descargar código ejecutable ni una instrucción de evaluación. Las propiedades `inputs` deben seguir un esquema de datos declarado por la extensión. La aplicación carga sus componentes de forma confiable y registra implementaciones diferenciadas por runtime:

```text
Solúcar/AUR:  "solucar.document-preview" -> componente Angular local
Solúcar/RUR:  "solucar.document-preview" -> componente React local
Solúcar/VUR:  "solucar.document-preview" -> componente Vue local
```

La extensión que edita un campo debe ofrecer el mismo canal de edición, los mismos estados y las mismas restricciones de accesibilidad y readonly. La aplicación puede usar directamente controles Angular/React/Vue, pero eso **no** obliga al contrato a depender de sus clases.

Diferenciar:

- **Extensión opcional:** alternativa explícita equivalente o mensaje de capacidad limitada.
- **Extensión indispensable:** fallo controlado de negociación; no dibujar una alternativa funcionalmente falsa.

## 5. Contrato de capacidades

Ejemplo de mensaje candidato:

```json
{
  "protocol": "urp/1",
  "kind": "renderer.capabilities",
  "runtime": "AUR",
  "features": ["forms", "collections.keyed", "numeric.exact", "layout.tabs", "themes"]
}
```

Son capacidades de ejemplo **no certificadas**. Para aprobar una característica, un motor debe declarar versión/perfil y aportar pruebas. Si faltan capacidades requeridas en la definición, el adaptador debe rechazar antes de montar contenido incompatible. Pueden existir degradaciones expresamente autorizadas, nunca degradaciones silenciosas de datos, autorización o validación.

## 6. Adaptador de referencia sin AUR

Antes de considerar logrado el desacoplamiento, construir un renderizador básico **sin dependencias Angular ni AUR**, por ejemplo HTML + JavaScript, con las capacidades mínimas (`forms`, `numeric.exact`, `validation.field`, acciones). Debe consumir el mismo JSON y producir los mismos eventos/resultados. No necesita cinco temas ni sofisticación visual.

Esta prueba es más convincente que un segundo adaptador Angular sin AUR, pues demuestra independencia del framework y del producto al mismo tiempo. Posteriormente RUR y VUR podrán adoptar la misma batería de conformance.

## 7. Guía de implementación del adaptador

1. Validar `protocol`, `kind`, revisión, referencias y límites antes de generar componentes.
2. Negociar capacidades con rechazo explícito cuando falte una indispensable.
3. Construir un árbol normalizado de pantalla **sin** convertir valores exactos a `number`.
4. Resolver los nodos a componentes públicos del runtime y registrar sus identidades estables.
5. Aplicar tema actual, servicios de localización, permisos efectivos y extensiones locales.
6. Conectar cambios a una única autoridad del borrador y convertirlos a eventos URP.
7. Convertir `action.requested` en solicitud de aplicación; no inferir URL o método de negocio.
8. Reconciliar `action.result`: errores por ruta, mensajes generales, cambios canónicos y revisión.
9. Verificar desmontaje, eliminación de filas, cambio de tema, navegación, dirty state y borradores.
10. Superar la misma batería de pruebas que el renderer básico de referencia.

## 8. Normas de empaquetado

- El paquete neutral de tipos/esquemas no debe depender de AUR/Angular/React/Vue.
- El adaptador AUR sí puede declarar dependencias de AUR y Angular, pero debe ser **optativo** y separable del cliente ARP neutral.
- Los temas mantienen versiones y dependencias de compatibilidad propias del runtime correspondiente.
- No publicar nuevas versiones, tags o rangos de peers como efecto automático de redactar URP.
