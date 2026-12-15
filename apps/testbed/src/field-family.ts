/** Installed APF probe for the optional, value-free frame specialization. */
import { Component, Directive, computed, inject, input, signal, viewChild } from '@angular/core';
import { LocalFieldFramesProbe } from './local-field-frames';
import {
    PasswordField,
    ChoiceSelector,
    AurEditorPresentationOutlet,
    AurEditorValuePresentation,
    type EditorPresentation,
    type EditorRole,
    type EditorSurfaceIdentity,
    createEditorBindingIdentity,
    createEditorSurfaceIdentity,
    type ChoiceSelectorContext,
    type EditorPresentationContext,
    type EditorSurface,
    type FieldValue,
    SemanticField,
    ThemeScope,
    ThemePanelOutlet,
    FormComposition,
    ListGrid,
    DetailGrid,
    type FormDefinition,
    type FormFieldContexts,
    type ListGridContext,
    type DetailGridContext,
    providePresentationFamilies,
    ThemeService,
    type FieldRendererContext,
    type EditingInput,
    type FormFieldEdit,
    type FormFieldDefinition,
    type FormFieldChange,
    type ThemeDefinition,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-family-frame',
    template: '<section><ng-content /></section>',
    styles: [
        ':host{display:block;min-width:0}section{border:2px solid currentColor;padding:.25rem}',
    ],
})
class FamilyFrame {}
@Component({
    selector: 'qa-type-frame',
    template: '<article><ng-content /></article>',
    styles: [
        ':host{display:block;min-width:0}article{border:2px dashed currentColor;padding:.25rem}',
    ],
})
class TypeFrame {}
@Component({
    selector: 'qa-instance-frame',
    template: '<aside><ng-content /></aside>',
    styles: [
        ':host{display:block;min-width:0}aside{border:3px double currentColor;padding:.25rem}',
    ],
})
class InstanceFrame {}

const editorTemplate = '<aur-editor-value-presentation [context]="context()" />';

@Component({
    selector: 'qa-common-editor',
    imports: [AurEditorValuePresentation],
    template: editorTemplate,
})
class CommonEditor implements EditorPresentation {
    readonly context = input.required<EditorPresentationContext>();
    private readonly value = viewChild.required(AurEditorValuePresentation);
    focus(role: EditorRole): boolean {
        return this.value().focus(role);
    }
    activeRole(): EditorRole | undefined {
        return this.value().activeRole();
    }
    reconcile(surface: EditorSurfaceIdentity): void {
        this.value().reconcile(surface);
    }
}
@Component({
    selector: 'qa-type-editor',
    imports: [AurEditorValuePresentation],
    template: editorTemplate,
})
class TypeEditor extends CommonEditor {}
@Component({
    selector: 'qa-instance-editor',
    imports: [AurEditorValuePresentation],
    template: editorTemplate,
})
class InstanceEditor extends CommonEditor {}

@Directive({
    selector: '[qaLocalEditor]',
    providers: [
        providePresentationFamilies({ editor: { instances: { local_editor: InstanceEditor } } }),
    ],
})
class LocalEditorScope {}

export const FIELD_FAMILY_THEMES: readonly ThemeDefinition[] = [
    { id: 'family-frame', cssClass: 'theme-default', fieldFrame: { common: FamilyFrame } },
    {
        id: 'typed-editor-family',
        cssClass: 'theme-default',
        presentationFamilies: {
            fieldFrame: { common: FamilyFrame },
            editor: {
                common: CommonEditor,
                types: { 'field.INTEGER': TypeEditor, 'choice-selector': TypeEditor },
                instances: {
                    customer_name: InstanceEditor,
                    multi_left: InstanceEditor,
                    multi_group: InstanceEditor,
                },
            },
        },
    },
    {
        id: 'specific-frame',
        cssClass: 'theme-default',
        fieldFrame: {
            common: FamilyFrame,
            types: {
                'field.PASSWORD': TypeFrame,
                'field.INTEGER': TypeFrame,
                'choice-selector': TypeFrame,
            },
            instances: {
                customer_name: InstanceFrame,
                direct_editor: InstanceFrame,
                nested_selector: InstanceFrame,
                multi_left: InstanceFrame,
                multi_group: InstanceFrame,
            },
        },
    },
    {
        id: 'type-frame',
        cssClass: 'theme-default',
        fieldFrame: { types: { 'field.PASSWORD': TypeFrame } },
    },
    {
        id: 'shared-slots',
        cssClass: 'theme-default',
        presentationFamilies: {
            fieldFrame: { common: FamilyFrame },
            panel: { common: TypeFrame, instances: { customer_name: InstanceFrame } },
        },
    },
    {
        id: 'surface-family',
        cssClass: 'theme-default',
        presentationFamilies: {
            surface: {
                common: FamilyFrame,
                types: { listGrid: TypeFrame },
                instances: { special_list: InstanceFrame },
            },
        },
    },
    {
        id: 'panel-only',
        cssClass: 'theme-default',
        presentationFamilies: { panel: { common: FamilyFrame } },
    },
];

