import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurI18n,
    AUR_EN_CATALOG,
    AUR_ES_CATALOG,
    provideAurI18n,
    provideThemeRuntime,
    ListGrid,
    DetailGrid,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';

const tokens = (text) => [...new Set(text.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g) ?? [])].sort();
test('component/theme catalogs have equal keys, plural branches and named parameters', () => {
    const en = AUR_EN_CATALOG.messages,
        es = AUR_ES_CATALOG.messages;
    assert.equal(Object.keys(en).length, 182);
    assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
    const service = new AurI18n();
    for (const key of Object.keys(en)) {
        assert.equal(typeof en[key], typeof es[key], key);
        const a = typeof en[key] === 'string' ? { text: en[key] } : en[key];
        const b = typeof es[key] === 'string' ? { text: es[key] } : es[key];
        assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), key);
        for (const branch of Object.keys(a)) {
            assert(a[branch].length && b[branch].length, key);
            assert.deepEqual(tokens(a[branch]), tokens(b[branch]), key);
            for (const language of ['en', 'es']) {
                service.setLanguage(language);
                const parameters = Object.fromEntries(
                    tokens(a[branch]).map((token) => [token.slice(1, -1), 'ñ李🙂']),
                );
                assert.doesNotMatch(
                    service.translate({ id: 'aur.' + key, parameters, count: 2 }),
                    /\{[A-Za-z_]/,
                    key,
                );
            }
        }
    }
});

test('row ordinals and cell names react without changing range anchors or opaque values', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const service = injector.get(AurI18n);
        const list = runInInjectionContext(injector, () => new ListGrid());
        const detail = runInInjectionContext(injector, () => new DetailGrid());
        const rows = ['a', 'b'].map((key) => ({
            key,
            label: 'ñ李',
            values: { value: '18446744073709551615' },
        }));
        const context = {
            id: 'rows',
            label: 'Consumer label',
            columns: [{ id: 'value', field: 'value', label: 'Amount', artifact: 'field.INTEGER' }],
            rows,
            selectable: true,
        };
        Object.defineProperty(list, 'context', { value: signal(context) });
        Object.defineProperty(list, 'selectedKeys', { value: signal(['a']) });
        Object.defineProperty(detail, 'context', {
            value: signal({
                ...context,
                path: [{ kind: 'property', name: 'rows' }],
                ordered: true,
                readOnly: false,
                allowAdd: true,
                allowRemove: true,
                allowReorder: true,
            }),
        });
        assert.equal(list.rowLabel(rows[0]), 'ñ李 (row 1)');
        list.setSelected('a', true);
        const range = [];
        list.selectionRangeChange.subscribe((event) => range.push(event));
        service.setLanguage('es');
        assert.equal(list.rowLabel(rows[0]), 'ñ李 (fila 1)');
        assert.equal(detail.cell(rows[0], context.columns[0]).label, 'Amount — ñ李 (fila 1)');
        assert.equal(detail.cell(rows[0], context.columns[0]).value, rows[0].values.value);
        list.selectRange('b');
        assert.equal(range[0].anchorKey, 'a');
        service.setLanguage('en');
        assert.equal(list.rowLabel(rows[0]), 'ñ李 (row 1)');
        service.registerCatalog({
            id: 'bad-ordinal',
            namespace: 'aur',
            language: 'en',
            priority: 10,
            overrides: ['grid.rowLabel'],
            messages: { 'grid.rowLabel': 'Duplicate' },
        });
        assert.notEqual(list.rowLabel(rows[0]), list.rowLabel(rows[1]));
    } finally {
        injector.destroy();
    }
});

test('explicit empty optional grid captions are admitted without becoming defaults', async () => {
    const { validateGrid } =
        await import('../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js');
    const { snapshotListQuery } =
        await import('../out-tsc/tests/projects/ui-runtime/src/grid/list-ports.js');
    const context = {
        id: 'empty-caption',
        label: 'Accessible table',
        columns: [{ id: 'value', field: 'value', label: 'Value' }],
        rows: [],
        emptyLabel: '',
    };
    assert.doesNotThrow(() => validateGrid(context));
    assert.equal(snapshotListQuery({ inputs: [], applyLabel: '' }).applyLabel, '');
    assert.equal(snapshotListQuery({ inputs: [], applyLabel: '  ' }).applyLabel, '  ');
    assert.doesNotThrow(() => validateGrid({ ...context, emptyLabel: '  ' }));
    const detail = {
        ...context,
        path: [{ kind: 'property', name: 'rows' }],
        ordered: false,
        readOnly: false,
        allowAdd: false,
        allowRemove: false,
        allowReorder: false,
        message: '',
        columns: [{ ...context.columns[0], artifact: 'field.STRING' }],
        rows: [{ key: 'a', label: 'Row', values: { value: 'exact' }, message: '' }],
    };
    assert.doesNotThrow(() => validateGrid(detail, true));
    assert.throws(() => validateGrid({ ...context, label: '' }));
    assert.throws(() => validateGrid({ ...context, id: '' }));
    for (const invalid of [null, 0, false, {}]) {
        assert.throws(() => validateGrid({ ...context, emptyLabel: invalid }));
        assert.throws(() => snapshotListQuery({ inputs: [], applyLabel: invalid }));
        assert.throws(() => validateGrid({ ...detail, message: invalid }, true));
        assert.throws(() =>
            validateGrid({ ...detail, rows: [{ ...detail.rows[0], message: invalid }] }, true),
        );
    }
});
