/** Cohesive acceptance host. Existing private scenarios consume installed public APF exports. */
import {
    Component,
    ViewContainerRef,
    computed,
    effect,
    inject,
    inputBinding,
    untracked,
    signal,
    viewChild,
} from '@angular/core';
import {
    AurI18n,
    FormComposition,
    ThemeShellOutlet,
    ThemeService,
    type FieldValue,
    type FormDefinition,
    type FormFieldChange,
    type FormFieldContexts,
    type MenuDefinition,
    type MenuPlacement,
    type ThemeNavigationItem,
} from '@alxarafe/ui-runtime';
import { EditorTestbed } from './editor';
import { ListPortsTestbed } from './list-ports';
import { ManualFieldTestbed } from './manual-field';

@Component({
    selector: 'qa-testbed',
    imports: [ThemeShellOutlet, FormComposition],
    template: `<aur-theme-shell
            [heading]="heading"
            [content]="content"
            [navigation]="legacy"
            [menus]="typed() ? menus() : undefined"
            [menuPlacements]="placements"
            (menuSelected)="navigate('typed', $event.itemId)"
            (navigationSelected)="navigate('legacy', $event.itemId)"
        />
        <ng-template #heading>
            <h1>Integrated MVP acceptance</h1>
            <div class="toolbar" data-testid="integration-toolbar">
                @for (id of themes; track id) {
                    <button (click)="theme.activate(id)">{{ id }}</button>
                }
                <button (click)="typed.set(false)">Use legacy menus</button
                ><button (click)="typed.set(true)">Use typed menus</button>
            </div>
            @if (combined) {
                <div class="toolbar" data-testid="composition-controls">
                    <button (click)="navigate('composition', 'automatic')">Automatic page</button>
                    <button (click)="navigate('composition', 'editor')">Mixed page</button>
                    <button (click)="navigate('composition', 'manual')">Manual page</button>
                    <button (click)="i18n.setLanguage('es')">Spanish messages</button>
                    <button (click)="i18n.setLocale('es-ES')">Spanish locale</button>
                    <button (click)="i18n.setLanguage('en')">English messages</button>
                    <output data-testid="composition-settings">{{
                        encode([i18n.language(), i18n.locale()])
                    }}</output>
                </div>
            }
            <output data-testid="integration-navigation">{{
                encode({ view: view(), typed: typed(), events: events() })
            }}</output>
        </ng-template>
        <ng-template #content>
            <div data-testid="integrated-editor" [hidden]="view() !== 'editor'">
                <ng-container #editorTarget />
            </div>
            <div data-testid="integrated-list" [hidden]="view() !== 'list'">
                <ng-container #listTarget />
            </div>
            @if (combined) {
                <div data-testid="integrated-automatic" [hidden]="view() !== 'automatic'">
                    <button (click)="automaticReadOnly.update(toggle)">
                        Toggle automatic read-only
                    </button>
                    <aur-form
                        [definition]="automaticDefinition"
                        [contexts]="automaticContexts()"
                        [readOnly]="automaticReadOnly()"
                        (fieldChange)="changeAutomatic($event)"
                    />
                    <output data-testid="automatic-events">{{ encode(automaticEvents()) }}</output>
                </div>
                <div data-testid="integrated-manual" [hidden]="view() !== 'manual'">
                    <ng-container #manualTarget />
                </div>
            }
        </ng-template>`,
    styles: [
        ':host{display:block;min-width:0;max-width:100%}.toolbar{display:flex;flex-wrap:wrap;gap:.25rem}button{font:inherit;max-width:100%;white-space:normal}output{display:block;overflow-wrap:anywhere}[hidden]{display:none!important}',
    ],
})
export class IntegratedTestbed {
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    readonly combined = new URLSearchParams(location.search).has('composition');
    readonly automaticReadOnly = signal(false);
    readonly toggle = (value: boolean) => !value;
    readonly automaticValue = signal<FieldValue>('Initial automatic value');
    readonly automaticEvents = signal<readonly FormFieldChange[]>([]);
    readonly automaticDefinition: FormDefinition = {
        id: 'combined-automatic',
        label: 'Automatic form',
        fields: [
            { id: 'name', path: [{ kind: 'property', name: 'name' }], artifact: 'field.STRING' },
        ],
    };
    readonly automaticContexts = computed<FormFieldContexts>(() => ({
        name: {
            id: 'combined-automatic-name',
            label: 'Automatic name',
            value: this.automaticValue(),
        },
    }));
    changeAutomatic(event: FormFieldChange): void {
        this.automaticValue.set(event.value);
        this.automaticEvents.update((events) => [...events, event]);
    }
    readonly themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
    readonly typed = signal(true);
    readonly placedMenus = new URLSearchParams(location.search).get('placedMenus') === '1';
    readonly placements: readonly MenuPlacement[] = this.placedMenus
        ? [
              { menuId: 'workspace', region: 'navigation-before' },
              { menuId: 'review', region: 'topbar-actions' },
          ]
        : [];
    readonly view = signal('editor');
    readonly events = signal<readonly { source: string; target: string }[]>([]);
    readonly encode = JSON.stringify;
    readonly legacy: readonly ThemeNavigationItem[] = [
        { id: 'editor', label: 'Editor legacy' },
        { id: 'list', label: 'List legacy' },
    ];
    readonly menus = computed<readonly MenuDefinition[]>(() => [
        ...(this.placedMenus
            ? [
                  {
                      id: 'review',
                      kind: 'secondary' as const,
                      label: 'Review tools',
                      items: [{ id: 'status', label: 'Review status', action: 'status' }],
                  },
              ]
            : []),
        {
            id: 'workspace',
            kind: 'primary',
            label: 'Workspace views',
            items: [
                {
                    id: 'editor',
                    label: 'Open editor',
                    action: 'editor',
                    current: this.view() === 'editor',
                },
                { id: 'list', label: 'Open list', action: 'list', current: this.view() === 'list' },
                { id: 'blocked', label: 'Unavailable view', action: 'blocked', disabled: true },
            ],
        },
    ]);
    private readonly editorTarget = viewChild('editorTarget', { read: ViewContainerRef });
    private readonly listTarget = viewChild('listTarget', { read: ViewContainerRef });
    private readonly manualTarget = viewChild('manualTarget', { read: ViewContainerRef });
    constructor() {
        effect((cleanup) => {
            const editorTarget = this.editorTarget(),
                listTarget = this.listTarget(),
                manualTarget = this.manualTarget();
            if (!editorTarget || !listTarget || (this.combined && !manualTarget)) return;
            const editor = untracked(() =>
                editorTarget.createComponent(EditorTestbed, {
                    bindings: [inputBinding('integrated', () => true)],
                }),
            );
            const list = untracked(() =>
                listTarget.createComponent(ListPortsTestbed, {
                    bindings: [inputBinding('embedded', () => true)],
                }),
            );
            const manual = manualTarget
                ? untracked(() => manualTarget.createComponent(ManualFieldTestbed))
                : undefined;
            cleanup(() => {
                editor.destroy();
                list.destroy();
                manual?.destroy();
            });
        });
    }
    navigate(source: string, target: string): void {
        this.events.update((events) => [...events, { source, target }]);
        if (
            target === 'editor' ||
            target === 'list' ||
            (this.combined && (target === 'automatic' || target === 'manual'))
        )
            this.view.set(target);
    }
}
