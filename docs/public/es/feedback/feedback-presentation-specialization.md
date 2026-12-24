# Especializar texto pasivo, mensajes y estados

Utiliza la configuración existente de familias de presentación para el texto
pasivo. Una definición `textFace` es el padre común de los textos de feedback, los
textos de estado de presencia y el texto de ayuda/estado vacío de los formularios.
`feedbackFace` especializa el feedback y la presencia sin cambiar la ayuda de los
formularios. Los textos de acción nativos (incluidos los botones de revelación del
resumen y las acciones de presencia) siguen utilizando `actionFace`, de forma
independiente de las ranuras de texto pasivo. Los puertos tipados de presentación
existentes siguen sustituyendo presentaciones completas con contexto.

```ts
presentationFamilies: {
    textFace: { common: CorporateText },
    feedbackFace: {
        common: CorporateFeedback,
        types: { 'list-loading': LoadingCaption },
        instances: { customer_name: CustomerPresenceCaption },
    },
}
```

Todas las entradas son opcionales. Son componentes independientes definidos por la
aplicación con una proyección genérica e incondicional, sin entradas ni salidas.
Utiliza contenido de frase pasivo. Conserva todo el texto localizado proyectado,
nunca insertes una región activa, un elemento interactivo ni una nueva asociación de
etiqueta, y no ocultes texto obligatorio. Cuando ninguna definición coincide, el
texto original se renderiza sin ningún elemento HTML adicional. La directiva
`AurActionFace` existente y la genérica `AurPassiveFace` utilizan la misma operación
de montaje y el mismo resolutor. No hay ningún token, servicio ni proveedor nuevos.
Un componente nuevo puede consumir este contrato directamente:

```html
<p role="status">
    <ng-container *aurPassiveFace="[['feedbackFace', 'textFace'], 'future-status']">
        {{ localizedStatus() }}
    </ng-container>
</p>
```

Importa `AurPassiveFace` desde `@alxarafe/aur`. Esta directiva especializa una región
pasiva, no al propietario del párrafo, la referencia accesible, el anuncio de
estado, la acción ni el borrador. No la utilices para envolver editores retenidos
ni otro contenido con estado o interactivo. Esos tienen contratos retenidos/tipados
específicos. La tupla consiste en una ascendencia ordenada de ranuras (o una sola
ranura), un tipo exacto y una identidad opcional de instancia exacta. No sintetices
identidades a partir del texto del mensaje, etiquetas traducidas o posiciones de
matriz.

## Identidad y precedencia

| Región | Clave de tipo | Identidad exacta de instancia |
| --- | --- | --- |
| Mensaje de feedback pasivo | `FeedbackMessagesScope` existente: `field`, `row`, `collection`, `list-selection`, `list-loading`, `control-fallback`, `summary-status` | No suministrada por este contexto deliberadamente sin rutas |
| Título del resumen | `summary-heading` | No suministrada por el contexto existente |
| Encabezado de grupo del resumen | `summary-errors-heading`, `summary-deferred-heading` | Ninguna |
| Mensaje no accionable del resumen | `summary-errors-message`, `summary-deferred-message` | Ninguna |
| Texto de grupo vacío del resumen | `summary-errors-empty`, `summary-deferred-empty` | Ninguna |
| Estado de presencia visible en la divulgación completa | `presence-absent`, `presence-null`, `presence-draft`, `presence-present`, `presence-unknown` | `context.access.id` exacto existente |
| Texto de ayuda y estado vacío del formulario | `FormTextScope` existente: `field-help`, `empty-form`, `empty-tab`, `empty-section`, `empty-group` | No suministrada por el contexto existente |
| Región pasiva propia de la aplicación | Tipo explícito en la tupla | ID opcional propio de la aplicación en la tupla |

El ID de acción local a la instantánea de un elemento del resumen no es una
identidad de feedback globalmente única. Los contratos actuales de feedback pasivo
y texto de formulario no contienen deliberadamente rutas de documento. Utiliza un
`providePresentationFamilies` con ámbito para un cambio local; no amplíes estos
contratos solo para adivinar un ID global. La variante compacta de presencia expone
una etiqueta accesible existente y una acción, no un texto de estado visible
adicional. Permanece sin cambios por `feedbackFace`.

La resolución utiliza el mismo orden local más cercano/tema activo/Default, y en
cada capa prueba `feedbackFace` antes que `textFace`, con precedencia
instancia/tipo/común dentro de cada ranura. Un `textFace` general más cercano puede
sobrescribir un `feedbackFace` más lejano; una declaración exclusiva de feedback no
puede sobrescribir la ayuda ordinaria de formularios. Las definiciones
independientes de `actionFace` siguen siendo efectivas en el mismo resumen. Ninguna
presentación cambia la gravedad, el texto del mensaje, la localización, la admisión
de solicitudes, la propiedad del anuncio ni el foco del control nativo. Las
plantillas de temas de confianza deben respetar su contrato de proyección. La
directiva no es un sandbox de seguridad.

## Verificación

La prueba instalada cubre el padre común por sí solo, la especialización de
feedback, el tipo y la instancia exacta de presencia, la sobrescritura local, el
texto de acción independiente, un estado futuro no registrado, los mensajes vacíos,
la actualización de mensajes, el mismo editor y botón nativos, las referencias
accesibles y el foco. Las pruebas existentes de feedback completo, estado
operativo, puertos tipados externos y temas clásicos siguen siendo la barrera de
regresión. La aceptación completa también requiere la auditoría transversal y la
comprobación integral; consulta los
[requisitos pendientes (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md).
