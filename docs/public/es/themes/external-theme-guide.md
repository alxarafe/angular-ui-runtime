# Temas externos

Un tema independiente utiliza la API pública de `@alxarafe/ui-runtime`, sin
depender de las fachadas ni importar rutas privadas. El [contrato de paquetes
de temas (English)](../../en/themes/contracts/theme-package-v1.md) define manifiesto, compatibilidad,
licencias y evidencias de conformidad.

Un tema CSS puede exportar una definición pública:

```ts
import type { ThemeDefinition } from '@alxarafe/ui-runtime';

export const CORPORATE_THEME: ThemeDefinition = {
  id: 'corporate',
  cssClass: 'theme-corporate',
};
```

Declara el runtime como peer compatible (versión exacta `0.9.0-beta.1` para
esta beta publicada) y Angular y Default cuando utilices sus API. Exporta el CSS
públicamente y limita los estilos a la identidad del tema. Los temas estructurales
utilizan los contratos públicos de presentación. No sustituyas el estado, los
permisos ni las operaciones de negocio de la aplicación.

El consumidor declara el paquete externo directamente y registra su definición
con `provideAur({ themes: [CORPORATE_THEME] })` desde cualquiera de las fachadas.
Carga primero el CSS de Default, después el externo y finalmente el de la aplicación.
Selecciona el tema registrado con `ThemeService.activate('corporate')`. La instalación del paquete no configura automáticamente
el registro, los estilos ni la selección del tema. Incorporar paquetes compilados desconocidos requiere
recompilar la aplicación.

Valida con paquetes públicos instalados, peers estrictos, ambas fachadas y los
contratos de teclado y accesibilidad. Compilar no acredita conformidad.

## Presentación propia del consumidor

Los tokens `--aur-*` son personalizaciones opcionales, no una paleta resuelta.
Los componentes propios deben resolver conjuntamente texto y fondo mediante las
alternativas documentadas. Consulta los
[ejemplos de tokens (English)](../../en/themes/contracts/design-tokens.md#consumer-owned-components).
Revisa visualmente todos los temas admitidos, incluido Alto contraste, sin
utilizar propiedades privadas ni modificar los temas oficiales.
