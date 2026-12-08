/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF QA probe; the host retains the semantic conditions and document.
import { Component, computed, inject, input, signal } from '@angular/core';
import {
    AurI18n,
    FormComposition,
    type EditingInput,
    type FormDefinition,
    type FormFieldContexts,
    type FormFieldEdit,
    type FormLayout,
    type FormTextPresentation,
    type FormTextPresentationContext,
    type ValuePath,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-conformance-form-text',
    template:
        '<div [attr.data-text-scope]="context().scope"><span>{{ context().text }}</span></div>',
    styles: [
        ':host{display:block;min-width:0}div{border-inline-start:var(--aur-border-width,2px) solid var(--aur-info-color,currentColor);padding:var(--aur-space-1,4px);overflow-wrap:anywhere;font-size:var(--aur-secondary-size,inherit)}',
    ],
})
export class ConformanceFormText implements FormTextPresentation {
    readonly context = input.required<FormTextPresentationContext>();
}

const path: ValuePath = [{ kind: 'property', name: 'text' }];
@Component({
    selector: 'qa-form-text-conformance',
    imports: [FormComposition],
    template: `
        <section data-testid="form-text-probe">
            <button type="button" (click)="help.set('Updated literal ñ')">Update help</button>
            <button type="button" (click)="help.set(undefined)">Remove help</button>
            <button type="button" (click)="i18n.setLanguage('en')">Text English</button>
            <button type="button" (click)="i18n.setLanguage('es')">Text Spanish</button>
            <aur-form
                [definition]="definition"
                [contexts]="contexts()"
                [layout]="layout"
                (fieldEdit)="edit($event)"
            />
            <aur-form [definition]="emptyDefinition" [contexts]="{}" />
            <pre data-testid="form-text-input">{{ encode(value()) }}</pre>
            <pre data-testid="form-text-events">{{ encode(events()) }}</pre>
        </section>
    `,
})
export class FormTextConformanceTestbed {
    readonly i18n = inject(AurI18n);
    readonly encode = JSON.stringify;
    readonly help = signal<string | undefined>('Literal help ñ');
    readonly value = signal<EditingInput>({ kind: 'raw', text: 'exact draft ñ' });
    readonly events = signal<readonly FormFieldEdit[]>([]);
    readonly definition: FormDefinition = {
        id: 'g2-text',
        label: 'Text presentation probe',
        fields: [{ id: 'text', path, artifact: 'field.STRING' }],
    };
    readonly emptyDefinition: FormDefinition = {
        id: 'g2-empty',
        label: 'Text empty form',
        fields: [],
    };
    readonly contexts = computed<FormFieldContexts>(() => {
        const help = this.help();
        return {
            text: {
                id: 'g2-help-field',
                label: 'Text help probe',
                value: null,
                documentInput: this.value(),
                ...(help === undefined ? {} : { help }),
            },
        };
    });
    readonly layout: FormLayout = {
        actions: [],
        tabs: [
            {
                id: 'main',
                label: 'Text main tab',
                actions: [],
                sections: [
                    {
                        id: 'main',
                        label: 'Text main section',
                        collapsible: false,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [
                            { id: 'field', label: 'Text field group', fields: [path] },
                            { id: 'empty', label: 'Text empty group', fields: [] },
                        ],
                    },
                    {
                        id: 'empty',
                        label: 'Text empty section',
                        collapsible: false,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [],
                    },
                ],
            },
            { id: 'empty', label: 'Text empty tab', actions: [], sections: [] },
        ],
    };
    edit(event: FormFieldEdit): void {
        this.events.update((events) => [...events, event]);
        this.value.set(event.input);
    }
}
