# AUR-PRE-BETA-AUDIT-001A — Informe consolidado de auditoría transversal

**Fecha:** 2026-12-15
**Estado:** revisión documental y de código realizada; registro de hallazgos, diseño, implementación y aceptación pendientes.
**Objetivo de publicación:** siete paquetes `0.9.0-beta.1`, sujeto a aceptación.
**Repositorio propietario:** `alxarafe/angular-ui-runtime`. Consumidor de referencia: `alxarafe/aur-showcase`.

**Decisión posterior (2026-12-15):** la [política de entrega centrada en el contrato](aur-pre-beta-contract-first.md) sustituye el orden candidato de ejecución de este informe. Se conservan los 39 hallazgos y su evidencia histórica; no se consideran automáticamente bloqueantes de la beta ni cerrados. B01 queda sujeto a reclasificación. La validación se realizará con aplicaciones consumidoras reales y ARP sigue siendo el objetivo arquitectónico.

## 1. Alcance, procedencia y reglas

Este documento consolida los siete bloques revisados en la conversación de AUR-PRE-BETA-AUDIT-001A. Es el punto de partida para las correcciones y la planificación de la beta, no una certificación de la arquitectura completa ni una autorización de cambios. Las denominaciones de tareas de este informe son propuestas de seguimiento y no sustituyen los identificadores históricos.

Referencias de `main` comprobadas al consolidar el informe:

| Repositorio | Commit | Referencia |
| --- | --- | --- |
| angular-ui-runtime | `0f01c1e24796b0b5b0c603ecc39f4e634db51f15` | Merge PR #99, revisión Showcase |
| aur-showcase | `6eea8c35ca2fdfa9485141d01608926e79c61065` | Merge PR #15, composición de preferencias |

Las lecturas durante la auditoría se efectuaron sobre `main`; no se verificó un SHA individual para cada lectura. Los anteriores son los HEAD comprobados en la consolidación. La búsqueda de código del conector no devolvió resultados útiles para varios términos; se utilizaron lecturas directas de archivos conocidos. No se dispone de un inventario exhaustivo de todos los archivos ni de todos los renderizadores externos. Se distingue entre hecho observado, limitación del contrato, solución candidata y requisito histórico pendiente de cotejo.

Reglas de trabajo: respetar `AGENTS.md` de ambos repositorios; sin Codex; parches revisables y ejecución local por el usuario; desarrollo, compilación y pruebas exclusivamente mediante los procedimientos Docker documentados en cada repositorio. Separar diseño, implementación, revisión, validación, commit, push, PR/MR, merge y publicación, con las autorizaciones pertinentes. No repetir pruebas ya acreditadas para una instantánea sin un motivo de regresión o de aceptación. No modificar referencias visuales para ocultar diferencias. Revisar evidencia, manifiesto, fuente y distribución antes de aceptar. No modificar versiones, dependencias, lockfiles, procedencia o pines sin autorización específica.

Showcase es un consumidor mínimo: no puede sobrescribir temas oficiales mediante CSS privado, tokens, renderizadores o ramas por ID de tema; registra las definiciones oficiales íntegras. Showcase Custom es un tema propio independiente. Las carencias reutilizables se corrigen en AUR o en el paquete oficial responsable. Las capacidades definidas pero ausentes, incompletas o insuficientemente documentadas deben quedar registradas junto con las páginas del manual correspondientes. Los ejemplos nuevos no se convertirán retrospectivamente en requisitos históricos. Congelar el alcance de la beta; estabilidad contractual 1.0 tras integración real con ARP.

## 2. Arquitectura general de resolución

**Conservar:** consumidor = datos, negocio, autorización, consultas, rutas y persistencia; AUR = semántica, identidad, admisión, ciclo de vida, accesibilidad y foco; tema = representación. No crear un motor de edición, registro de temas o proveedor paralelo. El resolver único (`ThemeResolver.selectPresentationSlot`) utiliza el mapa disperso `presentationFamilies` y `providePresentationFamilies`. Busca ámbito local más próximo, ancestros, tema activo y Default; en cada ámbito, slot hijo antes de padre y, dentro del slot, instancia exacta, tipo y común (con compatibilidad del catálogo legado de editores según contrato). No deducir identidad por texto, sufijos, posición o selectores. La selección de un componente es atómica; no fusiona plantillas Angular.

