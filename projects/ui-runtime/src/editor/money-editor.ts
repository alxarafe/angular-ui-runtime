/** SPDX-License-Identifier: Apache-2.0 */
import type { AurMoneyProfile } from '../i18n/money-profile.js';

/** Display metadata only: the editable text and emitted input remain exact decimal strings. */
export interface EditorMoneyAdornment {
    readonly currency: string;
    readonly label: string;
    readonly position: 'before' | 'after';
    readonly scale: number;
    /** Separator used by the presentation; omitted means canonical point. */
    readonly decimalSeparator?: string;
}

export function moneyEditorAdornment(
    profile: AurMoneyProfile,
    locale: string,
): EditorMoneyAdornment {
    const format = profile.format;
    const parts = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: format.currency,
        currencyDisplay: format.currencyDisplay ?? 'symbol',
    }).formatToParts(0);
    const currency = parts.findIndex((part) => part.type === 'currency');
    const integer = parts.findIndex((part) => part.type === 'integer');
    const position = format.currencyPosition ?? 'auto';
    return {
        currency: format.currency,
        // A currency name inflects with the value. Use the stable code while editing.
        label:
            format.currencyDisplay === 'name'
                ? format.currency
                : (parts[currency]?.value ?? format.currency),
        position: position === 'auto' ? (currency < integer ? 'before' : 'after') : position,
        scale: profile.scale,
    };
}

/** Localized editing deliberately has no grouping and retains ASCII digits.
 * Exchange both separators, not just one: invalid drafts remain reversible and
 * a grouping point in a comma locale can never silently become a decimal point.
 * The same operation encodes and decodes; no floating-point conversion occurs.
 */
export function moneyEditingText(text: string, separator = '.'): string {
    if (separator === '.') return text;
    return Array.from(text, (character) =>
        character === '.' ? separator : character === separator ? '.' : character,
    ).join('');
}

export function moneyDecimalSeparator(currency: string, locale: string): string {
    return (
        new Intl.NumberFormat(locale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
        })
            .formatToParts(1.1)
            .find((part) => part.type === 'decimal')?.value ?? '.'
    );
}
