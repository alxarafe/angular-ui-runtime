# Angular UI Runtime (AUR): guía rápida

**Angular UI Runtime (AUR)** es una biblioteca reutilizable de interfaz de usuario para Angular. Es independiente del backend, la base de datos y la aplicación que la utilice. Incluye resolución de temas, composición de formularios y rejillas, gestión inmutable de cambios y validación local de datos.

La distribución técnica se realiza mediante paquetes **Angular Package Format (APF)**. El motor y cada tema son paquetes separados. Una aplicación decide cuáles instalar, qué componentes utilizar y cómo conectar los datos y servicios propios.

> **Estado actual:** los ocho paquetes declaran `0.9.0-beta.1`. Son candidatos a publicación pública en npm, todavía no publicados ni aceptados definitivamente. No es una versión 1.0.

## Requisitos para compilar AUR

- Git, Bash y Docker Engine en funcionamiento.
- Conexión a Internet para descargar imágenes y dependencias durante la primera ejecución.
- No hace falta instalar Node.js, npm ni Angular CLI en el equipo que compila AUR: los scripts los ejecutan en contenedores efímeros.

Las aplicaciones consumidoras deben utilizar Angular 22 y un entorno de compilación compatible.

Consulta la [guía del entorno consumidor](../consumer-toolchain.md) para las
configuraciones verificadas, la reproducción mediante el fichero de bloqueo y
las soluciones condicionales a conflictos de dependencias. Los valores DECIMAL
canónicos son cadenas (por ejemplo, `1234.50`); con locale `es-ES`, la entrada
regional utiliza `1234,50`. No confundas el idioma con la configuración regional.

## Compilar y probar

Desde la raíz del repositorio AUR:

```bash
./bin/test       # Pruebas unitarias y de contratos
./bin/check      # Comprobación completa: compilación, paquetes, consumidor y Chromium
./bin/pack       # Generación de los ocho paquetes .tgz, incluidas ambas fachadas
./bin/testbed    # Vista de pruebas en http://127.0.0.1:4173
```

El visor se detiene con Ctrl+C. Es un entorno de pruebas de la biblioteca, no una aplicación distribuida. Los paquetes generados se guardan en `artifacts/`; no se publican automáticamente.

## Instalarla en una aplicación Angular

La distribución normal es `@alxarafe/aur`. Solo tras confirmar su publicación:

