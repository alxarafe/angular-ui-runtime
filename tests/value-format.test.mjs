import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    formatAurValue as format,
    AurI18n,
    AurFormatter,
    provideAurI18n,
    ListGrid,
    DetailGrid,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import { validateGrid } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js';
const decimal = { kind: 'decimal' };
const locales = ['en-GB', 'es-ES', 'hi-IN', 'ar-EG'];
const numericParts = (locale, text) => {
    const digits = Array.from({ length: 10 }, (_, n) =>
        new Intl.NumberFormat(locale, { useGrouping: false }).format(n),
    );
    return [...text]
        .map((char) => (digits.includes(char) ? String(digits.indexOf(char)) : char))
        .join('');
};
test('exact integer grouping, signs, capacities and numbering systems never use unsafe Number conversion', () => {
    const text = '18446744073709551615';
    for (const locale of locales) {
        assert.equal(
            format(text, locale, { kind: 'integer' }),
            new Intl.NumberFormat(locale).format(BigInt(text)),
        );
        assert.equal(
            format('-' + text, locale, { kind: 'integer' }),
            new Intl.NumberFormat(locale).format(-BigInt(text)),
        );
        assert.equal(
            format('9'.repeat(4096), locale, { kind: 'integer', useGrouping: false }),
            new Intl.NumberFormat(locale, { useGrouping: false }).format(BigInt('9'.repeat(4096))),
        );
    }
    assert.equal(format('123456789', 'hi-IN', { kind: 'integer' }), '12,34,56,789');
    assert.equal(format('123', 'en-GB', { kind: 'integer', numberingSystem: 'arab' }), '١٢٣');
    assert.match(format('-000', 'en-GB', { kind: 'integer' }), /^-0$/);
});
test('decimal textual Intl capability is verified exactly; represented scale and signed zero survive', () => {
    const exact = '9007199254740993.1234567890123456789000';
    for (const locale of locales) {
        const output = numericParts(
            locale,
            format(exact, locale, { ...decimal, useGrouping: false }),
        );
        assert.match(output, /9007199254740993/);
        assert(output.endsWith('1234567890123456789000'));
    }
    assert.equal(format('1.2300', 'es-ES', decimal), '1,2300');
    assert.equal(format('-0.0000', 'en-GB', decimal), '-0.0000');
    assert.equal(format('1.2300e2', 'en-GB', { ...decimal, allowExponent: true }), '123.00');
    assert.equal(
        format('1e-100', 'en-GB', { ...decimal, allowExponent: true }),
        '0.' + '0'.repeat(99) + '1',
    );
    assert.equal(
        format('1.' + '0'.repeat(99) + '1', 'en-GB', decimal),
        '1.' + '0'.repeat(99) + '1',
    );
    const original = Intl.NumberFormat.prototype.formatToParts;
    try {
        Intl.NumberFormat.prototype.formatToParts = function (value) {
            return original.call(this, typeof value === 'string' ? Number(value) : value);
        };
        assert.equal(
            format(exact, 'en-GB', decimal),
            exact,
            'older engines must fall back rather than round',
        );
    } finally {
        Intl.NumberFormat.prototype.formatToParts = original;
    }
});
test('currencies pad but do not round to minor units; percentage semantics are explicit and exact', () => {
    for (const currency of ['JPY', 'EUR', 'KWD']) {
        for (const locale of locales) {
            const output = numericParts(
                locale,
                format('1234.1234567890', locale, {
                    kind: 'currency',
                    currency,
                    currencyDisplay: 'code',
                    useGrouping: false,
                }),
            );
            assert(output.includes(currency));
            assert(output.includes('123456789'));
            assert(!output.includes('1234567890'));
        }
    }
    for (const locale of locales) {
        const a = format('0.1250', locale, { kind: 'percent', input: 'ratio' });
        const b = format('12.50', locale, { kind: 'percent', input: 'percentage' });
        assert.equal(a, b);
        assert.match(numericParts(locale, a), /12[.,٫]50/);
    }
    assert.match(format('1', 'en-GB', { kind: 'currency', currency: 'EUR' }), /1\.00/);
});
test('currency precision adds padding to minor units and explicit placement retains exact digits', () => {
    for (const [currency, scale] of [
        ['JPY', 0],
        ['EUR', 2],
        ['KWD', 3],
    ]) {
        for (const locale of locales) {
            for (const precision of [0, 2]) {
                const spec = { kind: 'currency', currency, currencyDisplay: 'code', precision };
                const expected = new Intl.NumberFormat(locale, {
                    style: 'currency',
                    currency,
                    currencyDisplay: 'code',
                    minimumFractionDigits: scale + precision,
                    maximumFractionDigits: scale + precision,
                }).format(12);
                assert.equal(format('12', locale, spec), expected);
            }
        }
    }
    const eur = { kind: 'currency', currency: 'EUR', currencyDisplay: 'code' };
    assert.equal(format('12.34', 'es-ES', { ...eur, precision: 2 }), '12,3400\u00a0EUR');
    assert.equal(format('12.3456', 'es-ES', { ...eur, precision: 0 }), '12,3456\u00a0EUR');
    assert.equal(
        format('-12.34', 'es-ES', { ...eur, currencyPosition: 'before' }),
        '-EUR\u00a012,34',
    );
    assert.equal(
        format('-12.34', 'en-GB', { ...eur, currencyPosition: 'after' }),
        '-12.34\u00a0EUR',
    );
    assert.equal(
        format('18446744073709551615.1234567890', 'en-GB', {
            ...eur,
            currencyPosition: 'after',
            useGrouping: false,
        }),
        '18446744073709551615.123456789\u00a0EUR',
    );
    assert.equal(
        format('12', 'en-GB', { ...eur, precision: 1, minimumFractionDigits: 5 }),
        'EUR\u00a012.00000',
    );
    for (const locale of ['ar-EG', 'hi-IN']) {
        for (const position of ['before', 'after']) {
            const output = numericParts(
                locale,
                format('-12.3400', locale, { ...eur, currencyPosition: position }),
            );
            const start = output.indexOf('12');
            assert(
                start >= 0 &&
                    output.includes('34') &&
                    !output.includes('3400') &&
                    output.includes('-'),
            );
            assert(
                position === 'before'
                    ? output.indexOf('EUR') < start
                    : output.indexOf('EUR') > start,
            );
        }
    }
});
test('civil dates, all supported years and timezone-free clocks preserve exact fractional digits', () => {
    for (const locale of locales) {
        for (const value of ['0001-01-01', '0099-12-31', '2000-02-29', '9999-12-31']) {
            assert.notEqual(format(value, locale, { kind: 'date' }), value);
        }
        const text = numericParts(
            locale,
            format('23:59:59.1234567', locale, { kind: 'time', hourCycle: 'h23' }),
        );
        assert(text.includes('23:59:59'));
        assert(text.endsWith('1234567'));
    }
    assert(format('0001-01-01', 'en-GB', { kind: 'date' }).includes('1'));
    assert(format('9999-12-31', 'en-GB', { kind: 'date' }).includes('9999'));
    assert(
        format('12:00:00.0000000', 'es-ES', { kind: 'time', hourCycle: 'h23' }).endsWith('0000000'),
    );
});
test('DATETIME uses explicit offset preservation or explicit IANA conversion, including DST and sub-millisecond precision', () => {
    for (const [value, timeZone] of [
        ['0001-01-01T00:00:00Z', 'America/New_York'],
        ['9999-12-31T23:59:59Z', 'Asia/Tokyo'],
    ])
        assert.equal(
            format(value, 'en-GB', { kind: 'datetime', zone: 'convert', timeZone }),
            value,
        );
    const value = '2024-03-31T01:30:00.1234567Z';
    const madrid = format(value, 'en-GB', {
        kind: 'datetime',
        zone: 'convert',
        timeZone: 'Europe/Madrid',
        hourCycle: 'h23',
    });
    assert(madrid.includes('03:30:00'));
    assert(madrid.includes('1234567'));
    const utc = format(value, 'en-GB', {
        kind: 'datetime',
        zone: 'convert',
        timeZone: 'UTC',
        hourCycle: 'h23',
    });
    assert(utc.includes('01:30:00'));
    const original = format('2024-01-01T00:15:00.1234567+14:00', 'es-ES', {
        kind: 'datetime',
        zone: 'preserve-offset',
        hourCycle: 'h23',
    });
    assert(original.includes('00:15:00'));
    assert(original.endsWith('+14:00'));
    assert(
        format('2024-10-27T01:30:00Z', 'en-GB', {
            kind: 'datetime',
            zone: 'convert',
            timeZone: 'Europe/Madrid',
            hourCycle: 'h23',
        }).includes('02:30:00'),
    );
    assert.notEqual(
        format('0001-01-01T00:00:00Z', 'en-GB', {
            kind: 'datetime',
            zone: 'convert',
            timeZone: 'UTC',
        }),
        '0001-01-01T00:00:00Z',
    );
});
test('bounded fallback is canonical and options reject ambiguity instead of enabling hidden rounding', () => {
    for (const [text, spec] of [
        ['9'.repeat(4097), { kind: 'integer' }],
        ['1e4096', { ...decimal, allowExponent: true }],
        ['1e-4096', { ...decimal, allowExponent: true }],
        ['1e999999999999999999999', { ...decimal, allowExponent: true }],
        ['0.' + '0'.repeat(101), decimal],
        ['1e2', decimal],
        [' 1', decimal],
        ['2023-02-29', { kind: 'date' }],
        ['0000-01-01', { kind: 'date' }],
        ['24:00:00', { kind: 'time' }],
        ['2024-01-01T12:00:00', { kind: 'datetime', zone: 'preserve-offset' }],
    ])
        assert.equal(format(text, 'en-GB', spec), text);
    assert.equal(format('1234', 'zz-ZZ', { kind: 'integer' }), '1234');
    assert.equal(format('1234', 'en-GB', { kind: 'integer', numberingSystem: 'foobar' }), '1234');
    for (const spec of [
        { kind: 'currency' },
        { kind: 'currency', currency: 'EU' },
        { kind: 'currency', currency: 'EUR', precision: -1 },
        { kind: 'currency', currency: 'EUR', precision: 1.5 },
        { kind: 'currency', currency: 'EUR', precision: 99 },
        { kind: 'currency', currency: 'EUR', currencyPosition: 'left' },
        { kind: 'decimal', precision: 2 },
        { kind: 'percent' },
        { kind: 'datetime' },
        { kind: 'datetime', zone: 'convert', timeZone: 'invalid zone' },
        { kind: 'decimal', maximumFractionDigits: 2 },
        { kind: 'decimal', minimumFractionDigits: 101 },
        { kind: 'integer', useGrouping: 'false' },
    ])
        for (const locale of ['en-GB', 'zz-ZZ'])
            assert.throws(() => format('1', locale, spec), RangeError);
    assert.throws(() => format('1', 'invalid_locale', decimal), RangeError);
    for (const locale of [undefined, null, [], ['es-ES'], ['zz-ZZ', 'en-GB'], {}, 42])
        assert.throws(() => format('1', locale, decimal), RangeError);
});
test('reactive locale, language independence and child injector isolation reuse AurI18n configuration', () => {
    const parent = Injector.create({ providers: provideAurI18n() });
    const child = Injector.create({ parent, providers: provideAurI18n({ locale: 'es-ES' }) });
    try {
        const a = parent.get(AurFormatter),
            b = child.get(AurFormatter),
            i = parent.get(AurI18n);
        const source = signal('1234.5000');
        const value = a.value(source, decimal);
        assert.equal(value(), '1,234.5000');
        assert.equal(b.format(source(), decimal), '1.234,5000');
        i.setLanguage('es');
        assert.equal(value(), '1,234.5000');
        i.setLocale('es-ES');
        assert.equal(value(), '1.234,5000');
        assert.equal(i.language(), 'es');
        i.setLocale('hi-IN');
        assert.equal(b.format(source(), decimal), '1.234,5000');
        source.set('12.5000');
        assert.equal(value(), '12.5000');
    } finally {
        child.destroy();
        parent.destroy();
    }
});
test('grid opt-in preserves canonical values, explicit custom text and read-only editor boundaries', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const list = runInInjectionContext(injector, () => new ListGrid());
        const detail = runInInjectionContext(injector, () => new DetailGrid());
        const row = { key: 'a', label: 'Consumer', values: { value: '1234.5000' } };
        const column = {
            id: 'value',
            field: 'value',
            label: 'Amount',
            artifact: 'field.DECIMAL',
            valueFormat: decimal,
        };
        detail.context = signal({
            id: 'grid',
            label: 'Grid',
            path: [{ kind: 'property', name: 'rows' }],
            columns: [column],
            rows: [row],
            ordered: false,
            readOnly: true,
            allowAdd: false,
            allowRemove: false,
            allowReorder: false,
        });
        assert.equal(list.displayCell(row, column), '1,234.5000');
        assert.equal(detail.cell(row, column).value, row.values.value);
        assert(detail.regionalCell(row, column));
        assert.equal(list.displayCell({ ...row, displayValues: { value: '' } }, column), '');
        injector.get(AurI18n).setLocale('es-ES');
        assert.equal(list.displayCell(row, column), '1.234,5000');
        assert.equal(row.values.value, '1234.5000');
        list.regionalCounts = signal(true);
        assert.equal(
            list.formatCount(123456),
            new Intl.NumberFormat('es-ES', { useGrouping: true }).format(123456n),
        );
        list.regionalCounts.set(false);
        assert.equal(list.formatCount(123456), '123456');
        assert(
            !detail.regionalCell(
                { ...row, contexts: { value: { documentInput: { kind: 'raw', text: '1e-' } } } },
                column,
            ),
        );
    } finally {
        injector.destroy();
    }
});
test('pure formatting loads without Angular and never depends on the host timezone', () => {
    const code = `import { registerHooks } from 'node:module'; registerHooks({resolve(s,c,n){if(s.includes('@angular'))throw Error('Angular'); return n(s,c);}}); const {formatAurValue:f}=await import('./out-tsc/tests/projects/ui-runtime/src/i18n/value-format.js'); console.log(JSON.stringify([f('2000-01-01','en-GB',{kind:'date'}),f('23:00:00.1234567','es-ES',{kind:'time'}),f('2024-03-31T01:30:00Z','en-GB',{kind:'datetime',zone:'convert',timeZone:'Europe/Madrid'})]));`;
    const run = (TZ) =>
        execFileSync(process.execPath, ['--input-type=module', '-e', code], {
            env: { ...process.env, TZ },
            encoding: 'utf8',
        });
    assert.equal(run('Pacific/Kiritimati'), run('America/Los_Angeles'));
});

