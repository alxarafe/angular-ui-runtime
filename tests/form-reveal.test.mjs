import assert from 'node:assert/strict';
import test from 'node:test';
import {
    FormRevealLifetime,
    revealCollection,
    isOwnedFormField,
} from '../out-tsc/tests/projects/ui-runtime/src/form/form-reveal.js';

const property = (name) => ({ kind: 'property', name });
const row = (key) => ({ kind: 'row', key });

test('form reveal: newest request supersedes earlier requests without affecting independent owners', () => {
    const first = new FormRevealLifetime();
    const other = new FormRevealLifetime();
    const a = first.begin(),
        b = other.begin();
    assert(a());
    const c = first.begin();
    assert(!a());
    assert(b());
    assert(c());
    first.begin();
    assert(!c());
});

test('form reveal: effective longest typed collection prefix is recomputed without changing the catalogue', () => {
    const outer = { id: 'outer', path: [property('rows')] };
    const inner = { id: 'inner', path: [property('rows'), row('one'), property('nested')] };
    const excluded = { id: 'hidden', path: [...inner.path, row('two')], excluded: true };
    const definition = {
        id: 'form',
        label: 'Form',
        fields: [],
        collections: [outer, inner, excluded],
    };
    const path = [...excluded.path, property('value')];
    assert.equal(revealCollection(definition, path), inner);
    assert.equal(revealCollection({ ...definition, collections: [outer, excluded] }, path), outer);
    assert.equal(revealCollection(definition, [property('rows.one.nested')]), undefined);
    assert.equal(revealCollection(definition, [row('rows')]), undefined);
    assert.deepEqual(definition.collections, [outer, inner, excluded]);
});

test('form reveal: a same-id field belonging to a foreign form cannot capture fallback focus', () => {
    const owner = {},
        nested = {};
    const field = (id, root) => ({ dataset: { aurField: id }, closest: () => root });
    assert(isOwnedFormField(field('title', owner), owner, 'title'));
    assert(!isOwnedFormField(field('title', nested), owner, 'title'));
    assert(!isOwnedFormField(field('other', owner), owner, 'title'));
});
