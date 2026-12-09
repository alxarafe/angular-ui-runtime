import {
    createAurMoneyProfile,
    type AurMoneyOptions,
} from '../../projects/ui-runtime/src/public-api.js';

const options: AurMoneyOptions = { currency: 'EUR', precision: 2 };
const policy = { required: true, nullable: false, allowExponent: false };
const profile = createAurMoneyProfile(options, policy);
const type: 'DECIMAL' = profile.definition.type;
void type;
// @ts-expect-error Monetary scale must come from the currency and additional precision.
createAurMoneyProfile(options, { ...policy, constraints: { scale: 2 } });
// @ts-expect-error Position is a logical before/after option, not a physical side.
createAurMoneyProfile({ currency: 'EUR', currencyPosition: 'left' }, policy);
