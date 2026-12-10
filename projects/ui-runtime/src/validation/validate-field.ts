import type { AurMessageDescriptor } from '../i18n/contracts.js';
import { validationMessage, validationMessageText } from './messages.js';
/** SPDX-License-Identifier: Apache-2.0 */
import type { PathSegment, ValuePath } from '../form/form-definition.js';
import type { EditingInput, ValueSlot } from '../state/document-state.js';
import { scalarLength, canonicalBase64 } from './scalar-values.js';
import { canonicalUuid, parseTemporal, temporalDomain } from './temporal-values.js';
import { compilePortable, matchPortable, type PatternDeferReason } from './portable-pattern.js';
import {
    integerMatch,
    numericTextLimit,
    parseNumeric,
    compareNumeric,
    numericMultipleOf,
    numericDimensions,
    type ExactNumeric,
} from '../state/numeric-syntax.js';

export interface IntegerBound {
    readonly value: string;
    readonly exclusive?: boolean;
}
export interface IntegerFieldDefinition {
    readonly type: 'INTEGER';
    readonly required: boolean;
    readonly nullable: boolean;
    readonly capacity?: { readonly bits: 8 | 16 | 32 | 64; readonly signed: boolean };
    readonly constraints?: {
        readonly minimum?: IntegerBound;
        readonly maximum?: IntegerBound;
        readonly multipleOf?: string;
    };
}
export type DecimalBound = IntegerBound;
export interface DecimalFieldDefinition {
    readonly type: 'DECIMAL';
    readonly required: boolean;
    readonly nullable: boolean;
    readonly allowExponent: boolean;
    readonly constraints?: {
        readonly minimum?: DecimalBound;
        readonly maximum?: DecimalBound;
        readonly multipleOf?: string;
        readonly precision?: number;
        readonly scale?: number;
    };
}
export type PatternConstraint =
    | { readonly dialect: 'portable-ascii-v1'; readonly source: string }
    | { readonly dialect: 'server'; readonly source: string };
export interface TextConstraints {
    readonly minimumLength?: number;
    readonly maximumLength?: number;
    readonly pattern?: PatternConstraint;
}
interface ScalarDefinition {
    readonly required: boolean;
    readonly nullable: boolean;
}
export interface StringFieldDefinition extends ScalarDefinition {
    readonly type: 'STRING';
    readonly constraints?: TextConstraints;
}
export interface TextFieldDefinition extends ScalarDefinition {
    readonly type: 'TEXT';
    readonly constraints?: TextConstraints;
}
export interface BooleanFieldDefinition extends ScalarDefinition {
    readonly type: 'BOOLEAN';
}
export interface EnumFieldDefinition extends ScalarDefinition {
    readonly type: 'ENUM';
    readonly choices: readonly string[];
    readonly constraints?: TextConstraints;
}
export interface BinaryFieldDefinition extends ScalarDefinition {
    readonly type: 'BINARY';
    readonly format: 'base64';
}
export interface UuidFieldDefinition extends ScalarDefinition {
    readonly type: 'UUID';
    readonly casing: 'lower' | 'either';
}
export type TemporalBound = IntegerBound;
export interface TemporalConstraints {
    readonly minimum?: TemporalBound;
    readonly maximum?: TemporalBound;
}
export interface DateFieldDefinition extends ScalarDefinition {
    readonly type: 'DATE';
    readonly format: 'gregorian-date';
    readonly constraints?: TemporalConstraints;
}
export interface TimeFieldDefinition extends ScalarDefinition {
    readonly type: 'TIME';
    readonly format: 'local-time';
    /** Maximum accepted input fraction digits, not an output-normalization request. */
    readonly fractionalDigits: number;
    readonly constraints?: TemporalConstraints;
}
export interface DateTimeFieldDefinition extends ScalarDefinition {
    readonly type: 'DATETIME';
    readonly format: 'offset-instant';
    /** Maximum accepted input fraction digits, from zero through seven. */
    readonly fractionalDigits: number;
    readonly constraints?: TemporalConstraints;
}
type TemporalFieldDefinition = DateFieldDefinition | TimeFieldDefinition | DateTimeFieldDefinition;
type ScalarFieldDefinition =
    | StringFieldDefinition
    | TextFieldDefinition
    | BooleanFieldDefinition
    | EnumFieldDefinition
    | BinaryFieldDefinition;
