/** Repository-local APF internationalization probe; no i18n providers are required. */
import { Component, inject, signal } from '@angular/core';
import { AurI18n } from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-testbed',
    template: `<h1>Reactive internationalization QA</h1>
        <p data-testid="translation">{{ greeting() }}</p>
        <p data-testid="locale">{{ i18n.locale() }}</p>
        <label for="draft">Independent draft</label>
        <input id="draft" [value]="draft()" (input)="draft.set($any($event.target).value)" />
        <button (click)="i18n.setLanguage('es')">Spanish</button>
        <button (click)="i18n.setLanguage('en')">English</button>
        <button (click)="i18n.setLocale('es-ES')">Spanish locale</button>`,
})
export class I18nTestbed {
    readonly i18n = inject(AurI18n);
    readonly greeting = this.i18n.message({ id: 'aur.i18n.greeting', parameters: { name: 'Aur' } });
    readonly draft = signal('');
}
