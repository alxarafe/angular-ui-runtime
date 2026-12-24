/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    afterEveryRender,
    computed,
    inject,
    input,
    type InputSignal,
    type Type,
} from '@angular/core';
import { AurActionFace } from '../theme/action-face.js';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import type { NavigationInteractionMode } from '../theme/theme-definition.js';
import type { MenuKind } from './menu-definition.js';

/** Presentation metadata only; opaque application action references remain in the host. */
export type MenuPresentationActivation =
    | { readonly kind: 'action' }
    | {
          readonly kind: 'link';
          readonly href: string;
          readonly target?: string;
          readonly download?: string;
      };
export interface MenuPresentationItem {
    readonly id: string;
    readonly label: string;
    /** Effective disabled state, including disabled ancestors. */
    readonly disabled: boolean;
    readonly current: boolean;
    readonly expanded: boolean;
    readonly activation?: MenuPresentationActivation;
    readonly children: readonly MenuPresentationItem[];
}
export interface MenuFocusTarget {
    readonly itemId: string;
    readonly role: 'disclosure' | 'activation';
}
export type MenuPresentationIntent =
    | { readonly kind: 'select'; readonly itemId: string }
    | { readonly kind: 'expand'; readonly itemId: string; readonly expanded: boolean }
    | { readonly kind: 'link'; readonly itemId: string; readonly event: MouseEvent };
export interface MenuPresentationContext {
    readonly id: string;
    readonly kind: MenuKind;
    readonly label: string;
    readonly items: readonly MenuPresentationItem[];
    /** Outside dismissal is owned by the outlet when a policy is resolved. */
    readonly controlledDismissal?: boolean;
    /** Request Escape dismissal of the current presentation wrapper. */
    readonly dismissContainerOnEscape?: () => boolean;
    /** Capture at origin. Link requests must be synchronous native anchor clicks. */
    readonly request: (intent: MenuPresentationIntent) => boolean;
}
export interface MenuPresentation {
    readonly context: InputSignal<MenuPresentationContext>;
    focus(target: MenuFocusTarget): boolean;
    activeTarget(): MenuFocusTarget | undefined;
    reconcile(): void;
    /** Optional live ownership of popup roots outside the outlet DOM tree. */
    interactionRoots?(): readonly EventTarget[];
    /** Close an open presentation container; return true only when closed. */
    dismissContainer?(reason: 'outside' | 'terminal' | 'escape'): boolean;
    /** Capture a live wrapper focus fallback before closing it. */
    containerFocusFallback?(): (() => boolean) | undefined;
    /** Resolve a pointer path to a semantic item using presentation-owned markup. */
    interactionItem?(path: readonly EventTarget[]): string | undefined;
}

/** Optional presentation policy; expansion remains owned by the controlled outlet. */
export type MenuPresentationType = Type<MenuPresentation> & {
    readonly exclusiveExpansion?: readonly MenuKind[];
    /** Default semantic mode for menu kinds rendered as transient disclosures. */
    readonly defaultInteractionModes?: Readonly<
        Partial<Record<MenuKind, NavigationInteractionMode>>
    >;
};

