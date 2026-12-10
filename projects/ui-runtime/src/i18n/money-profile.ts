/** SPDX-License-Identifier: Apache-2.0 */
import type { DecimalFieldDefinition } from '../validation/validate-field.js';
import { currencyScale } from './currency-scale.js';
import type { AurValueFormat } from './value-format.js';

type CurrencyFormat = Extract<AurValueFormat, { kind: 'currency' }>;

/** A resolved currency, not a document path, conversion request or transport value. */
export type AurMoneyOptions = Pick<
    CurrencyFormat,
    'currency' | 'precision' | 'currencyDisplay' | 'currencyPosition'
>;

/** Existing DECIMAL validation policy; monetary scale is derived, not independently supplied. */
export type AurMoneyDecimalPolicy = Omit<DecimalFieldDefinition, 'type' | 'constraints'> & {
    readonly constraints?: Omit<NonNullable<DecimalFieldDefinition['constraints']>, 'scale'>;
};

export interface AurMoneyProfile {
    readonly scale: number;
    readonly format: CurrencyFormat;
    readonly definition: DecimalFieldDefinition;
}

/** Resolve presentation and validation from the same currency metadata, without touching values. */
export function createAurMoneyProfile(
    options: AurMoneyOptions,
    policy: AurMoneyDecimalPolicy,
): AurMoneyProfile {
    if (!options || typeof options !== 'object') throw new RangeError('Invalid money options');
    if (
        Reflect.ownKeys(options).some(
            (key) =>
                typeof key !== 'string' ||
                !['currency', 'precision', 'currencyDisplay', 'currencyPosition'].includes(key),
        )
    )
        throw new RangeError('Unsupported money option');
    const scale = currencyScale(options.currency, options.precision);
    if (
        options.currencyDisplay !== undefined &&
        !['symbol', 'narrowSymbol', 'code', 'name'].includes(options.currencyDisplay)
    )
        throw new RangeError('Invalid currency display');
    if (
        options.currencyPosition !== undefined &&
        !['auto', 'before', 'after'].includes(options.currencyPosition)
    )
        throw new RangeError('Invalid currency position');
    if (!policy || typeof policy !== 'object') throw new RangeError('Invalid decimal policy');
    if (policy.constraints && Object.hasOwn(policy.constraints, 'scale'))
        throw new RangeError('Monetary scale is derived from currency and precision');
    return {
        scale,
        format: {
            kind: 'currency',
            currency: options.currency.toUpperCase(),
            precision: options.precision ?? 0,
            currencyDisplay: options.currencyDisplay ?? 'symbol',
            currencyPosition: options.currencyPosition ?? 'auto',
            allowExponent: policy.allowExponent,
        },
        definition: {
            ...policy,
            type: 'DECIMAL',
            constraints: { ...policy.constraints, scale },
        },
    };
}