```bash
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

La fachada estándar instala los cinco temas oficiales. Para instalar solo Default, utiliza `@alxarafe/aur-minimal@0.9.0-beta.1`, con sus propias exportaciones públicas y `theme.css`.

Antes de publicar, copiar los ocho archivos de una misma compilación verificada a un directorio `vendor/aur/` vacío e instalarlos juntos:

```bash
npm install --strict-peer-deps ./vendor/aur/*.tgz
```

Para la instalación mínima local, instala explícitamente solo los archivos de `aur-minimal`, runtime y Default. Ambas fachadas utilizan `provideAur()` y la ruta `theme.css` de la fachada elegida (`@alxarafe/aur/theme.css` o `@alxarafe/aur-minimal/theme.css`). Consulta la [guía de inicio en inglés](../getting-started.md) para esta configuración. La ruta avanzada descrita a continuación utiliza directamente el motor y Default. Copiar estos dos paquetes:

```text
alxarafe-ui-runtime-0.9.0-beta.1.tgz
alxarafe-ui-theme-default-0.9.0-beta.1.tgz
```

En la raíz de la aplicación Angular 22, utilizando su entorno habitual de npm:

```bash
npm install --strict-peer-deps \
  ./vendor/aur/alxarafe-ui-runtime-0.9.0-beta.1.tgz \
  ./vendor/aur/alxarafe-ui-theme-default-0.9.0-beta.1.tgz
```

No es necesario instalar el tema visual suministrado si la aplicación aporta otra implementación completa y compatible del tema `default`. Los temas adicionales se instalan mediante sus `.tgz` correspondientes; no se activan automáticamente.

## Configurar el tema

```ts
import { ApplicationConfig } from '@angular/core';
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

export const appConfig: ApplicationConfig = {
    providers: [...provideThemeRuntime([DEFAULT_THEME])],
};
```

Importar una sola vez la hoja de estilo en los estilos globales de la aplicación:

```css
@import '@alxarafe/ui-theme-default/theme.css';
```

Para añadir el tema de alto contraste, instalar `@alxarafe/ui-theme-high-contrast`, importar `HIGH_CONTRAST_THEME`, registrarlo junto con `DEFAULT_THEME` y cargar su `theme.css` después del CSS de `default`.

El registro de temas **no crea automáticamente una pantalla**. La aplicación debe utilizar los componentes y salidas públicas de AUR y suministrar su propio contenido, estado y eventos. La selección de temas se realiza mediante `ThemeService`.

## Qué hace AUR y qué no hace

AUR proporciona componentes, composición visual, edición inmutable y validación local para los once tipos semánticos publicados. No proporciona servicios HTTP, autenticación, autorización, enrutamiento, persistencia ni reglas de negocio. El guardado con reconciliación de respuestas, la protección completa de navegación y el sistema definitivo de menús tipados están pendientes de completar.

Una validación local satisfactoria **no confirma** que el servidor haya aceptado los datos. Las comprobaciones diferidas siguen pendientes hasta que las resuelva la aplicación.

Para más detalles, consultar la documentación principal en inglés: [Getting started](../getting-started.md) y [Public API overview](../api-overview.md).

La [arquitectura de presentación de temas](../architecture/theme-presentation.md),
redactada en inglés, consolida las decisiones aprobadas, los límites implementados
y la hoja de ruta. Distingue la distribución normal mediante `@alxarafe/aur` y
`provideAur()` de la composición avanzada mostrada aquí; no presenta los futuros
puntos de extensión ni los rediseños visuales como capacidades ya disponibles.

## Licencia

Apache-2.0. Consultar los archivos `LICENSE` y `NOTICE` de la distribución.


## Páginas manuales y especialización de temas

`ThemeScope` permite componer contenido propio con el tema activo sin montar
la estructura completa de una aplicación. `SemanticField` (`aur-field`) utiliza
el mismo motor de campos que los formularios declarativos. `PasswordField`
(`aur-password-field`) consume y limpia la contraseña expresamente, sin
incorporarla a los valores del documento. Consulta el [manual de composición
manual y mixta](../manual-page-composition-guide.md) y la [guía de especialización
por familia, tipo, instancia y ámbito](../presentation-specialization-guide.md).
Los ejemplos de autenticación son exclusivamente demostraciones de composición;
AUR no proporciona un servicio de autenticación.

## Contenedores externos de navegación

Una presentación de shell puede importar `AurNavigationContainer` desde
`@alxarafe/ui-runtime` y conservar el menú heredado. La directiva recibe el
estado de apertura mediante `aurNavigationContainer`, el botón de apertura
mediante `aurNavigationToggle` y emite `aurNavigationDismissed` con el motivo
`outside`, `terminal` o `escape`. La presentación conserva la responsabilidad
de actualizar el estado, la visibilidad y los atributos accesibles.

`aurNavigationPolicy` permite especializar el cierre exterior y por activación
terminal. La precedencia es: declaración explícita, tema activo, tema base,
Default técnico y valores del runtime para navegación transitoria. Escape no
es una opción desactivable de esa política. La recuperación del foco requiere
que el cierre se haya producido y que otro elemento no haya adquirido el foco.
El registro se libera al destruir la directiva.

La asociación actual se basa en la ascendencia física del DOM; no cubre portales
ni superficies separadas. No sustituye el contrato de navegación permanente.
Consulta el [contrato y ejemplo de contenedores externos](../contracts/theme-interaction-policies.md#external-transient-navigation-containers).

## Modo de interacción de las presentaciones de menú

`MenuPresentationType` admite la declaración estática opcional
`defaultInteractionModes`, un mapa parcial de tipos de menú a modos de
interacción. El modo recibido explícitamente por el outlet prevalece sobre
el valor predeterminado de la presentación. Las propiedades de política se
resuelven por separado y los ámbitos raíz explícitos conservan su propio modo.
Vintage HAL NR/1 declara `primary`, `secondary` y `account` como transitorios;
el consumidor puede indicar `permanent` cuando corresponda. Las pruebas
dirigidas de escritorio acreditan el desplegable principal, no cada ubicación
secundaria o de cuenta de forma independiente.

En los outlets controlados, `closeOnOutsideInteraction` permite el cierre por
pulsación exterior y por traslado del foco a un nodo identificable fuera del
outlet y de las raíces de interacción de la presentación. Un `relatedTarget`
nulo o que no sea un nodo no solicita el cierre por este mecanismo. Esta
ampliación no modifica el contrato de `AurNavigationContainer` ni garantiza
el cierre al perder el foco de la ventana.
Consulta el [contrato de interacción](../contracts/theme-interaction-policies.md#presentation-default-interaction-mode).

## Navegación independiente sin elementos

`aur-theme-navigation` no instancia una presentación de navegación cuando
`items` está vacío, con o sin `interactionMode` explícito. El host del outlet
permanece disponible. Al recuperar elementos, se monta la presentación
correspondiente con las entradas y los eventos actuales. No se garantiza la
conservación del estado local de la presentación entre ambos montajes.
La navegación proyectada fuera de este outlet no se modifica.

La etiqueta de navegación convencional controlada, tanto independiente como
en el shell, utiliza la traducción `aur.theme.default.navigation` y sigue el
idioma activo. Esta regla de elementos vacíos no se generaliza a todos los
menús tipados. Consulta el [contrato de interacción](../contracts/theme-interaction-policies.md#empty-standalone-navigation).

## Protección de documentos y presentación propia

Usa `DocumentSession.requestDiscard` y `NavigationProtection.requestLeave` para
la confirmación de descarte y la navegación controlada por la aplicación.
`protectBeforeUnload(session, window)` requiere el destino explícito en el
navegador; omitirlo es seguro en SSR, pero no instala el listener. Ejecuta la
función de limpieza al destruir el propietario.

Para componentes propios, los tokens `--aur-*` son opcionales. Consulta los
[ejemplos de resolución de tokens](../contracts/design-tokens.md#consumer-owned-components)
y revisa visualmente texto y fondo en todos los temas admitidos.
