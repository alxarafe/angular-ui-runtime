# URP-ACCEPTANCE-DEMO-001 — Demostración ejecutable y criterio de aprobación

**Estado:** propuesta de prueba de aceptación; pendiente de implementación y ejecución.
**Ámbito:** contrato URP, generador ARP-x, adaptadores y paquetes instalables.
**Regla de aprobación:** URP **no se considerará aprobado por la revisión de Markdown, esquemas, fixtures o pruebas aisladas**. Se considerará candidato a aprobación solamente tras superar una demo compleja, observable, reproducible y consumida desde paquetes. La aprobación final corresponde al responsable del proyecto después de examinar los resultados.

## 1. Objetivo de producto

Una aplicación como Solúcar debe poder declarar una pantalla empresarial usando URP y delegar su representación a AUR (Angular), sin escribir manualmente HTML/Angular para los controles estándar. ARP-PHP/Java/.NET podrán generar definiciones compatibles a partir de sus metadatos y configuración, separando la definición reutilizable de la instancia de datos.

La misma definición e instancia, sin modificaciones, deberán poder ser consumidas por un **segundo renderizador independiente de AUR**. Para demostrar la neutralidad basta inicialmente con un renderizador HTML/JavaScript o Angular básico sin dependencia de AUR; no es necesario construir RUR y VUR completos antes de aceptar el núcleo de URP. React y Vue serán consumidores futuros de los mismos fixtures.

**Advertencia:** esta demo es una propuesta para validar URP; no implica que URP, su adaptador o los paquetes AUR estén publicados o actualmente implementados. El cierre del MVP 0.9 de AUR es un hito separado.

## 2. Organización y aislamiento

Ubicación propuesta de artefactos, pendiente de decisión al implementar:

```text
arp-contract/
  docs/proposals/urp/                  # especificaciones candidatas
  fixtures/urp/                        # definiciones, instancias y resultados esperados
  schemas/urp/                         # esquemas JSON candidatos y, después, aprobados
urp-acceptance-demo/                   # consumidor independiente (repo o workspace aislado)
  scenarios/                           # reutiliza los fixtures de contrato
  adapters/                            # AUR y segundo renderizador
  tests/                               # pruebas de contrato y navegador
```

La demo **no debe importar** `projects/ui-runtime/src`, `apps/testbed`, `FormComposition` desde rutas internas, archivos de un monorepo o alias TypeScript de fuente. Deberá instalar los artefactos APF reales de `@alxarafe/ui-runtime` y sus temas mediante tarballs generados con el empaquetado existente (`./bin/pack`) o, cuando se autorice, desde un registro de paquetes. Instalar paquetes locales no equivale a publicarlos. Las dependencias de AUR deben quedarse confinadas al adaptador AUR.

La definición de negocio, el catálogo de campos y las operaciones comunes deben residir **fuera** de los componentes del renderizador. Queda prohibido pasar los casos con formularios Angular escritos a mano, datos duplicados específicos por tema o respuestas simuladas que no atraviesen el contrato URP.

## 3. Escenarios mínimos de demostración

### DEMO-LOGIN — Acceso sin persistencia documental

- Pantalla centrada con logo o imagen de candado, título, campo usuario, campo contraseña y acciones Entrar / Cancelar.
- Estructura declarada sin plantilla Angular específica para esa pantalla; los componentes estándar se generan por contrato.
- Campo sensible enmascarado; contraseña fuera de `DocumentSession` ordinaria, caché, historial de borradores, trazas y registros.
- Validación de obligatoriedad, envío por un manejador de demostración controlado, error de credenciales genérico, estado de espera y accesibilidad mediante teclado.
- Cambio de tema sin perder el usuario y sin exponer la contraseña. No se exige que el tema represente idénticamente los controles.

### DEMO-CUSTOMER — Maestro complejo

- Secciones/pestañas para identificación, contactos, direcciones y preferencias; campos anidados y colecciones con claves estables.
- `STRING`, `TEXT`, `BOOLEAN`, `DATE`, `ENUM`, `UUID`, ausencia, `null` y cadena vacía sin confusión semántica.
- Errores locales y de servidor ubicados en rutas tipadas; revelación/foco del campo, incluso en sección inicialmente oculta.
- Variaciones de habilitación, solo lectura y visibilidad según catálogo efectivo; el backend sigue aplicando autorización real.
- Internacionalización de etiquetas/mensajes en español e inglés. La identidad de campos, códigos y acciones no cambia con el idioma.
- Alternar temas (incluido Cyberpunk) con posibilidad de controles booleanos distintos por tema y sin transformación de valor.

