/** SPDX-License-Identifier: Apache-2.0
 * Encapsulated CSS only. Public tokens are consumed, never defaulted on hosts:
 * ancestor and per-instance custom properties therefore retain natural inheritance.
 */
export const visualScopeStyles = `
    :where(:host) {
        color: var(--aur-text, inherit);
        font-family: var(--aur-font-family, inherit);
        font-size: var(--aur-font-size, inherit);
        line-height: var(--aur-line-height, inherit);
    }
`;
export const visualControlStyles = `
    input, textarea, select, button, summary {
        font: inherit;
        border-radius: var(--aur-radius, revert);
    }
    :where(input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled), summary) {
        color: var(--aur-control-text, var(--aur-text, revert));
    }
    input:not([type='checkbox']), textarea, select {
        min-height: var(--aur-control-min-height, auto);
        padding: var(--aur-control-padding, revert);
        background: var(--aur-control-surface, var(--aur-surface, Field));
        border-color: var(--aur-control-border, var(--aur-border, revert));
        border-width: var(--aur-border-width, revert);
    }
    :where(select:has(> option[value='']:disabled:checked)) {
        color: var(--aur-control-placeholder, var(--aur-control-text, var(--aur-text, revert)));
    }
    input::placeholder, textarea::placeholder {
        color: var(--aur-control-placeholder, var(--aur-text-secondary, GrayText));
    }
    input[type='checkbox'] { accent-color: var(--aur-control-accent, var(--aur-accent, auto)); }
    :where(input[readonly], textarea[readonly]) { background: var(--aur-read-only-surface, var(--aur-control-surface, var(--aur-surface, Field))); }
    :disabled, [aria-disabled='true'] { opacity: var(--aur-disabled-opacity, 1); }
    button:hover, summary:hover { background: var(--aur-hover-surface, revert); }
    button:active { background: var(--aur-active-surface, revert); }
    [aria-current='page'], [aria-selected='true'] {
        background: var(--aur-selected-surface, revert);
        color: var(--aur-selected-text, var(--aur-control-text, inherit));
    }
    :focus-visible {
        outline: var(--aur-focus-width, 3px) solid var(--aur-focus-color, currentColor);
        outline-offset: var(--aur-focus-offset, 2px);
    }
    label { font-size: var(--aur-label-size, inherit); font-weight: var(--aur-label-weight, inherit); }
    h2, h3, legend { font-weight: var(--aur-strong-weight, revert); }
    small, [role='status'] { font-size: var(--aur-secondary-size, inherit); }
    @media (forced-colors: active) {
        input:focus-visible, textarea:focus-visible, select:focus-visible, button:focus-visible, summary:focus-visible, :host:focus-visible { outline-color: Highlight; }
    }
`;
