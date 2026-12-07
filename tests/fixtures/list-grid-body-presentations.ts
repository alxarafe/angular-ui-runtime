/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    ListGridBodyPresentation,
    ListGridBodyPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';
@Component({ selector: 'aur-test-list-grid-body', standalone: true, template: '' })
export class BodyProbe implements ListGridBodyPresentation {
    readonly context = input.required<ListGridBodyPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeTarget(): undefined {
        return undefined;
    }
}
@Component({
    selector: 'aur-test-projecting-grid-body',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingBodyProbe extends BodyProbe {}
@Component({ selector: 'aur-test-incomplete-grid-body', standalone: true, template: '' })
export class IncompleteBodyProbe {
    readonly context = input.required<ListGridBodyPresentationContext>();
}
