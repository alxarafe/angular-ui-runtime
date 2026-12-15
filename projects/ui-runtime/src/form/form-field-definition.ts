/** SPDX-License-Identifier: Apache-2.0 */
import type { FormFieldDefinition } from './form-definition.js';
import { validateFormFieldRenderer } from './form-field-renderer.js';
import { formPathKey } from './value-path.js';

/** Shared admission for automatic and individually composed fields. */
export function snapshotFormField(field: FormFieldDefinition): FormFieldDefinition {
    if (typeof field?.id !== 'string' || !field.id.trim()) throw new Error('Invalid form identity');
    formPathKey(field.path);
    validateFormFieldRenderer(field);
    if (field.excluded !== undefined && typeof field.excluded !== 'boolean')
        throw new Error('Invalid field exclusion');
    return Object.freeze({
        ...field,
        path: Object.freeze(field.path.map((segment) => Object.freeze({ ...segment }))),
    });
}
