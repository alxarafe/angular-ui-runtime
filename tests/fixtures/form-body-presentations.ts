/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    FormBodyPresentation,
    FormBodyPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';
@Component({
    selector: 'aur-test-form-body',
    standalone: true,
    template:
        '<article><header [id]="context().headingId">{{ context().label }}</header><ng-content /></article>',
})
export class BodyProbe implements FormBodyPresentation {
    readonly context = input.required<FormBodyPresentationContext>();
}
@Component({ selector: 'aur-test-no-body-projection', standalone: true, template: '' })
export class NonProjectingBodyProbe implements FormBodyPresentation {
    readonly context = input.required<FormBodyPresentationContext>();
}
@Component({
    selector: 'aur-test-double-body-projection',
    standalone: true,
    template: '<ng-content select="header" /><ng-content />',
})
export class MultipleProjectionBodyProbe implements FormBodyPresentation {
    readonly context = input.required<FormBodyPresentationContext>();
}
