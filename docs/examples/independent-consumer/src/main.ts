import { Component, computed, inject, input, output, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
    AurI18n, ThemeScope, ThemeService, FormComposition, FormSlot, SemanticField,
    PasswordField, DocumentSession, createDocumentState, bindDocumentEditor,
    applyDocumentFieldIntent, createEditorBindingIdentity, provideAur,
    type DocumentBindingOptions, type DocumentObject, type FormDefinition,
    type FormLayout, type FormFieldDefinition, type FieldRendererContext,
    type FormFieldChange, type FormFieldEdit, type FieldValue,
    type OptionalControlDefinition, type ThemeDefinition, type EditingInput,
} from '@alxarafe/aur';
import { ALTERNATIVE_THEME } from '@alxarafe/ui-theme-alternative';
import { CYBERPUNK_THEME } from '@alxarafe/ui-theme-cyberpunk';
import { VINTAGE_THEME } from '@alxarafe/ui-theme-vintage';
import { HIGH_CONTRAST_THEME } from '@alxarafe/ui-theme-high-contrast';

const path = (name: string) => [{ kind: 'property' as const, name }];
const textField = (id: string): FormFieldDefinition => ({ id, path: path(id), artifact: 'field.STRING' });
const domain = { semantic: 'consumer-priority', values: ['1', '2', '3'] } as const;
// Application-specific extension, not an override of any official theme.
@Component({
    template: `<label [for]="context().id">{{ context().label }}</label>
        <select [id]="context().id" [value]="context().value ?? ''"
            [disabled]="context().disabled || context().readOnly" (change)="choose($event)">
            @for (value of values; track value) { <option [value]="value">{{ value }}</option> }
        </select>`,
})
class PriorityRenderer {
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    readonly values = domain.values;
    choose(event: Event): void {
        const value = (event.target as HTMLSelectElement).value;
        if (!this.context().disabled && !this.context().readOnly && this.values.some(v => v === value)) {
            this.valueChange.emit(value);
        }
    }
}
const controls: readonly OptionalControlDefinition[] = [{ id: 'priority', domain }];
const consumerTheme: ThemeDefinition = {
    id: 'consumer-priority', cssClass: 'theme-default',
    controls: { priority: { component: PriorityRenderer, domain } },
};
const officialThemes = [ALTERNATIVE_THEME, CYBERPUNK_THEME, VINTAGE_THEME, HIGH_CONTRAST_THEME];