export type LocalValidationCode =
    | 'required'
    | 'null-not-allowed'
    | 'type'
    | 'integer-syntax'
    | 'integer-range'
    | 'decimal-syntax'
    | 'currency'
    | 'precision'
    | 'scale'
    | 'work-limit'
    | 'minimum'
    | 'maximum'
    | 'multiple-of'
    | 'input-limit'
    | 'minimum-length'
    | 'maximum-length'
    | 'invalid-unicode'
    | 'enum'
    | 'binary-format'
    | 'uuid-format'
    | 'date-format'
    | 'time-format'
    | 'datetime-format'
    | 'pattern';
export type DefinitionDiagnosticCode =
    | 'definition'
    | 'capacity'
    | 'constraint'
    | 'constraint-limit'
    | 'multiple-of-definition'
    | 'contradictory-bounds';
export interface ValidationIssue {
    readonly source: 'local';
    readonly code: LocalValidationCode;
    readonly path: ValuePath;
    readonly message: string;
    readonly messageDescriptor?: AurMessageDescriptor;
}
export interface DefinitionDiagnostic {
    readonly source: 'definition';
    readonly code: DefinitionDiagnosticCode;
    readonly path: ValuePath;
    readonly message: string;
    readonly messageDescriptor?: AurMessageDescriptor;
}
export interface DeferredCheck {
    readonly reason: 'server-pattern';
    readonly path: ValuePath;
}
export type PatternDiagnosticCode =
    | 'pattern-server-only'
    | 'pattern-unsupported'
    | 'pattern-source-limit'
    | 'pattern-prefix-limit'
    | 'pattern-repetition-limit'
    | 'pattern-input-limit';
/** Nonfatal execution information, distinct from invalid field metadata. */
export interface PatternDiagnostic {
    readonly source: 'pattern';
    readonly code: PatternDiagnosticCode;
    readonly path: ValuePath;
    readonly message: string;
    readonly messageDescriptor?: AurMessageDescriptor;
}
interface DeferredEvidence {
    readonly checks?: readonly [DeferredCheck, ...DeferredCheck[]];
    readonly diagnostics?: readonly [PatternDiagnostic, ...PatternDiagnostic[]];
}
export type FieldValidationResult =
    | { readonly state: 'valid'; readonly parsed: ValueSlot }
    | ({
          readonly state: 'invalid';
          readonly issues: readonly [ValidationIssue, ...ValidationIssue[]];
      } & DeferredEvidence)
    | {
          readonly state: 'pending';
          readonly parsed: ValueSlot;
          readonly checks: readonly [DeferredCheck, ...DeferredCheck[]];
          readonly diagnostics?: readonly [PatternDiagnostic, ...PatternDiagnostic[]];
      }
    | {
          readonly state: 'definition-error';
          readonly diagnostics: readonly [DefinitionDiagnostic, ...DefinitionDiagnostic[]];
      };
export interface FieldValidationRequest {
    readonly definition:
        | IntegerFieldDefinition
        | DecimalFieldDefinition
        | ScalarFieldDefinition
        | UuidFieldDefinition
        | TemporalFieldDefinition;
    readonly input: EditingInput;
    readonly path: ValuePath;
}

