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
import { ThemeResolver } from '../theme/theme-runtime.js';
import { EditorPresentationGate } from './editor-presentation-gate.js';
import type {
    EditorPresentation,
    EditorPresentationContext,
    EditorRole,
    EditorSurfaceIdentity,
} from './editor-presentation.js';

/** Controlled value port. Existing document hosts do not use this outlet yet. */
@Component({
    selector: 'aur-editor-presentation-outlet',
    template: '<ng-container #target />',
    styles: [':host{display:contents}'],
})
export class AurEditorPresentationOutlet {
    readonly context = input.required<EditorPresentationContext>();
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly gate = new EditorPresentationGate(
        (identity) => this.reconcile(identity),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const source = this.context(),
            resolution = this.resolver.resolveEditor(source.key);
        return { resolution, ...this.gate.update(source, resolution.component) };
    });
    private component?: ComponentRef<EditorPresentation>;
    private mount?: object;
    constructor() {
        this.owner.onDestroy(() => this.gate.destroy());
        effect(() => {
            const target = this.target();
            if (!target) return;
            const projection = this.projection();
            if (this.mount === projection.identity.mount) return;
            const root = this.root.nativeElement,
                document = root.ownerDocument;
            const inside = root.contains(document.activeElement);
            const role = inside ? (this.component?.instance.activeRole?.() ?? 'value') : undefined;
            const mount = projection.identity.mount,
                retiringContext = projection.context;
            this.mount = mount;
            target.clear();
            this.component = target.createComponent(projection.resolution.component, {
                bindings: [
                    inputBinding('context', () =>
                        this.projection().identity.mount === mount
                            ? this.projection().context
                            : retiringContext,
                    ),
                ],
            });
            if (role)
                afterNextRender(
                    () => {
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            root.isConnected &&
                            document.activeElement === document.body
                        )
                            this.focus(role) || this.focus('value');
                    },
                    { injector: this.injector },
                );
        });
    }
    focus(role: EditorRole = 'value'): boolean {
        return !this.owner.destroyed && this.component?.instance.focus(role) === true;
    }
    reconcile(surface: EditorSurfaceIdentity): void {
        const mount = this.mount;
        afterNextRender(
            () => {
                if (
                    !this.owner.destroyed &&
                    this.mount === mount &&
                    this.projection().context.surfaces.some((item) => item.identity === surface)
                )
                    this.component?.instance.reconcile(surface);
            },
            { injector: this.injector },
        );
    }
}
