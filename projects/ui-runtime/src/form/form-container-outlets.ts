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
    type Type,
} from '@angular/core';
import { captureRetainedFocus, retainedFocusWithin } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type {
    FormGroupPresentation,
    FormGroupPresentationContext,
    FormSectionPresentation,
} from './form-container-presentation.js';
import { FormSectionGate, type FormSectionState } from './form-section-gate.js';

/** A stable embedded view outlives its replaceable projecting group frame. */
@Component({
    selector: 'aur-form-group-outlet',
    standalone: true,
    template:
        '<ng-template #projected><ng-content /></ng-template><ng-container #owned /><ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
})
export class FormGroupOutlet {
    readonly context = input.required<FormGroupPresentationContext>();
    private readonly source = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly injector = inject(Injector);
    private view?: EmbeddedViewRef<unknown>;
    private rendered?: Type<FormGroupPresentation>;
    constructor() {
        effect(() => {
            const source = this.source(),
                owned = this.owned(),
                target = this.target();
            if (!source || !owned || !target) return;
            const implementation = this.resolver.resolveComponent('formGroup');
            if (implementation === this.rendered) return;
            this.view ??= owned.createEmbeddedView(source);
            const restore = captureRetainedFocus(target, this.view.rootNodes, this.injector);
            target.clear();
            target.createComponent(implementation, {
                projectableNodes: [this.view.rootNodes],
                bindings: [inputBinding('context', this.context)],
            });
            this.rendered = implementation;
            restore();
        });
    }
}
export type FormSectionScope = readonly [string, string];
/** Retains the form-owned content div, independently replaces the section chrome. */
@Component({
    selector: 'aur-form-section-outlet',
    standalone: true,
    template:
        '<ng-template #projected><ng-content /></ng-template><ng-container #owned /><ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
    host: { '(focusin)': 'captureToggle()' },
})
export class FormSectionOutlet {
    readonly scope = input.required<FormSectionScope>();
    readonly source = input.required<(scope: FormSectionScope) => FormSectionState | undefined>();
    readonly collapsedChange = output<boolean>();
    private readonly projected = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly owner = inject(DestroyRef);
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly gate = new FormSectionGate(
        (collapsed) => this.collapsedChange.emit(collapsed),
        () => {
            this.projection();
        },
    );
    private readonly projection = computed(() => {
        const implementation = this.resolver.resolveComponent('formSection');
        const state = this.source()(this.scope());
        const next = this.gate.update(state, implementation);
        return next && { ...next, implementation, active: state!.active };
    });
    private view?: EmbeddedViewRef<unknown>;
    private mount?: object;
    private binding?: object;
    private component?: ComponentRef<FormSectionPresentation>;
    private capturedToggle?: Element;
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
            const restoreToggle =
                next &&
                next.binding === this.binding &&
                (this.component?.instance.activeToggle() ||
                    (!!retained && retained === this.capturedToggle));
            const restore = captureRetainedFocus(target, roots, this.injector);
            this.mount = next?.mount;
            this.binding = next?.binding;
            this.component = undefined;
            this.capturedToggle = undefined;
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
            if (restoreToggle)
                afterNextRender(
                    () => {
                        const current = this.projection();
                        if (
                            !this.owner.destroyed &&
                            this.mount === mount &&
                            current?.mount === mount &&
                            current.active &&
                            current.context.collapsible &&
                            root.isConnected &&
                            document.activeElement === document.body
                        )
                            this.component?.instance.focus();
                    },
                    { injector: this.injector },
                );
        });
    }
    protected captureToggle(): void {
        this.capturedToggle = this.component?.instance.activeToggle()
            ? (this.root.nativeElement.ownerDocument.activeElement ?? undefined)
            : undefined;
    }
}
