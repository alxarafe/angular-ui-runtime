/** Installed APF probe: an unregistered native tab family uses public roles only. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    AurFormTabsPresentation,
    ThemeScope,
    ThemeService,
    type FormTabsPresentationContext,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-future-tabs',
    host: { class: 'aur-control-group aur-tabs' },
    template: `
        <div role="tablist" aria-label="Independent tabs">
            @for (id of tabs; track id) {
                <button
                    type="button"
                    role="tab"
                    [id]="'future-' + id"
                    [attr.aria-controls]="'future-panel-' + id"
                    [attr.aria-selected]="selected() === id"
                    [tabIndex]="selected() === id ? 0 : -1"
                    (click)="selected.set(id)"
                    (keydown)="navigate($event, id)"
                >
                    {{ id }}
                </button>
            }
        </div>
        <div class="aur-tab-panels" style="display: contents">
            @for (id of tabs; track id) {
                <div
                    role="tabpanel"
                    [id]="'future-panel-' + id"
                    [attr.aria-labelledby]="'future-' + id"
                    [hidden]="selected() !== id"
                    tabindex="0"
                >
                    {{ id }} content
                </div>
            }
        </div>
    `,
})
class QaFutureTabs {
    readonly tabs = ['First', 'Second'];
    readonly selected = signal('First');
    navigate(event: KeyboardEvent, id: string): void {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next =
            event.key === 'Home'
                ? this.tabs[0]!
                : event.key === 'End'
                  ? this.tabs[1]!
                  : this.tabs.find((tab) => tab !== id)!;
        this.selected.set(next);
        (event.currentTarget as HTMLElement).ownerDocument
            .getElementById('future-' + next)
            ?.focus();
    }
}

@Component({
    selector: 'qa-testbed',
    imports: [ThemeScope, AurFormTabsPresentation, QaFutureTabs],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <section data-testid="common-tabs">
            <aur-form-tabs-presentation [context]="context()">
                <div class="aur-tab-panels" style="display: contents">
                    @for (tab of context().tabs; track tab.id) {
                        <div
                            role="tabpanel"
                            [id]="tab.panelId"
                            [attr.aria-labelledby]="tab.tabId"
                            [hidden]="selected() !== tab.id"
                            tabindex="0"
                        >
                            {{ tab.label }} content
                        </div>
                    }
                </div>
            </aur-form-tabs-presentation>
            <qa-future-tabs />
        </section>
        <div data-testid="unowned-tabs" role="tablist" aria-label="Unowned tabs">
            <button role="tab" type="button" aria-selected="true">Unowned</button>
        </div>
    </aur-theme-scope>`,
})
export class CommonTabsTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly selected = signal('First');
    readonly context = computed<FormTabsPresentationContext>(() => ({
        id: 'common-tabs',
        label: 'Ordinary tabs',
        tabs: ['First', 'Second'].map((id) => ({
            id,
            label: id,
            tabId: 'ordinary-' + id,
            panelId: 'ordinary-panel-' + id,
        })),
        selectedTab: this.selected(),
        request: (id) => {
            if (!['First', 'Second'].includes(id)) return false;
            this.selected.set(id);
            return true;
        },
    }));
}
