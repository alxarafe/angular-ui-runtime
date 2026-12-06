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
    viewChild,
    type ComponentRef,
} from '@angular/core';
import { retainedFocusWithin } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import { PresencePresentationGate } from './presence-presentation-gate.js';
import { editorIdentityCurrent } from './document-editor-lifetime.js';
import type {
    PresenceAction,
    PresencePresentation,
    PresencePresentationContext,
} from './presence-presentation.js';

/** Independent controlled presence port. No value editor is mounted or owned here. */
@Component({
    selector: 'aur-presence-presentation-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:contents}'],
    host: { '(focusin)': 'captureAction()' },
})
export class AurPresencePresentationOutlet {
    readonly context = input.required<PresencePresentationContext>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly gate = new PresencePresentationGate(
        () => this.reconcile(),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const source = this.context();
        const component = this.resolver.resolveComponent('presence');
        return { component, ...this.gate.update(source, component) };
    });
    private component?: ComponentRef<PresencePresentation>;
    private mount?: object;
    private binding?: object;
    private capturedFocus?: { readonly node: Element; readonly action: PresenceAction };
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const projection = this.projection();
            const mount = projection.identity.mount;
            if (this.mount === mount) return;
            const root = this.root.nativeElement;
            const document = root.ownerDocument;
            const retained =
                document.activeElement === document.body ? retainedFocusWithin(root) : undefined;
            const inside = root.contains(document.activeElement) || !!retained;
            const action =
                inside && this.binding === projection.identity.binding
                    ? (this.component?.instance.activeAction?.() ??
                      (retained && this.capturedFocus?.node === retained
                          ? this.capturedFocus.action
                          : undefined))
                    : undefined;
            const retiringContext = projection.context;
            this.mount = mount;
            this.binding = projection.identity.binding;
            this.capturedFocus = undefined;
            target.clear();
            this.component = target.createComponent(projection.component, {
                bindings: [
                    inputBinding('context', () =>
                        this.projection().identity.mount === mount
                            ? this.projection().context
                            : retiringContext,
                    ),
                ],
            });
            if (action) this.restoreFocus(action, mount);
        });
    }
    protected captureAction(): void {
        const node = this.root.nativeElement.ownerDocument.activeElement;
        const action = this.component?.instance.activeAction?.();
        this.capturedFocus = node && action ? { node, action } : undefined;
    }
    private restoreFocus(action: PresenceAction, mount: object): void {
        afterNextRender(
            () => {
                const root = this.root.nativeElement;
                if (
                    !this.owner.destroyed &&
                    this.mount === mount &&
                    root.isConnected &&
                    root.ownerDocument.activeElement === root.ownerDocument.body
                )
                    this.focus(action);
            },
            { injector: this.injector },
        );
    }
    focus(action: PresenceAction): boolean {
        if (this.owner.destroyed) return false;
        const projection = this.projection();
        const context = projection.context;
        if (
            this.mount !== projection.identity.mount ||
            !editorIdentityCurrent(context.binding) ||
            context.access.disabled ||
            context.access.readOnly ||
            !context.actions.some((entry) => entry.id === action && !entry.disabled)
        )
            return false;
        return this.component?.instance.focus(action) === true;
    }
    reconcile(): void {
        const mount = this.mount;
        afterNextRender(
            () => {
                if (
                    !this.owner.destroyed &&
                    this.mount === mount &&
                    this.projection().identity.mount === mount
                )
                    this.component?.instance.reconcile();
            },
            { injector: this.injector },
        );
    }
}