/** Close a controlled branch and return focus only after admission. */
export function closeMenuBranch(
    context: MenuPresentationContext,
    item: MenuPresentationItem,
    event: Event,
): void {
    if (!item.expanded || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    if (context.request({ kind: 'expand', itemId: item.id, expanded: false }))
        (event.currentTarget as HTMLDetailsElement).querySelector('summary')?.focus();
}

const styles = `:host{display:block;min-width:0;max-width:100%;overflow-wrap:anywhere}ul{list-style:none;margin:0;padding:.25rem}li{min-width:0}ul ul{padding-inline-start:1rem}a,button,summary{box-sizing:border-box;max-width:100%;white-space:normal;overflow-wrap:anywhere;font:inherit;min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,2.75rem));padding:var(--aur-control-padding,.5rem);color:var(--aur-control-text,inherit)}button{cursor:pointer}:host(:not([data-menu-kind=primary])) button{color:var(--aur-control-text,var(--aur-text,var(--theme-text,ButtonText)))}a{display:inline-block}a:focus-visible,button:focus-visible,summary:focus-visible{outline:var(--aur-focus-width,var(--_aur-theme-focus-width,3px)) solid var(--aur-focus-color,currentColor);outline-offset:var(--aur-focus-offset,var(--_aur-theme-focus-offset,2px))}h2{font:inherit;font-size:var(--aur-secondary-size,var(--_aur-theme-secondary-size,.85em));font-weight:bold;overflow-wrap:anywhere;margin:.35rem 0}details{min-width:0}:host([data-menu-kind=primary]) button,:host([data-menu-kind=primary]) a{display:block;width:100%;text-align:start;border:0;background:transparent}:host([data-menu-kind=primary]) button[aria-current=page],:host([data-menu-kind=primary]) a[aria-current=page]{background:var(--aur-selected-surface,var(--_aur-theme-selected-surface,var(--theme-code,ButtonFace)));color:var(--aur-selected-text,var(--aur-accent,var(--theme-accent,inherit)));box-shadow:inset 3px 0 currentColor;font-weight:var(--aur-strong-weight,700)}:host([data-menu-kind=primary]) button:enabled:hover,:host([data-menu-kind=primary]) a:hover{background:var(--aur-hover-surface,var(--_aur-theme-hover-surface,var(--theme-code,ButtonFace)))}:host([data-menu-kind=secondary]) > ul{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem}`;

// Only a single, non-activating account disclosure is compacted in the top bar.
// This is neutral presentation behavior, not a theme or application selector.
const compactAccountStyles = `
    :host-context([data-aur-menu-topbar]) h2.compact-account-heading {
        position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
        overflow: hidden; clip-path: inset(50%); white-space: nowrap;
    }
    :host-context([data-aur-menu-topbar]) ul.compact-account-root { padding: 0; }
    :host-context([data-aur-menu-topbar]) ul.compact-account-root > li > details {
        position: relative;
    }
    :host-context([data-aur-menu-topbar]) ul.compact-account-root > li > details > summary {
        box-sizing: border-box; display: list-item; cursor: pointer;
        min-height: var(--aur-control-min-height, var(--_aur-theme-control-min-height, 2.75rem)); white-space: nowrap;
        padding: var(--aur-control-padding, .55rem .65rem);
        border: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid var(--aur-control-border, var(--aur-border, var(--theme-border, ButtonBorder)));
        border-radius: var(--aur-radius, .3rem);
        background: var(--aur-control-surface, var(--aur-surface, var(--theme-surface, ButtonFace)));
        color: var(--aur-control-text, var(--aur-text, var(--theme-text, ButtonText)));
    }
    :host-context([data-aur-menu-topbar]) ul.compact-account-root > li > details > aur-menu-presentation-items {
        box-sizing: border-box; width: max-content; max-width: 100%;
        overflow-wrap: anywhere;
        padding: .3rem;
        border: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid var(--aur-control-border, var(--aur-border, var(--theme-border, ButtonBorder)));
        border-radius: var(--aur-radius, .3rem);
        background: var(--aur-surface, var(--theme-surface, Canvas)); color: var(--aur-text, var(--theme-text, CanvasText));
        box-shadow: 0 .25rem .75rem rgba(0, 0, 0, .15);
    }
    :host-context([data-aur-menu-topbar]) ul.compact-account-root > li > details > aur-menu-presentation-items[popover] {
        position: fixed; inset: auto; margin: 0;
        max-width: calc(100vw - 16px); overflow: auto; overscroll-behavior: contain;
    }
    :host-context([data-aur-menu-topbar]) ul.compact-account-root > li > details:not([open]) > aur-menu-presentation-items {
        display: none;
    }
`;

@Component({
    selector: 'aur-menu-presentation-activation',
    imports: [AurActionFace],
    standalone: true,
    host: { '[attr.data-menu-kind]': 'context().kind' },
    template: `@if (item().activation; as activation) {
        @if (activation.kind === 'link' && !item().disabled) {
            <a
                [href]="activation.href"
                [attr.target]="activation.target ?? null"
                [attr.download]="activation.download ?? null"
                [attr.aria-current]="item().current ? 'page' : null"
                [attr.data-aur-menu-focus]="item().id"
                data-aur-menu-role="activation"
                (click)="link($event)"
                ><ng-container
                    *aurActionFace="['menu-activation', context().id, item().id]; navigation: true"
                    >{{ item().label }}</ng-container
                ></a
            >
        } @else {
            <button
                type="button"
                [disabled]="item().disabled"
                [attr.aria-current]="item().current ? 'page' : null"
                [attr.data-aur-menu-focus]="item().id"
                data-aur-menu-role="activation"
                (click)="context().request({ kind: 'select', itemId: item().id })"
            >
                <ng-container
                    *aurActionFace="['menu-activation', context().id, item().id]; navigation: true"
                    >{{ item().label }}</ng-container
                >
            </button>
        }
    }`,
    styles: [styles, visualScopeStyles, visualControlStyles],
})
class MenuPresentationActivationView {
    readonly context = input.required<MenuPresentationContext>();
    readonly item = input.required<MenuPresentationItem>();
    link(event: MouseEvent): void {
        if (!this.context().request({ kind: 'link', itemId: this.item().id, event }))
            event.preventDefault();
    }
}

@Component({
    selector: 'aur-menu-presentation-items',
    standalone: true,
    host: { '[attr.data-menu-kind]': 'context().kind' },
    imports: [AurActionFace, MenuPresentationItemsView, MenuPresentationActivationView],
    template: `<ul [class.compact-account-root]="compactAccount()">
        @for (item of items(); track item.id) {
            <li [attr.data-aur-menu-item]="item.id">
                @if (item.children.length) {
                    <details
                        [open]="item.expanded"
                        [attr.data-aur-menu-disclosure]="item.id"
                        (toggle)="syncOpen(item, $event)"
                        (keydown.escape)="closeAccount(item, $event)"
                    >
                        <summary
                            [attr.aria-current]="item.current ? 'page' : null"
                            [attr.aria-disabled]="item.disabled ? 'true' : null"
                            [attr.data-aur-menu-focus]="item.id"
                            data-aur-menu-role="disclosure"
                            (click)="expand(item, $event)"
                        >
                            <ng-container
                                *aurActionFace="
                                    ['menu-disclosure', context().id, item.id];
                                    navigation: true
                                "
                                >{{ item.label }}</ng-container
                            >
                        </summary>
                        <aur-menu-presentation-activation [context]="context()" [item]="item" />
                        <aur-menu-presentation-items
                            [context]="context()"
                            [items]="item.children"
                        />
                    </details>
                } @else {
                    <aur-menu-presentation-activation [context]="context()" [item]="item" />
                }
            </li>
        }
    </ul>`,
    styles: [styles, visualScopeStyles, visualControlStyles, compactAccountStyles],
})
class MenuPresentationItemsView {
    readonly context = input.required<MenuPresentationContext>();
    readonly items = input.required<readonly MenuPresentationItem[]>();
    readonly compactAccount = input(false);
    closeAccount(item: MenuPresentationItem, event: Event): void {
        const details = event.currentTarget as HTMLDetailsElement;
        if (
            !this.compactAccount() ||
            !item.expanded ||
            event.defaultPrevented ||
            !details.closest('[data-aur-menu-topbar]')
        )
            return;
        closeMenuBranch(this.context(), item, event);
    }
    expand(item: MenuPresentationItem, event: MouseEvent): void {
        // Native summary keyboard activation also dispatches click. Disabled groups
        // remain inspectable; the runtime owns admission of their descendants.
        event.preventDefault();
        this.context().request({ kind: 'expand', itemId: item.id, expanded: !item.expanded });
    }
    syncOpen(item: MenuPresentationItem, event: Event): void {
        const details = event.currentTarget as HTMLDetailsElement;
        if (details.open !== item.expanded) details.open = item.expanded;
    }
}

/** Neutral typed-menu representation; the controlled host owns all semantic state. */
@Component({
    selector: 'aur-menu-presentation',
    host: { class: 'aur-control-group' },
    standalone: true,
    imports: [MenuPresentationItemsView],
    template: `<nav [attr.aria-label]="context().label" [attr.data-aur-menu]="context().id">
        <h2 [class.compact-account-heading]="compactAccount()">{{ context().label }}</h2>
        <aur-menu-presentation-items
            [context]="context()"
            [items]="context().items"
            [compactAccount]="compactAccount()"
        />
    </nav>`,
    styles: [styles, visualScopeStyles, visualControlStyles, compactAccountStyles],
})
export class AurMenuPresentation implements MenuPresentation {
    readonly context = input.required<MenuPresentationContext>();
    protected readonly compactAccount = computed(() => {
        const { kind, items } = this.context();
        return (
            kind === 'account' &&
            items.length === 1 &&
            items[0]!.children.length > 0 &&
            !items[0]!.activation
        );
    });
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly window = this.root.nativeElement.ownerDocument.defaultView;
    private popup?: HTMLElement;
    private trigger?: HTMLElement;
    private observer?: ResizeObserver;
    private readonly reposition = (): void => {
        const { popup, trigger, window } = this;
        if (!popup || !trigger || !window || !popup.matches(':popover-open')) return;
        const anchor = trigger.getBoundingClientRect();
        const width = window.document.documentElement.clientWidth;
        const height = window.document.documentElement.clientHeight;
        const margin = 8;
        const gap = 4;
        popup.style.maxWidth = `${Math.max(0, width - 2 * margin)}px`;
        popup.style.minWidth = `${Math.max(0, Math.min(anchor.width, width - 2 * margin))}px`;
        const size = popup.getBoundingClientRect();
        const naturalHeight = popup.scrollHeight + size.height - popup.clientHeight;
        const below = Math.max(0, height - anchor.bottom - gap - margin);
        const above = Math.max(0, anchor.top - gap - margin);
        const upwards = naturalHeight > below && above > below;
        popup.style.maxHeight = `${Math.max(0, Math.min(height - 2 * margin, upwards ? above : below))}px`;
        const actual = popup.getBoundingClientRect();
        const preferred = anchor.right - actual.width;
        const left = preferred < margin ? anchor.left : preferred;
        popup.style.left = `${Math.max(margin, Math.min(left, width - actual.width - margin))}px`;
        const top = upwards ? anchor.top - actual.height - gap : anchor.bottom + gap;
        popup.style.top = `${Math.max(margin, Math.min(top, height - actual.height - margin))}px`;
    };
    private readonly viewportChanged = (): void => {
        if (!this.trigger || !this.window) return;
        const anchor = this.trigger.getBoundingClientRect();
        const root = this.window.document.documentElement;
        if (
            anchor.bottom <= 0 ||
            anchor.top >= root.clientHeight ||
            anchor.right <= 0 ||
            anchor.left >= root.clientWidth
        ) {
            this.closePopup();
            return;
        }
        this.reposition();
    };
    private readonly outside = (event: PointerEvent): void => {
        if (this.context().controlledDismissal) return;
        const trigger = this.trigger;
        const popup = this.popup;
        if (
            !trigger ||
            !popup ||
            event.composedPath().includes(trigger) ||
            event.composedPath().includes(popup)
        )
            return;
        this.closePopup();
    };
    private closePopup(): void {
        const item = this.context().items[0];
        if (item?.expanded)
            this.context().request({ kind: 'expand', itemId: item.id, expanded: false });
    }
    constructor() {
        afterEveryRender(() => this.syncPopup());
        inject(DestroyRef).onDestroy(() => this.releasePopup());
    }
    private syncPopup(): void {
        const root = this.root.nativeElement;
        const details =
            this.compactAccount() && root.closest('[data-aur-menu-topbar]')
                ? root.querySelector<HTMLDetailsElement>('ul.compact-account-root > li > details')
                : null;
        const trigger = details?.querySelector<HTMLElement>(':scope > summary');
        const popup = details?.querySelector<HTMLElement>(':scope > aur-menu-presentation-items');
        if (!details?.open || !trigger || !popup || typeof popup.showPopover !== 'function') {
            this.releasePopup();
            return;
        }
        if (this.popup !== popup || !popup.matches(':popover-open')) {
            this.releasePopup();
            popup.setAttribute('popover', 'manual');
            try {
                popup.showPopover();
            } catch {
                popup.removeAttribute('popover');
                return; // A usable in-flow disclosure remains available.
            }
            this.popup = popup;
            this.trigger = trigger;
            this.window?.addEventListener('resize', this.viewportChanged);
            this.window?.addEventListener('scroll', this.viewportChanged, true);
            root.ownerDocument.addEventListener('pointerdown', this.outside, true);
            if (typeof ResizeObserver !== 'undefined') {
                this.observer = new ResizeObserver(this.reposition);
                this.observer.observe(trigger);
                this.observer.observe(popup);
            }
        }
        this.reposition();
    }
    private releasePopup(): void {
        const popup = this.popup;
        if (!popup) return;
        this.popup = this.trigger = undefined;
        this.observer?.disconnect();
        this.observer = undefined;
        this.window?.removeEventListener('resize', this.viewportChanged);
        this.window?.removeEventListener('scroll', this.viewportChanged, true);
        this.root.nativeElement.ownerDocument.removeEventListener(
            'pointerdown',
            this.outside,
            true,
        );
        if (popup.matches(':popover-open')) popup.hidePopover();
        popup.removeAttribute('popover');
        for (const property of ['left', 'top', 'min-width', 'max-width', 'max-height'])
            popup.style.removeProperty(property);
    }
    focus(target: MenuFocusTarget): boolean {
        const node = [
            ...this.root.nativeElement.querySelectorAll<HTMLElement>('[data-aur-menu-focus]'),
        ].find(
            (control) =>
                control.dataset['aurMenuFocus'] === target.itemId &&
                control.dataset['aurMenuRole'] === target.role &&
                !control.matches(':disabled'),
        );
        if (!node) return false;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    interactionItem(path: readonly EventTarget[]): string | undefined {
        const root = this.root.nativeElement;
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
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement as HTMLElement | null;
        if (!node || !root.contains(node)) return undefined;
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
        for (const node of this.root.nativeElement.querySelectorAll<HTMLDetailsElement>(
            'details[data-aur-menu-disclosure]',
        )) {
            const open = expanded.get(node.dataset['aurMenuDisclosure']!);
            if (open !== undefined && node.open !== open) node.open = open;
        }
    }
}
