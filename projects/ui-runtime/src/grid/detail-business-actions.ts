/** SPDX-License-Identifier: Apache-2.0 */
import type {
    ActionParameterBinding,
    FormActionDefinition,
    ValuePath,
} from '../form/form-definition.js';
import {
    assertActionCatalogueData,
    formActionParameterKeys,
    snapshotActionParameters,
} from '../form/action-parameters.js';
import type { FormActionsState } from '../form/form-actions-gate.js';
import type { ComposedSection, FormComposition as ComposedForm } from '../form/compose-form.js';
import { formPathKey } from '../form/value-path.js';
import { OFFICIAL_ICON_NAMES } from '../theme/icon-names.js';
import type { DetailGridContext, FormCollectionContexts } from './grid-definition.js';

/** An effective row action may bind immediate row properties without positional addressing. */
export interface DetailGridRowActionDefinition extends FormActionDefinition {
    readonly rowParameters?: readonly ActionParameterBinding[];
}

/** Local action origin, not a document value, authorization token or backend request. */
export interface DetailGridActionSelection {
    readonly collectionId: string;
    readonly collectionPath: ValuePath;
    readonly rowKey?: string;
    readonly actionId: string;
}

/** One catalogue per scope. Row-relative paths become ordinary absolute typed paths. */
export function snapshotDetailBusinessActions(
    actions: readonly DetailGridRowActionDefinition[] | undefined,
    rowPath?: ValuePath,
): readonly FormActionDefinition[] {
    if (actions === undefined) return Object.freeze([]);
    assertActionCatalogueData(actions);
    const ids = new Set<string>();
    return Object.freeze(
        Array.from(actions, (action: DetailGridRowActionDefinition, index) => {
            if (
                !Object.hasOwn(actions, index) ||
                !action ||
                typeof action.id !== 'string' ||
                !action.id.trim() ||
                ids.has(action.id) ||
                typeof action.label !== 'string' ||
                !action.label.trim() ||
                typeof action.enabled !== 'boolean' ||
                (action.icon !== undefined && !OFFICIAL_ICON_NAMES.includes(action.icon))
            )
                throw new Error('Invalid grid business action');
            ids.add(action.id);
            const absolute =
                action.parameters === undefined ? [] : snapshotActionParameters(action.parameters);
            const relative =
                action.rowParameters === undefined
                    ? []
                    : snapshotActionParameters(action.rowParameters);
            if (action.rowParameters !== undefined && !rowPath)
                throw new Error('Row parameters require a row action');
            if (relative.some((binding) => binding.path.length !== 1))
                throw new Error('Row parameters require an immediate property');
            const parameters = snapshotActionParameters([
                ...absolute,
                ...relative.map((binding) => ({
                    ...binding,
                    path: [...rowPath!, ...binding.path],
                })),
            ]);
            return Object.freeze({
                id: action.id,
                label: action.label,
                enabled: action.enabled,
                ...(action.icon !== undefined ? { icon: action.icon } : {}),
                ...(action.parameters !== undefined || action.rowParameters !== undefined
                    ? { parameters }
                    : {}),
            });
        }),
    );
}

export function detailBusinessActions(
    context: DetailGridContext,
    rowKey?: string,
): readonly FormActionDefinition[] {
    if (rowKey === undefined) return snapshotDetailBusinessActions(context.actions);
    const row = context.rows.find((entry) => entry.key === rowKey);
    if (!row) return Object.freeze([]);
    return snapshotDetailBusinessActions(row.actions, [
        ...context.path,
        { kind: 'row', key: row.key },
    ]);
}

/** Host-private projection for the existing gate; row values never enter the presentation. */
export function detailBusinessActionState(
    context: DetailGridContext,
    rowKey?: string,
    active = true,
): FormActionsState | undefined {
    const catalogue = detailBusinessActions(context, rowKey);
    if (!catalogue.length) return undefined;
    const actions = Object.freeze(
        catalogue.map(({ parameters: _parameters, ...action }) => Object.freeze(action)),
    );
    const id = JSON.stringify([
        'detail-business',
        context.id,
        formPathKey(context.path),
        rowKey ?? null,
    ]);
    const label =
        rowKey === undefined
            ? context.label
            : context.rows.find((row) => row.key === rowKey)!.label;
    return {
        id,
        label,
        active: active && !context.disabled,
        bindingIdentities: [
            context.editingIdentity,
            context.rows.find((row) => row.key === rowKey)?.editingIdentity,
        ],
        actions,
        parameterKeys: formActionParameterKeys(
            { id, label, fields: [], actions: catalogue },
            actions,
        ),
    };
}

/** Internal form placement identity; a grid cannot borrow another mounted scope. */
export type DetailBusinessOwnerScope =
    | readonly [formId: string]
    | readonly [formId: string, tabId: string, sectionId: string, groupId: string];

export interface DetailBusinessActionOwner {
    readonly scope: DetailBusinessOwnerScope;
    /** Live parent restriction for structural operations, not business actions. */
    readonly readOnly?: () => boolean;
    readonly source: (
        scope: DetailBusinessOwnerScope,
        collectionId: string,
        collectionPath: ValuePath,
    ) => DetailGridContext | undefined;
}

/** Read the current effective placement and binding, never an old child input. */
export function formCollectionBusinessContext(
    scope: DetailBusinessOwnerScope,
    collectionId: string,
    collectionPath: ValuePath,
    current: {
        readonly formId: string;
        readonly composition: ComposedForm;
        readonly contexts: FormCollectionContexts;
        readonly selectedTab: string | undefined;
        readonly collapsed: (tabId: string, section: ComposedSection) => boolean;
    },
): DetailGridContext | undefined {
    if (scope[0] !== current.formId) return undefined;
    const pathKey = formPathKey(collectionPath);
    const matches = (entry: {
        readonly id: string;
        readonly path: ValuePath;
        readonly excluded?: boolean;
    }) => entry.id === collectionId && !entry.excluded && formPathKey(entry.path) === pathKey;
    if (scope.length === 1) {
        if (!current.composition.unplacedCollections.some(matches)) return undefined;
    } else {
        const [, tabId, sectionId, groupId] = scope;
        if (current.selectedTab !== tabId) return undefined;
        const tab = current.composition.tabs.find((entry) => entry.id === tabId);
        const section = tab?.sections.find((entry) => entry.id === sectionId);
        if (!section || current.collapsed(tabId, section)) return undefined;
        const group = section.groups.find((entry) => entry.id === groupId);
        if (!group?.collections.some(matches)) return undefined;
    }
    const context = Object.hasOwn(current.contexts, collectionId)
        ? current.contexts[collectionId]
        : undefined;
    return context?.id === collectionId && formPathKey(context.path) === pathKey
        ? context
        : undefined;
}
