import type { AurMessageDescriptor } from '../i18n/contracts.js';
import { validationMessage, validationMessageText } from './messages.js';
/** SPDX-License-Identifier: Apache-2.0 */
import type { PathSegment, ValuePath } from '../form/form-definition.js';
import { formPathKey } from '../form/value-path.js';
import { resolveAurMoneyProfile, type AurMoneySourceOptions } from '../i18n/money-source.js';
import { createAurMoneyProfile } from '../i18n/money-profile.js';
import { documentNodeProblem } from '../state/document-state.js';
import type {
    DocumentCollection,
    DocumentField,
    DocumentNodeProblem,
    DocumentObject,
} from '../state/document-state.js';
import {
    validateField,
    validateFieldDefinition,
    type DeferredCheck,
    type DefinitionDiagnostic,
    type FieldValidationRequest,
    type FieldValidationResult,
    type PatternDiagnostic,
    type ValidationIssue,
} from './validate-field.js';

export type ValidationFieldDefinition = FieldValidationRequest['definition'];

/** Field node of a declarative document validation plan. */
export interface FieldValidationPlan {
    readonly kind: 'field';
    readonly definition: ValidationFieldDefinition;
    /** Optional monetary policy for DECIMAL. Scale is derived from the currency. */
    readonly money?: AurMoneySourceOptions;
}

/** Object node of a declarative document validation plan. */
export interface ObjectValidationPlan {
    readonly kind: 'object';
    readonly properties: Readonly<Record<string, ValidationPlanNode>>;
}

/**
 * Collection node of a declarative document validation plan. The same row schema
 * applies to every row; heterogeneous row definitions are not supported yet.
 */
export interface CollectionValidationPlan {
    readonly kind: 'collection';
    readonly row: ObjectValidationPlan;
}

export type ValidationPlanNode =
    FieldValidationPlan | ObjectValidationPlan | CollectionValidationPlan;

export interface DocumentValidationRequest {
    readonly document: DocumentObject;
    readonly plan: ObjectValidationPlan;
}

export type DocumentValidationState = 'valid' | 'pending' | 'invalid' | 'definition-error';

export interface DocumentFieldValidation {
    readonly path: ValuePath;
    readonly result: FieldValidationResult;
}

export type DocumentStructureDiagnosticCode =
    | 'invalid-request'
    | 'invalid-document'
    | 'missing-definition'
    | 'unknown-definition'
    | 'kind-mismatch'
    | 'malformed-plan'
    | 'malformed-row-schema'
    | 'plan-cycle'
    | 'depth-limit';

/** Fatal structural plan diagnostics. Existing field definitions keep their own codes. */
export interface DocumentStructureDiagnostic {
    readonly source: 'definition';
    readonly code: DocumentStructureDiagnosticCode;
    readonly path: ValuePath;
    readonly message: string;
    readonly messageDescriptor?: AurMessageDescriptor;
}

export type DocumentDiagnostic = DefinitionDiagnostic | DocumentStructureDiagnostic;

/** An application-owned blocking rule result, associated with a current document path. */
export interface ApplicationValidationIssue {
    readonly source: 'application';
    readonly code: `application:${string}`;
    readonly path: ValuePath;
    readonly message: string;
    readonly messageDescriptor?: AurMessageDescriptor;
}
export type DocumentValidationIssue = ValidationIssue | ApplicationValidationIssue;

export interface DocumentValidationResult {
    readonly state: DocumentValidationState;
    readonly fields: readonly DocumentFieldValidation[];
    readonly issues: readonly DocumentValidationIssue[];
    readonly diagnostics: readonly DocumentDiagnostic[];
    readonly patternDiagnostics: readonly PatternDiagnostic[];
    readonly checks: readonly DeferredCheck[];
}

/** Synchronous, application-owned evaluation of the same immutable draft and local evidence. */
export type ApplicationDocumentValidator = (
    document: DocumentObject,
    local: DocumentValidationResult,
) => readonly ApplicationValidationIssue[];

interface Context {
    document?: DocumentObject;
    readonly fields: DocumentFieldValidation[];
    readonly issues: ValidationIssue[];
    readonly diagnostics: DocumentDiagnostic[];
    readonly patternDiagnostics: PatternDiagnostic[];
    readonly checks: DeferredCheck[];
    readonly admittedPlans: WeakSet<object>;
    readonly cyclicPlans: WeakSet<object>;
}

