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
import { FormActionsGate, type FormActionsState } from './form-actions-gate.js';
import type { FormActionsPresentation } from './form-actions-presentation.js';

export type FormActionScope =
    | readonly ['root']
    | readonly ['tab', string]
    | readonly ['section', string, string]
    | readonly ['collection']
    | readonly ['selection']
    | readonly ['row', string];

/** Internal action outlet. The source reads the current composition, not a delayed child input. */
@Component({
    selector: 'aur-form-actions-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: { '(focusin)': 'captureAction()' },
})
export class FormActionsOutlet {
    readonly scope = input.required<FormActionScope>();
    readonly source = input.required<(scope: FormActionScope) => FormActionsState | undefined>();
    readonly selected = output<string>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly gate = new FormActionsGate(
        (id) => this.selected.emit(id),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('formActions');
        const next = this.gate.update(this.source()(this.scope()), implementation);
        return next && { ...next, implementation };
    });
    private component?: ComponentRef<FormActionsPresentation>;
    private mount?: object;
    private binding?: object;
    private capturedFocus?: { readonly node: Element; readonly id: string };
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
            const action =
                next &&
                this.binding === next.binding &&
                (root.contains(document.activeElement) || retained)
                    ? (this.component?.instance.activeAction() ??
                      (retained && this.capturedFocus?.node === retained
                          ? this.capturedFocus.id
                          : undefined))
                    : undefined;
            this.mount = next?.mount;
            this.binding = next?.binding;
            this.component = undefined;
            this.capturedFocus = undefined;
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
            if (action !== undefined)
                afterNextRender(
                    () => {
                        const current = this.projection();
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            current?.mount === mount &&
                            root.isConnected &&
                            document.activeElement === document.body &&
                            current.context.actions.some(
                                (entry) => entry.id === action && entry.enabled,
                            )
                        )
                            this.component?.instance.focus(action);
                    },
                    { injector: this.injector },
                );
        });
    }
    protected captureAction(): void {
        const node = this.root.nativeElement.ownerDocument.activeElement;
        const id = this.component?.instance.activeAction();
        this.capturedFocus = node && id !== undefined ? { node, id } : undefined;
    }
}
