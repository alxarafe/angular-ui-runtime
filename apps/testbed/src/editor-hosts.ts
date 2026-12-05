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
} from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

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
    template: `<section data-testid="host-external">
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
        editors: { 'field.INTEGER': HostPresentation, 'field.ENUM': HostPresentation },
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
        <aur-form
            #form
            [definition]="definition()"
            [contexts]="contexts()"
            (fieldEdit)="edit($event)"
            (fieldChange)="scalar.update(increment)"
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
    readonly mode = signal<'integer' | 'enum' | 'optional'>('integer');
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
                    : { artifact: this.mode() === 'enum' ? 'field.ENUM' : 'field.INTEGER' }),
            },
        ],
    }));
    readonly value = signal<EditingInput>({ kind: 'raw', text: ' +001.230000000000000000e- ' });
    readonly readonly = signal(false);
    readonly events = signal(0);
    readonly scalar = signal(0);
    readonly toggle = (v: boolean) => !v;
    readonly increment = (v: number) => v + 1;
    readonly encode = JSON.stringify;
    readonly contexts = computed(() => ({
        exact: {
            id: this.mode() === 'enum' && this.retarget() ? 'host-exact-replaced' : 'host-exact',
            label: 'Host exact',
            value: null,
            documentInput: this.value(),
            editingIdentity: this.identity(),
            readOnly: this.readonly(),
            ...(this.mode() === 'enum' ? { choices: ['01', '02'] } : {}),
        },
    }));
    edit(event: FormFieldEdit): void {
        this.events.update(this.increment);
        this.value.set(event.input);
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
