# Angular UI Runtime (AUR): guía de inicio

Esta guía corresponde a la primera beta pública, **0.9.0-beta.1**, disponible en npm. La API puede cambiar antes de la 1.0. No necesitas compilar AUR desde el código fuente para utilizarlo en tu aplicación.

## Requisitos

Utiliza una aplicación Angular 22 con un entorno Node/npm y un compilador compatibles.
Consulta la [guía del entorno consumidor](consumer-toolchain.md).
Docker es un requisito para compilar el propio AUR, no para consumir sus paquetes publicados.

## Instalar AUR en una aplicación Angular

La distribución habitual se realiza mediante la fachada en formato Angular Package Format (APF) desde npm:

```sh
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

Esto instala la fachada mínima, el motor y los cinco temas oficiales.
Para utilizar solo Default, instala en su lugar `@alxarafe/aur-minimal@0.9.0-beta.1`.
Utiliza la fachada elegida como punto de importación de `provideAur` y de las APIs del motor.
Configura `providers: [provideAur()]`. Carga su `theme.css` una sola vez en los
estilos globales. El orden explícito del CSS es: Default (fachada o exportación
original), temas adicionales y CSS del consumidor.

No se necesita ninguna personalización ni token. La instalación no registra
proveedores, no renderiza componentes, no activa temas ni modifica la
configuración Angular de la aplicación.
Para utilizar temas adicionales, configura `provideAur({ themes: [CYBERPUNK_THEME] })`,
importando el tema desde la fachada estándar o, si utilizas la mínima, desde
su paquete público instalado directamente. Un tema exclusivamente CSS solo
requiere id/cssClass. Realiza una sola llamada por `EnvironmentInjector`;
las configuraciones de los inyectores padre e hijo son independientes.
No configures también `provideThemeRuntime` en ese inyector.

El [contrato de distribución (English)](../../en/getting-started/contracts/aur-distribution.md)
documenta las dependencias entre pares exactas, las reexportaciones públicas,
los controles opcionales, las reglas de ámbito y conflicto y la matriz real de
aceptación en el registro npm.
Las instalaciones admitidas con npm 11 y resolución estricta de dependencias
entre pares también resuelven el motor y Default al instalar directamente
uno de los temas oficiales adicionales. Esto no es una garantía para pnpm/Yarn.
En el momento de la publicación de la beta pública se verificó que ambas
etiquetas, `beta` y `latest`, apuntaban a `0.9.0-beta.1`.
Utiliza la versión exacta para una instalación reproducible; ninguna de las
etiquetas implica estabilidad para producción.

Para evaluar archivos de distribución locales, copia los ocho archivos
verificados de una misma compilación a un directorio `vendor/aur/` vacío
e instálalos juntos para obtener la distribución estándar:

```bash
npm install --strict-peer-deps ./vendor/aur/*.tgz
```

Para la instalación mínima, instala explícitamente solo los archivos de
`aur-minimal`, el motor y Default. Para una instalación local aislada, proporciona
el conjunto completo de dependencias necesarias de una misma distribución.
La siguiente ruta explícita del motor y Default está destinada a consumidores avanzados.

Para esta ruta, copia los archivos verificados del motor y Default en el
directorio local `vendor/aur/`.

Desde la raíz de la **aplicación**, utilizando su entorno Node/npm elegido:

```bash
npm install --strict-peer-deps \
  ./vendor/aur/alxarafe-ui-runtime-0.9.0-beta.1.tgz \
  ./vendor/aur/alxarafe-ui-theme-default-0.9.0-beta.1.tgz
```

Instala los temas opcionales deseados como archivos adicionales en la misma
aplicación. No utilices `--force` ni `--legacy-peer-deps` para eludir incompatibilidades
de dependencias entre Angular y el motor. Registra el fichero de bloqueo
de la aplicación en Git según su propia política de dependencias.
La regla del repositorio de utilizar exclusivamente Docker rige la
**compilación de AUR**, no el entorno que elija un consumidor independiente.

Si prefieres otra implementación completa del tema `default`, puedes instalar
el motor sin el tema visual suministrado, siempre que tu tema cumpla el
contrato público de artefactos.

## Configurar la fachada estándar

```ts
import { ApplicationConfig } from '@angular/core';
import { provideAur, HIGH_CONTRAST_THEME } from '@alxarafe/aur';

export const appConfig: ApplicationConfig = {
    providers: [provideAur({ themes: [HIGH_CONTRAST_THEME] })],
};
```

```css
@import '@alxarafe/aur/theme.css';
@import '@alxarafe/aur/high-contrast.css';
```

Activa `high-contrast` mediante el servicio público `ThemeService`. Para usar solo
Default, utiliza `provideAur()` y el `theme.css` de la fachada elegida.
No combines la fachada con el proveedor avanzado siguiente en el mismo inyector.

## Configuración avanzada: registrar temas

En la configuración Angular de la aplicación:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

export const appConfig: ApplicationConfig = {
    providers: [...provideThemeRuntime([DEFAULT_THEME])],
};
```

Para incorporar un tema adicional:

```ts
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';
import { HIGH_CONTRAST_THEME } from '@alxarafe/ui-theme-high-contrast';

const themeProviders = provideThemeRuntime([
    DEFAULT_THEME,
    HIGH_CONTRAST_THEME,
]);
// Add ...themeProviders to your ApplicationConfig.providers array.
```

Carga el CSS de Default una sola vez, antes del CSS de cualquier tema opcional.
Por ejemplo, en el fichero global `styles.css`:

```css
@import '@alxarafe/ui-theme-default/theme.css';
@import '@alxarafe/ui-theme-high-contrast/theme.css';
```

Los estilos se incluyen en la compilación de tu aplicación; instalar o
registrar un tema no incorpora automáticamente su CSS. Los componentes
opcionales del tema se resuelven mediante el tema activo y, como respaldo,
`default`. Activar un tema requiere código de la aplicación:

```ts
import { inject } from '@angular/core';
import { ThemeService } from '@alxarafe/ui-runtime';

const themeService = inject(ThemeService); // Use inside an Angular injection context.
themeService.activate('high-contrast');
```

`activate()` devuelve `false` y restaura `default` cuando el identificador es
desconocido. La propiedad `current` es una señal de Angular de solo lectura.
El registro no renderiza la interfaz: la aplicación debe instanciar los outlets
y componentes públicos de AUR y conectarlos a sus entradas, eventos y datos
de vista.
Consulta el [resumen de la API (English)](../../en/reference/api-overview.md)
para conocer los componentes públicos disponibles y los límites de integración.
Para los enlaces concretos de cada outlet, utiliza las declaraciones públicas
de Angular/TypeScript del paquete instalado.

Para CSS exclusivo del consumidor, definiciones mínimas de temas CSS y
especializaciones de un único componente, consulta la
[configuración mínima y resolución progresiva (English)](../../en/themes/contracts/theme-composition-v1.md#minimal-configuration-and-progressive-resolution-aur-theme-base-001).
No se necesita configuración adicional de presentación más allá de la instalación
habitual descrita anteriormente. La
[arquitectura de presentación de temas (English)](../../en/themes/theme-presentation.md)
distingue estos niveles de personalización implementados de los futuros
puertos de edición, composición e iconos.

## Componer una pantalla

Empieza por la [guía rápida de formularios (English)](../../en/forms/form-quickstart.md)
y la [guía de configuración de campos (English)](../../en/forms/field-configuration-guide.md).
Utiliza los contratos semánticos existentes en lugar de crear sustitutos
con HTML o CSS a medida.

`ThemeScope` permite que contenido propio de la aplicación utilice el tema
activo sin montar toda la estructura de la aplicación. `SemanticField`
(`aur-field`) utiliza el mismo motor de campos que los formularios declarativos.
`PasswordField` (`aur-password-field`) consume y limpia expresamente las
contraseñas sin incorporarlas a los valores del documento.
Consulta la [guía de composición manual y mixta (English)](../../en/composition/manual-page-composition-guide.md)
y la [guía de especialización de presentación (English)](../../en/themes/presentation-specialization-guide.md).
Los ejemplos de inicio de sesión demuestran la composición, no un servicio
de autenticación.

Para la navegación, consulta el [contrato de menús (English)](../../en/navigation/contracts/menus.md)
y estos contratos específicos de interacción antes de implementar una
estructura de aplicación o una presentación de menús propia:

- [Contenedores externos de navegación transitoria (English)](../../en/themes/contracts/theme-interaction-policies.md#external-transient-navigation-containers): `AurNavigationContainer` coordina el cierre de un contenedor transitorio; la presentación controla el estado de apertura, la visibilidad y la accesibilidad. Se requiere ascendencia física en el DOM; no se cubren portales separados ni navegación permanente.
- [Modo de interacción predeterminado de la presentación (English)](../../en/themes/contracts/theme-interaction-policies.md#presentation-default-interaction-mode) y [salida del foco de un menú controlado (English)](../../en/themes/contracts/theme-interaction-policies.md#focus-leaving-a-controlled-menu): prevalecen los modos explícitos; el tratamiento del foco exterior tiene un ámbito definido y no garantiza el cierre general al perder el foco de la ventana.
- [Navegación independiente sin elementos (English)](../../en/themes/contracts/theme-interaction-policies.md#empty-standalone-navigation): una entrada `items` vacía desmonta la presentación de navegación, no el host del outlet. No se garantiza que el estado local de la presentación sobreviva al montaje posterior.

Para probar AUR sin desarrollar una aplicación, consulta [Prueba AUR en el README](../../../../README_es.md#prueba-aur), incluido el consumidor independiente Showcase.

## Entender los límites de integración

La biblioteca proporciona utilidades reutilizables de presentación, edición y
validación local. Las aplicaciones aportan:

- Definiciones de datos y su correspondencia con los controles, incluido el tratamiento de la ausencia, los valores nulos y la edición sin procesar.
- Permisos efectivos, acciones contextuales, enrutamiento y políticas de navegación.
- Transporte HTTP/API, autenticación, persistencia, transacciones y reglas de concurrencia.
- Validación del lado del servidor y correspondencia de los errores del backend con la interfaz.
- Conexión de `DocumentSession` al envío y lectura posterior gestionados por la aplicación, y correspondencia de los datos aceptados con claves estables de interfaz; consulta el [contrato del ciclo de guardado (English)](../../en/forms/contracts/document-state.md#operational-save-lifecycle-aur-state-save-001). La confirmación antes de descartar cambios y la protección de navegación están disponibles mediante `DocumentSession.requestDiscard` y `NavigationProtection.requestLeave`; la aplicación controla el diálogo de confirmación y los adaptadores de navegación.

No interpretes `validateField()` ni `validateDocument()` como autorización del
servidor o confirmación de persistencia. Un resultado `pending` aún requiere
validación diferida del servidor; una validación local satisfactoria no
permite afirmar que el guardado haya tenido éxito.

Para proteger el documento al abandonar la página, llama a
`protectBeforeUnload(session, window)` en un ciclo de vida bajo control del
navegador y ejecuta la función de limpieza devuelta al destruir el propietario.
Omitir el destino es seguro en SSR, pero no instala ningún listener en el
navegador. Consulta el [contrato de protección del documento (English)](../../en/forms/contracts/document-state.md).

Para el marcado propio de la aplicación, sigue los
[ejemplos de resolución de tokens (English)](../../en/themes/contracts/design-tokens.md#consumer-owned-components).
No presupongas que los temas oficiales proporcionan valores para las
propiedades opcionales `--aur-*`.

## Solución de problemas

| Síntoma | Comprobación |
| --- | --- |
| Conflicto de dependencias entre pares | Versión mayor de Angular, versiones del motor y temas, y dependencia exacta del motor requerida por los archivos de temas |
| `Cannot find module '@alxarafe/ui-runtime'` | Instala la distribución seleccionada en la aplicación Angular **consumidora** e importa desde su punto de entrada público |
| Se utiliza un tema de respaldo inesperadamente | Comprueba que el tema opcional esté registrado y su identidad sea correcta; los identificadores desconocidos restauran `default` |
| El marcado del tema aparece sin estilos | Añade el CSS exportado por el tema a los estilos globales, primero el de Default |
| Las pruebas se superan, pero el resultado visual es deficiente | Las comprobaciones de navegador no sustituyen la revisión de capturas y disposición en anchuras de escritorio y móvil |

Para detalles técnicos, consulta el [resumen de la API (English)](../../en/reference/api-overview.md)
y las declaraciones públicas distribuidas en el paquete APF instalado.

Consulta la [guía de internacionalización del consumidor (English)](../../en/internationalization/internationalization-guide.md)
para la integración externa, idiomas adicionales y catálogos asíncronos.

Para más directrices, consulta la [guía de integración con IA](ai-integration.md)
y el [índice de documentación pública](../../README.md).
