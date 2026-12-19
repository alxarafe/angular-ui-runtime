/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import {
    afterEveryRender,
    DestroyRef,
    Component,
    computed,
    ElementRef,
    inject,
    input,
} from '@angular/core';
import {
    AurActionFace,
    AurIcon,
    AurMenuPresentation,
    closeMenuBranch,
    type MenuFocusTarget,
    type MenuPresentation,
    type MenuPresentationContext,
    type MenuPresentationItem,
} from '@alxarafe/ui-runtime';
import { installRotationAnimation } from './navigation.js';

function containsCurrent(item: MenuPresentationItem): boolean {
    return !item.disabled && (item.current || item.children.some(containsCurrent));
}

@Component({
    selector: 'aur-cyberpunk-menu-activation',
    imports: [AurActionFace, AurIcon],
    template: `@if (item().activation; as activation) {
        @if (activation.kind === 'link' && !item().disabled) {
            <a
                [class.aur-cyberpunk-rail-control]="top()"
                [href]="activation.href"
                [attr.target]="activation.target ?? null"
                [attr.download]="activation.download ?? null"
                [attr.aria-current]="item().current ? 'page' : null"
                [attr.data-aur-menu-focus]="item().id"
                data-aur-menu-role="activation"
                (click)="link($event)"
            >
                @if (top()) {
                    <aur-icon
                        class="aur-cyberpunk-rail-icon"
                        [name]="
                            activation.kind === 'link' && activation.download !== undefined
                                ? 'download'
                                : 'forward'
                        "
                    />
                }
                <span class="aur-cyberpunk-rail-label"
                    ><ng-container
                        *aurActionFace="
                            ['menu-activation', context().id, item().id];
                            navigation: true
                        "
                        >{{ item().label }}</ng-container
                    ></span
                ></a
            >
        } @else {
            <button
                [class.aur-cyberpunk-rail-control]="top()"
                type="button"
                [disabled]="item().disabled"
                [attr.aria-current]="item().current ? 'page' : null"
                [attr.data-aur-menu-focus]="item().id"
                data-aur-menu-role="activation"
                (click)="context().request({ kind: 'select', itemId: item().id })"
            >
                @if (top()) {
                    <aur-icon
                        class="aur-cyberpunk-rail-icon"
                        [name]="
                            activation.kind === 'link' && activation.download !== undefined
                                ? 'download'
                                : 'forward'
                        "
                    />
                }
                <span class="aur-cyberpunk-rail-label"
                    ><ng-container
                        *aurActionFace="
                            ['menu-activation', context().id, item().id];
                            navigation: true
                        "
                        >{{ item().label }}</ng-container
                    ></span
                >
            </button>
        }
    }`,
})
class CyberpunkMenuActivation {
    readonly context = input.required<MenuPresentationContext>();
    readonly item = input.required<MenuPresentationItem>();
    readonly top = input(false);
    protected link(event: MouseEvent): void {
        if (!this.context().request({ kind: 'link', itemId: this.item().id, event }))
            event.preventDefault();
    }
}

@Component({
    selector: 'aur-cyberpunk-menu-tree',
    imports: [AurActionFace, CyberpunkMenuTree, CyberpunkMenuActivation, AurIcon],
    templateUrl: './menu-tree.html',
})
class CyberpunkMenuTree {
    readonly context = input.required<MenuPresentationContext>();
    readonly items = input.required<readonly MenuPresentationItem[]>();
    readonly top = input(false);
    protected readonly containsCurrent = containsCurrent;
    protected closeBranch(item: MenuPresentationItem, event: Event): void {
        closeMenuBranch(this.context(), item, event);
    }
    protected expand(item: MenuPresentationItem, event: MouseEvent): void {
        event.preventDefault();
        this.context().request({ kind: 'expand', itemId: item.id, expanded: !item.expanded });
    }
    protected syncOpen(item: MenuPresentationItem, event: Event): void {
        const details = event.currentTarget as HTMLDetailsElement;
        if (details.open !== item.expanded) details.open = item.expanded;
    }
}

