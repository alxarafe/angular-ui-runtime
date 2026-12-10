/** SPDX-License-Identifier: Apache-2.0; public presentation contracts only. */
import {
    formatAurValue,
    type AurValueFormat,
    type GridColumn,
} from '../../projects/ui-runtime/src/public-api.js';
const formats: readonly AurValueFormat[] = [
    { kind: 'integer' },
    { kind: 'decimal', allowExponent: true },
    { kind: 'currency', currency: 'EUR', currencyDisplay: 'code' },
    { kind: 'currency', currency: 'EUR', precision: 2, currencyPosition: 'after' },
    { kind: 'percent', input: 'ratio' },
    { kind: 'percent', input: 'percentage' },
    { kind: 'date' },
    { kind: 'time', hourCycle: 'h23' },
    { kind: 'datetime', zone: 'preserve-offset' },
    { kind: 'datetime', zone: 'convert', timeZone: 'Europe/Madrid' },
];
const column: GridColumn = {
    id: 'amount',
    field: 'amount',
    label: 'Amount',
    valueFormat: formats[0],
};
void column;
for (const spec of formats) formatAurValue('1', 'en-GB', spec);
// @ts-expect-error Currency is explicit.
const currency: AurValueFormat = { kind: 'currency' };
// @ts-expect-error Percentage semantics are explicit.
const percent: AurValueFormat = { kind: 'percent' };
// @ts-expect-error DATETIME has no implicit timezone policy.
const datetime: AurValueFormat = { kind: 'datetime' };
// @ts-expect-error Rounding is not part of this exact presentation API.
const rounded: AurValueFormat = { kind: 'decimal', maximumFractionDigits: 2 };
void [currency, percent, datetime, rounded];
