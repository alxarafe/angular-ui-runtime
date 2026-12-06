/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    MenuOverflowPresentation,
    MenuOverflowPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ standalone: true, template: '<ng-content />' })
export class OverflowProbe implements MenuOverflowPresentation {
    readonly context = input.required<MenuOverflowPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeTarget(): undefined {
        return undefined;
    }
}
@Component({ standalone: true, template: '' })
export class NonProjectingOverflowProbe extends OverflowProbe {}