const MAX_DEPTH = 128;
const ROOT_PATH: ValuePath = Object.freeze([]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return (
        !!value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        [Object.prototype, null].includes(Object.getPrototypeOf(value))
    );
}
function exactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
    return (
        keys.every((key) => Object.hasOwn(value, key)) &&
        Reflect.ownKeys(value).every((key) => typeof key === 'string' && keys.includes(key))
    );
}
function propertyMap(value: unknown): value is Readonly<Record<string, unknown>> {
    return (
        isPlainRecord(value) &&
        Reflect.ownKeys(value).every((key) => typeof key === 'string' && key.trim().length > 0) &&
        Object.keys(value).length === Reflect.ownKeys(value).length
    );
}
function appendPath(path: ValuePath, segment: PathSegment): ValuePath {
    return Object.freeze([...path, Object.freeze({ ...segment })]);
}
function propertyPath(path: ValuePath, name: string): ValuePath {
    return appendPath(path, { kind: 'property', name });
}
function rowPath(path: ValuePath, key: string): ValuePath {
    return appendPath(path, { kind: 'row', key });
}
function segmentId(segment: PathSegment): string {
    return segment.kind === 'property' ? `property:${segment.name}` : `row:${segment.key}`;
}
function samePath(a: ValuePath, b: ValuePath): boolean {
    return (
        a.length === b.length &&
        a.every((segment, index) => segmentId(segment) === segmentId(b[index]!))
    );
}
function diagnostic(context: Context, value: DocumentDiagnostic): void {
    const duplicate = context.diagnostics.some(
        (existing) =>
            existing.source === value.source &&
            existing.code === value.code &&
            existing.message === value.message &&
            samePath(existing.path, value.path),
    );
    if (!duplicate) context.diagnostics.push(value);
}
function structure(
    context: Context,
    code: DocumentStructureDiagnosticCode,
    path: ValuePath,
    messageDescriptor: AurMessageDescriptor & { readonly fallback: string },
): void {
    diagnostic(
        context,
        Object.freeze({
            source: 'definition' as const,
            code,
            path,
            message: validationMessageText(messageDescriptor),
            messageDescriptor,
        }),
    );
}
function documentProblemMessage(
    problem: DocumentNodeProblem,
): AurMessageDescriptor & { readonly fallback: string } {
    switch (problem) {
        case 'not-record':
            return validationMessage('structure.document.record');
        case 'unsupported-kind':
            return validationMessage('structure.document.kind');
        case 'members':
            return validationMessage('structure.document.members');
        case 'flags':
            return validationMessage('structure.document.flags');
        case 'equality':
            return validationMessage('structure.document.equality');
        case 'input':
            return validationMessage('structure.document.input');
        case 'properties':
            return validationMessage('structure.document.properties');
        case 'collection':
            return validationMessage('structure.document.collection');
        case 'row':
            return validationMessage('structure.document.row');
    }
}
/** Validate money metadata independently of row existence or currency availability. */
function moneyPlanOptions(plan: FieldValidationPlan) {
    if (plan.definition?.type !== 'DECIMAL' || !isPlainRecord(plan.money))
        throw new Error('Money requires a DECIMAL plan and options');
    // Check the original definition before projecting monetary policy; a spread
    // must not drop admitted restrictions or turn invalid members into valid ones.
    if (validateFieldDefinition(plan.definition, []))
        throw new Error('Invalid monetary DECIMAL definition');
    const { required, nullable, allowExponent, constraints } = plan.definition;
    const policy = { required, nullable, allowExponent, constraints };
    const { currency, ...format } = plan.money;
    if (typeof currency !== 'string') {
        if (!isPlainRecord(currency) || !exactKeys(currency, ['path']))
            throw new Error('Invalid currency reference');
        formPathKey(currency.path as ValuePath);
    }
    // JPY has no base fraction digits. This checks reference metadata without
    // inventing a currency for the actual document or restricting its scale.
    const probe = createAurMoneyProfile(
        { ...format, currency: typeof currency === 'string' ? currency : 'JPY' },
        policy,
    );
    return { options: plan.money, policy, probe };
}

/** Internal common resolver used by document validation and presentation binding. */
export function resolveDocumentMoneyProfile(plan: FieldValidationPlan, document: DocumentObject) {
    const { options, policy } = moneyPlanOptions(plan);
    return resolveAurMoneyProfile(options, policy, document);
}

function moneyDefinitionDiagnostic(path: ValuePath): DefinitionDiagnostic {
    const messageDescriptor = validationMessage('definition.money.profile');
    return Object.freeze({
        source: 'definition',
        code: 'definition',
        path,
        message: validationMessageText(messageDescriptor),
        messageDescriptor,
    });
}

