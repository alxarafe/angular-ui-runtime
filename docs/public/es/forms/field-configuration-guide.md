# Configurar campos en páginas automáticas, mixtas y manuales

Utiliza la [guía rápida de formularios](form-quickstart.md) para crear el primer
formulario. Los mismos contratos de definición de campo y contexto de renderizador
se utilizan en formularios automáticos e instancias independientes de `SemanticField`.
Consulta el [contrato de formulario (English)](../../en/forms/contracts/form-composition.md)
y las declaraciones públicas de TypeScript instaladas para conocer las formas
completas de las entradas.

## Separar el campo de su contexto actual

```ts
import type { FormFieldDefinition, FieldRendererContext } from '@alxarafe/aur';

const field: FormFieldDefinition = {
    id: 'quantity',
    path: [{ kind: 'property', name: 'quantity' }],
    artifact: 'field.INTEGER',
};
const context: FieldRendererContext = {
    id: 'order-quantity',
    label: 'Exact quantity',
    value: '9007199254740993',
};
```

| Miembro | Responsabilidad |
| --- | --- |
| `id` del catálogo | Identidad estable del campo dentro del formulario. |
| `path` | Dirección tipada del valor de negocio; utiliza segmentos de propiedad y de fila indexada, no posiciones de matriz ni cadenas con puntos. |
| `artifact` | Tipo de campo semántico ordinario, p. ej. `field.STRING`, `field.INTEGER`, `field.DECIMAL`, `field.ENUM` o `field.BOOLEAN`. |
| `id` del contexto | Identidad única del renderizador montado, incluida su asociación accesible de entrada/etiqueta. |
| `label`, `value` | Etiqueta accesible y valor escalar exacto actual propiedad del consumidor. |
| `readOnly`, `disabled`, `excluded` | Restricciones efectivas de permiso/disponibilidad; `excluded` pertenece a la definición del campo, no al valor. |
| `help`, `feedback`, `invalid`, `describedBy` | Feedback y descripción accesible suministrados por el consumidor; utiliza la proyección documentada si se edita un documento. |
| `editingIdentity` | Tiempo de vida lógico de un campo controlado manualmente. Consérvalo en ediciones ordinarias y sustitúyelo en la sustitución lógica de un registro. Los campos respaldados por documento lo obtienen del adaptador. |

Para la composición automática, mapea el contexto bajo el ID de catálogo del campo
en `FormComposition.contexts`. Para la composición manual, enlaza ambos objetos
directamente:

```html
<aur-field [field]="field" [context]="context" (fieldChange)="change($event)" />
```

El consumidor actualiza la instantánea controlada en respuesta. Nunca utilices la
identidad o el estado habilitado de un control visual como única comprobación de
autorización de negocio.

## Elegir el canal de valor y el tipo semántico

- Modo controlado escalar: utiliza `value` y consume `fieldChange`.
- Edición sin pérdida: opta por `documentInput` y consume `fieldEdit` en su lugar.
  Conserva `EditingInput` exactamente, incluidos `{ kind: 'absent' }`,
  `{ kind: 'value', value: null }`, el texto vacío y `{ kind: 'raw', text: '1e-' }`.
- Los valores enteros/decimales exactos son cadenas. No los conviertas de ida y
  vuelta a través de `Number` de JavaScript ni sustituyas los valores canónicos por
  texto localizado.
- Para un formulario respaldado por documento, declara la definición de validación
  semántica en el plan de validación independiente y utiliza `bindDocumentEditor`.
  No infieras la validación a partir del renderizador, las etiquetas de opción ni
  los atributos de entrada HTML. Consulta la
  [validación de documentos (English)](../../en/forms/contracts/document-validation.md),
  la [validación de enteros (English)](../../en/forms/contracts/integer-validation.md),
  la [validación decimal (English)](../../en/forms/contracts/decimal-validation.md)
  y el [formato regional (English)](../../en/internationalization/contracts/regional-formatting.md).

Una lista finita de opciones puede utilizar un `field.ENUM` ordinario y `choices` o
el contexto tipado `selector` con valores y etiquetas distintos. Para la paginación,
la aplicación posee la fuente de datos y gestiona `fieldPage`; respeta las
direcciones ocupada y disponible. No trates la página actual como el dominio
completo de validación. Para un control opcional, utiliza `kind: 'control'` y
`controlId` en el catálogo, y un `context.control.domain` compatible. Registra una
definición semántica y un renderizador compatible mediante el proveedor/registro
público existente. El
[ejemplo de prioridad verificado (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/src/main.ts)
contiene un registro completo propiedad del consumidor y un controlador escalar. No
modifica ningún tema oficial. Consulta el
[contrato de controles opcionales (English)](../../en/themes/contracts/optional-controls.md)
y el [enlace de editores sin pérdida (English)](../../en/forms/contracts/editor-bindings.md).

## Disposición, interacción y permisos

El `FormLayout` opcional organiza rutas conocidas de campos/colecciones en pestañas,
secciones y grupos. Hace referencia a IDs declarados de acciones y ranuras. No
inventa permisos ni crea un segundo estado de campo. Para una página mixta, coloca
un `FormSlot` propiedad de la aplicación en su grupo declarado; consume su contexto
`readOnly`. Mantén los formularios nativos separados y utiliza tipos de botón
explícitos cuando corresponda. Para los campos manuales, reproduce las instantáneas
actuales de contexto y permisos, no solo los valores iniciales. Cuando utilices
`bindDocumentEditor`, enlaza también su identidad de edición raíz a
`FormComposition` y actualiza tras las ediciones y las transiciones de
guardado/descarte. Gestiona `fieldTouched`, `fieldPage`, el feedback y el foco según
los contratos públicos existentes. La sustitución ordinaria del contexto no
autoriza la repetición de intenciones obsoletas.

## Las contraseñas son un contrato independiente

`PasswordField` es público y tiene tema, pero deliberadamente no es un
`FieldArtifact` ordinario, un control opcional ni un campo de documento. Utiliza
`aur-password-field` con `inputId`, `label`, `required`, `disabled` y el modo
`autocomplete` adecuado. Consume explícitamente mediante `takeValue()` antes de
deshabilitar, o cancela con `clear()`. Nunca coloques el secreto en el estado
compartido, los registros ni los eventos de diagnóstico. No existe un campo
PASSWORD declarativo ni una acción de mostrar/ocultar en el contrato público actual.
Consulta la [entrada de contraseñas (English)](../../en/forms/contracts/password-field.md)
para conocer los límites nativos y de seguridad. La autenticación sigue siendo
propiedad de la aplicación.

El [ejemplo independiente ejecutable](form-quickstart.md#ejecutar-el-ejemplo-independiente-verificado)
proporciona el código fuente compilado exacto para campos escalares automáticos, un
formulario mixto respaldado por documento, borradores manuales retenidos,
configuración, contraseña y un control opcional propiedad de la aplicación. El
[informe de aceptación (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md)
separa esos ejemplos verificados de otras API documentadas y del trabajo pendiente.
