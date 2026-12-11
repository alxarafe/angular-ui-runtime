import assert from 'node:assert/strict';
import test from 'node:test';
import { reflectComponentType } from '@angular/core';
import { OFFICIAL_ICON_NAMES } from '@alxarafe/ui-runtime';
import { VINTAGE_ICONS, VINTAGE_THEME, VintageIcon } from '../out-tests/src/public-api.js';

test('HAL NR/1 owns every official semantic icon through a standalone presentation', () => {
    assert.equal(VINTAGE_THEME.icons, VINTAGE_ICONS);
    assert(Object.isFrozen(VINTAGE_ICONS));
    assert.deepEqual(Object.keys(VINTAGE_ICONS).sort(), [...OFFICIAL_ICON_NAMES].sort());
    assert(Object.values(VINTAGE_ICONS).every((component) => component === VintageIcon));
    const mirror = reflectComponentType(VintageIcon);
    assert(mirror?.isStandalone);
    assert(mirror.inputs.some((input) => input.templateName === 'context'));
    assert(mirror.outputs.some((output) => output.templateName === 'unavailable'));
});
