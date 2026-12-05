/** Disposable installed-APF controlled-port probes; no existing document host is replaced. */
import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
    viewChild,
    type ViewContainerRef,
} from '@angular/core';
import {
    AurEditorPresentationOutlet,
    AurEditorValuePresentation,
    ThemeService,
    ThemeResolver,
    createEditorBindingIdentity,
    createEditorSurfaceIdentity,
    EDITOR_KEYS,
    type EditorPresentation,
    type EditorPresentationContext,
    type EditorRole,
    type EditorSurfaceIdentity,
    type EditorRendererSurface,
    type EditorRendererAttachment,
    type EditorObservation,
} from '@alxarafe/ui-runtime';
import { DEFAULT_EDITORS, DEFAULT_THEME } from '@alxarafe/ui-theme-default';

let pendingText: (() => unknown) | undefined, pendingPage: (() => unknown) | undefined;
@Component({
    selector: 'qa-external-editor',
    imports: [AurEditorValuePresentation],
    template: ` <section data-testid="external-editor">
        <aur-editor-value-presentation [context]="displayContext()" />
        <button (click)="forge.set(true)">Forge renderer flags</button>
        <button (click)="capture()">Capture observations</button>
    </section>`,
})
class ExternalEditor implements EditorPresentation {
    readonly context = input.required<EditorPresentationContext>();
    readonly forge = signal(false);
    readonly displayContext = computed<EditorPresentationContext>(() => {
        const context = this.context();
        return this.forge()
            ? {
                  ...context,
                  surfaces: context.surfaces.map((surface) =>
                      surface.kind === 'renderer'
                          ? {
                                ...surface,
                                access: {
                                    ...surface.access,
                                    id: 'forged-target',
                                    disabled: false,
                                    readOnly: false,
                                },
                            }
                          : surface,
                  ),
              }
            : context;
    });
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
            surface = context.surfaces.find((s) => s.kind === 'text')!.identity;
        pendingText = () => context.observe({ kind: 'text', surface, text: '9007199254740993e-' });
        pendingPage = () => context.observe({ kind: 'page', direction: 'next' });
    }
}
@Component({
    template:
        '<button [disabled]="blocked()" [attr.data-delegate-target]="targetId()" (click)="clicked.emit()">Host delegated action</button>',
})
class DelegatedProbe {
    readonly blocked = input(false);
    readonly targetId = input('');
    readonly clicked = output<void>();
}
export const EDITOR_PORT_THEMES = [
    DEFAULT_THEME,
    {
        id: 'editor-external',
        cssClass: 'theme-default',
        editors: { 'field.STRING': ExternalEditor },
    },
];

