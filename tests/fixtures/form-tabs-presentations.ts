/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    FormTabsPresentation,
    FormTabsPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';
@Component({
    selector: 'aur-test-tabs',
    standalone: true,
    template: '<article><ng-content /></article>',
})
export class TabsProbe implements FormTabsPresentation {
    readonly context = input.required<FormTabsPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeTab(): string | undefined {
        return undefined;
    }
}
@Component({ selector: 'aur-test-tabs-no-projection', standalone: true, template: '' })
export class NonProjectingTabsProbe extends TabsProbe {}
