/** Disposable APF QA surface. No production theme or documentary contracts. */
import { Component, inject, input, output } from '@angular/core';
import {
    ThemeShellOutlet,
    ThemeNavigationOutlet,
    FormComposition,
    ListGrid,
    DetailGrid,
    FeedbackSummary,
    ThemeService,
    type ThemeDefinition,
    type DetailGridContext,
    type ThemeShellComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
    type ThemeLinkActivationHandler,
} from '@alxarafe/aur';
import {
    DefaultStringRenderer,
    DefaultBinaryRenderer,
    DefaultBooleanRenderer,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-token-external-shell',
    imports: [ThemeNavigationOutlet],
    template: `<article class="external-shell">
        <ng-content select="[aur-shell-heading]" />
        <aur-theme-navigation
            [items]="navigation()"
            [linkActivation]="linkActivation()"
            (selected)="navigationSelected.emit($event)"
        />
        <ng-content select="[aur-shell-content]" />
        <ng-content select="[aur-shell-footer]" />
        <ng-content />
    </article>`,
    styles: [
        '.external-shell { background:var(--aur-background, var(--theme-background, white)); color:var(--aur-text,var(--theme-text,black)); padding:1rem; }',
    ],
})
class ExternalShell implements ThemeShellComponent {
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly navigationSelected = output<ThemeNavigationSelection>();
    readonly linkActivation = input<ThemeLinkActivationHandler>();
}
export const TOKEN_THEMES: readonly ThemeDefinition[] = [
    { id: 'token-css', cssClass: 'theme-token-css' },
    { id: 'token-external', cssClass: 'theme-token-external', overrides: { shell: ExternalShell } },
];
@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeShellOutlet,
        ThemeNavigationOutlet,
        FormComposition,
        ListGrid,
        DetailGrid,
        FeedbackSummary,
        DefaultStringRenderer,
        DefaultBinaryRenderer,
        DefaultBooleanRenderer,
    ],
    template: `
        <div id="token-scope">
            <aur-theme-shell
                [content]="inside"
                [navigation]="navigation"
                [heading]="heading"
                [footer]="footer"
            />
            <ng-template #heading><h1>Semantic token QA</h1></ng-template>
            <ng-template #footer><small>Secondary text</small></ng-template>
            <ng-template #inside>
                <aur-default-string id="inside-field" [context]="insideContext" />
                <aur-form
                    id="inside-form"
                    [definition]="insideDefinition"
                    [contexts]="{ text: insideFormContext, flag: insideBooleanContext }"
                />
                <aur-form
                    id="inside-enum-form"
                    [definition]="insideEnumDefinition"
                    [contexts]="{ choice: insideEnumContext }"
                />
            </ng-template>
            <section id="isolated">
                <aur-default-string id="probe-field" [context]="context" />
                <aur-default-binary id="probe-mono" [context]="binaryContext" />
                <aur-default-boolean id="probe-check" [context]="booleanContext" />
                <aur-theme-navigation [items]="navigation" />
                <aur-form
                    id="probe-input"
                    [definition]="rawDefinition"
                    [contexts]="{ raw: rawContext }"
                />
                <aur-form
                    id="probe-control"
                    [definition]="controlDefinition"
                    [contexts]="{ flag: controlContext }"
                />
                <aur-form
                    id="probe-form"
                    [definition]="definition"
                    [contexts]="contexts"
                    [layout]="layout"
                />
                <aur-list-grid id="probe-list" [context]="list" />
                <aur-detail-grid id="probe-detail" [context]="detail" />
                <aur-feedback-summary id="probe-feedback" [feedback]="[]" />
            </section>
        </div>
        <section id="other-scope">
            <aur-default-string
                [context]="{ id: 'other', label: 'Independent', value: 'Other scope' }"
            />
        </section>
    `,
})
export class TokenTestbed {
    readonly theme = inject(ThemeService);
    readonly context = { id: 'token-text', label: 'Token value', value: 'Exact draft ñ' };
    readonly insideContext = { ...this.context, id: 'inside-token' };
    readonly binaryContext = { ...this.context, id: 'token-binary' };
    readonly booleanContext = { id: 'token-boolean', label: 'Flag', value: true };
    readonly rawContext = {
        id: 'token-raw',
        label: 'Raw value',
        value: null,
        documentInput: { kind: 'raw' as const, text: '9223372036854775807.000e-' },
    };
    readonly controlField = {
        id: 'flag',
        path: [{ kind: 'property' as const, name: 'value' }],
        kind: 'control' as const,
        controlId: 'form-flag',
    };
    readonly rawDefinition = {
        id: 'token-raw-form',
        label: 'Raw',
        fields: [
            {
                id: 'raw',
                path: [{ kind: 'property' as const, name: 'value' }],
                artifact: 'field.STRING' as const,
            },
        ],
    };
    readonly controlDefinition = {
        id: 'token-control-form',
        label: 'Control',
        fields: [this.controlField],
    };
    readonly controlContext = {
        id: 'token-control',
        label: 'Optional flag',
        value: null,
        documentInput: { kind: 'absent' as const },
    };
    readonly navigation = [
        { id: 'active', label: 'Selected link', href: '#selected', current: true },
        { id: 'link', label: 'Ordinary link', href: '#ordinary' },
    ];
    readonly definition = {
        id: 'token-form',
        label: 'Token form',
        fields: [
            {
                id: 'text',
                path: [{ kind: 'property' as const, name: 'value' }],
                artifact: 'field.STRING' as const,
            },
        ],
    };
    readonly insideDefinition = {
        ...this.definition,
        id: 'inside-form-definition',
        fields: [
            ...this.definition.fields,
            {
                id: 'flag',
                path: [{ kind: 'property' as const, name: 'flag' }],
                artifact: 'field.BOOLEAN' as const,
            },
        ],
    };
    // Keep the select probe independent of the two-field wrapping fixture.
    readonly insideEnumDefinition = {
        id: 'inside-enum-definition',
        label: 'Choice',
        fields: [
            {
                id: 'choice',
                path: [{ kind: 'property' as const, name: 'choice' }],
                artifact: 'field.ENUM' as const,
            },
        ],
    };
    readonly insideEnumContext = {
        id: 'inside-form-choice',
        label: 'Choice',
        value: 'A',
        choices: ['A', 'B'],
    };
    readonly insideBooleanContext = { ...this.booleanContext, id: 'inside-form-boolean' };
    readonly insideFormContext = { ...this.context, id: 'inside-form-value' };
    readonly contexts = { text: { ...this.context, id: 'form-token' } };
    readonly layout = {
        actions: [],
        tabs: [
            {
                id: 'first',
                label: 'First',
                actions: [],
                sections: [
                    {
                        id: 'section',
                        label: 'Section',
                        collapsible: false,
                        initiallyCollapsed: false,
                        actions: [],
                        groups: [
                            {
                                id: 'group',
                                label: 'Group',
                                fields: [this.definition.fields[0]!.path],
                            },
                        ],
                    },
                ],
            },
            { id: 'second', label: 'Second', actions: [], sections: [] },
        ],
    };
    readonly list = {
        id: 'token-list',
        label: 'Token list',
        columns: [{ id: 'text', label: 'Value', field: 'text' }],
        rows: [{ key: 'one', label: 'One', values: { text: 'Exact' } }],
    };
    readonly detail: DetailGridContext = {
        ...this.list,
        id: 'token-detail',
        path: [{ kind: 'property' as const, name: 'value' }],
        columns: [{ ...this.list.columns[0]!, artifact: 'field.STRING' }],
        ordered: false,
        readOnly: false,
        allowAdd: false,
        allowRemove: false,
        allowReorder: false,
    };
}
