/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF consumer: one registry, one active theme, retained public hosts.
import {
    Component,
    ViewContainerRef,
    computed,
    inject,
    input,
    output,
    reflectComponentType,
    signal,
    viewChild,
    type AfterViewInit,
} from '@angular/core';
import {
    AurIcon,
    FormComposition,
    EDITOR_KEYS,
    OFFICIAL_ICON_NAMES,
    THEME_ARTIFACTS,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    type IconPresentation,
    type IconRenderContext,
    type ThemeComponents,
    type ThemeDefinition,
    type IconDegradation,
    type FormDefinition,
    type FormFieldContexts,
    type FormFieldEdit,
    type EditingInput,
} from '@alxarafe/ui-runtime';
import { ArtifactConformanceTestbed, CONFORMANCE_ARTIFACTS } from './artifact-conformance';
import { EditorConformanceTestbed } from './editor-conformance';
import { ComponentConformanceTestbed, GRID_PORT_CONFORMANCE_THEME } from './component-conformance';
import { FormFrameConformanceTestbed } from './form-frame-conformance';
import { ratingRequest } from './rating-configuration';
import { FORM_CONTROLS } from './form';
import { ConformanceFormText, FormTextConformanceTestbed } from './form-text-conformance';

const flag = FORM_CONTROLS.find((definition) => definition.id === 'form-flag');
if (!flag) throw new Error('Missing form flag definition');

// Deliberately diagnostic artwork, not a proposed semantic icon design.
@Component({
    selector: 'qa-conformance-icon',
    template: '<span [attr.data-qa-icon]="context().name">{{ marker() }}</span>',
    styles: [
        ':host{display:inline-flex}span{border:1px solid currentColor;border-radius:.2em;min-width:2em;text-align:center;font:inherit}',
    ],
})
class ConformanceIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
    readonly marker = computed(() =>
        String(
            OFFICIAL_ICON_NAMES.indexOf(
                this.context().name as (typeof OFFICIAL_ICON_NAMES)[number],
            ) + 1,
        ).padStart(2, '0'),
    );
}

export const WHOLE_THEME: ThemeDefinition = {
    ...GRID_PORT_CONFORMANCE_THEME,
    id: 'whole-conformance-external',
    cssClass: 'qa-whole-conformance',
    icons: Object.fromEntries(OFFICIAL_ICON_NAMES.map((name) => [name, ConformanceIcon])),
    components: { ...GRID_PORT_CONFORMANCE_THEME.components, formText: ConformanceFormText },
    controls: {
        ...GRID_PORT_CONFORMANCE_THEME.controls,
        'form-flag': { component: CONFORMANCE_ARTIFACTS['field.BOOLEAN'], domain: flag.domain },
    },
};

// Omit own entries; never copy a Default implementation into an external registration.
function without<T extends object, K extends keyof T>(source: T, keys: readonly K[]): T {
    const result = { ...source };
    for (const key of keys) Reflect.deleteProperty(result, key);
    return result;
}

const partialTheme = (suffix: string, changes: Partial<ThemeDefinition>): ThemeDefinition => ({
    ...WHOLE_THEME,
    ...changes,
    id: 'whole-fallback-' + suffix,
});
export const WHOLE_FALLBACK_THEMES: readonly ThemeDefinition[] = [
    partialTheme('artifacts', { overrides: {} }),
    partialTheme('editors', { editors: {} }),
    partialTheme('components', { components: {} }),
    partialTheme('icons-controls', {
        icons: {},
        controls: without(WHOLE_THEME.controls!, ['form-flag']),
    }),
    partialTheme('mixed', {
        overrides: without(WHOLE_THEME.overrides!, ['field.INTEGER']),
        editors: without(WHOLE_THEME.editors!, ['field.INTEGER']),
        components: without(WHOLE_THEME.components!, ['menu', 'listPagination', 'feedbackSummary']),
        icons: without(WHOLE_THEME.icons!, ['save']),
        controls: without(WHOLE_THEME.controls!, ['form-flag']),
    }),
];

// Independent enumeration, not derived from the supplied registration.
const components = [
    'form',
    'listGrid',
    'detailGrid',
    'presence',
    'menu',
    'menuOverflow',
    'formActions',
    'formGroup',
    'formSection',
    'formTabs',
    'formBody',
    'listQuery',
    'listPagination',
    'listGridBody',
    'detailRowActions',
    'detailCollectionActions',
    'detailGridBody',
    'feedbackMessages',
    'feedbackSummary',
    'formText',
] as const satisfies readonly (keyof ThemeComponents)[];
const rating = ratingRequest({ minimum: '0', maximum: '5', step: '1', stars: 5, nullable: true });

