/** SPDX-License-Identifier: Apache-2.0 */
import type {
    FieldRendererContext,
    FieldRenderer,
    FieldValue,
} from '../field-types/renderer-context.js';
import type { Type } from '@angular/core';
import type { EditingInput } from '../state/document-state.js';
import type { OptionalControlFormField } from '../form/form-definition.js';
import { resolveFormFieldRenderer } from '../form/form-field-renderer.js';
import { snapshotRequest, OptionalControlUnavailableError } from '../theme/optional-controls.js';
import type { ThemeRegistry, ThemeResolver } from '../theme/theme-runtime.js';

/** Pure projection: a scalar renderer sees only an exact, declared value, never an envelope. */
export function bindDocumentControl(
    field: OptionalControlFormField,
    context: FieldRendererContext,
    registry: ThemeRegistry,
    resolver: ThemeResolver,
) {
    if (context.selector !== undefined)
        throw new Error('Choice selectors do not support optional-control fields');
    if (context.documentInput === undefined) throw new Error('Missing optional document input');
    let resolved: ReturnType<typeof resolveFormFieldRenderer> | undefined;
    try {
        resolved = resolveFormFieldRenderer(field, context, registry, resolver);
    } catch (error) {
        // Invalid requests/identities/semantics still reject. Only representation failure falls back.
        if (!(error instanceof OptionalControlUnavailableError)) throw error;
    }
    const request =
        resolved?.context.control ??
        snapshotRequest(
            context.control ?? {
                domain: registry.controls.find((item) => item.id === field.controlId)!.domain,
            },
        );
    const input = context.documentInput;
    const index = input.kind === 'value' ? request.domain.values.indexOf(input.value) : -1;
    const { documentInput: _input, ...scalar } = { ...context, control: request };
    return {
        request,
        index,
        component: index >= 0 ? resolved?.component : undefined,
        scalarContext:
            index >= 0
                ? { ...scalar, value: input.kind === 'value' ? input.value : scalar.value }
                : undefined,
    };
}

type ControlBinding = ReturnType<typeof bindDocumentControl>;
/** Admission against the current exact domain, not the renderer's retired request. */
export function controlValueInput(
    binding: ControlBinding,
    source: Type<FieldRenderer>,
    value: FieldValue,
): EditingInput | undefined {
    return source === binding.component &&
        binding.scalarContext &&
        binding.request.domain.values.includes(value)
        ? { kind: 'value', value }
        : undefined;
}
/** DOM tokens are canonical integer positions, never numeric document values. */
export function controlIndexInput(binding: ControlBinding, text: string): EditingInput | undefined {
    const index = Number(text);
    return !binding.component &&
        String(index) === text &&
        Number.isInteger(index) &&
        index >= 0 &&
        index < binding.request.domain.values.length
        ? { kind: 'value', value: binding.request.domain.values[index]! }
        : undefined;
}
