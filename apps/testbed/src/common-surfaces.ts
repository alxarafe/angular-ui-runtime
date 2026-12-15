/** Installed APF probe: an unregistered container uses public surface roles only. */
import { Component, inject } from '@angular/core';
import { FormComposition, ThemeScope, ThemeService, type FormDefinition } from '@alxarafe/aur';

@Component({
    selector: 'qa-future-surface',
    template: `<section class="aur-surface-frame aur-surface-raised">
        <h2>Independent surface</h2>
        <p>Application-owned content</p>
    </section>`,
})
class QaFutureSurface {}

@Component({
    selector: 'qa-testbed',
    imports: [ThemeScope, FormComposition, QaFutureSurface],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <section data-testid="common-surfaces">
            <aur-form data-testid="ordinary-frame" [definition]="definition" [contexts]="{}" />
            <qa-future-surface data-testid="future-frame" />
        </section>
    </aur-theme-scope>`,
})
export class CommonSurfacesTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly definition: FormDefinition = {
        id: 'common-surfaces',
        label: 'Ordinary form surface',
        fields: [],
    };
}
