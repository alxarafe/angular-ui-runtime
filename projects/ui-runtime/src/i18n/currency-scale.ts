/** SPDX-License-Identifier: Apache-2.0 */
/** Currency minor units are independent of the active locale. No amount is converted. */
export function currencyScale(currency: string, precision = 0): number {
    if (typeof currency !== 'string' || !/^[A-Za-z]{3}$/.test(currency))
        throw new RangeError('Explicit currency required');
    if (!Number.isInteger(precision) || precision < 0 || precision > 100)
        throw new RangeError('Invalid additional currency precision');
    const minorUnits = new Intl.NumberFormat('en', {
        style: 'currency',
        currency,
    }).resolvedOptions().minimumFractionDigits!;
    const scale = minorUnits + precision;
    if (scale > 100) throw new RangeError('Currency fractional scale exceeds 100');
    return scale;
}
