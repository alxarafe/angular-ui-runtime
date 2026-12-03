/** Optional QA toolbar: only attached when ?i18n=1 is requested. */
import { Component, inject } from '@angular/core';
import { AurI18n } from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-i18n-controls',
    template: `<aside aria-label="QA language controls">
        <button (click)="i18n.setLanguage('en')">QA English</button>
        <button (click)="i18n.setLanguage('es')">QA Spanish</button>
        <button (click)="i18n.setLanguage('fr-CA')">QA fallback</button>
        <button (click)="late()">QA late catalog</button>
        <output data-testid="qa-language">{{ i18n.language() }}</output>
    </aside>`,
})
export class I18nControls {
    readonly i18n = inject(AurI18n);
    late(): void {
        this.i18n.registerCatalog({
            id: 'qa.late.es',
            namespace: 'aur',
            language: 'es',
            priority: 10,
            overrides: [
                'menu.more',
                'grid.next',
                'validation.text.minimumLength',
                'form.fields',
                'form.additionalFields',
            ],
            messages: {
                'form.fields': 'Campos propios',
                'form.additionalFields': 'Campos adicionales propios',
                'menu.more': 'Más menús — catálogo tardío',
                'grid.next': 'Página siguiente — catálogo tardío',
                'validation.text.minimumLength': 'Texto demasiado corto — catálogo tardío.',
            },
        });
    }
}
