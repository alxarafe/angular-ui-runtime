# Crea un formulario con AUR

Empieza por una aplicación Angular y el paquete público instalado. Consulta la
[guía de instalación y proveedores](../getting-started/getting-started.md). AUR posee la presentación semántica
y la admisión de eventos; tu aplicación posee los valores, los permisos, la política
de validación, la navegación y la persistencia. No necesitas ARP ni un tema
personalizado.

## 1. Declarar campos y enlazar valores

Un formulario controlado sencillo necesita un catálogo, un mapa de contextos de
renderizador y un controlador que actualice el valor de la aplicación. El siguiente
es la porción de formulario automático del
[ejemplo verificado (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/src/main.ts),
ampliada a un componente mínimo para facilitar la lectura:

```ts
import { Component, computed, signal } from '@angular/core';
import {
    FormComposition,
    ThemeScope,
    type FieldValue,
    type FormDefinition,
} from '@alxarafe/aur';

@Component({
    selector: 'app-customer',
    imports: [ThemeScope, FormComposition],
    template: `
        <aur-theme-scope>
            <aur-form [definition]="definition" [contexts]="contexts()"
                (fieldChange)="name.set($event.value)" />
        </aur-theme-scope>
    `,
})
export class CustomerForm {
    readonly name = signal<FieldValue>('Initial name');
    readonly definition: FormDefinition = {
        id: 'customer',
        label: 'Customer',
        fields: [{ id: 'name', path: [{ kind: 'property', name: 'name' }], artifact: 'field.STRING' }],
    };
    readonly contexts = computed(() => ({
        name: { id: 'customer-name', label: 'Customer name', value: this.name() },
    }));
}
```

Sin disposición, AUR compone los campos admitidos usando su ubicación
predeterminada. El evento lleva el ID de catálogo del campo, la ruta tipada y el
valor escalar exacto. Reproduce el nuevo valor en el contexto actual. Dentro de un
shell con tema existente, no se necesita otro `ThemeScope`.

## 2. Elegir el modelo de edición

Utiliza un formulario controlado escalar para entradas sencillas o preferencias
inmediatas. Utiliza `DocumentSession` y `bindDocumentEditor` cuando la pantalla
necesite borradores sin pérdida, validación, colecciones indexadas por clave,
envío, aceptación autoritativa y descarte. Declara un plan de validación por
separado del catálogo de formulario y pasa el `editingIdentity` raíz con los
contextos de campo y colección. Reenvía cada intención aplicable exactamente una vez
mediante los adaptadores documentados. Consulta el
[enlace de editores (English)](../../en/forms/contracts/editor-bindings.md)
y la [validación de la aplicación (English)](../../en/forms/contracts/application-validation.md).

Una selección de acción no es una autorización de guardado. El consumidor debe
comprobar los permisos actuales, llamar a `session.submit(plan)` y gestionar el
resultado. Un envío listo sigue requiriendo validación del servidor y gestión
autoritativa. No publiques un guardado correcto solo porque se haya admitido una
función de devolución de llamada de acción.

Para un campo DECIMAL exacto, conserva los valores canónicos como cadenas (por
ejemplo, `1234.50`). Un editor localizado con región `es-ES` acepta el separador
decimal regional (por ejemplo, `1234,50`); las pruebas de navegador deben introducir
texto localizado pero comprobar valores canónicos en el estado del documento y el
envío. El idioma y la región son independientes. Consulta el
[formato regional (English)](../../en/internationalization/contracts/regional-formatting.md)
y la [validación decimal (English)](../../en/forms/contracts/decimal-validation.md).

## 3. Extender o componer manualmente

Utiliza `FormSlot` para contenido de la aplicación dentro de una disposición
declarativa, respetando su contexto `readOnly` proporcionado. Utiliza `SemanticField`
(`aur-field`) para un campo ubicado de forma independiente. Utiliza `PasswordField`
para la entrada efímera de contraseñas, fuera del estado ordinario del documento;
nunca coloques la contraseña en un borrador ni en un diagnóstico. Consulta la
[guía de páginas manuales](../composition/manual-page-composition-guide.md) y la
[guía de configuración de campos](field-configuration-guide.md).

## Ejecutar el ejemplo independiente verificado

Esta sección requiere el repositorio de trabajo. Un kit aislado para consumidores
omite el código fuente del ejemplo histórico y los informes de QA; el formulario en
línea anterior y los contratos públicos siguen disponibles sin ellos.

El [código fuente completo del consumidor (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/tree/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/) se conserva como un
pequeño ejemplo desechable de documentación/QA, no se compila en el espacio de
trabajo del runtime ni se distribuye como paquete AUR. Utiliza la fachada pública,
los archivos APF instalados y las cinco definiciones de temas oficiales sin cambios,
además de un control opcional propio de la aplicación. Sus fixtures son sintéticos.
El código fuente y los archivos de dependencias bloqueados se conservaron byte a
byte de la aceptación independiente del 16 de diciembre de 2026.

El ejecutor histórico exige deliberadamente el commit AUR limpio y verificado
exacto y un directorio de ejemplo fuera de ese checkout. Para reproducir el
resultado registrado, desde un checkout que contenga esta guía (con el commit
histórico disponible), utiliza Git, Python 3, Bash, Docker y acceso a Internet para
la configuración inicial del entorno de herramientas:

```bash
BASE=65120233950c04f35ce20d4aedcadde49473032e
REPLAY=$(mktemp -d)
cp -a docs/examples/independent-consumer "$REPLAY/consumer"
git worktree add --detach "$REPLAY/runtime" "$BASE"
(cd "$REPLAY/runtime" && python3 "$REPLAY/consumer/check.py")
```

El ejecutor histórico compila los siete paquetes originales y verifica la
procedencia del código fuente, instala esos archivos exactos usando dependencias
entre pares estrictas y el entorno de herramientas bloqueado, compila el consumidor
Angular independiente y ejercita cuatro escenarios de Chromium en configuraciones de
escritorio y móvil. No necesita Node.js ni npm en el anfitrión. Resultado histórico
esperado: ocho pruebas superadas. La evidencia permanece en el árbol de trabajo
temporal del runtime bajo
`artifacts/diagnostics/AUR-CTR-09-ACCEPTANCE-004-*`. Conserva el árbol de trabajo
hasta completar la revisión de la evidencia. Estos comandos reproducen la antigua
aceptación, no verifican el HEAD actual ni una versión publicada.

Consulta el [informe de aceptación (referencia del repositorio, English)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md) para conocer el alcance probado,
las limitaciones y la procedencia. Esta repetición histórica no acredita la
disponibilidad en el registro ni el arranque autónomo de Showcase. Para la beta
publicada, consulta [Primeros pasos](../getting-started/getting-started.md).
