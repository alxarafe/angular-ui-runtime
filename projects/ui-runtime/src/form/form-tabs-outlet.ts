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
import { FormTabsGate, type FormTabsState } from './form-tabs-gate.js';
import type { FormTabsPresentation } from './form-tabs-presentation.js';

/** Retain the panels and all their Angular content independently of the tab controls. */
@Component({
    selector: 'aur-form-tabs-outlet',
    standalone: true,
    template:
        '<ng-template #projected><ng-content /></ng-template><ng-container #owned /><ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: { '(focusin)': 'captureTab()' },
})
export class FormTabsOutlet {
    readonly source = input.required<() => FormTabsState | undefined>();
    readonly selected = output<string>();
    private readonly projected = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly gate = new FormTabsGate(
        (id) => this.selected.emit(id),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('formTabs');
        const next = this.gate.update(this.source()(), implementation);
        return next && { ...next, implementation };
    });
    private view?: EmbeddedViewRef<unknown>;
    private mount?: object;
    private binding?: object;
    private component?: ComponentRef<FormTabsPresentation>;
    private capturedFocus?: { readonly node: Element; readonly id: string };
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
            const tab =
                next &&
                next.binding === this.binding &&
                (root.contains(document.activeElement) || retained)
                    ? (this.component?.instance.activeTab() ??
                      (retained && retained === this.capturedFocus?.node
                          ? this.capturedFocus.id
                          : undefined))
                    : undefined;
            const restore = captureRetainedFocus(target, roots, this.injector);
            this.mount = next?.mount;
            this.binding = next?.binding;
            this.component = undefined;
            this.capturedFocus = undefined;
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
            if (tab !== undefined)
                afterNextRender(
                    () => {
                        const current = this.projection();
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            current?.mount === mount &&
                            root.isConnected &&
                            document.activeElement === document.body &&
                            current.context.tabs.some((item) => item.id === tab)
                        )
                            this.component?.instance.focus(tab);
                    },
                    { injector: this.injector },
                );
        });
    }
    protected captureTab(): void {
        const node = this.root.nativeElement.ownerDocument.activeElement;
        const id = this.component?.instance.activeTab();
        this.capturedFocus = node && id !== undefined ? { node, id } : undefined;
    }
}