Los roles CSS y tokens son herencia visual, no sustitución estructural. Un slot proyectante exige componente standalone sin entradas/salidas y una proyección incondicional; el editor controlado utiliza contrato tipado propio. Los componentes externos deben ser de confianza. Mantener diferencias funcionales, proyecciones retenidas y canales de edición; no imponer un renderizador universal sin tipos. La prueba de una abstracción común debe demostrar propagación desde una única definición a miembros existentes y futuros, y preservar excepciones intencionales.

**Temas:** Default claro; Alternative equivalente oscuro; High Contrast con estructura de Default y refuerzo accesible (sin certificar WCAG); Cyberpunk con identidad visual propia, booleano rojo OFF/verde ON/estado indeterminado distinto, sin alterar selección de filas; HAL NR/1 clásico. Los temas no dependen del DOM privado de otros. La selección del tema no debe perder borradores ni cambiar idioma o configuración regional por sí sola.

Fuentes: [contrato de familias](../public/en/themes/contracts/presentation-family-specialization.md), [roles comunes](../public/en/themes/contracts/common-presentation-roles.md), [auditoría anterior](presentation-family-audit.md), [resolver](../../projects/ui-runtime/src/theme/theme-runtime.ts), [familias](../../projects/ui-runtime/src/theme/presentation-family.ts).

## 3. Campos y editores

**Verificado:** `SemanticField` (`aur-field`) delega en `FormFieldOutlet`; los campos ordinarios, manuales y DetailGrid reutilizan los mecanismos funcionales. `ScalarEditor` conserva canal escalar y renderizador delegado; `DocumentInput` y `DocumentControl` mantienen edición sin pérdida y dominios; `ChoiceSelector` conserva paginación y selección. `AurEditorPresentationOutlet` monta el contrato controlado de 13 claves. `fieldFrame` y `editor` se seleccionan independientemente; los controles opcionales y artefactos conservan sus propios contratos. `DefaultFieldPresentationBase` comparte roles sin valores. PASSWORD queda fuera de `EDITOR_KEYS` y del estado documental; el valor nativo se conserva y se consume explícitamente mediante `takeValue()`. No introducir secretos en contexto, sesión, logs ni pruebas reales.

| ID | Hallazgo / trabajo pendiente | Clasificación | Referencia consolidada |
| --- | --- | --- | --- |
| FIELD-01 | Etiquetas nativas repetidas en editores controlados, artefactos Default y PASSWORD; sin especialización común de su contenido. Candidato `labelFace` bajo `textFace`, conservando `label`, `for` e identidad. | Limitación observada; diseño candidato | B03 |
| FIELD-02 | ListGrid consulta usa `presentationOnly=true` y ruta escalar directa que omite el slot `editor`; estudiar reutilización de ScalarEditor sin presencia, borradores documentales ni cambio de canal. | Excepción deliberada documentada; capacidad pendiente | B05 |
| FIELD-03 | Ayudas y feedback no reciben identidad exacta aunque el propietario tiene `context.id`. | Limitación confirmada | B02 |
| FIELD-04 | `fieldFrame` envuelve el editor; ayuda y feedback quedan fuera. Evaluar frontera de campo completo sin alterar contrato vigente. | Diseño por determinar | B07 |
| FIELD-05 | Cobertura de renderizadores delegados y futuros miembros; no inferir que el editor controla su DOM interno. | Auditoría adicional | B03, B05, B11 |
| FIELD-06 | Documentar independencia de PASSWORD y límites de especialización. | Documentación | B03, 001D |

Fuentes de código: `form/form-outlets.ts`, `form/semantic-field.ts`, `form/password-field.ts`, `form/password-presentation.ts`, `form/form-field-renderer.ts`, `editor/scalar-editor.ts`, `editor/document-input.ts`, `editor/document-control.ts`, `editor/editor-presentation.ts`, `editor/editor-presentation-outlet.ts`, `editor/editor-value-presentation.ts`, `selector/choice-selector.ts` (bajo `projects/ui-runtime/src/`); `packages/themes/default/src/fields.ts`, `password.ts` y plantillas escalares.

Manual: `docs/contracts/editor-presentations.md`, `password-field.md`, `common-presentation-roles.md`, `presentation-family-specialization.md`, `docs/public/en/themes/presentation-specialization-guide.md`, `docs/public/en/feedback/feedback-presentation-specialization.md`, guía de asistentes IA.