test('read-only explicit grid presentation wins independently of formatting metadata and slot type', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const detail = runInInjectionContext(injector, () => new DetailGrid());
        const list = runInInjectionContext(injector, () => new ListGrid());
        const column = { id: 'value', field: 'value', label: 'Value', artifact: 'field.STRING' };
        const base = {
            id: 'custom',
            label: 'Custom',
            path: [{ kind: 'property', name: 'rows' }],
            columns: [column],
            ordered: false,
            readOnly: true,
            allowAdd: false,
            allowRemove: false,
            allowReorder: false,
        };
        detail.context = signal({ ...base, rows: [] });
        for (const [value, input] of [
            ['12.5000', { kind: 'value', value: '12.5000' }],
            [null, { kind: 'value', value: null }],
            [false, { kind: 'value', value: false }],
            ['', { kind: 'value', value: '' }],
            ['', { kind: 'absent' }],
            ['1e-', { kind: 'raw', text: '1e-' }],
        ]) {
            for (const text of ['Literal ñ李🙂', '']) {
                const row = {
                    key: 'a',
                    label: 'Row',
                    values: { value },
                    displayValues: { value: text },
                    contexts: { value: { documentInput: input } },
                };
                detail.context.set({ ...base, rows: [row] });
                for (const locale of locales) {
                    injector.get(AurI18n).setLocale(locale);
                    assert.equal(detail.regionalCell(row, column), true);
                    assert.equal(detail.displayCell(row, column), text);
                    assert.equal(list.displayCell(row, column), text);
                    assert.equal(detail.cell(row, column).value, value);
                    assert.equal(detail.cell(row, column).documentInput, input);
                }
                detail.context.set({ ...base, readOnly: false, rows: [row] });
                assert.equal(
                    detail.regionalCell(row, column),
                    false,
                    'custom presentation does not replace an editable cell',
                );
            }
        }
    } finally {
        injector.destroy();
    }
});

