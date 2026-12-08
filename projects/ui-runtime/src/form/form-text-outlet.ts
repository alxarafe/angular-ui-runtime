/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    ViewContainerRef,
    computed,
    effect,
    inject,
    input,
    inputBinding,
    viewChild,
    type Type,
} from '@angular/core';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type {
    FormTextPresentation,
    FormTextPresentationContext,
} from './form-text-presentation.js';

/** The runtime owns visibility, localized text and the stable help-description anchor. */
@Component({
    selector: 'aur-form-text-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:block;min-width:0}'],
})
export class FormTextOutlet {
    readonly context = input.required<FormTextPresentationContext>();
    private readonly view = computed(() => Object.freeze({ ...this.context() }));
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private rendered?: Type<FormTextPresentation>;

    constructor() {
        effect(() => {
            const target = this.target();
            if (!target) return;
            const implementation = this.resolver.resolveComponent('formText');
            if (implementation === this.rendered) return;
            target.clear();
            target.createComponent(implementation, {
                bindings: [inputBinding('context', this.view)],
            });
            this.rendered = implementation;
        });
    }
}
