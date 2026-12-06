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
    viewChild,
    type ComponentRef,
} from '@angular/core';
import { captureRetainedFocus } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { MenuOverflowGate, type MenuOverflowState } from './menu-overflow-gate.js';
import type { MenuOverflowPresentation } from './menu-overflow-presentation.js';

/** Internal shell outlet: exactly one projection of the retained content node. */
@Component({
    selector: 'aur-menu-overflow-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: { '(keydown.escape)': 'escape($event)' },
})
export class MenuOverflowOutlet {
    readonly content = input.required<HTMLElement>();
    readonly state = input.required<() => MenuOverflowState>();
    readonly openChange = output<boolean>();
    private readonly owner = inject(DestroyRef);
    private readonly resolver = inject(ThemeResolver);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly gate = new MenuOverflowGate(
        (open) => {
            this.openChange.emit(open);
            if (!open && this.projection()?.mount === this.mount)
                this.component?.instance.focus('toggle');
        },
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('menuOverflow');
        const next = this.gate.update(this.state()(), implementation);
        return next && { ...next, implementation };
    });
    private mount?: object;
    private component?: ComponentRef<MenuOverflowPresentation>;
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const next = this.projection();
            if (this.mount === next?.mount) return;
            const content = this.content();
            const root = this.root.nativeElement;
            const document = root.ownerDocument;
            const active = document.activeElement;
            const role =
                active && root.contains(active) && !content.contains(active)
                    ? this.component?.instance.activeTarget()
                    : undefined;
            const restore = captureRetainedFocus(target, [content], this.injector);
            this.mount = next?.mount;
            this.component = undefined;
            target.clear();
            if (!next) return;
            const mount = next.mount;
            let retiringContext = next.context;
            this.component = target.createComponent(next.implementation, {
                projectableNodes: [[content]],
                bindings: [
                    inputBinding('context', () => {
                        const current = this.projection();
                        if (current?.mount === mount) retiringContext = current.context;
                        return retiringContext;
                    }),
                ],
            });
            restore();
            if (role)
                afterNextRender(
                    () => {
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            this.projection()?.mount === mount &&
                            root.isConnected &&
                            document.activeElement === document.body
                        )
                            this.component?.instance.focus(role);
                    },
                    { injector: this.injector },
                );
        });
    }
    protected escape(event: Event): void {
        const current = this.projection();
        if (event.defaultPrevented || !current?.context.open) return;
        event.preventDefault();
        current.context.request(false);
    }
}
