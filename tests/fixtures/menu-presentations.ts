/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    MenuPresentation,
    MenuPresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-menu-probe', standalone: true, template: '' })
export class MenuProbe implements MenuPresentation {
    readonly context = input.required<MenuPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeTarget(): undefined {
        return undefined;
    }
    reconcile(): void {}
}

@Component({ selector: 'aur-test-invalid-menu', standalone: true, template: '' })
export class InvalidMenuProbe {
    readonly context = input.required<MenuPresentationContext>();
    focus(): boolean {
        return false;
    }
    reconcile(): void {}
}

@Component({ selector: 'aur-test-projecting-menu', standalone: true, template: '<ng-content />' })
export class ProjectingMenuProbe implements MenuPresentation {
    readonly context = input.required<MenuPresentationContext>();
    focus(): boolean {
        return false;
    }
    activeTarget(): undefined {
        return undefined;
    }
    reconcile(): void {}
}
