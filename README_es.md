# Angular UI Runtime (AUR)

[English](README.md)

AUR es una biblioteca reutilizable de interfaz de usuario para Angular, independiente del backend y orientada a aplicaciones empresariales. Proporciona formularios, rejillas, estado de edición, validación, internacionalización y temas intercambiables, sin imponer una arquitectura de aplicación ni un backend.

**Estado:** versión preliminar experimental privada para Angular 22; no publicada en el registro público de npm.

## Requisitos

Git, Bash, Docker Engine y acceso a Internet en la primera ejecución. No necesitas instalar Node.js, npm ni Angular CLI en el equipo.

## Instalación y empaquetado

```bash
git clone https://github.com/alxarafe/angular-ui-runtime.git
cd angular-ui-runtime
./bin/pack
```

Genera los siete paquetes APF instalables en `artifacts/`. Para instalarlos y configurarlos en tu aplicación Angular, sigue la [guía de instalación en español](docs/es/inicio-rapido.md).

## Arranque con Docker

```bash
./bin/testbed
```

Abre <http://127.0.0.1:4173>. Detén el proceso con Ctrl+C. Es el visor local de pruebas de la biblioteca, no una aplicación de producción.

## Pruebas

```bash
./bin/test
./bin/check
```

Usa `test` para pruebas unitarias y de contratos o `check` para la validación completa (incluye unitarias, empaquetado y Chromium); no es necesario ejecutarlos consecutivamente.

## Documentación

- [Índice de documentación](docs/README.md)
- [Instalación y configuración en español](docs/es/inicio-rapido.md)
- [API pública](docs/api-overview.md)
- [Contratos de temas y tokens de diseño](docs/contracts/design-tokens.md)

## Licencia

[Apache-2.0](LICENSE) · [Avisos](NOTICE)
