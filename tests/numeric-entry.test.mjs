import assert from 'node:assert/strict';
import test from 'node:test';
import {
    numericDecimalSeparator,
    numericEditingText,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/numeric-entry.js';
import { moneyEditingText } from '../out-tsc/tests/projects/ui-runtime/src/editor/money-editor.js';

test('decimal editing uses the regional separator without grouping or floating point', () => {
    assert.equal(numericDecimalSeparator('es-ES'), ',');
    assert.equal(numericDecimalSeparator('en-US'), '.');
    assert.equal(numericDecimalSeparator('ar-EG-u-nu-arab'), '٫');
    assert.equal(numericEditingText('9007199254740993.0001', ','), '9007199254740993,0001');
    assert.equal(numericEditingText('9007199254740993,0001', ','), '9007199254740993.0001');
    assert.equal(numericEditingText('18446744073709551615', '.'), '18446744073709551615');
});

test('money shares the same reversible exact numeric editing operation', () => {
    assert.equal(moneyEditingText, numericEditingText);
    for (const separator of ['.', ',', '٫']) {
        for (const value of ['', '-', '1.', '1,2.3', '1..2', '1e-2', '18446744073709551615']) {
            assert.equal(
                numericEditingText(numericEditingText(value, separator), separator),
                value,
            );
        }
    }
});
