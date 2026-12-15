import type { AurMessageDescriptor } from '../i18n/contracts.js';
import { validationMessage } from '../validation/messages.js';
/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import type {
    FormDefinition,
    FormActionDefinition,
    FormFieldChange,
    FormFieldEdit,
    FormFieldContexts,
    ValuePath,
    FormViewState,
} from '../form/form-definition.js';
import { formPathKey } from '../form/value-path.js';
import type {
    DetailGridChange,
    DetailGridEdit,
    DetailGridColumn,
    FormCollectionContexts,
} from '../grid/grid-definition.js';
import {
    snapshotDetailBusinessActions,
    type DetailGridRowActionDefinition,
} from '../grid/detail-business-actions.js';
import {
    isDocumentFieldDirty,
    type DocumentNode,
    type DocumentRow,
} from '../state/document-state.js';
import { DocumentSession } from '../state/document-session.js';
import { documentEditorIdentity } from './document-editor-lifetime.js';
import type { EditorBindingIdentity } from './editor-identity.js';
import {
    resolveDocumentMoneyProfile,
    type ObjectValidationPlan,
    type ValidationPlanNode,
    type DocumentValidationResult,
} from '../validation/validate-document.js';

import { resolveFieldClearAction } from './field-clear-policy.js';

export interface EditorFeedback {
    readonly source: 'local' | 'application' | 'deferred' | 'server' | 'definition';
    readonly path: ValuePath;
    readonly message: string;
    readonly code?: string;
    readonly messageDescriptor?: AurMessageDescriptor;
}
export interface DocumentBindingOptions {
    /** Opt in to one clear action per field, instead of the technical presence menu. */
    readonly compactPresence?: boolean;
    readonly definition: FormDefinition;
    readonly plan: ObjectValidationPlan;
    readonly fields: Readonly<
        Record<
            string,
            Omit<
                FieldRendererContext,
                | 'value'
                | 'documentInput'
                | 'dateConstraints'
                | 'timeDefinition'
                | 'interaction'
                | 'dirty'
                | 'editingIdentity'
            >
        >
    >;
    readonly collections: Readonly<
        Record<
            string,
            {
                readonly label: string;
                readonly columns: readonly DetailGridColumn[];
                /** Consumer-supplied effective collection actions; no inferred operations. */
                readonly actions?: readonly FormActionDefinition[];
                /** Consumer supplies effective actions for each current keyed row. */
                readonly rowActions?: (
                    row: DocumentRow,
                ) => readonly DetailGridRowActionDefinition[];
                /** Explicit accessible row labels remain literal. Omission selects the generated descriptor. */
                readonly rowLabel?: (row: DocumentRow) => string;
                /** Per-property presentation only; document identity/input remain session-owned. */
                readonly fields?: Readonly<
                    Record<
                        string,
                        Omit<
                            FieldRendererContext,
                            | 'id'
                            | 'label'
                            | 'value'
                            | 'documentInput'
                            | 'dateConstraints'
                            | 'timeDefinition'
                            | 'interaction'
                            | 'dirty'
                            | 'editingIdentity'
                        >
                    >
                >;
            }
        >
    >;
}
export interface DocumentEditorSnapshot {
    /** Supplied by bindDocumentEditor; independent of the visible fields and rows. */
    readonly editingIdentity?: EditorBindingIdentity;
    readonly contexts: FormFieldContexts;
    readonly collectionContexts: FormCollectionContexts;
    readonly validation: DocumentValidationResult;
    readonly feedback: readonly EditorFeedback[];
}
/** Walk real nodes using keys, accumulating effective inherited edit restrictions. */
function at(root: DocumentNode, path: ValuePath) {
    let node = root,
        readOnly = !!node.readOnly,
        disabled = !!node.disabled;
    for (const segment of path) {
        const next =
            node.kind === 'object' && segment.kind === 'property'
                ? node.properties[segment.name]
                : node.kind === 'collection' && segment.kind === 'row'
                  ? node.rows.find((row) => row.key === segment.key)?.value
                  : undefined;
        if (!next) throw new Error('Unknown document binding path');
        node = next;
        readOnly ||= !!node.readOnly;
        disabled ||= !!node.disabled;
    }
    return { node, readOnly, disabled };
}
const same = (a: ValuePath, b: ValuePath) =>
    (a.length ? formPathKey(a) : '[]') === (b.length ? formPathKey(b) : '[]');
