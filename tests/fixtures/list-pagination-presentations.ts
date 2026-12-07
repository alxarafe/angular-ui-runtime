/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    ChoicePageDirection,
    ListPaginationPresentation,
    ListPaginationPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-list-pagination', standalone: true, template: '' })
export class PaginationProbe implements ListPaginationPresentation {
    readonly context = input.required<ListPaginationPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeDirection(): ChoicePageDirection | undefined {
        return undefined;
    }
}
@Component({
    selector: 'aur-test-invalid-list-pagination',
    standalone: true,
    template: '<ng-content />',
})
export class ProjectingPaginationProbe extends PaginationProbe {}
@Component({ selector: 'aur-test-incomplete-list-pagination', standalone: true, template: '' })
export class IncompletePaginationProbe {
    readonly context = input.required<ListPaginationPresentationContext>();
}
