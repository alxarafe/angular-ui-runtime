/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import type { FormDefinition, FormFieldContexts } from './form-definition.js';

/** Binding admission only; semantic validation remains a separate future boundary. */
export function validateFieldContext(
    context: FieldRendererContext | undefined,
): asserts context is FieldRendererContext {
    if (
        !context ||
        typeof context.id !== 'string' ||
        !context.id.trim() ||
        typeof context.label !== 'string' ||
        !context.label.trim()
    )
        throw new Error('Missing, invalid or duplicate field renderer context');
    if (
        context.value !== null &&
        typeof context.value !== 'string' &&
        typeof context.value !== 'boolean'
    )
        throw new Error('Invalid exact field renderer value');
    if (
        [context.disabled, context.readOnly].some(
            (flag) => flag !== undefined && typeof flag !== 'boolean',
        )
    )
        throw new Error('Invalid field edit flag');
    if (context.help !== undefined && typeof context.help !== 'string')
        throw new Error('Invalid field help');
}

export function validateFormContexts(
    definition: FormDefinition,
    contexts: FormFieldContexts,
): void {
    const ids = new Set<string>();
    for (const field of definition.fields) {
        if (field.excluded) continue;
        const context = Object.hasOwn(contexts, field.id) ? contexts[field.id] : undefined;
        if (context && ids.has(context.id))
            throw new Error('Missing, invalid or duplicate field renderer context');
        validateFieldContext(context);
        ids.add(context.id);
    }
}
