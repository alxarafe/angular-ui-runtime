/** SPDX-License-Identifier: Apache-2.0 */
import type { ContextAction } from '../form/form-definition.js';
import type { FormActionsState } from '../form/form-actions-gate.js';
import { OFFICIAL_ICON_NAMES } from '../theme/icon-names.js';
import type { ListGridContext } from './grid-definition.js';

export type ListGridActionScope =
    | { readonly kind: 'list' }
    | { readonly kind: 'row'; readonly rowKey: string }
    | { readonly kind: 'selection' };

/** Opaque record identities only, never document values or backend authorization. */
export type ListGridActionSelection = {
    readonly listId: string;
    readonly actionId: string;
} & (
    | { readonly kind: 'list' }
    | { readonly kind: 'row'; readonly rowKey: string }
    | { readonly kind: 'selection'; readonly keys: readonly string[] }
);

/** List actions are intentionally identity-only, not document parameter bindings. */
export function snapshotListBusinessActions(
    actions: readonly ContextAction[] | undefined,
): readonly ContextAction[] {
    if (actions === undefined) return Object.freeze([]);
    if (!Array.isArray(actions) || Object.keys(actions).length !== actions.length)
        throw new Error('Invalid list business actions');
    const ids = new Set<string>();
    return Object.freeze(
        Array.from(actions, (action: ContextAction, index) => {
            if (
                !Object.hasOwn(actions, index) ||
                !action ||
                typeof action !== 'object' ||
                Reflect.ownKeys(action).some(
                    (key) =>
                        typeof key !== 'string' ||
                        !['id', 'label', 'enabled', 'icon'].includes(key),
                ) ||
                typeof action.id !== 'string' ||
                !action.id.trim() ||
                ids.has(action.id) ||
                typeof action.label !== 'string' ||
                !action.label.trim() ||
                typeof action.enabled !== 'boolean' ||
                (action.icon !== undefined && !OFFICIAL_ICON_NAMES.includes(action.icon))
            )
                throw new Error('Invalid list business action');
            ids.add(action.id);
            return Object.freeze({
                id: action.id,
                label: action.label,
                enabled: action.enabled,
                ...(action.icon !== undefined ? { icon: action.icon } : {}),
            });
        }),
    );
}

function catalogue(context: ListGridContext, scope: ListGridActionScope) {
    switch (scope.kind) {
        case 'list':
            return snapshotListBusinessActions(context.actions);
        case 'row':
            return snapshotListBusinessActions(
                context.rows.find((row) => row.key === scope.rowKey)?.actions,
            );
        case 'selection':
            return snapshotListBusinessActions(context.selectionActions);
    }
}

/** The host supplies validated controlled keys, including keys outside the visible page. */
export function listBusinessActionState(
    context: ListGridContext,
    scope: ListGridActionScope,
    keys: readonly string[] | undefined,
    blocked: boolean,
    label: string,
): FormActionsState | undefined {
    const actions = catalogue(context, scope);
    if (!actions.length) return undefined;
    const selection = scope.kind === 'selection';
    return {
        id: JSON.stringify([
            'list-business',
            context.id,
            scope.kind,
            scope.kind === 'row' ? scope.rowKey : null,
        ]),
        label,
        active: !blocked && (!selection || !!keys?.length),
        actions,
        // A changed target set retires the captured callback, even when still nonempty.
        ...(selection
            ? {
                  parameterKeys: new Map(
                      actions.map((action) => [action.id, JSON.stringify(keys ?? null)]),
                  ),
              }
            : {}),
    };
}

/** Recheck the latest effective catalogue and target immediately before emission. */
export function selectListBusinessAction(
    context: ListGridContext,
    scope: ListGridActionScope,
    keys: readonly string[] | undefined,
    blocked: boolean,
    actionId: string,
): ListGridActionSelection | undefined {
    if (
        blocked ||
        !catalogue(context, scope).some((action) => action.id === actionId && action.enabled)
    )
        return undefined;
    const origin = { listId: context.id, actionId };
    switch (scope.kind) {
        case 'list':
            return Object.freeze({ ...origin, kind: 'list' });
        case 'row':
            return Object.freeze({ ...origin, kind: 'row', rowKey: scope.rowKey });
        case 'selection':
            return keys?.length
                ? Object.freeze({ ...origin, kind: 'selection', keys: Object.freeze([...keys]) })
                : undefined;
    }
}
