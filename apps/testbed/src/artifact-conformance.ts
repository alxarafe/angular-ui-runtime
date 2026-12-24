/** SPDX-License-Identifier: Apache-2.0 */
// Installed-APF QA consumer. No official theme imports or private runtime paths.
import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, computed, inject, input, output, signal } from '@angular/core';
import {
    FormComposition,
    ThemeShellOutlet,
    ThemeNavigationOutlet,
    ThemePanelOutlet,
    ThemeService,
    ThemeResolver,
    THEME_ARTIFACTS,
    isFieldArtifact,
    PasswordField,
    activateThemeLink,
    type FieldArtifact,
    type FieldRenderer,
    type PasswordPresentationContext,
    type FieldRendererContext,
    type FieldValue,
    type FormDefinition,
    type FormFieldChange,
    type FormFieldContexts,
    type ThemeArtifacts,
    type ThemeDefinition,
    type ThemeLinkActivationHandler,
    type ThemeNavigationComponent,
    type ThemeNavigationItem,
    type ThemeNavigationSelection,
    type ThemeShellComponent,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-conformance-shell',
    imports: [ThemeNavigationOutlet, ThemePanelOutlet],
    template: `<article class="shell">
        <header><ng-content select="[aur-shell-heading]" /></header>
        <aur-theme-navigation
            [items]="navigation()"
            [linkActivation]="linkActivation()"
            (selected)="navigationSelected.emit($event)"
        />
        <aside aria-label="Conformance tools">
            <ng-content select='[aur-theme-region="tools"]' />
        </aside>
        <main>
            <aur-theme-panel><ng-content select="[aur-shell-content]" /></aur-theme-panel>
        </main>
        <footer><ng-content select="[aur-shell-footer]" /></footer>
        <div data-testid="artifact-unclaimed"><ng-content /></div>
    </article>`,
    styles: [
        ':host{display:block;min-width:0}article{display:grid;gap:.5rem;min-width:0;border:2px solid currentColor;padding:.5rem}header,main,aside,footer{min-width:0;overflow-wrap:anywhere}',
        ':host-context(.qa-whole-conformance) .shell{color:var(--aur-text);background:var(--aur-background);font-family:var(--aur-font-family);font-size:var(--aur-font-size);line-height:var(--aur-line-height);border-color:var(--aur-border);border-width:var(--aur-border-width);gap:var(--aur-space-4);padding:var(--aur-space-5)}:host-context(.qa-whole-conformance) header{font-weight:var(--aur-strong-weight)}:host-context(.qa-whole-conformance) footer{color:var(--aur-text-secondary);font-size:var(--aur-secondary-size)}',
    ],
})
class ConformanceShell implements ThemeShellComponent {
    readonly navigation = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly navigationSelected = output<ThemeNavigationSelection>();
}

@Component({
    selector: 'qa-conformance-navigation',
    imports: [NgTemplateOutlet],
    template: `<nav aria-label="External artifact navigation">
        <ng-container
            [ngTemplateOutlet]="tree"
            [ngTemplateOutletContext]="{ $implicit: items() }"
        />
        <ng-template #tree let-entries>
            <ul>
                @for (item of entries; track item.id) {
                    <li>
                        @if (item.disabled) {
                            <span aria-disabled="true">{{ item.label }}</span>
                        } @else if (item.href) {
                            <a
                                [href]="item.href"
                                [attr.target]="item.target ?? null"
                                [attr.download]="item.download ?? null"
                                [attr.aria-current]="item.current ? 'page' : null"
                                (click)="activateLink(item, $event, linkActivation())"
                                >{{ item.label }}</a
                            >
                        } @else if (item.children?.length) {
                            <span>{{ item.label }}</span>
                        } @else {
                            <button
                                type="button"
                                [attr.aria-current]="item.current ? 'page' : null"
                                (click)="selected.emit({ itemId: item.id })"
                            >
                                {{ item.label }}
                            </button>
                        }
                        @if (!item.disabled && item.children?.length) {
                            <ng-container
                                [ngTemplateOutlet]="tree"
                                [ngTemplateOutletContext]="{ $implicit: item.children }"
                            />
                        }
                    </li>
                }
            </ul>
        </ng-template>
    </nav>`,
    styles: [
        ':host{display:block}ul{padding-inline-start:1.25rem}li{overflow-wrap:anywhere}button,a{font:inherit}:focus-visible{outline:3px solid currentColor}',
        ':host-context(.qa-whole-conformance) ul{padding-inline-start:var(--aur-space-6)}:host-context(.qa-whole-conformance) a{color:var(--aur-link)}:host-context(.qa-whole-conformance) [aria-current=page]{color:var(--aur-selected-text,var(--aur-accent));background:var(--aur-selected-surface,var(--aur-surface-secondary));font-weight:var(--aur-strong-weight)}:host-context(.qa-whole-conformance) :is(a,button):hover{background:var(--aur-hover-surface)}:host-context(.qa-whole-conformance) :is(a,button):active{background:var(--aur-active-surface)}:host-context(.qa-whole-conformance) :focus-visible{outline:var(--aur-focus-width) solid var(--aur-focus-color);outline-offset:var(--aur-focus-offset)}',
    ],
})
class ConformanceNavigation implements ThemeNavigationComponent {
    readonly items = input<readonly ThemeNavigationItem[]>([]);
    readonly linkActivation = input<ThemeLinkActivationHandler>();
    readonly selected = output<ThemeNavigationSelection>();
    readonly activateLink = activateThemeLink;
}

