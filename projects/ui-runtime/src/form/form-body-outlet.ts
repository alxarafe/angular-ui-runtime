/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    Injector,
    TemplateRef,
    ViewContainerRef,
    effect,
    inject,
    input,
    inputBinding,
    viewChild,
    type EmbeddedViewRef,
    type Type,
} from '@angular/core';
import { captureRetainedFocus } from '../structure/retained-focus.js';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type {
    FormBodyPresentation,
    FormBodyPresentationContext,
} from './form-body-presentation.js';

/** The runtime owns the native form and its interior; only the heading/frame is replaceable. */
@Component({
    selector: 'aur-form-body-outlet',
    standalone: true,
    template:
        '<ng-template #projected><ng-content /></ng-template><ng-container #owned /><ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
})
export class FormBodyOutlet {
    readonly context = input.required<FormBodyPresentationContext>();
    private readonly projected = viewChild<TemplateRef<unknown>>('projected');
    private readonly owned = viewChild('owned', { read: ViewContainerRef });
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private readonly injector = inject(Injector);
    private view?: EmbeddedViewRef<unknown>;
    private rendered?: Type<FormBodyPresentation>;
    constructor() {
        effect(() => {
            const projected = this.projected(),
                owned = this.owned(),
                target = this.target();
            if (!projected || !owned || !target) return;
            const implementation = this.resolver.resolveComponent('formBody');
            if (implementation === this.rendered) return;
            this.view ??= owned.createEmbeddedView(projected);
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
