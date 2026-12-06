/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type {
    PresencePresentation,
    PresencePresentationContext,
} from '../../projects/ui-runtime/src/public-api.js';

@Component({ selector: 'aur-test-presence-probe', standalone: true, template: '' })
export class PresenceProbe implements PresencePresentation {
    readonly context = input.required<PresencePresentationContext>();
    focus(): boolean {
        return false;
    }
    reconcile(): void {}
}

@Component({ selector: 'aur-test-invalid-presence', standalone: true, template: '' })
export class InvalidPresenceProbe {
    readonly context = input.required<PresencePresentationContext>();
    focus(): boolean {
        return false;
    }
}