@Component({
    selector: 'qa-direct-family-fields',
    imports: [ChoiceSelector, SemanticField, AurEditorPresentationOutlet],
    template: `<section data-testid="direct-family-fields">
        <aur-choice-selector
            [context]="directChoice()"
            (valueChange)="select($event)"
            (pageChange)="pages.update(increment)"
        />
        <aur-field
            [field]="nestedDefinition"
            [context]="nestedChoice()"
            (fieldChange)="selectNested($event.value)"
        />
        <aur-editor-presentation-outlet [context]="directEditor()" />
        <aur-editor-presentation-outlet
            [context]="multipleEditor"
            [frameId]="explicitIdentity() ? 'multi_group' : undefined"
        />
        <button type="button" (click)="explicitIdentity.set(!explicitIdentity())">
            Toggle composite identity
        </button>
        <output data-testid="direct-choice-events">{{ choiceEvents() }}</output>
        <output data-testid="nested-choice-events">{{ nestedEvents() }}</output>
        <output data-testid="direct-editor-events">{{ editorEvents() }}</output>
        <output data-testid="direct-page-events">{{ pages() }}</output>
    </section>`,
})
class DirectFamilyFields {
    readonly increment = (count: number) => count + 1;
    readonly choiceEvents = signal(0);
    readonly nestedEvents = signal(0);
    readonly editorEvents = signal(0);
    readonly pages = signal(0);
    readonly explicitIdentity = signal(false);
    private readonly choiceValue = signal<FieldValue>('one');
    private readonly nestedValue = signal<FieldValue>('one');
    private readonly editorValue = signal('initial');
    private readonly binding = createEditorBindingIdentity();
    private readonly surface = createEditorSurfaceIdentity();
    private readonly choices = {
        options: [
            { value: 'one', label: 'One' },
            { value: '9007199254740993', label: 'Exact' },
        ],
        previous: false,
        next: true,
    };
    readonly directChoice = computed<ChoiceSelectorContext>(() => ({
        id: 'direct_selector',
        label: 'Direct choice',
        value: this.choiceValue(),
        selector: this.choices,
    }));
    readonly nestedChoice = computed<ChoiceSelectorContext>(() => ({
        id: 'nested_selector',
        label: 'Nested choice',
        value: this.nestedValue(),
        selector: this.choices,
    }));
    readonly nestedDefinition: FormFieldDefinition = {
        id: 'nested_selector',
        artifact: 'field.STRING',
        path: [{ kind: 'property', name: 'nested_selector' }],
    };
    readonly directEditor = computed<EditorPresentationContext>(() => ({
        key: 'field.STRING',
        channel: 'lossless',
        binding: this.binding,
        surfaces: [
            {
                kind: 'text',
                role: 'value',
                identity: this.surface,
                access: this.access('direct_editor', 'Direct editor'),
                text: this.editorValue(),
                multiline: false,
            },
        ],
        observe: (observation) => {
            if (observation.kind !== 'text') return { admitted: false, reconcile: 'surface' };
            this.editorValue.set(observation.text);
            this.editorEvents.update(this.increment);
            return { admitted: true, reconcile: 'none' };
        },
    }));
    readonly multipleEditor: EditorPresentationContext = {
        key: 'field.STRING',
        channel: 'lossless',
        binding: createEditorBindingIdentity(),
        surfaces: ['left', 'right'].map((side): EditorSurface => ({
            kind: 'text',
            role: 'value',
            identity: createEditorSurfaceIdentity(),
            access: this.access('multi_' + side, 'Composite ' + side),
            text: side,
            multiline: false,
        })),
        observe: () => ({ admitted: false, reconcile: 'surface' }),
    };
    private access(id: string, label: string) {
        return { id, label, describedBy: [], invalid: false, disabled: false, readOnly: false };
    }
    select(value: FieldValue): void {
        this.choiceValue.set(value);
        this.choiceEvents.update(this.increment);
    }
    selectNested(value: FieldValue): void {
        this.nestedValue.set(value);
        this.nestedEvents.update(this.increment);
    }
}

