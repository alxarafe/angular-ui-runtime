/** SPDX-License-Identifier: Apache-2.0 */
import { Component, Directive, signal } from '@angular/core';
import {
    PasswordField,
    SemanticField,
    provideFieldFrame,
    type FormFieldDefinition,
    type FieldRendererContext,
} from '@alxarafe/aur';

@Component({ selector: 'qa-local-common-frame', template: '<section><ng-content /></section>' })
class LocalCommonFrame {}
@Component({ selector: 'qa-local-instance-frame', template: '<article><ng-content /></article>' })
class LocalInstanceFrame {}
@Component({ selector: 'qa-local-type-frame', template: '<aside><ng-content /></aside>' })
class LocalTypeFrame {}

@Directive({
    selector: '[qaLocalFields]',
    providers: [
        provideFieldFrame({
            instances: { local_name: LocalInstanceFrame },
            types: { 'field.PASSWORD': LocalTypeFrame },
        }),
    ],
})
class LocalFieldsScope {}

@Component({
    selector: 'qa-local-fields',
    imports: [LocalFieldsScope, SemanticField, PasswordField],
    providers: [provideFieldFrame({ common: LocalCommonFrame })],
    template: `
        <section data-testid="local-fields" qaLocalFields>
            <aur-field [field]="name" [context]="context()" (fieldChange)="change($event.value)" />
            <aur-field [field]="other" [context]="otherContext" />
            <aur-password-field inputId="local_secret" label="Local secret" />
        </section>
        <section data-testid="outer-local-fields">
            <aur-password-field inputId="outer_secret" label="Outer secret" />
        </section>
    `,
})
export class LocalFieldFramesProbe {
    readonly name: FormFieldDefinition = {
        id: 'local_name',
        artifact: 'field.STRING',
        path: [{ kind: 'property', name: 'local_name' }],
    };
    readonly other: FormFieldDefinition = {
        id: 'local_other',
        artifact: 'field.STRING',
        path: [{ kind: 'property', name: 'local_other' }],
    };
    readonly context = signal<FieldRendererContext>({
        id: 'local_name',
        label: 'Local name',
        value: 'initial local',
    });
    readonly otherContext: FieldRendererContext = {
        id: 'local_other',
        label: 'Local other',
        value: 'other',
    };
    change(value: FieldRendererContext['value']): void {
        this.context.update((context) => ({ ...context, value }));
    }
}
