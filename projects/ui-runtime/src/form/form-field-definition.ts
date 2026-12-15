/** SPDX-License-Identifier: Apache-2.0 */
import type { FormFieldDefinition } from './form-definition.js';
import { validateFormFieldRenderer } from './form-field-renderer.js';
import { snapshotFormPath } from './value-path.js';

/** Shared admission for automatic and individually composed fields. */
export function snapshotFormField(field: FormFieldDefinition): FormFieldDefinition {
    if (typeof field?.id !== 'string' || !field.id.trim()) throw new Error('Invalid form identity');
    const path = snapshotFormPath(field.path);
    validateFormFieldRenderer(field);
    if (field.excluded !== undefined && typeof field.excluded !== 'boolean')
        throw new Error('Invalid field exclusion');
    const exclusion = field.excluded === undefined ? {} : { excluded: field.excluded };
    return field.kind === 'control'
        ? Object.freeze({
              ...field,
              id: field.id,
              path,
              kind: field.kind,
              controlId: field.controlId,
              ...exclusion,
          })
        : Object.freeze({
              ...field,
              id: field.id,
              path,
              artifact: field.artifact,
              ...(field.kind !== undefined ? { kind: field.kind } : {}),
              ...exclusion,
          });
}
