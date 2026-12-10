/** SPDX-License-Identifier: Apache-2.0; immutable message data, without Angular or language state. */
import type { AurMessageDescriptor, AurMessageParameters } from '../i18n/contracts.js';
export const VALIDATION_EN_MESSAGES = Object.freeze({
    'definition.integer.constraintLimit': 'Integer constraint exceeds 4096 characters.',
    'definition.integer.constraintSyntax':
        'Integer constraints require signed base-ten integer text.',
    'definition.integer.profile':
        'A supported INTEGER definition with explicit presence and nullability is required.',
    'definition.integer.capacity': 'Capacity requires both bits (8, 16, 32 or 64) and signed.',
    'definition.integer.constraints': 'Unsupported INTEGER constraints.',
    'definition.numeric.bound':
        'A bound requires exact value text and an optional exclusive boolean.',
    'definition.integer.emptyInterval': 'The effective INTEGER interval is empty.',
    'definition.integer.divisor': 'multipleOf must be a positive integer.',
    'definition.numeric.noMultiple': 'The effective interval contains no multipleOf value.',
    'definition.decimal.profile':
        'A DECIMAL definition requires explicit presence, nullability and exponent policy.',
    'definition.decimal.constraints': 'Unsupported DECIMAL constraints.',
    'definition.decimal.constraintText': 'DECIMAL constraints require exact text.',
    'definition.decimal.constraintSyntax':
        'DECIMAL constraint syntax or numeric work limit is unsupported.',
    'definition.decimal.emptyInterval': 'The effective DECIMAL interval is empty.',
    'definition.decimal.divisor': 'multipleOf must be a positive decimal.',
    'definition.pattern.metadata':
        'Pattern metadata requires a supported dialect and exact source text.',
    'definition.pattern.malformed': 'Malformed portable-ascii-v1 pattern declaration.',
    'definition.scalar.profile':
        'A supported scalar definition with explicit presence and nullability is required.',
    'definition.binary.profile': 'BINARY requires the explicit base64 profile.',
    'definition.text.constraints': 'Unsupported text constraints.',
    'definition.text.counter': 'Text lengths must be nonnegative safe integer counters.',
    'definition.text.interval': 'The minimum text length exceeds the maximum.',
    'definition.enum.catalogue': 'ENUM requires a nonempty ordered string catalogue.',
    'definition.enum.choices': 'ENUM choices must be unique well-formed Unicode strings.',
    'definition.uuid.profile':
        'UUID requires explicit presence, nullability and lower/either casing.',
    'definition.temporal.members':
        'A temporal definition requires explicit presence, nullability and supported profile members.',
    'definition.temporal.profile': 'Unsupported temporal profile.',
    'definition.temporal.fractionCounter': 'fractionalDigits must be a nonnegative safe integer.',
    'definition.temporal.fractionLimit': 'fractionalDigits supports at most seven input digits.',
    'definition.temporal.constraints': 'Unsupported temporal constraints.',
    'definition.temporal.bound':
        'A temporal bound requires exact text and an optional exclusive boolean.',
    'definition.temporal.boundProfile': 'Temporal bound is invalid under the declared profile.',
    'definition.temporal.emptyInterval':
        'The temporal interval has no value at the declared precision.',
    'validation.pattern.server': 'This pattern requires server confirmation.',
    'validation.pattern.inputLimit':
        'Local pattern input exceeds 4096 Unicode scalars; server confirmation is required.',
    'validation.pattern.unavailable':
        'Local pattern execution is unavailable under the supported syntax or work profile; server confirmation is required.',
    'validation.presence.required': 'The property must be present.',
    'validation.presence.null': 'Explicit null is not allowed.',
    'validation.boolean.slot': 'BOOLEAN requires a boolean value slot.',
    'validation.uuid.format': 'Use a canonical hyphenated UUID with the declared casing.',
    'validation.temporal.format':
        'Use a valid calendar/time value within the declared temporal profile.',
    'validation.temporal.minimum':
        'Temporal value is below the minimum or equals an exclusive minimum.',
    'validation.temporal.maximum':
        'Temporal value is above the maximum or equals an exclusive maximum.',
    'validation.binary.format':
        'Use canonical standard Base64 with correct padding and no whitespace.',
    'validation.text.unicode': 'Text contains an isolated Unicode surrogate.',
    'validation.text.minimumLength': 'Text is shorter than the declared minimum length.',
    'validation.text.maximumLength': 'Text is longer than the declared maximum length.',
    'validation.enum.choice': 'Select a declared choice.',
    'validation.pattern.mismatch': 'Text does not match the required whole-input pattern.',
    'validation.integer.inputLimit': 'Integer input exceeds 4096 characters.',
    'validation.decimal.inputLimit': 'Decimal input exceeds 4096 characters.',
    'validation.decimal.exponentLimit': 'Decimal exponent exceeds the supported work limit.',
    'validation.decimal.syntax':
        'Use decimal text with integer digits and complete fractional/exponent parts under the declared exponent policy.',
    'validation.decimal.minimum': 'Decimal is below the minimum or equals an exclusive minimum.',
    'validation.decimal.maximum': 'Decimal is above the maximum or equals an exclusive maximum.',
    'validation.decimal.precision': 'Decimal exceeds the declared normalized precision.',
    'validation.decimal.scale': 'Decimal exceeds the declared normalized scale.',
    'validation.decimal.workLimit':
        'Decimal divisibility exceeds the supported arithmetic work limit.',
    'validation.decimal.multiple': 'Decimal must be an exact multiple of the declared divisor.',
    'validation.integer.syntax':
        'Use signed base-ten integer text without whitespace, fractions or exponents.',
    'validation.integer.capacity': 'Integer is outside the effective capacity.',
    'validation.integer.minimum':
        'Integer is below the declared minimum or equals an exclusive minimum.',
    'validation.integer.maximum':
        'Integer is above the declared maximum or equals an exclusive maximum.',
    'validation.integer.multiple': 'Integer must be an exact multiple of the declared divisor.',
    'structure.document.record': 'A document node must be a plain object.',
    'structure.document.kind': 'The document node kind is unsupported.',
    'structure.document.members': 'The document node contains missing or unsupported members.',
    'structure.document.flags': 'Document capability flags must be booleans.',
    'structure.document.equality': 'The document field equality metadata is invalid.',
    'structure.document.input': 'The document field input is not a supported editing slot.',
    'structure.document.properties': 'A document object requires an unambiguous properties map.',
    'structure.document.collection':
        'A document collection requires boolean capability flags and a rows array.',
    'structure.document.row':
        'A document collection row requires a nonempty unique key and an object value.',
    'structure.plan.record': 'The validation plan node must be a plain object.',
    'structure.depth': 'The document or validation plan exceeds the supported structural depth.',
    'structure.plan.field':
        'A field validation plan requires kind and definition, with optional money options.',
    'definition.money.profile':
        'Money requires a DECIMAL definition and valid currency options without an explicit scale.',
    'validation.money.currency': 'Select a valid currency for this amount.',
    'structure.plan.object': 'An object validation plan requires an unambiguous properties map.',
    'structure.plan.cycle': 'The validation plan contains a cycle.',
    'structure.plan.collection':
        'A collection validation plan requires only kind and a reusable row schema.',
    'structure.plan.rowSchema': 'A collection validation plan row schema must be an object plan.',
    'structure.plan.kind': 'The validation plan node kind is unsupported.',
    'structure.plan.missing': 'The document node has no validation definition.',
    'structure.plan.unknown': 'The validation plan defines a nonexistent document property.',
    'structure.plan.kindMismatch':
        'The validation plan kind does not match the document node kind.',
    'structure.request':
        'Document validation requires exactly one document tree and one validation plan.',
    'structure.document.root': 'The root document node must be an object.',
    'definition.numeric.counter': '{name} must be a nonnegative safe integer counter.',
    'definition.numeric.counterLimit': '{name} exceeds the supported counter limit of 4096.',
    'validation.exactText': '{type} requires exact text.',
    'feedback.authoritativePending': 'Authoritative check pending.',
    'grid.generatedRow': 'Row {key}',
} as const);
export const VALIDATION_ES_MESSAGES = Object.freeze({
    'definition.integer.constraintLimit': 'La restricción de entero supera los 4096 caracteres.',
    'definition.integer.constraintSyntax':
        'Las restricciones de entero requieren texto entero en base diez con signo opcional.',
    'definition.integer.profile':
        'Se requiere una definición INTEGER compatible que declare la presencia y la admisión de nulos.',
    'definition.integer.capacity': 'La capacidad requiere bits (8, 16, 32 o 64) y signed.',
    'definition.integer.constraints': 'Restricciones INTEGER no compatibles.',
    'definition.numeric.bound':
        'Un límite requiere el valor como texto exacto y un booleano exclusive opcional.',
    'definition.integer.emptyInterval': 'El intervalo efectivo de INTEGER está vacío.',
    'definition.integer.divisor': 'multipleOf debe ser un entero positivo.',
    'definition.numeric.noMultiple':
        'El intervalo efectivo no contiene ningún valor múltiplo de multipleOf.',
    'definition.decimal.profile':
        'Una definición DECIMAL debe declarar la presencia, la admisión de nulos y la política de exponentes.',
    'definition.decimal.constraints': 'Restricciones DECIMAL no compatibles.',
    'definition.decimal.constraintText': 'Las restricciones DECIMAL requieren texto exacto.',
    'definition.decimal.constraintSyntax':
        'La sintaxis de la restricción DECIMAL o el límite de cálculo no es compatible.',
    'definition.decimal.emptyInterval': 'El intervalo efectivo de DECIMAL está vacío.',
    'definition.decimal.divisor': 'multipleOf debe ser un decimal positivo.',
    'definition.pattern.metadata':
        'Los metadatos del patrón requieren un dialecto compatible y el texto fuente exacto.',
    'definition.pattern.malformed': 'Declaración de patrón portable-ascii-v1 mal formada.',
    'definition.scalar.profile':
        'Se requiere una definición escalar compatible que declare la presencia y la admisión de nulos.',
    'definition.binary.profile': 'BINARY requiere el perfil base64 explícito.',
    'definition.text.constraints': 'Restricciones de texto no compatibles.',
    'definition.text.counter':
        'Las longitudes de texto deben ser contadores enteros seguros no negativos.',
    'definition.text.interval': 'La longitud mínima del texto supera la máxima.',
    'definition.enum.catalogue': 'ENUM requiere un catálogo ordenado de cadenas no vacío.',
    'definition.enum.choices':
        'Las opciones de ENUM deben ser cadenas Unicode bien formadas y únicas.',
    'definition.uuid.profile':
        'UUID debe declarar la presencia, la admisión de nulos y el uso de mayúsculas y minúsculas lower/either.',
    'definition.temporal.members':
        'Una definición temporal debe declarar la presencia, la admisión de nulos y los miembros de un perfil compatible.',
    'definition.temporal.profile': 'Perfil temporal no compatible.',
    'definition.temporal.fractionCounter':
        'fractionalDigits debe ser un entero seguro no negativo.',
    'definition.temporal.fractionLimit':
        'fractionalDigits admite como máximo siete dígitos de entrada.',
    'definition.temporal.constraints': 'Restricciones temporales no compatibles.',
    'definition.temporal.bound':
        'Un límite temporal requiere texto exacto y un booleano exclusive opcional.',
    'definition.temporal.boundProfile': 'El límite temporal no es válido para el perfil declarado.',
    'definition.temporal.emptyInterval':
        'El intervalo temporal no contiene ningún valor con la precisión declarada.',
    'validation.pattern.server': 'Este patrón requiere confirmación del servidor.',
    'validation.pattern.inputLimit':
        'La entrada del patrón local supera los 4096 valores escalares Unicode; se requiere confirmación del servidor.',
    'validation.pattern.unavailable':
        'La ejecución local del patrón no está disponible con la sintaxis o el perfil de cálculo compatibles; se requiere confirmación del servidor.',
    'validation.presence.required': 'La propiedad debe estar presente.',
    'validation.presence.null': 'No se permite un nulo explícito.',
    'validation.boolean.slot': 'BOOLEAN requiere una entrada de valor booleano.',
    'validation.uuid.format':
        'Introduzca un UUID canónico con guiones y el uso declarado de mayúsculas y minúsculas.',
    'validation.temporal.format':
        'Introduzca una fecha u hora válida según el perfil temporal declarado.',
    'validation.temporal.minimum':
        'El valor temporal es inferior al mínimo o coincide con un mínimo exclusivo.',
    'validation.temporal.maximum':
        'El valor temporal es superior al máximo o coincide con un máximo exclusivo.',
    'validation.binary.format':
        'Introduzca Base64 estándar canónico con el relleno correcto y sin espacios en blanco.',
    'validation.text.unicode': 'El texto contiene un sustituto Unicode aislado.',
    'validation.text.minimumLength': 'El texto es más corto que la longitud mínima declarada.',
    'validation.text.maximumLength': 'El texto es más largo que la longitud máxima declarada.',
    'validation.enum.choice': 'Seleccione una opción declarada.',
    'validation.pattern.mismatch': 'El texto completo no coincide con el patrón requerido.',
    'validation.integer.inputLimit': 'La entrada de entero supera los 4096 caracteres.',
    'validation.decimal.inputLimit': 'La entrada decimal supera los 4096 caracteres.',
    'validation.decimal.exponentLimit':
        'El exponente decimal supera el límite de cálculo compatible.',
    'validation.decimal.syntax':
        'Introduzca texto decimal con dígitos enteros y partes fraccionarias y de exponente completas según la política de exponentes declarada.',
    'validation.decimal.minimum':
        'El decimal es inferior al mínimo o coincide con un mínimo exclusivo.',
    'validation.decimal.maximum':
        'El decimal es superior al máximo o coincide con un máximo exclusivo.',
    'validation.decimal.precision': 'El decimal supera la precisión normalizada declarada.',
    'validation.decimal.scale': 'El decimal supera la escala normalizada declarada.',
    'validation.decimal.workLimit':
        'La comprobación de divisibilidad decimal supera el límite de cálculo aritmético compatible.',
    'validation.decimal.multiple': 'El decimal debe ser un múltiplo exacto del divisor declarado.',
    'validation.integer.syntax':
        'Introduzca texto entero en base diez con signo opcional, sin espacios en blanco, fracciones ni exponentes.',
    'validation.integer.capacity': 'El entero queda fuera de la capacidad efectiva.',
    'validation.integer.minimum':
        'El entero es inferior al mínimo declarado o coincide con un mínimo exclusivo.',
    'validation.integer.maximum':
        'El entero es superior al máximo declarado o coincide con un máximo exclusivo.',
    'validation.integer.multiple': 'El entero debe ser un múltiplo exacto del divisor declarado.',
    'structure.document.record': 'Un nodo del documento debe ser un objeto simple.',
    'structure.document.kind': 'El tipo de nodo del documento no es compatible.',
    'structure.document.members': 'El nodo del documento tiene miembros ausentes o no compatibles.',
    'structure.document.flags': 'Los indicadores de capacidad del documento deben ser booleanos.',
    'structure.document.equality':
        'Los metadatos de igualdad del campo del documento no son válidos.',
    'structure.document.input':
        'La entrada del campo del documento no es una entrada de edición compatible.',
    'structure.document.properties':
        'Un objeto del documento requiere un mapa de propiedades inequívoco.',
    'structure.document.collection':
        'Una colección del documento requiere indicadores de capacidad booleanos y un array de filas.',
    'structure.document.row':
        'Una fila de colección del documento requiere una clave única no vacía y un valor de objeto.',
    'structure.plan.record': 'Un nodo del plan de validación debe ser un objeto simple.',
    'structure.depth':
        'El documento o el plan de validación supera la profundidad estructural compatible.',
    'structure.plan.field':
        'Un plan de validación de campo requiere kind y definition, con opciones monetarias opcionales.',
    'definition.money.profile':
        'Un importe monetario requiere una definición DECIMAL y opciones de divisa válidas sin escala explícita.',
    'validation.money.currency': 'Selecciona una divisa válida para este importe.',
    'structure.plan.object':
        'Un plan de validación de objeto requiere un mapa de propiedades inequívoco.',
    'structure.plan.cycle': 'El plan de validación contiene un ciclo.',
    'structure.plan.collection':
        'Un plan de validación de colección requiere únicamente kind y un esquema de fila reutilizable.',
    'structure.plan.rowSchema':
        'El esquema de fila de un plan de validación de colección debe ser un plan de objeto.',
    'structure.plan.kind': 'El tipo de nodo del plan de validación no es compatible.',
    'structure.plan.missing': 'El nodo del documento no tiene definición de validación.',
    'structure.plan.unknown':
        'El plan de validación define una propiedad del documento inexistente.',
    'structure.plan.kindMismatch':
        'El tipo de plan de validación no coincide con el tipo de nodo del documento.',
    'structure.request':
        'La validación del documento requiere exactamente un árbol de documento y un plan de validación.',
    'structure.document.root': 'El nodo raíz del documento debe ser un objeto.',
    'definition.numeric.counter': '{name} debe ser un contador entero seguro no negativo.',
    'definition.numeric.counterLimit': '{name} supera el límite compatible de 4096.',
    'validation.exactText': '{type} requiere texto exacto.',
    'feedback.authoritativePending': 'Comprobación del servidor pendiente.',
    'grid.generatedRow': 'Fila {key}',
} satisfies Readonly<Record<keyof typeof VALIDATION_EN_MESSAGES, string>>);
/** A producer selects the meaning explicitly; English is never used as an identifier. */
export function validationMessage(
    id: keyof typeof VALIDATION_EN_MESSAGES,
    parameters?: AurMessageParameters,
): AurMessageDescriptor & { readonly fallback: string } {
    const snapshot = parameters === undefined ? undefined : Object.freeze({ ...parameters });
    return Object.freeze({
        id: 'aur.' + id,
        ...(snapshot ? { parameters: snapshot } : {}),
        fallback: VALIDATION_EN_MESSAGES[id],
    });
}
/** English compatibility projection, without regex execution or recursive substitution. */
export function validationMessageText(
    descriptor: AurMessageDescriptor & { readonly fallback: string },
): string {
    const template = descriptor.fallback;
    const snapshot = descriptor.parameters;
    let fallback = '';
    let cursor = 0;
    while (cursor < template.length) {
        const start = template.indexOf('{', cursor);
        const end = start < 0 ? -1 : template.indexOf('}', start);
        if (end < 0) {
            fallback += template.slice(cursor);
            break;
        }
        const name = template.slice(start + 1, end);
        fallback +=
            template.slice(cursor, start) +
            (snapshot && Object.hasOwn(snapshot, name)
                ? String(snapshot[name])
                : template.slice(start, end + 1));
        cursor = end + 1;
    }
    return fallback;
}
