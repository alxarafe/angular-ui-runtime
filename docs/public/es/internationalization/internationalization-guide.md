# Guía de internacionalización del consumidor

AUR-I18N-006 consolida la API pública existente. El inglés y el español son los
idiomas oficiales. Otros idiomas pertenecen a los consumidores; el francés que
aparece a continuación es un ejemplo parcial de QA, no un catálogo distribuido.
Empieza por el [contrato de internacionalización (English)](../../en/internationalization/contracts/internationalization.md)
para las reglas de admisión, precedencia y respaldo, y por el
[formato regional (English)](../../en/internationalization/contracts/regional-formatting.md)
para las políticas de exactitud y temporales.

## Configurar idioma y región

Importa `provideAurI18n`, `AurI18n` y `AurFormatter` desde
`@alxarafe/ui-runtime`. Añade `...provideAurI18n({ language: 'es', locale: 'en-GB' })`
a los proveedores de la aplicación. Sin configuración, los valores predeterminados
son `en` y `en-GB`. Llama a `setLanguage('en')` para cambiar los mensajes y, de
forma independiente, a `setLocale('es-ES')` para cambiar la presentación regional.
Las combinaciones inglés/es-ES, español/en-GB, francés/fr-FR e inglés/hi-IN son
compatibles; ningún método de configuración cambia el otro.

## Añadir idiomas, extensiones y sobrescrituras

Suministra `catalogs` en las opciones del proveedor para el registro inicial, o
llama a `registerCatalog(catalog)` después del arranque. `updateCatalog` sustituye
por completo un registro existente. Un catálogo mínimo propiedad del consumidor es:

```ts
import type { AurCatalog } from '@alxarafe/ui-runtime';

const french: AurCatalog = {
    id: 'consumer.fr',
    namespace: 'consumer',
    language: 'fr',
    messages: {
        label: 'Commande {name}',
        selected: { one: '{count} commande', other: '{count} commandes' },
    },
};
```

Esta forma se compila y se prueba en `apps/testbed/src/external-i18n.ts` con el
APF instalado. El registro inicial en francés y los operandos de plural cero/dos
también se verifican en `tests/i18n.test.mjs`. Resuelve `consumer.label` con
parámetros con nombre y `consumer.selected` con un `count` numérico. Los parámetros
se interpolan una sola vez; incluir un identificador de mensaje en un parámetro no
lo traduce de forma recursiva. Este es un contrato reducido de parámetros con
nombre y plurales cardinales, no ICU MessageFormat.

Los catálogos parciales recurren por clave al inglés. Las extensiones deben poseer
espacios de nombres e identificadores de registro propios. Para sobrescribir una
clave local solapada, proporciona una `priority` de entero seguro superior y enumera
esa clave explícitamente en `overrides`. Las colisiones con la misma prioridad
fallan. El orden de registro no decide el ganador. Un registro fallido no publica
ninguna clave. La prueba en francés sobrescribe el texto de su acción y añade un
espacio de nombres `extension` independiente. La prueba de navegador del APF también
registra `aur.grid.next` como "Page suivante" en un catálogo parcial `aur` en
francés propiedad del consumidor; el texto de la página anterior sigue recurriendo
al inglés. Esto sucede después de instalar el paquete, sin recompilar AUR. Utiliza
la misma API de registro para otras claves `aur`.

## Cargar catálogos de forma asíncrona

Mantén el transporte fuera de AUR: espera una promesa propiedad del consumidor,
valida mediante `registerCatalog` y gestiona el rechazo en la interfaz del
consumidor. Las señales de mensajes existentes se actualizan cuando el registro
finaliza correctamente. Seleccionar francés antes de que termine la solicitud muestra
los respaldos en inglés; un fallo deja esos respaldos intactos.

Captura el idioma solicitado en la solicitud/catálogo, en lugar de leer el idioma
actual cuando se completa la solicitud. Registrar una respuesta antigua no debe
llamar a `setLanguage`: la última selección del usuario sigue siendo la autoritativa.
Deduplica los identificadores de registro, cachea las solicitudes correctas e
implementa la cancelación/reintento en el consumidor. El registro es atómico por
catálogo, no entre varios catálogos. La prueba diferida del APF resuelve o rechaza
explícitamente una promesa y ejercita una respuesta en francés que llega después de
seleccionar español e inglés, sin servicios de red ni esperas dependientes del
tiempo.

## Etiquetas del consumidor y sistemas externos de traducción

Trata el sistema externo como la única fuente del idioma. Un `effect` de Angular
puede leer su señal de idioma y llamar a `i18n.setLanguage(sourceLanguage())`.
Para las API observables, suscríbete una vez y cancela la suscripción al destruir.
Configura la región desde una preferencia independiente. Evita una suscripción
recíproca que escriba los cambios de idioma de AUR de vuelta en la fuente externa.
La prueba compilada demuestra este puente unidireccional y cuenta las escrituras
para detectar bucles de sincronización.