const below = (path: ValuePath, parent: ValuePath) =>
    path.length >= parent.length && same(path.slice(0, parent.length), parent);
/** Derived projection only; session.current is the sole editing tree. Call after transitions. */
export function bindDocumentEditor(
    session: DocumentSession,
    options: DocumentBindingOptions,
): DocumentEditorSnapshot {
    const root = session.state.current;
    const validation = session.validate(options.plan);
    const feedback: readonly EditorFeedback[] = Object.freeze([
        ...validation.issues.map((issue) =>
            Object.freeze({
                source: issue.source,
                path: issue.path,
                message: issue.message,
                ...('code' in issue ? { code: issue.code } : {}),
                ...(issue.messageDescriptor ? { messageDescriptor: issue.messageDescriptor } : {}),
            }),
        ),
        ...validation.diagnostics.map((issue) =>
            Object.freeze({
                source: 'definition' as const,
                path: issue.path,
                message: issue.message,
                ...('code' in issue ? { code: issue.code } : {}),
                ...(issue.messageDescriptor ? { messageDescriptor: issue.messageDescriptor } : {}),
            }),
        ),
        ...validation.checks.map((check) =>
            Object.freeze({
                source: 'deferred' as const,
                path: check.path,
                message: 'Authoritative check pending.',
                messageDescriptor: validationMessage('feedback.authoritativePending'),
            }),
        ),
        ...(session.save.kind === 'idle' ? (session.save.rejection?.issues ?? []) : []).map(
            (issue) =>
                Object.freeze({
                    source: 'server' as const,
                    path: issue.path,
                    message: issue.message,
                    ...('code' in issue ? { code: issue.code } : {}),
                    ...(issue.messageDescriptor
                        ? { messageDescriptor: issue.messageDescriptor }
                        : {}),
                }),
        ),
    ]);
    function field(
        path: ValuePath,
        base: Omit<
            FieldRendererContext,
            | 'value'
            | 'documentInput'
            | 'dateConstraints'
            | 'timeDefinition'
            | 'interaction'
            | 'dirty'
            | 'editingIdentity'
        >,
    ): FieldRendererContext {
        const result = at(root, path);
        if (result.node.kind !== 'field') throw new Error('Binding requires a document field');
        let plan: ValidationPlanNode | undefined = options.plan;
        for (const segment of path)
            plan =
                plan?.kind === 'object' && segment.kind === 'property'
                    ? plan.properties?.[segment.name]
                    : plan?.kind === 'collection' && segment.kind === 'row'
                      ? plan.row
                      : undefined;
        const definition = plan?.kind === 'field' ? plan.definition : undefined;
        const dateConstraints = definition?.type === 'DATE' ? definition.constraints : undefined;
        const monetary = plan?.kind === 'field' && Object.hasOwn(plan, 'money');
        let moneyProfile: FieldRendererContext['moneyProfile'];
        if (monetary && plan?.kind === 'field') {
            try {
                const resolution = resolveDocumentMoneyProfile(plan, root);
                if (resolution.kind === 'resolved') moneyProfile = resolution.profile;
            } catch {
                // The shared validation has already reported the invalid declaration.
            }
        }
        const clearAction = resolveFieldClearAction(
            definition,
            base.clearAction,
            options.compactPresence,
        );
        const input = result.node.input;
        let original: DocumentNode | undefined;
        try {
            original = at(session.state.original, path).node;
        } catch {
            // A newly added keyed row has no baseline field.
        }
        const messages = feedback.filter((item) => same(item.path, path));
        return Object.freeze({
            ...base,
            value: input.kind === 'raw' ? input.text : input.kind === 'value' ? input.value : '',
            documentInput: input,
            dirty: isDocumentFieldDirty(original, result.node),
            ...(clearAction !== undefined ? { clearAction } : {}),
            editingIdentity: documentEditorIdentity(session, path),
            dateConstraints,
            timeDefinition: definition?.type === 'TIME' ? definition : undefined,
            readOnly: !!base.readOnly || result.readOnly,
            // Do not guess a currency or expose a stale caller-provided profile.
            ...(monetary ? { moneyProfile } : {}),
            disabled:
                session.locked || !!base.disabled || result.disabled || (monetary && !moneyProfile),
            invalid: messages.some((item) => item.source !== 'deferred'),
            feedbackMessages: Object.freeze(messages),
            feedback: Object.freeze(messages.map((item) => `${item.source}: ${item.message}`)),
        });
    }
    const contexts: Record<string, FieldRendererContext> = {};
    for (const descriptor of options.definition.fields) {
        if (descriptor.excluded) continue;
        const base = options.fields[descriptor.id];
        if (!base) throw new Error('Missing field binding options');
        contexts[descriptor.id] = field(descriptor.path, base);
    }
    const collectionContexts: Record<string, FormCollectionContexts[string]> = {};
    for (const descriptor of options.definition.collections ?? []) {
        if (descriptor.excluded) continue;
        const result = at(root, descriptor.path),
            base = options.collections[descriptor.id];
        if (result.node.kind !== 'collection' || !base)
            throw new Error('Missing collection binding options');
        const node = result.node;
        const messages = feedback.filter(
            (item) => below(item.path, descriptor.path) && item.source !== 'deferred',
        );
        collectionContexts[descriptor.id] = Object.freeze({
            id: descriptor.id,
            path: descriptor.path,
            editingIdentity: documentEditorIdentity(session, descriptor.path),
            label: base.label,
            columns: base.columns,
            ...(base.actions !== undefined
                ? { actions: snapshotDetailBusinessActions(base.actions) }
                : {}),
            ordered: node.ordered,
            readOnly: session.locked || result.readOnly,
            disabled: result.disabled,
            allowAdd: node.allowAdd,
            allowRemove: node.allowRemove,
            allowReorder: node.allowReorder,
            ...(messages.length
                ? {
                      feedbackMessages: Object.freeze(messages),
                      message: messages.map((item) => `${item.source}: ${item.message}`).join(' '),
                  }
                : {}),
            rows: Object.freeze(
                node.rows.map((row) => {
                    const path: ValuePath = [...descriptor.path, { kind: 'row', key: row.key }];
                    const cells = base.columns.map(
                        (column) =>
                            [
                                column.field,
                                field([...path, { kind: 'property', name: column.field }], {
                                    ...base.fields?.[column.field],
                                    id: descriptor.id + '-' + row.key + '-' + column.id,
                                    label: column.label,
                                }),
                            ] as const,
                    );
                    const rowMessages = messages.filter((item) => below(item.path, path));
                    return Object.freeze({
                        key: row.key,
                        editingIdentity: documentEditorIdentity(session, path),
                        ...(base.rowActions !== undefined
                            ? { actions: snapshotDetailBusinessActions(base.rowActions(row), path) }
                            : {}),
                        label: base.rowLabel ? base.rowLabel(row) : 'Row ' + row.key,
                        ...(!base.rowLabel
                            ? {
                                  labelDescriptor: validationMessage('grid.generatedRow', {
                                      key: row.key,
                                  }),
                              }
                            : {}),
                        values: Object.freeze(
                            Object.fromEntries(
                                cells.map(([name, context]) => [name, context.value]),
                            ),
                        ),
                        contexts: Object.freeze(
                            Object.fromEntries(cells.map(([name, context]) => [name, context])),
                        ),
                        ...(rowMessages.length
                            ? {
                                  feedbackMessages: Object.freeze(rowMessages),
                                  message: rowMessages
                                      .map((item) => `${item.source}: ${item.message}`)
                                      .join(' '),
                              }
                            : {}),
                    });
                }),
            ),
        });
    }
    return Object.freeze({
        editingIdentity: documentEditorIdentity(session, []),
        contexts: Object.freeze(contexts),
        collectionContexts: Object.freeze(collectionContexts),
        validation,
        feedback,
    });
}
export interface DocumentErrorPresentation {
    readonly localErrors: 'always' | 'touched-or-submitted';
    readonly viewState?: FormViewState;
}

