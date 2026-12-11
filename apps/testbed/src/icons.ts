/** Disposable installed-APF icon acceptance surface; never distributed. */
import { Component, ElementRef, inject, input, output, signal } from '@angular/core';
import { VINTAGE_THEME } from '@alxarafe/ui-theme-vintage';
import {
    AurIcon,
    AurI18n,
    ThemeService,
    ThemeResolver,
    provideThemeRuntime,
    OFFICIAL_ICON_NAMES,
    DEFAULT_THEME,
    DEFAULT_ICONS,
    DefaultStringRenderer,
    DocumentSession,
    createDocumentState,
    FormComposition,
    bindDocumentEditor,
    type ObjectValidationPlan,
    type IconRenderContext,
    type IconPresentation,
    type IconName,
    type ThemeDefinition,
    type IconDegradation,
} from '@alxarafe/aur';

@Component({
    selector: 'qa-svg-icon',
    template:
        '<svg viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true"><path d="M2 10 8 16 18 3" fill="none" stroke="currentColor" stroke-width="2" /></svg>',
})
export class SvgIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
    constructor() {
        Object.assign(inject(ElementRef).nativeElement, { renderer: this });
    }
}
@Component({
    selector: 'qa-raster-icon',
    template: '<img [src]="source()" alt="" width="24" height="16" (error)="unavailable.emit()" />',
})
export class RasterIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
    source(): string {
        return this.context().name === 'acme.missing'
            ? 'assets/icons/missing.png'
            : this.context().name === 'acme.webp'
              ? 'assets/icons/original.webp'
              : 'assets/icons/original.png';
    }
}
@Component({
    selector: 'qa-css-icon',
    template: '<span class="shape"></span>',
    styles: [
        ':host{display:inline-flex}.shape{display:block;width:1em;height:.75em;border:.15em solid currentColor;border-radius:50%}',
    ],
})
export class CssIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
    constructor() {
        Object.assign(inject(ElementRef).nativeElement, { renderer: this });
    }
}
@Component({
    selector: 'qa-font-icon',
    template: '<span class="glyph">A</span>',
    styles: [
        '@font-face{font-family:aur-qa-original;src:url("./icon-assets/original.ttf") format("truetype");font-display:block}.glyph{font-family:aur-qa-original;font-size:1em}',
    ],
})
export class FontIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
}
@Component({
    selector: 'qa-component-icon',
    template: '<span style="border:2px solid currentColor;padding:0 .2em">A</span>',
})
export class ComponentIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
}

/** Negative installed-package cases deliberately rejected by the public host. */
@Component({
    selector: 'qa-testbed',
    imports: [AurIcon],
    template: '<aur-icon [name]="name" [mode]="mode" [label]="label" />',
})
export class InvalidIconTestbed {
    private readonly scenario = new URLSearchParams(location.search).get('invalid');
    readonly name: IconName = this.scenario === 'unknown' ? 'acme.unregistered' : 'save';
    readonly mode = (this.scenario === 'mode' ? 'invalid' : 'meaningful') as 'meaningful';
    readonly label =
        this.scenario === 'blank'
            ? '   '
            : this.scenario === 'missing-label'
              ? undefined
              : 'Explicit label';
}

export const ICON_THEMES: readonly ThemeDefinition[] = [
    VINTAGE_THEME,
    { id: 'icon-css', cssClass: 'theme-icon-css' },
    {
        id: 'icon-partial',
        cssClass: 'theme-icon-partial',
        icons: { save: SvgIcon, 'acme.custom': SvgIcon },
    },
    {
        id: 'icon-full',
        cssClass: 'theme-icon-full',
        icons: Object.fromEntries(OFFICIAL_ICON_NAMES.map((name) => [name, SvgIcon])),
    },
    { id: 'icon-shared', cssClass: 'theme-icon-shared', icons: { save: SvgIcon, edit: SvgIcon } },
    { id: 'icon-css-shape', cssClass: 'theme-icon-css-shape', icons: { save: CssIcon } },
];
const external = {
    'acme.png': RasterIcon,
    'acme.webp': RasterIcon,
    'acme.missing': RasterIcon,
    'acme.font': FontIcon,
    'acme.css': CssIcon,
    'acme.component': ComponentIcon,
    'acme.svg': SvgIcon,
};
export const ICON_DEFAULT = { ...DEFAULT_THEME, icons: { ...DEFAULT_ICONS, ...external } };

