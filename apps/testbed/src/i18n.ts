/** Repository-local APF internationalization probe; no i18n providers are required. */
import { Component, inject, signal } from '@angular/core';
import { AurI18n, type AurCatalog } from '@alxarafe/ui-runtime';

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
    imports: [I18nExtensionProbe],
    template: `<h1>Reactive internationalization QA</h1>
        <p data-testid="translation">{{ greeting() }}</p>
        <p data-testid="locale">{{ i18n.locale() }}</p>
        <label for="draft">Independent draft</label>
        <input id="draft" [value]="draft()" (input)="draft.set($any($event.target).value)" />
        <button (click)="i18n.setLanguage('es')">Spanish</button>
        <button (click)="i18n.setLanguage('en')">English</button>
        <button (click)="i18n.setLocale('es-ES')">Spanish locale</button>
        <qa-i18n-extension />`,
})
export class I18nTestbed {
    readonly i18n = inject(AurI18n);
    readonly greeting = this.i18n.message({ id: 'aur.i18n.greeting', parameters: { name: 'Aur' } });
    readonly draft = signal('');
}