function shape(
    value: unknown,
    required: string[],
    optional: string[] = [],
): value is Record<string, unknown> {
    return (
        !!value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
        required.every((key) => Object.hasOwn(value, key)) &&
        Reflect.ownKeys(value).every(
            (key) => typeof key === 'string' && [...required, ...optional].includes(key),
        )
    );
}
function freezePath(path: ValuePath, allowEmpty: boolean): ValuePath {
    if (!Array.isArray(path) || (!allowEmpty && !path.length) || path.length > 128)
        throw new Error('Invalid validation path');
    return Object.freeze(
        Array.from(path, (part: PathSegment) => {
            if (!shape(part, ['kind', part?.kind === 'property' ? 'name' : 'key']))
                throw new Error('Invalid validation path');
            const id = part.kind === 'property' ? part.name : part.key;
            if (!['property', 'row'].includes(part.kind) || typeof id !== 'string' || !id.trim())
                throw new Error('Invalid validation path');
            return Object.freeze({ ...part });
        }),
    );
}
function snapshotPath(path: ValuePath): ValuePath {
    return freezePath(path, false);
}
function schemaPath(path: ValuePath): ValuePath {
    return freezePath(path, true);
}
class DefinitionError extends Error {
    constructor(
        readonly code: DefinitionDiagnosticCode,
        readonly messageDescriptor: AurMessageDescriptor & { readonly fallback: string },
    ) {
        super(validationMessageText(messageDescriptor));
    }
}
function definitionError(
    code: DefinitionDiagnosticCode,
    message: AurMessageDescriptor & { readonly fallback: string },
): never {
    throw new DefinitionError(code, message);
}
function constraintInteger(value: unknown): bigint {
    if (typeof value === 'string' && value.length > numericTextLimit)
        definitionError(
            'constraint-limit',
            validationMessage('definition.integer.constraintLimit'),
        );
    if (typeof value !== 'string' || !integerMatch(value))
        definitionError('constraint', validationMessage('definition.integer.constraintSyntax'));
    return BigInt(value);
}
function resolveInteger(definition: IntegerFieldDefinition) {
    if (
        !shape(definition, ['type', 'required', 'nullable'], ['capacity', 'constraints']) ||
        definition.type !== 'INTEGER' ||
        typeof definition.required !== 'boolean' ||
        typeof definition.nullable !== 'boolean'
    )
        definitionError('definition', validationMessage('definition.integer.profile'));
    let intrinsicMin: bigint | undefined, intrinsicMax: bigint | undefined;
    if (definition.capacity !== undefined) {
        const c = definition.capacity;
        if (
            !shape(c, ['bits', 'signed']) ||
            ![8, 16, 32, 64].includes(c.bits) ||
            typeof c.signed !== 'boolean'
        )
            definitionError('capacity', validationMessage('definition.integer.capacity'));
        const power = 1n << BigInt(c.signed ? c.bits - 1 : c.bits);
        intrinsicMin = c.signed ? -power : 0n;
        intrinsicMax = power - 1n;
    }
    const constraints = definition.constraints;
    if (constraints !== undefined && !shape(constraints, [], ['minimum', 'maximum', 'multipleOf']))
        definitionError('constraint', validationMessage('definition.integer.constraints'));
    function bound(value: IntegerBound | undefined): bigint | undefined {
        if (value === undefined) return undefined;
        if (
            !shape(value, ['value'], ['exclusive']) ||
            (value.exclusive !== undefined && typeof value.exclusive !== 'boolean')
        )
            definitionError('constraint', validationMessage('definition.numeric.bound'));
        return constraintInteger(value.value);
    }
    const minimum = bound(constraints?.minimum),
        maximum = bound(constraints?.maximum);
    const min =
        minimum === undefined ? undefined : minimum + (constraints?.minimum?.exclusive ? 1n : 0n);
    const max =
        maximum === undefined ? undefined : maximum - (constraints?.maximum?.exclusive ? 1n : 0n);
    let low = intrinsicMin,
        high = intrinsicMax;
    if (min !== undefined && (low === undefined || min > low)) low = min;
    if (max !== undefined && (high === undefined || max < high)) high = max;
    if (low !== undefined && high !== undefined && low > high)
        definitionError(
            'contradictory-bounds',
            validationMessage('definition.integer.emptyInterval'),
        );
    let divisor: bigint | undefined;
    if (constraints?.multipleOf !== undefined) {
        divisor = constraintInteger(constraints.multipleOf);
        if (divisor <= 0n)
            definitionError(
                'multiple-of-definition',
                validationMessage('definition.integer.divisor'),
            );
        // Detect an empty discrete domain without iterating or expanding powers.
        if (low !== undefined && high !== undefined) {
            const remainder = low % divisor;
            const first =
                low + (remainder === 0n ? 0n : remainder < 0n ? -remainder : divisor - remainder);
            if (first > high)
                definitionError(
                    'contradictory-bounds',
                    validationMessage('definition.numeric.noMultiple'),
                );
        }
    }
    return {
        family: 'numeric' as const,
        type: 'INTEGER' as const,
        intrinsicMin,
        intrinsicMax,
        min,
        max,
        divisor,
    };
}