@Component({
    selector: 'qa-local-panel',
    imports: [ThemePanelOutlet, SemanticField],
    providers: [providePresentationFamilies({ panel: { common: TypeFrame } })],
    template: `<section data-testid="local-panel">
        <aur-theme-panel presentationId="customer_name">
            <aur-field [field]="field" [context]="context" />
        </aur-theme-panel>
    </section>`,
})
class LocalPanelProbe {
    readonly field: FormFieldDefinition = {
        id: 'panel_local',
        artifact: 'field.STRING',
        path: [{ kind: 'property', name: 'panel_local' }],
    };
    readonly context: FieldRendererContext = {
        id: 'panel_local',
        label: 'Local panel field',
        value: 'local',
    };
}

@Component({
    selector: 'qa-surface-family',
    imports: [FormComposition, ListGrid, DetailGrid, ThemePanelOutlet],
    template: `<section data-testid="surface-family">
        <aur-theme-panel data-testid="surface-panel">Panel surface content</aur-theme-panel>
        <aur-form
            data-testid="surface-form"
            [definition]="definition"
            [contexts]="contexts()"
            (fieldChange)="change($event)"
        />
        <aur-list-grid data-testid="surface-list" [context]="list" />
        <aur-list-grid data-testid="surface-special" [context]="special" />
        <aur-detail-grid data-testid="surface-detail" [context]="detail" />
        <output data-testid="surface-events">{{ events() }}</output>
    </section>`,
})
class SurfaceFamilyProbe {
    readonly events = signal(0);
    private readonly value = signal<FieldValue>('initial surface');
    readonly definition: FormDefinition = {
        id: 'surface-form',
        label: 'Surface form',
        fields: [
            { id: 'draft', path: [{ kind: 'property', name: 'draft' }], artifact: 'field.STRING' },
        ],
    };
    readonly contexts = computed<FormFieldContexts>(() => ({
        draft: { id: 'surface_draft', label: 'Surface draft', value: this.value() },
    }));
    readonly list: ListGridContext = {
        id: 'ordinary_list',
        label: 'Ordinary surface list',
        columns: [{ id: 'name', field: 'name', label: 'Name' }],
        rows: [{ key: 'one', label: 'One', values: { name: 'List content' } }],
    };
    readonly special: ListGridContext = {
        ...this.list,
        id: 'special_list',
        label: 'Special surface list',
    };
    readonly detail: DetailGridContext = {
        id: 'surface_detail',
        label: 'Surface detail grid',
        path: [{ kind: 'property', name: 'items' }],
        columns: [{ id: 'name', field: 'name', label: 'Detail name', artifact: 'field.STRING' }],
        rows: [{ key: 'one', label: 'One', values: { name: 'Detail content' } }],
        ordered: false,
        readOnly: false,
        allowAdd: false,
        allowRemove: false,
        allowReorder: false,
    };
    change(event: FormFieldChange): void {
        this.value.set(event.value);
        this.events.update((count) => count + 1);
    }
}

const entries = [
    ['customer_name', 'field.STRING', 'initial'],
    ['other_name', 'field.STRING', 'second'],
    ['integer', 'field.INTEGER', '9223372036854775807'],
    ['decimal', 'field.DECIMAL', '123.4500'],
    ['flag', 'field.BOOLEAN', false],
    ['text', 'field.TEXT', 'text'],
    ['uuid', 'field.UUID', '550e8400-e29b-41d4-a716-446655440000'],
    ['date', 'field.DATE', '2026-12-14'],
    ['time', 'field.TIME', '12:34:56'],
    ['datetime', 'field.DATETIME', '2026-12-14T12:34:56Z'],
    ['enum', 'field.ENUM', 'one'],
    ['binary', 'field.BINARY', 'Zm9v'],
] as const;

