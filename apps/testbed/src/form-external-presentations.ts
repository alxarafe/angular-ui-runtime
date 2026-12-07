/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF consumer. No runtime source imports or neutral component delegation.
import { Component, ElementRef, input, viewChild, viewChildren } from '@angular/core';
import type {
    FormActionsPresentation,
    FormActionsPresentationContext,
    FormBodyPresentation,
    FormBodyPresentationContext,
    FormGroupPresentation,
    FormGroupPresentationContext,
    FormPresentation,
    FormPresentationContext,
    FormSectionPresentation,
    FormSectionPresentationContext,
    FormTabsPresentation,
    FormTabsPresentationContext,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

const focus = (node: HTMLButtonElement | undefined): boolean => {
    if (!node || node.disabled) return false;
    node.focus({ preventScroll: true });
    return node.ownerDocument.activeElement === node;
};
const active = (node: HTMLButtonElement | undefined): boolean =>
    !!node && node.ownerDocument.activeElement === node;
const surface =
    ':host{display:block;min-width:0}button{font:inherit;max-width:100%;overflow-wrap:anywhere}';

@Component({
    selector: 'qa-external-form-frame',
    standalone: true,
    template: '<article><ng-content /></article>',
    styles: [surface],
})
class ExternalFrame implements FormPresentation {
    readonly context = input.required<FormPresentationContext>();
}
@Component({
    selector: 'qa-external-form-body',
    standalone: true,
    template:
        '<article><header><h2 [id]="context().headingId">{{ context().label }}</h2></header><div class="body-content"><ng-content /></div></article>',
    styles: [surface],
})
class ExternalBody implements FormBodyPresentation {
    readonly context = input.required<FormBodyPresentationContext>();
}
@Component({
    selector: 'qa-external-form-group',
    standalone: true,
    template:
        '<div role="group" [attr.aria-label]="context().label"><strong>{{ context().label }}</strong><div class="group-content"><ng-content /></div></div>',
    styles: [surface, '.group-content{display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem}'],
})
class ExternalGroup implements FormGroupPresentation {
    readonly context = input.required<FormGroupPresentationContext>();
}
@Component({
    selector: 'qa-external-form-section',
    standalone: true,
    template: `<div role="region" [attr.aria-labelledby]="context().headingId">
        <header>
            <h3 [id]="context().headingId">
                @if (context().collapsible) {
                    <button
                        #toggle
                        type="button"
                        [attr.aria-expanded]="!context().collapsed"
                        [attr.aria-controls]="context().contentId"
                        (click)="context().request(!context().collapsed)"
                    >
                        {{ context().label }}
                    </button>
                } @else {
                    {{ context().label }}
                }
            </h3>
        </header>
        <div class="section-content"><ng-content /></div>
    </div>`,
    styles: [surface],
})
class ExternalSection implements FormSectionPresentation {
    readonly context = input.required<FormSectionPresentationContext>();
    private readonly toggle = viewChild<ElementRef<HTMLButtonElement>>('toggle');
    focus(): boolean {
        return focus(this.toggle()?.nativeElement);
    }
    activeToggle(): boolean {
        return active(this.toggle()?.nativeElement);
    }
}
@Component({
    selector: 'qa-external-form-tabs',
    standalone: true,
    template: `<div class="vertical-layout">
        <nav role="tablist" aria-orientation="vertical" [attr.aria-label]="context().label">
            @for (tab of context().tabs; track tab.id) {
                <button
                    #tabButton
                    type="button"
                    role="tab"
                    [id]="tab.tabId"
                    [attr.aria-controls]="tab.panelId"
                    [attr.aria-selected]="context().selectedTab === tab.id"
                    [tabIndex]="context().selectedTab === tab.id ? 0 : -1"
                    (click)="context().request(tab.id)"
                    (keydown)="navigate($event, tab.id)"
                >
                    {{ tab.label }}
                </button>
            }
        </nav>
        <div class="panels"><ng-content /></div>
    </div>`,
    styles: [
        surface,
        'nav{display:flex;flex-direction:column;align-items:flex-start;gap:.25rem}.vertical-layout,.panels{min-width:0}',
    ],
})
class ExternalTabs implements FormTabsPresentation {
    readonly context = input.required<FormTabsPresentationContext>();
    private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');
    focus(id: string): boolean {
        const tab = this.context().tabs.find((item) => item.id === id);
        return focus(
            this.buttons().find((item) => item.nativeElement.id === tab?.tabId)?.nativeElement,
        );
    }
    activeTab(): string | undefined {
        const button = this.buttons().find((item) => active(item.nativeElement));
        return this.context().tabs.find((item) => item.tabId === button?.nativeElement.id)?.id;
    }
    protected navigate(event: KeyboardEvent, id: string): void {
        if (event.defaultPrevented) return;
        const tabs = this.context().tabs;
        const index = tabs.findIndex((item) => item.id === id);
        if (index < 0) return;
        const next =
            event.key === 'Home'
                ? tabs[0]
                : event.key === 'End'
                  ? tabs.at(-1)
                  : event.key === 'ArrowDown'
                    ? tabs[(index + 1) % tabs.length]
                    : event.key === 'ArrowUp'
                      ? tabs[(index + tabs.length - 1) % tabs.length]
                      : undefined;
        if (!next) return;
        event.preventDefault();
        if (this.context().request(next.id)) this.focus(next.id);
    }
}
@Component({
    selector: 'qa-external-form-actions',
    standalone: true,
    template: `<ul role="group" [attr.aria-label]="context().label">
        @for (action of context().actions; track action.id) {
            <li>
                <button
                    #actionButton
                    type="button"
                    [attr.data-qa-action]="action.id"
                    [disabled]="!action.enabled"
                    (click)="context().request(action.id)"
                >
                    {{ action.label }}
                </button>
            </li>
        }
        @if (context().actions.length) {
            <li><button type="button" (click)="capture()">Capture action context</button></li>
        }
    </ul>`,
    styles: [surface, 'ul{display:flex;flex-wrap:wrap;list-style:none;padding:0;gap:.5rem}'],
})
class ExternalActions implements FormActionsPresentation {
    readonly context = input.required<FormActionsPresentationContext>();
    private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('actionButton');
    focus(id: string): boolean {
        return focus(
            this.buttons().find((item) => item.nativeElement.dataset['qaAction'] === id)
                ?.nativeElement,
        );
    }
    activeAction(): string | undefined {
        return this.buttons().find((item) => active(item.nativeElement))?.nativeElement.dataset[
            'qaAction'
        ];
    }
    protected capture(): void {
        // Intentionally retain the original callback, not a lookup of the latest context.
        const request = this.context().request;
        (
            globalThis as typeof globalThis & { __qaFormAction?: (id: string) => boolean }
        ).__qaFormAction = request;
    }
}

const ports = {
    formBody: ExternalBody,
    formTabs: ExternalTabs,
    formSection: ExternalSection,
    formGroup: ExternalGroup,
    formActions: ExternalActions,
};
export const FORM_EXTERNAL_THEMES: readonly ThemeDefinition[] = [
    {
        id: 'form-external-body',
        cssClass: 'theme-default',
        overrides: {},
        components: { formBody: ExternalBody },
    },
    {
        id: 'form-external-tabs',
        cssClass: 'theme-default',
        overrides: {},
        components: { formTabs: ExternalTabs },
    },
    {
        id: 'form-external-section',
        cssClass: 'theme-default',
        overrides: {},
        components: { formSection: ExternalSection },
    },
    {
        id: 'form-external-group',
        cssClass: 'theme-default',
        overrides: {},
        components: { formGroup: ExternalGroup },
    },
    {
        id: 'form-external-actions',
        cssClass: 'theme-default',
        overrides: {},
        components: { formActions: ExternalActions },
    },
    {
        id: 'form-external-all',
        cssClass: 'theme-default',
        overrides: {},
        components: { form: ExternalFrame, ...ports },
    },
];
