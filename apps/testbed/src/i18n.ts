/** Repository-local APF internationalization probe; no i18n providers are required. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    AurI18n,
    FormComposition,
    FeedbackSummary,
    ListGrid,
    DetailGrid,
    type AurCatalog,
} from '@alxarafe/ui-runtime';

/** External component contributes its own namespace through the public package. */
@Component({
    selector: 'qa-i18n-extension',
    template: `<p data-testid="external-translation">{{ text() }}</p>
        <button [disabled]="loaded()" (click)="load()">Load external Spanish catalog</button>`,
})
class I18nExtensionProbe {
    private readonly i18n = inject(AurI18n);
    readonly loaded = signal(false);
    readonly text = this.i18n.message({ id: 'qa.extension.greeting' });
    constructor() {
        const catalog: AurCatalog = {
            id: 'qa.extension.en',
            namespace: 'qa.extension',
            language: 'en',
            messages: { greeting: 'External greeting' },
        };
        this.i18n.registerCatalog(catalog);
    }
    load(): void {
        this.i18n.registerCatalog({
            id: 'qa.extension.es',
            namespace: 'qa.extension',
            language: 'es',
            messages: { greeting: 'Saludo externo' },
        });
        this.loaded.set(true);
    }
}

@Component({
    selector: 'qa-testbed',
    imports: [I18nExtensionProbe, FormComposition, FeedbackSummary, ListGrid, DetailGrid],
    template: `<h1>Reactive internationalization QA</h1>
        <p data-testid="translation">{{ greeting() }}</p>
        <p data-testid="locale">{{ i18n.locale() }}</p>
        <label for="draft">Independent draft</label>
        <input id="draft" [value]="draft()" (input)="draft.set($any($event.target).value)" />
        <button (click)="i18n.setLanguage('es')">Spanish</button>
        <button (click)="i18n.setLanguage('en')">English</button>
        <button (click)="i18n.setLocale('es-ES')">Spanish locale</button>
        <qa-i18n-extension />
        <button (click)="consumerLabel.set('Etiqueta ñ李🙂')">Update consumer label</button>
        <aur-form
            [definition]="definition"
            [contexts]="contexts()"
            [layout]="acceptance ? emptyLayout : undefined"
        />
        <aur-list-grid [context]="emptyGrid" [query]="customQuery" />
        <aur-feedback-summary [feedback]="[]" />
        <aur-feedback-summary [feedback]="[]" [label]="'Document feedback'" />
        @if (acceptance) {
            <aur-detail-grid [context]="emptyDetail" />
            <aur-feedback-summary [feedback]="[]" [label]="''" />
        }`,
})
export class I18nTestbed {
    readonly i18n = inject(AurI18n);
    readonly greeting = this.i18n.message({ id: 'aur.i18n.greeting', parameters: { name: 'Aur' } });
    readonly draft = signal('');
    readonly acceptance = new URLSearchParams(location.search).has('empty-text');
    readonly emptyGrid = {
        id: 'consumer-empty',
        label: 'Consumer table',
        columns: [{ id: 'value', field: 'value', label: 'Consumer column' }],
        rows: [],
        emptyLabel: this.acceptance ? '' : 'Consumer empty ñ',
    };
    readonly customQuery = { inputs: [], applyLabel: this.acceptance ? '' : 'Consumer apply ñ' };
    readonly consumerLabel = signal('Consumer label');
    readonly definition = {
        id: 'consumer-form',
        label: 'Consumer form',
        fields: [
            {
                id: 'field',
                path: [{ kind: 'property' as const, name: 'value' }],
                artifact: 'field.STRING' as const,
            },
        ],
    };
    readonly emptyDetail = {
        id: 'empty-detail',
        label: 'Consumer detail',
        path: [{ kind: 'property' as const, name: 'rows' }],
        ordered: false,
        readOnly: false,
        allowAdd: false,
        allowRemove: false,
        allowReorder: false,
        message: '',
        columns: [
            { id: 'value', field: 'value', label: 'Value', artifact: 'field.STRING' as const },
        ],
        rows: [{ key: 'a', label: 'Consumer row', values: { value: 'exact' }, message: '' }],
    };
    readonly emptyLayout = {
        actions: [],
        tabs: [
            {
                id: 'private-tab',
                label: '',
                actions: [],
                sections: [
                    {
                        id: 'private-section',
                        label: '',
                        collapsible: true,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [
                            {
                                id: 'private-group',
                                label: '',
                                fields: [[{ kind: 'property' as const, name: 'value' }]],
                            },
                        ],
                    },
                ],
            },
            { id: 'fallback-tab', actions: [], sections: [] },
        ],
    };
    readonly contexts = computed(() => ({
        field: { id: 'consumer-field', label: this.consumerLabel(), value: '18446744073709551615' },
    }));
}
