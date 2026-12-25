# Angular UI Runtime (AUR)

[![npm beta](https://img.shields.io/npm/v/@alxarafe/aur/beta)](https://www.npmjs.com/package/@alxarafe/aur)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031)](packages/aur/package.json)
[![Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

[English](README.md)

**Una aplicación. Múltiples identidades.**

AUR es un motor declarativo de interfaces de usuario para aplicaciones empresariales desarrolladas con Angular, especialmente adecuado para productos SaaS multimarca, soluciones de marca blanca (white label) y ediciones para distribuidores (resellers). Describe una vez tus formularios, tablas, páginas, navegación y acciones, conéctalos con los datos y comandos de tu aplicación y deja que AUR gestione su presentación, edición, validación local y comportamiento de interacción.

AUR separa la funcionalidad de negocio de la identidad visual. La misma aplicación puede ofrecer distintas experiencias visuales y marcas —mediante temas oficiales o externos— sin duplicar sus formularios, validaciones ni flujos de trabajo. El idioma y los formatos regionales también pueden cambiar en tiempo de ejecución. Tu aplicación mantiene el control de los datos, las reglas de negocio, los permisos, las rutas y la persistencia; AUR no requiere un backend concreto.

**Estado:** primera beta pública `0.9.0-beta.1` para Angular 22. Los ocho paquetes están disponibles en npm para evaluación, integración y aportación de comentarios. La API puede evolucionar antes de la 1.0; todavía no se garantiza la estabilidad necesaria para producción.

[Probar Showcase](https://github.com/alxarafe/aur-showcase) · [Guía de inicio](docs/public/es/getting-started/getting-started.md) · [Documentación pública](docs/public/README.md)

## Una aplicación, múltiples identidades

Las mismas pantallas del entorno de pruebas de AUR con los cinco temas oficiales:

| Default | Alternative |
| --- | --- |
| <img src="tests/visual-references/official-themes/desktop/default/viewport.png" alt="Tema Default en el entorno de pruebas de AUR" width="400"> | <img src="tests/visual-references/official-themes/desktop/alternative/viewport.png" alt="Tema Alternative en el entorno de pruebas de AUR" width="400"> |
| **Default** — tema empresarial claro y alternativa técnica de respaldo. | **Alternative** — variante oscura de Default. |
| **Cyberpunk** | **Vintage HAL NR/1** |
| <img src="tests/visual-references/official-themes/desktop/cyberpunk/viewport.png" alt="Tema Cyberpunk en el entorno de pruebas de AUR" width="400"> | <img src="tests/visual-references/official-themes/desktop/vintage/viewport.png" alt="Tema Vintage HAL NR/1 en el entorno de pruebas de AUR" width="400"> |
| **Cyberpunk** — presentación de neón que especializa la estructura, la navegación y los paneles. | **Vintage HAL NR/1** — presentación de escritorio clásica con su propia estructura, navegación y menús. |
| **High Contrast** | **Temas externos** |
| <img src="tests/visual-references/official-themes/desktop/high-contrast/viewport.png" alt="Tema High Contrast en el entorno de pruebas de AUR" width="400"> | Crea tu propia identidad visual mediante los contratos públicos de paquetes de temas. [Crear un tema](#crear-un-tema). |
| **High Contrast** — paleta negro/amarillo, bordes e indicadores de foco reforzados y tamaño de texto ampliado respecto al tamaño raíz. | |

Las capturas reales del entorno de pruebas de AUR muestran las diferencias de presentación entre temas. Consulta la [arquitectura de temas](docs/public/es/themes/theme-presentation.md).

## ¿Por qué AUR?

- **Construye la funcionalidad de negocio una sola vez.** Los contratos semánticos mantienen formularios, listas, navegación, acciones y validación independientes de una única implementación visual.
- **Haz de la marca y la presentación una elección.** Los temas oficiales y externos pueden implementar presentaciones distintas mediante contratos públicos. Cambia la identidad visual dentro de los límites documentados sin bifurcar la lógica de la aplicación.
- **Mantén claros los límites de la arquitectura.** Tu aplicación controla los datos, las reglas de negocio, los permisos, las rutas y la persistencia. AUR gestiona la semántica y el comportamiento reutilizable de la interfaz; los temas definen su presentación.
- **Compón de forma declarativa.** Describe pantallas a partir de componentes semánticos y contenido propio de la aplicación, en lugar de reconstruir controles y reglas de interacción para cada producto o marca.
- **Extiende mediante contratos públicos.** Utiliza roles documentados, tokens de diseño, iconos semánticos y especialización de presentación en lugar de depender del DOM privado o de los selectores de otro tema.
- **Conserva la fidelidad de los datos.** Los valores canónicos, incluidos enteros grandes y decimales exactos, permanecen sin pérdida al aplicar el formato regional. El idioma y la configuración regional se eligen de forma independiente.

## Dónde encaja AUR

- **Productos multimarca y de marca blanca:** ofrece las mismas capacidades de negocio con distintas identidades visuales sin mantener bifurcaciones de formularios y flujos de trabajo.
- **Aplicaciones SaaS empresariales:** comparte la lógica de producto mientras evoluciona la presentación, incluidos temas oscuros, de alto contraste o especializados.
- **Ediciones para distribuidores y revendedores:** empaqueta un aspecto diferenciado sin copiar pantallas ni reimplementar la validación y las reglas de interacción.
- **Suites ERP, CRM y de back office:** describe pantallas y acciones de negocio reutilizables una sola vez en todos los módulos y conserva un comportamiento semántico coherente.
- **Modernización de aplicaciones Angular existentes:** adopta los contratos semánticos públicos de forma incremental sin perder la propiedad de los datos, los permisos y las rutas.

AUR es una infraestructura de interfaces de usuario; no proporciona facturación, autorización, persistencia ni un backend completo.

## Principios de integración

Utiliza los contratos públicos y los componentes semánticos existentes para mantener las definiciones de interfaz independientes del tema. El contenido propio de la aplicación puede integrarse mediante los mecanismos documentados de proyección, roles y tokens.

Consulta la [API pública y sus límites (English)](docs/public/en/reference/api-overview.md) y la [guía de especialización de presentación](docs/public/es/themes/presentation-specialization-guide.md) antes de extender AUR. Evita depender del DOM privado, reimplementar componentes existentes o corregir los temas oficiales mediante CSS de la aplicación. Comunica las carencias con una reproducción mínima y valida la disposición, el teclado, el foco y el contraste en cada tema admitido.

## Prueba AUR

Empieza por [AUR Showcase](https://github.com/alxarafe/aur-showcase), una aplicación empresarial de ejemplo con clientes, pedidos y temas intercambiables. Su README explica la configuración actual con Docker.

Para explorar el entorno interactivo de pruebas de la biblioteca, instala Git, Bash y Docker Engine. Necesitas Internet en la primera ejecución; no hace falta instalar Node.js ni Angular CLI en tu equipo.

```bash
git clone https://github.com/alxarafe/angular-ui-runtime.git
cd angular-ui-runtime
./bin/testbed
```

Abre <http://127.0.0.1:4173>. Detén el proceso con Ctrl+C.

## Utiliza AUR en tu aplicación

Ocho paquetes: `@alxarafe/aur` (motor y cinco temas oficiales), `@alxarafe/aur-minimal` (motor y Default), `@alxarafe/ui-runtime` (motor independiente) y los cinco paquetes `@alxarafe/ui-theme-*`. La instalación incorpora las dependencias necesarias al proyecto. El registro de los temas disponibles, la incorporación de sus hojas de estilo CSS y la selección del tema activo son operaciones independientes de configuración de la aplicación.

En una aplicación Angular 22 compatible, instala desde npm:

```bash
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

Para instalar solo Default, usa `@alxarafe/aur-minimal@0.9.0-beta.1`. Sigue la [guía de inicio](docs/public/es/getting-started/getting-started.md) para configurar AUR. `./bin/pack` permite compilar los paquetes desde el código fuente para desarrollo.

Antes de implementar la interfaz, consulta la [guía de integración de consumidores (English)](docs/public/en/getting-started/contracts/consumer-integration.md).

Para la integración asistida por IA, consulta la [guía de integración con IA](docs/public/es/getting-started/ai-integration.md) y [llms.txt (English)](llms.txt).

## Qué es un tema

Un tema implementa contratos normalizados de presentación, con CSS propio y, cuando corresponde, componentes de presentación. Puede especializar la apariencia y los puertos implementados sin asumir el estado de negocio. Default actúa como tema técnico de respaldo; Alternative, Cyberpunk, Vintage HAL NR/1 y High Contrast ofrecen otras presentaciones. Los temas externos siguen los mismos contratos públicos de paquetes. No todos los puertos permiten sustituir toda la estructura visual.

## Crear un tema

Consulta la [guía de temas externos](docs/public/es/themes/external-theme-guide.md) y el [contrato de paquetes (English)](docs/public/en/themes/contracts/theme-package-v1.md). Utiliza las exportaciones públicas del Runtime y valida la compatibilidad y accesibilidad.

## Índice de contratos y guías

Los enlaces marcados (English) conducen a documentación en inglés. Consulta los límites implementados de esta beta.

- [Instalar y configurar](docs/public/es/getting-started/getting-started.md)
- [Herramientas y dependencias](docs/public/es/getting-started/consumer-toolchain.md)
- [API pública y límites (English)](docs/public/en/reference/api-overview.md)
- [Crear formularios](docs/public/es/forms/form-quickstart.md)
- [Configurar campos](docs/public/es/forms/field-configuration-guide.md)
- [Componer pantallas](docs/public/es/composition/manual-page-composition-guide.md)
- [Listas y tablas (English)](docs/public/en/composition/contracts/grid-composition.md)
- [Consultas de listas (English)](docs/public/en/composition/contracts/list-query-presentation.md)
- [Paginación (English)](docs/public/en/composition/contracts/list-pagination-presentation.md)
- [Estado del documento (English)](docs/public/en/forms/contracts/document-state.md)
- [Enlace de editores (English)](docs/public/en/forms/contracts/editor-bindings.md)
- [Validación (English)](docs/public/en/forms/contracts/application-validation.md)
- [Acciones (English)](docs/public/en/composition/contracts/document-actions.md)
- [Menús (English)](docs/public/en/navigation/contracts/menus.md)
- [Mensajes y avisos](docs/public/es/feedback/feedback-presentation-specialization.md)
- [Especialización de la presentación de acciones](docs/public/es/composition/action-presentation-specialization.md)
- [Especialización de navegación](docs/public/es/navigation/navigation-presentation-specialization.md)
- [Idioma y región](docs/public/es/internationalization/internationalization-guide.md)
- [Arquitectura de temas](docs/public/es/themes/theme-presentation.md)
- [Especialización de presentación](docs/public/es/themes/presentation-specialization-guide.md)
- [Roles comunes (English)](docs/public/en/themes/contracts/common-presentation-roles.md)
- [Tokens de diseño (English)](docs/public/en/themes/contracts/design-tokens.md)
- [Iconos semánticos (English)](docs/public/en/themes/contracts/semantic-icons.md)
- [Temas externos](docs/public/es/themes/external-theme-guide.md)
- [Contrato de paquetes de temas (English)](docs/public/en/themes/contracts/theme-package-v1.md)
- [Distribución (English)](docs/public/en/getting-started/contracts/aur-distribution.md)

## Licencia

[Apache-2.0](LICENSE) · [Avisos](NOTICE)
