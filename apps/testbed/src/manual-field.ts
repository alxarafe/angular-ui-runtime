/** Installed APF probe for a standalone field, without a form catalogue or layout. */
import { Component, computed, inject, signal } from '@angular/core';
import {
    SemanticField,
    ThemePanelOutlet,
    ThemeService,
    type EditingInput,
    type FieldRendererContext,
    type FieldValue,
    type FormFieldDefinition,
    type FormFieldChange,
    type FormFieldEdit,
} from '@alxarafe/aur';
import { ratingRequest } from './rating-configuration';

@Component({
    selector: 'qa-testbed',
    imports: [SemanticField, ThemePanelOutlet],
    template: `<div [class]="theme.current().cssClass">
        <h1>Manual semantic fields</h1>
        <button (click)="locked.update(toggle)">Toggle read only</button>
        <button (click)="excluded.update(toggle)">Toggle exclusion</button>
        <button (click)="exactField.focus()">Focus document field</button>
        <aur-field
            [field]="scalarField()"
            [context]="scalarContext()"
            [readOnly]="locked()"
            (fieldChange)="change($event)"
            (fieldEdit)="unexpected.update(increment)"
        />
        <aur-field
            #exactField
            [field]="documentField"
            [context]="documentContext()"
            [readOnly]="locked()"
            (fieldEdit)="edit($event)"
            (fieldChange)="unexpected.update(increment)"
        />
        @if (optionalControls) {
            <section aria-label="Manual optional controls">
                @for (id of optionalThemes; track id) {
                    <button type="button" (click)="theme.activate(id)">{{ id }}</button>
                }
                <button type="button" (click)="optionalDisabled.update(toggle)">
                    Toggle optional disabled
                </button>
                <aur-field
                    [field]="ratingField()"
                    [context]="ratingContext()"
                    [readOnly]="locked()"
                    (fieldChange)="changeRating($event)"
                    (fieldEdit)="unexpected.update(increment)"
                />
                <aur-field
                    [field]="exactRatingField()"
                    [context]="exactRatingContext()"
                    [readOnly]="locked()"
                    (fieldEdit)="editRating($event)"
                    (fieldChange)="unexpected.update(increment)"
                />
                <output data-testid="manual-rating-events">{{ encode(ratingEvents()) }}</output>
                <output data-testid="manual-exact-rating-events">{{
                    encode(exactRatingEvents())
                }}</output>
            </section>
        }
        <button
            type="button"
            [attr.aria-expanded]="settingsOpen()"
            aria-controls="manual-settings"
            (click)="settingsOpen.update(toggle)"
        >
            Settings
        </button>
        <section id="manual-settings" aria-label="Settings" [hidden]="!settingsOpen()">
            <aur-theme-panel presentationId="manual-settings">
                <aur-field
                    [field]="themeField"
                    [context]="themeContext()"
                    (fieldChange)="changeSetting($event)"
                    (fieldEdit)="unexpected.update(increment)"
                    (fieldPage)="unexpected.update(increment)"
                />
                <aur-field
                    [field]="debugField"
                    [context]="debugContext()"
                    (fieldChange)="changeSetting($event)"
                    (fieldEdit)="unexpected.update(increment)"
                />
            </aur-theme-panel>
        </section>
        <output data-testid="settings-count">{{ settingsCount() }}</output>
        <output data-testid="scalar-event">{{ scalarEvent() }}</output>
        <output data-testid="document-event">{{ documentEvent() }}</output>
        <output data-testid="manual-counts">{{ counts() }}</output>
    </div>`,
})
export class ManualFieldTestbed {
    readonly theme = inject(ThemeService);
    readonly optionalControls = new URLSearchParams(location.search).has('optional-controls');
    readonly optionalThemes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly optionalDisabled = signal(false);
    readonly encode = JSON.stringify;
    readonly ratingValue = signal<FieldValue>('3');
    readonly exactRating = signal<EditingInput>({ kind: 'value', value: '9223372036854775808' });
    readonly ratingEvents = signal<readonly FormFieldChange[]>([]);
    readonly exactRatingEvents = signal<readonly FormFieldEdit[]>([]);
    readonly ratingField = computed<FormFieldDefinition>(() => ({
        id: 'rating',
        path: [{ kind: 'property', name: 'rating' }],
        kind: 'control',
        controlId: 'rating',
        excluded: this.excluded(),
    }));
    readonly exactRatingField = computed<FormFieldDefinition>(() => ({
        id: 'exact-rating',
        path: [{ kind: 'property', name: 'exact-rating' }],
        kind: 'control',
        controlId: 'rating',
        excluded: this.excluded(),
    }));
    private readonly ratingRequest = ratingRequest({
        minimum: '0',
        maximum: '5',
        step: '1',
        stars: 5,
        nullable: true,
    });
    private readonly exactRequest = ratingRequest({
        minimum: '9223372036854775807',
        maximum: '9223372036854775817',
        step: '1',
        stars: 5,
        nullable: true,
    });
    readonly ratingContext = computed<FieldRendererContext>(() => ({
        id: 'manual-rating',
        label: 'Manual rating',
        value: this.ratingValue(),
        control: this.ratingRequest,
        disabled: this.optionalDisabled(),
    }));
    readonly exactRatingContext = computed<FieldRendererContext>(() => {
        const input = this.exactRating();
        return {
            id: 'manual-exact-rating',
            label: 'Manual exact rating',
            value: input.kind === 'value' ? input.value : input.kind === 'raw' ? input.text : '',
            documentInput: input,
            control: this.exactRequest,
            disabled: this.optionalDisabled(),
        };
    });
    changeRating(event: FormFieldChange): void {
        this.ratingValue.set(event.value);
        this.ratingEvents.update((events) => [...events, event]);
    }
    editRating(event: FormFieldEdit): void {
        this.exactRating.set(event.input);
        this.exactRatingEvents.update((events) => [...events, event]);
    }
    readonly settingsOpen = signal(false);
    readonly settingsCount = signal(0);
    readonly debug = signal(false);
    readonly themeField: FormFieldDefinition = {
        id: 'theme',
        path: [{ kind: 'property', name: 'theme' }],
        artifact: 'field.ENUM',
    };
    readonly debugField: FormFieldDefinition = {
        id: 'debug',
        path: [{ kind: 'property', name: 'debug' }],
        artifact: 'field.BOOLEAN',
    };
    readonly themeContext = computed<FieldRendererContext>(() => ({
        id: 'manual-setting-theme',
        label: 'Visual theme',
        value: this.theme.current().id,
        selector: {
            options: [
                { value: 'default', label: 'Default' },
                { value: 'alternative', label: 'Alternative' },
                { value: 'cyberpunk', label: 'Cyberpunk' },
                { value: 'vintage', label: 'HAL NR/1' },
                { value: 'high-contrast', label: 'High Contrast' },
            ],
            previous: false,
            next: false,
        },
        clearAction: 'none',
    }));
    readonly debugContext = computed<FieldRendererContext>(() => ({
        id: 'manual-setting-debug',
        label: 'Debug mode',
        value: this.debug(),
    }));
    changeSetting(event: FormFieldChange): void {
        if (event.id === 'theme' && typeof event.value === 'string') {
            if (!this.themeContext().selector!.options.some(({ value }) => value === event.value))
                return;
            if (this.theme.activate(event.value)) this.settingsCount.update(this.increment);
        } else if (event.id === 'debug' && typeof event.value === 'boolean') {
            this.debug.set(event.value);
            this.settingsCount.update(this.increment);
        }
    }
    readonly locked = signal(false);
    readonly excluded = signal(false);
    readonly toggle = (value: boolean) => !value;
    readonly increment = (value: number) => value + 1;
    readonly scalar = signal<FieldValue>('001');
    readonly document = signal<EditingInput>({ kind: 'value', value: 'initial' });
    readonly scalarCount = signal(0);
    readonly documentCount = signal(0);
    readonly unexpected = signal(0);
    readonly scalarEvent = signal('');
    readonly documentEvent = signal('');
    readonly counts = computed(() =>
        JSON.stringify([this.scalarCount(), this.documentCount(), this.unexpected()]),
    );
    readonly scalarField = computed<FormFieldDefinition>(() => ({
        id: 'scalar',
        path: [{ kind: 'property', name: 'scalar' }],
        artifact: 'field.STRING',
        excluded: this.excluded(),
    }));
    readonly documentField: FormFieldDefinition = {
        id: 'document',
        path: [{ kind: 'property', name: 'document' }],
        artifact: 'field.STRING',
    };
    readonly scalarContext = computed<FieldRendererContext>(() => ({
        id: 'manual-scalar',
        label: 'Scalar value',
        help: 'Application-owned value',
        value: this.scalar(),
    }));
    readonly documentContext = computed<FieldRendererContext>(() => ({
        id: 'manual-document',
        label: 'Document value',
        value: null,
        documentInput: this.document(),
    }));
    change(event: FormFieldChange): void {
        this.scalar.set(event.value);
        this.scalarEvent.set(JSON.stringify(event));
        this.scalarCount.update(this.increment);
    }
    edit(event: FormFieldEdit): void {
        this.document.set(event.input);
        this.documentEvent.set(JSON.stringify(event));
        this.documentCount.update(this.increment);
    }
}
