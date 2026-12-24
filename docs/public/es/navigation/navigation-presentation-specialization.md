# Especializar textos de navegación

Las caras de navegación extienden el contrato existente de cara de acción pasiva.
Los botones, anclas y elementos summary nativos conservan sus roles, comportamiento
de teclado, nombres accesibles, foco, estado disabled/selected y solicitudes
admitidas. No sustituyas un control nativo solo para personalizar su texto.

Una definición general `actionFace` llega a las acciones ordinarias y a la
navegación. Una entrada separada `navigationFace` especializa la navegación sin
cambiar las acciones ordinarias. El resolutor existente prueba `navigationFace` y
después `actionFace` dentro de cada ámbito local, de tema activo o Default. Dentro
de cada ranura, una instancia exacta tiene prioridad sobre el tipo y el común. Las
definiciones ausentes recurren al respaldo sin requerir un segundo registro,
servicio ni proveedor.

```ts
presentationFamilies: {
    actionFace: { common: CorporateFace },
    navigationFace: {
        types: { tab: TabFace },
        instances: {
            [actionFaceId('menu-activation', 'main-menu', 'customers')]: CustomerFace,
        },
    },
}
```

Todas las entradas son opcionales. `CorporateFace`, `TabFace` y `CustomerFace` son
componentes independientes suministrados por la aplicación con exactamente un
`<ng-content />` incondicional, sin entradas ni salidas. Utiliza contenido de frase
pasivo; conserva todo el texto proyectado y nunca insertes un elemento enfocable o
interactivo dentro de un disparador nativo. `actionFaceId` es la misma utilidad
pública de clave exacta utilizada para las acciones ordinarias. Una declaración
local `providePresentationFamilies` utiliza las mismas reglas. Una cara de acción
general más cercana puede sobrescribir una cara de navegación específica más lejana;
una entrada local exclusiva de navegación no puede sobrescribir una cara de botón
ordinaria en el mismo ámbito ni en otro.

## Identidades y cobertura

| Tipo | Propietario | Miembro |
| --- | --- | --- |
| `tab` | `context.id` de la presentación de pestañas | ID lógico de pestaña |
| `menu-activation` | `context.id` del menú | ID de elemento |
| `menu-disclosure` | `context.id` del menú | ID de elemento |
| `menu-compact` | `context.id` del menú principal tipado de Cyberpunk | `toggle` |
| `menu-overflow` | Sin propietario estable en el contrato existente | `toggle` o `close` |
| `navigation-activation` | Sin propietario estable en el contrato de navegación heredado | ID de elemento |
| `navigation-disclosure` | Sin propietario estable en el contrato de navegación heredado | ID de elemento |

La navegación heredada y el desbordamiento heredan definiciones comunes/de tipo y
locales, no una identidad globalmente única inventada. Para instancias exactas,
utiliza un menú tipado con un ID de menú explícito o un componente manual con una
identidad explícita. Las rutas de Default, Alternative y High Contrast comparten las
implementaciones neutras. Cyberpunk y HAL NR/1 conservan sus presentadores
estructurales; conectan sus regiones de texto nativas a la misma directiva. El SVG
decorativo, la rotación, los iconos y los contenedores de etiqueta de Cyberpunk
permanecen en su presentador existente. El cromo de disposición/divulgación propiedad
del shell y los títulos no interactivos no forman parte de esta familia. Un
presentador completo externo puede optar por este mismo contrato; el runtime no
recorre DOM arbitrario de la aplicación.

```html
<button role="tab" type="button" [attr.aria-selected]="selected()" (click)="select()">
    <ng-container *aurActionFace="['tab', 'custom-tabs', 'overview']; navigation: true">
        Overview
    </ng-container>
</button>
```

La microsintaxis `navigation: true` selecciona la ranura hija y su padre. Utiliza la
misma directiva `AurActionFace`, no una segunda directiva. No sustituye la política
completa de teclado de pestañas/listas que aquí solo se muestra como ilustración de
la región de texto. Los puertos tipados existentes y las sobrescrituras de artefactos
siguen siendo autoritativos para presentaciones completas. El caso sin
especialización no añade ningún elemento HTML; solo está presente un ancla de
plantilla interna de Angular.

## Configurar la interacción de navegación

Las políticas de interacción son independientes de la especialización de textos. Un
autor de temas puede declarar
`navigationPolicies: { transient: { closeOnTerminalActivation: false } }`
en un `ThemeDefinition`. Las propiedades omitidas se heredan de forma independiente a
través de `interactionPolicyBase`, Default técnico y los valores predeterminados del
runtime.

Los consumidores pueden establecer `interactionMode: 'transient'` o `'permanent'` en
las ubicaciones de menú tipadas y los elementos raíz. `aur-menu-presentation-outlet`
también acepta `interactionMode` y una entrada dispersa `interactionPolicy` con
precedencia de la aplicación. La navegación independiente heredada opta por
`interactionMode`; la navegación de shell heredada utiliza `navigationPlacement`
con `region` e `interactionMode`. Los `menus` tipados explícitos, incluida una
matriz vacía, tienen precedencia. Omitir conserva el comportamiento heredado; cambiar
de ruta no garantiza la continuidad del foco.

Los autores de temas utilizan los puertos opcionales `interactionItem(path)`,
`interactionRoots()`, `dismissContainer(reason)` y `containerFocusFallback()` según
corresponda. Utiliza `dismissContainerOnEscape()` del contexto controlado para la
tecla Escape del contenedor. El runtime posee la admisión, el tiempo de vida y la
coordinación del foco. No emitas intenciones de negocio durante el cierre ni
registres escuchadores externos en competencia.

Consulta el [contrato de políticas de interacción (English)](../../en/themes/contracts/theme-interaction-policies.md)
y el [registro de aceptación (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/aur-nav-dismissal-001f.md) para conocer los límites precisos.
