/** Installed APF probe for a standalone field, without a form catalogue or layout. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    SemanticField,
    ThemeService,
    type EditingInput,
    type FieldRendererContext,
    type FieldValue,
    type FormFieldDefinition,
    type FormFieldChange,
    type FormFieldEdit,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-testbed',
    imports: [SemanticField],
    template: `<div [class]="theme.current().cssClass">
        <h1>Manual semantic fields</h1>
        <button (click)="locked.update(toggle)">Toggle read only</button>
        <button (click)="excluded.update(toggle)">Toggle exclusion</button>
        <button (click)="exactField.focus()">Focus document field</button>
        <aur-field
            [field]="scalarField()"
            [context]="scalarContext()"
            [readOnly]="locked()"
            (fieldChange)="change($event)"
            (fieldEdit)="unexpected.update(increment)"
        />
        <aur-field
            #exactField
            [field]="documentField"
            [context]="documentContext()"
            [readOnly]="locked()"
            (fieldEdit)="edit($event)"
            (fieldChange)="unexpected.update(increment)"
        />
        <output data-testid="scalar-event">{{ scalarEvent() }}</output>
        <output data-testid="document-event">{{ documentEvent() }}</output>
        <output data-testid="manual-counts">{{ counts() }}</output>
    </div>`,
})
export class ManualFieldTestbed {
    readonly theme = inject(ThemeService);
    readonly locked = signal(false);
    readonly excluded = signal(false);
    readonly toggle = (value: boolean) => !value;
    readonly increment = (value: number) => value + 1;
    readonly scalar = signal<FieldValue>('001');
    readonly document = signal<EditingInput>({ kind: 'value', value: 'initial' });
    readonly scalarCount = signal(0);
    readonly documentCount = signal(0);
    readonly unexpected = signal(0);
    readonly scalarEvent = signal('');
    readonly documentEvent = signal('');
    readonly counts = computed(() =>
        JSON.stringify([this.scalarCount(), this.documentCount(), this.unexpected()]),
    );
    readonly scalarField = computed<FormFieldDefinition>(() => ({
        id: 'scalar',
        path: [{ kind: 'property', name: 'scalar' }],
        artifact: 'field.STRING',
        excluded: this.excluded(),
    }));
    readonly documentField: FormFieldDefinition = {
        id: 'document',
        path: [{ kind: 'property', name: 'document' }],
        artifact: 'field.STRING',
    };
    readonly scalarContext = computed<FieldRendererContext>(() => ({
        id: 'manual-scalar',
        label: 'Scalar value',
        help: 'Application-owned value',
        value: this.scalar(),
    }));
    readonly documentContext = computed<FieldRendererContext>(() => ({
        id: 'manual-document',
        label: 'Document value',
        value: null,
        documentInput: this.document(),
    }));
    change(event: FormFieldChange): void {
        this.scalar.set(event.value);
        this.scalarEvent.set(JSON.stringify(event));
        this.scalarCount.update(this.increment);
    }
    edit(event: FormFieldEdit): void {
        this.document.set(event.input);
        this.documentEvent.set(JSON.stringify(event));
        this.documentCount.update(this.increment);
    }
}
