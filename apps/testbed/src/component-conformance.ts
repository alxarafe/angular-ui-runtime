/** SPDX-License-Identifier: Apache-2.0 */
// Installed-APF composition probe; reuse independent QA presentations, not Default artwork.
import { Component, computed, inject, signal } from '@angular/core';
import {
    FormComposition,
    ThemeService,
    ThemeShellOutlet,
    type EditingInput,
    type FormDefinition,
    type FormFieldContexts,
    type FormFieldEdit,
    type MenuDefinition,
    type MenuLinkActivationHandler,
    type MenuPlacement,
    type MenuSelection,
    type ThemeDefinition,
} from '@alxarafe/ui-runtime';
import { EDITOR_CONFORMANCE_THEME } from './editor-conformance';
import { EDITOR_HOST_THEMES } from './editor-hosts';
import {
    GRID_CONFORMANCE_COMPONENTS,
    GRID_CONFORMANCE_CONTROLS,
    GridPortConformanceTestbed,
} from './grid-port-conformance';
import {
    FRAME_CONFORMANCE_COMPONENTS,
    FormFrameConformanceTestbed,
} from './form-frame-conformance';
import {
    ExternalMenu,
    ExternalOverflow,
    replayExternalMenu,
    replayExternalOverflow,
} from './menu-external';

const presenceTheme: ThemeDefinition | undefined = EDITOR_HOST_THEMES.find(
    (theme) => theme.id === 'host-presence',
);
const presence = presenceTheme?.components?.presence;
if (!presence) throw new Error('Missing independent QA presence presentation');

export const COMPONENT_CONFORMANCE_THEME: ThemeDefinition = {
    ...EDITOR_CONFORMANCE_THEME,
    id: 'component-conformance-external',
    components: { presence, menu: ExternalMenu, menuOverflow: ExternalOverflow },
};

export const FRAME_CONFORMANCE_THEME: ThemeDefinition = {
    ...COMPONENT_CONFORMANCE_THEME,
    id: 'frame-conformance-external',
    components: { ...COMPONENT_CONFORMANCE_THEME.components, ...FRAME_CONFORMANCE_COMPONENTS },
};

export const GRID_FRAME_CONFORMANCE_THEME: ThemeDefinition = {
    ...FRAME_CONFORMANCE_THEME,
    id: 'grid-conformance-frames',
    controls: { ...FRAME_CONFORMANCE_THEME.controls, ...GRID_CONFORMANCE_CONTROLS },
};
export const GRID_PORT_CONFORMANCE_THEME: ThemeDefinition = {
    ...GRID_FRAME_CONFORMANCE_THEME,
    id: 'grid-conformance-external',
    components: { ...FRAME_CONFORMANCE_THEME.components, ...GRID_CONFORMANCE_COMPONENTS },
};