@Component({
    selector: 'qa-testbed',
    imports: [AurEditorPresentationOutlet],
    template: ` <main class="theme-default">
        <h1>Controlled editor presentation ports</h1>
        <button (click)="theme.activate('default')">Default presentation</button>
        <button (click)="theme.activate('editor-external')">External presentation</button>
        <button (click)="binding.set(createBinding())">Replace editing owner</button>
        <button (click)="alternate.update(toggle)">Change options</button>
        <button (click)="readonly.update(toggle)">Toggle readonly</button>
        <button (click)="delegateId.set('port-delegate-2')">Change delegated target</button>
        <button (click)="reject.update(toggle)">Toggle rejection</button>
        <button (click)="replayText()">Replay captured text</button>
        <button (click)="replayPage()">Replay captured page</button>
        <button (click)="outlet.focus('value')">Focus value role</button>
        <aur-editor-presentation-outlet #outlet [context]="model()" />
        <output data-testid="port-value">{{ text() }}</output>
        <output data-testid="port-events">{{ events().length }}</output>
        <output data-testid="port-pages">{{ pages() }}</output>
        <output data-testid="port-catalog">{{ complete }}</output>
    </main>`,
})
export class EditorPortsTestbed {
    readonly theme = inject(ThemeService);
    private readonly resolver = inject(ThemeResolver);
    readonly complete =
        EDITOR_KEYS.every((key) => !!DEFAULT_EDITORS[key]) && EDITOR_KEYS.length === 13;
    readonly createBinding = createEditorBindingIdentity;
    readonly binding = signal(createEditorBindingIdentity());
    readonly text = signal(' +001.230000000000000000e-');
    readonly alternate = signal(false);
    readonly readonly = signal(false);
    readonly delegateId = signal('port-delegate');
    readonly reject = signal(false);
    readonly events = signal<readonly EditorObservation[]>([]);
    readonly pages = signal(0);
    readonly toggle = (value: boolean) => !value;
    private readonly textIdentity = createEditorSurfaceIdentity();
    private readonly selectionIdentity = createEditorSurfaceIdentity();
    private readonly delegateIdentity = createEditorSurfaceIdentity();
    readonly model = computed<EditorPresentationContext>(() => {
        const access = (id: string, label: string) => ({
            id,
            label,
            describedBy: [],
            invalid: false,
            disabled: false,
            readOnly: this.readonly(),
        });
        this.reject();
        return {
            key: 'field.STRING',
            binding: this.binding(),
            channel: 'lossless',
            surfaces: [
                {
                    kind: 'text',
                    role: 'value',
                    identity: this.textIdentity,
                    access: access('port-text', 'Exact draft'),
                    text: this.text(),
                    multiline: false,
                },
                {
                    kind: 'selection',
                    role: 'value',
                    identity: this.selectionIdentity,
                    access: access('port-choice', 'Exact choice'),
                    selected: 'a',
                    options: [
                        { token: 'a', label: 'Text "01"', disabled: false },
                        { token: this.alternate() ? 'c' : 'b', label: 'Other', disabled: false },
                    ],
                },
                {
                    kind: 'renderer',
                    role: 'value',
                    identity: this.delegateIdentity,
                    access: access(this.delegateId(), 'Delegated'),
                },
            ],
            paging: { previous: false, next: true, busy: false },
            observe: (observation) => {
                if (this.reject()) return { admitted: false, reconcile: 'surface' };
                if (observation.kind === 'page') this.pages.update((value) => value + 1);
                else this.events.update((events) => [...events, observation]);
                if (observation.kind === 'text') this.text.set(observation.text);
                return {
                    admitted: true,
                    reconcile: observation.kind === 'selection' ? 'surface' : 'none',
                };
            },
            attachRenderer: (target, surface) => this.attach(target, surface),
        };
    });
    replayText(): void {
        pendingText?.();
    }
    replayPage(): void {
        pendingPage?.();
    }
    private attach(
        target: ViewContainerRef,
        surface: EditorRendererSurface,
    ): EditorRendererAttachment {
        const component = target.createComponent(DelegatedProbe);
        let current = this.model();
        const subscription = component.instance.clicked.subscribe(() =>
            current.observe({
                kind: 'text',
                surface: this.textIdentity,
                text: 'delegated exact text',
            }),
        );
        return {
            update: (context, next) => {
                current = context;
                component.setInput('blocked', next.access.disabled || next.access.readOnly);
                component.setInput('targetId', next.access.id);
            },
            focus: () => {
                const button = component.location.nativeElement.querySelector(
                    'button',
                ) as HTMLButtonElement;
                button.focus();
                return button.ownerDocument.activeElement === button;
            },
            active: () =>
                component.location.nativeElement.contains(
                    component.location.nativeElement.ownerDocument.activeElement,
                ),
            reconcile: () => {},
            destroy: () => {
                subscription.unsubscribe();
                component.destroy();
            },
        };
    }
    constructor() {
        if (EDITOR_KEYS.some((key) => this.resolver.resolveEditor(key).source !== 'default'))
            throw new Error('Incomplete Default editor catalog');
    }
}
