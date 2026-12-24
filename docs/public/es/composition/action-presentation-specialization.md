# Especializar caras de acción

Una cara de acción es el contenido pasivo de un botón de acción nativo existente.
Utiliza la misma configuración `presentationFamilies` y el proveedor local opcional
que para los marcos de campo y las superficies. Omitirla conserva el botón nativo
original y su texto e icono habituales, sin añadir ningún elemento HTML.

```ts
const theme: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-corporate',
    presentationFamilies: {
        actionFace: {
            common: CorporateActionFace,
            types: { detail: CompactActionFace },
            instances: {
                [actionFaceId('form', 'order-actions', 'save')]: SaveActionFace,
            },
        },
    },
};
```

Una cara es un componente independiente, sin entradas ni salidas, con exactamente
un `<ng-content />` incondicional. Su marcado debe ser contenido de frase pasivo
adecuado dentro de un botón nativo: sin botón, enlace, entrada, tabindex ni acción
independiente anidados. Conserva el nombre accesible proyectado y el respaldo del
icono. Utiliza los tokens de control y roles de acción existentes para cambiar la
geometría, los colores y los estados del botón externo. El propietario sigue
suministrando el botón nativo real, el estado disabled/ARIA, el foco lógico y la
función de devolución de llamada de la solicitud admitida. La vista de texto
emergente/icono puede recrearse cuando cambia su cara seleccionada; el disparador
nativo en sí se conserva. La familia no tiene autoridad sobre la admisión de
negocio, la paginación, la selección de filas, la semántica de presencia ni la
navegación de mensajes.

## Identidad

La definición común cubre las presentaciones de acción neutras del runtime sin
enumerar botones individuales. Las claves de tipo son `form`, `detail`, `query`,
`pagination`, `row-select`, `feedback`, `section`, `presence` y `choice-page`.
El propietario suministra su identidad de presentación exacta existente y su
identificador de miembro lógico. `actionFaceId(type, owner, member)` los codifica
sin colisiones de delimitadores. Un grupo de acciones puede tener un ID generado;
utiliza su identidad de presentación real, no su texto ni un ID de formulario
supuesto. La selección de filas utiliza la clave de fila. La consulta utiliza `apply`,
la paginación utiliza `previous` o `next`, y la alternancia de sección utiliza
`toggle`. Los IDs de revelación de feedback son locales a la instantánea y no hay
un ID de propietario estable en ese contrato; un editor compuesto tampoco tiene un
ID de propietario supuesto. Heredan definiciones comunes/de tipo y ámbitos locales
en lugar de pretender que sus identidades temporales sean direccionables
globalmente.

El proveedor local utiliza las mismas reglas de ranura e identidad:

```ts
providers: [
    providePresentationFamilies({
        actionFace: { common: LocalActionFace },
    }),
];
```

Las presentaciones manuales o de terceros pueden optar por esta familia mediante
la directiva pública `AurActionFace`, importada una vez en el componente
propietario:

```html
<button type="button" [disabled]="blocked()" (click)="request()">
    <ng-container *aurActionFace="['custom', 'my-actions', 'confirm']">
        Confirm
    </ng-container>
</button>
```

No se necesita una nueva entrada de tema para un tipo de acción adicional. Los
presentadores completos de grupos de acciones personalizados existentes siguen
poseyendo su propio marcado nativo y pueden utilizar la misma directiva; AUR no
recorre ni reescribe DOM ajeno arbitrario.

## Límite

Esta es una región estructural **de cara** independiente, no una sustitución de todo
el disparador nativo ni de un grupo de acciones tipado completo. Los puertos de
componentes tipados existentes siguen admitiendo esas sustituciones completas de
presentación. Las pestañas, los menús, el desbordamiento y la navegación conservan
sus contratos de selección, foco y enlaces nativos. La región de texto compatible
ahora hereda la cara de acción mediante la ranura hija descrita en
[caras de navegación](../navigation/navigation-presentation-specialization.md).
Los registros y el CSS de los temas oficiales existentes no cambian.
