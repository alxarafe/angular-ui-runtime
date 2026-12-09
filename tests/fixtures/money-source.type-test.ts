import {
    resolveAurMoneyProfile,
    type AurMoneySourceOptions,
    type DocumentObject,
} from '../../projects/ui-runtime/src/public-api.js';

declare const document: DocumentObject;
const policy = { required: true, nullable: false, allowExponent: false };
const options: AurMoneySourceOptions = {
    currency: { path: [{ kind: 'property', name: 'currency' }] },
    precision: 2,
};
const result = resolveAurMoneyProfile(options, policy, document);
if (result.kind === 'resolved') {
    const type: 'DECIMAL' = result.profile.definition.type;
    void type;
}
// @ts-expect-error References use typed document paths, not dotted strings.
resolveAurMoneyProfile({ currency: { path: 'header.currency' } }, policy, document);