test('grid admission checks non-enumerable own custom display values', () => {
    const context = {
        id: 'grid',
        label: 'Grid',
        columns: [{ id: 'value', field: 'value', label: 'Value' }],
        rows: [],
    };
    for (const value of [null, undefined, 0, false, {}]) {
        const displayValues = Object.create(null, { value: { value } });
        assert.throws(() =>
            validateGrid({
                ...context,
                rows: [{ key: 'a', label: 'Row', values: { value: 'canonical' }, displayValues }],
            }),
        );
    }
    for (const text of ['', 'Literal']) {
        const displayValues = Object.create(null, { value: { value: text } });
        assert.doesNotThrow(() =>
            validateGrid({
                ...context,
                rows: [{ key: 'a', label: 'Row', values: { value: null }, displayValues }],
            }),
        );
    }
});

test('unsupported internal Intl offset-label and parts capabilities fall back without masking invalid zones', () => {
    const Native = Intl.DateTimeFormat;
    const value = '2024-01-01T00:00:00.1234567Z';
    const spec = { kind: 'datetime', zone: 'convert', timeZone: 'UTC' };
    try {
        Intl.DateTimeFormat = class extends Native {
            constructor(locale, options) {
                if (options?.timeZoneName === 'shortOffset')
                    throw new RangeError('Unsupported shortOffset');
                super(locale, options);
            }
        };
        assert.equal(format(value, 'en-GB', spec), value);
        assert.throws(
            () => format(value, 'en-GB', { ...spec, timeZone: 'invalid zone' }),
            RangeError,
        );
        Intl.DateTimeFormat = class extends Native {
            formatToParts() {
                throw new TypeError('Parts unavailable');
            }
        };
        assert.equal(format(value, 'en-GB', spec), value);
        assert.equal(format('2024-02-29', 'es-ES', { kind: 'date' }), '2024-02-29');
        assert.equal(format('23:59:59.1234567', 'es-ES', { kind: 'time' }), '23:59:59.1234567');
        Intl.DateTimeFormat = class extends Native {
            formatToParts() {
                return [];
            }
        };
        assert.equal(format('2024-02-29', 'es-ES', { kind: 'date' }), '2024-02-29');
        Intl.DateTimeFormat = class extends Native {
            constructor(locale, options) {
                super(locale, { ...options, hourCycle: 'h12' });
            }
        };
        assert.equal(
            format('23:59:59.1234567', 'es-ES', { kind: 'time', hourCycle: 'h23' }),
            '23:59:59.1234567',
        );
    } finally {
        Intl.DateTimeFormat = Native;
    }
});