function resolveDecimal(definition: DecimalFieldDefinition) {
    if (
        !shape(definition, ['type', 'required', 'nullable', 'allowExponent'], ['constraints']) ||
        definition.type !== 'DECIMAL' ||
        typeof definition.required !== 'boolean' ||
        typeof definition.nullable !== 'boolean' ||
        typeof definition.allowExponent !== 'boolean'
    )
        definitionError('definition', validationMessage('definition.decimal.profile'));
    const constraints = definition.constraints;
    if (
        constraints !== undefined &&
        !shape(constraints, [], ['minimum', 'maximum', 'multipleOf', 'precision', 'scale'])
    )
        definitionError('constraint', validationMessage('definition.decimal.constraints'));
    function decimal(value: unknown): ExactNumeric {
        if (typeof value !== 'string')
            definitionError('constraint', validationMessage('definition.decimal.constraintText'));
        const parsed = parseNumeric(value, definition);
        if (!parsed.ok)
            definitionError(
                parsed.reason === 'limit' ? 'constraint-limit' : 'constraint',
                validationMessage('definition.decimal.constraintSyntax'),
            );
        return parsed.value;
    }
    function bound(value: DecimalBound | undefined) {
        if (value === undefined) return undefined;
        if (
            !shape(value, ['value'], ['exclusive']) ||
            (value.exclusive !== undefined && typeof value.exclusive !== 'boolean')
        )
            definitionError('constraint', validationMessage('definition.numeric.bound'));
        return { value: decimal(value.value), exclusive: value.exclusive === true };
    }
    function counter(value: number | undefined, name: string): bigint | undefined {
        if (value === undefined) return undefined;
        if (!Number.isSafeInteger(value) || value < 0)
            definitionError(
                'constraint',
                validationMessage('definition.numeric.counter', { name }),
            );
        if (value > numericTextLimit)
            definitionError(
                'constraint-limit',
                validationMessage('definition.numeric.counterLimit', { name }),
            );
        return BigInt(value);
    }
    const minimum = bound(constraints?.minimum),
        maximum = bound(constraints?.maximum);
    if (minimum && maximum) {
        const order = compareNumeric(minimum.value, maximum.value);
        if (order > 0 || (order === 0 && (minimum.exclusive || maximum.exclusive)))
            definitionError(
                'contradictory-bounds',
                validationMessage('definition.decimal.emptyInterval'),
            );
    }
    const divisor =
        constraints?.multipleOf === undefined ? undefined : decimal(constraints.multipleOf);
    if (divisor && divisor.sign !== 1)
        definitionError('multiple-of-definition', validationMessage('definition.decimal.divisor'));
    return {
        type: 'DECIMAL' as const,
        family: 'numeric' as const,
        allowExponent: definition.allowExponent,
        minimum,
        maximum,
        divisor,
        precision: counter(constraints?.precision, 'precision'),
        scale: counter(constraints?.scale, 'scale'),
    };
}
function resolvePattern(value: unknown) {
    if (value === undefined) return undefined;
    if (
        !shape(value, ['dialect', 'source']) ||
        typeof value['source'] !== 'string' ||
        (value['dialect'] !== 'portable-ascii-v1' && value['dialect'] !== 'server')
    )
        definitionError('constraint', validationMessage('definition.pattern.metadata'));
    if (value['dialect'] === 'server')
        return { state: 'deferred' as const, reason: 'server-only' as const };
    const compilation = compilePortable(value['source']);
    if (compilation.state === 'malformed')
        definitionError('constraint', validationMessage('definition.pattern.malformed'));
    return compilation;
}
function resolveScalar(definition: ScalarFieldDefinition) {
    const type = definition.type;
    const required = [
        'type',
        'required',
        'nullable',
        ...(type === 'ENUM' ? ['choices'] : type === 'BINARY' ? ['format'] : []),
    ];
    const textual = type === 'STRING' || type === 'TEXT' || type === 'ENUM';
    if (
        !shape(definition, required, textual ? ['constraints'] : []) ||
        typeof definition.required !== 'boolean' ||
        typeof definition.nullable !== 'boolean'
    )
        definitionError('definition', validationMessage('definition.scalar.profile'));
    if (type === 'BINARY' && definition.format !== 'base64')
        definitionError('definition', validationMessage('definition.binary.profile'));
    const constraints = 'constraints' in definition ? definition.constraints : undefined;
    if (
        constraints !== undefined &&
        !shape(constraints, [], ['minimumLength', 'maximumLength', 'pattern'])
    )
        definitionError('constraint', validationMessage('definition.text.constraints'));
    function counter(value: unknown): number | undefined {
        if (value === undefined) return undefined;
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
            definitionError('constraint', validationMessage('definition.text.counter'));
        return value;
    }
    const minimumLength = counter(constraints?.['minimumLength']),
        maximumLength = counter(constraints?.['maximumLength']);
    if (minimumLength !== undefined && maximumLength !== undefined && minimumLength > maximumLength)
        definitionError('constraint', validationMessage('definition.text.interval'));
    let choices: Set<string> | undefined;
    if (type === 'ENUM') {
        if (!Array.isArray(definition.choices) || !definition.choices.length)
            definitionError('definition', validationMessage('definition.enum.catalogue'));
        choices = new Set<string>();
        for (const choice of definition.choices) {
            if (
                typeof choice !== 'string' ||
                scalarLength(choice) === undefined ||
                choices.has(choice)
            )
                definitionError('definition', validationMessage('definition.enum.choices'));
            choices.add(choice);
        }
    }
    const pattern = resolvePattern(constraints?.['pattern']);
    return { family: 'scalar' as const, type, minimumLength, maximumLength, choices, pattern };
}
function resolveUuid(definition: UuidFieldDefinition) {
    if (
        !shape(definition, ['type', 'required', 'nullable', 'casing']) ||
        typeof definition.required !== 'boolean' ||
        typeof definition.nullable !== 'boolean' ||
        (definition.casing !== 'lower' && definition.casing !== 'either')
    )
        definitionError('definition', validationMessage('definition.uuid.profile'));
    return { family: 'uuid' as const, type: 'UUID' as const, casing: definition.casing };
}
function resolveTemporal(definition: TemporalFieldDefinition) {
    const type = definition.type;
    if (
        !shape(
            definition,
            [
                'type',
                'required',
                'nullable',
                'format',
                ...(type === 'DATE' ? [] : ['fractionalDigits']),
            ],
            ['constraints'],
        ) ||
        typeof definition.required !== 'boolean' ||
        typeof definition.nullable !== 'boolean'
    )
        definitionError('definition', validationMessage('definition.temporal.members'));
    const expected =
        type === 'DATE' ? 'gregorian-date' : type === 'TIME' ? 'local-time' : 'offset-instant';
    if (definition.format !== expected)
        definitionError('definition', validationMessage('definition.temporal.profile'));
    const fractionalDigits = type === 'DATE' ? 0 : definition.fractionalDigits;
    if (!Number.isSafeInteger(fractionalDigits) || fractionalDigits < 0)
        definitionError('definition', validationMessage('definition.temporal.fractionCounter'));
    if (fractionalDigits > 7)
        definitionError('constraint-limit', validationMessage('definition.temporal.fractionLimit'));
    const constraints = definition.constraints;
    if (constraints !== undefined && !shape(constraints, [], ['minimum', 'maximum']))
        definitionError('constraint', validationMessage('definition.temporal.constraints'));
    function bound(value: unknown) {
        if (value === undefined) return undefined;
        if (
            !shape(value, ['value'], ['exclusive']) ||
            typeof value['value'] !== 'string' ||
            (value['exclusive'] !== undefined && typeof value['exclusive'] !== 'boolean')
        )
            definitionError('constraint', validationMessage('definition.temporal.bound'));
        const parsed = parseTemporal(value['value'], type, fractionalDigits);
        if (parsed === undefined)
            definitionError('constraint', validationMessage('definition.temporal.boundProfile'));
        return { value: parsed, exclusive: value['exclusive'] === true };
    }
    const minimum = bound(constraints?.['minimum']),
        maximum = bound(constraints?.['maximum']);
    const domain = temporalDomain(type, fractionalDigits);
    const low = minimum ? minimum.value + (minimum.exclusive ? domain.step : 0n) : domain.minimum;
    const high = maximum ? maximum.value - (maximum.exclusive ? domain.step : 0n) : domain.maximum;
    if (low > high)
        definitionError(
            'contradictory-bounds',
            validationMessage('definition.temporal.emptyInterval'),
        );
    const code =
        type === 'DATE'
            ? ('date-format' as const)
            : type === 'TIME'
              ? ('time-format' as const)
              : ('datetime-format' as const);
    return { family: 'temporal' as const, type, fractionalDigits, minimum, maximum, code };
}
function resolve(definition: FieldValidationRequest['definition']) {
    switch (definition?.type) {
        case 'DECIMAL':
            return resolveDecimal(definition);
        case 'UUID':
            return resolveUuid(definition);
        case 'DATE':
        case 'TIME':
        case 'DATETIME':
            return resolveTemporal(definition);
        case 'STRING':
        case 'TEXT':
        case 'BOOLEAN':
        case 'ENUM':
        case 'BINARY':
            return resolveScalar(definition);
        default:
            return resolveInteger(definition as IntegerFieldDefinition);
    }
}
type DefinitionResolution =
    | { readonly resolved: ReturnType<typeof resolve> }
    | { readonly diagnostics: readonly [DefinitionDiagnostic, ...DefinitionDiagnostic[]] };
