/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    DetailGridBodyContext,
    DetailGridBodyPresentation,
} from '../../projects/ui-runtime/src/public-api.js';
@Component({ selector: 'aur-test-detail-body', standalone: true, template: '' })
export class DetailBodyProbe implements DetailGridBodyPresentation {
    readonly context = input.required<DetailGridBodyContext>();
    focusRegion(): boolean {
        return false;
    }
    activeRegion(): boolean {
        return false;
    }
}
@Component({
    selector: 'aur-test-projecting-detail-body',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingDetailBodyProbe extends DetailBodyProbe {}
@Component({ selector: 'aur-test-incomplete-detail-body', standalone: true, template: '' })
export class IncompleteDetailBodyProbe {
    readonly context = input.required<DetailGridBodyContext>();
}
