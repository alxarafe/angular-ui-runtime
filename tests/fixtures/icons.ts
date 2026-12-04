/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input, output } from '@angular/core';
import type {
    IconRenderContext,
    IconPresentation,
    IconCollection,
} from '../../projects/ui-runtime/src/public-api.js';
@Component({ selector: 'qa-icon', template: '<span>icon</span>' })
export class IconProbe implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
}
@Component({ selector: 'qa-other-icon', template: '<span>other</span>' })
export class OtherIconProbe implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
}
@Component({ selector: 'qa-bad-icon', template: '' })
export class BadIconProbe {
    readonly context = input.required<IconRenderContext>();
}
const external: IconCollection = { 'com.acme.approve': IconProbe, save: OtherIconProbe };
void external;
// @ts-expect-error Bare external identifiers are not official identities.
const invalid: IconCollection = { approve: IconProbe };
void invalid;
