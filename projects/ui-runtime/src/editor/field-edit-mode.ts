/** SPDX-License-Identifier: Apache-2.0 */
import type { FormFieldDefinition } from '../form/form-definition.js';
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import { documentNodeProblem } from '../state/document-state.js';

/** Internal dispatch, not a new presentation port. Order includes ListGrid query mode. */
export function fieldEditMode(
    field: FormFieldDefinition,
    context: FieldRendererContext,
    presentationOnly: boolean,
): 'control' | 'scalar' | 'selector' | 'input' {
    if (context.selector !== undefined && field.kind === 'control')
        throw new Error('Choice selectors do not support optional-control fields');
    if (
        context.documentInput !== undefined &&
        documentNodeProblem({
            kind: 'field',
            equality: { type: 'exact' },
            input: context.documentInput,
        })
    )
        throw new Error('Unsupported document editing context');
    if (context.documentInput !== undefined && field.kind === 'control') return 'control';
    if (presentationOnly) return 'scalar';
    if (context.selector !== undefined) return 'selector';
    return context.documentInput === undefined ? 'scalar' : 'input';
}