@Component({
    selector: 'qa-conformance-panel',
    template: '<section aria-label="External artifact panel"><ng-content /></section>',
    styles: [
        ':host{display:block;min-width:0}section{border:2px dashed currentColor;padding:.5rem;min-width:0}',
        ':host-context(.qa-whole-conformance) section{background:var(--aur-surface);border-color:var(--aur-border);border-width:var(--aur-border-width);border-radius:var(--aur-radius);box-shadow:var(--aur-surface-shadow);padding:var(--aur-space-3)}',
    ],
})
class ConformancePanel {}

@Directive()
abstract class ConformanceField implements FieldRenderer {
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    readonly synchronousEdits = true as const;
    readonly text = computed(() => {
        const value = this.context().value;
        return typeof value === 'string' ? value : '';
    });
    readonly blocked = computed(() => !!(this.context().disabled || this.context().readOnly));
    readonly describedBy = computed(() => this.context().describedBy?.join(' ') || null);
    update(value: FieldValue): void {
        if (!this.blocked()) this.valueChange.emit(value);
    }
}

const fieldStyles = [
    ':host{display:block;min-width:0;max-width:100%}label{display:block;overflow-wrap:anywhere}input,textarea,select{box-sizing:border-box;font:inherit;max-width:100%;min-height:2.5rem}input[type=text],textarea,select{width:100%}output{display:block;overflow-wrap:anywhere}:focus-visible{outline:3px solid currentColor}',
    ':host-context(.qa-whole-conformance){max-width:min(100%,var(--aur-field-max-width));margin-block-start:var(--aur-field-gap)}:host-context(.qa-whole-conformance) label{font-size:var(--aur-label-size);font-weight:var(--aur-label-weight)}:host-context(.qa-whole-conformance) :is(input,textarea,select){background:var(--aur-control-surface);color:var(--aur-control-text);border:var(--aur-border-width) solid var(--aur-control-border);border-radius:var(--aur-radius);min-height:var(--aur-control-min-height);padding:var(--aur-control-padding);accent-color:var(--aur-control-accent)}:host-context(.qa-whole-conformance) :is(input,textarea)::placeholder{color:var(--aur-control-placeholder)}:host-context(.qa-whole-conformance) :is(input,textarea)[readonly]{background:var(--aur-read-only-surface)}:host-context(.qa-whole-conformance) :disabled{opacity:var(--aur-disabled-opacity);color:var(--aur-disabled-text)}:host-context(.qa-whole-conformance) output{font-family:var(--aur-font-mono)}:host-context(.qa-whole-conformance) :focus-visible{outline:var(--aur-focus-width) solid var(--aur-focus-color);outline-offset:var(--aur-focus-offset)}',
];

// Exact scalar strings use text inputs even for numbers and temporal artifacts.
// No parsing, rounding, date conversion or validation is delegated to the theme.
@Component({
    selector: 'qa-conformance-text',
    template: `<label [for]="context().id">{{ context().label }}</label>
        <input
            #control
            type="text"
            [id]="context().id"
            [value]="text()"
            [disabled]="!!context().disabled"
            [readOnly]="!!context().readOnly"
            [attr.aria-describedby]="describedBy()"
            [attr.aria-invalid]="context().invalid || null"
            (input)="update(control.value)"
        />`,
    styles: fieldStyles,
})
class ConformanceText extends ConformanceField {}

@Component({
    selector: 'qa-conformance-multiline',
    template: `<label [for]="context().id">{{ context().label }}</label>
        <textarea
            #control
            [id]="context().id"
            [value]="text()"
            [disabled]="!!context().disabled"
            [readOnly]="!!context().readOnly"
            [attr.aria-describedby]="describedBy()"
            [attr.aria-invalid]="context().invalid || null"
            (input)="update(control.value)"
        ></textarea>`,
    styles: fieldStyles,
})
class ConformanceMultiline extends ConformanceField {}