ngx-translate o Transloco pueden aportar conceptualmente esa señal o flujo de
origen; el adaptador del consumidor asigna sus notificaciones de idioma a
`setLanguage` y sus etiquetas traducidas a las entradas de AUR. Ninguna de las dos
bibliotecas es necesaria ni está instalada. Esto verifica el límite del adaptador,
no una certificación de ninguna biblioteca de terceros.

Las etiquetas, los elementos de menú, las acciones, la ayuda, el texto proyectado y
los valores de visualización personalizados son cadenas finales del consumidor.
Recalcula sus objetos/cadenas de entrada cuando cambie el sistema externo; no utilices
el idioma como clave de vista. La prueba traduce su propia etiqueta, menú y acción de
forma simultánea con la presentación de AUR. Nunca envíes una cadena ya resuelta a
una segunda pasada de traducción.

## Validación, mensajes y mensajes externos

Mantén estables los resultados de validación y las instantáneas de enlace ante los
cambios de idioma. Renderiza sus alternativas semánticas como se describe en el
[contrato de validación/feedback (English)](../../en/internationalization/contracts/internationalization.md#semantic-validation-and-feedback-aur-i18n-004).
No vuelvas a ejecutar los validadores ni enlaces la sesión porque haya cambiado el
idioma.

Los mensajes externos son literales salvo que el productor suministre
`messageDescriptor`. `i18n.feedback({ message: 'aur.i18n.greeting' })` conserva ese
literal exacto. Un descriptor explícito opta por la resolución semántica, incluidos
parámetros con nombre, plurales y respaldo. Mantén junto a él el `message` en inglés
por compatibilidad. No renderices a la vez las alternativas semántica y heredada.
Los códigos son valores de clasificación, no identificadores de traducción.

## Componentes regionales y personalizados

Utiliza `AurFormatter.value` para la presentación reactiva y exacta de INTEGER,
DECIMAL, moneda, porcentaje, DATE, TIME y DATETIME, o `AurFormattedValue` en
plantillas. La moneda explícita, la semántica de entrada del porcentaje y la política
de zona de DATETIME son obligatorias. Utiliza `formatAurValue` fuera de Angular con
una región explícita. El texto personalizado del consumidor puede suministrarse
mediante `displayValues` de la tabla, incluida una cadena vacía intencionada.
Nunca analices esta presentación para volver a convertirla en valores de editor o
documento.

Un renderizador externo puede inyectar `AurI18n` y `AurFormatter`, registrar su
propio espacio de nombres y conservar las señales devueltas por `message` y `value`.
La prueba del APF mantiene montados la extensión y su DOM mientras cambian su
catálogo y su región. Utiliza únicamente exportaciones del paquete; no importes
código fuente del repositorio. El escenario regional combina un formulario, un
DocumentSession/borrador sin procesar con cambios pendientes, validación, una tabla
seleccionada/paginada y un guardado pendiente. Las escenas existentes de
menú/feedback cubren sus contratos de interacción más ricos sin crear otra aplicación.
Conserva los contratos existentes de
[composición de formularios (English)](../../en/forms/contracts/form-composition.md),
[enlace de editores (English)](../../en/forms/contracts/editor-bindings.md) y
[composición de tablas (English)](../../en/composition/contracts/grid-composition.md) al adaptar etiquetas.
Los temas externos siguen la
[integración de paquetes de temas (English)](../../en/themes/contracts/theme-package-v1.md#internationalization);
los productores semánticos conservan los contratos de
[validación de documentos (English)](../../en/forms/contracts/document-validation.md)
y [validación escalar (English)](../../en/forms/contracts/scalar-validation.md).

## Aislamiento y limitaciones

Configura `provideAurI18n` en cada límite de aplicación o inyector hijo independiente.
Sin proveedores locales, los hijos heredan la instancia del padre. La prueba incluye
un hijo español/en-GB configurado de forma independiente; los cambios de catálogo e
idioma en su padre no le afectan. Las pruebas unitarias también cubren raíces
independientes. Destruye los efectos/suscripciones del consumidor con su propietario.

Los consumidores poseen `lang`/`dir` del documento, la persistencia, el orden de las
solicitudes, las traducciones, los nombres accesibles de etiquetas personalizadas,
las fuentes y los errores remotos. AUR no suministra cargador HTTP, detección
automática, análisis regional de entradas, traducción arbitraria de excepciones,
conversión de monedas ni idiomas oficiales adicionales. Los controles/diálogos
propios del navegador y la puntuación de Intl/ICU, los datos de región y el historial
de zonas son responsabilidad del anfitrión. El formato exacto no admitido recurre a
cadenas canónicas; consulta el contrato regional para los límites de recursos y los
requisitos de capacidad.
