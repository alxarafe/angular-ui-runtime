import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createAurMoneyProfile,
    formatAurValue,
    validateField,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';

const policy = { required: true, nullable: false, allowExponent: false };
const path = [{ kind: 'property', name: 'price' }];
const check = (profile, value) =>
    validateField({ definition: profile.definition, input: { kind: 'value', value }, path });

for (const [currency, minor] of [
    ['EUR', 2],
    ['JPY', 0],
    ['KWD', 3],
    ['USD', 2],
]) {
    for (const precision of [0, 2]) {
        test(`${currency} + ${precision}: shared monetary scale, exact validation and display`, () => {
            const profile = createAurMoneyProfile({ currency, precision }, policy);
            const scale = minor + precision;
            const text = scale ? `12.${'1'.repeat(scale)}` : '12';
            const invalid = `12.${'1'.repeat(scale + 1)}`;
            assert.equal(profile.scale, scale);
            assert.equal(profile.definition.constraints.scale, scale);
            assert.equal(check(profile, text).parsed.value, text);
            assert.equal(check(profile, text + (scale ? '0' : '.0')).state, 'valid');
            assert.deepEqual(
                check(profile, invalid).issues.map((issue) => issue.code),
                ['scale'],
            );
            assert.equal(
                formatAurValue('12', 'en-GB', profile.format),
                new Intl.NumberFormat('en-GB', {
                    style: 'currency',
                    currency,
                    minimumFractionDigits: scale,
                    maximumFractionDigits: scale,
                }).format(12),
            );
            assert(formatAurValue(invalid, 'en-GB', profile.format).includes(invalid));
        });
    }
}

test('money profile preserves exact DECIMAL policies and display options', () => {
    const profile = createAurMoneyProfile(
        { currency: 'eur', precision: 2, currencyPosition: 'before', currencyDisplay: 'code' },
        { ...policy, nullable: true, constraints: { minimum: { value: '0' } } },
    );
    assert.equal(profile.format.currency, 'EUR');
    assert.equal(check(profile, '9007199254740993.1234').parsed.value, '9007199254740993.1234');
    assert.equal(check(profile, null).state, 'valid');
    assert.equal(check(profile, '-1').issues[0].code, 'minimum');
    assert.equal(check(profile, '1e2').issues[0].code, 'decimal-syntax');
    assert.equal(
        formatAurValue('12.34', 'es-ES', profile.format).replace(/\s/gu, ' '),
        'EUR 12,3400',
    );
});

test('invalid money metadata and conflicting scale fail explicitly', () => {
    for (const options of [
        { currency: 'EU' },
        { currency: 'EUR', precision: -1 },
        { currency: 'EUR', precision: 0.5 },
        { currency: 'EUR', precision: 99 },
        { currency: 'EUR', currencyPosition: 'left' },
        { currency: 'EUR', currencyDisplay: 'invalid' },
        { currency: 'EUR', scale: 2 },
    ])
        assert.throws(() => createAurMoneyProfile(options, policy), RangeError);
    assert.throws(
        () => createAurMoneyProfile({ currency: 'EUR' }, { ...policy, constraints: { scale: 2 } }),
        RangeError,
    );
});

test('money derivation rejects malformed decimal restrictions instead of repairing them', () => {
    for (const constraints of [null, false, 0, [], { minimum: null }, { unknown: true }])
        assert.throws(
            () => createAurMoneyProfile({ currency: 'EUR' }, { ...policy, constraints }),
            RangeError,
        );
});

test('money derivation preserves non-enumerable own restrictions admitted by validation', () => {
    const constraints = Object.defineProperty({}, 'minimum', { value: { value: '100' } });
    const restricted = Object.defineProperty({ ...policy }, 'constraints', { value: constraints });
    const profile = createAurMoneyProfile({ currency: 'EUR' }, restricted);
    assert.deepEqual(
        check(profile, '99').issues.map((issue) => issue.code),
        ['minimum'],
    );
    assert.equal(check(profile, '100').state, 'valid');
    assert.equal(profile.definition.constraints.scale, 2);
});
