/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { DetailGridFragments } from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-fragments.js';

// Model the public ViewContainerRef operations, including Angular's new wrapper on detach.
// Real editor/component lifetimes and DOM behavior are verified separately in Chromium.
function fixture() {
    const created = [];
    const wrap = (state) => ({
        state,
        get context() {
            return state.context;
        },
        get destroyed() {
            return state.destroyed > 0;
        },
        destroy() {
            state.destroyed++;
        },
        markForCheck() {
            state.checked++;
        },
    });
    function container() {
        return {
            views: [],
            createEmbeddedView(template, context) {
                const state = { template, context, destroyed: 0, checked: 0 };
                created.push(state);
                const view = wrap(state);
                this.views.push(view);
                return view;
            },
            indexOf(view) {
                return this.views.indexOf(view);
            },
            detach(index) {
                return wrap(this.views.splice(index, 1)[0].state);
            },
            insert(view) {
                this.views.push(view);
                return view;
            },
            remove(index) {
                this.views.splice(index, 1)[0].destroy();
            },
        };
    }
    const pool = new DetailGridFragments(),
        template = {};
    const context = (key, value = key) => ({
        $implicit: { key, label: key, values: { amount: value } },
        column: { id: 'amount', field: 'amount', label: 'Amount' },
    });
    return { pool, template, created, container, context };
}

test('equivalent placements update the existing fragment context in place without recreating its view', () => {
    const { pool, template, created, container, context } = fixture();
    const target = container();
    pool.mount('a', template, context('a'), target);
    const original = target.views[0];
    const originalContext = original.context;
    const exact = '9223372036854775808.000000001e-';
    pool.mount('a', template, context('a', exact), target);
    assert.equal(target.views[0], original);
    assert.equal(original.context, originalContext);
    assert.equal(original.context.$implicit.values.amount, exact);
    assert.equal(created.length, 1);
    assert.equal(created[0].destroyed, 0);
    assert.equal(created[0].checked, 1);
    pool.release('a', target);
    assert.equal(created[0].destroyed, 1);
    pool.ngOnDestroy();
    assert.equal(created[0].destroyed, 1);
});

test('parking and transfer use the detached wrapper, ignore retired anchors and destroy unclaimed views once', () => {
    const { pool, template, created, container, context } = fixture();
    const a = container(),
        b = container(),
        next = container();
    pool.mount('a', template, context('a'), a);
    pool.mount('b', template, context('b'), b);
    const previous = a.views[0];
    pool.parkAll();
    assert.deepEqual([a.views.length, b.views.length], [0, 0]);
    pool.release('a', a);
    pool.release('b', b);
    pool.mount('a', template, context('a', 'updated'), next);
    assert.notEqual(next.views[0], previous);
    assert.equal(next.views[0].state, previous.state);
    pool.release('a', a);
    pool.discardParked();
    assert.deepEqual(
        created.map((item) => item.destroyed),
        [0, 1],
    );
    pool.release('a', next);
    pool.ngOnDestroy();
    assert.deepEqual(
        created.map((item) => item.destroyed),
        [1, 1],
    );
});

test('a removed key gets a fresh view and teardown is safe for already destroyed or parked views', () => {
    const { pool, template, created, container, context } = fixture();
    const first = container(),
        second = container();
    pool.mount('a', template, context('a'), first);
    pool.release('a', first);
    pool.mount('a', template, context('a'), second);
    pool.release('a', first);
    assert.equal(created.length, 2);
    assert.deepEqual(
        created.map((item) => item.destroyed),
        [1, 0],
    );
    pool.mount('b', template, context('b'), first);
    first.remove(0); // Angular may destroy a child before the owner/directive hook.
    pool.release('b', first);
    pool.parkAll();
    pool.ngOnDestroy();
    pool.ngOnDestroy();
    assert.deepEqual(
        created.map((item) => item.destroyed),
        [1, 1, 1],
    );
});

test('duplicate anchors and a changed template cannot acquire the same live identity', () => {
    const { pool, template, created, container, context } = fixture();
    const first = container(),
        other = container();
    pool.mount('a', template, context('a'), first);
    assert.throws(
        () => pool.mount('a', template, context('a'), other),
        /Duplicate detail fragment target/,
    );
    assert.throws(
        () => pool.mount('a', {}, context('a'), first),
        /Invalid retained detail fragment/,
    );
    assert.equal(created.length, 1);
    assert.equal(first.views.length, 1);
    assert.equal(other.views.length, 0);
    pool.ngOnDestroy();
    assert.equal(created[0].destroyed, 1);
});