/** Pure view projection: full feedback and validation keep their original identities for navigation. */
export function presentDocumentEditor(
    snapshot: DocumentEditorSnapshot,
    definition: FormDefinition,
    policy: DocumentErrorPresentation,
): DocumentEditorSnapshot {
    if (!['always', 'touched-or-submitted'].includes(policy.localErrors))
        throw new Error('Invalid local error presentation policy');
    const touched = new Set((policy.viewState?.touchedPaths ?? []).map(formPathKey));
    const submitted = policy.viewState?.submitted ?? false;
    if (typeof submitted !== 'boolean') throw new Error('Invalid submitted presentation state');
    const visible = (item: EditorFeedback) =>
        item.source !== 'local' ||
        policy.localErrors === 'always' ||
        submitted ||
        touched.has(formPathKey(item.path));
    const shown = snapshot.feedback.filter(visible);
    function field<T extends { readonly feedback?: readonly string[] }>(
        context: T,
        path: ValuePath,
    ) {
        return Object.freeze({
            ...context,
            interaction: Object.freeze({ touched: touched.has(formPathKey(path)), submitted }),
            feedbackMessages: Object.freeze(shown.filter((item) => same(item.path, path))),
            feedback: Object.freeze(
                shown
                    .filter((item) => same(item.path, path))
                    .map((item) => `${item.source}: ${item.message}`),
            ),
        });
    }
    const contexts: Record<string, FieldRendererContext> = {};
    for (const descriptor of definition.fields) {
        if (descriptor.excluded) continue;
        const context = snapshot.contexts[descriptor.id];
        if (!context) throw new Error('Missing presentation field context');
        contexts[descriptor.id] = field(context, descriptor.path);
    }
    const collectionContexts: Record<string, FormCollectionContexts[string]> = {};
    for (const descriptor of definition.collections ?? []) {
        if (descriptor.excluded) continue;
        const source = snapshot.collectionContexts[descriptor.id];
        if (!source || !same(source.path, descriptor.path))
            throw new Error('Missing presentation collection context');
        const { message: _message, feedbackMessages: _feedbackMessages, ...collection } = source;
        const messages = shown.filter(
            (item) => below(item.path, source.path) && item.source !== 'deferred',
        );
        collectionContexts[descriptor.id] = Object.freeze({
            ...collection,
            ...(messages.length
                ? {
                      feedbackMessages: Object.freeze(messages),
                      message: messages.map((item) => `${item.source}: ${item.message}`).join(' '),
                  }
                : {}),
            rows: Object.freeze(
                source.rows.map((row) => {
                    const rowPath: ValuePath = [...source.path, { kind: 'row', key: row.key }];
                    const { message: _message, feedbackMessages: _feedbackMessages, ...base } = row;
                    const rowMessages = messages.filter((item) => below(item.path, rowPath));
                    return Object.freeze({
                        ...base,
                        ...(rowMessages.length
                            ? {
                                  feedbackMessages: Object.freeze(rowMessages),
                                  message: rowMessages
                                      .map((item) => `${item.source}: ${item.message}`)
                                      .join(' '),
                              }
                            : {}),
                        contexts: Object.freeze(
                            Object.fromEntries(
                                source.columns.map((column) => [
                                    column.field,
                                    field(row.contexts?.[column.field] ?? {}, [
                                        ...rowPath,
                                        { kind: 'property', name: column.field },
                                    ]),
                                ]),
                            ),
                        ),
                    });
                }),
            ),
        });
    }
    return Object.freeze({
        ...snapshot,
        contexts: Object.freeze(contexts),
        collectionContexts: Object.freeze(collectionContexts),
    });
}

