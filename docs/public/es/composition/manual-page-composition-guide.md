# Componer páginas manuales, automáticas y mixtas

Utiliza los proveedores de arranque de AUR existentes y los estilos de tema
instalados descritos en [Primeros pasos](../getting-started/getting-started.md).
Todos los ejemplos utilizan la fachada pública; los consumidores avanzados pueden
importar las mismas API del runtime desde `@alxarafe/ui-runtime`. No se requiere un
servicio ARP, un tema nuevo ni un runtime duplicado. Empieza por la
[guía rápida de formularios](../forms/form-quickstart.md) y la
[guía de configuración de campos](../forms/field-configuration-guide.md)
para obtener un ejemplo de consumidor completo y ejecutable.

## Página manual con un campo semántico controlado

La página posee la disposición, los valores, los eventos y la navegación. `ThemeScope`
suministra el tema activo sin un shell. `SemanticField` utiliza el host de campo
compartido ordinario; el ID de catálogo y la ruta tipada describen el campo de
negocio, mientras que el `context.id` del renderizador identifica esta presentación
montada exacta.

```ts
import { Component, computed, signal } from '@angular/core';
import {
    SemanticField,
    ThemeScope,
    type FieldRendererContext,
    type FieldValue,
    type FormFieldChange,
    type FormFieldDefinition,
} from '@alxarafe/aur';

@Component({
    imports: [ThemeScope, SemanticField],
    template: `
        <aur-theme-scope>
            <h1>Customer</h1>
            <aur-field [field]="field" [context]="context()" (fieldChange)="change($event)" />
        </aur-theme-scope>
    `,
})
export class CustomerPage {
    readonly value = signal<FieldValue>('');
    readonly field: FormFieldDefinition = {
        id: 'name',
        path: [{ kind: 'property', name: 'name' }],
        artifact: 'field.STRING',
    };
    readonly context = computed<FieldRendererContext>(() => ({
        id: 'customer_name',
        label: 'Customer name',
        value: this.value(),
    }));
    change(event: FormFieldChange): void {
        this.value.set(event.value);
    }
}
```

Dentro de un shell que ya tiene tema, un segundo `ThemeScope` es innecesario.
Suministra nuevas instantáneas de contexto a medida que cambian los valores y los
permisos. Asigna IDs exactos de renderizador únicos a los controles montados. El
ámbito no crea otro servicio de temas.

