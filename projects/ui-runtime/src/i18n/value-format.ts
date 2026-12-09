/** SPDX-License-Identifier: Apache-2.0; exact, bounded presentation without Angular. */
import { integerMatch, parseNumeric } from '../state/numeric-syntax.js';
import { parseTemporal } from '../validation/temporal-values.js';
import { currencyScale as resolveCurrencyScale } from './currency-scale.js';

interface NumericOptions {
    readonly useGrouping?: boolean;
    readonly numberingSystem?: string;
    /** Padding only; never authorizes rounding. Range 0..100. */
    readonly minimumFractionDigits?: number;
}
interface DecimalOptions extends NumericOptions {
    readonly allowExponent?: boolean;
}
interface DateOptions {
    readonly numberingSystem?: string;
    readonly month?: '2-digit' | 'short' | 'long';
}
interface ClockOptions {
    readonly numberingSystem?: string;
    readonly hourCycle?: 'h11' | 'h12' | 'h23' | 'h24';
}
export type AurValueFormat =
    | ({ readonly kind: 'integer' } & NumericOptions)
    | ({ readonly kind: 'decimal' } & DecimalOptions)
    | ({
          readonly kind: 'currency';
          readonly currency: string;
          readonly currencyDisplay?: 'symbol' | 'narrowSymbol' | 'code' | 'name';
          /** Additional fractional places beyond currency minor units; retain excess significant digits. */
          readonly precision?: number;
          /** Logical position relative to the numeric magnitude; auto retains Intl placement. */
          readonly currencyPosition?: 'auto' | 'before' | 'after';
      } & DecimalOptions)
    | ({ readonly kind: 'percent'; readonly input: 'ratio' | 'percentage' } & DecimalOptions)
    | ({ readonly kind: 'date' } & DateOptions)
    | ({ readonly kind: 'time' } & ClockOptions)
    | ({ readonly kind: 'datetime' } & DateOptions &
          ClockOptions &
          (
              | { readonly zone: 'preserve-offset'; readonly timeZone?: never }
              | { readonly zone: 'convert'; readonly timeZone: string }
          ));

