import assert from 'node:assert/strict';
import test from 'node:test';
import { reflectComponentType } from '@angular/core';
import {
    DEFAULT_THEME,
    FieldProbe,
    MissingOutputProbe,
    StructureProbe,
    PasswordProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';
import { validateGrid } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js';
import * as api from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';

test('password entry is standalone and has no ordinary value input or event channel', () => {
    const metadata = reflectComponentType(api.PasswordField);
    assert.equal(metadata.selector, 'aur-password-field');
    assert.equal(metadata.isStandalone, true);
    assert.deepEqual(metadata.inputs.map((item) => item.templateName).sort(), [
        'autocomplete',
        'describedBy',
        'disabled',
        'inputId',
        'invalid',
        'label',
        'required',
    ]);
    assert.deepEqual(metadata.outputs, []);
    assert.equal(api.THEME_ARTIFACTS.includes('field.PASSWORD'), true);
    assert.equal(api.isFieldArtifact('field.PASSWORD'), false);
    assert.equal(api.EDITOR_KEYS.includes('field.PASSWORD'), false);
    for (const method of ['takeValue', 'clear', 'focus'])
        assert.equal(typeof api.PasswordField.prototype[method], 'function');
});

test('password presentation admits only the dedicated projection shape and falls outside document descriptors', () => {
    const theme = (component) => ({
        id: 'secret',
        cssClass: 'secret',
        overrides: { 'field.PASSWORD': component },
    });
    for (const component of [FieldProbe, MissingOutputProbe, StructureProbe])
        assert.throws(
            () => new api.ThemeRegistry([DEFAULT_THEME, theme(component)]),
            /Invalid password presentation/,
        );
    const registry = new api.ThemeRegistry([DEFAULT_THEME, theme(PasswordProbe)]);
    assert.equal(registry.require('secret').overrides['field.PASSWORD'], PasswordProbe);
    const field = {
        id: 'secret',
        artifact: 'field.PASSWORD',
        path: [{ kind: 'property', name: 'secret' }],
    };
    assert.throws(
        () => api.composeForm({ id: 'test', label: 'Test', fields: [field] }),
        /Invalid field artifact/,
    );
    assert.throws(
        () =>
            validateGrid(
                {
                    id: 'test',
                    label: 'Test',
                    rows: [],
                    columns: [
                        {
                            id: 'secret',
                            field: 'secret',
                            label: 'Secret',
                            artifact: 'field.PASSWORD',
                        },
                    ],
                },
                true,
            ),
        /Invalid field artifact/,
    );
});
