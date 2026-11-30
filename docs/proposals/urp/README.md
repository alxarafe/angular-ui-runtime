# URP — UI Runtime Protocol

**Identificador de trabajo:** `URP-CONTRACT-001`  
**Estado:** PROPUESTA DE ARQUITECTURA Y GUÍA DE IMPLEMENTACIÓN. **No aprobada, no publicada, no implementada**.  
**Fecha de redacción:** 2026-11-30.  
**Ubicación propuesta:** `arp-contract/docs/proposals/urp/`.  
**Naturaleza:** contrato de presentación independiente de backend, lenguaje, framework y motor visual.

## Propósito

URP permite que un generador (ARP-PHP, ARP-Java, ARP-.NET u otra aplicación) entregue una definición semántica de pantalla y su instancia de datos a un renderizador (AUR/Angular, RUR/React, VUR/Vue u otro). Los eventos, las acciones solicitadas y los resultados siguen el mismo contrato, con independencia del motor que pinte la interfaz.

Una aplicación podrá consumir AUR directamente sin ARP, o consumir URP desde un renderizador que no sea AUR. URP **no** es una API de Angular, una representación de HTML/CSS, un ORM, un protocolo de persistencia ni un lenguaje de reglas empresariales ejecutables.

## Documentos

| Documento | Propósito |
| --- | --- |
| [01-principios-y-arquitectura.md](01-principios-y-arquitectura.md) | Responsabilidades, dependencias, decisiones y límites |
| [02-contrato-de-pantalla-y-valores.md](02-contrato-de-pantalla-y-valores.md) | Definición, instancia, árboles visuales y datos exactos |
| [03-eventos-acciones-y-resultados.md](03-eventos-acciones-y-resultados.md) | Edición, parches, envío, respuesta, concurrencia y ciclo de vida |
| [04-generacion-y-cache.md](04-generacion-y-cache.md) | Generación automática por ARP-x, variantes y caché segura |
| [05-adaptadores-temas-y-extensiones.md](05-adaptadores-temas-y-extensiones.md) | Adaptación a AUR/RUR/VUR, temas y sustituciones de aplicación |
| [06-seguridad-y-conformidad.md](06-seguridad-y-conformidad.md) | Seguridad, pruebas portables, cumplimiento y criterios de aceptación |
| [07-plan-de-implementacion.md](07-plan-de-implementacion.md) | Hitos, tareas, dependencias y condiciones de cierre |
| [08-ejemplos.md](08-ejemplos.md) | Login, formulario CRUD, temas y respuestas completas |
| [09-demo-de-aceptacion.md](09-demo-de-aceptacion.md) | Demo compleja con paquetes externos y criterio de aprobación funcional |

## Decisiones arquitectónicas propuestas

1. Un contrato JSON versionado describe la pantalla, sus datos, las interacciones y sus resultados. No contiene clases, plantillas ejecutables ni código de un framework.
2. Una definición no obliga a dibujar un control concreto. El **runtime y su tema** pueden escoger distintas representaciones del mismo campo conservando íntegramente su semántica.
3. Un cliente como Solúcar puede proporcionar componentes propios por un registro local de extensiones, sin bifurcar los runtimes.
4. ARP-x **puede** generar las definiciones a partir de `Physical Definition`, `Projection` efectiva, diccionario y configuración de la aplicación, y reutilizarlas en una caché con aislamiento.
5. Una instancia de datos y su revisión son distintas de la definición estructural; cada acción produce una solicitud y un resultado normalizados.
6. Los motores intercambiables deben superar las mismas pruebas de semántica, valores exactos, acciones y errores. La equivalencia **no** exige diseños visuales idénticos.
7. Los metadatos visuales no autorizan escrituras ni sustituyen las comprobaciones del servidor.

## Situación real de los repositorios comprobada al redactar

- `alxarafe/arp-contract` declara independencia de tecnología y autoridad del backend. Su contrato funcional 1.0 general continúa en borrador; `ARP-INTEGER-001` tiene tratamiento independiente. URP aquí **no introduce** ni aprueba una versión de ARP.
- `alxarafe/arp-angular` es inicial y no tiene una API pública estable; su README contempla consumir AUR.
- `alxarafe/angular-ui-runtime` expone `FormDefinition`, `FormLayout`, `FormComposition`, `DocumentSession`, `bindDocumentEditor`, menús, temas y `FormSlot`. Sus paquetes están aún marcados `private: true`. **No existe un lector URP publicado**.
- El contrato AUR actual permite campos y colecciones anidados mediante rutas tipadas. Las columnas GRID acceden a propiedades inmediatas de fila; las hojas anidadas utilizan FORM y catálogos explícitos.

Referencias actuales: [arquitectura ARP](../../architecture.md), [borrador funcional ARP](../../contract-v1-draft.md), [diccionario ARP](../../dictionary.md), [README AUR](https://github.com/alxarafe/angular-ui-runtime), [contrato AUR editor](https://github.com/alxarafe/angular-ui-runtime/blob/main/docs/contracts/editor-bindings.md).

## Normatividad y versiones

En estos documentos **DEBE**, **DEBERÍA** y **PUEDE** indican requisitos **propuestos**, no obligaciones de un estándar publicado. Los ejemplos `"protocol": "urp/1"` fijan una **sintaxis candidata**, no anuncian que ese formato esté activado. Aún se deben aprobar esquemas JSON, vectores de conformidad, semántica de negociación y compatibilidad.

Aprobar URP no implica publicar AUR, ni convertir URP en dependencia obligatoria del diccionario ARP. La versión de contrato URP, las versiones de implementaciones ARP, las versiones de AUR/RUR/VUR y las versiones de cada aplicación son independientes.

## No confundir las capas

```text
Aplicación / módulo empresarial (Solúcar u otra)
      |
ARP-x opcional: metadatos y generador de pantalla
      |
URP: ScreenDefinition + ScreenInstance + ClientEvent + ActionRequest/Result
      |
Adaptador URP -> runtime: AUR | RUR | VUR | HTML básico | otro
      |
Tema visual del runtime + extensiones registradas por la aplicación
```

La aplicación y su backend siguen siendo la autoridad de datos, autorización, lógica de negocio y persistencia. El renderizador no ejecuta operaciones del backend por inferencia: emite intenciones definidas por el contrato.