@Component({
    selector: 'consumer-app',
    imports: [ThemeScope, FormComposition, FormSlot, SemanticField, PasswordField],
    template: `<aur-theme-scope>
      <main class="consumer-page">
        @if (optionalPage) {
            <h1>Application priority control</h1>
            <aur-field [field]="priorityField" [context]="priorityContext()" (fieldChange)="priority.set($event.value)" />
            <button type="button" (click)="locked.set(!locked())">Toggle permissions</button>
            <output class="consumer-status" data-testid="priority">{{ priority() }}</output>
        } @else {
          <h1>Independent consumer</h1>
          <nav class="consumer-nav" aria-label="Pages">
            @for (id of pages; track id) { <button type="button" (click)="page.set(id)">{{ id }}</button> }
          </nav>
          <section aria-label="Settings" class="consumer-nav">
            <aur-field [field]="themeField" [context]="themeContext()" (fieldChange)="setTheme($event)" />
            <button type="button" (click)="i18n.setLanguage('es')">Spanish messages</button>
            <button type="button" (click)="i18n.setLocale('es-ES')">Spanish locale</button>
            <button type="button" (click)="i18n.setLanguage('en')">English messages</button>
            <output class="consumer-status" data-testid="settings">{{ encode([theme.current().id, i18n.language(), i18n.locale()]) }}</output>
          </section>
          <section aria-label="Automatic page" [hidden]="page() !== 'Automatic'">
            <aur-form [definition]="automaticDefinition" [contexts]="automaticContexts()" (fieldChange)="name.set($event.value)" />
            <output class="consumer-status" data-testid="automatic-value">{{ encode(name()) }}</output>
          </section>
          <section aria-label="Mixed page" [hidden]="page() !== 'Mixed'">
            <button type="button" (click)="locked.set(!locked())">Toggle permissions</button>
            <aur-form [definition]="definition" [layout]="layout" [contexts]="binding().contexts"
                [editingIdentity]="binding().editingIdentity" [readOnly]="locked()"
                (fieldChange)="edit($event)" (fieldEdit)="edit($event)" (actionSelected)="save($event)">
              <ng-template aurFormSlot="extension" let-readOnly="readOnly">
                <aur-field [field]="noteField" [context]="noteContext()" [readOnly]="readOnly" (fieldChange)="note.set($event.value)" />
              </ng-template>
            </aur-form>
            <output class="consumer-status" data-testid="document">{{ encode(session.state.current) }}</output>
            <output class="consumer-status" data-testid="save-result">{{ saveResult() }}</output>
            <output class="consumer-status" data-testid="slot-value">{{ encode(note()) }}</output>
          </section>
          <section aria-label="Manual page" [hidden]="page() !== 'Manual'">
            <aur-field [field]="manualField" [context]="manualContext()" (fieldEdit)="manual.set($event.input)" />
            <output class="consumer-status" data-testid="manual-value">{{ encode(manual()) }}</output>
            <form (submit)="consume($event, password)">
              <aur-password-field #password inputId="manual-password" label="Password" [required]="true" autocomplete="current-password" />
              <button type="submit">Consume password</button>
              <button type="button" (click)="password.clear()">Cancel password</button>
            </form>
            <output class="consumer-status" data-testid="consumed">{{ consumed() }}</output>
          </section>
        }
      </main>
    </aur-theme-scope>`,
})
class ConsumerApp {
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    readonly encode = JSON.stringify;
    readonly pages = ['Automatic', 'Mixed', 'Manual'] as const;
    readonly page = signal<(typeof this.pages)[number]>('Automatic');
    readonly optionalPage = new URLSearchParams(location.search).has('optional');
    readonly locked = signal(false);
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly themeField: FormFieldDefinition = { id: 'theme', path: path('theme'), artifact: 'field.ENUM' };
    readonly themeContext = computed<FieldRendererContext>(() => ({
        id: 'settings-theme', label: 'Visual theme', value: this.theme.current().id,
        selector: { options: this.themes.map(id => ({ value: id, label: id })), previous: false, next: false },
        clearAction: 'none',
    }));
    setTheme(event: FormFieldChange): void {
        if (typeof event.value === 'string' && this.themes.includes(event.value)) this.theme.activate(event.value);
    }
    readonly name = signal<FieldValue>('Initial name');
    readonly automaticDefinition: FormDefinition = { id: 'automatic', label: 'Automatic form', fields: [textField('name')] };
    readonly automaticContexts = computed(() => ({ name: { id: 'auto-name', label: 'Customer name', value: this.name() } }));
    readonly note = signal<FieldValue>('Initial note');
    readonly noteField = textField('note');
    readonly noteContext = computed<FieldRendererContext>(() => ({ id: 'slot-note', label: 'Application note', value: this.note() }));
    readonly manual = signal<EditingInput>({ kind: 'raw', text: 'initial draft' });
    readonly manualField = textField('manual');
    readonly manualIdentity = createEditorBindingIdentity();
    readonly manualContext = computed<FieldRendererContext>(() => ({ id: 'manual-draft', label: 'Manual draft', value: null, documentInput: this.manual(), editingIdentity: this.manualIdentity }));
    readonly consumed = signal(0);
    consume(event: Event, password: PasswordField): void {
        event.preventDefault();
        const credential = password.takeValue();
        if (credential !== undefined && credential !== '') this.consumed.update(n => n + 1);
    }
    readonly priority = signal<FieldValue>('1');
    readonly priorityField: FormFieldDefinition = { id: 'priority', path: path('priority'), kind: 'control', controlId: 'priority' };
    readonly priorityContext = computed<FieldRendererContext>(() => ({ id: 'priority', label: 'Priority', value: this.priority(), readOnly: this.locked(), control: { domain } }));
    readonly definition: FormDefinition = {
        id: 'order', label: 'Order', fields: [{ id: 'quantity', path: path('quantity'), artifact: 'field.INTEGER' }],
        actions: [{ id: 'save', label: 'Save order', enabled: true }],
    };
    readonly layout: FormLayout = { actions: [{ id: 'save' }], tabs: [{ id: 'order', label: 'Order', actions: [], sections: [{ id: 'main', label: 'Details', collapsible: false, initiallyCollapsed: false, actions: [], groups: [{ id: 'values', fields: [path('quantity')], slots: [{ id: 'extension' }] }] }] }] };
    readonly initial: DocumentObject = { kind: 'object', properties: { quantity: { kind: 'field', equality: { type: 'INTEGER' }, input: { kind: 'value', value: '9007199254740993' } } } };
    readonly session = new DocumentSession(createDocumentState(this.initial));
    readonly options: DocumentBindingOptions = {
        definition: this.definition,
        plan: { kind: 'object', properties: { quantity: { kind: 'field', definition: { type: 'INTEGER', required: true, nullable: false } } } },
        fields: { quantity: { id: 'order-quantity', label: 'Exact quantity' } }, collections: {},
    };
    readonly revision = signal(0);
    readonly binding = computed(() => { this.revision(); return bindDocumentEditor(this.session, this.options); });
    readonly saveResult = signal('idle');
    edit(event: FormFieldChange | FormFieldEdit): void {
        applyDocumentFieldIntent(this.session, event);
        this.revision.update(n => n + 1);
    }
    save(id: string): void {
        if (id !== 'save' || this.locked() || this.session.locked) return;
        const result = this.session.submit(this.options.plan);
        if (result.kind === 'blocked') this.saveResult.set('blocked');
        else {
            // Synthetic authoritative adapter. A real consumer awaits server validation and readback.
            const accepted = this.session.resolve(result.submission, { kind: 'accepted', document: result.submission.document });
            this.saveResult.set(accepted && !this.session.locked ? 'accepted' : 'failed');
        }
        this.revision.update(n => n + 1);
    }
    constructor() {
        this.i18n.setLanguage('en');
        this.i18n.setLocale('en-GB');
        if (this.optionalPage) this.theme.activate(consumerTheme.id);
    }
}
bootstrapApplication(ConsumerApp, { providers: [provideAur({ themes: [...officialThemes, consumerTheme], controls })] });
