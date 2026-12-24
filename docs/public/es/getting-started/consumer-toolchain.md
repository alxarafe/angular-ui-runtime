# Entorno consumidor e instalación reproducible

AUR requiere una aplicación Angular 22 compatible. Las siguientes configuraciones
de referencia se probaron con los siete archivos de distribución de una candidatura
beta anterior; no constituyen requisitos adicionales de dependencias entre pares
ni acreditan la aceptación de una compilación posterior.

| Consumidor | Node / npm | Framework Angular | Angular CLI / Build | Pruebas de navegador |
| --- | --- | --- | --- | --- |
| Independiente D2 (inicial) | 24.22.2 / 11.19.1 | 22.2.5 | No registrado aquí | 12 superadas |
| Independiente D3 (asistido) | 24.15.0 / 11.12.1 | 22.3.4 | 22.3.2 | 6 superadas |

D3 utilizó compiler-cli 22.3.4, TypeScript 6.0.3 y Playwright 1.58.2.
La auditoría inicial de dependencias de D2 detectó incidencias; su ejecución
posterior de mantenimiento con Angular 22.3.2 superó las 12 pruebas y no
detectó vulnerabilidades conocidas.
D3 tampoco detectó vulnerabilidades conocidas en sus auditorías completa y de
producción. Son resultados históricos, no garantías de seguridad ni acreditación
de una integración autónoma. Node 24.14.0 no superó la comprobación de requisitos
del motor de Angular en D3.

## Conservar y reproducir el fichero de bloqueo del consumidor

Utiliza las mismas versiones de Node/npm, manifiestos de paquetes, contenido
binario de los archivos de distribución y rutas relativas al reproducir una
instalación. Comprueba las sumas de verificación de los archivos contra el
inventario de aceptación suministrado antes de instalarlos. Después de instalar
los archivos deseados con resolución estricta de dependencias entre pares,
conserva juntos `package.json`, `package-lock.json`, el inventario de archivos y
la identificación del entorno de herramientas. Mantén disponibles por separado
los propios archivos de distribución. Desde la raíz de la aplicación consumidora,
reproduce e inspecciona la instalación:

```bash
npm ci --strict-peer-deps
npm ls --all
npm ls @angular/core @alxarafe/ui-runtime
npm audit
npm audit --omit=dev
```

Comprueba que la aplicación utiliza una sola instalación de Angular Core y una
del motor de AUR. Investiga las incidencias de auditoría y los errores del árbol
de dependencias antes de aceptar la compilación. No utilices actualizaciones
forzadas, `--force` ni `--legacy-peer-deps` para ocultar conflictos.
Ejecuta la compilación y las pruebas de navegador de la aplicación con el entorno
de herramientas y los ficheros de bloqueo conservados.

## Conflictos condicionales en dependencias de terceros

En el árbol histórico de Angular Build 22.3.2, Oxc 0.158.0 solicitaba una
versión alfa de EMNAPI, mientras que el runtime WASI opcional aceptaba una
versión beta. La resolución asistida de D3 restringió las sustituciones de
versiones de npm (overrides) de `@emnapi/core` y `@emnapi/runtime` en la versión
`2.0.0-beta.3` a Angular Build y a su dependencia WASI de Oxc.
Esto describe la resolución probada, no una receta universal de sustitución.
Inspecciona la jerarquía real de dependencias antes de aplicar una sustitución
equivalente y acotada; no sustituyas EMNAPI globalmente ni cambies las
dependencias entre pares de los paquetes AUR. Una instalación satisfactoria en
Linux no acredita la compatibilidad de ejecución de WASI.

D2 y Showcase también encontraron una instalación de Chokidar 5 incompatible con
la dependencia entre pares opcional `^6.0.0` de Angular DevKit.
Una dependencia de desarrollo del consumidor fijada exactamente a `chokidar`
6.0.1 resolvió ese árbol, mientras que Sass conservó la versión 5. D3 resolvió
el árbol con Chokidar 6.0.0 sin una dependencia explícita.
Añade esa dependencia únicamente si se produce el conflicto; no es un requisito
de AUR. Conserva el fichero de bloqueo resultante y repite la instalación
estricta, la inspección del árbol, las auditorías y las pruebas afectadas.

Un kit para consumidores contiene guías y contratos públicos en Markdown, no
el código fuente de los ejemplos históricos, informes internos de calidad
ni el entorno privado de pruebas. Las referencias a esos materiales disponibles
solo en el repositorio son contexto histórico, no requisitos para construir
una aplicación independiente. Utiliza los ejemplos incluidos en las guías
y los tipos públicos instalados.
