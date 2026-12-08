/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input, output } from '@angular/core';
import type {
    FormTextPresentation,
    FormTextPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-form-text', standalone: true, template: '' })
export class FormTextProbe implements FormTextPresentation {
    readonly context = input.required<FormTextPresentationContext>();
}

@Component({
    selector: 'aur-test-projecting-form-text',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingFormTextProbe extends FormTextProbe {}

@Component({ selector: 'aur-test-active-form-text', standalone: true, template: '' })
export class ActiveFormTextProbe extends FormTextProbe {
    readonly requested = output<void>();
}

@Component({ selector: 'aur-test-aliased-form-text', standalone: true, template: '' })
export class AliasedFormTextProbe {
    readonly context = input.required<FormTextPresentationContext>({ alias: 'wrongContext' });
}
