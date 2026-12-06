/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    ViewContainerRef,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    output,
    signal,
    viewChild,
    type ComponentRef,
} from '@angular/core';
import { retainedFocusWithin } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type {
    MenuDefinition,
    MenuLinkActivationHandler,
    MenuSelection,
} from './menu-definition.js';
import { MenuPresentationGate, menuFocusEpoch } from './menu-presentation-gate.js';
import type { MenuFocusTarget, MenuPresentation } from './menu-presentation.js';

/** Controlled presentation of one menu. Placement and overflow stay outside this outlet. */
@Component({
    selector: 'aur-menu-presentation-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: { '(focusin)': 'captureFocus()' },
})
export class AurMenuPresentationOutlet {
    readonly menu = input.required<MenuDefinition>();
    readonly linkActivation = input<MenuLinkActivationHandler>();
    readonly selected = output<MenuSelection>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly revision = signal(0);
    private readonly gate = new MenuPresentationGate(
        (selection) => this.selected.emit(selection),
        () => this.revision.update((value) => value + 1),
        () => this.reconcile(),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        this.revision();
        const implementation = this.resolver.resolveComponent('menu');
        return {
            implementation,
            ...this.gate.update(this.menu(), implementation, this.linkActivation()),
        };
    });
    private component?: ComponentRef<MenuPresentation>;
    private rendered?: ReturnType<typeof this.projection>;
    private captured?: { node: Element; target: MenuFocusTarget };
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const container = this.target();
            if (!container) return;
            const next = this.projection();
            const previous = this.rendered;
            this.rendered = next;
            if (previous?.mount === next.mount) return;
            const root = this.root.nativeElement;
            const document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const focused = root.contains(document.activeElement) || !!retained;
            const target =
                focused && previous?.binding === next.binding
                    ? (this.component?.instance.activeTarget() ??
                      (retained && this.captured?.node === retained
                          ? this.captured.target
                          : undefined))
                    : undefined;
            const epoch = previous && target ? menuFocusEpoch(previous, target) : undefined;
            const mount = next.mount;
            let retiringContext = next.context;
            this.captured = undefined;
            container.clear();
            this.component = container.createComponent(next.implementation, {
                bindings: [
                    inputBinding('context', () => {
                        const projection = this.projection();
                        if (projection.mount === mount) retiringContext = projection.context;
                        return retiringContext;
                    }),
                ],
            });
            if (target && epoch && menuFocusEpoch(next, target) === epoch) {
                afterNextRender(
                    () => {
                        if (
                            !this.owner.destroyed &&
                            this.rendered?.mount === mount &&
                            root.isConnected &&
                            document.activeElement === document.body &&
                            menuFocusEpoch(this.projection(), target) === epoch
                        )
                            this.focus(target);
                    },
                    { injector: this.injector },
                );
            }
        });
    }
    protected captureFocus(): void {
        const node = this.root.nativeElement.ownerDocument.activeElement;
        const target = this.component?.instance.activeTarget();
        this.captured = node && target ? { node, target: { ...target } } : undefined;
    }
    focus(target: MenuFocusTarget): boolean {
        if (this.owner.destroyed) return false;
        const projection = this.projection();
        return (
            this.rendered?.mount === projection.mount &&
            !!menuFocusEpoch(projection, target) &&
            this.component?.instance.focus(target) === true
        );
    }
    private reconcile(): void {
        const mount = this.rendered?.mount;
        afterNextRender(
            () => {
                if (
                    !this.owner.destroyed &&
                    this.rendered?.mount === mount &&
                    this.projection().mount === mount
                )
                    this.component?.instance.reconcile();
            },
            { injector: this.injector },
        );
    }
}
