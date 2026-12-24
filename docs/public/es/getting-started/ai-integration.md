# Integrar AUR con un asistente de programación con IA

Lee primero el [README en español](../../../../README_es.md) o el [README canónico (English)](../../../../README.md). Sus reglas de integración se aplican a todas las pantallas. Esta guía las complementa con directrices de implementación y aceptación; no es una especificación para generar un nuevo motor de interfaces.
Utiliza las declaraciones públicas instaladas en formato Angular Package
Format (APF) y los contratos enlazados como referencia autorizada de las firmas.
No deduzcas una API de una implementación privada, una captura de pantalla,
una propuesta histórica ni otra biblioteca de interfaces.

Antes de implementar interfaces, consulta la [guía de integración de consumidores (English)](../../en/getting-started/contracts/consumer-integration.md). Prioriza los controles semánticos aplicables frente a controles nativos propios; los roles públicos de presentación no sustituyen el comportamiento semántico.

## 1. Identificar la distribución exacta

Para un kit aislado de consumo, verifica `KIT-SHA256SUMS` y `SHA256SUMS` y conserva `DOCUMENTATION-COMMIT` y `DISTRIBUTION-AUTHORITY`. Es posible que el kit no incluya ejemplos, diseños y referencias históricas de calidad exclusivos del repositorio; consulta el repositorio en la revisión de documentación registrada cuando sea necesario. Los archivos instalados y los contratos públicos incluidos siguen siendo la referencia autorizada de la API del consumidor.

Utiliza la beta publicada exacta `0.9.0-beta.1`. Sigue la [guía de inicio](getting-started.md) para instalar desde el registro npm o mediante archivos locales y elegir la fachada, y la [guía del entorno consumidor](consumer-toolchain.md) para reproducir estrictamente la instalación a partir del fichero de bloqueo. No eludas las dependencias entre pares, no cambies silenciosamente las versiones fijadas ni utilices alias hacia el código fuente.

## 2. Inicializar y seleccionar temas

Utiliza la fachada como punto de importación público habitual. La fachada
estándar reexporta las definiciones de los otros cuatro temas oficiales y sus
rutas CSS. Con la fachada mínima, declara directamente los temas adicionales
e impórtalos desde sus propios puntos de entrada públicos.

```ts
import { provideAur, ALTERNATIVE_THEME, CYBERPUNK_THEME, VINTAGE_THEME, HIGH_CONTRAST_THEME } from '@alxarafe/aur';

export const providers = [
    provideAur({ themes: [ALTERNATIVE_THEME, CYBERPUNK_THEME, VINTAGE_THEME, HIGH_CONTRAST_THEME] }),
];
```

Utiliza estos proveedores en la configuración de la aplicación. No registres
también `provideThemeRuntime` en el mismo inyector. Carga el CSS global en
este orden:

```css
@import '@alxarafe/aur/theme.css';
@import '@alxarafe/aur/alternative.css';
@import '@alxarafe/aur/cyberpunk.css';
@import '@alxarafe/aur/vintage.css';
@import '@alxarafe/aur/high-contrast.css';
```

El CSS del consumidor se carga después de estas importaciones. No modifiques
los objetos de los temas oficiales ni dependas de sus selectores privados.
Inyecta `ThemeService` y llama a `activate(id)` con el identificador de un tema
registrado. Inyecta `AurI18n` y llama a `setLanguage('es')` y
`setLocale('es-ES')` de forma independiente. Estos ajustes se aplican en caliente,
sin que sea necesario recrear el documento ni la página. La aplicación controla
la persistencia de las preferencias y las opciones permitidas. Consulta la
[guía de internacionalización (English)](../../en/internationalization/internationalization-guide.md) y
la [especialización de temas (English)](../../en/themes/presentation-specialization-guide.md).

## 3. Elegir la composición más sencilla

