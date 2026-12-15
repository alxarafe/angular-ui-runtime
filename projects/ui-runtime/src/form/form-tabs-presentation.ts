/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, input, viewChildren, type InputSignal } from '@angular/core';
import { AurActionFace } from '../theme/action-face.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

export interface FormTabPresentationItem {
    readonly id: string;
    readonly label: string;
    readonly tabId: string;
    readonly panelId: string;
}
export interface FormTabsPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly tabs: readonly FormTabPresentationItem[];
    readonly selectedTab: string;
    /** True means admitted; controlled state still belongs to the form/application. */
    readonly request: (id: string) => boolean;
}
/** Present tab controls and project the single retained set of runtime-owned panels. */
export interface FormTabsPresentation {
    readonly context: InputSignal<FormTabsPresentationContext>;
    focus(id: string): boolean;
    activeTab(): string | undefined;
}
/** Internal neutral horizontal keyboard policy. External presentations may choose vertical tabs. */
export function nextFormTab(
    tabs: readonly FormTabPresentationItem[],
    id: string,
    key: string,
): string | undefined {
    const index = tabs.findIndex((tab) => tab.id === id);
    if (index < 0) return undefined;
    switch (key) {
        case 'Home':
            return tabs[0]?.id;
        case 'End':
            return tabs.at(-1)?.id;
        case 'ArrowRight':
            return tabs[(index + 1) % tabs.length]?.id;
        case 'ArrowLeft':
            return tabs[(index + tabs.length - 1) % tabs.length]?.id;
        default:
            return undefined;
    }
}
@Component({
    selector: 'aur-form-tabs-presentation',
    host: { class: 'aur-control-group aur-tabs' },
    imports: [AurActionFace],
    standalone: true,
    template: `
        <div role="tablist" [attr.aria-label]="context().label">
            @for (tab of context().tabs; track tab.id) {
                <button
                    #tabButton
                    type="button"
                    role="tab"
                    [id]="tab.tabId"
                    [attr.data-aur-tab]="tab.id"
                    [attr.aria-controls]="tab.panelId"
                    [attr.aria-selected]="context().selectedTab === tab.id"
                    [tabIndex]="context().selectedTab === tab.id ? 0 : -1"
                    (click)="context().request(tab.id)"
                    (keydown)="navigate($event, tab.id)"
                >
                    <ng-container
                        *aurActionFace="['tab', context().id, tab.id]; navigation: true"
                        >{{ tab.label }}</ng-container
                    >
                </button>
            }
        </div>
        <ng-content />
    `,
    styles: [
        `
            :host {
                display: block;
                min-width: 0;
            }
            [role='tablist'] {
                display: flex;
                flex-wrap: wrap;
                gap: var(--aur-action-gap, var(--aur-space-2, 0.5rem));
                margin: 0.75rem 0;
                border-bottom: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid
                    var(--aur-border, var(--theme-border, currentColor));
            }
            button[role='tab'] {
                min-height: var(
                    --aur-control-min-height,
                    var(--_aur-theme-control-min-height, auto)
                );
                max-width: 100%;
                white-space: normal;
                overflow-wrap: anywhere;
                padding: var(--aur-control-padding, 0.5rem);
                margin: 0;
                font: inherit;
                cursor: pointer;
                border: 0;
                border-radius: var(--aur-radius, 0);
                border-bottom: 0.25rem solid transparent;
                background: transparent;
            }
            [role='tab'][aria-selected='true'] {
                color: var(
                    --aur-selected-text,
                    var(--aur-control-text, var(--aur-text, ButtonText))
                );
                font-weight: bold;
                border-bottom: 0.25rem solid currentColor;
            }
            :focus-visible {
                outline: var(--aur-focus-width, var(--_aur-theme-focus-width, 3px)) solid
                    var(--aur-focus-color, currentColor);
                outline-offset: var(--aur-focus-offset, var(--_aur-theme-focus-offset, 2px));
            }
        `,
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormTabsPresentation implements FormTabsPresentation {
    readonly context = input.required<FormTabsPresentationContext>();
    private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');
    focus(id: string): boolean {
        const tab = this.context().tabs.find((item) => item.id === id);
        const button = this.buttons().find(
            (item) => item.nativeElement.id === tab?.tabId,
        )?.nativeElement;
        if (!button) return false;
        button.focus({ preventScroll: true });
        return button.ownerDocument.activeElement === button;
    }
    activeTab(): string | undefined {
        const button = this.buttons().find(
            ({ nativeElement }) => nativeElement.ownerDocument.activeElement === nativeElement,
        )?.nativeElement;
        return this.context().tabs.find((tab) => tab.tabId === button?.id)?.id;
    }
    protected navigate(event: KeyboardEvent, id: string): void {
        if (event.defaultPrevented) return;
        const next = nextFormTab(this.context().tabs, id, event.key);
        if (next === undefined) return;
        event.preventDefault();
        if (this.context().request(next)) this.focus(next);
    }
}
