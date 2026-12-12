import assert from 'node:assert/strict';
import test from 'node:test';
import * as api from '../out-tests/src/public-api.js';

test('Alternative exports only an immutable minimal CSS theme definition', () => {
    assert.deepEqual(Object.keys(api), ['ALTERNATIVE_THEME']);
    assert.deepEqual(api.ALTERNATIVE_THEME, {
        id: 'alternative',
        cssClass: 'theme-alternative',
    });
    assert.equal(Object.isFrozen(api.ALTERNATIVE_THEME), true);
});
