/** Pure producer: type-only public imports must not load Angular at runtime. */
import type { AurMessageDescriptor } from '../../projects/ui-runtime/src/public-api.js';

export function validationMessage(count: number): AurMessageDescriptor {
    return {
        id: 'validation.minimum',
        count,
        parameters: { field: 'Quantity' },
        fallback: 'Minimum {count} for {field}.',
    };
}
