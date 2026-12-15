/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldValue } from '../field-types/renderer-context.js';
import type { FormDefinition, ValuePath } from '../form/form-definition.js';
import { assertActionCatalogueData, snapshotActionParameters } from '../form/action-parameters.js';
import { formPathKey } from '../form/value-path.js';
import {
    assertDocumentState,
    type DocumentNode,
    type DocumentState,
} from '../state/document-state.js';
import {
    detailBusinessActions,
    type DetailGridActionSelection,
} from '../grid/detail-business-actions.js';
import { snapshotGridPath, validateGrid, type DetailGridContext } from '../grid/grid-definition.js';
import { validateDocument, type ObjectValidationPlan } from '../validation/validate-document.js';
import type { DeferredCheck } from '../validation/validate-field.js';

export interface DocumentActionRequest {
    readonly definition: FormDefinition;
    readonly actionId: string;
    readonly state: DocumentState;
    readonly plan: ObjectValidationPlan;
}
export type DocumentActionDiagnosticCode =
    | 'unavailable-origin'
    | 'unknown-action'
    | 'disabled-action'
    | 'not-parameterized'
    | 'unavailable-field'
    | 'definition-error'
    | 'invalid-value'
    | 'missing-value'
    | 'null-not-allowed'
    | 'deferred-check';
export interface DocumentActionDiagnostic {
    readonly code: DocumentActionDiagnosticCode;
    readonly parameter?: string;
    readonly path?: ValuePath;
}
/** Local intent only. The consumer owns transport, request identity and execution. */
export interface DocumentActionIntent {
    readonly formId: string;
    readonly actionId: string;
    readonly revision: number;
    readonly inputs: Readonly<Record<string, FieldValue>>;
    readonly checks: readonly DeferredCheck[];
    readonly origin?: DetailGridActionSelection;
}
export type DocumentActionResult =
    | { readonly kind: 'ready'; readonly intent: DocumentActionIntent }
    | { readonly kind: 'blocked'; readonly diagnostics: readonly DocumentActionDiagnostic[] };

function blocked(diagnostics: readonly DocumentActionDiagnostic[]): DocumentActionResult {
    return Object.freeze({
        kind: 'blocked',
        diagnostics: Object.freeze(diagnostics.map((diagnostic) => Object.freeze(diagnostic))),
    });
}
function covers(ancestor: ValuePath, path: ValuePath): boolean {
    return (
        ancestor.length === 0 ||
        (ancestor.length <= path.length &&
            formPathKey(ancestor) === formPathKey(path.slice(0, ancestor.length)))
    );
}

/**
 * Resolve one admitted form action against a single immutable current snapshot.
 * No event, submission, mutation, second draft or backend request is produced here.
 */
export function resolveDocumentAction(request: DocumentActionRequest): DocumentActionResult {
    return resolveAction(request, new Set());
}

function resolveAction(
    request: DocumentActionRequest,
    extraPaths: ReadonlySet<string>,
): DocumentActionResult {
    const { definition, actionId, state, plan } = request;
    assertDocumentState(state);
    assertActionCatalogueData(definition.actions ?? []);
    const actions = (definition.actions ?? []).filter((action) => action.id === actionId);
    if (actions.length > 1) throw new Error('Duplicate form action identity');
    const action = actions[0];
    if (!action) return blocked([{ code: 'unknown-action' }]);
    if (typeof action.enabled !== 'boolean') throw new Error('Invalid action state');
    if (!action.enabled) return blocked([{ code: 'disabled-action' }]);
    if (action.parameters === undefined) return blocked([{ code: 'not-parameterized' }]);
    const parameters = snapshotActionParameters(action.parameters);
    const validation = validateDocument({ document: state.current, plan });
    const fields = new Map(
        validation.fields.map((field) => [formPathKey(field.path), field.result]),
    );
    const eligible = new Set<string>();
    const excluded = new Set<string>();
    for (const field of definition.fields) {
        const key = formPathKey(field.path);
        if (eligible.has(key) || excluded.has(key)) throw new Error('Duplicate form field path');
        if (field.excluded !== undefined && typeof field.excluded !== 'boolean')
            throw new Error('Invalid field exclusion');
        (field.excluded ? excluded : eligible).add(key);
    }
    const diagnostics: DocumentActionDiagnostic[] = [];
    const entries: [string, FieldValue][] = [];
    const checks: DeferredCheck[] = [];
    for (const parameter of parameters) {
        const { name, path } = parameter;
        const reject = (code: DocumentActionDiagnosticCode) =>
            diagnostics.push({ code, parameter: name, path });
        const key = formPathKey(path);
        if (
            (!eligible.has(key) && !extraPaths.has(key)) ||
            excluded.has(key) ||
            (definition.collections ?? []).some(
                (collection) => collection.excluded && covers(collection.path, path),
            )
        ) {
            reject('unavailable-field');
            continue;
        }
        const result = fields.get(key);
        if (
            validation.diagnostics.some((diagnostic) => covers(diagnostic.path, path)) ||
            result?.state === 'definition-error'
        ) {
            reject('definition-error');
            continue;
        }
        if (!result) {
            reject('unavailable-field');
            continue;
        }
        if (result.state === 'invalid') {
            reject('invalid-value');
            continue;
        }
        if (result.state === 'pending' && parameter.allowDeferred !== true) {
            reject('deferred-check');
            continue;
        }
        if (result.parsed.kind === 'absent') {
            if (parameter.required !== false) reject('missing-value');
            continue;
        }
        if (result.parsed.value === null && parameter.nullable !== true) {
            reject('null-not-allowed');
            continue;
        }
        entries.push([name, result.parsed.value]);
        if (result.state === 'pending')
            for (const check of result.checks) {
                if (
                    !checks.some(
                        (previous) =>
                            previous.reason === check.reason &&
                            formPathKey(previous.path) === formPathKey(check.path),
                    )
                )
                    checks.push(check);
            }
    }
    if (diagnostics.length) return blocked(diagnostics);
    return Object.freeze({
        kind: 'ready',
        intent: Object.freeze({
            formId: definition.id,
            actionId,
            revision: state.revision,
            inputs: Object.freeze(Object.fromEntries(entries)),
            checks: Object.freeze(checks),
        }),
    });
}