test('precision review cross-checks signed decimals and percent meanings across decimal numbering systems', () => {
    function decode(text, locale, numberingSystem) {
        const nf = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
        const alphabet = Array.from({ length: 10 }, (_, n) => nf.format(n));
        const separator = nf.formatToParts(1.1).find((p) => p.type === 'decimal').value;
        const minus = nf.formatToParts(-1).find((p) => p.type === 'minusSign').value;
        const percent = new Intl.NumberFormat(locale, { numberingSystem, style: 'percent' })
            .formatToParts(1)
            .find((p) => p.type === 'percentSign').value;
        return [...text]
            .map((char) => (alphabet.includes(char) ? String(alphabet.indexOf(char)) : char))
            .join('')
            .replaceAll(separator, '.')
            .replaceAll(minus, '-')
            .replaceAll(percent, '')
            .replace(/[\s\u061c\u200e\u200f]/g, '');
    }
    for (const locale of locales)
        for (const numberingSystem of ['latn', 'arab', 'fullwide', 'mathsans']) {
            for (const [value, expected] of [
                ['-0.0000', '-0.0000'],
                [
                    '-9007199254740993.00000000000000000001',
                    '-9007199254740993.00000000000000000001',
                ],
                ['+000001.2300e+2', '123.00'],
                ['-001.2300e-2', '-0.012300'],
            ])
                assert.equal(
                    decode(
                        format(value, locale, {
                            kind: 'decimal',
                            allowExponent: true,
                            useGrouping: false,
                            numberingSystem,
                        }),
                        locale,
                        numberingSystem,
                    ),
                    expected,
                );
            for (const [ratio, percentage] of [
                ['0.1250', '12.50'],
                ['-0.0000', '-0.00'],
                ['0.1234567890123456789000', '12.34567890123456789000'],
            ]) {
                const a = format(ratio, locale, {
                    kind: 'percent',
                    input: 'ratio',
                    numberingSystem,
                    useGrouping: false,
                });
                const b = format(percentage, locale, {
                    kind: 'percent',
                    input: 'percentage',
                    numberingSystem,
                    useGrouping: false,
                });
                assert.equal(a, b);
                assert.equal(decode(a, locale, numberingSystem), percentage);
            }
            for (const currency of ['JPY', 'EUR', 'KWD'])
                for (const value of [
                    '-0.0000',
                    '-1234.0001',
                    '-9007199254740993.1234567890123456789000',
                ]) {
                    const output = format(value, locale, {
                        kind: 'currency',
                        currency,
                        currencyDisplay: 'code',
                        numberingSystem,
                        useGrouping: false,
                    });
                    assert(output.includes(currency));
                    assert.equal(
                        decode(output, locale, numberingSystem).replace(currency, ''),
                        value === '-0.0000'
                            ? { JPY: '-0', EUR: '-0.00', KWD: '-0.000' }[currency]
                            : value.replace(/0+$/, ''),
                    );
                }
        }
});