function options(format: AurValueFormat): void {
    if (!format || typeof format !== 'object') throw new RangeError('Invalid value format');
    const numeric = ['integer', 'decimal', 'currency', 'percent'].includes(format.kind);
    const allowed = [
        'kind',
        'numberingSystem',
        ...(numeric ? ['useGrouping', 'minimumFractionDigits'] : []),
    ];
    if (['decimal', 'currency', 'percent'].includes(format.kind)) allowed.push('allowExponent');
    if (format.kind === 'currency')
        allowed.push('currency', 'currencyDisplay', 'precision', 'currencyPosition');
    if (format.kind === 'percent') allowed.push('input');
    if (['date', 'datetime'].includes(format.kind)) allowed.push('month');
    if (['time', 'datetime'].includes(format.kind)) allowed.push('hourCycle');
    if (format.kind === 'datetime') allowed.push('zone', 'timeZone');
    if (
        !['integer', 'decimal', 'currency', 'percent', 'date', 'time', 'datetime'].includes(
            format.kind,
        ) ||
        Reflect.ownKeys(format).some((key) => typeof key !== 'string' || !allowed.includes(key))
    )
        throw new RangeError('Unsupported value format option');
    const f = format as unknown as Record<string, unknown>;
    for (const flag of ['useGrouping', 'allowExponent'])
        if (f[flag] !== undefined && typeof f[flag] !== 'boolean')
            throw new RangeError('Invalid format flag');
    if (
        f['minimumFractionDigits'] !== undefined &&
        (!Number.isInteger(f['minimumFractionDigits']) ||
            (f['minimumFractionDigits'] as number) < 0 ||
            (f['minimumFractionDigits'] as number) > 100)
    )
        throw new RangeError('Invalid fraction padding');
    if (f['numberingSystem'] !== undefined && typeof f['numberingSystem'] !== 'string')
        throw new RangeError('Invalid numbering system');
    if (
        format.kind === 'currency' &&
        (typeof format.currency !== 'string' || !/^[A-Za-z]{3}$/.test(format.currency))
    )
        throw new RangeError('Explicit currency required');
    if (format.kind === 'currency') {
        if (
            format.precision !== undefined &&
            (!Number.isInteger(format.precision) || format.precision < 0 || format.precision > 100)
        )
            throw new RangeError('Invalid additional currency precision');
        if (
            format.currencyPosition !== undefined &&
            !['auto', 'before', 'after'].includes(format.currencyPosition)
        )
            throw new RangeError('Invalid currency position');
    }
    if (format.kind === 'percent' && !['ratio', 'percentage'].includes(format.input))
        throw new RangeError('Explicit percent semantics required');
    if (f['month'] !== undefined && !['2-digit', 'short', 'long'].includes(f['month'] as string))
        throw new RangeError('Invalid month format');
    if (
        f['hourCycle'] !== undefined &&
        !['h11', 'h12', 'h23', 'h24'].includes(f['hourCycle'] as string)
    )
        throw new RangeError('Invalid hour cycle');
    if (
        format.kind === 'datetime' &&
        ((format.zone !== 'preserve-offset' && format.zone !== 'convert') ||
            (format.zone === 'convert' &&
                (typeof format.timeZone !== 'string' || !format.timeZone)) ||
            (format.zone === 'preserve-offset' && format.timeZone !== undefined))
    )
        throw new RangeError('Explicit datetime zone policy required');
}
function digits(locale: string, numberingSystem: string): string[] {
    const formatter = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
    return Array.from({ length: 10 }, (_, n) => formatter.format(n));
}
function fixed(integer: string, fraction: string): string {
    return integer.replace(/^0+(?=\d)/, '') + '.' + fraction.replace(/0+$/, '');
}
/** Expanded only after admission and size checks, never for unbounded exponents. */
function expand(whole: string, fraction: string, exponent: number): [string, string] | undefined {
    const point = whole.length + exponent;
    const coefficient = whole + fraction;
    if (Math.max(point, coefficient.length - point, coefficient.length) > 8192) return undefined;
    return point <= 0
        ? ['0', '0'.repeat(-point) + coefficient]
        : point >= coefficient.length
          ? [coefficient + '0'.repeat(point - coefficient.length), '']
          : [coefficient.slice(0, point), coefficient.slice(point)];
}
/** Reposition the Intl currency part without rebuilding or converting the exact number. */
function currencyText(
    parts: Intl.NumberFormatPart[],
    position: 'auto' | 'before' | 'after',
): string {
    const join = () => parts.map((part) => part.value).join('');
    if (position === 'auto') return join();
    const currency = parts.findIndex((part) => part.type === 'currency');
    const first = parts.findIndex((part) => part.type === 'integer');
    let last = first;
    for (let i = first + 1; i < parts.length; i++)
        if (['integer', 'group', 'decimal', 'fraction'].includes(parts[i]!.type)) last = i;
    if (currency < 0 || first < 0) return join();
    if (position === 'before' ? currency < first : currency > last) return join();
    const label = parts[currency]!.value;
    const result: string[] = [];
    for (let i = 0; i < parts.length; i++) {
        if (i === currency) continue;
        const part = parts[i]!;
        // Remove the old currency spacing but retain directional marks and signs.
        const value =
            part.type === 'literal' && Math.abs(i - currency) === 1
                ? part.value.replace(/\s/gu, '')
                : part.value;
        if (position === 'before' && i === first) result.push(label, '\u00a0');
        result.push(value);
        if (position === 'after' && i === last) result.push('\u00a0', label);
    }
    return result.join('');
}
function numeric(
    text: string,
    locale: string,
    format: Extract<
        AurValueFormat,
        NumericOptions & { kind: 'integer' | 'decimal' | 'currency' | 'percent' }
    >,
): string {
    const base: Intl.NumberFormatOptions = {
        useGrouping: format.useGrouping ?? true,
        numberingSystem: format.numberingSystem,
    };
    if (format.kind === 'currency')
        Object.assign(base, {
            style: 'currency',
            currency: format.currency,
            currencyDisplay: format.currencyDisplay ?? 'symbol',
        });
    if (format.kind === 'percent') base.style = 'percent';
    const initial = new Intl.NumberFormat(locale, base); // Options reject even for invalid values.
    const currencyScale =
        format.kind === 'currency' ? resolveCurrencyScale(format.currency, format.precision) : 0;
    if (
        format.numberingSystem !== undefined &&
        initial.resolvedOptions().numberingSystem !== format.numberingSystem
    )
        return text;
    if (
        format.kind === 'integer'
            ? !integerMatch(text)
            : !parseNumeric(text, { type: 'DECIMAL', allowExponent: format.allowExponent ?? false })
                  .ok
    )
        return text;
    const match = /^([+-]?)([0-9]+)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/.exec(text)!;
    const exponent = Number(match[4] ?? '0'); // Bounded exponent metadata, never the value.
    const shift = format.kind === 'percent' && format.input === 'ratio' ? 2 : 0;
    const expected = expand(match[2]!, match[3] ?? '', exponent + shift);
    // Currency scale is a display floor; excess trailing zeros carry no monetary value.
    if (format.kind === 'currency' && expected) expected[1] = expected[1].replace(/0+$/, '');
    if (!expected || expected[1].length > 100) return text;
    const scale = Math.max(expected[1].length, format.minimumFractionDigits ?? 0, currencyScale);
    if (scale > 100) return text;
    let formatter: Intl.NumberFormat;
    try {
        formatter = new Intl.NumberFormat(locale, {
            ...base,
            minimumFractionDigits: scale,
            maximumFractionDigits: scale,
        });
    } catch {
        return text;
    }
    let value: string | bigint | number = text;
    if (format.kind === 'integer') value = /^-0+$/.test(text) ? -0 : BigInt(text);
    else {
        const operand = expand(
            match[2]!,
            match[3] ?? '',
            exponent - (format.kind === 'percent' && format.input === 'percentage' ? 2 : 0),
        );
        if (!operand) return text;
        value = match[1] + operand[0] + (operand[1] ? '.' + operand[1] : '');
    }
    // ECMA-402 accepts exact strings; older engines may coerce to binary Number.
    let parts: Intl.NumberFormatPart[];
    try {
        parts = (
            formatter.formatToParts as (value: string | bigint | number) => Intl.NumberFormatPart[]
        )(value);
    } catch {
        return text;
    }
    const alphabet = digits(locale, formatter.resolvedOptions().numberingSystem);
    const decode = (part: string) =>
        Array.from(part)
            .map((digit) => {
                const n = alphabet.indexOf(digit);
                return n < 0 ? '?' : String(n);
            })
            .join('');
    const whole = parts
        .filter((p) => p.type === 'integer')
        .map((p) => decode(p.value))
        .join('');
    const fraction = parts
        .filter((p) => p.type === 'fraction')
        .map((p) => decode(p.value))
        .join('');
    if (
        !whole ||
        fraction.length !== scale ||
        fixed(whole, fraction) !== fixed(...expected) ||
        (match[1] === '-' && !parts.some((p) => p.type === 'minusSign'))
    )
        return text;
    return format.kind === 'currency'
        ? currencyText(parts, format.currencyPosition ?? 'auto')
        : parts.map((part) => part.value).join('');
}
function temporal(
    text: string,
    locale: string,
    format: Extract<AurValueFormat, { kind: 'date' | 'time' | 'datetime' }>,
): string {
    const kind = format.kind === 'date' ? 'DATE' : format.kind === 'time' ? 'TIME' : 'DATETIME';
    const config: Intl.DateTimeFormatOptions = {
        calendar: 'gregory',
        numberingSystem: format.numberingSystem,
        timeZone: format.kind === 'datetime' && format.zone === 'convert' ? format.timeZone : 'UTC',
    };
    if (format.kind !== 'time')
        Object.assign(config, { year: 'numeric', month: format.month ?? 'long', day: 'numeric' });
    if (format.kind !== 'date')
        Object.assign(config, {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: format.hourCycle,
        });
    new Intl.DateTimeFormat(locale, config); // Invalid zones/options are programming errors.
    // This label is an internal presentation capability, not a consumer option.
    // Unsupported engines must fall back while invalid consumer zones still reject.
    if (format.kind === 'datetime' && format.zone === 'convert')
        config.timeZoneName = 'shortOffset';
    if (text.length > 33) return text;
    const ticks = parseTemporal(text, kind, 7);
    if (ticks === undefined) return text;
    const fraction = /\.([0-9]+)/.exec(text)?.[1] ?? '';
    if (fraction) config.fractionalSecondDigits = Math.min(3, fraction.length) as 1 | 2 | 3;
    let formatter: Intl.DateTimeFormat;
    try {
        formatter = new Intl.DateTimeFormat(locale, config);
    } catch {
        return text;
    }
    if (
        format.numberingSystem !== undefined &&
        formatter.resolvedOptions().numberingSystem !== format.numberingSystem
    )
        return text;
    if (
        format.kind !== 'date' &&
        format.hourCycle !== undefined &&
        formatter.resolvedOptions().hourCycle !== format.hourCycle
    )
        return text;
    const date = new Date(0);
    if (format.kind === 'datetime' && format.zone === 'convert')
        date.setTime(Number(ticks / 10000n - 62135596800000n));
    else {
        const civil = format.kind === 'time' ? '2000-01-01' : text.slice(0, 10);
        const clock =
            format.kind === 'date' ? '00:00:00' : format.kind === 'time' ? text : text.slice(11);
        date.setUTCFullYear(
            Number(civil.slice(0, 4)),
            Number(civil.slice(5, 7)) - 1,
            Number(civil.slice(8, 10)),
        );
        date.setUTCHours(
            Number(clock.slice(0, 2)),
            Number(clock.slice(3, 5)),
            Number(clock.slice(6, 8)),
            Number(fraction.slice(0, 3).padEnd(3, '0')),
        );
    }
    try {
        if (format.kind === 'datetime' && format.zone === 'convert') {
            const bounds = new Intl.DateTimeFormat('en-GB', {
                calendar: 'gregory',
                numberingSystem: 'latn',
                timeZone: config.timeZone,
                year: 'numeric',
                era: 'short',
            });
            const local = bounds.formatToParts(date);
            const era = (parts: Intl.DateTimeFormatPart[]) =>
                parts.find((part) => part.type === 'era')?.value;
            const year = Number(local.find((part) => part.type === 'year')?.value);
            if (
                !era(local) ||
                !Number.isInteger(year) ||
                era(local) !== era(bounds.formatToParts(new Date(0))) ||
                year < 1 ||
                year > 9999
            )
                return text;
        }
        const parts = formatter.formatToParts(date);
        if (
            !parts.length ||
            (fraction && parts.filter((p) => p.type === 'fractionalSecond').length !== 1)
        )
            return text;
        const alphabet = fraction
            ? digits(locale, formatter.resolvedOptions().numberingSystem)
            : [];
        const result = parts
            .map((part) =>
                part.type === 'fractionalSecond'
                    ? Array.from(fraction, (digit) => alphabet[Number(digit)]!).join('')
                    : part.value,
            )
            .join('');
        return (
            result +
            (format.kind === 'datetime' && format.zone === 'preserve-offset'
                ? ' ' + /(Z|[+-]\d{2}:\d{2})$/.exec(text)![0]
                : '')
        );
    } catch {
        return text;
    }
}

/** Never parses regional input. Invalid canonical values and unsupported exact representations retain the original text. */
export function formatAurValue(value: string, locale: string, format: AurValueFormat): string {
    options(format);
    if (typeof locale !== 'string') throw new RangeError('Explicit locale required');
    const canonical = Intl.getCanonicalLocales(locale)[0];
    if (!canonical) throw new RangeError('Explicit locale required');
    if (typeof value !== 'string') throw new TypeError('Canonical text required');
    const numericKind = ['integer', 'decimal', 'currency', 'percent'].includes(format.kind);
    const supported = numericKind
        ? Intl.NumberFormat.supportedLocalesOf(canonical)
        : Intl.DateTimeFormat.supportedLocalesOf(canonical);
    if (!supported.length) {
        // Validate configuration using a fixed locale, never the machine default.
        // The value itself is not formatted under this substitute locale.
        if (numericKind) numeric('', 'en-GB', format as Parameters<typeof numeric>[2]);
        else temporal('', 'en-GB', format as Parameters<typeof temporal>[2]);
        return value;
    }
    return numericKind
        ? numeric(value, canonical, format as Parameters<typeof numeric>[2])
        : temporal(value, canonical, format as Parameters<typeof temporal>[2]);
}
