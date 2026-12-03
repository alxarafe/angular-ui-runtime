/** Repository-local installed-APF regional formatting acceptance fixture. */
import { Component, computed, inject, signal } from '@angular/core';
import { ExternalI18nProbe } from './external-i18n';
import {
    AurI18n,
    AurFormatter,
    AurFormattedValue,
    ThemeService,
    ListGrid,
    DetailGrid,
    FormComposition,
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    type ObjectValidationPlan,
    type FormDefinition,
    type AurValueFormat,
    type DetailGridContext,
} from '@alxarafe/ui-runtime';
let reads = 0;
const plan: ObjectValidationPlan = {
    kind: 'object',
    properties: {
        title: {
            kind: 'field',
            definition: {
                type: 'TEXT',
                get required() {
                    reads++;
                    return true;
                },
                nullable: false,
            },
        },
        rows: {
            kind: 'collection',
            row: {
                kind: 'object',
                properties: {
                    amount: {
                        kind: 'field',
                        definition: {
                            type: 'DECIMAL',
                            get required() {
                                reads++;
                                return true;
                            },
                            nullable: false,
                            allowExponent: true,
                        },
                    },
                },
            },
        },
    },
};
const definition: FormDefinition = {
    id: 'regional',
    label: 'Regional editor',
    fields: [{ id: 'title', path: [{ kind: 'property', name: 'title' }], artifact: 'field.TEXT' }],
    collections: [{ id: 'rows', path: [{ kind: 'property', name: 'rows' }] }],
};
const exact = '9007199254740993.1234567890123456789000';
@Component({
    selector: 'qa-testbed',
    imports: [AurFormattedValue, ListGrid, DetailGrid, FormComposition, ExternalI18nProbe],
    template: `
        <h1>Exact regional presentation</h1>
        <qa-external-i18n />
        @for (id of themes; track id) {
            <button (click)="theme.activate(id)">{{ id }}</button>
        }
        @for (locale of locales; track locale) {
            <button (click)="i18n.setLocale(locale)">{{ locale }}</button>
        }
        <button (click)="i18n.setLanguage('es')">Language Spanish</button>
        <button (click)="startSave()">Start save</button>
        <label for="draft">Independent draft</label
        ><input id="draft" [value]="draft()" (input)="draft.set($any($event.target).value)" />
        <p data-testid="decimal"><aur-formatted-value [value]="exact" [format]="decimal" /></p>
        <p data-testid="currency"><aur-formatted-value [value]="exact" [format]="currency" /></p>
        <p data-testid="percent"><aur-formatted-value [value]="'0.1250'" [format]="percent" /></p>
        <p data-testid="time">
            <aur-formatted-value [value]="'23:59:59.1234567'" [format]="clock" />
        </p>
        <p data-testid="date"><aur-formatted-value [value]="'0001-01-01'" [format]="date" /></p>
        <p data-testid="instant">
            <aur-formatted-value [value]="'2024-03-31T01:30:00.1234567Z'" [format]="instant" />
        </p>
        <aur-list-grid
            [context]="list"
            [regionalCounts]="true"
            [selectedKeys]="selectedKeys"
            [paging]="paging"
            (pageChange)="events.update(increment)"
            (selectionChange)="events.update(increment)"
        />
        <aur-form
            [definition]="definition"
            [contexts]="binding().contexts"
            [collectionContexts]="binding().collectionContexts"
            (fieldEdit)="events.update(increment)"
            (collectionEdit)="events.update(increment)"
            (fieldChange)="events.update(increment)"
            (collectionChange)="events.update(increment)"
        />
        <aur-detail-grid
            data-testid="custom-grid"
            [context]="customGrid"
            (gridChange)="events.update(increment)"
            (gridEdit)="events.update(increment)"
            (gridPage)="events.update(increment)"
            (gridTouched)="events.update(increment)"
        />
        <output data-testid="regional-state">{{ state() }}</output>
        <output data-testid="regional-counters">{{ counters() }}</output>
    `,
    styles: [
        ':host{display:block;min-width:0}button{margin:.25rem}output{display:block;overflow-wrap:anywhere}',
    ],
})
export class RegionalTestbed {
    readonly i18n = inject(AurI18n);
    readonly formatter = inject(AurFormatter);
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly locales = ['en-GB', 'es-ES', 'hi-IN', 'ar-EG'];
    readonly exact = exact;
    readonly decimal: AurValueFormat = { kind: 'decimal', useGrouping: false };
    readonly currency: AurValueFormat = {
        kind: 'currency',
        currency: 'KWD',
        currencyDisplay: 'code',
        useGrouping: false,
    };
    readonly percent: AurValueFormat = { kind: 'percent', input: 'ratio' };
    readonly clock: AurValueFormat = { kind: 'time', hourCycle: 'h23' };
    readonly date: AurValueFormat = { kind: 'date' };
    readonly instant: AurValueFormat = {
        kind: 'datetime',
        zone: 'convert',
        timeZone: 'Europe/Madrid',
        hourCycle: 'h23',
    };
    readonly definition = definition;
    readonly draft = signal('ñ李🙂 exact draft');
    readonly events = signal(0);
    readonly requests = signal(0);
    readonly tick = signal(0);
    readonly increment = (n: number) => n + 1;
    readonly selectedKeys = ['a'];
    readonly paging = { offset: 10000, pageSize: 100, total: 123456, previous: true, next: true };
    readonly customGrid: DetailGridContext = {
        id: 'custom-display',
        label: 'Consumer displays',
        path: [{ kind: 'property', name: 'custom' }],
        columns: [{ id: 'value', field: 'value', label: 'Custom value', artifact: 'field.STRING' }],
        ordered: false,
        readOnly: true,
        allowAdd: false,
        allowRemove: false,
        allowReorder: false,
        rows: [
            {
                key: 'null',
                label: 'Null row',
                values: { value: null },
                displayValues: { value: 'Consumer null' },
                contexts: { value: { documentInput: { kind: 'value', value: null } } },
            },
            {
                key: 'absent',
                label: 'Absent row',
                values: { value: '' },
                displayValues: { value: 'Consumer absent' },
                contexts: { value: { documentInput: { kind: 'absent' } } },
            },
            {
                key: 'raw',
                label: 'Draft row',
                values: { value: '1e-' },
                displayValues: { value: 'Consumer raw' },
                contexts: { value: { documentInput: { kind: 'raw', text: '1e-' } } },
            },
            {
                key: 'empty',
                label: 'Empty row',
                values: { value: 'Canonical value' },
                displayValues: { value: '' },
            },
        ],
    };
    readonly list = {
        id: 'regional-list',
        label: 'Exact list',
        columns: [
            {
                id: 'amount',
                field: 'amount',
                label: 'Amount',
                valueFormat: { kind: 'decimal' } as const,
            },
        ],
        rows: [
            { key: 'a', label: 'Exact row', values: { amount: exact } },
            {
                key: 'b',
                label: 'Explicit row',
                values: { amount: exact },
                displayValues: { amount: 'Consumer representation' },
            },
        ],
    };
    readonly session = new DocumentSession(
        createDocumentState({
            kind: 'object',
            properties: {
                title: {
                    kind: 'field',
                    equality: { type: 'exact' },
                    input: { kind: 'value', value: 'Title' },
                },
                rows: {
                    kind: 'collection',
                    ordered: true,
                    allowAdd: false,
                    allowRemove: false,
                    allowReorder: false,
                    rows: [
                        {
                            key: 'opaque',
                            value: {
                                kind: 'object',
                                properties: {
                                    amount: {
                                        kind: 'field',
                                        equality: { type: 'exact' },
                                        input: { kind: 'value', value: exact },
                                    },
                                },
                            },
                        },
                    ],
                },
            },
        }),
    );
    private readonly unsubscribe = this.session.subscribe(() => {
        this.tick.update(this.increment);
        if (this.session.save.kind === 'saving') this.requests.update(this.increment);
    });
    constructor() {
        this.session.change({
            kind: 'field',
            path: [{ kind: 'property', name: 'title' }],
            input: { kind: 'raw', text: 'Canonical ñ李🙂 draft' },
        });
    }
    readonly binding = computed(() => {
        this.tick();
        return bindDocumentEditor(this.session, {
            definition,
            plan,
            fields: { title: { id: 'title', label: 'Canonical draft' } },
            collections: {
                rows: {
                    label: 'Read-only values',
                    fields: { amount: { readOnly: true } },
                    columns: [
                        {
                            id: 'amount',
                            field: 'amount',
                            label: 'Amount',
                            artifact: 'field.DECIMAL',
                            valueFormat: { kind: 'decimal' },
                        },
                    ],
                },
            },
        });
    });
    readonly state = () =>
        JSON.stringify({
            state: this.session.state,
            save: this.session.save,
            validation: this.binding().validation,
        });
    readonly counters = () =>
        JSON.stringify({ reads, events: this.events(), requests: this.requests() });
    startSave(): void {
        this.session.submit(plan);
    }
    ngOnDestroy(): void {
        this.unsubscribe();
    }
}
