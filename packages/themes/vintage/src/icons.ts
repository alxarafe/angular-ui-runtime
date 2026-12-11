/** SPDX-License-Identifier: Apache-2.0
 * Original HAL NR/1 drawings on a 16-unit grid; no historical artwork reused.
 */
import { Component, computed, effect, input, output } from '@angular/core';
import {
    OFFICIAL_ICON_NAMES,
    type OfficialIconName,
    type IconPresentation,
    type IconRenderContext,
} from '@alxarafe/ui-runtime';

// Square caps, stepped outlines and integer coordinates reproduce small desktop glyphs.
const paths = Object.freeze({
    add: 'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',
    remove: 'M2 6h12v4H2z',
    edit: 'M2 11 11 2l3 3-9 9H2zM9 4l3 3M2 11l3 3',
    save: 'M2 1h10l2 2v12H2zM4 1v5h7V1M5 15V9h6v6M9 2v3',
    cancel: 'M3 2 8 7l5-5 1 1-5 5 5 5-1 1-5-5-5 5-1-1 5-5-5-5z',
    copy: 'M1 1h9v3M5 11H1V1M5 5h10v10H5zM7 8h6M7 11h6',
    undo: 'M5 2 1 6l4 4V7h5l3 3v3h-3M5 5h6l4 4v5h-3',
    redo: 'M11 2l4 4-4 4V7H6l-3 3v3h3M11 5H5L1 9v5h3',
    refresh: 'M13 5 11 2H5L2 5v3M10 5h4V1M3 11l2 3h6l3-3V8M6 11H2v4',
    close: 'M1 1h14v14H1zM1 4h14M5 7l6 5m0-5-6 5',
    'move-up': 'M8 1 2 7h4v5h4V7h4zM2 15h12',
    'move-down': 'M2 1h12M6 4h4v5h4l-6 6-6-6h4z',
    home: 'M1 7 8 1l7 6M3 6v9h4v-5h3v5h3V6',
    menu: 'M1 2h14v12H1zM4 5h8M4 8h8M4 11h8',
    back: 'M7 2 1 8l6 6v-4h8V6H7z',
    forward: 'M9 2l6 6-6 6v-4H1V6h8z',
    first: 'M2 3v10M13 3 6 8l7 5z',
    previous: 'M11 2 4 8l7 6z',
    next: 'M5 2l7 6-7 6z',
    last: 'M14 3v10M3 3l7 5-7 5z',
    expand: 'M2 5h12l-6 6z',
    collapse: 'M2 11h12L8 5z',
    'apply-query': 'M1 2h12v4M3 5h6M3 8h4M3 11h3M7 11l3 3 5-7',
    search: 'M4 1h5l3 3v5l-3 3H4l-3-3V4zM10 10l5 5',
    filter: 'M1 2h14v3L10 9v5l-4 1V9L1 5z',
    sort: 'M4 1v14m-3-3 3 3 3-3M12 15V1m-3 3 3-3 3 3',
    'sort-ascending': 'M3 14V2L1 4m2-2 2 2M8 3h3M8 8h5M8 13h7',
    'sort-descending': 'M3 2v12l-2-2m2 2 2-2M8 3h7M8 8h5M8 13h3',
    select: 'M1 1h14v14H1zM4 8l3 3 5-6',
    'clear-selection': 'M1 1h14v14H1zM5 5l6 6m0-6-6 6',
    success: 'M5 1h6l4 4v6l-4 4H5l-4-4V5zM4 8l3 3 5-6',
    error: 'M5 1h6l4 4v6l-4 4H5l-4-4V5zM5 5l6 6m0-6-6 6',
    warning: 'M8 1 1 14h14zM8 5v4M8 11v1',
    info: 'M5 1h6l4 4v6l-4 4H5l-4-4V5zM8 4v1M6 7h2v5h2',
    pending: 'M3 1h10M3 15h10M4 2v4l8 4v4M12 2v4l-8 4v4M6 13h4',
    loading: 'M8 1v3M13 3l-2 2M15 8h-3M13 13l-2-2M8 15v-3M3 13l2-2M1 8h3',
    disabled: 'M5 1h6l4 4v6l-4 4H5l-4-4V5zM3 3l10 10',
    'read-only': 'M4 6V3l2-2h4l2 2v3M2 6h12v9H2zM8 9v3',
    draft: 'M2 1h8l4 4v10H2zM10 1v5h4M4 8h8M4 11h5',
    unknown: 'M5 1h6l4 4v6l-4 4H5l-4-4V5zM5 5l2-1h2l2 2-3 3v1M8 12v1',
    unset: 'M5 1H1v4M11 1h4v4M1 11v4h4M11 15h4v-4M5 8h6',
    null: 'M6 2h4l2 3v6l-2 3H6l-2-3V5zM2 14 14 2',
    empty: 'M1 4h14v8H1z',
    value: 'M1 4h14v8H1zM4 7h8M4 9h5',
    clear: 'M2 10 10 2l5 5-7 7H6zM5 7l6 6M9 14h6',
    reveal: 'M1 8 5 4h6l4 4-4 4H5zM6 6h4v4H6z',
    file: 'M3 1h6l4 4v10H3zM9 1v5h4M5 8h6M5 11h6',
    folder: 'M1 3h5l2 2h7v9H1zM1 7h14',
    upload: 'M8 1 3 6h3v5h4V6h3zM1 10v5h14v-5',
    download: 'M6 1h4v5h3l-5 5-5-5h3zM1 10v5h14v-5',
    print: 'M4 1h8v4M3 12H1V5h14v7h-2M4 10h8v5H4zM12 7h1',
    export: 'M7 1H1v14h14V9M6 10l8-8M9 2h5v5',
    attachment: 'M6 6 11 1h2l2 2v3L6 15H3l-2-2v-3l9-9M5 11l6-6',
} satisfies Record<OfficialIconName, string>);

@Component({
    selector: 'aur-vintage-icon',
    template: `@if (path(); as d) {
        <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1"
            stroke-linecap="square"
            stroke-linejoin="miter"
            stroke-miterlimit="2"
            shape-rendering="crispEdges"
            aria-hidden="true"
            focusable="false"
        >
            <path [attr.d]="d" />
        </svg>
    }`,
    styles: [':host{display:inline-flex}svg{display:block;width:1em;height:1em}'],
})
export class VintageIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
    protected readonly path = computed(() =>
        Object.hasOwn(paths, this.context().name)
            ? paths[this.context().name as OfficialIconName]
            : undefined,
    );
    constructor() {
        effect(() => {
            if (!this.path()) this.unavailable.emit();
        });
    }
}

export const VINTAGE_ICONS = Object.freeze(
    Object.fromEntries(OFFICIAL_ICON_NAMES.map((name) => [name, VintageIcon])),
) as Readonly<Record<OfficialIconName, typeof VintageIcon>>;
