/** SPDX-License-Identifier: Apache-2.0 */
/** Editing text remains exact and ungrouped; the exchange is reversible even for invalid drafts. */
export function numericEditingText(text: string, separator = '.'): string {
    if (separator === '.') return text;
    return Array.from(text, (character) =>
        character === '.' ? separator : character === separator ? '.' : character,
    ).join('');
}

export function numericDecimalSeparator(locale: string): string {
    return (
        new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
            .formatToParts(1.1)
            .find((part) => part.type === 'decimal')?.value ?? '.'
    );
}
