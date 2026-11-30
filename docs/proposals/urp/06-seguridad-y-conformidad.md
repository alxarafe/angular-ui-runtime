# URP-QA-001 — Seguridad, portabilidad y conformidad

**Estado:** guía de aceptación propuesta; sin certificaciones de implementación. [Índice](README.md).

## 1. Seguridad del contrato

El protocolo transporta datos y referencias, **no permisos**. La aplicación/servidor conserva autoridad sobre autenticación, permisos, ámbito de tenant, reglas empresariales, transacciones y persistencia. Ninguna declaración de `enabled`, `hidden` o `readOnly` en el cliente demuestra autorización.

Requisitos propuestos:

1. Validar esquemas, tipos y límites en **cada frontera de confianza**.
2. Rechazar nodos, rutas, referencias, acciones o extensiones desconocidas cuando afectan a semántica obligatoria.
3. Impedir HTML/JavaScript evaluable, expresiones arbitrarias, URLs peligrosas y plantillas ejecutables provenientes del protocolo.
4. Interpretar textos y etiquetas de manera segura, con escape adecuado al contexto.
5. Revisar orígenes permitidos de imágenes/recursos; no permitir cargas activas no confiables.
6. Filtrar catálogos y errores por permisos efectivos; no incluir campos ocultos en HTML, atributos ARIA, eventos ni diagnósticos expuestos.
7. Aislar cachés por permisos, tenant y revisiones pertinentes; invalidar ante cambios efectivos.
8. Evitar secretos en telemetría, almacenamiento persistente, snapshots, logs o historial.
9. Confirmar en servidor restricciones físicas y lógicas y resolver conflictos de concurrencia.
10. Incorporar controles de recursos: profundidad, tamaño de texto, número de campos/filas, payload y tiempo de validación.

El perfil `handling: "secret"` es **propuesta pendiente**: no se considerará seguro hasta completar su canal de submit y su evidencia de no persistencia. No bastará con `type="password"` en el DOM.

## 2. Pruebas compartidas entre lenguajes y runtimes

Las expectativas deben definirse en vectores JSON neutrales (fuera de cualquier framework); cada productor, parser, adaptador y runtime soportado ejecutará los mismos casos de conformidad.

### Matriz base

| ID | Escenario | Resultado observable obligatorio |
| --- | --- | --- |
| URP-001 | Carga de definición válida | Igual catálogo semántico y referencias |
| URP-002 | Campo desconocido/duplicado | Rechazo o diagnóstico definido, nunca sustitución opaca |
| URP-003 | BOOLEAN en temas diferentes | Valor, nulabilidad, habilitación y eventos equivalentes |
| URP-004 | INTEGER superior a 2^53 | Exactitud de entrada, salida, comparación y submit |
| URP-005 | DECIMAL con muchos dígitos | Sin pérdida ni redondeo oculto; respeto de escala y límites |
| URP-006 | Ausente vs null vs cadena vacía | Estados diferenciados en edición y envío |
| URP-007 | DATE/TIME/DATETIME con offset | Sin desplazamientos ni truncamientos silenciosos |
| URP-008 | Borrador inválido/incompleto | Conservación textual; no se confunde con valor aceptado |
| URP-009 | Objetos/colecciones anidados | Rutas tipadas y claves estables |
| URP-010 | Añadir/borrar/reordenar filas | Identidad, errores y foco conservados/correctamente retirados |
| URP-011 | `action.request` | Operación correcta, cambios exactos, revisión base |
| URP-012 | Respuesta `accepted` | Reconciliación de revisión y valores canónicos |
| URP-013 | `rejected` con errores por campo | Mostrar mensaje y ubicar campo sin revelar datos protegidos |
| URP-014 | `conflict` | No sobrescribir silenciosamente datos concurrentes |
| URP-015 | Resultado incierto de operación | Sin reintento inseguro automático |
| URP-016 | Capacidad requerida ausente | Rechazo explícito antes de montaje inconsistente |
| URP-017 | Extensión no registrada | Fallback contractual o error explícito |
| URP-018 | Cambio de tema | Valores, edición, foco y semántica estables |
| URP-019 | Definición efectiva/caché por permisos | Sin fugas entre usuarios/tenants |
| URP-020 | Entrada sensible | No secreta en eventos genéricos, logs ni caché |
| URP-021 | Layout adaptable/accesible | Operabilidad por teclado, labels y mensajes accesibles |
| URP-022 | Cambio de definición durante edición | Reconciliación/aviso, no aplicación incompatible silenciosa |
| URP-023 | Repetición de solicitud | Política definida de idempotencia y resultado |
| URP-024 | Sin dependencia del backend ARP | Renderizar definición URP local válida |
| URP-025 | Sin dependencia Angular/AUR | Renderizador HTML básico supera el núcleo semántico |

