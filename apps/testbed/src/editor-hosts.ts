/** Installed-APF QA for runtime-owned document projections and theme replacement. */
import {
    Component,
    DestroyRef,
    computed,
    inject,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import {
    AurEditorValuePresentation,
    FormComposition,
    ThemeService,
    createEditorBindingIdentity,
    type EditorPresentation,
    type EditorPresentationContext,
    type EditorRole,
    type EditorSurfaceIdentity,
    type EditingInput,
    type FormDefinition,
    type FormFieldEdit,
    type FieldRendererContext,
    type FieldValue,
    type FormFieldChange,
    type FieldArtifact,
    EDITOR_KEYS,
} from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

const modes = [
    'boolean',
    'string',
    'text',
    'integer',
    'decimal',
    'uuid',
    'date',
    'time',
    'datetime',
    'enum',
    'binary',
    'selector',
    'optional',
] as const;
type HostMode = (typeof modes)[number];
const requestedMode = new URLSearchParams(location.search).get('field');
const initialMode: HostMode = modes.find((mode) => mode === requestedMode) ?? 'integer';
const scalarMode = new URLSearchParams(location.search).has('scalar');
let capturedPage: (() => unknown) | undefined;
let delegated: { emit(): void; alive(): boolean } | undefined;
@Component({
    template: `<label [for]="context().id">{{ context().label }}</label>
        <select [id]="context().id" [value]="context().value ?? ''" (change)="choose($event)">
            <option value="" disabled>Choose</option>
            @for (choice of context().choices ?? []; track choice) {
                <option [value]="choice">{{ choice }}</option>
            }
        </select>
        <button (click)="capture()">Capture delegated output</button>`,
})
class HostScalarRenderer {
    readonly synchronousEdits = true;
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    private destroyed = false;
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.destroyed = true;
        });
    }
    choose(event: Event): void {
        this.valueChange.emit((event.target as HTMLSelectElement).value);
    }
    capture(): void {
        delegated = { emit: () => this.valueChange.emit('02'), alive: () => !this.destroyed };
    }
}
let replay: (() => unknown) | undefined;
@Component({
    imports: [AurEditorValuePresentation],
    template: `<section
        data-testid="host-external"
        [attr.data-editor-key]="context().key"
        [attr.data-channel]="context().channel"
    >
        <aur-editor-value-presentation [context]="context()" />
        <button (click)="capture()">Capture host draft</button>
    </section>`,
})
class HostPresentation implements EditorPresentation {
    readonly context = input.required<EditorPresentationContext>();
    private readonly display = viewChild.required(AurEditorValuePresentation);
    focus(role: EditorRole): boolean {
        return this.display().focus(role);
    }
    activeRole(): EditorRole | undefined {
        return this.display().activeRole();
    }
    reconcile(surface: EditorSurfaceIdentity): void {
        this.display().reconcile(surface);
    }
    capture(): void {
        const context = this.context(),
            surface = context.surfaces.find((s) => s.kind === 'text')!;
        capturedPage = () => context.observe({ kind: 'page', direction: 'next' });
        replay = () =>
            context.observe({
                kind: 'text',
                surface: surface.identity,
                text: 'captured exact draft',
            });
    }
}
export const EDITOR_HOST_THEMES = [
    {
        ...DEFAULT_THEME,
        overrides: { ...DEFAULT_THEME.overrides, 'field.ENUM': HostScalarRenderer },
    },
    {
        id: 'host-external',
        cssClass: 'theme-default',
        editors: Object.fromEntries(EDITOR_KEYS.map((key) => [key, HostPresentation])),
    },
];
@Component({
    selector: 'qa-testbed',
    imports: [FormComposition],
    template: `<button (click)="theme.activate('host-external')">Replace host presentation</button>
        <button (click)="theme.activate('default')">Restore host Default</button>
        <button (click)="readonly.update(toggle)">Host readonly</button>
        <button (click)="identity.set(createIdentity())">Replace host owner</button>
        <button (click)="replay()">Replay host draft</button>
        <button (click)="form.revealPath(path)">Reveal host field</button>
        <button (click)="mode.set('enum')">Use ENUM host</button>
        <button (click)="mode.set('optional')">Use optional host</button>
        <button (click)="retarget.update(toggle)">Replace host path</button>
        <button (click)="replaceAndReplay()">Replace presentation and replay delegate</button>
        <output data-testid="delegate-alive-at-replay">{{ aliveAtReplay() }}</output>
        <button (click)="optionsChanged.update(toggle)">Change host options</button>
        <button (click)="replayPage()">Replay host page</button>
        <output data-testid="host-pages">{{ pages() }}</output>
        <aur-form
            #form
            [definition]="definition()"
            [contexts]="contexts()"
            (fieldEdit)="edit($event)"
            (fieldChange)="change($event)"
            (fieldPage)="pages.update(increment)"
        />
        <output data-testid="host-input">{{ encode(value()) }}</output>
        <output data-testid="host-events">{{ events() }}</output>
        <output data-testid="host-scalar">{{ scalar() }}</output>`,
})
export class EditorHostsTestbed {
    readonly theme = inject(ThemeService);
    readonly createIdentity = createEditorBindingIdentity;
    readonly identity = signal(createEditorBindingIdentity());
    readonly path = [{ kind: 'property' as const, name: 'exact' }];
    readonly mode = signal<HostMode>(initialMode);
    readonly optionsChanged = signal(false);
    readonly pages = signal(0);
    readonly retarget = signal(false);
    readonly aliveAtReplay = signal(false);
    readonly definition = computed<FormDefinition>(() => ({
        id: 'host-form',
        label: 'Host form',
        fields: [
            {
                id: 'exact',
                path: this.retarget() ? [{ kind: 'property', name: 'replacement' }] : this.path,
                ...(this.mode() === 'optional'
                    ? { kind: 'control', controlId: 'form-flag' }
                    : {
                          artifact:
                              this.mode() === 'selector'
                                  ? 'field.ENUM'
                                  : (`field.${this.mode().toUpperCase()}` as FieldArtifact),
                      }),
            },
        ],
    }));
    readonly value = signal<EditingInput>(
        initialMode === 'boolean' || (initialMode === 'optional' && scalarMode)
            ? { kind: 'value', value: false }
            : { kind: 'raw', text: ' +001.230000000000000000e- ' },
    );
    readonly readonly = signal(false);
    readonly events = signal(0);
    readonly scalar = signal(0);
    readonly toggle = (v: boolean) => !v;
    readonly increment = (v: number) => v + 1;
    readonly encode = JSON.stringify;
    readonly scalarProjection = computed(() => {
        const input = this.value();
        return input.kind === 'raw' ? input.text : input.kind === 'value' ? input.value : null;
    });
    readonly contexts = computed(() => ({
        exact: {
            id: this.mode() === 'enum' && this.retarget() ? 'host-exact-replaced' : 'host-exact',
            label: 'Host exact',
            value: scalarMode ? this.scalarProjection() : null,
            ...(scalarMode ? {} : { documentInput: this.value() }),
            editingIdentity: this.identity(),
            readOnly: this.readonly(),
            help: 'Host help',
            feedback: ['Host feedback'],
            invalid: true,
            ...(['enum', 'selector'].includes(this.mode()) ? { choices: ['01', '02'] } : {}),
            ...(this.mode() === 'selector'
                ? {
                      selector: {
                          options: [
                              { value: this.optionsChanged() ? '02' : '01', label: 'Host option' },
                          ],
                          previous: false,
                          next: true,
                      },
                  }
                : {}),
            ...(this.mode() === 'time'
                ? {
                      timeDefinition: {
                          type: 'TIME' as const,
                          required: false,
                          nullable: true,
                          format: 'local-time' as const,
                          fractionalDigits: 0,
                      },
                  }
                : {}),
        },
    }));
    edit(event: FormFieldEdit): void {
        this.events.update(this.increment);
        this.value.set(event.input);
    }
    change(event: FormFieldChange): void {
        this.scalar.update(this.increment);
        this.value.set({ kind: 'value', value: event.value });
    }
    replayPage(): void {
        capturedPage?.();
    }
    replaceAndReplay(): void {
        this.theme.activate('host-external');
        this.aliveAtReplay.set(delegated?.alive() ?? false);
        delegated?.emit();
    }
    replay(): void {
        replay?.();
    }
}
