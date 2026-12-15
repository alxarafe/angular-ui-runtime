/** SPDX-License-Identifier: Apache-2.0 */
import {
    validateFieldDefinition,
    type DecimalFieldDefinition,
} from '../validation/validate-field.js';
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
    if (
        !policy ||
        typeof policy !== 'object' ||
        Array.isArray(policy) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(policy)) ||
        Object.hasOwn(policy, 'type')
    )
        throw new RangeError('Invalid decimal policy');
    // Validate the unmodified constraint object before deriving scale. Spreading
    // null, an array or other malformed metadata could otherwise erase the error.
    const definition = {
        ...Object.fromEntries(
            Reflect.ownKeys(policy).map((key) => [key, Reflect.get(policy, key)]),
        ),
        type: 'DECIMAL',
    } as DecimalFieldDefinition;
    if (validateFieldDefinition(definition, [])) throw new RangeError('Invalid decimal policy');
    const constraints = definition.constraints ?? {};
    if (Object.hasOwn(constraints, 'scale'))
        throw new RangeError('Monetary scale is derived from currency and precision');
    // Preserve all own semantic members admitted by the shared validator.
    const derivedConstraints = Object.fromEntries(
        Reflect.ownKeys(constraints).map((key) => [key, Reflect.get(constraints, key)]),
    );
    return {
        scale,
        format: {
            kind: 'currency',
            currency: options.currency.toUpperCase(),
            precision: options.precision ?? 0,
            currencyDisplay: options.currencyDisplay ?? 'symbol',
            currencyPosition: options.currencyPosition ?? 'auto',
            allowExponent: definition.allowExponent,
        },
        definition: {
            ...definition,
            constraints: { ...derivedConstraints, scale },
        },
    };
}
