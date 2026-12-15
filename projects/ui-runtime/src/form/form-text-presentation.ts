/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input, type InputSignal } from '@angular/core';
import { AurPassiveFace } from '../theme/action-face.js';

/** Only the passive text leaves of form composition; not validation or operational feedback. */
export type FormTextScope =
    'field-help' | 'empty-form' | 'empty-tab' | 'empty-section' | 'empty-group';

export interface FormTextPresentationContext {
    readonly scope: FormTextScope;
    /** Literal field help or already localized empty-state text supplied by the host. */
    readonly text: string;
}

/** A passive presentation; no projections, outputs, state changes or interactive controls. */
export interface FormTextPresentation {
    readonly context: InputSignal<FormTextPresentationContext>;
}

@Component({
    selector: 'aur-form-text-presentation',
    standalone: true,
    imports: [AurPassiveFace],
    template: `<p>
        @if (context().text) {
            <ng-container *aurPassiveFace="['textFace', context().scope]">
                {{ context().text }}
            </ng-container>
        }
    </p>`,
    styles: [':host{display:block;min-width:0}p{overflow-wrap:anywhere}'],
})
export class AurFormTextPresentation implements FormTextPresentation {
    readonly context = input.required<FormTextPresentationContext>();
}
