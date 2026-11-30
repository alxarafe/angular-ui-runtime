# URP-PLAN-001 — Hoja de ruta ejecutable y condiciones de cierre

**Estado:** propuesta de secuencia. No implica autorizaciones de implementación, publicación, versionado ni merge. [Índice](README.md).

## 0. Premisas

- **No bloquear el cierre funcional del MVP 0.9 de AUR.** URP es la fase de integración declarativa posterior.
- No publicar AUR/ARP/URP ni alterar versiones sin decisión explícita del usuario.
- No adaptar prematuramente todo ARP a URP: primero un productor de referencia y un consumidor verificable.
- No trasladar las clases internas de AUR a `arp-contract` como formato neutral.
- Preferir fixtures/contratos compartidos a una implementación monolítica.
- Un cliente como Solúcar debe disponer de controles propios sin perder las garantías neutrales.

## Fase 1 — URP-CONTRACT-001: contrato mínimo neutral

**Repositorio candidato:** `alxarafe/arp-contract`, `docs/proposals/urp/`; mover a un repo propio solo tras decisión de gobierno.

**Tareas:**

1. Delimitar provisionalmente límites, identidades, formatos y capacidades candidatas para implementarlas y contrastarlas mediante la demo.
2. Formalizar `screen.definition`, `screen.instance`, `field.edit`, `action.request`, `action.result` y `renderer.capabilities`.
3. Resolver los puntos abiertos de [02](02-contrato-de-pantalla-y-valores.md) y [03](03-eventos-acciones-y-resultados.md): tipos, rutas, validez, estado, revisiones y valores exactos.
4. Crear JSON Schemas de mensajes y validadores semánticos adicionales, con pruebas negativas.
5. Añadir ejemplos completos y fixtures en JSON con salida esperada.
6. Evitar aprobación del borrador funcional 1.0 entero de ARP por simple incorporación de documentación URP.

**Cierre:** esquemas y fixtures consistentes y sin dependencias de PHP/Java/.NET/Angular/React/Vue; **versión candidata para prueba**, no aprobación del protocolo ni release automático. La aprobación exige la demo funcional de [09-demo-de-aceptacion.md](09-demo-de-aceptacion.md).

## Fase 2 — ARP-PRESENTATION-001: generador de referencia

**Repositorio candidato:** primer ARP-x con CRUD suficientemente funcional, posiblemente ARP-PHP para reutilizar la demo actual. La elección final se basa en disponibilidad real, no en la tecnología del protocolo.

**Tareas:**

1. Obtener catálogo de `Projection` efectiva y restricciones verificadas.
2. Aplicar layout estándar determinista y overrides de la aplicación.
3. Generar definición autorizada, documentar fuentes y emitir diagnósticos.
4. Separar estructura, instancia y estado de edición.
5. Implantar caché con claves/versiones/alcance y pruebas de no fuga.
6. Exponer las definiciones a un cliente en un transporte de demostración sin convertir la ruta HTTP concreta en norma URP.

**Cierre:** misma definición para varios registros, mismas reglas de permisos y mismos datos; prueba de cache hit y cambios de revisión.

## Fase 3 — AUR-URP-001: adaptador Angular

**Repositorio candidato:** módulo/paquete adaptador independiente; no incorporar URP al núcleo de AUR sin necesidad demostrada.

**Tareas:**

1. Transformar definición URP validada a `FormDefinition`, `FormLayout` y menús/colecciones compatibles.
2. Mantener una única autoridad del borrador, usando apropiadamente `DocumentSession` y `bindDocumentEditor`.
3. Reemitir edición y acciones conforme a URP.
4. Presentar resultados: errores por ruta, cambios canónicos, revisión y conflictos.
5. Incorporar la resolución del tema sin imponer checkbox/toggle/Yes-No desde el contrato.
6. Crear registro de extensiones locales para Solúcar u otra aplicación, sin evaluar código URP.
7. Probar todos los temas existentes que correspondan y la instalación APF desde paquetes, no con importaciones internas.

**Cierre:** CRUD generado sin HTML manual de campos, montaje/desmontaje seguro, validación y envío correctos, sin cambiar AUR por capricho.