function inspectPlanNode(
    value: unknown,
    path: ValuePath,
    depth: number,
    schema: boolean,
    ancestors: Set<object>,
    context: Context,
): void {
    if (!isPlainRecord(value)) {
        structure(context, 'malformed-plan', path, validationMessage('structure.plan.record'));
        return;
    }
    if (depth > MAX_DEPTH) {
        structure(context, 'depth-limit', path, validationMessage('structure.depth'));
        return;
    }
    const kind = value['kind'];
    if (kind === 'field') {
        const hasMoney = Object.hasOwn(value, 'money');
        if (
            !exactKeys(value, hasMoney ? ['kind', 'definition', 'money'] : ['kind', 'definition'])
        ) {
            structure(context, 'malformed-plan', path, validationMessage('structure.plan.field'));
            return;
        }
        const fieldPlan = value as unknown as FieldValidationPlan;
        let definition = fieldPlan.definition;
        if (hasMoney) {
            try {
                const { options, probe } = moneyPlanOptions(fieldPlan);
                if (typeof options.currency === 'string') definition = probe.definition;
            } catch {
                diagnostic(context, moneyDefinitionDiagnostic(path));
                return;
            }
        }
        const diagnostics = validateFieldDefinition(definition, path);
        if (diagnostics) {
            for (const item of diagnostics) diagnostic(context, item);
            if (schema) return;
        }
        context.admittedPlans.add(value);
        return;
    }
    if (kind === 'object') {
        if (!exactKeys(value, ['kind', 'properties']) || !propertyMap(value['properties'])) {
            structure(context, 'malformed-plan', path, validationMessage('structure.plan.object'));
            return;
        }
        if (ancestors.has(value)) {
            context.cyclicPlans.add(value);
            structure(context, 'plan-cycle', path, validationMessage('structure.plan.cycle'));
            return;
        }
        context.admittedPlans.add(value);
        ancestors.add(value);
        try {
            const properties = value['properties'] as Readonly<Record<string, unknown>>;
            for (const name of Object.keys(properties).sort()) {
                inspectPlanNode(
                    properties[name],
                    propertyPath(path, name),
                    depth + 1,
                    schema,
                    ancestors,
                    context,
                );
            }
        } finally {
            ancestors.delete(value);
        }
        return;
    }
    if (kind === 'collection') {
        if (!exactKeys(value, ['kind', 'row'])) {
            structure(
                context,
                'malformed-plan',
                path,
                validationMessage('structure.plan.collection'),
            );
            return;
        }
        const row = value['row'];
        if (
            !isPlainRecord(row) ||
            row['kind'] !== 'object' ||
            !exactKeys(row, ['kind', 'properties']) ||
            !propertyMap(row['properties'])
        ) {
            structure(
                context,
                'malformed-row-schema',
                path,
                validationMessage('structure.plan.rowSchema'),
            );
            return;
        }
        if (ancestors.has(value)) {
            context.cyclicPlans.add(value);
            structure(context, 'plan-cycle', path, validationMessage('structure.plan.cycle'));
            return;
        }
        context.admittedPlans.add(value);
        ancestors.add(value);
        try {
            inspectPlanNode(row, path, depth + 1, true, ancestors, context);
        } finally {
            ancestors.delete(value);
        }
        return;
    }
    structure(context, 'malformed-plan', path, validationMessage('structure.plan.kind'));
}
function walkField(
    document: DocumentField,
    plan: FieldValidationPlan,
    path: ValuePath,
    context: Context,
): void {
    let result: FieldValidationResult;
    if (Object.hasOwn(plan, 'money')) {
        try {
            const resolution = resolveDocumentMoneyProfile(plan, context.document!);
            if (resolution.kind === 'resolved') {
                result = validateField({
                    definition: resolution.profile.definition,
                    input: document.input,
                    path,
                });
            } else {
                const messageDescriptor = validationMessage('validation.money.currency');
                const issue: ValidationIssue = Object.freeze({
                    source: 'local',
                    code: 'currency',
                    path,
                    message: validationMessageText(messageDescriptor),
                    messageDescriptor,
                });
                result = Object.freeze({
                    state: 'invalid',
                    issues: Object.freeze([issue] as const),
                });
            }
        } catch {
            result = Object.freeze({
                state: 'definition-error',
                diagnostics: Object.freeze([moneyDefinitionDiagnostic(path)] as const),
            });
        }
    } else {
        result = validateField({ definition: plan.definition, input: document.input, path });
    }
    context.fields.push(Object.freeze({ path, result }));
    if (result.state === 'invalid') {
        for (const issue of result.issues) context.issues.push(issue);
        if (result.checks) for (const check of result.checks) context.checks.push(check);
        if (result.diagnostics)
            for (const diagnostic of result.diagnostics)
                context.patternDiagnostics.push(diagnostic);
    } else if (result.state === 'pending') {
        for (const check of result.checks) context.checks.push(check);
        if (result.diagnostics)
            for (const diagnostic of result.diagnostics)
                context.patternDiagnostics.push(diagnostic);
    } else if (result.state === 'definition-error') {
        for (const item of result.diagnostics) diagnostic(context, item);
    }
}
function walkObject(
    document: DocumentObject,
    plan: ObjectValidationPlan,
    path: ValuePath,
    ancestors: Set<object>,
    context: Context,
): void {
    const properties = document.properties;
    const names = Array.from(
        new Set([...Object.keys(properties), ...Object.keys(plan.properties)]),
    ).sort();
    for (const name of names) {
        const childPath = propertyPath(path, name);
        const inDocument = Object.hasOwn(properties, name);
        const inPlan = Object.hasOwn(plan.properties, name);
        if (!inPlan) {
            structure(
                context,
                'missing-definition',
                childPath,
                validationMessage('structure.plan.missing'),
            );
            continue;
        }
        if (!inDocument) {
            structure(
                context,
                'unknown-definition',
                childPath,
                validationMessage('structure.plan.unknown'),
            );
            continue;
        }
        walkNode(properties[name], plan.properties[name], childPath, ancestors, context);
    }
}
function walkCollection(
    document: DocumentCollection,
    plan: CollectionValidationPlan,
    path: ValuePath,
    ancestors: Set<object>,
    context: Context,
): void {
    for (const row of document.rows) {
        walkNode(row.value, plan.row, rowPath(path, row.key), ancestors, context);
    }
}
function walkNode(
    document: unknown,
    plan: unknown,
    path: ValuePath,
    ancestors: Set<object>,
    context: Context,
): void {
    if (typeof plan !== 'object' || plan === null || !context.admittedPlans.has(plan)) return;
    if (context.cyclicPlans.has(plan)) return;
    const planNode = plan as ValidationPlanNode;
    const problem = documentNodeProblem(document);
    if (problem) {
        structure(context, 'invalid-document', path, documentProblemMessage(problem));
        return;
    }
    const kind = (document as { readonly kind: 'field' | 'object' | 'collection' }).kind;
    if (kind !== planNode.kind) {
        structure(context, 'kind-mismatch', path, validationMessage('structure.plan.kindMismatch'));
        return;
    }
    if (path.length > MAX_DEPTH) {
        structure(context, 'depth-limit', path, validationMessage('structure.depth'));
        return;
    }
    if ((planNode.kind === 'object' || planNode.kind === 'collection') && ancestors.has(plan)) {
        structure(context, 'plan-cycle', path, validationMessage('structure.plan.cycle'));
        return;
    }
    if (planNode.kind === 'field') {
        walkField(document as DocumentField, planNode, path, context);
        return;
    }
    ancestors.add(plan);
    try {
        if (planNode.kind === 'object') {
            walkObject(document as DocumentObject, planNode, path, ancestors, context);
        } else {
            walkCollection(document as DocumentCollection, planNode, path, ancestors, context);
        }
    } finally {
        ancestors.delete(plan);
    }
}
function documentValidationState(context: Context): DocumentValidationState {
    if (context.diagnostics.length) return 'definition-error';
    if (context.fields.some((field) => field.result.state === 'definition-error'))
        return 'definition-error';
    if (context.fields.some((field) => field.result.state === 'invalid')) return 'invalid';
    if (context.fields.some((field) => field.result.state === 'pending')) return 'pending';
    return 'valid';
}

