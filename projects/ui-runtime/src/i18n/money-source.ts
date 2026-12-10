/** SPDX-License-Identifier: Apache-2.0 */
import type { ValuePath } from '../form/form-definition.js';
import { formPathKey } from '../form/value-path.js';
import type { DocumentNode, DocumentObject } from '../state/document-state.js';
import {
    createAurMoneyProfile,
    type AurMoneyDecimalPolicy,
    type AurMoneyOptions,
    type AurMoneyProfile,
} from './money-profile.js';

/** An absolute typed path from the current document root, including stable row keys. */
export interface AurMoneyCurrencyReference {
    readonly path: ValuePath;
}

export type AurMoneySourceOptions = Omit<AurMoneyOptions, 'currency'> & {
    readonly currency: string | AurMoneyCurrencyReference;
};

export type AurMoneyResolution =
    | { readonly kind: 'resolved'; readonly profile: AurMoneyProfile }
    | {
          readonly kind: 'unresolved';
          readonly reason:
              'missing-path' | 'not-field' | 'absent' | 'raw' | 'null' | 'invalid-code';
      };

/** Resolve against the supplied snapshot; never mutate it, infer a currency or convert amounts. */
export function resolveAurMoneyProfile(
    options: AurMoneySourceOptions,
    policy: AurMoneyDecimalPolicy,
    document: DocumentObject,
): AurMoneyResolution {
    const { currency, ...format } = options;
    if (typeof currency === 'string')
        return {
            kind: 'resolved',
            profile: createAurMoneyProfile({ ...format, currency }, policy),
        };
    if (!currency || typeof currency !== 'object')
        throw new RangeError('Invalid currency reference');
    formPathKey(currency.path);
    let node: DocumentNode | undefined = document;
    for (const segment of currency.path) {
        node =
            node?.kind === 'object' && segment.kind === 'property'
                ? Object.hasOwn(node.properties, segment.name)
                    ? node.properties[segment.name]
                    : undefined
                : node?.kind === 'collection' && segment.kind === 'row'
                  ? node.rows.find((row) => row.key === segment.key)?.value
                  : undefined;
        if (!node) return { kind: 'unresolved', reason: 'missing-path' };
    }
    if (node.kind !== 'field') return { kind: 'unresolved', reason: 'not-field' };
    const input = node.input;
    if (input.kind !== 'value') return { kind: 'unresolved', reason: input.kind };
    if (input.value === null) return { kind: 'unresolved', reason: 'null' };
    if (typeof input.value !== 'string' || !/^[A-Za-z]{3}$/.test(input.value))
        return { kind: 'unresolved', reason: 'invalid-code' };
    return {
        kind: 'resolved',
        profile: createAurMoneyProfile({ ...format, currency: input.value }, policy),
    };
}
