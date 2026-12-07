/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    FormActionsPresentation,
    FormActionsPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-form-actions', standalone: true, template: '' })
export class ActionsProbe implements FormActionsPresentation {
    readonly context = input.required<FormActionsPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeAction(): string | undefined {
        return undefined;
    }
}
@Component({
    selector: 'aur-test-invalid-form-actions',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingActionsProbe extends ActionsProbe {}
