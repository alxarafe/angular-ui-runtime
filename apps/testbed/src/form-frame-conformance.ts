/** SPDX-License-Identifier: Apache-2.0 */
// Installed-APF QA only. The runtime owns all retained views, layout and editing admission.
import { Component, computed, input, inject, signal, viewChild } from '@angular/core';
import {
    FormComposition,
    FormSlot,
    ListGrid,
    ThemeResolver,
    ThemeService,
    type DetailGridChange,
    type DetailGridRow,
    type EditingInput,
    type FormCollectionContexts,
    type FormDefinition,
    type FormFieldContexts,
    type FormFieldEdit,
    type FormLayout,
    type FormPresentation,
    type FormPresentationContext,
    type ListGridContext,
    type ValuePath,
} from '@alxarafe/ui-runtime';
import { FORM_EXTERNAL_THEMES } from './form-external-presentations';

@Component({
    selector: 'qa-conformance-list-frame',
    template: '<section><ng-content /></section>',
    styles: [
        ':host{display:block;min-width:0}section{border:2px solid currentColor;padding:.25rem;min-width:0}',
    ],
})
class ConformanceListFrame implements FormPresentation {
    readonly context = input.required<FormPresentationContext>();
}
@Component({
    selector: 'qa-conformance-detail-frame',
    template: '<article><ng-content /></article>',
    styles: [
        ':host{display:block;min-width:0}article{border:2px dotted currentColor;padding:.25rem;min-width:0}',
    ],
})
class ConformanceDetailFrame implements FormPresentation {
    readonly context = input.required<FormPresentationContext>();
}
const form = FORM_EXTERNAL_THEMES.find((theme) => theme.id === 'form-external-all')?.components;
if (
    !form?.form ||
    !form.formBody ||
    !form.formTabs ||
    !form.formSection ||
    !form.formGroup ||
    !form.formActions
)
    throw new Error('Missing independent form presentations');
export const FRAME_CONFORMANCE_COMPONENTS = {
    form: form.form,
    formBody: form.formBody,
    formTabs: form.formTabs,
    formSection: form.formSection,
    formGroup: form.formGroup,
    formActions: form.formActions,
    listGrid: ConformanceListFrame,
    detailGrid: ConformanceDetailFrame,
} as const;

const path = (name: string): ValuePath => [{ kind: 'property', name }];
const exact = '18446744073709551615';