### DEMO-ORDER — Pedido empresarial, escenario principal

- Cabecera con datos de cliente, estado, fechas y observaciones; pestañas, grupos y acciones contextuales.
- Tabla de líneas con alta, edición, borrado y reordenación; claves de fila estables (no índices como identidad).
- Objetos y subcolecciones anidados dentro de filas, por ejemplo descuentos, entregas o referencias vinculadas; los campos interiores se resuelven por ruta tipada.
- Cantidades y precios DECIMAL exactos, enteros de alta capacidad y estados de edición incompletos/incorrectos sin redondeo ni pérdida de texto.
- Validación de campos, reglas de estructura, errores de servidor, `touched`, resumen, revelación y foco.
- Solicitud de acción con cambios y revisión base; respuesta `accepted`, `rejected`, `conflict` y `failed` con semántica diferenciada.
- La lógica de cálculos empresariales y autorización pertenece al backend/aplicación, no al renderizador; los totales pueden suministrarse como valores derivados autorizados.
- Preservación de borrador, identidad y foco ante cambio de tema, actualización de contextos o desplazamiento de filas, dentro de las garantías declaradas.

### DEMO-SHELL — Pantalla y navegación completas

- Menús y navegación semántica con agrupación, selección y acciones, en distintos diseños según tema.
- Lista de registros → editor → vuelta a lista; carga de instancia diferente con la misma definición cacheada.
- Idiomas, anchos de escritorio y móvil; comportamiento con teclado y mensajes accesibles.
- Una extensión de Solúcar registrada localmente; alternativa declarada o error explícito cuando no exista equivalente.
- Una capacidad requerida ausente debe causar diagnóstico o rechazo observable, nunca desaparición silenciosa del elemento.

## 4. Prueba de independencia y sustitución del renderizador

1. Ejecutar cada fixture de definición/instancia contra el adaptador AUR instalado como paquete.
2. Ejecutar un subconjunto **semánticamente representativo** de los mismos fixtures contra otro renderizador sin AUR ni importaciones transitivas obligatorias de AUR.
3. Comparar secuencias de eventos, operaciones, códigos de error, rutas, valores exactos y resultados normalizados. Comparar semántica, **no píxeles** ni tipo exacto de widget.
4. Demostrar que el backend/fixture y el documento URP no han cambiado entre renderizadores.
5. Añadir pruebas que fallen si los artefactos neutrales introducen nombres de clase de Angular, JSX, `FormDefinition`, `DocumentSession` o componentes de temas.

Para el primer cierre de URP el segundo renderizador no necesita ofrecer todos los temas de AUR, pero debe implementar fielmente un conjunto significativo que incluya edición, colección, errores y solicitud/resultado de acción. Los casos no soportados deben identificarse explícitamente en la negociación de capacidades.

## 5. Contrato bidireccional observable

Cada escenario tendrá una traza de aceptación reproducible:

```text
screen.definition + screen.instance
  -> negociación de capacidades
  -> renderizado
  -> field.edit / row.add / row.move / row.remove
  -> estado local del borrador y validación
  -> action.request (con requestId, revision base y cambios exactos)
  -> action.result (accepted / rejected / conflict / failed)
  -> estado reconciliado, mensaje y foco
```

No se debe afirmar que un evento de edición sea una petición HTTP. El protocolo URP define el contenido y la semántica del mensaje, no obliga a enviarlo por red. El backend debe volver a validar permisos, reglas, concurrencia y persistencia en toda operación autoritativa.

## 6. Caché: comprobaciones obligatorias

- Dos instancias del mismo tipo y mismo contexto efectivo reutilizan **una misma revisión de definición**, pero nunca comparten accidentalmente los datos de sus registros.
- Cambios en `Projection` efectiva, permisos, configuración o catálogo que alteren la estructura provocan nueva revisión o invalidación.
- No hay filtración entre usuarios, organizaciones, inquilinos o perfiles de permiso distintos.
- Cambiar tema o idioma no debe regenerar innecesariamente la semántica estructural; cuando la localización viaje embebida en la definición, la clave deberá incorporar la variante de idioma.
- Ninguna contraseña, token, borrador sensible o dato específico de instancia se almacena en la caché estructural.
- Fallos de revisión obsoleta se detectan expresamente; no se aplican cambios a una estructura incompatible sin reconciliación definida.