## 4. Acciones y agrupaciones

**Verificado:** `FormActionsOutlet`/`FormActionsGate`/`FormActionsPresentation` ya sirven para negocio en formularios, ListGrid y DetailGrid, con ámbitos root, tab, section, collection, selection, row. No reimplementar acciones de negocio. `DetailActionsGate` conserva orden de filas y capacidades de añadir/eliminar/mover; las consultas, paginación, selección, presencia y feedback tienen semánticas distintas. `actionFace` especializa contenido pasivo y conserva disparador nativo. `visualActionLayoutStyles` y `aur-action-button` comparten geometría. Parámetros declarativos ligados a rutas tipadas admiten obligatoriedad, nulidad y deferred explícito; `resolveDocumentAction` y `resolveDetailGridAction` rechazan parámetros inválidos. Admisión de evento no equivale a documento válido ni a persistencia.

| ID | Hallazgo / trabajo pendiente | Clasificación | Referencia |
| --- | --- | --- | --- |
| ACTION-01 | Montaje, retiro de contexto y restauración de foco prácticamente duplicados en FormActionsOutlet y DetailActionsOutlet. Extraer solo mecanismo compatible, mantener gates. | Duplicación confirmada | B04 |
| ACTION-02 | No hay especialización estructural común de grupos completos compatibles; evaluar contrato tipado `actionGroup`, no mero decorado. | Limitación; diseño candidato | B06 |
| ACTION-03 | Feedback summary utiliza propietario `undefined` en actionFace; los IDs de elementos son temporales. | Limitación confirmada | B02 |
| ACTION-04 | Las caras de acciones de negocio usan tipo `form` en todos los ámbitos; evaluar especialización por finalidad sin multiplicar familias. | Necesidad por determinar | B06, B11 |
| ACTION-05 | Verificar cobertura de acciones externas y miembros futuros, participación explícita. | Cobertura pendiente | B03, B06, B11 |
| ACTION-06 | Documentar admisión, validación de parámetros y ejecución, con ejemplos de negocio. | Documentación | 001C, 001D |

Fuentes: `form/form-actions-presentation.ts`, `form/form-actions-outlet.ts`, `form/form-actions-gate.ts`, `form/form-definition.ts`, `grid/detail-actions-presentation.ts`, `grid/detail-actions-outlet.ts`, `grid/detail-actions-gate.ts`, `grid/list-query-presentation.ts`, `grid/list-pagination-presentation.ts`, `grid/grid.ts`, `editor/document-actions.ts`, `theme/action-face.ts`, `theme/visual-styles.ts`.

Manual: `docs/action-presentation-specialization.md`, `docs/contracts/form-composition.md`, `presentation-family-specialization.md`, `common-presentation-roles.md`, `docs/public/en/feedback/feedback-presentation-specialization.md`, manual de acciones declarativas y guía IA.

## 5. Superficies y contenedores

**Verificado:** `surface` cubre panel, formulario, ListGrid y DetailGrid; `panel` es slot hijo. `FormFrame` sustituye marco exterior reteniendo vistas; `ThemePanelOutlet` resuelve panel/surface y conserva proyección. `ThemeScope` aplica tema sin shell. Los puertos interiores `formBody`, `formGroup`, `formSection` y `formTabs` tienen contratos propios. El formulario nativo y visibilidad de paneles permanecen en el propietario. Grupo usa `fieldset/legend`; sección usa encabezado y posible disparador con `aria-expanded`/`aria-controls`; pestañas conservan teclado y selección. Los roles `aur-surface-frame`, `aur-surface-raised`, `aur-surface-inset`, `aur-surface-title`, `aur-section-heading`, `aur-tab-panels` ya existen.

