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
import { retainedFocusWithin } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type { ChoicePageDirection } from '../selector/choice-options.js';
import { ListPaginationGate, type ListPaginationState } from './list-pagination-gate.js';
import type { ListPaginationPresentation } from './list-pagination-presentation.js';

@Component({
    selector: 'aur-list-pagination-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0;max-width:100%}'],
    host: { '(focusin)': 'captureDirection()' },
})
export class ListPaginationOutlet {
    readonly source = input.required<() => ListPaginationState | undefined>();
    readonly requested = output<ChoicePageDirection>();
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly gate = new ListPaginationGate(
        (direction) => this.requested.emit(direction),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('listPagination');
        const next = this.gate.update(this.source()(), implementation);
        return next && { ...next, implementation };
    });
    private mount?: object;
    private binding?: object;
    private component?: ComponentRef<ListPaginationPresentation>;
    private captured?: { node: Element; direction: ChoicePageDirection };
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const next = this.projection();
            if (this.mount === next?.mount) return;
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const direction =
                next && next.binding === this.binding
                    ? (this.component?.instance.activeDirection() ??
                      (retained && this.captured && retained === this.captured.node
                          ? this.captured.direction
                          : undefined))
                    : undefined;
            this.mount = next?.mount;
            this.binding = next?.binding;
            this.component = undefined;
            this.captured = undefined;
            target.clear();
            if (!next) return;
            const mount = next.mount;
            let retiringContext = next.context;
            this.component = target.createComponent(next.implementation, {
                bindings: [
                    inputBinding('context', () => {
                        const current = this.projection();
                        if (current?.mount === mount) retiringContext = current.context;
                        return retiringContext;
                    }),
                ],
            });
            if (direction === 'previous' || direction === 'next')
                afterNextRender(
                    () => {
                        const current = this.projection();
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            current?.mount === mount &&
                            (direction === 'previous'
                                ? current.context.previousEnabled
                                : current.context.nextEnabled) &&
                            root.isConnected &&
                            document.activeElement === document.body
                        )
                            this.component?.instance.focus(direction);
                    },
                    { injector: this.injector },
                );
        });
    }
    protected captureDirection(): void {
        const direction = this.component?.instance.activeDirection();
        const node = this.root.nativeElement.ownerDocument.activeElement;
        this.captured = node && direction ? { node, direction } : undefined;
    }
}
