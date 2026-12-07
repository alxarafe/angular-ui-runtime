/** SPDX-License-Identifier: Apache-2.0 */
import {
    Component,
    ViewContainerRef,
    effect,
    inject,
    input,
    inputBinding,
    viewChild,
    type Type,
} from '@angular/core';
import { ThemeResolver } from '../theme/theme-runtime.js';
import type {
    FeedbackMessagesPresentation,
    FeedbackMessagesPresentationContext,
} from './feedback-messages-presentation.js';

/** Internal passive mount. The surrounding functional host owns IDs and live regions. */
@Component({
    selector: 'aur-feedback-messages-outlet',
    standalone: true,
    template: '<ng-container #target />',
    styles: [':host{display:contents}'],
})
export class FeedbackMessagesOutlet {
    readonly context = input.required<FeedbackMessagesPresentationContext>();
    private readonly target = viewChild('target', { read: ViewContainerRef });
    private readonly resolver = inject(ThemeResolver);
    private rendered?: Type<FeedbackMessagesPresentation>;

    constructor() {
        effect(() => {
            const target = this.target();
            if (!target) return;
            const implementation = this.resolver.resolveComponent('feedbackMessages');
            if (implementation === this.rendered) return;
            target.clear();
            target.createComponent(implementation, {
                bindings: [inputBinding('context', this.context)],
            });
            this.rendered = implementation;
        });
    }
}
