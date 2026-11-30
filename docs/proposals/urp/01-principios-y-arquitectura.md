# URP-ARCH-001 — Principios, límites y responsabilidades

**Estado:** propuesta de diseño; no contrato publicado. Véase [índice](README.md).

## 1. Objetivo de producto

Construir pantallas empresariales completas de forma declarativa, sin tener que escribir los campos HTML/Angular/React/Vue individualmente, conservando la posibilidad de sustituir o complementar controles mediante código de la aplicación. La misma definición debe ser interpretable por AUR, RUR, VUR u otro renderizador compatible. Una interfaz sencilla, como un login con imagen, y una compleja, como un pedido con objetos y líneas, deben ser casos del mismo modelo.

**Invariante principal:** la definición de pantalla y el contrato de respuesta no dependen de la tecnología de visualización ni de ARP. ARP-x es un productor opcional especialmente preparado para generarlos.

## 2. Componentes y dirección de dependencias

```text
       Definiciones y reglas de la aplicación
                       |
  +--------------------+--------------------+
  |                                         |
Generador ARP-x                         Productor ajeno a ARP
(PHP/Java/.NET)                        (fichero/servicio/código)
  |                                         |
  +--------------------+--------------------+
                       v
          URP — contrato neutral
         /          |           \
        v           v            v
    adaptador    adaptador    adaptador
       AUR          RUR          VUR
        |            |            |
     Angular       React         Vue
        |            |            |
   Tema + extensiones de aplicación
```

El protocolo **no exige** ni transportes HTTP ni librerías cliente de ARP; los mensajes pueden circular en memoria, por HTTP o por mensajería según la integración. Los detalles del transporte y autorización se fijan en un perfil específico, no en la semántica universal.

## 3. Propiedad de cada responsabilidad

| Responsabilidad | Propietario | Lo que no debe hacer |
| --- | --- | --- |
| Campos, tipos, restricciones, referencias y operaciones de negocio | Aplicación/ARP-x | Suponer que el tema otorga permiso |
| Definición neutral y eventos/resultados | URP | Contener código de un framework o instrucciones ejecutables |
| Construcción de definición efectiva | Generador opcional | Revelar campos no autorizados en metadatos |
| Traducción entre URP y API visual concreta | Adaptador | Reinterpretar valores o relajar restricciones |
| Controles, distribución final, interacciones y temas | AUR/RUR/VUR | Cambiar la semántica al cambiar de tema |
| Overrides, componentes propios y handlers | Aplicación | Requerir bifurcar el runtime |
| Persistencia, permisos, concurrencia y transacciones | Backend/operación autorizada | Confiar en un valor de permisos aportado por el cliente |

## 4. Modelo de capas

1. **Datos y semántica:** tipos, obligatoriedad, nulabilidad, precisión, catálogos, restricciones y rutas.
2. **Pantalla:** estructura semántica de nodos, ubicación de controles, etiquetas, imágenes, acciones y disposiciones adaptables.
3. **Runtime:** motor que resuelve componentes y conecta los eventos con el estado.
4. **Tema:** apariencia y **representación alternativa de controles**. Un `BOOLEAN` puede ser checkbox en Default y Sí/No en Cyberpunk, dentro del mismo AUR.
5. **Extensiones:** componentes adicionales o sustituciones registrados por Solúcar u otra aplicación.

El contrato puede indicar una **preferencia** de presentación (p. ej. `presentationHint: "compact"`), pero no debe imponer por defecto un widget determinado. Si una representación concreta resulta indispensable, se expresa como **capacidad requerida** y su ausencia produce un rechazo explícito.

## 5. Restricciones deliberadas

- No convertir URP en «HTML escrito en JSON» ni en un sistema de CSS arbitrario.
- No ejecutar expresiones JavaScript, PHP, Java o C# transportadas en definiciones.
- No copiar objetos TypeScript de AUR como contrato binario/serializable universal. Las semejanzas entre rutas pueden facilitar adaptación, pero URP conserva identidad y gobierno propios.
- No replicar operaciones de negocio en el renderizador.
- No obligar a que AUR y RUR dispongan exactamente de los mismos componentes visuales. Exigir equivalencia semántica.
- No hacer que un renderizador necesite un backend ARP para cargar una definición URP local.
- No inferir del aspecto visible permisos de edición ni posibilidad de operación.

## 6. Compatibilidad y evolución

Versionar por separado:

- **Formato URP** (`urp/1`, candidato no aprobado).
- **Perfil de capacidades** negociado por renderizador.
- **Revisión** de una definición concreta de pantalla.
- **Versión de registro** de una instancia de datos.
- **Versión de aplicación/ARP-x** y versiones de paquetes AUR/RUR/VUR.

Reglas propuestas: no reinterpretar significado de mensajes existentes; añadir capacidades optativas con negociación; evolucionar incompatibilidades mediante nuevo formato; rechazar campos obligatorios desconocidos; permitir campos opcionales desconocidos solo si la política de versión establece expresamente que ignorarlos es seguro.

## 7. Decisiones aún abiertas

Estas cuestiones **no deben presentarse como cerradas** hasta revisión técnica:

1. Si URP vive definitivamente bajo gobierno de `arp-contract` o se extrae a un repositorio neutral independiente.
2. Identidad y localización de traducciones (`labelKey`, catálogos, locale efectivo) y caché por idioma.
3. Gramática exacta de condiciones declarativas y dependencias entre campos.
4. Representación de componentes como archivos/imágenes y política de orígenes permitidos.
5. Modelo de transacciones para operaciones combinadas de documento y subcolecciones.
6. Extensiones sensibles, reglas de fallback y capacidades imprescindibles.
7. Qué combinación de diseño de pantalla y renderer específico se puede variar sin cambiar la definición semántica.

Estas decisiones pueden quedar abiertas mientras se pruebe el núcleo mínimo sin comprometer identificadores, precisión, seguridad ni dirección de dependencias.
