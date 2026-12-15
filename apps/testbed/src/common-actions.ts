/** Installed APF probe: an unregistered component uses the public action roles only. */
import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
    AurFormActionsPresentation,
    ThemeScope,
    ThemeService,
    type FormActionsPresentationContext,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-future-action',
    host: { class: 'aur-control-group' },
    template: `<button
        class="aur-action-button"
        type="button"
        [disabled]="disabled()"
        (click)="activated.emit()"
    >
        Future action
    </button>`,
})
class QaFutureAction {
    readonly disabled = input(false);
    readonly activated = output<void>();
}

@Component({
    selector: 'qa-testbed',
    imports: [ThemeScope, AurFormActionsPresentation, QaFutureAction],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <button type="button" (click)="disabled.update(toggle)">Toggle actions</button>
        <section data-testid="common-actions">
            <aur-form-actions-presentation [context]="context()" />
            <qa-future-action [disabled]="disabled()" (activated)="futureCount.update(increment)" />
        </section>
        <output data-testid="ordinary-count">{{ ordinaryCount() }}</output>
        <output data-testid="future-count">{{ futureCount() }}</output>
    </aur-theme-scope>`,
})
export class CommonActionsTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly disabled = signal(false);
    readonly toggle = (value: boolean) => !value;
    readonly increment = (value: number) => value + 1;
    readonly ordinaryCount = signal(0);
    readonly futureCount = signal(0);
    readonly context = computed<FormActionsPresentationContext>(() => ({
        id: 'common-actions',
        label: 'Ordinary actions',
        actions: [{ id: 'ordinary', label: 'Ordinary action', enabled: !this.disabled() }],
        request: (id) => {
            if (id !== 'ordinary' || this.disabled()) return false;
            this.ordinaryCount.update(this.increment);
            return true;
        },
    }));
}
