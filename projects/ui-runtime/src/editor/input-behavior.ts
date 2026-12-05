/** SPDX-License-Identifier: Apache-2.0 */
import type { FieldRendererContext, FieldValue } from '../field-types/renderer-context.js';
import type { EditingInput } from '../state/document-state.js';
import type { ChoiceSelectorOptions } from '../selector/choice-options.js';
import { parseTemporal } from '../validation/temporal-values.js';
import { editorIdentityCurrent } from './document-editor-lifetime.js';

/** Editing restrictions only; never infer validation or application authorization. */
export function fieldEditsBlocked(context: FieldRendererContext): boolean {
    return (
        !!context.disabled || !!context.readOnly || !editorIdentityCurrent(context.editingIdentity)
    );
}
export function inputEditsBlocked(context: FieldRendererContext): boolean {
    return fieldEditsBlocked(context) || !!context.selector?.busy;
}
/** Display projection, never a document conversion or a separately stored draft. */
export function editingText(input: EditingInput | undefined): string {
    return input?.kind === 'raw'
        ? input.text
        : input?.kind === 'value' && input.value !== null
          ? String(input.value)
          : '';
}
export function knownChoice(context: FieldRendererContext, value: string): boolean {
    return context.selector !== undefined
        ? context.selector.options.some((option) => option.value === value) ||
              context.selector.current?.value === value
        : !!context.choices?.includes(value);
}
export function enumerationDraft(context: FieldRendererContext): boolean {
    const input = context.documentInput;
    return (
        input?.kind === 'raw' ||
        (input?.kind === 'value' &&
            input.value !== null &&
            (typeof input.value !== 'string' || !knownChoice(context, input.value)))
    );
}
/** Preserve the original envelope while projecting only the chooser's scalar value. */
export function selectionContext(context: FieldRendererContext): FieldRendererContext {
    const input = context.documentInput;
    return {
        ...context,
        value:
            input?.kind === 'value' &&
            typeof input.value === 'string' &&
            knownChoice(context, input.value)
                ? input.value
                : null,
    };
}
export function checkboxInput(enabled: boolean, input: EditingInput | undefined): boolean {
    return (
        enabled &&
        (input?.kind === 'absent' ||
            (input?.kind === 'value' && (input.value === null || typeof input.value === 'boolean')))
    );
}
export function nativeInputText(input: EditingInput | undefined, type: 'DATE' | 'TIME'): string {
    const text = editingText(input);
    return parseTemporal(text, type, 0) === undefined ? '' : text;
}
export function dateSelection(text: string): EditingInput | undefined {
    return parseTemporal(text, 'DATE', 0) === undefined ? undefined : { kind: 'raw', text };
}
type SelectorEdit =
    | { readonly kind: 'lossless'; readonly input: EditingInput }
    | { readonly kind: 'scalar'; readonly value: FieldValue };
/** A selector has one outward edit channel; paging remains a separate intention. */
export function selectorEdit(
    context: FieldRendererContext & { readonly selector: ChoiceSelectorOptions },
    input: EditingInput,
): SelectorEdit | undefined {
    // Unlike the native bridge, this public selector requires a supplied page.
    // Keep its existing failure behavior rather than accepting a missing selector.
    if (fieldEditsBlocked(context) || context.selector.busy) return undefined;
    if (context.documentInput !== undefined) return { kind: 'lossless', input };
    if (input.kind !== 'absent')
        return { kind: 'scalar', value: input.kind === 'raw' ? input.text : input.value };
    return undefined;
}