/** A primary rail is a rotated view of the canonical input, not a local router. */
@Component({
    selector: 'aur-cyberpunk-menu',
    imports: [AurActionFace, AurMenuPresentation, CyberpunkMenuTree, AurIcon],
    template: `@if (context().kind === 'primary') {
            <nav [attr.aria-label]="context().label" [attr.data-aur-menu]="context().id">
                <details
                    class="aur-cyberpunk-primary-panel"
                    data-aur-focus-reveal
                    open
                    (keydown.escape)="closePrimary($event)"
                >
                    <summary class="aur-cyberpunk-primary-toggle">
                        <aur-icon name="menu" /><span
                            ><ng-container
                                *aurActionFace="
                                    ['menu-compact', context().id, 'toggle'];
                                    navigation: true
                                "
                                >{{ context().label }}</ng-container
                            ></span
                        >
                    </summary>
                    <h2>{{ context().label }}</h2>
                    <aur-cyberpunk-menu-tree
                        [context]="context()"
                        [items]="ordered()"
                        [top]="true"
                    />
                </details>
            </nav>
        } @else {
            <aur-menu-presentation [context]="context()" />
        }`,
})
export class CyberpunkMenuPresentation implements MenuPresentation {
    static readonly exclusiveExpansion = Object.freeze(['primary'] as const);
    readonly context = input.required<MenuPresentationContext>();
    protected readonly ordered = computed(() => {
        const items = this.context().items;
        const index = items.findIndex(containsCurrent);
        return index > 0 ? [...items.slice(index), ...items.slice(0, index)] : items;
    });
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly viewport =
        this.root.ownerDocument.defaultView?.matchMedia('(max-width: 600px)');
    private previousPanel?: HTMLDetailsElement;
    private compact = false;
    private primaryPanel(): HTMLDetailsElement | null {
        return this.root.querySelector<HTMLDetailsElement>('nav > .aur-cyberpunk-primary-panel');
    }
    private syncPrimaryPanel(): void {
        const panel = this.primaryPanel();
        if (!panel) {
            this.previousPanel = undefined;
            this.compact = false;
            return;
        }
        // Compact only a primary menu actually projected into the shell navigation.
        // Menus in overflow or another consumer-declared region retain their behavior.
        const compact =
            !!this.viewport?.matches && !!this.root.closest('.aur-cyberpunk-navigation');
        if (panel === this.previousPanel && compact === this.compact) return;
        const active = panel.ownerDocument.activeElement;
        const toggle = panel.querySelector<HTMLElement>(':scope > summary');
        const focusedToggle = active === toggle;
        panel.classList.toggle('is-compact', compact);
        panel.open = !compact || (panel.contains(active) && !focusedToggle);
        this.previousPanel = panel;
        this.compact = compact;
        if (!compact && focusedToggle) {
            // The desktop summary is hidden; transfer focus to an enabled rail control.
            panel
                .querySelector<HTMLElement>(
                    '[data-aur-menu-focus]:not(:disabled):not([aria-disabled="true"])',
                )
                ?.focus({ preventScroll: true });
        }
    }
    containerFocusFallback(): (() => boolean) | undefined {
        const panel = this.primaryPanel();
        const node = panel?.ownerDocument.activeElement;
        const toggle = panel?.querySelector<HTMLElement>(':scope > summary');
        if (
            !this.compact ||
            !panel?.open ||
            panel !== this.previousPanel ||
            !node ||
            !panel.contains(node) ||
            !toggle ||
            toggle.contains(node)
        )
            return undefined;
        return () => {
            if (
                !this.compact ||
                panel.open ||
                panel !== this.previousPanel ||
                panel !== this.primaryPanel() ||
                !toggle.isConnected ||
                toggle !== panel.querySelector(':scope > summary')
            )
                return false;
            toggle.focus({ preventScroll: true });
            return panel.ownerDocument.activeElement === toggle;
        };
    }
    dismissContainer(reason: 'outside' | 'terminal' | 'escape'): boolean {
        const panel = this.primaryPanel();
        if (!this.compact || !panel?.open || panel !== this.previousPanel) return false;
        panel.open = false;
        if (reason === 'escape')
            panel.querySelector<HTMLElement>(':scope > summary')?.focus({ preventScroll: true });
        return true;
    }
    protected closePrimary(event: Event): void {
        if (event.defaultPrevented) return;
        const request = this.context().dismissContainerOnEscape;
        if (!(request ? request() : this.dismissContainer('escape'))) return;
        event.preventDefault();
        event.stopPropagation();
    }
    constructor() {
        const update = () => this.syncPrimaryPanel();
        this.viewport?.addEventListener('change', update);
        const render = afterEveryRender(update);
        inject(DestroyRef).onDestroy(() => {
            this.viewport?.removeEventListener('change', update);
            render.destroy();
            this.previousPanel = undefined;
            this.compact = false;
        });
        installRotationAnimation(this.root, () => this.ordered());
    }
    focus(target: MenuFocusTarget): boolean {
        const node = Array.from(
            this.root.querySelectorAll<HTMLElement>('[data-aur-menu-focus]'),
        ).find(
            (control) =>
                control.dataset['aurMenuFocus'] === target.itemId &&
                control.dataset['aurMenuRole'] === target.role &&
                !control.matches(':disabled'),
        );
        if (!node) return false;
        const panel = this.primaryPanel();
        if (panel?.contains(node) && !panel.open) panel.open = true;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    interactionItem(path: readonly EventTarget[]): string | undefined {
        const root = this.root;
        for (const target of path) {
            if (target === root) break;
            const element = target as HTMLElement;
            if (typeof element.getAttribute !== 'function' || !root.contains(element)) continue;
            const id = element.getAttribute('data-aur-menu-item');
            if (id !== null) return id;
        }
        return undefined;
    }
    activeTarget(): MenuFocusTarget | undefined {
        const node = this.root.ownerDocument.activeElement as HTMLElement | null;
        if (!node || !this.root.contains(node)) return undefined;
        const itemId = node.dataset['aurMenuFocus'];
        const role = node.dataset['aurMenuRole'];
        return itemId !== undefined && (role === 'disclosure' || role === 'activation')
            ? { itemId, role }
            : undefined;
    }
    reconcile(): void {
        const expanded = new Map<string, boolean>();
        const visit = (items: readonly MenuPresentationItem[]): void => {
            for (const item of items) {
                if (item.children.length) expanded.set(item.id, item.expanded);
                visit(item.children);
            }
        };
        visit(this.context().items);
        for (const node of this.root.querySelectorAll<HTMLDetailsElement>(
            'details[data-aur-menu-disclosure]',
        )) {
            const open = expanded.get(node.dataset['aurMenuDisclosure']!);
            if (open !== undefined && node.open !== open) node.open = open;
        }
    }
}
