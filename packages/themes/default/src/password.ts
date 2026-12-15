/** SPDX-License-Identifier: Apache-2.0 */
import { Component, input } from '@angular/core';
import type { PasswordPresentation, PasswordPresentationContext } from '@alxarafe/ui-runtime';
import { DefaultFieldPresentationBase } from './fields.js';

@Component({
    selector: 'aur-default-password',
    host: { class: 'aur-field-compact' },
    template: `<label [for]="context().inputId">{{ context().label }}</label
        ><ng-content />`,
})
export class DefaultPasswordPresentation
    extends DefaultFieldPresentationBase
    implements PasswordPresentation
{
    readonly context = input.required<PasswordPresentationContext>();
}