/**
 * Deterministically validates a complete immutable document tree against a
 * separately supplied declarative plan. Never reads or mutates a DocumentState.
 */
export function validateDocument(request: DocumentValidationRequest): DocumentValidationResult {
    const context: Context = {
        fields: [],
        issues: [],
        diagnostics: [],
        patternDiagnostics: [],
        checks: [],
        admittedPlans: new WeakSet(),
        cyclicPlans: new WeakSet(),
    };
    if (!isPlainRecord(request) || !exactKeys(request, ['document', 'plan'])) {
        structure(context, 'invalid-request', ROOT_PATH, validationMessage('structure.request'));
    } else {
        const document = request['document'];
        const plan = request['plan'];
        inspectPlanNode(plan, ROOT_PATH, 0, false, new Set(), context);
        if (!isPlainRecord(document) || document['kind'] !== 'object') {
            structure(
                context,
                'invalid-document',
                ROOT_PATH,
                validationMessage('structure.document.root'),
            );
        } else {
            context.document = document as unknown as DocumentObject;
            walkNode(document, plan, ROOT_PATH, new Set(), context);
        }
    }
    return Object.freeze({
        state: documentValidationState(context),
        fields: Object.freeze([...context.fields]),
        issues: Object.freeze([...context.issues]),
        diagnostics: Object.freeze([...context.diagnostics]),
        patternDiagnostics: Object.freeze([...context.patternDiagnostics]),
        checks: Object.freeze([...context.checks]),
    });
}
