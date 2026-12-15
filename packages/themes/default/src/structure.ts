import { AurI18n } from '@alxarafe/ui-runtime';
/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import {
    inject,
    Component,
    input,
    output,
    signal,
    computed,
    effect,
    viewChild,
    ElementRef,
    DestroyRef,
} from '@angular/core';
import {
    AurActionFace,
    ThemeNavigationOutlet,
    ThemeService,
    ThemePanelOutlet,
    activateThemeLink,
    type ThemeLinkActivationHandler,
    type ThemeShellComponent,
    type ThemeNavigationComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'aur-default-navigation-tree',
    imports: [AurActionFace, NavigationTree],
    template: ` <ul>
        @for (item of items(); track item.id) {
            <li>
                @if (item.disabled) {
                    <span aria-disabled="true">{{ item.label }}</span>
                } @else if (item.href) {
                    <a
                        [href]="item.href"
                        [attr.target]="item.target ?? null"
                        [attr.download]="item.download ?? null"
                        (click)="activateLink(item, $event, linkActivation())"
                        [attr.aria-current]="item.current ? 'page' : null"
                        ><ng-container
                            *aurActionFace="
                                ['navigation-activation', undefined, item.id];
                                navigation: true
                            "
                            >{{ item.label }}</ng-container
                        ></a
                    >
                } @else if (item.children?.length) {
                    <span>{{ item.label }}</span>
                } @else {
                    <button type="button" (click)="selected.emit({ itemId: item.id })">
                        <ng-container
                            *aurActionFace="
                                ['navigation-activation', undefined, item.id];
                                navigation: true
                            "
                            >{{ item.label }}</ng-container
                        >
                    </button>
                }
                @if (!item.disabled && item.children?.length) {
                    <aur-default-navigation-tree
                        [items]="item.children!"
                        [linkActivation]="linkActivation()"
                        (selected)="selected.emit($event)"
                    />
                }
            </li>
        }
    </ul>`,
})
class NavigationTree {
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly activateLink = activateThemeLink;
    readonly selected = output<ThemeNavigationSelection>();
}

@Component({
    selector: 'aur-default-navigation',
    imports: [NavigationTree],
    template: `<nav [attr.aria-label]="i18n.translate({ id: 'aur.theme.default.navigation' })">
        <aur-default-navigation-tree
            [items]="items()"
            [linkActivation]="linkActivation()"
            (selected)="selected.emit($event)"
        />
    </nav>`,
})
export class DefaultNavigation implements ThemeNavigationComponent {
    protected readonly i18n = inject(AurI18n);
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly selected = output<ThemeNavigationSelection>();
}

@Component({
    selector: 'aur-default-panel',
    template: '<div class="aur-default-panel aur-surface-raised"><ng-content /></div>',
})
export class DefaultPanel {}

@Component({
    selector: 'aur-default-shell',
    imports: [ThemeNavigationOutlet, ThemePanelOutlet],
    templateUrl: './shell.html',
})
export class DefaultShell implements ThemeShellComponent {
    protected readonly i18n = inject(AurI18n);
    private readonly navigationPanel = viewChild<ElementRef<HTMLDetailsElement>>('navigationPanel');
    private compactNavigationOpen = false;
    private wasCompact = false;
    private readonly viewport =
        inject<ElementRef<HTMLElement>>(
            ElementRef,
        ).nativeElement.ownerDocument.defaultView?.matchMedia?.('(max-width: 680px)');
    private readonly narrow = signal(this.viewport?.matches ?? false);
    private readonly theme = inject(ThemeService);
    protected readonly compact = computed(
        () => this.narrow() && ['default', 'alternative'].includes(this.theme.current().id),
    );
    constructor() {
        const owner = inject(DestroyRef);
        const update = (event: MediaQueryListEvent) => this.narrow.set(event.matches);
        this.viewport?.addEventListener('change', update);
        owner.onDestroy(() => this.viewport?.removeEventListener('change', update));
        // Native details owns its open state in compact mode. Only a change of
        // presentation mode may restore it; no asynchronous toggle-to-binding loop.
        effect(() => {
            const panel = this.navigationPanel()?.nativeElement;
            const compact = this.compact();
            if (!panel) return;
            if (this.wasCompact && !compact) this.compactNavigationOpen = panel.open;
            if (compact !== this.wasCompact || !compact) {
                panel.open = !compact || this.compactNavigationOpen;
            }
            this.wasCompact = compact;
        });
    }
    protected closeNavigation(event: Event, panel: HTMLDetailsElement, toggle: HTMLElement): void {
        if (!this.compact() || !panel.open || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        panel.open = false;
        toggle.focus();
    }
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly navigationSelected = output<ThemeNavigationSelection>();
}
