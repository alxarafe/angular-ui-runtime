/** Installed APF probe for a shared action and navigation caption family. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    AurActionFace,
    actionFaceId,
    AurFormTabsPresentation,
    AurMenuPresentationOutlet,
    AurMenuOverflowPresentation,
    ThemeNavigationOutlet,
    ThemeScope,
    ThemeService,
    providePresentationFamilies,
    type FormTabsPresentationContext,
    type MenuDefinition,
    type MenuLinkActivationHandler,
    type MenuOverflowPresentationContext,
    type ThemeDefinition,
    type ThemeLinkActivationHandler,
    type ThemeNavigationItem,
} from '@alxarafe/aur';
import { VintageMenuOverflowPresentation } from '@alxarafe/ui-theme-vintage';
import { PACKAGED_THEMES } from './default-theme';

@Component({
    selector: 'qa-navigation-common-face',
    template: '<span><ng-content /></span>',
    styles: [':host{display:inline;text-decoration:underline}'],
})
class CommonFace {}
@Component({
    selector: 'qa-navigation-type-face',
    template: '<span><ng-content /></span>',
    styles: [':host{display:inline;text-decoration:underline dashed}'],
})
class TypeFace {}
@Component({
    selector: 'qa-navigation-instance-face',
    template: '<span><ng-content /></span>',
    styles: [':host{display:inline;text-decoration:underline double}'],
})
class InstanceFace {}

// Exercise the real packaged structural presenters, not look-alikes. Only the
// fixture adds specialization to them; the official theme registrations do not.
export const NAVIGATION_FAMILY_THEMES: readonly ThemeDefinition[] = PACKAGED_THEMES.map(
    (theme) => ({
        ...theme,
        id: `navigation-${theme.id}`,
        presentationFamilies: {
            actionFace: { common: CommonFace },
            navigationFace: {
                types: { tab: TypeFace, 'menu-disclosure': TypeFace },
                instances: {
                    [actionFaceId('tab', 'navigation-tabs', 'second')]: InstanceFace,
                    [actionFaceId('menu-activation', 'navigation-menu', 'action')]: InstanceFace,
                },
            },
        },
    }),
);

@Component({
    selector: 'qa-local-navigation-face',
    imports: [AurActionFace],
    providers: [providePresentationFamilies({ navigationFace: { common: InstanceFace } })],
    template: `<button type="button" data-testid="local-navigation">
            <ng-container
                *aurActionFace="['future-navigation', 'local', 'activate']; navigation: true"
                >Local navigation</ng-container
            >
        </button>
        <button type="button" data-testid="local-ordinary">
            <ng-container *aurActionFace="['future', 'local', 'activate']"
                >Local ordinary</ng-container
            >
        </button>`,
})
class LocalNavigationFace {}

@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeScope,
        AurActionFace,
        AurFormTabsPresentation,
        AurMenuPresentationOutlet,
        AurMenuOverflowPresentation,
        VintageMenuOverflowPresentation,
        ThemeNavigationOutlet,
        LocalNavigationFace,
    ],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        <div class="switches">
            @for (id of themes; track id) {
                <button
                    type="button"
                    [attr.data-testid]="'theme-' + id"
                    (click)="theme.activate(id)"
                >
                    {{ id }}
                </button>
            }
        </div>
        <section data-testid="navigation-family">
            <aur-form-tabs-presentation [context]="tabs()">
                <div class="aur-tab-panels">
                    <div
                        id="navigation-panel-first"
                        role="tabpanel"
                        aria-labelledby="navigation-tab-first"
                        [hidden]="selected() !== 'first'"
                    >
                        <input aria-label="Retained draft" value="Exact draft" />
                    </div>
                    <div
                        id="navigation-panel-second"
                        role="tabpanel"
                        aria-labelledby="navigation-tab-second"
                        [hidden]="selected() !== 'second'"
                    >
                        Second content
                    </div>
                </div>
            </aur-form-tabs-presentation>
            <aur-menu-presentation-outlet
                [menu]="menu"
                [linkActivation]="menuLink"
                (selected)="menuIntent.set($event.itemId)"
            />
            <aur-theme-navigation
                [items]="legacy"
                [linkActivation]="legacyLink"
                (selected)="legacyIntent.set($event.itemId)"
            />
            <aur-menu-overflow-presentation data-testid="neutral-overflow" [context]="overflow()">
                Neutral retained content
            </aur-menu-overflow-presentation>
            <aur-vintage-menu-overflow data-testid="classic-overflow" [context]="classicOverflow()">
                Classic retained content
            </aur-vintage-menu-overflow>
            <button
                type="button"
                data-testid="future-navigation"
                (click)="futureCount.update(increment)"
            >
                <ng-container
                    *aurActionFace="['future-navigation', 'future', 'activate']; navigation: true"
                    >Future navigation</ng-container
                >
            </button>
            <button type="button" data-testid="ordinary-action">
                <ng-container *aurActionFace="['future', 'future', 'action']"
                    >Ordinary action</ng-container
                >
            </button>
            <qa-local-navigation-face />
        </section>
        <output data-testid="navigation-menu-intent">{{ menuIntent() }}</output>
        <output data-testid="navigation-legacy-intent">{{ legacyIntent() }}</output>
        <output data-testid="navigation-future-count">{{ futureCount() }}</output>
    </aur-theme-scope>`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%;overflow-wrap:anywhere}.switches{display:flex;flex-wrap:wrap;gap:.25rem}section[data-testid]{display:grid;grid-template-columns:minmax(0,1fr);gap:.5rem}input{box-sizing:border-box;max-width:100%}output{display:block;min-width:0;overflow-wrap:anywhere}',
    ],
})
export class NavigationFamilyTestbed {
    readonly theme = inject(ThemeService);
    readonly themes = [...PACKAGED_THEMES, ...NAVIGATION_FAMILY_THEMES].map((theme) => theme.id);
    readonly selected = signal('first');
    readonly menuIntent = signal('');
    readonly legacyIntent = signal('');
    readonly futureCount = signal(0);
    readonly increment = (n: number) => n + 1;
    readonly tabs = computed<FormTabsPresentationContext>(() => ({
        id: 'navigation-tabs',
        label: 'Navigation tabs',
        tabs: ['first', 'second'].map((id) => ({
            id,
            label: id === 'first' ? 'First' : 'Second',
            tabId: 'navigation-tab-' + id,
            panelId: 'navigation-panel-' + id,
        })),
        selectedTab: this.selected(),
        request: (id) => {
            if (!['first', 'second'].includes(id)) return false;
            this.selected.set(id);
            return true;
        },
    }));
    readonly menu: MenuDefinition = {
        id: 'navigation-menu',
        kind: 'primary',
        label: 'Shared menu',
        items: [
            { id: 'action', label: 'Menu action', action: 'open', current: true },
            { id: 'link', label: 'Menu link', href: '#destination' },
            { id: 'blocked', label: 'Blocked action', action: 'blocked', disabled: true },
            {
                id: 'group',
                label: 'Menu group',
                children: [{ id: 'child', label: 'Nested action', action: 'child' }],
            },
        ],
    };
    readonly menuLink: MenuLinkActivationHandler = (activation) => {
        activation.preventDefault();
        this.menuIntent.set('link:' + activation.itemId);
    };
    readonly legacy: readonly ThemeNavigationItem[] = [
        { id: 'legacy-action', label: 'Legacy action' },
        { id: 'legacy-link', label: 'Legacy link', href: '#destination' },
    ];
    readonly legacyLink: ThemeLinkActivationHandler = (activation) => {
        activation.preventDefault();
        this.legacyIntent.set('link:' + activation.itemId);
    };
    readonly open = signal(false);
    readonly classicOpen = signal(false);
    readonly overflow = computed<MenuOverflowPresentationContext>(() => ({
        open: this.open(),
        count: 1,
        label: 'More navigation',
        closeLabel: 'Close navigation',
        request: (open) => {
            this.open.set(open);
            return true;
        },
    }));
    readonly classicOverflow = computed<MenuOverflowPresentationContext>(() => ({
        open: this.classicOpen(),
        count: 1,
        label: 'More classic',
        closeLabel: 'Close classic',
        request: (open) => {
            this.classicOpen.set(open);
            return true;
        },
    }));
}
