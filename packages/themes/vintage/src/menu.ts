/** SPDX-License-Identifier: Apache-2.0; adapted from AUR neutral menu presentation. */
import { Component, ElementRef, inject, input } from '@angular/core';
import type {
    MenuFocusTarget,
    MenuPresentation,
    MenuPresentationContext,
    MenuPresentationItem,
} from '@alxarafe/ui-runtime';
import { classicMenuStyles } from './menu-styles.js';

const menuTreeStyles = `
    ul { list-style: none; padding: 0; margin: 0; }
    .aur-vintage-typed-bar {
        display: flex; flex-wrap: wrap; align-items: flex-start;
        gap: var(--aur-space-1, .25rem);
    }
    li, details { min-width: 0; max-width: 100%; }
    .aur-vintage-typed-branch {
        padding: var(--aur-space-1, .25rem);
        padding-inline-start: var(--aur-space-2, .5rem);
        border: var(--aur-border-width, 1px) solid var(--aur-border, var(--theme-border, #484848));
        background: var(--aur-surface, var(--theme-code, #c0c0c0));
        box-shadow: inset 1px 1px #fff, inset -1px -1px #808080;
    }
    .aur-vintage-typed-branch > li { margin-block: 1px; }
    summary { cursor: pointer; display: list-item; }
    @media (forced-colors: active) {
        .aur-vintage-typed-branch { box-shadow: none; }
    }
`;

@Component({
    selector: 'aur-vintage-menu-activation',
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
                >{{ item().label }}</a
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
                {{ item().label }}
            </button>
        }
    }`,
    styles: [classicMenuStyles],
})
class VintageMenuActivation {
    readonly context = input.required<MenuPresentationContext>();
    readonly item = input.required<MenuPresentationItem>();
    link(event: MouseEvent): void {
        if (!this.context().request({ kind: 'link', itemId: this.item().id, event }))
            event.preventDefault();
    }
}

@Component({
    selector: 'aur-vintage-menu-items',
    host: { '[attr.data-menu-kind]': 'context().kind' },
    imports: [VintageMenuItems, VintageMenuActivation],
    template: `<ul [class.aur-vintage-typed-bar]="top()" [class.aur-vintage-typed-branch]="!top()">
        @for (item of items(); track item.id) {
            <li [attr.data-aur-menu-item]="item.id">
                @if (item.children.length) {
                    <details
                        [open]="item.expanded"
                        [attr.data-aur-menu-disclosure]="item.id"
                        (toggle)="syncOpen(item, $event)"
                        (keydown.escape)="closeBranch(item, $event)"
                    >
                        <summary
                            [attr.aria-current]="item.current ? 'page' : null"
                            [attr.aria-disabled]="item.disabled ? 'true' : null"
                            [attr.data-aur-menu-focus]="item.id"
                            data-aur-menu-role="disclosure"
                            (click)="expand(item, $event)"
                        >
                            {{ item.label }}
                        </summary>
                        <aur-vintage-menu-activation [context]="context()" [item]="item" />
                        <aur-vintage-menu-items [context]="context()" [items]="item.children" />
                    </details>
                } @else {
                    <aur-vintage-menu-activation [context]="context()" [item]="item" />
                }
            </li>
        }
    </ul>`,
    styles: [classicMenuStyles, menuTreeStyles],
})
class VintageMenuItems {
    readonly context = input.required<MenuPresentationContext>();
    readonly items = input.required<readonly MenuPresentationItem[]>();
    readonly top = input(false);
    closeBranch(item: MenuPresentationItem, event: Event): void {
        const details = event.currentTarget as HTMLDetailsElement;
        if (!item.expanded || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        if (this.context().request({ kind: 'expand', itemId: item.id, expanded: false })) {
            details.querySelector('summary')?.focus();
        }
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

/** Classic typed menu; the controlled host owns every action and expansion. */
@Component({
    selector: 'aur-vintage-menu',
    imports: [VintageMenuItems],
    template: `<nav [attr.aria-label]="context().label" [attr.data-aur-menu]="context().id">
        <aur-vintage-menu-items [context]="context()" [items]="context().items" [top]="true" />
    </nav>`,
    styles: [classicMenuStyles],
})
export class VintageMenuPresentation implements MenuPresentation {
    readonly context = input.required<MenuPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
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