| ID | Hallazgo / trabajo pendiente | Clasificación | Referencia |
| --- | --- | --- | --- |
| SURFACE-01 | Panel, FormFrame, FormGroupOutlet y FormBodyOutlet repiten montaje de vista retenida; RetainedPresentationFrame tiene alcance diferente. Extraer primitiva interna solo si preserva foco y ciclo de vida. | Duplicación confirmada | B04 |
| SURFACE-02 | Regiones interiores no participan automáticamente en surface; evaluar frontera compatible de proyección/estructura sin ignorar contexto y semántica. | Limitación; diseño candidato | B07 |
| SURFACE-03 | Encabezados y leyendas ordinarios no comparten especialización pasiva; conservar h2/h3/legend y sus asociaciones. | Cobertura incompleta | B03 |
| SURFACE-04 | Distribución flex de grupos parcialmente en FormComposition; revisar separación de composición lógica, garantías responsive y presentación. | Auditoría adicional | B07, B10 |
| SURFACE-05 | CSS de dialog en HAL NR/1 no prueba gestor funcional de ventanas. Contrastar alcance histórico antes de añadirlo. | Alcance por determinar | B11 |
| SURFACE-06 | Documentar paneles y superficies independientes de composición manual. | Documentación | B12, 001D |

Fuentes: `structure/theme-outlets.ts`, `structure/theme-scope.ts`, `structure/retained-presentation-frame.ts`, `form/form-outlets.ts`, `form/form-container-presentation.ts`, `form/form-container-outlets.ts`, `form/form-body-presentation.ts`, `form/form-body-outlet.ts`, `form/form-tabs-presentation.ts`, `form/form-tabs-outlet.ts`, `form/form-composition.ts`, CSS Default, Cyberpunk y Vintage.

Manual: `docs/public/en/themes/contracts/presentation-family-specialization.md`, `common-presentation-roles.md`, `form-composition.md`, `docs/public/en/themes/presentation-specialization-guide.md`, `docs/manual-page-composition-guide.md`, guía IA.

## 6. Formularios y grids

**Verificado:** ambos grids comparten `FormFrame`, `FormFieldOutlet` donde procede, `FormActionsOutlet`, `visualGridTableStyles`, roles `aur-grid-table` y `aur-grid-scroll`, metadatos `GridColumn`/`GridRow`, `validateGrid` y formateadores regionales. ListGrid recibe valores de visualización, selección, ancla y peticiones controladas; DetailGrid recibe colocaciones opacas, nunca fábricas de editor o valores de documento. `DetailGridFragments` y `DetailGridPlacementSession` conservan vistas, rechazan colocaciones fabricadas/retiradas/duplicadas y comprueban completitud. Se restaura foco y selección de texto. No sustituir esta infraestructura ni unificar ambos motores funcionales.

ListGrid dispone de consultas, paginación, selección por claves y rangos, conservación de claves fuera de página y acciones declarativas (consumidor conserva políticas y transporte). DetailGrid dispone de edición de colecciones, columnas `displayOnly`, valores derivados, identidad estable, exactitud numérica, presentación monetaria, feedback y revelado por rutas. Hay tokens públicos de anchura y ajuste de texto. Las pruebas APF incluyen presentaciones independientes en tarjetas. No equivalen a certificación de todas las implementaciones externas.

| ID | Hallazgo / trabajo pendiente | Clasificación | Referencia |
| --- | --- | --- | --- |
| GRID-01 | Cuerpos ListGrid/DetailGrid no comparten sustitución estructural; buscar frontera compatible, conservar contextos y colocaciones. | Capacidad incompleta | B08 |
| GRID-02 | Cabeceras ordinarias repetidas; conservar columnas adicionales de selección/acciones y semántica de tabla. | Duplicación confirmada | B03, B08 |
| GRID-03 | Caption, cabeceras y mensajes vacíos no participan en textFace. | Cobertura incompleta | B03 |
| GRID-04 | Evaluar presentación común de texto de consulta y valores derivados displayOnly; conservar foco, ayudas y formateadores. | Auditoría adicional | B08 |
| GRID-05 | Reglas de tabla y foco residuales en grid.ts; determinar selectores realmente efectivos antes de eliminar. | Simplificación potencial | B10 |
| GRID-06 | Resize interactivo, visibilidad/configuración de columnas, virtualización, drag/drop, hoja de cálculo y jerarquía se excluyeron del hito anterior; cotejar si son requisitos históricos. | Revisión de alcance | B11 |
| GRID-07 | Actualizar contratos y manual: grid-composition conserva notas históricas de validación/sesiones posteriores ya implementadas. | Documentación | 001C, 001D |

Fuentes: `grid/list-grid-body.ts`, `grid/detail-grid-body.ts`, `grid/list-grid-body-outlet.ts`, `grid/detail-grid-body-outlet.ts`, `grid/detail-grid-placement.ts`, `grid/detail-grid-fragments.ts`, `grid/grid-definition.ts`, `grid/grid.ts`, `theme/visual-styles.ts`.