Empieza por la [guía rápida de formularios (English)](../../en/forms/form-quickstart.md)
para ver un formulario controlado mínimo completo y por la
[guía de campos (English)](../../en/forms/field-configuration-guide.md) para
conocer los artefactos de campo y las políticas de valores.
El [consumidor independiente conservado (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/tree/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/)
incluye el código fuente completo, los ficheros de bloqueo de dependencias y los
pasos históricos de reproducción. Demuestra páginas automáticas, mixtas y
manuales con paquetes públicos instalados.
Su aceptación histórica no acredita la de una candidatura posterior.
El código fuente del ejemplo solo está disponible en el repositorio y se omite
deliberadamente en los kits aislados de consumo; utiliza los ejemplos de las
guías y los tipos públicos instalados.

- Automática: utiliza `FormComposition` con una `FormDefinition`, rutas tipadas
  y contextos de renderizado. Gestiona `fieldChange` y devuelve el valor exacto
  al contexto propiedad de la aplicación. Utiliza `ThemeScope` fuera de una
  estructura de aplicación que ya tenga un ámbito de tema.
- Mixta: utiliza `FormSlot` con un espacio declarado en la disposición del
  formulario; respeta su contexto de solo lectura. No crees un segundo motor
  de campos para el contenido proyectado.
- Manual: utiliza `SemanticField` (`aur-field`) con su definición pública de
  campo y su contexto de renderizado. Emplea `fieldEdit` para el canal de entrada
  sin pérdida de información cuando sea necesario.
  La [guía de páginas manuales (English)](../../en/composition/manual-page-composition-guide.md)
  proporciona ejemplos completos de cada enfoque, incluido `PasswordField`.

Para un inicio de sesión manual, utiliza un formulario nativo y el componente
independiente `PasswordField`, con una etiqueta accesible y
`autocomplete="current-password"`. Consume el valor con `takeValue()` según el
contrato de contraseñas y límpialo al cancelar. No introduzcas nunca secretos
en el estado del documento, los parámetros genéricos de acciones, registros,
diagnósticos ni persistencia. La autenticación, autorización, gestión de
sesiones y navegación corresponden a la aplicación. Utiliza credenciales
sintéticas en las demostraciones.

## 4. Conservar el estado del documento y la validación

Para un borrador de negocio, utiliza `DocumentSession`, `bindDocumentEditor`
y los adaptadores públicos de intenciones en lugar de un modelo mutable
paralelo. Enlaza los contextos de la instantánea, los de las colecciones
cuando corresponda y `editingIdentity`. Transmite una única vez las intenciones
aplicables de campos y colecciones. Conserva las rutas tipadas, las claves
estables de fila, la ausencia de valor, los valores nulos, las entradas de
edición sin procesar y las cadenas numéricas exactas. No conviertas enteros
grandes ni decimales exactos a Number de JavaScript ni analices texto formateado
del DOM.

Utiliza el mismo plan de validación para la edición y el envío. Un resultado
local listo para el envío no equivale a autorización ni a persistencia.
Llama a `session.submit(plan)` conforme a la política vigente de permisos
del consumidor y gestiona la confirmación, el rechazo, el conflicto y la
lectura posterior de los datos por la autoridad correspondiente, según el
contrato de sesión documentado. Conserva el borrador ante un rechazo;
permite la corrección y el reintento explícito solo conforme a la política
de la operación. Consulta los contratos de
[enlace de editores (English)](../../en/forms/contracts/editor-bindings.md),
[validación de la aplicación (English)](../../en/forms/contracts/application-validation.md)
y [estado del documento (English)](../../en/forms/contracts/document-state.md)
para conocer las firmas reales y ejemplos completos del ciclo de vida.

## 5. Despachar acciones de negocio declarativas

Utiliza enlaces de parámetros con nombre en la definición efectiva de la acción
del formulario. Por ejemplo, una acción habilitada `calculateTransport` puede
declarar un parámetro `weight` con la ruta
`[{ kind: 'property', name: 'weight' }]` hacia un campo admitido.
La definición completa del envío de mercancías está en el
[contrato de acciones (English)](../../en/composition/contracts/document-actions.md).
Resuelve de forma síncrona a partir del identificador admitido de
`actionSelected` existente:

```ts
import { resolveDocumentAction } from '@alxarafe/aur';

// Inside the consumer handler; definition, actionId, session and plan are current.
const result = resolveDocumentAction({ definition, actionId, state: session.state, plan });
if (result.kind === 'ready') {
    // Dispatch result.intent.inputs through the consumer's registered operation.
} else {
    // Present the structured diagnostics; do not dispatch.
}
```

Este fragmento no implementa el transporte. El consumidor vincula el
identificador a una operación permitida y correlaciona cada intento con la
sesión de origen, la revisión del documento y la identidad de la solicitud.
Envía únicamente los valores exactos declarados. Si la operación tiene éxito,
aplica las ediciones devueltas al borrador mediante los adaptadores públicos
existentes de estado; para una operación persistida, utiliza en su lugar el
ciclo de envío y lectura posterior. Ante un rechazo, conserva el borrador
y presenta mensajes de campo y generales. Ignora las respuestas obsoletas
e impide invocaciones duplicadas según la política de la operación.
Un resultado desconocido no demuestra que sea seguro reintentar. Una acción
sobre un registro relacionado utiliza la navegación de la aplicación y el
ciclo de vida existente del borrador, no un enrutador de AUR.

Utiliza `resolveDetailGridAction` para orígenes admitidos de colección o fila,
con el contexto actual y claves estables. Las selecciones de acciones de lista
solo aportan identidad; no las trates como intenciones de parámetros del
documento. No inventes puertos de presentación en línea de filas de listas
ni un motor genérico de respuestas. Las políticas de parámetros obligatorios,
que admiten nulos y diferidos se especifican en el contrato de acciones.
El backend debe validar los permisos y las entradas de forma independiente.

## 6. Comprobar responsabilidades y límites

| Responsable | Responsabilidad |
| --- | --- |
| Aplicación | Definiciones, datos, permisos efectivos, reglas de negocio, transporte, navegación, política de mensajes y persistencia |
| AUR | Interfaz semántica, contratos de edición, validación local, admisión de acciones y utilidades públicas de estado |
| Tema | Presentación mediante los puertos públicos implementados y los tokens |
| Backend | Validación autoritativa, autorización, ejecución de operaciones y persistencia |

Consulta el [estado de la API pública (English)](../../en/reference/api-overview.md)
y la [arquitectura (English)](../../en/themes/theme-presentation.md) para conocer
las capacidades admitidas. Un puerto propuesto o un componente del entorno
privado de pruebas no es una API pública disponible. Un token CSS o un
contenedor de proyección no demuestra que sea posible sustituir por completo
la estructura visual. No introduzcas metadatos ejecutables, importaciones
privadas, cambios del motor específicos del consumidor ni llamadas externas
automáticas. Si falta una capacidad necesaria, registra la carencia y propón
un cambio independiente en el proyecto de origen.
La API beta puede cambiar antes de la 1.0; no prometas compatibilidad estable
de la API.

## 7. Validar la integración del consumidor

Para una evaluación independiente de integración, crea una aplicación Angular
nueva fuera del entorno de trabajo del motor, utilizando solo instrucciones
públicas, declaraciones públicas y los paquetes publicados elegidos o los
archivos suministrados. Un consumidor asistido por IA no debe inspeccionar
el código fuente del motor ni reutilizar la implementación privada del entorno
de pruebas. Registra sus instrucciones, el código fuente resultante, el fichero
de bloqueo, las sumas criptográficas de paquetes, el entorno de herramientas,
la compilación y las evidencias del navegador. Comprueba:

- Páginas automáticas, mixtas y manuales, ediciones exactas y políticas de solo lectura o deshabilitación.
- Validación local, confirmación o rechazo autoritativos del guardado, corrección, reintento y cancelación.
- Consultas parametrizadas, protección frente a respuestas obsoletas y navegación a registros relacionados.
- Los cinco temas oficiales, cambios de idioma y región en caliente, teclado, foco y disposición adaptable.
- Entrada de contraseñas enmascarada y efímera, y sesión y navegación gestionadas por la aplicación.

Utiliza [Showcase](https://github.com/alxarafe/aur-showcase) como referencia
de un consumidor independiente, no como dependencia obligatoria del motor.
Registra los criterios no satisfechos y comunícalos en lugar de inventar APIs
o debilitar las comprobaciones. Los ejemplos históricos y la compilación
satisfactoria por sí solos no acreditan la aceptación de una versión, la
aprobación visual ni la conformidad en accesibilidad.
La aceptación formal de una versión de AUR es una responsabilidad distinta
del mantenedor. La aceptación asistida histórica no acredita una integración
autónoma satisfactoria.

## Presentación del consumidor y protección de documentos

Utiliza las APIs existentes de protección frente al descarte y la navegación
en lugar de implementar mecanismos de protección de sesión paralelos.
Pasa explícitamente el destino del navegador a
`protectBeforeUnload(session, window)` y ejecuta la función de limpieza
devuelta al destruir el propietario; omite el destino durante SSR.

Para el CSS propiedad de la aplicación, los tokens `--aur-*` son sustituciones
opcionales, no valores resueltos de la paleta.
Sigue los [ejemplos de tokens para consumidores (English)](../../en/themes/contracts/design-tokens.md#consumer-owned-components)
y revisa visualmente cada tema admitido, especialmente el contraste entre
texto y fondo. Superar las pruebas funcionales de navegador no acredita
la aceptación visual.
