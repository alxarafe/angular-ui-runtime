/** SPDX-License-Identifier: Apache-2.0 */
import type { FormViewState, ValuePath } from './form-definition.js';
import { formPathKey } from './value-path.js';

export type FormInteractionIntent =
    | { readonly kind: 'touch'; readonly path: ValuePath }
    | { readonly kind: 'forget'; readonly path: ValuePath }
    | { readonly kind: 'submit' }
    | { readonly kind: 'reset' };

/** Pure transitions on the owner's existing visual state; never reads or edits a document. */
export function updateFormInteraction(
    state: FormViewState,
    intent: FormInteractionIntent,
): FormViewState {
    const paths = state.touchedPaths ?? [];
    if (intent.kind === 'reset')
        return Object.freeze({ ...state, touchedPaths: Object.freeze([]), submitted: false });
    if (intent.kind === 'submit') return Object.freeze({ ...state, submitted: true });
    const key = formPathKey(intent.path);
    if (intent.kind === 'forget')
        return Object.freeze({
            ...state,
            touchedPaths: Object.freeze(
                paths.filter(
                    (path) =>
                        path.length < intent.path.length ||
                        formPathKey(path.slice(0, intent.path.length)) !== key,
                ),
            ),
        });
    if (paths.some((path) => formPathKey(path) === key)) return state;
    const path = Object.freeze(intent.path.map((part) => Object.freeze({ ...part })));
    return Object.freeze({ ...state, touchedPaths: Object.freeze([...paths, path]) });
}