@Component({
    selector: 'qa-testbed',
    imports: [AurIcon, FormComposition, FormFrameConformanceTestbed, FormTextConformanceTestbed],
    template: `<div class="qa-whole-conformance" data-testid="whole-theme-scope">
        <h1>Whole external theme conformance</h1>
        <button type="button" (click)="theme.activate(id)">Whole external theme</button>
        @if (retainedRoleProbe) {
            <button type="button" (click)="theme.activate('default')">Default theme</button>
        }
        @if (!retainedRoleProbe) {
            @for (variant of variants; track variant.id) {
                <button type="button" (click)="theme.activate(variant.id)">{{ variant.id }}</button>
            }
            <pre data-testid="whole-fallback-resolution">{{ encode(fallbackResolution()) }}</pre>
            <pre data-testid="whole-resolution">{{ encode(resolution()) }}</pre>
            <section data-testid="whole-icons" aria-label="External icon catalog">
                @for (name of names; track name) {
                    <div class="icon-sample">
                        <aur-icon
                            [name]="name"
                            mode="meaningful"
                            [label]="name"
                            (degraded)="record($event)"
                        />
                        <span>{{ name }}</span>
                    </div>
                }
            </section>
            <output data-testid="whole-icon-degradations">{{ degradations().length }}</output>
            <section
                data-testid="whole-artifacts"
                aria-label="Scalar artifacts and legacy navigation"
            >
                <ng-container #artifacts />
            </section>
        }
        <section data-testid="whole-editors" aria-label="Controlled editors">
            <ng-container #editors />
        </section>
        @if (!retainedRoleProbe) {
            <section
                data-testid="whole-frames"
                aria-label="Contextual form actions and retained slots"
            >
                <qa-form-frame-conformance />
            </section>
            @if (textProbe) {
                <qa-form-text-conformance />
            }
            <section data-testid="whole-controls" aria-label="Direct optional control requests">
                <aur-form
                    [definition]="controlDefinition"
                    [contexts]="controlContexts()"
                    (fieldEdit)="editControl($event)"
                    (fieldChange)="unexpected.update(increment)"
                />
                <pre data-testid="whole-control-events">{{ encode(controlEvents()) }}</pre>
                <output data-testid="whole-control-scalar">{{ unexpected() }}</output>
            </section>
            <section data-testid="whole-components" aria-label="Typed menus, grids and feedback">
                <ng-container #ports />
            </section>
        }
    </div>`,
    styles: [
        `
            :host {
                display: block;
                min-width: 0;
            }
            .qa-whole-conformance {
                --aur-text: #17352f;
                --aur-text-secondary: #475e58;
                --aur-link: #165a75;
                --aur-accent: #285d4f;
                --aur-background: #eff6f1;
                --aur-surface: #fff;
                --aur-surface-secondary: #e4efe8;
                --aur-border: #738e82;
                --aur-font-family: system-ui, sans-serif;
                --aur-font-mono: monospace;
                --aur-font-size: 16px;
                --aur-label-size: 15px;
                --aur-secondary-size: 14px;
                --aur-label-weight: 600;
                --aur-strong-weight: 700;
                --aur-navigation-link-decoration: underline;
                --aur-navigation-link-weight: 600;
                --aur-line-height: 1.5;
                --aur-space-1: 4px;
                --aur-space-2: 8px;
                --aur-space-3: 12px;
                --aur-space-4: 16px;
                --aur-space-5: 12px;
                --aur-space-6: 20px;
                --aur-field-gap: 8px;
                --aur-group-gap: 12px;
                --aur-control-padding: 6px;
                --aur-cell-padding: 8px;
                --aur-form-field-basis: 18rem;
                --aur-grid-min-width: auto;
                --aur-grid-white-space: normal;
                --aur-grid-overflow-wrap: normal;
                --aur-grid-word-break: normal;
                --aur-action-gap: 8px;
                --aur-control-min-height: 44px;
                --aur-field-max-width: 42rem;
                --aur-radius: 6px;
                --aur-border-width: 2px;
                --aur-surface-shadow: 0 1px 3px #17352f33;
                --aur-hover-surface: #dbece3;
                --aur-selected-surface: #d0e7dc;
                --aur-selected-text: #17352f;
                --aur-active-surface: #c2ddd0;
                --aur-disabled-opacity: 0.65;
                --aur-disabled-text: #475e58;
                --aur-read-only-surface: #eaf1ed;
                --aur-focus-color: #165a75;
                --aur-focus-width: 3px;
                --aur-focus-offset: 2px;
                --aur-error-color: #8f2222;
                --aur-info-color: #165a75;
                --aur-control-surface: #fff;
                --aur-control-text: #17352f;
                --aur-control-border: #738e82;
                --aur-control-placeholder: #475e58;
                --aur-control-accent: #285d4f;
                box-sizing: border-box;
                min-width: 0;
                padding: var(--aur-space-2);
                background: var(--aur-background);
                color: var(--aur-text);
                font-family: var(--aur-font-family);
            }
            section {
                min-width: 0;
                margin-block: 1rem;
            }
            [data-testid='whole-icons'] {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
                gap: var(--aur-space-1);
            }
            .icon-sample {
                display: flex;
                align-items: center;
                gap: var(--aur-space-2);
                background: var(--aur-surface);
                padding: var(--aur-space-1);
                overflow-wrap: anywhere;
                min-width: 0;
            }
            pre {
                white-space: pre-wrap;
                overflow-wrap: anywhere;
            }
            button {
                font: inherit;
                max-width: 100%;
            }
        `,
    ],
})
export class WholeThemeConformanceTestbed implements AfterViewInit {
    readonly theme = inject(ThemeService);
    private readonly resolver = inject(ThemeResolver);
    private readonly registry = inject(ThemeRegistry);
    readonly id = WHOLE_THEME.id;
    readonly names = OFFICIAL_ICON_NAMES;
    readonly variants = WHOLE_FALLBACK_THEMES;
    readonly textProbe = new URLSearchParams(location.search).has('form-text-probes');
    readonly retainedRoleProbe = new URLSearchParams(location.search).has('editor-retained-role');
    readonly encode = JSON.stringify;
    readonly degradations = signal<readonly IconDegradation[]>([]);
    readonly resolution = computed(() => {
        const active = this.theme.current();
        // Nested fixtures expose their existing theme controls for later fallback work.
        // This report certifies only the complete theme, never an intermediate selection.
        if (active.id !== this.id) return { theme: active.id };
        const defaults = this.registry.require('default');
        const artifacts = THEME_ARTIFACTS.map((key) => {
            const component = this.resolver.resolve(key);
            return {
                key,
                own: Object.hasOwn(active.overrides, key) && active.overrides[key] === component,
                independent:
                    component === WHOLE_THEME.overrides?.[key] &&
                    component !== defaults.overrides[key],
            };
        });
        const editors = EDITOR_KEYS.map((key) => {
            const result = this.resolver.resolveEditor(key);
            return {
                key,
                source: result.source,
                independent:
                    result.component === WHOLE_THEME.editors?.[key] &&
                    result.component !== defaults.editors[key],
            };
        });
        const ports = components.map((key) => {
            const component = this.resolver.resolveComponent(key);
            return {
                key,
                own: Object.hasOwn(active.components, key) && component === active.components[key],
                independent:
                    component === WHOLE_THEME.components?.[key] &&
                    component !== defaults.components[key],
            };
        });
        const icons = OFFICIAL_ICON_NAMES.map((key) => {
            const result = this.resolver.resolveIcon(key);
            return {
                key,
                theme: result.theme,
                independent:
                    result.component === ConformanceIcon &&
                    result.component !== defaults.icons[key],
            };
        });
        const controls = this.registry.controls.map(({ id: key }) => {
            const result = this.resolver.resolveControl(
                key,
                key === 'rating' || key === 'numeric' ? rating : undefined,
            );
            return {
                key,
                control: result.control,
                theme: result.theme,
                independent:
                    result.component === WHOLE_THEME.controls?.[result.control]?.component &&
                    result.component !== defaults.controls[result.control]?.component,
            };
        });
        return { theme: active.id, artifacts, editors, components: ports, icons, controls };
    });
    // Report actual identities, not merely whether the selected registration has a key.
    // The three unregistered Default frames use the runtime's neutral projecting frame.
    readonly fallbackResolution = computed(() => {
        const active = this.theme.current();
        if (active.id !== this.id && !this.variants.some((variant) => variant.id === active.id))
            return { theme: active.id };
        const defaults = this.registry.require('default');
        const classify = (actual: unknown, external: unknown, fallback: unknown) =>
            actual === external ? 'external' : actual === fallback ? 'default' : 'unexpected';
        return {
            theme: active.id,
            artifacts: Object.fromEntries(
                THEME_ARTIFACTS.map((key) => [
                    key,
                    classify(
                        this.resolver.resolve(key),
                        WHOLE_THEME.overrides?.[key],
                        defaults.overrides[key],
                    ),
                ]),
            ),
            editors: Object.fromEntries(
                EDITOR_KEYS.map((key) => {
                    const result = this.resolver.resolveEditor(key);
                    return [
                        key,
                        result.source === 'active' &&
                        result.component === WHOLE_THEME.editors?.[key]
                            ? 'external'
                            : result.source === 'default' &&
                                result.component === defaults.editors[key]
                              ? 'default'
                              : 'unexpected',
                    ];
                }),
            ),
            components: Object.fromEntries(
                components.map((key) => {
                    const actual = this.resolver.resolveComponent(key);
                    return [
                        key,
                        !defaults.components[key] &&
                        reflectComponentType<unknown>(actual)?.selector ===
                            'aur-default-form-presentation'
                            ? 'neutral'
                            : classify(
                                  actual,
                                  WHOLE_THEME.components?.[key],
                                  defaults.components[key],
                              ),
                    ];
                }),
            ),
            icons: Object.fromEntries(
                OFFICIAL_ICON_NAMES.map((key) => {
                    const result = this.resolver.resolveIcon(key);
                    return [
                        key,
                        result.theme === active.id && result.component === WHOLE_THEME.icons?.[key]
                            ? 'external'
                            : result.theme === 'default' && result.component === defaults.icons[key]
                              ? 'default'
                              : 'unexpected',
                    ];
                }),
            ),
            controls: Object.fromEntries(
                this.registry.controls.map(({ id: key }) => {
                    try {
                        const result = this.resolver.resolveControl(
                            key,
                            key === 'rating' || key === 'numeric' ? rating : undefined,
                        );
                        return [
                            key,
                            {
                                source:
                                    result.theme === active.id &&
                                    result.component ===
                                        WHOLE_THEME.controls?.[result.control]?.component
                                        ? 'external'
                                        : 'unexpected',
                                control: result.control,
                            },
                        ];
                    } catch (error) {
                        // The public resolver has no compatible renderer. The lossless host,
                        // not the resolver, supplies the finite-domain selection surface.
                        if (
                            !(error instanceof Error) ||
                            error.message !== 'No compatible optional control representation'
                        )
                            throw error;
                        return [key, { source: 'unavailable', control: null }];
                    }
                }),
            ),
        };
    });
    readonly controlDefinition: FormDefinition = {
        id: 'whole-controls',
        label: 'Whole optional controls',
        fields: ['form-flag', 'numeric'].map((id) => ({
            id,
            path: [{ kind: 'property' as const, name: id }],
            kind: 'control' as const,
            controlId: id,
        })),
    };
    readonly controlValues = signal<Record<string, EditingInput>>({
        'form-flag': { kind: 'value', value: false },
        numeric: { kind: 'value', value: '3' },
    });
    readonly controlContexts = computed<FormFieldContexts>(() => {
        const values = this.controlValues();
        return Object.fromEntries(
            this.controlDefinition.fields.map(({ id }) => {
                const input = values[id]!;
                return [
                    id,
                    {
                        id: 'whole-control-' + id,
                        label: id === 'form-flag' ? 'Whole form flag' : 'Whole numeric control',
                        value: input.kind === 'value' ? input.value : null,
                        documentInput: input,
                        ...(id === 'numeric' ? { control: rating } : {}),
                    },
                ];
            }),
        );
    });
    readonly controlEvents = signal<readonly FormFieldEdit[]>([]);
    readonly unexpected = signal(0);
    readonly increment = (value: number) => value + 1;
    editControl(event: FormFieldEdit): void {
        this.controlEvents.update((events) => [...events, event]);
        this.controlValues.update((values) => ({ ...values, [event.id]: event.input }));
    }
    private readonly artifacts = viewChild.required('artifacts', { read: ViewContainerRef });
    private readonly editors = viewChild.required('editors', { read: ViewContainerRef });
    private readonly ports = viewChild.required('ports', { read: ViewContainerRef });
    constructor() {
        this.theme.activate(this.id);
    }
    ngAfterViewInit(): void {
        if (!this.retainedRoleProbe) {
            this.artifacts()
                .createComponent(ArtifactConformanceTestbed)
                .changeDetectorRef.detectChanges();
        }
        this.editors().createComponent(EditorConformanceTestbed).changeDetectorRef.detectChanges();
        if (!this.retainedRoleProbe) {
            this.ports()
                .createComponent(ComponentConformanceTestbed)
                .changeDetectorRef.detectChanges();
        }
    }
    record(event: IconDegradation): void {
        this.degradations.update((events) => [...events, event]);
    }
}
