/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurI18n,
    DetailGrid,
    provideAurI18n,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';

const column = { id: 'value', label: 'Value', field: 'value', artifact: 'field.INTEGER' };
const row = { key: 'a /?#', label: 'Row A', values: { value: '18446744073709551615' } };
const initial = {
    id: 'items',
    label: 'Items',
    path: [{ kind: 'property', name: 'items' }],
    ordered: true,
    readOnly: false,
    allowAdd: true,
    allowRemove: true,
    allowReorder: true,
    columns: [column],
    rows: [row],
};
function fixture(run) {
    const injector = Injector.create({
        providers: [provideAurI18n({ language: 'en' }), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(initial);
        grid.readOnly = signal(false);
        run(grid, injector.get(AurI18n));
    } finally {
        injector.destroy();
    }
}
const semantic = [
    { message: 'literal <b>body</b>' },
    {
        message: 'Pending',
        source: 'deferred',
        messageDescriptor: { id: 'aur.feedback.authoritativePending' },
    },
    { message: 'literal <b>body</b>' },
];

test('aggregate projections retain ordered semantic and literal items; references remain host-owned', () => {
    fixture((grid, i18n) => {
        const entry = { ...row, message: 'ignored', feedbackMessages: semantic };
        grid.context.set({
            ...initial,
            message: 'ignored',
            feedbackMessages: semantic,
            rows: [entry],
        });
        const id = grid.messageId(row.key);
        const expected = () => semantic.map((message) => i18n.feedback(message));
        for (const language of ['en', 'es', 'en']) {
            i18n.setLanguage(language);
            const collection = grid.collectionFeedback();
            const currentRow = grid.rowFeedback(entry);
            assert.equal(collection.scope, 'collection');
            assert.equal(currentRow.scope, 'row');
            for (const context of [collection, currentRow]) {
                assert.deepEqual(
                    context.messages.map((item) => item.text),
                    expected(),
                );
                assert.deepEqual(
                    context.messages.map((item) => item.source),
                    [undefined, 'deferred', undefined],
                );
                assert(Object.isFrozen(context));
                assert(Object.isFrozen(context.messages));
                assert(context.messages.every(Object.isFrozen));
            }
            assert.equal(grid.rowFeedback(entry), currentRow);
            assert.equal(grid.collectionFeedback(), collection);
            assert.equal(grid.collectionMessage(), expected().join(' '));
            assert.equal(grid.rowMessage(entry), expected().join(' '));
            assert.equal(grid.detailBodyState().describedBy, 'items-message');
            assert.deepEqual(grid.cell(entry, column).describedBy, [id]);
            assert.equal(grid.cell(entry, column).value, row.values.value);
        }
        assert.equal(grid.context().rows[0], entry);
    });
});

test('aggregate visibility retains empty-text and semantic precedence behavior without stale references', () => {
    fixture((grid) => {
        for (const [feedback, expected] of [
            [{ message: 'literal' }, 'literal'],
            [{ message: 'ignored', feedbackMessages: [] }, ''],
            [{ message: 'ignored', feedbackMessages: [{ message: '' }] }, ''],
            [{ message: 'ignored', feedbackMessages: [{ message: '' }, { message: '' }] }, ' '],
            [{ message: '' }, ''],
            [{}, ''],
        ]) {
            const entry = { ...row, ...feedback };
            grid.context.set({ ...initial, ...feedback, rows: [entry] });
            assert.equal(grid.collectionMessage(), expected);
            assert.equal(grid.rowMessage(entry), expected);
            assert.equal(
                grid.detailBodyState().describedBy,
                expected ? 'items-message' : undefined,
            );
            assert.deepEqual(
                grid.cell(entry, column).describedBy,
                expected ? [grid.messageId(row.key)] : [],
            );
        }
    });
});