@Component({
    selector: 'qa-conformance-boolean',
    template: `<label [for]="context().id">{{ context().label }}</label>
        <input
            #control
            type="checkbox"
            [id]="context().id"
            [checked]="context().value === true"
            [indeterminate]="context().value === null"
            [disabled]="blocked()"
            [attr.aria-describedby]="describedBy()"
            [attr.aria-invalid]="context().invalid || null"
            (change)="update(control.checked)"
        />`,
    styles: fieldStyles,
})
class ConformanceBoolean extends ConformanceField {}

@Component({
    selector: 'qa-conformance-enum',
    template: `<label [for]="context().id">{{ context().label }}</label>
        <select
            #control
            [id]="context().id"
            [disabled]="blocked()"
            [attr.aria-describedby]="describedBy()"
            [attr.aria-invalid]="context().invalid || null"
            (change)="choose(control.selectedIndex)"
        >
            <option [selected]="context().value === null">No value</option>
            @for (choice of context().choices ?? []; track $index) {
                <option [selected]="choice === context().value">
                    {{ choice === '' ? 'Empty text' : choice }}
                </option>
            }
        </select>`,
    styles: fieldStyles,
})
class ConformanceEnum extends ConformanceField {
    choose(index: number): void {
        if (index === 0) this.update(null);
        else if (index > 0) {
            const choice = this.context().choices?.[index - 1];
            if (choice !== undefined) this.update(choice);
        }
    }
}

@Component({
    selector: 'qa-conformance-binary',
    template: `<label [for]="context().id">{{ context().label }}</label>
        <output
            [id]="context().id"
            [attr.aria-describedby]="describedBy()"
            [attr.aria-invalid]="context().invalid || null"
            >{{ text() }}</output
        >`,
    styles: fieldStyles,
})
class ConformanceBinary extends ConformanceField {}

@Component({
    selector: 'qa-conformance-password',
    standalone: true,
    template:
        '<label [for]="context().inputId">{{ context().label }}</label><div><ng-content /></div>',
})
export class ConformancePassword {
    readonly context = input.required<PasswordPresentationContext>();
}

export const CONFORMANCE_ARTIFACTS = {
    shell: ConformanceShell,
    navigation: ConformanceNavigation,
    panel: ConformancePanel,
    'field.BOOLEAN': ConformanceBoolean,
    'field.STRING': ConformanceText,
    'field.TEXT': ConformanceMultiline,
    'field.INTEGER': ConformanceText,
    'field.DECIMAL': ConformanceText,
    'field.UUID': ConformanceText,
    'field.DATE': ConformanceText,
    'field.TIME': ConformanceText,
    'field.DATETIME': ConformanceText,
    'field.ENUM': ConformanceEnum,
    'field.BINARY': ConformanceBinary,
    'field.PASSWORD': ConformancePassword,
} satisfies ThemeArtifacts;

export const ARTIFACT_CONFORMANCE_THEME: ThemeDefinition = {
    id: 'artifact-conformance-external',
    cssClass: 'qa-artifact-conformance',
    overrides: CONFORMANCE_ARTIFACTS,
};

const initial: Readonly<Record<string, FieldValue>> = {
    BOOLEAN: null,
    STRING: 'Scalar text',
    TEXT: 'First line\nSecond line',
    INTEGER: '18446744073709551615',
    DECIMAL: '9223372036854775807.123456789',
    UUID: '550e8400-e29b-41d4-a716-446655440000',
    DATE: '2026-12-08',
    TIME: '12:34:56.1234567',
    DATETIME: '2026-12-08T12:34:56.1234567+01:00',
    ENUM: null,
    BINARY: 'AAEC/w==',
};
const fields = THEME_ARTIFACTS.filter(isFieldArtifact);
const fieldId = (artifact: FieldArtifact) => artifact.slice('field.'.length);