## 7. Matriz de aceptación (evidencia exigida)

| Código | Prueba | Criterio de aceptación |
| --- | --- | --- |
| P-01 | Instalación externa | Demo construye y ejecuta con paquetes APF instalados; sin importaciones de fuente interna |
| P-02 | Generación | Pantallas estándar surgen de metadatos + overrides, no de HTML específico por formulario |
| P-03 | Complejidad | Login, cliente, pedido y shell completos pasan flujos representativos |
| P-04 | Tipos exactos | DECIMAL/INTEGER, `absent`/`null`/vacío/raw permanecen distinguibles y sin redondeo |
| P-05 | Estructuras | Colecciones y objetos anidados, altas/bajas/reordenación por claves estables |
| P-06 | Respuestas | `accepted`, `rejected`, `conflict`, `failed`, rutas de errores y revisiones correctas |
| P-07 | Temas | Misma definición, datos y eventos con cinco temas AUR; diferencias visuales permitidas |
| P-08 | Extensiones | Componente de Solúcar local y alternativa/error explícitos |
| P-09 | Caché y seguridad | Aislamiento contextual, invalidación y no exposición de datos sensibles |
| P-10 | Independencia | Segundo renderizador sin AUR consume fixtures representativos sin cambiar URP |
| P-11 | Empaquetado | Verificación de dependencias, peers, instalación y ejecución reales |
| P-12 | Accesibilidad | Teclado, etiquetas, foco y mensajes verificados en escritorio y móvil |
| P-13 | Evidencia | Unitarias, contratos, Chromium, capturas, logs y revisión manual de interacciones |

**No es suficiente** que pase una prueba simulada o que un cartel promocional muestre tres temas. El criterio exige comportamiento real.

## 8. Proceso de ejecución y aprobación

1. Congelar como **candidato**, no como contrato aprobado, la revisión de documentos y esquemas necesarios para la demo.
2. Construir fixtures completos, respuestas esperadas y pruebas negativas antes o junto con el adaptador.
3. Probar los paquetes AUR reales en el consumidor independiente; solucionar incompatibilidades en la capa correcta (contrato, adaptador, AUR, aplicación).
4. Implementar y comprobar un segundo renderizador sin AUR.
5. Ejecutar la matriz en integración continua y obtener evidencia navegable: capturas de escritorio/móvil, resultados de pruebas, casos fallidos y limitaciones explícitas.
6. Revisar visual y funcionalmente la demo; registrar discrepancias y repetir hasta cerrarlas o aceptar formalmente una exclusión bien delimitada.
7. Solo entonces valorar aprobar la revisión de URP que haya superado los criterios. La publicación y el versionado de paquetes son decisiones **independientes**.

## 9. Relación con el cierre del MVP AUR 0.9

- **No bloquear** el cierre funcional del MVP 0.9 de AUR por implementar URP.
- Preparar sus paquetes instalables para que la demo pueda consumirlos **externamente**. No publicar automáticamente ni quitar `private: true` sin decisión expresa.
- URP revelará carencias reales de integración. No ampliar el núcleo AUR por especulación ni acoplarle clases de ARP.
- Al diseñar RUR/VUR reutilizar exactamente los mismos fixtures y la semántica aprobada, con libertad de temas y controles equivalentes.

## 10. Pendientes que las pruebas deben resolver

El candidato aún necesita esquemas formales y decisiones cerradas sobre: estados de edición y valor, grammar de rutas, metadatos de colecciones, permisos efectivos, extensiones y fallbacks, versionado, acciones idempotentes, reconciliación tras conflicto y representación de reglas de visibilidad seguras. Cada solución se formalizará mediante pruebas y un cambio revisable del contrato, no mediante comportamiento implícito del adaptador.

**Resultado esperado:** una demo ejecutable y reproducible que permita comprobar directamente que URP funciona con formularios complejos y paquetes externos, y que AUR puede sustituirse sin reescribir definiciones ni comportamiento empresarial.
