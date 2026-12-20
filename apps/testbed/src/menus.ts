/** Installed-APF synthetic menu ownership and placement QA. */
import { Component, DestroyRef, inject, input, output, signal, viewChild } from '@angular/core';
import {
    ExternalMenu,
    ExternalOverflow,
    replayExternalMenu,
    replayExternalOverflow,
} from './menu-external';
import {
    ThemeShellOutlet,
    ThemeNavigationOutlet,
    ThemePanelOutlet,
    ThemeService,
    AurMenuPresentation,
    AurNavigationContainer,
    AurI18n,
    type MenuPresentation,
    type MenuPresentationContext,
    type MenuFocusTarget,
    type ThemeShellComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
    type ThemeLinkActivationHandler,
    type ThemeDefinition,
    type MenuDefinition,
    type MenuPlacement,
    type MenuDiagnostic,
    type MenuLinkActivationHandler,
} from '@alxarafe/ui-runtime';
import { DEFAULT_PACKAGE_THEMES } from './default-theme';
@Component({
    selector: 'qa-menu-region-shell',
    imports: [ThemePanelOutlet],
    template: `<header><ng-content select="[aur-shell-heading]" /></header>
        <aside aria-label="Special menu region">
            <ng-content select='[aur-theme-region="tools"]' />
        </aside>
        <main>
            <aur-theme-panel><ng-content select="[aur-shell-content]" /></aur-theme-panel>
        </main>
        <ng-content />`,
})
class MenuRegionShell implements ThemeShellComponent {
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly navigationSelected = output<ThemeNavigationSelection>();
}
const adaptiveDismissals = signal(0);
@Component({
    imports: [ThemeNavigationOutlet, AurNavigationContainer],
    template: `<header><ng-content select="[aur-shell-heading]" /></header>
        <button
            #navigationToggle
            type="button"
            [attr.aria-expanded]="opened()"
            (click)="opened.update(toggle)"
        >
            External navigation
        </button>
        <aside
            data-testid="external-navigation"
            [hidden]="!opened()"
            [aurNavigationContainer]="opened()"
            [aurNavigationToggle]="navigationToggle"
            [aurNavigationPolicy]="{ closeOnTerminalActivation: !keepOuterTerminal() }"
            (aurNavigationDismissed)="dismissOuter()"
        >
            <button #innerToggle type="button" (click)="innerOpened.update(toggle)">
                Inner navigation
            </button>
            <section
                data-testid="inner-navigation"
                [hidden]="!innerOpened()"
                [aurNavigationContainer]="innerOpened()"
                [aurNavigationToggle]="innerToggle"
                [aurNavigationPolicy]="{ closeOnOutsideInteraction: !keepInner() }"
                (aurNavigationDismissed)="innerOpened.set(false)"
            >
                <button type="button">Inner target</button>
            </section>
            <button type="button" (click)="reject.update(toggle)">Reject outer dismissal</button>
            <button type="button" (click)="keepInner.update(toggle)">Keep inner open</button>
            <button #probeToggle type="button" (click)="enableTerminalProbe()">
                Enable terminal probe
            </button>
            <button type="button" (click)="keepOuterTerminal.set(true)">
                Keep outer on terminal
            </button>
            <button type="button" (click)="keepProbeTerminal.set(true)">
                Keep probe on terminal
            </button>
            <div
                [hidden]="probeEnabled() && !terminalProbe()"
                [aurNavigationContainer]="terminalProbe()"
                [aurNavigationToggle]="probeToggle"
                [aurNavigationPolicy]="{ closeOnTerminalActivation: !keepProbeTerminal() }"
                (aurNavigationDismissed)="dismissProbe($event)"
            >
                <ng-content select='[aur-theme-region="navigation-before"]' />
            </div>
            <aur-theme-navigation
                [items]="navigation()"
                (selected)="navigationSelected.emit($event)"
            />
            <ng-content select='[aur-theme-region="navigation-after"]' />
        </aside>
        <ng-content select='[aur-theme-region="topbar-actions"]' />
        <output data-testid="adaptive-dismissals">{{ dismissals() }}</output>
        <output data-testid="probe-dismissals">{{ probeDismissals() }}</output>
        <main><ng-content select="[aur-shell-content]" /></main>
        <ng-content />`,
    styles: ['[hidden]{display:none!important}'],
})
class AdaptiveMenuShell implements ThemeShellComponent {
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly navigationSelected = output<ThemeNavigationSelection>();
    readonly opened = signal(false);
    readonly innerOpened = signal(false);
    readonly reject = signal(false);
    readonly keepInner = signal(false);
    readonly dismissals = adaptiveDismissals;
    readonly probeEnabled = signal(false);
    readonly terminalProbe = signal(false);
    readonly keepOuterTerminal = signal(false);
    readonly keepProbeTerminal = signal(false);
    readonly probeDismissals = signal(0);
    enableTerminalProbe(): void {
        this.probeEnabled.set(true);
        this.terminalProbe.set(true);
    }
    dismissProbe(reason: 'outside' | 'terminal' | 'escape'): void {
        if (reason === 'terminal') this.probeDismissals.update((value) => value + 1);
        this.terminalProbe.set(false);
    }
    dismissOuter(): void {
        this.dismissals.update((value) => value + 1);
        if (!this.reject()) this.opened.set(false);
    }
    readonly toggle = (value: boolean) => !value;
}
let captured: { replay: () => boolean; alive: () => boolean } | undefined;
@Component({
    imports: [AurMenuPresentation],
    template: `<aur-menu-presentation [context]="context()" />
        <button type="button" (click)="capture()">Capture menu action</button>`,
})
class MenuRaceProbe implements MenuPresentation {
    readonly context = input.required<MenuPresentationContext>();
    private readonly display = viewChild.required(AurMenuPresentation);
    private readonly owner = inject(DestroyRef);
    focus(target: MenuFocusTarget): boolean {
        return this.display().focus(target);
    }
    activeTarget(): MenuFocusTarget | undefined {
        return this.display().activeTarget();
    }
    reconcile(): void {
        this.display().reconcile();
    }
    capture(): void {
        const context = this.context();
        captured = {
            replay: () => context.request({ kind: 'select', itemId: 'action' }),
            alive: () => !this.owner.destroyed,
        };
    }
}
export const MENU_THEMES: readonly ThemeDefinition[] = [
    ...DEFAULT_PACKAGE_THEMES,
    { id: 'menu-regions', cssClass: 'aur-default', overrides: { shell: MenuRegionShell } },
    { id: 'menu-adaptive', cssClass: 'theme-default', overrides: { shell: AdaptiveMenuShell } },
    { id: 'menu-race', cssClass: 'theme-default', components: { menu: MenuRaceProbe } },
    { id: 'menu-external', cssClass: 'theme-default', components: { menu: ExternalMenu } },
    {
        id: 'overflow-external',
        cssClass: 'theme-default',
        components: { menuOverflow: ExternalOverflow },
    },
    {
        id: 'menus-external-both',
        cssClass: 'theme-default',
        overrides: { shell: MenuRegionShell },
        components: { menu: ExternalMenu, menuOverflow: ExternalOverflow },
    },
];
export const QA_MENUS: readonly MenuDefinition[] = ['primary', 'secondary', 'account'].flatMap(
    (kind) =>
        [0, 1].map((n) => ({
            id: kind + n,
            kind: kind as 'primary' | 'secondary' | 'account',
            label:
                kind +
                ' ' +
                n +
                ' — A very long menu label with repeated words and a verylongunbrokentokenabcdefghijklmnopqrstuv',
            items: [
                {
                    id: 'group',
                    current: n === 0,
                    label: 'Repeated group',
                    children: [
                        { id: 'action', label: 'Repeated action', action: 'opaque' },
                        {
                            id: 'disabled',
                            label: 'Disabled action',
                            action: 'opaque',
                            disabled: true,
                        },
                    ],
                },
                { id: 'native', label: 'Native link', href: '#native', current: n === 0 },
            ],
        })),
);
const POPUP_REVIEW_MENUS: readonly MenuDefinition[] = [
    {
        id: 'popup-primary',
        kind: 'primary',
        label: 'Popup review navigation',
        items: [
            {
                id: 'first',
                label: 'First group',
                children: [
                    {
                        id: 'nested-a',
                        label: 'Nested A',
                        children: [{ id: 'a', label: 'Action A', action: 'a' }],
                    },
                    {
                        id: 'nested-b',
                        label: 'Nested B',
                        children: [{ id: 'b', label: 'Action B', action: 'b' }],
                    },
                ],
            },
            {
                id: 'second',
                label: 'Second group',
                children: [{ id: 'c', label: 'Action C', action: 'c' }],
            },
        ],
    },
    {
        id: 'popup-account',
        kind: 'account',
        label: 'Popup review account',
        items: [
            {
                id: 'account',
                label: 'Account',
                children: [
                    { id: 'profile', label: 'Account profile and preferences', action: 'profile' },
                    {
                        id: 'blocked-profile',
                        label: 'Unavailable account operation',
                        action: 'blocked',
                        disabled: true,
                    },
                ],
            },
        ],
    },
];
@Component({
    selector: 'qa-testbed',
    imports: [ThemeShellOutlet, ThemeNavigationOutlet],
    template: `<h1>Typed menu QA</h1>
        <div class="themes">
            @for (id of themes; track id) {
                <button (click)="theme.activate(id)">{{ id }}</button>
            }
        </div>
        <button (click)="menus.set([])">Zero menus</button
        ><button (click)="menus.set([all[0]!])">One menu</button
        ><button (click)="menus.set(all)">Many menus</button>
        <button (click)="replayExternal(false)">Replay external menu</button>
        <button (click)="replayExternal(true)">Replay external overflow</button>
        <output data-testid="external-replay">{{ externalReplay() }}</output>
        <button (click)="changeAndReplay(false)">Block menu and replay</button>
        <button (click)="changeAndReplay(true)">Remove menu and replay</button>
        <output data-testid="menu-replay">{{ replayed() }}</output>
        <output data-testid="menu-alive-at-replay">{{ aliveAtReplay() }}</output>
        <output data-testid="menu-intent">{{ intent() }}</output><output
            data-testid="menu-diagnostics"
            >{{ diagnostics() }}</output
        ><output data-testid="menu-links">{{ links() }}</output>
        @if (transitionReview) {
            <output data-testid="menu-selection-count">{{ selectionCount() }}</output>
        }
        @if (legacyReview) {
            <button (click)="controlledLegacy.set(!controlledLegacy())">
                Toggle legacy opt-in
            </button>
            <button (click)="typedLegacy.set(!typedLegacy())">Toggle typed precedence</button>
            <button (click)="emptyStandalone.set(!emptyStandalone())">
                Toggle standalone items
            </button>
            <button (click)="i18n.setLanguage('es')">Spanish navigation labels</button>
            <button (click)="i18n.setLanguage('en')">English navigation labels</button>
            <section data-testid="standalone-legacy">
                <aur-theme-navigation
                    [items]="emptyStandalone() ? [] : legacyItems"
                    [interactionMode]="controlledLegacy() ? 'transient' : undefined"
                    [linkActivation]="legacyLink"
                    (selected)="intent.set('standalone/' + $event.itemId)"
                />
            </section>
        }
        <aur-theme-shell
            [content]="content"
            [menus]="legacyReview ? (typedLegacy() ? [] : undefined) : menus()"
            [navigationPlacement]="legacyReview && controlledLegacy() ? legacyPlacement : undefined"
            [linkActivation]="legacyReview ? legacyLink : undefined"
            (navigationSelected)="intent.set('shell/' + $event.itemId)"
            [menuPlacements]="placements"
            [navigation]="legacyReview ? legacyItems : legacy"
            [menuLinkActivation]="link"
            (menuSelected)="
                selectionCount.set(selectionCount() + 1);
                intent.set($event.menuId + '/' + $event.itemId)
            "
            (menuDiagnostics)="diagnose($event)"
        />
        <ng-template #content
            ><label
                [style.display]="mixedReview || legacyReview ? 'block' : null"
                [style.margin-block-start]="mixedReview || legacyReview ? '12rem' : null"
                >Owned draft<input aria-label="Owned draft" value="Unsaved"
            /></label>
            <p id="native">Native destination</p></ng-template
        >`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%;padding:.5rem;box-sizing:border-box}.themes{display:flex;flex-wrap:wrap;gap:.3rem}button,input{font:inherit;max-width:100%;box-sizing:border-box}output{display:block;overflow-wrap:anywhere}',
    ],
})
export class MenusTestbed {
    readonly i18n = inject(AurI18n);
    readonly emptyStandalone = signal(false);
    readonly theme = inject(ThemeService);
    readonly themes = [
        'default',
        'alternative',
        'cyberpunk',
        'vintage',
        'high-contrast',
        'menu-regions',
        'menu-adaptive',
        'menu-race',
        'menu-external',
        'overflow-external',
        'menus-external-both',
    ];
    private readonly popupReview = new URLSearchParams(location.search).get('popupReview') === '1';
    private readonly mixedReview = new URLSearchParams(location.search).get('mixedReview') === '1';
    readonly all: readonly MenuDefinition[] = this.popupReview
        ? POPUP_REVIEW_MENUS.map((menu) =>
              this.mixedReview && menu.id === 'popup-primary'
                  ? {
                        ...menu,
                        items: menu.items.map((item) => ({
                            ...item,
                            interactionMode: item.id === 'first' ? 'permanent' : 'transient',
                        })),
                    }
                  : menu,
          )
        : QA_MENUS;
    readonly menus = signal<readonly MenuDefinition[]>(this.all);
    readonly legacyReview = new URLSearchParams(location.search).get('legacyReview') === '1';
    readonly controlledLegacy = signal(false);
    readonly typedLegacy = signal(false);
    readonly legacyPlacement = {
        region: 'navigation-before',
        interactionMode: 'transient',
    } as const;
    readonly legacyItems: readonly ThemeNavigationItem[] = [
        {
            id: 'legacy-group',
            label: 'Legacy group',
            children: [
                { id: 'legacy-action', label: 'Legacy action' },
                { id: 'legacy-link', label: 'Legacy link', href: '#native' },
            ],
        },
    ];
    readonly legacyLink: ThemeLinkActivationHandler = (activation) => {
        activation.preventDefault();
        this.intent.set('link/' + activation.itemId);
    };
    readonly legacy: readonly ThemeNavigationItem[] = [
        { id: 'legacy', label: 'Legacy should be suppressed' },
    ];
    readonly placements: readonly MenuPlacement[] = this.popupReview
        ? [
              {
                  menuId: 'popup-primary',
                  region: 'navigation-before',
                  ...(new URLSearchParams(location.search).get('dismissalReview') === '1'
                      ? { interactionMode: 'transient' as const }
                      : {}),
              },
              { menuId: 'popup-account', region: 'topbar-actions' },
          ]
        : [
              {
                  menuId: 'primary0',
                  region:
                      new URLSearchParams(location.search).get('placedMenus') === '1'
                          ? 'navigation-before'
                          : 'tools',
              },
              { menuId: 'primary1', region: 'unknown' },
              { menuId: 'account0', region: 'tools' },
              { menuId: 'account0', region: 'tools' },
          ];
    readonly transitionReview =
        new URLSearchParams(location.search).get('transitionReview') === '1';
    readonly selectionCount = signal(0);
    readonly intent = signal('');
    readonly diagnostics = signal('');
    readonly links = signal(0);
    readonly link: MenuLinkActivationHandler = (activation) => {
        activation.preventDefault();
        this.links.update((n) => n + 1);
        this.intent.set(activation.menuId + '/' + activation.itemId);
    };
    readonly externalReplay = signal<boolean | null>(null);
    replayExternal(overflow: boolean): void {
        this.externalReplay.set(overflow ? replayExternalOverflow() : replayExternalMenu());
    }
    readonly replayed = signal<boolean | null>(null);
    readonly aliveAtReplay = signal(false);
    private pendingReplay = false;
    changeAndReplay(remove: boolean): void {
        this.replayed.set(null);
        this.aliveAtReplay.set(false);
        this.pendingReplay = true;
        this.menus.set(
            remove
                ? this.all.filter((menu) => menu.id !== 'primary0')
                : this.all.map((menu) =>
                      menu.id === 'primary0'
                          ? {
                                ...menu,
                                items: menu.items.map((item) => ({ ...item, disabled: true })),
                            }
                          : menu,
                  ),
        );
    }
    diagnose(diagnostics: readonly MenuDiagnostic[]): void {
        this.diagnostics.set(diagnostics.map((d) => d.code).join(','));
        // Synchronous shell output: the authoritative definition is admitted but
        // retained menu inputs and physical destruction have not caught up yet.
        if (this.pendingReplay) {
            this.pendingReplay = false;
            this.aliveAtReplay.set(captured?.alive() ?? false);
            this.replayed.set(captured?.replay() ?? null);
        }
    }
}
