/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    TemplateRef,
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
    type EmbeddedViewRef,
} from '@angular/core';
import { captureRetainedFocus, retainedFocusWithin } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { ListQueryGate, type ListQueryState } from './list-query-gate.js';
import type { ListQueryPresentation } from './list-query-presentation.js';

/** Owns the query view independently of its replaceable projecting chrome. */
@Component({
    selector: 'aur-list-query-outlet',
    standalone: true,
    template:
        '<ng-template #projected><ng-content /></ng-template><ng-container #owned /><ng-container #target />',
    styles: [':host{display:block;min-width:0;max-width:100%}'],
    host: { '(focusin)': 'captureApply()' },
})
export class ListQueryOutlet {
    readonly source = input.required<() => ListQueryState | undefined>();
    readonly applied = output<void>();
    private readonly projected = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly gate = new ListQueryGate(
        () => this.applied.emit(),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('listQuery');
        const next = this.gate.update(this.source()(), implementation);
        return next && { ...next, implementation };
    });
    private view?: EmbeddedViewRef<unknown>;
    private mount?: object;
    private binding?: object;
    private component?: ComponentRef<ListQueryPresentation>;
    private capturedApply?: Element;
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const projected = this.projected(),
                owned = this.owned(),
                target = this.target();
            if (!projected || !owned || !target) return;
            const next = this.projection();
            if (this.mount === next?.mount) return;
            this.view ??= owned.createEmbeddedView(projected);
            const roots = this.view.rootNodes as Node[];
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const restoreApply =
                next &&
                next.binding === this.binding &&
                (this.component?.instance.activeApply() ||
                    (!!retained && retained === this.capturedApply));
            const restore = captureRetainedFocus(target, roots, this.injector);
            this.mount = next?.mount;
            this.binding = next?.binding;
            this.component = undefined;
            this.capturedApply = undefined;
            target.clear();
            if (!next) return;
            const mount = next.mount;
            let retiringContext = next.context;
            this.component = target.createComponent(next.implementation, {
                projectableNodes: [roots],
                bindings: [
                    inputBinding('context', () => {
                        const current = this.projection();
                        if (current?.mount === mount) retiringContext = current.context;
                        return retiringContext;
                    }),
                ],
            });
            restore();
            if (restoreApply)
                afterNextRender(
                    () => {
                        const current = this.projection();
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            current?.mount === mount &&
                            current.context.enabled &&
                            root.isConnected &&
                            document.activeElement === document.body
                        )
                            this.component?.instance.focusApply();
                    },
                    { injector: this.injector },
                );
        });
    }
    protected captureApply(): void {
        this.capturedApply = this.component?.instance.activeApply()
            ? (this.root.nativeElement.ownerDocument.activeElement ?? undefined)
            : undefined;
    }
}
