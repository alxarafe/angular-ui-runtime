/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    FormGroupPresentation,
    FormGroupPresentationContext,
    FormSectionPresentation,
    FormSectionPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({
    selector: 'aur-test-group',
    standalone: true,
    template: '<article><ng-content /></article>',
})
export class GroupProbe implements FormGroupPresentation {
    readonly context = input.required<FormGroupPresentationContext>();
}
@Component({
    selector: 'aur-test-section',
    standalone: true,
    template: '<article><ng-content /></article>',
})
export class SectionProbe implements FormSectionPresentation {
    readonly context = input.required<FormSectionPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeToggle(): boolean {
        return false;
    }
}
@Component({ selector: 'aur-test-no-group-projection', standalone: true, template: '' })
export class NonProjectingGroupProbe implements FormGroupPresentation {
    readonly context = input.required<FormGroupPresentationContext>();
}
@Component({ selector: 'aur-test-no-section-projection', standalone: true, template: '' })
export class NonProjectingSectionProbe extends SectionProbe {}