Los canales escalar `fieldChange` y sin pérdida `fieldEdit` están deliberadamente
separados. Para valores sin pérdida, opta por `context.documentInput`, consume
`fieldEdit` y reproduce su `input` en el contexto. Para un selector paginado,
suministra el contexto `selector` existente y gestiona `fieldPage`; `fieldTouched`
puede alimentar el estado de interacción de la aplicación. El
[contrato de formulario (English)](../../en/forms/contracts/form-composition.md#independent-semantic-fields-aur-manual-composition-001b)
y el [enlace de editores (English)](../../en/forms/contracts/editor-bindings.md) especifican los canales exactos.
Utiliza esos contratos en lugar de forzar números, borradores sin procesar, nulos o
ausencia mediante un nuevo motor de edición local. `readOnly`, disabled, la exclusión
y el feedback utilizan los contratos de campo existentes. La aplicación sigue siendo
responsable de la validación de negocio, la persistencia y la política de acceso.

Si un campo controlado manualmente se reutiliza para un registro lógico diferente
con el mismo ID de campo y ruta, suministra `context.editingIdentity` utilizando la
utilidad pública `createEditorBindingIdentity()`. Conserva el token durante las
ediciones ordinarias y los cambios de tema/idioma/región; sustitúyelo cuando se
sustituya el registro. Para un campo manual respaldado por documento, utiliza el
contexto de campo derivado por `bindDocumentEditor` y conserva su identidad en lugar
de inventar una segunda. No infieras el permiso de edición a partir de un token. El
padre sigue controlando la definición del campo, el contexto y el estado efectivo de
solo lectura.

## Controles opcionales en páginas manuales

Utiliza el mismo `SemanticField` y el mismo registro que en un formulario automático.
Un control opcional es una extensión de la aplicación/tema, no un widget de
valoración integrado. Registra su definición semántica y sus alternativas ordenadas
una sola vez utilizando la configuración existente
`provideThemeRuntime(themes, definitions)`. Las definiciones de tema deben
proporcionar renderizadores independientes compatibles con `context` y
`valueChange`; consulta los
[controles opcionales (English)](../../en/themes/contracts/optional-controls.md) para conocer el registro,
las capacidades y el respaldo. Nunca modifiques un tema oficial empaquetado desde un
consumidor. Utiliza una definición de tema propia de la aplicación o una extensión
suministrada por separado.

Por ejemplo, suponiendo que la aplicación ha registrado su propio control `rating`
con el token semántico `customer-rating`, utiliza las siguientes instantáneas
controladas:

```ts
const field: FormFieldDefinition = {
    id: 'rating',
    path: [{ kind: 'property', name: 'rating' }],
    kind: 'control',
    controlId: 'rating',
};
const context: FieldRendererContext = {
    id: 'manual-rating',
    label: 'Rating',
    value: '3',
    control: {
        domain: { semantic: 'customer-rating', values: [null, '0', '1', '2', '3'] },
    },
};
```

```html
<aur-field [field]="field" [context]="context" (fieldChange)="change($event)" />
```

Reproduce el valor exacto emitido en una nueva instantánea de contexto; no lo
conviertas a Number ni trates null como cero. Para utilizar el canal sin pérdida,
suministra `documentInput` y gestiona `fieldEdit` en su lugar, reproduciendo el
`EditingInput` exacto. Las entradas sin procesar o ausentes utilizan el respaldo
neutral sin pérdida y siguen siendo editables incluso cuando una representación
escalar no puede expresarlas. Un dominio describe valores representables, no
validación de negocio ni autorización. Consulta el
[contrato de controles opcionales sin pérdida (English)](../../en/forms/contracts/editor-bindings.md#lossless-optional-controls-aur-editor-optional-001).
Los renderizadores de valoración del testbed privado son fixtures de QA, no
exportaciones del paquete.

## Ajustes inmediatos de la aplicación

Una divulgación puede permanecer enteramente propiedad de la aplicación mientras sus
controles utilizan AUR. Mantén su estado abierto en la aplicación y proyecta
instancias de `SemanticField` en `ThemePanelOutlet`. Para una lista fija con
etiquetas y valores distintos, utiliza `field.ENUM` y el contexto selector existente
con `previous: false`, `next: false` y `clearAction: 'none'`. Suministra el valor
permitido actual y gestiona `fieldChange` una vez. Por ejemplo:

```ts
const field: FormFieldDefinition = {
    id: 'theme',
    path: [{ kind: 'property', name: 'theme' }],
    artifact: 'field.ENUM',
};
const context: FieldRendererContext = {
    id: 'settings-theme',
    label: 'Visual theme',
    value: 'default',
    selector: {
        options: [
            { value: 'default', label: 'Default' },
            { value: 'vintage', label: 'HAL NR/1' },
        ],
        previous: false,
        next: false,
    },
    clearAction: 'none',
};
```

Esta es una instantánea de contexto ilustrativa. Deriva una instantánea nueva de
`ThemeService.current()` y de los temas permitidos de la aplicación después de cada
cambio. Comprueba el ID permitido antes de activar; la biblioteca no posee la
política de la aplicación. `field.BOOLEAN` utiliza el canal escalar ordinario para
un indicador inmediato. No optes por una sesión de documento solo para editar una
preferencia. El idioma y la región siguen siendo opciones independientes de la
aplicación.

Utiliza la especialización existente de panel/superficie para los cambios visuales,
no un segundo registro de presentaciones de ajustes. La aplicación puede organizar
los hosts de campo públicos con una disposición adaptable ordinaria; nunca apliques
estilos al DOM privado del editor. El selector puede mostrar un marcador de posición
deshabilitado; no es una opción permitida. La prueba de ajustes instalada y el
consumidor independiente combinado han superado comprobaciones focalizadas de
Chromium. La composición real de Showcase y la revisión visual siguen siendo una
aceptación separada del consumidor. Consulta el
[informe de aceptación (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md).

## Entrada de contraseñas en una página propiedad de la aplicación

`PasswordField` está separado de los campos ordinarios de documento. Impórtalo desde
el mismo paquete público. Por ejemplo, dentro de un formulario nativo **manual** (no
dentro de otro `aur-form`):

```html
<form (submit)="submit($event, password)">
    <aur-password-field
        #password
        inputId="login-password"
        label="Password"
        [required]="true"
        autocomplete="current-password"
    />
    <button type="submit">Continue</button>
</form>
```

Un controlador de demostración puede consumir la entrada sin almacenarla ni mostrarla:

```ts
import { PasswordField } from '@alxarafe/aur';

submit(event: Event, password: PasswordField): void {
    event.preventDefault();
    // Synthetic demonstration only; no authentication is performed.
    if (password.takeValue() === undefined) return;
}
```

Utiliza únicamente entrada sintética para esta demostración. Una aplicación real
comprueba su propia política de envío, consume el valor exacto antes de deshabilitar
el control y lo pasa directamente a la operación de autenticación prevista. Nunca lo
coloques en el estado del documento, los registros ni los eventos de diagnóstico.
Límpialo al cancelar. Consulta el
[contrato de contraseñas (English)](../../en/forms/contracts/password-field.md) para conocer la validación nativa,
el consumo, el foco, la accesibilidad y los límites de seguridad. AUR no implementa
el inicio de sesión, el cierre de sesión ni la política de autenticación.

## Páginas automáticas y mixtas

Utiliza `FormComposition` cuando un catálogo deba dirigir la ubicación de campos y
acciones. Para páginas mixtas, importa `FormSlot` junto a `FormComposition` y coloca
plantillas Angular ordinarias en la disposición existente del formulario. Por
ejemplo, un grupo existente puede declarar `slots: [{ id: 'extension' }]` y la
plantilla puede contener contenido propiedad de la aplicación:

```html
<aur-form [definition]="definition" [contexts]="contexts" [layout]="layout">
    <ng-template aurFormSlot="extension" let-readOnly="readOnly">
        <app-extension [readOnly]="readOnly" />
    </ng-template>
</aur-form>
```

Aquí `app-extension`, la definición del formulario, sus contextos y su disposición
pertenecen a la aplicación consumidora. Utiliza el
[contrato de ubicación de ranuras (English)](../../en/forms/contracts/form-composition.md#retained-application-content-aur-form-slots-001)
existente para conocer los IDs de grupo, el orden y el estado controlado. No anides
un segundo formulario nativo en una ranura de formulario. El contenido de la
aplicación es retenido por su propietario existente, no se compila a partir de HTML
arbitrario recibido de un backend.

Una aplicación puede navegar entre rutas manuales, automáticas y mixtas utilizando
su propio enrutador y su política de navegación. Los cambios de tema/idioma/región
utilizan los servicios existentes; las etiquetas de la aplicación deben ser
traducidas por su propietario y pasadas como contextos actualizados. Las reglas de
disposición, validación y navegación no se deducen de un tema.

### Páginas automáticas y mixtas respaldadas por documento

El adaptador de documento es opcional. Para formularios escalares controlados,
suministra el catálogo y los contextos directamente y consume `fieldChange`. Para un
formulario respaldado por documento, deriva una instantánea actual
`DocumentEditorSnapshot` con `bindDocumentEditor` y enlaza su identidad de edición
raíz además de sus contextos. La siguiente es la porción de enlace de un componente
propiedad de la aplicación; `editor()` es su instantánea reactiva y los controladores
son suministrados por la aplicación:

```html
<aur-form
    [definition]="definition"
    [layout]="layout"
    [contexts]="editor().contexts"
    [collectionContexts]="editor().collectionContexts"
    [editingIdentity]="editor().editingIdentity"
    (fieldChange)="onFieldIntent($event)"
    (fieldEdit)="onFieldIntent($event)"
    (collectionChange)="onCollectionIntent($event)"
    (collectionEdit)="onCollectionIntent($event)"
    (actionSelected)="onAction($event)"
/>
```

Importa `FormComposition` y, para edición de documentos, `bindDocumentEditor`,
`applyDocumentFieldIntent` y `applyDocumentCollectionIntent` desde el paquete
público. Los adaptadores aplican la edición correspondiente de campo o colección a
la `DocumentSession` actual; una intención de añadir fila requiere una fila preparada
por la aplicación. Los controladores no deben convertir entradas sin pérdida en
valores escalares ni procesar una edición dos veces. La aplicación posee la consulta
y el estado de interacción de `fieldPage`, `collectionPage`, `fieldTouched` y
`collectionTouched` cuando se utilizan. Actualiza el enlace después de cambios de
sesión o de presentación. La misma identidad raíz es retenida por
`presentDocumentEditor` si la aplicación utiliza la proyección de feedback opcional.

Para páginas mixtas, inserta la plantilla `FormSlot` descrita anteriormente dentro
de este formulario. El contenido de la ranura debe respetar el contexto `readOnly`
suministrado y los permisos actuales de la aplicación; el contenido Angular
arbitrario no es automáticamente un editor de documentos. La aplicación posee su
estado y sus controladores de eventos. Para campos manuales compuestos de forma
independiente, enlaza el tiempo de vida del campo correspondiente, no un sustituto
del token raíz del documento. Consulta el
[enlace de editores (English)](../../en/forms/contracts/editor-bindings.md)
para conocer las reglas completas de canales y tiempos de vida, y el
[contrato de estado del documento (English)](../../en/forms/contracts/document-state.md) para la validación, el envío
y los resultados autoritativos. La admisión de acciones raíz no es el envío del
documento; utiliza el protocolo de envío de la sesión para guardar y vuelve a
validar en el servidor.

## Especialización opcional

No se necesita configuración adicional para los campos ordinarios. Los tokens CSS
comunes y la
[guía de especialización de familias (English)](../../en/themes/presentation-specialization-guide.md)
cubren los cambios visuales y estructurales opcionales. Utiliza identidades exactas,
incluida `customer_name` en el primer ejemplo, para especializar un campo en un
ámbito. No registres todos los tipos de campo para obtener una apariencia común.
Conserva el estado de la aplicación y el contrato independiente de contraseñas.

## Estado de aceptación

Las comprobaciones focalizadas del paquete instalado y del consumidor independiente
han verificado ahora la composición representativa automática, mixta y manual, los
cambios en caliente de tema/idioma/región, los controles opcionales, la propiedad
actual y la gestión efímera de contraseñas. El
[informe de aceptación (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md) identifica con precisión
qué escenarios se ejecutaron. Utiliza el
[ejemplo independiente verificado](../forms/form-quickstart.md#ejecutar-el-ejemplo-independiente-verificado)
para reproducir su aceptación histórica. No es una afirmación de que se hayan
aceptado cada control opcional, la accesibilidad completa, las páginas reales de
Showcase ni la versión final. Esas obligaciones restantes se registran en el
[registro de composición manual (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/architecture/manual-page-composition.md) y la
[auditoría transversal (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md).
