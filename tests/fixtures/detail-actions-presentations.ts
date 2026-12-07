/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    DetailActionsPresentation,
    DetailActionsPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-detail-actions', standalone: true, template: '' })
export class DetailActionsProbe implements DetailActionsPresentation {
    readonly context = input.required<DetailActionsPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeAction(): undefined {
        return undefined;
    }
}
@Component({
    selector: 'aur-test-projecting-detail-actions',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingDetailActionsProbe extends DetailActionsProbe {}
@Component({ selector: 'aur-test-incomplete-detail-actions', standalone: true, template: '' })
export class IncompleteDetailActionsProbe {
    readonly context = input.required<DetailActionsPresentationContext>();
}