export interface DetailGridActionRequest extends Omit<DocumentActionRequest, 'actionId'> {
    readonly context: DetailGridContext;
    readonly selection: DetailGridActionSelection;
}

function documentAt(
    root: DocumentNode,
    path: ValuePath,
): { node: DocumentNode; disabled: boolean } | undefined {
    let node: DocumentNode | undefined = root;
    let disabled = !!root.disabled;
    for (const part of path) {
        if (!node) return undefined;
        node =
            part.kind === 'property' &&
            node.kind === 'object' &&
            Object.hasOwn(node.properties, part.name)
                ? node.properties[part.name]
                : part.kind === 'row' && node.kind === 'collection'
                  ? node.rows.find((row) => row.key === part.key)?.value
                  : undefined;
        if (node) disabled ||= !!node.disabled;
    }
    return node ? { node, disabled } : undefined;
}

/** Resolve a collection/row action using its current effective catalogue and canonical draft. */
export function resolveDetailGridAction(request: DetailGridActionRequest): DocumentActionResult {
    const { definition, context, selection, state, plan } = request;
    assertDocumentState(state);
    validateGrid(context, true);
    const path = snapshotGridPath(selection.collectionPath);
    const { collectionId, rowKey, actionId } = selection;
    const key = formPathKey(path);
    const descriptors = (definition.collections ?? []).filter((entry) => entry.id === collectionId);
    if (descriptors.length > 1) throw new Error('Duplicate collection identity');
    const descriptor = descriptors[0];
    if (
        collectionId !== context.id ||
        formPathKey(context.path) !== key ||
        !descriptor ||
        formPathKey(descriptor.path) !== key ||
        (definition.collections ?? []).some(
            (entry) => entry.excluded && covers(entry.path, path),
        ) ||
        (rowKey !== undefined && (typeof rowKey !== 'string' || !rowKey.trim()))
    )
        return blocked([{ code: 'unavailable-origin' }]);
    const target = documentAt(state.current, path);
    const node = target?.node;
    if (
        node?.kind !== 'collection' ||
        (rowKey !== undefined &&
            (!context.rows.some((row) => row.key === rowKey) ||
                !node.rows.some((row) => row.key === rowKey)))
    )
        return blocked([{ code: 'unavailable-origin' }]);
    const action = detailBusinessActions(context, rowKey).find((entry) => entry.id === actionId);
    if (!action) return blocked([{ code: 'unknown-action' }]);
    if (context.disabled || target?.disabled || !action.enabled)
        return blocked([{ code: 'disabled-action' }]);
    const extra = new Set<string>();
    const keys = new Set(context.rows.map((row) => row.key));
    const documentKeys = new Set(node.rows.map((row) => row.key));
    const columns = new Set(context.columns.map((column) => column.field));
    // Only explicit immediate column bindings in the originating collection extend the
    // existing form field catalogue. A row origin never implies a different row.
    for (const parameter of action.parameters ?? []) {
        const bindingPath = parameter.path;
        const row = bindingPath[path.length],
            field = bindingPath[path.length + 1];
        if (
            bindingPath.length === path.length + 2 &&
            covers(path, bindingPath) &&
            row?.kind === 'row' &&
            (rowKey === undefined || rowKey === row.key) &&
            keys.has(row.key) &&
            documentKeys.has(row.key) &&
            field?.kind === 'property' &&
            columns.has(field.name)
        )
            extra.add(formPathKey(bindingPath));
    }
    const result = resolveAction(
        { definition: { ...definition, actions: [action] }, actionId, state, plan },
        extra,
    );
    if (result.kind === 'blocked') return result;
    const origin: DetailGridActionSelection = Object.freeze({
        collectionId,
        collectionPath: path,
        ...(rowKey !== undefined ? { rowKey } : {}),
        actionId,
    });
    return Object.freeze({ kind: 'ready', intent: Object.freeze({ ...result.intent, origin }) });
}
