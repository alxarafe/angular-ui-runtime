/** SPDX-License-Identifier: Apache-2.0 */
import { Component, computed, input, output, viewChild } from '@angular/core';
import type { FieldRendererContext } from '../field-types/renderer-context.js';
import type {
    FormFieldChange,
    FormFieldDefinition,
    FormFieldEdit,
    FormFieldPage,
    FormFieldTouch,
} from './form-definition.js';
import { validateFieldContext } from './form-contexts.js';
import { snapshotFormField } from './form-field-definition.js';
import { FormFieldOutlet, type FieldOwnerAdmission } from './form-outlets.js';

/** One semantic field in application-owned Angular composition. */
@Component({
    selector: 'aur-field',
    imports: [FormFieldOutlet],
    template: `@if (!boundField().excluded) {
        <aur-form-field
            [field]="boundField()"
            [context]="boundContext()"
            [readOnly]="readOnly()"
            [ownerAdmission]="fieldOwnerAdmission"
            (fieldChange)="fieldChange.emit($event)"
            (fieldEdit)="fieldEdit.emit($event)"
            (fieldPage)="fieldPage.emit($event)"
            (fieldTouched)="fieldTouched.emit($event)"
        />
    }`,
    styles: [':host{display:block;min-width:0}'],
})
export class SemanticField {
    readonly field = input.required<FormFieldDefinition>();
    readonly context = input.required<FieldRendererContext>();
    readonly readOnly = input(false);
    readonly fieldChange = output<FormFieldChange>();
    readonly fieldEdit = output<FormFieldEdit>();
    readonly fieldPage = output<FormFieldPage>();
    readonly fieldTouched = output<FormFieldTouch>();
    protected readonly boundField = computed(() => snapshotFormField(this.field()));
    protected readonly boundContext = computed(() => {
        const context = this.context();
        validateFieldContext(context);
        return context;
    });
    protected readonly fieldOwnerAdmission: FieldOwnerAdmission = (field, context) =>
        !this.readOnly() &&
        !this.boundField().excluded &&
        this.boundField() === field &&
        this.boundContext() === context;
    private readonly outlet = viewChild(FormFieldOutlet);

    /** Focus the current editor if it has an available focus target. */
    focus(): boolean {
        return this.boundField().excluded ? false : (this.outlet()?.focus() ?? false);
    }
}