function resolveDefinition(
    definition: FieldValidationRequest['definition'],
    path: ValuePath,
): DefinitionResolution {
    try {
        return { resolved: resolve(definition) };
    } catch (error) {
        if (!(error instanceof DefinitionError)) throw error;
        const diagnostic = Object.freeze({
            source: 'definition' as const,
            code: error.code,
            path,
            message: error.message,
            messageDescriptor: error.messageDescriptor,
        });
        return { diagnostics: Object.freeze([diagnostic] as const) };
    }
}
/**
 * Resolves only a field-plan definition without fabricating an editing input.
 * Diagnostic paths may be schema paths and need not identify a document row.
 */
export function validateFieldDefinition(
    definition: FieldValidationRequest['definition'],
    path: ValuePath,
): readonly [DefinitionDiagnostic, ...DefinitionDiagnostic[]] | undefined {
    const resolution = resolveDefinition(definition, schemaPath(path));
    return 'diagnostics' in resolution ? resolution.diagnostics : undefined;
}

/** Pure local validation for the implemented semantic types. Never modifies editing state. */
export function validateField(request: FieldValidationRequest): FieldValidationResult {
    const path = snapshotPath(request.path);
    const resolution = resolveDefinition(request.definition, path);
    if ('diagnostics' in resolution)
        return Object.freeze({
            state: 'definition-error',
            diagnostics: resolution.diagnostics,
        });
    const resolved = resolution.resolved;
    const issues: ValidationIssue[] = [];
    let checks: readonly [DeferredCheck, ...DeferredCheck[]] | undefined;
    let patternDiagnostics: readonly [PatternDiagnostic, ...PatternDiagnostic[]] | undefined;
    const defer = (reason: PatternDeferReason | 'server-only' | 'input-limit') => {
        const codes = {
            'server-only': 'pattern-server-only',
            unsupported: 'pattern-unsupported',
            'source-limit': 'pattern-source-limit',
            'prefix-limit': 'pattern-prefix-limit',
            'repetition-limit': 'pattern-repetition-limit',
            'input-limit': 'pattern-input-limit',
        } as const;
        checks = Object.freeze([
            Object.freeze({ reason: 'server-pattern' as const, path }),
        ] as const);
        const messageDescriptor =
            reason === 'server-only'
                ? validationMessage('validation.pattern.server')
                : reason === 'input-limit'
                  ? validationMessage('validation.pattern.inputLimit')
                  : validationMessage('validation.pattern.unavailable');
        patternDiagnostics = Object.freeze([
            Object.freeze({
                source: 'pattern' as const,
                code: codes[reason],
                path,
                message: validationMessageText(messageDescriptor),
                messageDescriptor,
            }),
        ] as const);
    };
    const issue = (
        code: LocalValidationCode,
        messageDescriptor: AurMessageDescriptor & { readonly fallback: string },
    ) =>
        issues.push(
            Object.freeze({
                source: 'local',
                code,
                path,
                message: validationMessageText(messageDescriptor),
                messageDescriptor,
            }),
        );
    const invalid = (): FieldValidationResult =>
        Object.freeze({
            state: 'invalid',
            issues: Object.freeze(issues) as readonly [ValidationIssue, ...ValidationIssue[]],
            ...(checks ? { checks, diagnostics: patternDiagnostics } : {}),
        });
    const valid = (parsed: ValueSlot): FieldValidationResult =>
        checks
            ? Object.freeze({
                  state: 'pending',
                  parsed: Object.freeze(parsed),
                  checks,
                  diagnostics: patternDiagnostics,
              })
            : Object.freeze({ state: 'valid', parsed: Object.freeze(parsed) });
    const input = request.input;
    if (shape(input, ['kind']) && input.kind === 'absent') {
        if (!request.definition.required) return valid({ kind: 'absent' });
        issue('required', validationMessage('validation.presence.required'));
        return invalid();
    }
    if (shape(input, ['kind', 'value']) && input.kind === 'value' && input.value === null) {
        if (request.definition.nullable) return valid({ kind: 'value', value: null });
        issue('null-not-allowed', validationMessage('validation.presence.null'));
        return invalid();
    }
    if (resolved.type === 'BOOLEAN') {
        if (
            shape(input, ['kind', 'value']) &&
            input.kind === 'value' &&
            typeof input.value === 'boolean'
        )
            return valid({ kind: 'value', value: input.value });
        issue('type', validationMessage('validation.boolean.slot'));
        return invalid();
    }
    const text =
        shape(input, ['kind', 'text']) && input.kind === 'raw'
            ? input.text
            : shape(input, ['kind', 'value']) && input.kind === 'value'
              ? input.value
              : undefined;
    if (typeof text !== 'string') {
        issue('type', validationMessage('validation.exactText', { type: resolved.type }));
        return invalid();
    }
    if (resolved.family === 'uuid') {
        if (!canonicalUuid(text, resolved.casing))
            issue('uuid-format', validationMessage('validation.uuid.format'));
        return issues.length ? invalid() : valid({ kind: 'value', value: text });
    }
    if (resolved.family === 'temporal') {
        const value = parseTemporal(text, resolved.type, resolved.fractionalDigits);
        if (value === undefined) {
            issue(resolved.code, validationMessage('validation.temporal.format'));
            return invalid();
        }
        if (
            resolved.minimum &&
            (value < resolved.minimum.value ||
                (value === resolved.minimum.value && resolved.minimum.exclusive))
        )
            issue('minimum', validationMessage('validation.temporal.minimum'));
        if (
            resolved.maximum &&
            (value > resolved.maximum.value ||
                (value === resolved.maximum.value && resolved.maximum.exclusive))
        )
            issue('maximum', validationMessage('validation.temporal.maximum'));
        return issues.length ? invalid() : valid({ kind: 'value', value: text });
    }
    if (resolved.family === 'scalar') {
        if (resolved.type === 'BINARY') {
            if (!canonicalBase64(text))
                issue('binary-format', validationMessage('validation.binary.format'));
        } else {
            if (resolved.pattern?.state === 'deferred') defer(resolved.pattern.reason);
            const length = scalarLength(text);
            if (length === undefined) {
                issue('invalid-unicode', validationMessage('validation.text.unicode'));
                return invalid();
            }
            if (resolved.minimumLength !== undefined && length < resolved.minimumLength)
                issue('minimum-length', validationMessage('validation.text.minimumLength'));
            if (resolved.maximumLength !== undefined && length > resolved.maximumLength)
                issue('maximum-length', validationMessage('validation.text.maximumLength'));
            if (resolved.type === 'ENUM' && !resolved.choices!.has(text))
                issue('enum', validationMessage('validation.enum.choice'));
            if (resolved.pattern?.state === 'compiled') {
                if (length > 4096) defer('input-limit');
                else if (matchPortable(resolved.pattern.program, text) !== 'matched')
                    issue('pattern', validationMessage('validation.pattern.mismatch'));
            }
        }
        return issues.length ? invalid() : valid({ kind: 'value', value: text });
    }
    if (text.length > numericTextLimit) {
        issue(
            'input-limit',
            resolved.type === 'INTEGER'
                ? validationMessage('validation.integer.inputLimit')
                : validationMessage('validation.decimal.inputLimit'),
        );
        return invalid();
    }
    if (resolved.type === 'DECIMAL') {
        const parsed = parseNumeric(text, resolved);
        if (!parsed.ok) {
            issue(
                parsed.reason === 'limit' ? 'input-limit' : 'decimal-syntax',
                parsed.reason === 'limit'
                    ? validationMessage('validation.decimal.exponentLimit')
                    : validationMessage('validation.decimal.syntax'),
            );
            return invalid();
        }
        const value = parsed.value;
        const { minimum, maximum, divisor, precision, scale } = resolved;
        if (minimum) {
            const order = compareNumeric(value, minimum.value);
            if (order < 0 || (order === 0 && minimum.exclusive))
                issue('minimum', validationMessage('validation.decimal.minimum'));
        }
        if (maximum) {
            const order = compareNumeric(value, maximum.value);
            if (order > 0 || (order === 0 && maximum.exclusive))
                issue('maximum', validationMessage('validation.decimal.maximum'));
        }
        const dimensions = numericDimensions(value);
        if (precision !== undefined && dimensions.precision > precision)
            issue('precision', validationMessage('validation.decimal.precision'));
        if (scale !== undefined && dimensions.scale > scale)
            issue('scale', validationMessage('validation.decimal.scale'));
        if (divisor) {
            const multiple = numericMultipleOf(value, divisor);
            if (multiple === undefined)
                issue('work-limit', validationMessage('validation.decimal.workLimit'));
            else if (!multiple)
                issue('multiple-of', validationMessage('validation.decimal.multiple'));
        }
        return issues.length ? invalid() : valid({ kind: 'value', value: text });
    }
    if (!integerMatch(text)) {
        issue('integer-syntax', validationMessage('validation.integer.syntax'));
        return invalid();
    }
    const value = BigInt(text);
    const { intrinsicMin, intrinsicMax, min, max, divisor } = resolved;
    if (
        (intrinsicMin !== undefined && value < intrinsicMin) ||
        (intrinsicMax !== undefined && value > intrinsicMax)
    )
        issue('integer-range', validationMessage('validation.integer.capacity'));
    if (min !== undefined && value < min)
        issue('minimum', validationMessage('validation.integer.minimum'));
    if (max !== undefined && value > max)
        issue('maximum', validationMessage('validation.integer.maximum'));
    if (divisor !== undefined && value % divisor !== 0n)
        issue('multiple-of', validationMessage('validation.integer.multiple'));
    return issues.length ? invalid() : valid({ kind: 'value', value: text });
}
