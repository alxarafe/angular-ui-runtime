/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    ListQueryPresentation,
    ListQueryPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-list-query', standalone: true, template: '<ng-content />' })
export class QueryProbe implements ListQueryPresentation {
    readonly context = input.required<ListQueryPresentationContext>();
    focusApply(): boolean {
        return false;
    }
    activeApply(): boolean {
        return false;
    }
}
@Component({ selector: 'aur-test-invalid-list-query', standalone: true, template: '' })
export class NonProjectingQueryProbe extends QueryProbe {}
