/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input, type InputSignal } from '@angular/core';
import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';

export interface FormBodyPresentationContext {
    readonly id: string;
    readonly label: string;
    readonly headingId: string;
}
/** Present the heading and exactly one projection of the retained form interior. */
export interface FormBodyPresentation {
    readonly context: InputSignal<FormBodyPresentationContext>;
}
@Component({
    selector: 'aur-form-body-presentation',
    standalone: true,
    template: '<h2 [id]="context().headingId">{{ context().label }}</h2><ng-content />',
    styles: [
        ':host{display:block;min-width:0}h2{overflow-wrap:anywhere;font-size:1.2em;margin:0 0 .75rem}',
        visualScopeStyles,
        visualControlStyles,
    ],
})
export class AurFormBodyPresentation implements FormBodyPresentation {
    readonly context = input.required<FormBodyPresentationContext>();
}
