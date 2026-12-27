/** SPDX-License-Identifier: Apache-2.0
 * Encapsulated CSS only. Public tokens are consumed, never defaulted on hosts:
 * ancestor and per-instance custom properties therefore retain natural inheritance.
 */
export const visualScopeStyles = `
    :where(:host) {
        color: var(--aur-text, inherit);
        font-family: var(--aur-font-family, inherit);
        font-size: var(--aur-font-size, var(--_aur-theme-font-size, inherit));
        line-height: var(--aur-line-height, var(--_aur-theme-line-height, inherit));
    }
`;
export const visualControlStyles = `
    input, textarea, select, button, summary {
        font: inherit;
        border-radius: var(--aur-radius, 0.3rem);
    }
    :where(input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled)) {
        color: var(--aur-control-text, var(--aur-text, var(--theme-text, revert)));
    }
    input:not([type='checkbox']), textarea, select {
        min-height: var(--aur-control-min-height, var(--_aur-theme-control-min-height, 2.25rem));
        padding: var(--aur-control-padding, 0.4rem 0.55rem);
        background: var(--aur-control-surface, var(--aur-surface, var(--theme-surface, Field)));
        border-style: solid;
        border-color: var(--aur-control-border, var(--aur-border, var(--theme-border, ButtonBorder)));
        border-width: var(--aur-border-width, var(--_aur-theme-border-width, 1px));
    }
    :where(summary) {
        color: var(--aur-control-text, var(--aur-text, inherit));
        box-sizing: border-box;
        min-block-size: max(24px, var(--aur-control-min-height, var(--_aur-theme-control-min-height, 1.75rem)));
        min-inline-size: 24px;
        padding: var(--aur-control-padding, 0.2rem 0.35rem);
    }
    :where(button) {
        box-sizing: border-box;
        border: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid var(--aur-control-border, var(--aur-border, var(--theme-border, ButtonBorder)));
        background: var(--aur-control-surface, var(--aur-surface, var(--theme-surface, ButtonFace)));
        cursor: pointer;
    }
    :where(button:disabled) { cursor: default; }
    :where(select:has(> option[value='']:disabled:checked)) {
        color: var(--aur-control-placeholder, var(--aur-control-text, var(--aur-text, revert)));
    }
    input::placeholder, textarea::placeholder {
        color: var(--aur-control-placeholder, var(--aur-text-secondary, GrayText));
    }
    input[type='checkbox'] { accent-color: var(--aur-control-accent, var(--aur-accent, var(--_aur-theme-control-accent, auto))); }
    :where(input[readonly], textarea[readonly]) { background: var(--aur-read-only-surface, var(--aur-control-surface, var(--aur-surface, var(--theme-surface, Field)))); }
    :where(input, textarea, select, button, summary, a, [role='button'], [role='menuitem'], [role='tab']):is(:disabled, [aria-disabled='true']) {
        opacity: var(--aur-disabled-opacity, var(--_aur-theme-disabled-opacity, 0.65));
        color: var(--aur-disabled-text, var(--_aur-theme-disabled-text, revert));
    }
    button:enabled:hover, summary:hover { background: var(--aur-hover-surface, var(--_aur-theme-hover-surface, var(--theme-code, ButtonFace))); }
    summary:hover { color: var(--aur-control-text, var(--aur-text, var(--theme-text, ButtonText))); }
    button:enabled:active { background: var(--aur-active-surface, var(--theme-code, ButtonFace)); }
    [aria-current='page'], [aria-selected='true'] {
        background: var(--aur-selected-surface, var(--_aur-theme-selected-surface, var(--theme-code, revert)));
        color: var(--aur-selected-text, var(--aur-control-text, var(--aur-text, var(--theme-text, inherit))));
    }
    :focus-visible {
        outline: var(--aur-focus-width, var(--_aur-theme-focus-width, 3px)) solid var(--aur-focus-color, var(--theme-focus, currentColor));
        outline-offset: var(--aur-focus-offset, var(--_aur-theme-focus-offset, 2px));
    }
    label { font-size: var(--aur-label-size, var(--_aur-theme-label-size, inherit)); font-weight: var(--aur-label-weight, inherit); }
    h2, h3, legend { font-weight: var(--aur-strong-weight, revert); }
    small, [role='status'] { font-size: var(--aur-secondary-size, var(--_aur-theme-secondary-size, inherit)); }
    @media (forced-colors: active) {
        input:focus-visible, textarea:focus-visible, select:focus-visible, button:focus-visible, summary:focus-visible, :host:focus-visible { outline-color: Highlight; }
    }
`;

/** Geometry common to ordinary action buttons; placement remains local. */
export const visualActionLayoutStyles = `
    button {
        min-height: var(--aur-control-min-height, var(--_aur-theme-control-min-height, 2.25rem));
        font: inherit;
        padding: var(--aur-control-padding, 0.5rem);
        max-width: 100%;
        white-space: normal;
        overflow-wrap: anywhere;
    }
`;

/** Neutral native-table geometry. Keep list/detail density as a local default. */
export const visualGridTableStyles = `
    :host { display: block; min-width: 0; max-width: 100%; }
    .scroll { overflow-x: auto; max-width: 100%; padding: var(--aur-space-1, .25rem); }
    table { border-collapse: collapse; width: 100%; min-width: var(--aur-grid-min-width, auto); }
    th, td {
        padding: var(--aur-cell-padding, .25rem .5rem);
        border-bottom: var(--aur-border-width, var(--_aur-theme-border-width, 1px)) solid var(--aur-border, var(--theme-border, currentColor));
        text-align: start;
        white-space: var(--aur-grid-white-space, inherit);
        overflow-wrap: var(--aur-grid-overflow-wrap, break-word);
        word-break: var(--aur-grid-word-break, inherit);
    }
    thead th {
        background: var(--aur-surface-secondary, var(--theme-code, transparent));
        color: var(--aur-text, var(--theme-text, inherit));
    }
    tbody tr[aria-selected=true] { background: var(--aur-selected-surface, var(--_aur-theme-selected-surface, var(--theme-code, transparent))); }
    caption { text-align: start; font-weight: bold; padding: var(--aur-cell-padding, .5rem); }
    td, th { vertical-align: middle; }
`;