Manual: `docs/contracts/grid-composition.md`, `list-grid-body-presentation.md`, `detail-grid-body-presentation.md`, `presentation-family-specialization.md`, `common-presentation-roles.md`, manuales de ListGrid/DetailGrid y guía IA. Evidencias: [aceptación de grids](grid-presentation-acceptance.md), [sizing](grid-sizing-acceptance.md).

## 7. Navegación, menús y pestañas

**Verificado:** `ThemeShellOutlet` mantiene menús tipados y regiones, `AurMenuPresentationOutlet` y `MenuPresentationGate` controlan identidad, vida de activaciones y expansión. La política `exclusiveExpansion` de la presentación es por `MenuKind`; Default/Alternative/High Contrast permiten varios hermanos; Cyberpunk primary y HAL NR/1 primary/secondary/account son exclusivos. Se conserva el hermano abierto más recientemente en transición a exclusividad; ramas de distintos padres son independientes. Escape y retorno de foco están implementados en desplegables revisados. El menú compacto de cuenta neutral usa popover manual, límites del viewport, cierre exterior y fallback en flujo. La apertura exclusiva no equivale a política completa de cierre.

El código de `MenuPresentationGate.request` no cierra ramas tras `select` o `link`; los presentadores especializados revisados no implementan cierre exterior general. `menu-popup-review.spec.mjs` acredita exclusividad, Escape y cierre exterior del popup de cuenta; tras activar perfil realiza pulsación exterior para cerrar. La revisión de Showcase registra expresamente el cierre exterior y terminal restante. Preservar enlaces nativos, modificadores, descargas, cancelación síncrona y foco (no robar foco a destino). No cerrar necesariamente árboles laterales permanentes.

| ID | Hallazgo / trabajo pendiente | Clasificación | Referencia |
| --- | --- | --- | --- |
| NAV-01 | Cierre exterior de desplegables restantes. | Deficiencia funcional reconocida | B01 |
| NAV-02 | Cierre tras activación terminal admitida. | Deficiencia funcional reconocida | B01 |
| NAV-03 | MenuKind expresa finalidad y MenuPlacement ubicación; evaluar flexibilidad de política para una misma finalidad con distintas representaciones. | Diseño por revisar | B01, B11 |
| NAV-04 | Overflow y navegación anterior sin identidad exacta de propietario; controles shell parcialmente cubiertos. | Limitación confirmada | B02, B03 |
| NAV-05 | navigationFace comparte contenido pasivo, no estructuras completas de menu/menuOverflow/formTabs. | Capacidad incompleta; frontera por determinar | B09 |
| NAV-06 | Evitar dos sistemas funcionales paralelos; manual preferente de menús tipados; compatibilidad anterior y eventual retirada antes de 1.0 requieren decisión. | Decisión de arquitectura | B11, 001D |
| NAV-07 | Pestañas manuales y disposición vertical: contrato permite una presentación vertical pero no demuestra propietario manual u oficial validado. Cotejar requisitos. | Revisión histórica | B11, B12 |
| NAV-08 | Actualizar manual y reconciliar evidencia de Showcase. | Documentación | 001D |

Fuentes: `menu/menu-definition.ts`, `menu/menu-presentation.ts`, `menu/menu-presentation-gate.ts`, `menu/menu-presentation-outlet.ts`, `menu/menu-overflow-presentation.ts`, `menu/menu-overflow-outlet.ts`, `menu/menu-overflow-gate.ts`, `structure/theme-outlets.ts`, `structure/theme-ports.ts`, `form/form-tabs-presentation.ts`, `form/form-tabs-gate.ts`, `packages/themes/cyberpunk/src/menu.ts`, `packages/themes/vintage/src/menu.ts`, `packages/themes/default/src/structure.ts`, `tests/browser/specs/menu-popup-review.spec.mjs`.

Manual: `docs/public/en/navigation/contracts/menus.md`, `menu-presentation.md`, `form-composition.md`, `docs/public/en/navigation/navigation-presentation-specialization.md`, `docs/manual-page-composition-guide.md`, [revisión de Showcase](showcase-release-review.md), guía IA.

## 8. Texto, feedback y estados

