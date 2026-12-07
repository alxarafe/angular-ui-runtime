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
import { ListGridBodyGate, canFocusBody, type ListGridBodyState } from './list-grid-body-gate.js';
import type {
    ListGridBodyPresentation,
    ListGridBodyFocusTarget,
    ListGridRangeStep,
} from './list-grid-body.js';
import type { ListSelectionChange } from './list-ports.js';

@Component({
    selector: 'aur-list-grid-body-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0;max-width:100%}'],
    host: { '(focusin)': 'captureTarget()' },
})
export class ListGridBodyOutlet {
    readonly source = input.required<() => ListGridBodyState>();
    readonly activated = output<string>();
    readonly selectionRequested = output<ListSelectionChange>();
    readonly rangeRequested = output<string>();
    readonly rangeStep = output<ListGridRangeStep>();
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly gate = new ListGridBodyGate(
        (intent) => {
            switch (intent.kind) {
                case 'activate':
                    this.activated.emit(intent.key);
                    break;
                case 'select':
                    this.selectionRequested.emit({ key: intent.key, selected: intent.selected });
                    break;
                case 'range':
                    this.rangeRequested.emit(intent.key);
                    break;
                case 'step':
                    this.rangeStep.emit(intent.target);
                    break;
            }
        },
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('listGridBody');
        const next = this.gate.update(this.source()(), implementation);
        return next && { ...next, implementation };
    });
    private mount?: object;
    private binding?: object;
    private component?: ComponentRef<ListGridBodyPresentation>;
    private captured?: { node: Element; target: ListGridBodyFocusTarget };
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const container = this.target();
            if (!container) return;
            const next = this.projection();
            if (this.mount === next?.mount) return;
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const focus =
                next && next.binding === this.binding
                    ? (this.component?.instance.activeTarget() ??
                      (retained && this.captured && retained === this.captured.node
                          ? this.captured.target
                          : undefined))
                    : undefined;
            this.mount = next?.mount;
            this.binding = next?.binding;
            this.component = undefined;
            this.captured = undefined;
            container.clear();
            if (!next) return;
            const mount = next.mount;
            let retiringContext = next.context;
            this.component = container.createComponent(next.implementation, {
                bindings: [
                    inputBinding('context', () => {
                        const current = this.projection();
                        if (current?.mount === mount) retiringContext = current.context;
                        return retiringContext;
                    }),
                ],
            });
            if (focus)
                afterNextRender(
                    () => {
                        const current = this.projection();
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            current?.mount === mount &&
                            canFocusBody(current.context, focus) &&
                            root.isConnected &&
                            document.activeElement === document.body
                        )
                            this.component?.instance.focus(focus);
                    },
                    { injector: this.injector },
                );
        });
    }
    focus(target: ListGridBodyFocusTarget): boolean {
        const current = this.projection();
        return (
            !!current &&
            current.mount === this.mount &&
            canFocusBody(current.context, target) &&
            !!this.component?.instance.focus(target)
        );
    }
    protected captureTarget(): void {
        const target = this.component?.instance.activeTarget();
        const node = this.root.nativeElement.ownerDocument.activeElement;
        this.captured = node && target ? { node, target } : undefined;
    }
}
