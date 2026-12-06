/** Independent installed-APF presentation fixtures; not distributed. */
import { Component, ElementRef, inject, input, viewChild } from '@angular/core';
import type {
    MenuFocusTarget,
    MenuPresentation,
    MenuPresentationContext,
    MenuPresentationItem,
    MenuOverflowFocusTarget,
    MenuOverflowPresentation,
    MenuOverflowPresentationContext,
} from '@alxarafe/ui-runtime';

let capturedMenu: (() => boolean) | undefined;
let capturedOverflow: (() => boolean) | undefined;
export const replayExternalMenu = () => capturedMenu?.() ?? false;
export const replayExternalOverflow = () => capturedOverflow?.() ?? false;

@Component({
    selector: 'qa-external-menu-items',
    imports: [ExternalMenuItems],
    template: `<div class="tiles">
        @for (item of items(); track item.id) {
            <div [attr.data-aur-menu-item]="item.id">
                @if (item.children.length) {
                    <button
                        type="button"
                        [attr.aria-expanded]="item.expanded"
                        [attr.aria-current]="item.current ? 'page' : null"
                        [attr.data-item]="item.id"
                        data-role="disclosure"
                        (click)="
                            context().request({
                                kind: 'expand',
                                itemId: item.id,
                                expanded: !item.expanded,
                            })
                        "
                    >
                        {{ item.label }}
                    </button>
                }
                @if (item.activation; as activation) {
                    @if (activation.kind === 'link' && !item.disabled) {
                        <a
                            [href]="activation.href"
                            [attr.target]="activation.target ?? null"
                            [attr.download]="activation.download ?? null"
                            [attr.aria-current]="item.current ? 'page' : null"
                            [attr.data-item]="item.id"
                            data-role="activation"
                            (click)="
                                context().request({ kind: 'link', itemId: item.id, event: $event })
                            "
                            >{{ item.label }}</a
                        >
                    } @else {
                        <button
                            type="button"
                            [disabled]="item.disabled"
                            [attr.aria-current]="item.current ? 'page' : null"
                            [attr.data-item]="item.id"
                            data-role="activation"
                            (click)="context().request({ kind: 'select', itemId: item.id })"
                        >
                            {{ item.label }}
                        </button>
                    }
                }
                @if (item.children.length) {
                    <div [hidden]="!item.expanded">
                        <qa-external-menu-items [context]="context()" [items]="item.children" />
                    </div>
                }
            </div>
        }
    </div>`,
    styles: [
        ':host{display:block;min-width:0;overflow-wrap:anywhere}.tiles{display:flex;flex-wrap:wrap;gap:.5rem}.tiles>div{min-width:0;max-width:100%}button,a{font:inherit;max-width:100%;white-space:normal;overflow-wrap:anywhere}button:focus-visible,a:focus-visible{outline:3px solid currentColor}[hidden]{display:none!important}',
    ],
})
class ExternalMenuItems {
    readonly context = input.required<MenuPresentationContext>();
    readonly items = input.required<readonly MenuPresentationItem[]>();
}

@Component({
    imports: [ExternalMenuItems],
    template: `<nav
        [attr.aria-label]="context().label"
        [attr.data-aur-menu]="context().id"
        data-testid="external-menu"
    >
        <h2>{{ context().label }}</h2>
        <qa-external-menu-items [context]="context()" [items]="context().items" />
        <button type="button" (click)="capture()">Capture external menu</button>
    </nav>`,
    styles: [
        ':host{display:block;min-width:0;overflow-wrap:anywhere}.tiles{display:flex;flex-wrap:wrap;gap:.5rem}.tiles>div{min-width:0;max-width:100%}button,a{font:inherit;max-width:100%;white-space:normal;overflow-wrap:anywhere}button:focus-visible,a:focus-visible{outline:3px solid currentColor}[hidden]{display:none!important}',
    ],
})
export class ExternalMenu implements MenuPresentation {
    readonly context = input.required<MenuPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    focus(target: MenuFocusTarget): boolean {
        const node = [...this.root.nativeElement.querySelectorAll<HTMLElement>('[data-item]')].find(
            (element) =>
                element.dataset['item'] === target.itemId &&
                element.dataset['role'] === target.role &&
                !element.matches(':disabled'),
        );
        node?.focus({ preventScroll: true });
        return !!node && node.ownerDocument.activeElement === node;
    }
    activeTarget(): MenuFocusTarget | undefined {
        const root = this.root.nativeElement;
        const node = root.ownerDocument.activeElement as HTMLElement | null;
        if (!node || !root.contains(node)) return undefined;
        const itemId = node.dataset['item'],
            role = node.dataset['role'];
        return itemId !== undefined && (role === 'disclosure' || role === 'activation')
            ? { itemId, role }
            : undefined;
    }
    reconcile(): void {
        // Controlled buttons do not acquire a native disclosure state.
    }
    capture(): void {
        const context = this.context();
        capturedMenu = () => context.request({ kind: 'select', itemId: 'action' });
    }
}

@Component({
    template: `<div data-testid="external-overflow">
        <button
            type="button"
            #toggle
            [attr.aria-expanded]="context().open"
            (click)="context().request(!context().open)"
        >
            {{ context().label }}
        </button>
        <button type="button" (click)="capture()">Capture external overflow</button>
        <aside role="region" [attr.aria-label]="context().label" [hidden]="!context().open">
            <button type="button" #close (click)="context().request(false)">
                {{ context().closeLabel }}
            </button>
            <ng-content />
        </aside>
    </div>`,
    styles: [
        ':host{display:block;min-width:0}button{font:inherit;max-width:100%}button:focus-visible{outline:3px solid currentColor}[hidden]{display:none!important}',
    ],
})
export class ExternalOverflow implements MenuOverflowPresentation {
    readonly context = input.required<MenuOverflowPresentationContext>();
    private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
    private readonly close = viewChild.required<ElementRef<HTMLButtonElement>>('close');
    focus(target: MenuOverflowFocusTarget): boolean {
        if (target === 'close' && !this.context().open) return false;
        const node = (target === 'toggle' ? this.toggle() : this.close()).nativeElement;
        node.focus({ preventScroll: true });
        return node.ownerDocument.activeElement === node;
    }
    activeTarget(): MenuOverflowFocusTarget | undefined {
        for (const target of ['toggle', 'close'] as const) {
            const node = (target === 'toggle' ? this.toggle() : this.close()).nativeElement;
            if (node.ownerDocument.activeElement === node) return target;
        }
        return undefined;
    }
    capture(): void {
        const context = this.context();
        capturedOverflow = () => context.request(!context.open);
    }
}