@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeScope,
        SemanticField,
        PasswordField,
        LocalFieldFramesProbe,
        DirectFamilyFields,
        ThemePanelOutlet,
        LocalPanelProbe,
        SurfaceFamilyProbe,
        LocalEditorScope,
    ],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <button type="button" (click)="extra.set(true)">Add field</button>
        <button type="button" (click)="locked.set(!locked())">Toggle read only</button>
        <section data-testid="family-fields">
            @for (item of fields(); track item.field.id) {
                <aur-field
                    [field]="item.field"
                    [context]="item.context"
                    [readOnly]="locked()"
                    (fieldChange)="change($event)"
                    (fieldEdit)="edit($event)"
                />
            }
            <aur-password-field #password inputId="secret" label="Secret" />
        </section>
        @if (editorProbe) {
            <section qaLocalEditor data-testid="local-editor">
                <aur-field [field]="fields()[0].field" [context]="localEditorContext" />
            </section>
        }
        <qa-local-fields />
        <qa-direct-family-fields />
        <section data-testid="shared-panel">
            <aur-theme-panel presentationId="customer_name">
                <label for="panel-draft">Panel draft</label>
                <input id="panel-draft" value="initial panel" />
            </aur-theme-panel>
            <aur-theme-panel>
                <span>Anonymous panel content</span>
            </aur-theme-panel>
        </section>
        <qa-local-panel />
        @if (surfaceProbe) {
            <qa-surface-family />
        }
        <output data-testid="family-events">{{ changes() }}</output>
        <output data-testid="family-edits">{{ edits() }}</output>
        <button type="button" (click)="consume(password)">Consume</button>
        <output data-testid="secret-result">{{ result() }}</output>
    </aur-theme-scope>`,
})
export class FieldFamilyTestbed {
    readonly surfaceProbe = new URLSearchParams(location.search).has('surface-family');
    readonly theme = inject(ThemeService);
    readonly editorProbe = new URLSearchParams(location.search).has('editor-family');
    readonly themes = [
        'default',
        ...FIELD_FAMILY_THEMES.filter(
            (theme) => this.editorProbe || theme.id !== 'typed-editor-family',
        ).map((theme) => theme.id),
    ];
    readonly localEditorContext: FieldRendererContext = {
        id: 'local_editor',
        label: 'Local editor',
        value: 'local',
    };
    readonly changes = signal(0);
    readonly edits = signal(0);
    private readonly integerInput = signal<EditingInput>({
        kind: 'value',
        value: '9223372036854775807',
    });
    readonly extra = signal(false);
    readonly locked = signal(false);
    readonly result = signal('none');
    private readonly values = signal<Record<string, FieldRendererContext['value']>>(
        Object.fromEntries(entries.map(([id, , value]) => [id, value])),
    );
    readonly fields = computed(() => {
        const definitions = this.extra()
            ? [...entries, ['new_field', 'field.STRING', 'new'] as const]
            : entries;
        return definitions.map(([id, artifact, initial]) => ({
            field: {
                id,
                artifact,
                path: [{ kind: 'property', name: id }],
            } satisfies FormFieldDefinition,
            context: {
                id,
                label: id,
                value: Object.hasOwn(this.values(), id) ? this.values()[id]! : initial,
                ...(artifact === 'field.ENUM' ? { choices: ['one', 'two'] } : {}),
                ...(id === 'integer' ? { documentInput: this.integerInput() } : {}),
            } satisfies FieldRendererContext,
        }));
    });
    change(event: FormFieldChange): void {
        this.values.update((current) => ({ ...current, [event.id]: event.value }));
        this.changes.update((count) => count + 1);
    }
    edit(event: FormFieldEdit): void {
        if (event.id !== 'integer') throw new Error('Unexpected lossless field edit');
        this.integerInput.set(event.input);
        this.edits.update((count) => count + 1);
    }
    consume(field: PasswordField): void {
        this.result.set(field.takeValue() === '  synthetic-secret  ' ? 'exact' : 'unexpected');
    }
}