La lista incluye capacidades de objetivo futuro. La primera entrega debe declarar su **subconjunto certificado**, sin marcar como aprobadas pruebas aún no implementadas.

## 3. Tipos de pruebas

- **Esquema:** JSON Schema 2020-12 para formas, discriminadores, propiedades, cotas y referencias estructurales cuando sean expresables. Las reglas semánticas complejas necesitan código y vectores adicionales.
- **Determinismo del generador:** entrada efectiva equivalente => misma salida canónica/huella, independientemente de orden accidental o backend usado.
- **Contractuales:** mismos vectores y expectativas al procesarlos en PHP, Java, .NET y clientes.
- **Integración:** instancia y acciones completas con backend de prueba; permisos y conflictos.
- **Visual/accesibilidad:** teclado, lector de pantalla, mobile, cinco temas AUR si aplican, y variantes del mismo BOOLEAN.
- **Seguridad:** recursos maliciosos, inyección en etiquetas, ausencia de extensiones, fuga de campos no autorizados y secretos.
- **Empaquetado:** instalación aislada del adaptador con dependencias explícitas; paquete neutral sin AUR.

## 4. Reglas de resultado de prueba

Una prueba debe indicar:

```text
id, versión de contrato, capacidad verificada,
fixture de entrada, salida esperada, criterio de error,
implementaciones ejecutadas y evidencia/revisión Git.
```

El éxito en un solo runtime no certifica el protocolo. Una capacidad declarada por un renderizador debe tener evidencia de contrato y, si corresponde, de interacción real en navegador.

No se debe afirmar «AUR soporta URP» solo porque dispone de APIs públicas para los mismos conceptos. Debe existir adaptador integrado y validado.

## 5. Seguridad de ciclo de vida

- Todo resultado `accepted` debe reconciliar revisiones y borrar cambios confirmados, preservando edición posterior al envío.
- `rejected` conserva borradores y vincula errores a rutas visibles.
- `conflict` detiene sobrescritura y ofrece flujo de resolución de aplicación.
- `failed` distingue error comprobado de efecto incierto cuando sea posible; evita repetición de mutaciones.
- Retirar una fila debe retirar referencias de errores y de edición de esa identidad.
- Las extensiones con datos sensibles deben limpiar memoria y estado en desmontaje y no ser serializadas como parte del documento general.

## 6. Criterio de aceptación de independencia

El caso de referencia para cerrar la primera integración debe demostrar:

1. Una misma `screen.definition` y `screen.instance` válidas.
2. Una UI AUR y otra UI mínima sin Angular/AUR, ambas sin escribir controles individuales por pantalla.
3. La misma edición de STRING, BOOLEAN y DECIMAL exacto, con rutas/eventos equivalentes.
4. El mismo `action.request` y la misma interpretación de `accepted`, `rejected`, `conflict`.
5. La sustitución de tema en AUR cambia representación sin alterar valores/semántica.
6. Al menos una extensión registrada por aplicación y su comportamiento cuando falta.

El MVP puede limitarse a campos, sección, acciones y una colección, pero el esquema y los criterios pendientes de pantalla completa deben estar identificados para evitar que un CRUD mínimo se convierta accidentalmente en la especificación definitiva.