**Verificado:** `AurActionFace` y `AurPassiveFace` usan un montaje interno común. Slots `textFace` -> `feedbackFace` y `actionFace` -> `navigationFace` comparten resolver, no necesariamente herencia TypeScript. `FormText` cubre ayuda y contenido vacío de formulario; mensajes cubren field/row/collection/list-selection/list-loading/control-fallback/summary-status. El origen semántico local/server/deferred/definition no es una gravedad inferida. Estados absent/null/draft/present/unknown y acciones unset/set-null/empty-text preservan semántica de valor. Presencia tiene `access.id` exacto; variante compacta no añade texto visible de estado. `FeedbackSummaryGate` conserva instantáneas y retira callbacks; el host coordina navegación asíncrona, bloqueo concurrente, comprobación de vigencia y foco, resultado anunciado por región propia. No crear segundo motor de feedback, validación o revelado.

| ID | Hallazgo / trabajo pendiente | Clasificación | Referencia |
| --- | --- | --- | --- |
| FEEDBACK-01 | Contextos de mensajes, ayudas y resumen no transmiten identidad exacta; añadir solo identidad legítima del propietario, sin rutas ni índices globales inventados. | Limitación confirmada | B02 |
| FEEDBACK-02 | feedbackFace usa scope y no origen; ciertos mensajes se agrupan como texto. Evaluar especialización de origen sin inferir gravedad ni cambiar anuncios. | Necesidad por determinar | B03, B11 |
| FEEDBACK-03 | Puertos feedbackMessages/feedbackSummary/presence/formText no son intercambiables; buscar región estructural compatible. | Capacidad incompleta | B09 |
| FEEDBACK-04 | Etiquetas, títulos, leyendas, cabeceras, vacíos de grid y textos shell no cubiertos completamente por textFace. | Cobertura incompleta | B03 |
| FEEDBACK-05 | Revisar reutilización de montaje, preservando condiciones especiales de foco y navegación asíncrona del resumen. | Simplificación potencial | B04 |
| FEEDBACK-06 | Documentar mensajes, estados, navegación y diferencias entre origen, gravedad y admisión. | Documentación | 001C, 001D |

Fuentes: `feedback/feedback-messages-presentation.ts`, `feedback/feedback-messages-projection.ts`, `feedback/feedback-messages-outlet.ts`, `feedback/feedback-summary-presentation.ts`, `feedback/feedback-summary-gate.ts`, `feedback/feedback-summary-outlet.ts`, `feedback/feedback-summary.ts`, `editor/presence-presentation.ts`, `editor/presence-presentation-gate.ts`, `editor/presence-presentation-outlet.ts`, `editor/document-bindings.ts`, `form/form-text-presentation.ts`, `i18n/contracts.ts`, `theme/action-face.ts`.

Manual: `docs/public/en/feedback/feedback-presentation-specialization.md`, `docs/public/en/themes/contracts/presentation-family-specialization.md`, `common-presentation-roles.md`, contratos de validación y presencia, guía IA.

## 9. Registro consolidado y orden candidato

Los seis inventarios contienen **39 hallazgos** (6 + 6 + 6 + 7 + 8 + 6). Se corrige el recuento provisional de 40 indicado en el chat. No equivalen a 39 defectos ni a 39 cambios obligatorios: incluyen documentación, propuestas y requisitos por cotejar. Los siete bloques han sido revisados, no aceptados como arquitectura completa.

