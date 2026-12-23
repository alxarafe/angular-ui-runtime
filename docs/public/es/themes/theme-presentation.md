# Arquitectura de presentación de temas

Esta guía explica la arquitectura de presentación de AUR 0.9.0-beta.1.
Los contratos especializados enlazados a continuación definen las interfaces
públicas admitidas y sus límites. Un componente público no es necesariamente una
presentación sustituible.

## Propiedad y principios de diseño

AUR posee el comportamiento semántico reutilizable de interfaz: estado del documento,
valores exactos, edición, validación, selección, acciones semánticas y feedback. La
aplicación posee las reglas de negocio, la autorización, el enrutamiento, la
persistencia y la política de datos/consultas. Los temas poseen la apariencia y la
composición mediante los puertos de presentación implementados. No deben duplicar
comportamiento funcional ni depender del DOM privado de otro tema.

Default es la raíz de respaldo implícita. Las sobrescrituras opcionales omitidas se
resuelven mediante las reglas de respaldo documentadas; la configuración mal
formada se rechaza. No hay una cadena arbitraria de temas padre. Se requiere la
configuración normal de proveedor y CSS, pero Default no necesita personalización
adicional de presentación.

Prefiere definiciones de presentación comunes en el límite de familia más alto y
significativo. Los nuevos miembros que adoptan una familia de presentación pública
existente deben heredar sus definiciones comunes sin requerir cambios en los temas
existentes. Define las reglas comunes una vez en el límite de la familia; no simules
la especialización de familia enumerando componentes individuales. Especializa solo
las diferencias intencionadas. Conserva las identidades estables, los valores
exactos, las etiquetas accesibles, el foco y los eventos admitidos al cambiar la
presentación. Las vistas proyectadas retenidas y los editores retenidos tienen
garantías específicas de tiempo de vida; sustituir un renderizador no garantiza
preservar el estado privado de su componente.

## Configuración y personalización

La fachada estándar instala los cinco temas oficiales; la fachada mínima instala
Default y el runtime. Ambas exponen el mismo proveedor. La instalación, el registro,
la carga de hojas de estilo y la activación son operaciones separadas. Consulta el
[contrato de distribución (English)](../../en/getting-started/contracts/aur-distribution.md) y
la [guía de inicio](../getting-started/getting-started.md).

Utiliza los [tokens de diseño públicos (English)](../../en/themes/contracts/design-tokens.md) para la personalización CSS,
los [roles de presentación comunes (English)](../../en/themes/contracts/common-presentation-roles.md) para las familias de
presentación compatibles, y la
[especialización de familias (English)](../../en/themes/contracts/presentation-family-specialization.md)
para las ranuras estructurales admitidas. Un tema puede suministrar componentes
compilados mediante puertos públicos; no debe sustituir el motor semántico. Un marco
de proyección no hace sustituible la estructura interna proyectada.

AUR proporciona configuración reactiva programática del tema activo, el idioma y la
región. No se requiere un panel visible de preferencias. La aplicación elige las
opciones disponibles, los valores predeterminados, los permisos y la persistencia.
Los cambios en vivo deben respetar las garantías documentadas de tiempo de vida y
estado de los puertos afectados; no se garantiza que el estado privado de un
renderizador sustituido sobreviva. Consulta el
[contrato de internacionalización (English)](../../en/internationalization/contracts/internationalization.md)
y el [contrato de formato regional (English)](../../en/internationalization/contracts/regional-formatting.md).

## Inventario de puntos de extensión

| Área | Contrato autoritativo |
| --- | --- |
| Shell, navegación y panel | [Composición estructural (English)](../../en/themes/contracts/theme-composition-v1.md) |
| Campos y editores controlados | [Presentaciones de editor (English)](../../en/forms/contracts/editor-presentations.md), [enlace de editores (English)](../../en/forms/contracts/editor-bindings.md) |
| Controles opcionales | [Controles opcionales (English)](../../en/themes/contracts/optional-controls.md) |
| Presencia | [Presentación de presencia (English)](../../en/forms/contracts/presence-presentation.md) |
| Menús tipados | [Menús (English)](../../en/navigation/contracts/menus.md), [presentación de menú (English)](../../en/navigation/contracts/menu-presentation.md) |
| Formularios | [Composición de formularios (English)](../../en/forms/contracts/form-composition.md) |
| Listas y tablas de detalle | [Composición de tablas (English)](../../en/composition/contracts/grid-composition.md) |
| Acciones | [Acciones de documento (English)](../../en/composition/contracts/document-actions.md) |
| Feedback | [Mensajes (English)](../../en/feedback/contracts/feedback-messages-presentation.md), [resumen (English)](../../en/feedback/contracts/feedback-summary-presentation.md) |
| Iconos | [Iconos semánticos (English)](../../en/themes/contracts/semantic-icons.md) |
| Políticas de interacción | [Políticas de interacción de temas (English)](../../en/themes/contracts/theme-interaction-policies.md) |
| Idioma y región | [Internacionalización (English)](../../en/internationalization/contracts/internationalization.md), [formato regional (English)](../../en/internationalization/contracts/regional-formatting.md) |

## Conformidad de temas externos

Empieza por la [guía de creación de temas externos](external-theme-guide.md) y el
[contrato de paquetes de temas (English)](../../en/themes/contracts/theme-package-v1.md). Prueba el paquete
instalado con las interfaces públicas, incluidos la interacción de teclado, la
accesibilidad, los valores exactos y el estado retenido. La admisión en el registro y
la compilación por sí solas no certifican implementaciones externas arbitrarias ni
la conformidad completa de accesibilidad.

Los temas oficiales demuestran presentaciones visuales distintas del mismo
comportamiento semántico. Default es la referencia empresarial clara, Alternative su
contraparte oscura, High Contrast refuerza la accesibilidad visual, y Cyberpunk y
HAL NR/1 demuestran identidades de presentación alternativas. Los consumidores no
deben reparar los temas oficiales con selectores privados ni duplicar capacidades
semánticas existentes de AUR.

Para conocer las decisiones arquitectónicas históricas y la hoja de ruta anterior,
consulta la
[arquitectura previa a la consolidación (referencia histórica del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/architecture/theme-presentation.md).