@Component({
    selector: 'qa-testbed',
    imports: [ThemeShellOutlet, FormComposition, PasswordField],
    template: `<div class="toolbar">
            <button type="button" (click)="mode.set('edit')">Allow edits</button>
            <button type="button" (click)="mode.set('disabled')">Disable artifacts</button>
            <button type="button" (click)="mode.set('readonly')">Read-only artifacts</button>
        </div>
        <pre data-testid="artifact-resolution">{{ encode(resolution()) }}</pre>
        <pre data-testid="artifact-values">{{ encode(values()) }}</pre>
        <pre data-testid="artifact-events">{{ encode(events()) }}</pre>
        <pre data-testid="artifact-navigation-events">{{ encode(navigationEvents()) }}</pre>
        <aur-theme-shell
            [heading]="heading"
            [content]="content"
            [footer]="footer"
            [regions]="{ tools: tools, unclaimed: unclaimed }"
            [navigation]="navigation"
            [linkActivation]="activateLink"
            (navigationSelected)="recordNavigation('action', $event.itemId)"
        />
        <ng-template #heading><h1>External artifact consumer</h1></ng-template>
        <ng-template #content>
            <aur-password-field inputId="external-password" label="PASSWORD" />
            <aur-form
                [definition]="definition"
                [contexts]="contexts()"
                (fieldChange)="edit($event)"
                (fieldEdit)="recordUnexpected()"
            />
            <output data-testid="artifact-unexpected">{{ unexpected() }}</output>
        </ng-template>
        <ng-template #footer><p>Consumer footer</p></ng-template>
        <ng-template #tools><p>Consumer tools</p></ng-template>
        <ng-template #unclaimed><p>Consumer unclaimed contribution</p></ng-template>`,
    styles: [
        ':host{display:block;padding:.5rem;min-width:0}.toolbar{display:flex;flex-wrap:wrap;gap:.5rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}button{font:inherit}',
    ],
})
export class ArtifactConformanceTestbed {
    private readonly theme = inject(ThemeService);
    private readonly resolver = inject(ThemeResolver);
    readonly resolution = computed(() => ({
        theme: this.theme.current().id,
        artifacts: THEME_ARTIFACTS.map((key) => ({
            key,
            external: this.resolver.resolve(key) === CONFORMANCE_ARTIFACTS[key],
        })),
    }));
    readonly mode = signal<'edit' | 'disabled' | 'readonly'>('edit');
    readonly values = signal<Record<string, FieldValue>>({ ...initial });
    readonly events = signal<readonly FormFieldChange[]>([]);
    readonly unexpected = signal(0);
    readonly navigationEvents = signal<readonly { kind: string; id: string }[]>([]);
    readonly encode = JSON.stringify;
    readonly definition: FormDefinition = {
        id: 'external-artifacts',
        label: 'Scalar artifact form',
        fields: fields.map((artifact) => ({
            id: fieldId(artifact),
            artifact,
            path: [{ kind: 'property', name: fieldId(artifact) }],
        })),
    };
    readonly contexts = computed<FormFieldContexts>(() =>
        Object.fromEntries(
            fields.map((artifact) => {
                const id = fieldId(artifact);
                return [
                    id,
                    {
                        id: 'artifact-' + id,
                        label: id,
                        value: this.values()[id]!,
                        choices: ['', 'ready', 'Not set'],
                        disabled: this.mode() === 'disabled',
                        readOnly: this.mode() === 'readonly',
                        ...(id === 'INTEGER'
                            ? {
                                  help: 'Exact integer text',
                                  invalid: true,
                                  feedback: ['Example feedback'],
                              }
                            : {}),
                    } satisfies FieldRendererContext,
                ];
            }),
        ),
    );
    readonly navigation: readonly ThemeNavigationItem[] = [
        { id: 'current', label: 'Current artifact page', href: '#artifact-STRING', current: true },
        {
            id: 'group',
            label: 'Operations',
            children: [
                { id: 'action', label: 'Consumer action' },
                { id: 'blocked', label: 'Blocked action', disabled: true },
                {
                    id: 'download',
                    label: 'Native download',
                    href: '/navigation-download.txt',
                    download: 'artifact.txt',
                },
                {
                    id: 'blank',
                    label: 'Native new tab',
                    href: '#artifact-STRING',
                    target: '_blank',
                },
            ],
        },
    ];
    readonly activateLink: ThemeLinkActivationHandler = (activation) => {
        activation.preventDefault();
        this.recordNavigation('link', activation.itemId);
    };
    constructor() {
        if (new URLSearchParams(location.search).get('scenario') !== 'whole-theme-conformance')
            this.theme.activate(ARTIFACT_CONFORMANCE_THEME.id);
    }
    recordUnexpected(): void {
        this.unexpected.update((count) => count + 1);
    }
    edit(event: FormFieldChange): void {
        this.events.update((events) => [...events, event]);
        this.values.update((values) => ({ ...values, [event.id]: event.value }));
    }
    recordNavigation(kind: string, id: string): void {
        this.navigationEvents.update((events) => [...events, { kind, id }]);
    }
}