| ID completo | Línea | Prioridad candidata | Criterio de aceptación / límite |
| --- | --- | --- | --- |
| PRE-BETA-B01 | Cierre de menús desplegables | Muy alta | Cierre exterior y terminal, Escape, hermanos, foco, enlaces y modificadores; sin alterar árboles laterales; pruebas instaladas desktop/mobile. |
| PRE-BETA-B02 | Identidades exactas | Alta | Propietario real, sin colisiones ni claves inventadas; local/tipo/instancia; preservar temporalidad, accesibilidad y fallback. |
| PRE-BETA-B03 | Etiquetas, encabezados, textos y caras | Alta | Reusar resolver y montaje pasivo; demostrar propagación a miembro futuro; mantener elementos semánticos, texto accesible, estado y foco. Cotejar origen y cobertura adicional. |
| PRE-BETA-B04 | Montaje y restauración del foco | Media-alta | Extraer solo invariantes compatibles; no fusionar gates de admisión; no retocar código probado solo por reducir líneas. |
| PRE-BETA-B05 | Consultas en familia de editores | Alta | Mantener canal escalar, filtros, readonly/disabled, identidad y reconciliación; sin estados documentales inesperados. |
| PRE-BETA-B06 | Grupos de acciones | Alta | Compartir representación estructural compatible manteniendo contratos, admisión, iconos, nombres accesibles y foco. |
| PRE-BETA-B07 | Superficies interiores/campo completo | Alta | Frontera compatible, no wrapper meramente cosmético ni ruptura de `surface`/`fieldFrame`; conservar contenido y distribución. |
| PRE-BETA-B08 | Estructuras de grids | Alta | Compartir cabeceras/regiones compatibles; sin confundir texto con colocación opaca; conservar orden, foco, borradores y selección. |
| PRE-BETA-B09 | Estructuras de navegación/feedback | Alta | Buscar regiones compatibles sin universalizar contratos; preservar teclado, expansión, anuncios y admisión. |
| PRE-BETA-B10 | Estilos y duplicaciones residuales | Media | Demostrar reglas efectivas y equivalencia; evitar overrides en Showcase y regresión visual. |
| PRE-BETA-B11 | Cotejo de requisitos históricos | Alta | Registrar capacidades ausentes, incompletas o sin manual; diferenciar nuevas ideas; decidir beta/post-beta con fundamento. |
| PRE-BETA-B12 | Composición manual, mixta y automática | Alta | Aceptación combinada instalada, cambios de tema/idioma/locale, controles opcionales y borradores retenidos; manual y Showcase consumidor puro. |

B01 es el primer candidato de implementación (`AUR-PRE-BETA-AUDIT-001B1`). B02 y B03 comparten identidad y contenido pasivo; B04 es infraestructura interna condicionada a beneficio real; B06–B09 deben delimitar conjuntamente sus fronteras antes de introducir nuevos slots. B11 es transversal y condiciona clasificación de alcance. No iniciar una reescritura general ni nuevas capacidades fuera del alcance congelado.

Relación con seguimiento previo: `G3-TYPED-FAMILIES` (B05–B09); `G3-INNER-REGIONS` (B02–B03, B06–B09); `G3-MANUAL` (B12 y 001D); `G3-REGRESSION` y `G3-CONSUMER` requieren reconciliación con evidencias posteriores de Showcase. No marcar automáticamente como cerrados los requisitos por una suite verde.

## 10. Evidencia existente y límites

- Auditoría anterior: G3A 60/60; G3B 96/98 y 4/4 tras corregir fixture móvil; G3C 108/108; G3D 98/98; G4A 66/66 casos específicos. Evidencia histórica, no nuevas pruebas.
- `20261215T093641Z-check-gVC9mN`, `./bin/check`, exit 0: 709 unitarias del workspace, 10 browser de temas opcionales, 705/706 principales (1 omitida intencional), siete archivos APF y matrices de distribución. Cuatro referencias Default/Alternative ajustadas en aquella fase de geometría, demás umbrales preservados.
- Cierre posterior de AUR-SHOWCASE-REVIEW-001: aceptación integral y revisión visual/publicación de Showcase según conversación previa; 152 casos Showcase comunicados. No se incorpora aquí una nueva acta de evidencia final ni se revalida su manifiesto exacto. Los documentos de QA conservan estados históricos que deben reconciliarse.
- AUR cambios de revisión: `99f33b05145839d014f8ff8e315e1f54fdab85ce`, `7e7f32fefa92bec87f9c426da6c0196ba50cda3e`; Showcase `31d3e054cb4ced60e3239da4b0c652023144aaa3` fijó artefactos de AUR 7e7f32f, SHA-256 árbol `cd5c4d28c120209cdbdcd642ecf6674b4af4877e1a376d507be3f0dffdb93db4`. No confundir SHA de rama mergeada con procedencia del artefacto instalado.
- La verificación de sizing anterior documenta siete paquetes, consumidor aislado y pruebas de regresión; no certifica universalmente accesibilidad ni otros navegadores.
- La reproducibilidad byte a byte exige dos compilaciones limpias independientes y evidencia del mismo estado, no se presume a partir de un check funcional.

