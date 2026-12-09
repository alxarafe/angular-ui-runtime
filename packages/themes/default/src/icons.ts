/** SPDX-License-Identifier: Apache-2.0
 * Original AUR reference drawings, authored for AUR-THEME-ICONS-001.
 * Reviewed against AUR-theme-design-v1 (Default catalog, 53 semantic icons).
 * No third-party artwork, fonts or external resources.
 */
import { Component, computed, effect, input, output } from '@angular/core';
import {
    OFFICIAL_ICON_NAMES,
    type OfficialIconName,
    type IconPresentation,
    type IconRenderContext,
} from '@alxarafe/ui-runtime';

const paths = Object.freeze({
    add: 'M12 4v16M4 12h16',
    remove: 'M4 12h16',
    edit: 'M4 16 15 5l4 4L8 20H4v-4M13 7l4 4',
    save: 'M4 3h13l4 4v14H3V3h1M7 3v6h10V3M7 21v-8h10v8',
    cancel: 'M4 4l16 16M20 4 4 20',
    copy: 'M8 8h13v13H8zM16 8V3H3v13h5',
    undo: 'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12',
    redo: 'M16 4 21 9l-5 5M21 9H10a6 6 0 0 0 0 12',
    refresh: 'M20 9a8 8 0 0 0-14-4L3 8M3 3v5h5M4 15a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
    close: 'M6 6h12v12H6zM9 9l6 6m0-6-6 6',
    'move-up': 'M12 20V4m-6 6 6-6 6 6M4 20h16',
    'move-down': 'M12 4v16m-6-6 6 6 6-6M4 4h16',
    home: 'M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',
    menu: 'M3 5h18M3 12h18M3 19h18',
    back: 'M20 12H4m7-7-7 7 7 7',
    forward: 'M4 12h16m-7-7 7 7-7 7',
    first: 'M4 4v16m15-15-9 7 9 7V5z',
    previous: 'M15 4 7 12l8 8',
    next: 'M9 4l8 8-8 8',
    last: 'M20 4v16M5 5l9 7-9 7V5z',
    expand: 'M5 8l7 7 7-7',
    collapse: 'M5 16l7-7 7 7',
    'apply-query': 'M3 4h12M3 9h9M3 14h6m2 3 4 4 7-9',
    search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-2 4 7 7',
    filter: 'M3 4h18l-7 8v7l-4 2v-9L3 4z',
    sort: 'M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4',
    'sort-ascending': 'M5 21V3M2 6l3-3 3 3M12 5h3m-3 7h6m-6 7h9',
    'sort-descending': 'M5 3v18m-3-3 3 3 3-3M12 5h9m-9 7h6m-6 7h3',
    select: 'M3 3h18v18H3zM6 12l4 4 8-8',
    'clear-selection': 'M3 3h18v18H3zM8 8l8 8m0-8-8 8',
    success: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M7 12l3 3 7-7',
    error: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 8l8 8m0-8-8 8',
    warning: 'M12 3 2 21h20L12 3zM12 9v5m0 3v1',
    info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v6m0-10v1',
    pending: 'M6 3h12M6 21h12M7 3v4l10 10v4M17 3v4L7 17v4',
    loading: 'M12 3a9 9 0 1 1-9 9M12 3v3M3 12h3',
    disabled: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M6 6l12 12',
    'read-only': 'M6 10V7a6 6 0 0 1 12 0v3M4 10h16v11H4zM12 14v3',
    draft: 'M4 3h11l5 5v13H4V3m11 0v6h5M7 13h8M7 17h5',
    unknown: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 8a3 3 0 0 1 6 0c0 3-3 2-3 5m0 4v1',
    unset: 'M7 3H3v4m14-4h4v4M3 17v4h4m10 0h4v-4M8 12h8',
    null: 'M16 12a4 6 0 1 1-8 0 4 6 0 0 1 8 0M5 20 19 4',
    empty: 'M3 6h18v12H3z',
    value: 'M3 6h18v12H3zM7 12h10M7 9v6',
    clear: 'M3 14 12 3l9 8-8 10H9l-6-7m4-4 10 8M13 21h8',
    reveal: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12m13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    file: 'M5 2h9l5 5v15H5V2m9 0v6h5',
    folder: 'M2 6h8l2 3h10v12H2V6',
    upload: 'M12 17V3m-6 6 6-6 6 6M3 15v6h18v-6',
    download: 'M12 3v14m-6-6 6 6 6-6M3 15v6h18v-6',
    print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
    export: 'M12 3H3v18h18v-9M10 14 21 3m-7 0h7v7',
    attachment: 'M9 8l6-5a4 4 0 0 1 6 6L10 20a5 5 0 0 1-7-7l10-10m-5 9 7-7a2 2 0 0 1 3 3l-8 8',
} satisfies Record<OfficialIconName, string>);

@Component({
    selector: 'aur-default-icon',
    template: `@if (path(); as d) {
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-miterlimit="2"
            aria-hidden="true"
            focusable="false"
        >
            <path [attr.d]="d" />
        </svg>
    }`,
    styles: [':host{display:inline-flex}svg{display:block;width:1em;height:1em}'],
})
export class DefaultIcon implements IconPresentation {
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
export const DEFAULT_ICONS = Object.freeze(
    Object.fromEntries(OFFICIAL_ICON_NAMES.map((name) => [name, DefaultIcon])),
) as Readonly<Record<OfficialIconName, typeof DefaultIcon>>;
