/** SPDX-License-Identifier: Apache-2.0 */
// Owned controls consume public tokens at the point of use; no global overrides.
export const classicMenuStyles = `
    :host {
        display: block; min-width: 0; max-width: 100%; overflow-wrap: anywhere;
        font: inherit; color: var(--aur-text, inherit);
    }
    :is(button, a, summary) {
        box-sizing: border-box; max-width: 100%; white-space: normal;
        overflow-wrap: anywhere; font: inherit; text-align: start;
        min-height: var(--aur-control-min-height, 2.75rem);
        padding: var(--aur-control-padding, .5rem);
        border: var(--aur-border-width, 1px) solid var(--aur-control-border, var(--aur-border, var(--theme-border, #484848)));
        border-radius: var(--aur-radius, 0);
        background: var(--aur-control-surface, var(--aur-surface, var(--theme-code, #c0c0c0)));
        color: var(--aur-control-text, var(--aur-text, var(--theme-text, #161616)));
        box-shadow: inset 1px 1px #fff, inset -1px -1px #808080;
    }
    a { display: inline-block; text-decoration: none; }
    button { cursor: pointer; }
    :is(button:disabled, [aria-disabled='true']) {
        opacity: var(--aur-disabled-opacity, .65); cursor: default;
    }
    :is(button:enabled, a, summary:not([aria-disabled='true'])):hover:not([aria-current='page']):not(details[open] > summary) {
        background: var(--aur-hover-surface, var(--theme-surface, #fff));
    }
    :is(button:enabled, a, summary):active:not([aria-current='page']):not(details[open] > summary) {
        background: var(--aur-active-surface, var(--theme-code, #c0c0c0));
        box-shadow: inset 1px 1px #808080, inset -1px -1px #fff;
    }
    [aria-current='page'], details[open] > summary {
        background: var(--aur-selected-surface, var(--aur-accent, var(--theme-accent, #000080)));
        color: var(--aur-selected-text, var(--theme-on-accent, #fff));
        box-shadow: none;
    }
    :focus-visible {
        outline: var(--aur-focus-width, 3px) solid var(--aur-focus-color, var(--theme-focus, #000080));
        outline-offset: var(--aur-focus-offset, 2px);
    }
    @media (forced-colors: active) {
        :is(button, a, summary), :is(button, a, summary):active { box-shadow: none; }
        [aria-current='page']:not(:focus-visible), details[open] > summary:not(:focus-visible) {
            outline: 1px solid Highlight; outline-offset: -1px;
        }
        :focus-visible { outline-color: Highlight; }
    }
`;
