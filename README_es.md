# Angular UI Runtime (AUR)

[![CI (main)](https://github.com/alxarafe/angular-ui-runtime/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/alxarafe/angular-ui-runtime/actions/workflows/ci.yml?query=branch%3Amain+event%3Apush)
[![npm beta](https://img.shields.io/npm/v/@alxarafe/aur/beta)](https://www.npmjs.com/package/@alxarafe/aur)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031)](packages/aur/package.json)
[![Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

[English](README.md)

AUR es un motor de interfaces declarativas para aplicaciones empresariales Angular. Describe tus formularios, tablas y acciones una vez, conecta tus datos y deja que AUR gestione su presentación, edición y validación local.

La misma aplicación puede cambiar de tema, idioma y formatos regionales en caliente. Tu aplicación conserva el control de las reglas de negocio, los permisos y el almacenamiento de datos. AUR no requiere un backend concreto.

**Estado:** primera beta pública `0.9.0-beta.1` para Angular 22. Los ocho paquetes están disponibles en npm. La API puede cambiar antes de la 1.0; no se declara estabilidad para producción.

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

Ocho paquetes: `@alxarafe/aur` (motor y cinco temas oficiales), `@alxarafe/aur-minimal` (motor y Default), `@alxarafe/ui-runtime` (motor independiente) y los cinco paquetes `@alxarafe/ui-theme-*`. Instalar no registra ni activa temas ni carga CSS.

En una aplicación Angular 22 compatible, instala desde npm:

```bash
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

Para instalar solo Default, usa `@alxarafe/aur-minimal@0.9.0-beta.1`. Sigue la [guía de inicio](docs/es/inicio-rapido.md) para configurar AUR. `./bin/pack` permite compilar los paquetes desde el código fuente para desarrollo.

Para la integración asistida por IA, consulta la [guía de integración](docs/ai-integration.md) y [llms.txt](llms.txt).

## Desarrollo y documentación

- `./bin/test`: pruebas unitarias y de contratos.
- `./bin/check`: validación completa, con empaquetado y pruebas de navegador.
- [Documentación](docs/README.md) · [API pública](docs/api-overview.md) · [Personalización de temas](docs/contracts/design-tokens.md)

## Licencia

[Apache-2.0](LICENSE) · [Avisos](NOTICE)