/** Call with form-generated intents; scalar legacy values remain scalar slots. */
export function applyDocumentFieldIntent(
    session: DocumentSession,
    intent: FormFieldChange | FormFieldEdit,
): void {
    session.change({
        kind: 'field',
        path: intent.path,
        input: 'input' in intent ? intent.input : { kind: 'value', value: intent.value },
    });
}
/** Add requires an application-prepared row/key; AUR invents no defaults or identity. */
export function applyDocumentCollectionIntent(
    session: DocumentSession,
    intent: DetailGridChange | DetailGridEdit,
    preparedRow?: DocumentRow,
): void {
    if (!('kind' in intent) || intent.kind === 'cell') {
        const expected: ValuePath = [
            ...intent.collectionPath,
            { kind: 'row', key: intent.key },
            { kind: 'property', name: intent.field },
        ];
        if (!same(expected, intent.path)) throw new Error('Inconsistent document cell intent');
        session.change({
            kind: 'field',
            path: expected,
            input: 'input' in intent ? intent.input : { kind: 'value', value: intent.value },
        });
    } else if (intent.kind === 'add-row') {
        if (!preparedRow) throw new Error('Add requires a prepared row');
        session.change({ kind: 'add-row', path: intent.collectionPath, row: preparedRow });
    } else if (intent.kind === 'remove-row')
        session.change({ kind: 'remove-row', path: intent.collectionPath, key: intent.key });
    else
        session.change({
            kind: 'move-row',
            path: intent.collectionPath,
            key: intent.key,
            before: intent.before,
        });
}