test('precision review uses independent instant anchors for civil rollovers and DST overlap/gap semantics', () => {
    for (const [value, milliseconds, timeZone, fraction] of [
        [
            '2024-02-29T23:59:59.9999999Z',
            Date.UTC(2024, 1, 29, 23, 59, 59, 999),
            'Asia/Tokyo',
            '9999999',
        ],
        [
            '2025-01-01T00:15:00.0000001+14:00',
            Date.UTC(2024, 11, 31, 10, 15, 0, 0),
            'UTC',
            '0000001',
        ],
        [
            '2024-12-31T23:59:59.9999999-14:00',
            Date.UTC(2025, 0, 1, 13, 59, 59, 999),
            'UTC',
            '9999999',
        ],
        [
            '2024-02-29T00:15:00.1000000+13:45',
            Date.UTC(2024, 1, 28, 10, 30, 0, 100),
            'UTC',
            '1000000',
        ],
    ]) {
        const native = new Intl.DateTimeFormat('en-GB', {
            calendar: 'gregory',
            year: 'numeric',
            month: '2-digit',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: 'h23',
            fractionalSecondDigits: 3,
            timeZone,
            timeZoneName: 'shortOffset',
        });
        const expected = native
            .formatToParts(new Date(milliseconds))
            .map((p) => (p.type === 'fractionalSecond' ? fraction : p.value))
            .join('');
        assert.equal(
            format(value, 'en-GB', {
                kind: 'datetime',
                zone: 'convert',
                timeZone,
                hourCycle: 'h23',
                month: '2-digit',
            }),
            expected,
        );
    }
    const spec = {
        kind: 'datetime',
        zone: 'convert',
        timeZone: 'America/New_York',
        hourCycle: 'h23',
    };
    const earlier = format('2024-11-03T01:30:00.1234567-04:00', 'en-GB', spec);
    const later = format('2024-11-03T01:30:00.1234567-05:00', 'en-GB', spec);
    assert(earlier.includes('01:30:00.1234567'));
    assert(later.includes('01:30:00.1234567'));
    assert.notEqual(earlier, later, 'explicit input offsets disambiguate the repeated local hour');
    const gap = '2024-03-10T02:30:00.0000001-05:00';
    assert(format(gap, 'en-GB', spec).includes('03:30:00.0000001'));
    assert(
        format(gap, 'en-GB', {
            kind: 'datetime',
            zone: 'preserve-offset',
            hourCycle: 'h23',
        }).includes('02:30:00.0000001'),
    );
    assert.equal(format('2024-03-10T02:30:00', 'en-GB', spec), '2024-03-10T02:30:00');
});

test('precision review bounds operands before calling Intl and retains extreme inputs verbatim', () => {
    const native = Intl.NumberFormat.prototype.formatToParts;
    let longest = 0;
    try {
        Intl.NumberFormat.prototype.formatToParts = function (value) {
            if (typeof value === 'string') {
                longest = Math.max(longest, value.length);
                assert(value.length <= 8195);
            }
            return native.call(this, value);
        };
        for (const text of [
            '9'.repeat(1000000),
            '1e1000000000',
            '1e-1000000000',
            '0.' + '0'.repeat(4090) + '1',
            '1e4096',
            '1e-4096',
        ]) {
            assert.equal(format(text, 'es-ES', { kind: 'decimal', allowExponent: true }), text);
        }
        assert(longest <= 8195);
    } finally {
        Intl.NumberFormat.prototype.formatToParts = native;
    }
});
