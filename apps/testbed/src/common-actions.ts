/** Installed APF probe: an unregistered component uses the public action roles only. */
import { Component, computed, inject, input, output, signal } from '@angular/core';
import {
    AurFormActionsPresentation,
    ListGrid,
    ThemeScope,
    ThemeService,
    type FormActionsPresentationContext,
    type ListGridContext,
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
    imports: [ThemeScope, AurFormActionsPresentation, QaFutureAction, ListGrid],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <button type="button" (click)="disabled.update(toggle)">Toggle actions</button>
        <section data-testid="common-actions">
            <aur-form-actions-presentation [context]="context()" />
            <qa-future-action [disabled]="disabled()" (activated)="futureCount.update(increment)" />
        </section>
        <section data-testid="list-actions">
            <aur-list-grid
                [context]="list()"
                [selectedKeys]="selectedKeys"
                (actionSelected)="listCount.set(listCount() + 1)"
            />
        </section>
        <section class="aur-field-presentation" data-testid="disabled-fields">
            <div role="group" aria-disabled="true" data-testid="disabled-group">
                <label for="qa-disabled-input">Disabled input</label>
                <input id="qa-disabled-input" value="Retained value" disabled />
                <label for="qa-disabled-select">Disabled select</label>
                <select id="qa-disabled-select" disabled>
                    <option>Retained choice</option>
                </select>
                <label><input type="checkbox" checked disabled /> Disabled checkbox</label>
                <span>Informational text</span>
            </div>
            <label for="qa-readonly-input">Readonly input</label>
            <input id="qa-readonly-input" value="Readonly value" readonly />
        </section>
        <output data-testid="list-count">{{ listCount() }}</output>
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
    readonly selectedKeys: readonly string[] = [];
    readonly listCount = signal(0);
    readonly list = computed<ListGridContext>(() => ({
        id: 'list-actions',
        label: 'Records',
        selectable: true,
        columns: [{ id: 'name', field: 'name', label: 'Name' }],
        rows: [{ key: 'a', label: 'Alpha', values: { name: 'Alpha' } }],
        actions: [
            { id: 'new', label: 'New record', enabled: true },
            { id: 'clear', label: 'Clear selection', enabled: false },
        ],
        selectionActions: [{ id: 'total', label: 'Calculate selection', enabled: false }],
    }));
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