@Component({
    selector: 'qa-testbed',
    imports: [
        ThemeShellOutlet,
        FormComposition,
        FormFrameConformanceTestbed,
        GridPortConformanceTestbed,
    ],
    template: `<div class="toolbar">
            <button type="button" (click)="theme.activate(external)">External components</button>
            <button type="button" (click)="theme.activate(fallback)">Fallback components</button>
            <button type="button" (click)="readonly.update(toggle)">Toggle field read only</button>
            <button type="button" (click)="replay(false)">Replay menu</button>
            <button type="button" (click)="replay(true)">Replay overflow</button>
        </div>
        <aur-theme-shell
            [heading]="heading"
            [content]="content"
            [menus]="menus"
            [menuPlacements]="placements"
            [menuLinkActivation]="link"
            (menuSelected)="select($event)"
        />
        <ng-template #heading><h1>External presence and menu composition</h1></ng-template>
        <ng-template #content>
            @if (gridPorts) {
                <qa-grid-port-conformance />
            } @else if (frames) {
                <qa-form-frame-conformance />
            } @else {
                <aur-form
                    [definition]="definition"
                    [contexts]="contexts()"
                    (fieldEdit)="edit($event)"
                    (fieldChange)="scalarCount.update(increment)"
                />
            }
            <p id="d1-destination">Application link destination</p>
        </ng-template>
        <pre data-testid="component-input">{{ encode(value()) }}</pre>
        <pre data-testid="component-edits">{{ encode(edits()) }}</pre>
        <pre data-testid="component-selections">{{ encode(selections()) }}</pre>
        <pre data-testid="component-links">{{ encode(links()) }}</pre>
        <output data-testid="component-scalar">{{ scalarCount() }}</output>
        <output data-testid="component-replay">{{ replayed() }}</output>`,
    styles: [
        ':host{display:block;min-width:0;padding:.5rem}.toolbar{display:flex;flex-wrap:wrap;gap:.5rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}',
    ],
})
export class ComponentConformanceTestbed {
    readonly theme = inject(ThemeService);
    readonly frames = new URLSearchParams(location.search).has('frames');
    readonly gridPorts =
        new URLSearchParams(location.search).has('grid-ports') ||
        new URLSearchParams(location.search).get('scenario') === 'whole-theme-conformance';
    readonly external = this.gridPorts
        ? GRID_PORT_CONFORMANCE_THEME.id
        : this.frames
          ? FRAME_CONFORMANCE_THEME.id
          : COMPONENT_CONFORMANCE_THEME.id;
    readonly fallback = this.gridPorts
        ? GRID_FRAME_CONFORMANCE_THEME.id
        : EDITOR_CONFORMANCE_THEME.id;
    readonly value = signal<EditingInput>({ kind: 'raw', text: '18446744073709551615' });
    readonly edits = signal<readonly FormFieldEdit[]>([]);
    readonly selections = signal<readonly MenuSelection[]>([]);
    readonly links = signal<readonly MenuSelection[]>([]);
    readonly scalarCount = signal(0);
    readonly replayed = signal<boolean | null>(null);
    readonly readonly = signal(false);
    readonly toggle = (value: boolean) => !value;
    readonly increment = (value: number) => value + 1;
    readonly encode = JSON.stringify;
    readonly append = (selection: MenuSelection) => (items: readonly MenuSelection[]) => [
        ...items,
        selection,
    ];
    readonly definition: FormDefinition = {
        id: 'd1-form',
        label: 'Exact document',
        fields: [
            {
                id: 'amount',
                artifact: 'field.INTEGER',
                path: [{ kind: 'property', name: 'amount' }],
            },
        ],
    };
    readonly contexts = computed<FormFieldContexts>(() => ({
        amount: {
            id: 'd1-exact',
            label: 'Exact amount',
            value: null,
            documentInput: this.value(),
            readOnly: this.readonly(),
        },
    }));
    readonly menus: readonly MenuDefinition[] = [
        {
            id: 'placed',
            kind: 'primary',
            label: 'Placed menu',
            items: [
                {
                    id: 'group',
                    label: 'Placed group',
                    children: [
                        { id: 'action', label: 'Placed action', action: 'opaque' },
                        {
                            id: 'blocked',
                            label: 'Blocked action',
                            action: 'opaque',
                            disabled: true,
                        },
                    ],
                },
                { id: 'link', label: 'Application link', href: '#d1-destination', current: true },
            ],
        },
        {
            id: 'overflow',
            kind: 'secondary',
            label: 'Overflow menu',
            items: [{ id: 'action', label: 'Overflow action', action: 'opaque' }],
        },
    ];
    readonly placements: readonly MenuPlacement[] = [{ menuId: 'placed', region: 'tools' }];
    readonly link: MenuLinkActivationHandler = (activation) => {
        activation.preventDefault();
        this.links.update(this.append({ menuId: activation.menuId, itemId: activation.itemId }));
    };
    constructor() {
        if (new URLSearchParams(location.search).get('scenario') !== 'whole-theme-conformance')
            this.theme.activate(this.external);
    }
    select(event: MenuSelection): void {
        this.selections.update(this.append(event));
    }
    edit(event: FormFieldEdit): void {
        this.edits.update((items) => [...items, event]);
        this.value.set(event.input);
    }
    replay(overflow: boolean): void {
        this.replayed.set(overflow ? replayExternalOverflow() : replayExternalMenu());
    }
}