@Component({
    selector: 'qa-icon-island',
    imports: [AurIcon],
    providers: provideThemeRuntime([DEFAULT_THEME, ...ICON_THEMES]),
    template: '<aur-icon name="save" mode="meaningful" label="Island save" />',
})
class IconIsland {
    readonly theme = inject(ThemeService);
    constructor() {
        Object.assign(inject(ElementRef).nativeElement, { owner: this });
    }
}
@Component({
    selector: 'qa-legacy-island',
    imports: [DefaultStringRenderer],
    providers: provideThemeRuntime([
        { id: 'default', cssClass: 'theme-default', overrides: DEFAULT_THEME.overrides },
    ]),
    template: '<aur-default-string [context]="context" /><p>{{ result() }}</p>',
})
class LegacyIsland {
    readonly context = {
        id: 'legacy-exact',
        label: 'Legacy exact value',
        value: '9223372036854775807.000e-',
    };
    readonly result = signal('Legacy without icons');
    readonly resolver = inject(ThemeResolver);
    tryIcon(): void {
        try {
            this.resolver.resolveIcon('save');
        } catch (error) {
            this.result.set((error as Error).message);
        }
    }
    constructor() {
        Object.assign(inject(ElementRef).nativeElement, { owner: this });
    }
}

@Component({
    selector: 'qa-testbed',
    imports: [AurIcon, IconIsland, LegacyIsland, FormComposition],
    styles: [
        ':host{display:block;font:16px system-ui;color:#172c46}.catalog{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.sample{border:1px solid #ccc;padding:12px;display:flex;align-items:center;gap:8px}.sample span{overflow-wrap:anywhere;min-width:0}.sample aur-icon{font-size:28px}.scopes{display:flex;gap:24px}.local{color:rgb(30,60,90);font-size:32px}button{min-height:44px}',
    ],
    template: `<h1>Semantic icon reference catalog</h1>
        <p>Original functional reference drawings; not a final visual identity.</p>
        <div class="catalog">
            @for (name of names; track name) {
                <div class="sample" [attr.data-icon-name]="name">
                    <aur-icon [name]="name" /><span>{{ name }}</span>
                </div>
            }
        </div>
        <button id="owner" type="button" (click)="intents.update(increment)">
            <aur-icon id="changing" [name]="requested()" />{{
                i18n.translate({ id: 'aur.grid.add' })
            }}
        </button>
        <aur-icon
            id="meaningful"
            [name]="requested()"
            mode="meaningful"
            [label]="{ id: 'aur.grid.add' }"
            (degraded)="record($event)"
        />
        <aur-icon id="decorative" [name]="requested()" (degraded)="record($event)" />
        <div class="scopes">
            <div class="local"><aur-icon id="local" name="save" /></div>
            <aur-icon id="independent" name="save" />
        </div>
        <section id="technologies">
            @for (name of technologies; track name) {
                <aur-icon [name]="name" mode="meaningful" [label]="name" />
            }
        </section>
        <qa-icon-island id="island-a" /><qa-icon-island id="island-b" />
        <qa-legacy-island />
        <aur-form
            [definition]="definition"
            [contexts]="binding.contexts"
            (fieldEdit)="intents.update(increment)"
        />
        <p id="intent-count">{{ intents() }}</p>
        <p id="diagnostics">{{ diagnostics().length }}</p>`,
})
export class IconTestbed {
    readonly names = OFFICIAL_ICON_NAMES;
    readonly technologies = Object.keys(external) as IconName[];
    readonly requested = signal<IconName>('save');
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    readonly intents = signal(0);
    readonly increment = (n: number) => n + 1;
    readonly diagnostics = signal<readonly IconDegradation[]>([]);
    readonly session = this.createSession();
    private createSession(): DocumentSession {
        const session = new DocumentSession(
            createDocumentState({
                kind: 'object',
                properties: {
                    exact: {
                        kind: 'field',
                        equality: { type: 'exact' },
                        input: { kind: 'value', value: '0' },
                    },
                },
            }),
        );
        session.change({
            kind: 'field',
            path: [{ kind: 'property', name: 'exact' }],
            input: { kind: 'raw', text: '9223372036854775807.000e-' },
        });
        return session;
    }
    readonly definition = {
        id: 'icon-document',
        label: 'Exact document',
        fields: [
            {
                id: 'exact',
                path: [{ kind: 'property' as const, name: 'exact' }],
                artifact: 'field.DECIMAL' as const,
            },
        ],
    };
    readonly validationProbe = { reads: 0 };
    readonly binding = bindDocumentEditor(this.session, {
        definition: this.definition,
        plan: this.plan(),
        fields: { exact: { id: 'icon-exact', label: 'Exact draft' } },
        collections: {},
    });
    private plan(): ObjectValidationPlan {
        const probe = this.validationProbe;
        return {
            kind: 'object',
            properties: {
                exact: {
                    kind: 'field',
                    definition: {
                        type: 'DECIMAL',
                        get required() {
                            probe.reads++;
                            return false;
                        },
                        nullable: true,
                        allowExponent: true,
                    },
                },
            },
        };
    }
    record(event: IconDegradation): void {
        this.diagnostics.update((events) => [...events, event]);
    }
}
