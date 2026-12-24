# Especializar familias de presentación

Utiliza la configuración de temas de la aplicación existente. Los componentes
ordinarios no necesitan configuración adicional. Los tokens CSS son la forma más
sencilla de cambiar propiedades visuales comunes; la especialización de proyección es
útil cuando debe cambiar la estructura del propio marco.

## Una definición para una familia

Define un componente independiente con exactamente una proyección de contenido sin
calificar. No debe declarar entradas ni salidas. Por ejemplo:

```ts
import { Component } from '@angular/core';

@Component({
    selector: 'app-field-frame',
    standalone: true,
    template: '<section><ng-content /></section>',
})
export class CorporateFieldFrame {}
```

Registra solo las diferencias. Suponiendo que `SecretFrame`, `CustomerNameFrame` y
`CorporateSurface` son componentes de proyección independientes definidos por la
aplicación:

```ts
import { provideAur, type ThemeDefinition } from '@alxarafe/aur';

const corporate: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-default',
    presentationFamilies: {
        fieldFrame: {
            common: CorporateFieldFrame,
            types: { 'field.PASSWORD': SecretFrame },
            instances: { customer_name: CustomerNameFrame },
        },
        surface: { common: CorporateSurface },
    },
};

// Include this in the existing application bootstrap providers (once).
const providers = [provideAur({ themes: [corporate] })];
```

Este ejemplo reutiliza el CSS cargado de Default; una paleta personalizada
independiente puede utilizar su propia clase CSS y hoja de estilos. Activa
`corporate` con el `ThemeService.activate('corporate')` inyectado existente.
`fieldFrame` es opcional y se aplica al propietario del campo, incluido PASSWORD,
sin registro por campo. La ranura `surface` se aplica a paneles de proyección y
marcos de formularios/tablas. Los cinco temas oficiales conservan sus
configuraciones existentes.

## Limitar un cambio a un ámbito de aplicación

```ts
import { providePresentationFamilies } from '@alxarafe/aur';

// In the component or route providers:
const providers = [
    providePresentationFamilies({
        fieldFrame: { instances: { customer_name: CustomerNameFrame } },
    }),
];
```

No se requiere un tema adicional. Este ejemplo coincide con el `context.id` exacto
del renderizador, no simplemente con un nombre de columna de base de datos. Para
PASSWORD utiliza `inputId`. Para una superficie de formulario o tabla utiliza su ID
de definición/contexto, y para un panel suministra `presentationId` solo si se
necesita una instancia exacta. Ámbitos distintos pueden reutilizar nombres sin
afectarse entre sí. No registres otro runtime de AUR para lograr un cambio visual
local.

El ámbito local más cercano gana, seguido de sus ancestros, el tema activo y
Default. Dentro de una ranura, la instancia sobrescribe al tipo, que sobrescribe al
común. Las ranuras independientes conservan sus definiciones heredadas. Un panel
prueba primero su ranura específica antes que su `surface` padre en cada ámbito. La
abreviatura existente `fieldFrame`/`provideFieldFrame` sigue disponible.

Para los textos de acción nativos utiliza
[caras de acción](../composition/action-presentation-specialization.md).
Las [caras de navegación](../navigation/navigation-presentation-specialization.md)
heredan la misma ranura general de acción, con especialización independiente
exclusiva de navegación. Las
[caras de texto pasivo y feedback](../feedback/feedback-presentation-specialization.md)
comparten un montaje pasivo con las acciones, manteniendo sus propios
propietarios semánticos.

El marco no recibe valores ni ejecuta solicitudes de negocio. Su proyección debe
permanecer montada exactamente una vez. Para una sustitución más detallada, utiliza
los contratos tipados de presentación existentes; esta guía no afirma que cada
región interna o puerto controlado tenga una sobrescritura de familia estructural
común. Consulta el
[contrato (English)](../../en/themes/contracts/presentation-family-specialization.md)
y el [trabajo de aceptación pendiente (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md).


## Sustituir el editor controlado, no solo su marco (candidato 001G4A)

Utiliza el contrato tipado existente `EditorPresentation` para una sustitución más
profunda de la presentación del valor controlado. Un componente común debe gestionar
los tipos de superficie admitidos, utilizar las observaciones protegidas e
implementar el contrato de foco y reconciliación. Puede delegar en
`AurEditorValuePresentation`.

```ts
presentationFamilies: {
    fieldFrame: { common: CorporateFieldFrame },
    editor: {
        common: CorporateEditor,
        types: { 'field.INTEGER': ExactIntegerEditor },
        instances: { customer_name: CustomerEditor },
    },
}
```

Las dos regiones se resuelven de forma independiente. El mapa `editors` anterior
sigue siendo una especialización de tipo dentro de su tema. El mismo proveedor local
opcional acepta la ranura `editor`. Esto no aplica el contrato del editor portador
de valor a PASSWORD ni cambia el límite nativo de credenciales. Consulta los
[editores controlados (English)](../../en/forms/contracts/editor-presentations.md)
y el [contrato de familia (English)](../../en/themes/contracts/presentation-family-specialization.md#controlled-value-editor-family-001g4a-candidate).
