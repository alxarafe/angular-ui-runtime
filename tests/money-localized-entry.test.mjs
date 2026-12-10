import assert from 'node:assert/strict';
import test from 'node:test';
import {
    moneyDecimalSeparator,
    moneyEditingText,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/money-editor.js';
test('money editing derives regional separators without imposing currency scale', () => {
    assert.equal(moneyDecimalSeparator('EUR', 'es-ES'), ',');
    assert.equal(moneyDecimalSeparator('USD', 'en-US'), '.');
    assert.equal(moneyDecimalSeparator('JPY', 'fr-FR'), ',');
    assert.equal(moneyDecimalSeparator('EUR', 'ar-EG-u-nu-arab'), '٫');
});

test('money editing round trips exact and incomplete decimal strings', () => {
    for (const separator of ['.', ',', '٫']) {
        for (const text of [
            '',
            '-',
            '+',
            '.',
            '-.',
            '12.',
            '00012.3400',
            '-9007199254740993.1234567890123456789',
            '1e-2',
            '1,2.3',
            '1..2',
            '1٫2',
            'bad',
            ' 12.3 ',
        ]) {
            assert.equal(moneyEditingText(moneyEditingText(text, separator), separator), text);
        }
    }
    assert.equal(moneyEditingText('12.3400', ','), '12,3400');
    assert.equal(moneyEditingText('12,3400', ','), '12.3400');
    assert.equal(moneyEditingText('12٫3400', '٫'), '12.3400');
    assert.equal(moneyEditingText('1.234', ','), '1,234');
    assert.equal(moneyEditingText('1,2,3', ','), '1.2.3');
});