## Fase 4 — URP-CONSUMER-001: prueba de independencia

**Repositorio candidato:** consumidor de pruebas separado, HTML/JavaScript sin Angular ni AUR.

**Tareas:**

1. Validar y consumir la misma definición e instancia.
2. Implementar los nodos imprescindibles de formulario, campos y acciones con una colección simple.
3. Emitir eventos y `action.request` iguales, incluidos decimales exactos.
4. Mostrar `action.result` y errores por campo de forma equivalente.
5. Ejecutar misma matriz contractual que AUR.

**Cierre:** reemplazar AUR por el renderer básico sin modificar JSON, backend ni reglas de negocio.

## Fase 5 — Solúcar como consumidor real

1. Cargar una pantalla por identidad URP y datos de ARP-x.
2. Demostrar CRUD complejo: pestañas, colección con filas, validación y concurrencia.
3. Registrar un componente propio de Solúcar y probar su sustitución sin bifurcar AUR.
4. Probar la pantalla de login como caso no CRUD y definir el perfil seguro de contraseña, sin mezclarlo con el estado documental ordinario.
5. Registrar problemas reales encontrados: **contrato neutral**, **adaptador**, **runtime** o **aplicación**. No corregir un problema de una capa modificando otra arbitrariamente.

**Cierre:** una pantalla declarativa de aplicación real con personalización local y demostración de equivalencia entre renderizadores.

## Fase 6 — RUR/VUR y evolución

No iniciar dos implementaciones completas a la vez. A partir de conformance ya estable, implementar RUR/React o VUR/Vue con las mismas reglas de tipos, rutas, eventos y resultados, permitiendo temas y componentes propios. Añadir capacidades nuevas de manera negociada y versionada.

## 7. Tabla de artefactos esperados

| Entrega | Artefacto | Estado actual |
| --- | --- | --- |
| URP-CONTRACT-001 | Markdown de diseño | Este paquete: propuesta |
| URP-CONTRACT-001 | JSON Schemas y fixtures | Pendiente |
| URP-CONTRACT-001 | Verificador semántico interoperable | Pendiente |
| ARP-PRESENTATION-001 | Generador ARP-x y caché | Pendiente |
| AUR-URP-001 | Adaptador al AUR público | Pendiente |
| URP-CONSUMER-001 | Renderer sin Angular/AUR | Pendiente |
| Solúcar | Integración y extensiones propias | Pendiente |
| RUR/VUR | Implementaciones adicionales | Pendiente |

## 8. Instrucciones para trabajar con Codex

Para cada tarea de implementación:

- Partir de `main` limpio y actualizado. No tocar contratos fuera de su fase ni introducir releases accidentales.
- Declarar entradas/salidas del contrato, archivo de fixtures afectado y criterio observable.
- Mantener separados código del generador, transporte, adaptadores y runtime.
- Rechazar con error explícito lo que no está soportado; no inventar campos o fallbacks inseguros.
- Añadir pruebas positivas y negativas, con precisión exacta y autorización cuando proceda.
- Ejecutar test/check del repositorio en contenedores efímeros y revisar el diff completo.
- Crear commit local con árbol limpio; **sin push, PR, merge, tag, cambios de versión o publicación** salvo autorización posterior.

## 9. Decisiones de aprobación antes de programar

Se recomienda una ADR específica con la respuesta a:

1. ¿URP permanece en el repositorio `arp-contract` o se extrae como contrato independiente?
2. ¿Cuáles son los nodos/capacidades obligatorios del núcleo inicial?
3. ¿Cuál es la gramática exacta de estados ausente/nulo/valor/raw, y de rutas anidadas?
4. ¿Qué formato de evolución/versiones y compatibilidad adoptamos?
5. ¿Cómo tratamos permisos efectivos, entradas sensibles e idempotencia?
6. ¿Qué pruebas de no dependencia son necesarias para reconocer la primera integración?

Responderlas por escrito antes de aprobar esquemas evita que implementaciones rápidas decidan silenciosamente el protocolo.