@Component({
    selector: 'qa-form-frame-conformance',
    imports: [FormComposition, FormSlot, ListGrid],
    template: `<div class="frame-toolbar">
            <button type="button" (click)="theme.activate('frame-conformance-external')">
                External frames
            </button>
            <button type="button" (click)="theme.activate('component-conformance-external')">
                Fallback frames
            </button>
            <button type="button" (click)="readOnly.update(toggle)">Toggle frame read only</button>
            <button type="button" (click)="form().revealPath(cellPath)">Reveal frame cell</button>
        </div>
        <aur-list-grid [context]="list()" (rowSelected)="selection.set($event)" />
        <aur-form
            [definition]="definition"
            [contexts]="contexts()"
            [layout]="layout"
            [collectionContexts]="collections()"
            [readOnly]="readOnly()"
            (fieldEdit)="edit($event)"
            (fieldChange)="scalarCount.update(increment)"
            (collectionChange)="change($event)"
            (actionSelected)="actions.update(append($event))"
        >
            <ng-template aurFormSlot="owned" let-readOnly="readOnly">
                <label for="d2-owned">Frame-owned draft</label>
                <input id="d2-owned" value="Unbound local draft" [readOnly]="readOnly" />
            </ng-template>
        </aur-form>
        <pre data-testid="frame-resolution">{{ encode(resolution()) }}</pre>
        <pre data-testid="frame-input">{{ encode(value()) }}</pre>
        <pre data-testid="frame-edits">{{ encode(edits()) }}</pre>
        <pre data-testid="frame-changes">{{ encode(changes()) }}</pre>
        <pre data-testid="frame-actions">{{ encode(actions()) }}</pre>
        <output data-testid="frame-selection">{{ selection() }}</output>
        <output data-testid="frame-scalar">{{ scalarCount() }}</output>`,
    styles: [
        ':host{display:block;min-width:0}.frame-toolbar{display:flex;flex-wrap:wrap;gap:.5rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}input{max-width:100%;box-sizing:border-box}',
    ],
})
export class FormFrameConformanceTestbed {
    readonly theme = inject(ThemeService);
    private readonly resolver = inject(ThemeResolver);
    readonly form = viewChild.required(FormComposition);
    readonly readOnly = signal(false);
    readonly toggle = (v: boolean) => !v;
    readonly increment = (v: number) => v + 1;
    readonly encode = JSON.stringify;
    readonly append = (value: string) => (values: readonly string[]) => [...values, value];
    readonly value = signal<EditingInput>({ kind: 'raw', text: exact });
    readonly rows = signal<readonly DetailGridRow[]>([
        { key: 'one', label: 'Line one', values: { quantity: exact } },
    ]);
    readonly edits = signal<readonly FormFieldEdit[]>([]);
    readonly changes = signal<readonly DetailGridChange[]>([]);
    readonly actions = signal<readonly string[]>([]);
    readonly selection = signal('');
    readonly scalarCount = signal(0);
    readonly resolution = computed(() => {
        this.theme.current();
        return Object.keys(FRAME_CONFORMANCE_COMPONENTS).map((name) => {
            const key = name as keyof typeof FRAME_CONFORMANCE_COMPONENTS;
            return {
                key,
                external: this.resolver.resolveComponent(key) === FRAME_CONFORMANCE_COMPONENTS[key],
            };
        });
    });
    readonly cellPath: ValuePath = [
        ...path('rows'),
        { kind: 'row', key: 'one' },
        ...path('quantity'),
    ];
    readonly definition: FormDefinition = {
        id: 'd2-form',
        label: 'Frame conformance form',
        fields: [{ id: 'amount', path: path('amount'), artifact: 'field.INTEGER' }],
        collections: [{ id: 'rows', path: path('rows') }],
        actions: [
            { id: 'inspect', label: 'Inspect frame', enabled: true },
            { id: 'blocked', label: 'Blocked frame action', enabled: false },
        ],
    };
    readonly contexts = computed<FormFieldContexts>(() => ({
        amount: {
            id: 'd2-amount',
            label: 'Frame exact amount',
            value: null,
            documentInput: this.value(),
            help: 'Exact amount help',
        },
    }));
    readonly layout: FormLayout = {
        actions: [],
        tabs: [
            {
                id: 'main',
                label: 'Frame main tab',
                actions: [],
                sections: [
                    {
                        id: 'details',
                        label: 'Frame details',
                        collapsible: true,
                        initiallyCollapsed: false,
                        actions: [{ id: 'inspect' }, { id: 'blocked' }],
                        groups: [
                            {
                                id: 'mixed',
                                label: 'Frame mixed group',
                                fields: [path('amount')],
                                collections: [path('rows')],
                                slots: [{ id: 'owned' }],
                            },
                        ],
                    },
                ],
            },
            {
                id: 'other',
                label: 'Frame other tab',
                actions: [],
                sections: [
                    {
                        id: 'empty',
                        label: 'Frame empty section',
                        collapsible: false,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [{ id: 'empty', label: 'Frame empty group', fields: [] }],
                    },
                ],
            },
        ],
    };
    readonly list = computed<ListGridContext>(() => ({
        id: 'd2-list',
        label: 'Frame list',
        selectable: true,
        columns: [{ id: 'quantity', field: 'quantity', label: 'Quantity' }],
        rows: this.rows(),
    }));
    readonly collections = computed<FormCollectionContexts>(() => ({
        rows: {
            id: 'rows',
            label: 'Frame lines',
            path: path('rows'),
            columns: [
                { id: 'quantity', field: 'quantity', label: 'Quantity', artifact: 'field.INTEGER' },
            ],
            rows: this.rows(),
            ordered: false,
            readOnly: false,
            allowAdd: false,
            allowRemove: false,
            allowReorder: false,
        },
    }));
    edit(event: FormFieldEdit): void {
        this.edits.update((items) => [...items, event]);
        this.value.set(event.input);
    }
    change(event: DetailGridChange): void {
        this.changes.update((items) => [...items, event]);
        if (event.kind === 'cell')
            this.rows.update((rows) =>
                rows.map((row) =>
                    row.key === event.key
                        ? { ...row, values: { ...row.values, [event.field]: event.value } }
                        : row,
                ),
            );
    }
}
