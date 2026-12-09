/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import type { ValidationFieldDefinition } from '../validation/validate-document.js';

type ClearAction = FieldRendererContext['clearAction'];

/** Resolve presentation intent, never mutate data or infer an omitted update. */
export function resolveFieldClearAction(
    definition: ValidationFieldDefinition | undefined,
    override: ClearAction,
    compact: boolean | undefined,
): ClearAction {
    if (override !== undefined) return override;
    if (!compact) return undefined;
    if (!definition) return 'none';
    if (definition.nullable) return 'set-null';
    if (definition.type === 'STRING' || definition.type === 'TEXT') return 'empty-text';
    return 'none';
}
