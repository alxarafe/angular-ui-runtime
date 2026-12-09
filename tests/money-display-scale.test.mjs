import assert from 'node:assert/strict';
import test from 'node:test';
import { formatAurValue as format } from '../out-tsc/tests/projects/ui-runtime/src/i18n/value-format.js';

const eur = {
    kind: 'currency',
    currency: 'EUR',
    currencyDisplay: 'symbol',
    currencyPosition: 'after',
};
const normalized = (value, locale, spec) => format(value, locale, spec).replace(/\s/gu, ' ');

test('EUR displays a uniform monetary scale independently of stored trailing zeros', () => {
    for (const value of ['2000', '2000.0', '2000.00', '2000.0000']) {
        assert.equal(normalized(value, 'es-ES', eur), '2.000,00 €');
        assert.equal(normalized(value, 'es-ES', { ...eur, precision: 2 }), '2.000,0000 €');
    }
    assert.equal(normalized('12.345600', 'es-ES', { ...eur, precision: 2 }), '12,3456 €');
    assert.equal(normalized('12.3400', 'es-ES', { ...eur, minimumFractionDigits: 3 }), '12,340 €');
});

test('JPY and KWD derive display scale from minor units and additional precision', () => {
    for (const [currency, scale] of [
        ['JPY', 0],
        ['KWD', 3],
    ]) {
        for (const precision of [0, 2]) {
            const spec = { kind: 'currency', currency, currencyDisplay: 'code', precision };
            const expected = new Intl.NumberFormat('en-GB', {
                style: 'currency',
                currency,
                currencyDisplay: 'code',
                minimumFractionDigits: scale + precision,
                maximumFractionDigits: scale + precision,
            }).format(12);
            assert.equal(format('12.0000000', 'en-GB', spec), expected);
        }
    }
});

test('monetary presentation never rounds significant digits or loses negative zero', () => {
    const spec = { ...eur, useGrouping: false };
    assert.equal(normalized('12.3456700', 'es-ES', spec), '12,34567 €');
    assert.equal(
        normalized('9007199254740993.123456789000', 'es-ES', spec),
        '9007199254740993,123456789 €',
    );
    assert.equal(normalized('-0.0000', 'es-ES', spec), '-0,00 €');
    assert.equal(normalized('1.23400e1', 'es-ES', { ...spec, allowExponent: true }), '12,34 €');
    assert.equal(format('1.2300', 'es-ES', { kind: 'decimal' }), '1,2300');
    assert.equal(
        format('1.2300', 'es-ES', { kind: 'percent', input: 'percentage' }).replace(/\s/gu, ' '),
        '1,2300 %',
    );
});
