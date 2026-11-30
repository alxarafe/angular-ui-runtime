# URP-GEN-001 — Generación declarativa y caché segura

**Estado:** propuesta. Orientada inicialmente a ARP-PHP/Java/.NET, sin obligar a URP a depender de ARP. [Índice](README.md).

## 1. Contrato del generador

Objetivo: una aplicación pueda pedir `clientes.editor` sin construir manualmente cada elemento. ARP-x prepara una definición efectiva a partir de las fuentes disponibles. Debe ser determinista para entradas efectivas idénticas y emitir diagnósticos estables para referencias/resoluciones inválidas.

### Fuentes conceptuales (no necesariamente documentos nuevos)

1. Diccionario: tipos y restricciones intrínsecas reutilizables.
2. `Physical Definition`: evidencia y limitaciones del almacenamiento cuando la aplicación dispone de ella. No se convierte en definición de pantalla por sí sola.
3. `Projection` efectiva: campos y operaciones disponibles **para identidad y contexto autorizados**.
4. Configuración de pantalla de aplicación: layout, grupos, orden, etiquetas, imágenes, ayudas, extensiones y acciones declaradas.
5. Preferencias/localización: idioma efectivo, etiquetas, formatos y recursos.
6. Perfil de capacidades: solo para verificar requisitos o producir variantes explícitas; no alterar arbitrariamente la semántica según el cliente.

Una `Projection` no autoriza escrituras por sí sola. El backend resuelve permisos efectivos y vuelve a comprobarlos al ejecutar la operación.

## 2. Canalización de generación

```text
Resolver origen y versión de las fuentes
  -> resolver diccionario y definiciones aplicables
  -> derivar catálogo efectivo autorizado
  -> reunir información de presentación y recursos
  -> aplicar defaults deterministas de orden/agrupación
  -> aplicar personalizaciones con reglas de precedencia
  -> validar restricciones, rutas, acciones y capacidades
  -> eliminar toda referencia no autorizada
  -> producir ScreenDefinition canónica + revision
  -> guardar o reutilizar caché bajo alcance autorizado
```

**No inventar** tablas, relaciones, campos o valores por heurística como si fueran contratos confirmados. Un generador puede ofrecer sugerencias al diseñador, pero solo una definición aceptada por la aplicación participa en el contrato efectivo.

### Reglas de precedencia propuestas

1. Semántica intrínseca del diccionario y restricciones efectivas: no debilitables mediante layout.
2. Autorización efectiva y disponibilidad de operaciones: filtrado/denegación obligatorio.
3. Configuración explícita de pantalla de la aplicación: puede reorganizar, etiquetar y seleccionar presentaciones compatibles; no añadir permisos.
4. Convenciones genéricas del generador: crean layout útil cuando no hay personalización.
5. Tema del runtime: decide forma visual de los controles y menús sin cambiar el dominio ni el valor.
6. Extensiones locales registradas: pueden sustituir el componente, pero deben respetar contrato de entrada, salida, accesibilidad y errores.

La precedencia entre reglas contextuales, requerimientos de UI y restricciones del backend debe quedar formalizada en tests; estas reglas no reinterpretan `Physical Definition` ni la autoridad física de la base de datos.

## 3. Qué se cachea y qué no

| Recurso | Caché propuesta | Motivo |
| --- | --- | --- |
| Definición semántica estática | Sí, por revisión y alcance | Reutilizada por muchos registros |
| Catálogo y layout efectivos autorizados | Solo con aislamiento por contexto/permisos | Puede filtrar campos y acciones |
| Recursos de traducción y formatos | Sí, por locale y versión | No repetir transferencia |
| Datos de un registro/instancia | No en caché compartida de definiciones | Contienen información particular y revisiones independientes |
| Borradores y errores de edición | En memoria del cliente; no en caché de definiciones | Dependen de sesión/interacción |
| Secretos y tokens | Nunca | Confidencialidad |
| Estado efectivo de autorización | Revalidar en backend; no confiar en caché del navegador | Permisos pueden cambiar |

## 4. Identidad de caché

La clave lógica debe incorporar como mínimo:

- Identificador de pantalla, versión del formato URP y versión del generador.
- Revisiones de diccionario, `Physical Definition` verificada si afecta a la definición, `Projection` y configuración visual.
- Identidad/tenant/scope o **huella de permisos efectiva** que garantice no compartir definiciones entre contextos con distinta visibilidad. No incluir identificadores sensibles legibles en logs de caché.
- Locale cuando las traducciones se materializan en la definición.
- Variante de capacidades **solo** cuando modifica de forma explícita una definición negociada.

La huella de contenido será calculada a partir de una serialización **canónica especificada**, no de `JSON.stringify` sin reglas. Una huella no sustituye la comprobación de autorización.

`definitionRevision` debe cambiar cuando cambie la estructura efectiva o cualquiera de sus invariantes semánticas. `recordRevision` pertenece a la instancia y no participa de la revisión estructural.

## 5. Solicitud y recuperación condicional

Ejemplo de **perfil HTTP opcional**: un cliente solicita una pantalla, enviando una revisión conocida mediante `If-None-Match`; el servicio responde con definición y `ETag`, o confirma que no cambió. En transportes diferentes se aplica la misma comparación de revisión sin necesitar HTTP.

No se aprueba aquí ninguna ruta HTTP concreta. `ETag` es un mecanismo de transporte, no parte indispensable del protocolo neutral.

## 6. Invalidación

Invalidar o cambiar `definitionRevision` al modificar:

- Diccionario o restricción efectiva.
- `Projection` o permisos que alteran campos/acciones visibles.
- Layout, traducciones materializadas, navegación o recursos referenciados.
- Capacidades exigidas por la pantalla.
- Política de personalización de aplicación o registro de extensiones obligatorio.

Los cambios de datos particulares invalidan **instancias**, no definiciones compartidas. Si durante una edición cambia la definición, el cliente no la aplicará a ciegas: deberá cerrar, reconciliar o pedir una nueva instancia.

## 7. Contrato de salida del generador

Propuesta de resultado interno de generación (no necesariamente mensaje URP distribuido):

```text
GenerateScreenResult:
  status = generated | cache-hit | rejected
  screenDefinition?: ScreenDefinition
  revision?: string
  diagnostics: [code, safePath?, source?]
  effectiveScopeFingerprint: opaque
```

Errores por referencias inexistentes, duplicados, límites incompatibles y falta de capacidad deben ser observables antes del renderizado. El generador **no debe** rellenar campos inválidos por suposición ni omitirlos silenciosamente.

## 8. Pruebas necesarias

- Misma entrada efectiva: misma definición y huella, sin depender del orden incidental de mapas.
- Dos usuarios con permisos distintos: definición separada cuando cambie visibilidad o acción.
- Cambio de tema: no modifica semántica ni revisión de la definición.
- Cambio de idioma materializado: revisión correspondiente y etiquetas traducidas.
- Cambio de datos de cliente: conserva revisión de definición y cambia instancia.
- Cache hit y cache miss: documentos semánticamente idénticos.
- Revocación de permisos: operación rechazada aunque quede un cliente con caché antigua.
- Referencia a un componente obligatorio sin capacidad: diagnóstico o error explícito.
- Sin fuga entre tenants ni almacenamiento de secretos, drafts o información no autorizada.