No se han ejecutado nuevas pruebas durante 001A. Los cambios futuros necesitan pruebas focalizadas y aceptación autorizada conforme a `docs/qa/verification-policy.md`; mantener los resultados históricos asociados a sus instantáneas.

## 11. Fases posteriores a la auditoría de familias

| Fase | Objetivo | Estado |
| --- | --- | --- |
| 001A | Auditoría transversal de familias | Revisada; hallazgos y registro de referencia en este informe |
| 001B | Correcciones justificadas de arquitectura y funcionalidad | Pendiente |
| 001C | Restricciones, validación y admisión de datos | Pendiente de auditoría detallada |
| 001D | Manual completo de desarrolladores y asistentes IA | Pendiente |
| 001E | Verificación de distribución de siete paquetes | Pendiente |
| 001F | Publicación `0.9.0-beta.1` | Pendiente de autorización |
| 001G | Showcase autónomo con distribución publicada y fijada | Pendiente |

### 11.1. Restricciones, validación y datos (anticipación, no cierre)

La lectura preliminar de `validation/validate-field.ts`, `validation/validate-document.ts` y `state/document-session.ts` indica validación de tipos estrictos, obligatoriedad/nulidad, límites exclusivos/inclusivos, múltiplos, precisión/escala, longitud/patrones acotados, elección y temporalidad. El plan documental contiene field/object/collection y cada fila de colección tiene su plan de objeto; no se ha visto cardinalidad/uniqueness en ese contrato. Cotejar requisitos previos y documentar restricciones de colección, sin inventar un segundo validador. Distinguir válido, inválido, error de definición y comprobación autoritativa pendiente. `DocumentSession.submit(plan)` bloquea inválidos y errores de definición; pending no es localmente inválido y su aceptación debe respetar el protocolo de comprobaciones/servidor. Validar de nuevo en el servidor; el consumidor no debe omitir el flujo de admisión enviando directamente datos inválidos. La UI, permisos, autorización y transporte no sustituyen validación del servidor.

### 11.2. Manual y composición

Actualizar páginas citadas en cada familia y los índices correspondientes. Manual canónico en inglés, entradas españolas conforme a AGENTS. Quickstart verificable desde checkout limpio, ejemplo de formulario, ListGrid/DetailGrid, restricciones, validación, acciones, composición manual/mixta/automática, temas y localización. Guía IA explícita sobre elección de componentes, fronteras funcionales, reutilización, no duplicación, no overrides de temas y rechazo de datos inválidos antes de API. Manual/mixed existente debe contrastarse con `MANUAL-COMPOSITION`, `SHOWCASE-MANUAL-PAGES`, `MANUAL-ACCEPTANCE`; ejemplos login/salida simulada/About no se convierten en requisitos históricos por haber sido citados. PASSWORD efímero, sin autenticación productiva incluida. Preferencias de Showcase usan `aur-field` y panel público, no sesión documental. Todo pendiente funcional conserva entrada y página manual asociada.

### 11.3. Distribución y Showcase

Los siete paquetes son runtime, fachada y cinco temas. Versiones anteriores comunicadas: runtime `0.3.0-alpha.3`, temas `0.1.0-alpha.3`, aún privados/no publicados; verificar manifiestos reales antes de 001E. Objetivo 0.9.0-beta.1 para el conjunto, sin modificación automática de versiones. README mínimos bilingües, quickstart Docker, exports/APF, dependencias, matrices, consumidor aislado, procedencia, integridad y publicación por autorización separada. Showcase autónomo debe funcionar desde su propio checkout con paquetes publicados y fijados, sin checkout de AUR, compilación APF local, variables externas, npm de host ni base de datos externa; importación local APF solo como flujo de desarrollo explícito y separado. No confundir la prueba actual de distribución local con el criterio de autonomía.

## 12. Cierre del informe y punto de reanudación

La auditoría se realizó en lectura, sin Codex, sin cambios de código ni documentación en los repositorios, sin ramas, commits, pushes, PRs o pruebas nuevas. Este informe se prepara como adición documental revisable; no se declara persistido en Git hasta que sea aplicado y consolidado. Las propuestas siguen abiertas y los hallazgos históricos deben comprobarse antes de fijar alcance final. El siguiente paso es diseñar y preparar un parche focalizado para B01, después de conservar este informe como referencia. No mezclar corrección de menús con rediseño de familias, actualización de versiones o publicación.
