/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { reflectComponentType } from '@angular/core';
import {
    AurPresencePresentationOutlet,
    createEditorBindingIdentity,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import {
    PresencePresentationGate,
    snapshotPresenceContext,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/presence-presentation-gate.js';
import {
    documentEditorIdentity,
    retireDocumentEditors,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/document-editor-lifetime.js';

const source = (request = () => true) => ({
    binding: createEditorBindingIdentity(),
    access: {
        id: 'field',
        label: 'Field',
        describedBy: ['help'],
        invalid: false,
        disabled: false,
        readOnly: false,
    },
    state: 'draft',
    stateLabel: 'Draft',
    actions: ['unset', 'set-null', 'empty-text'].map((id) => ({
        id,
        label: id,
        accessibleLabel: `${id} field`,
        disabled: false,
    })),
    request,
});

test('presence snapshot detaches display data and rejects malformed contexts', () => {
    const input = source();
    const snap = snapshotPresenceContext(input);
    assert.equal(snap.binding, input.binding);
    assert.equal(snap.request, input.request);
    input.access.describedBy.push('other');
    input.actions[0].label = 'Changed';
    assert.deepEqual(snap.access.describedBy, ['help']);
    assert.equal(snap.actions[0].label, 'unset');
    for (const value of [snap, snap.access, snap.access.describedBy, snap.actions, ...snap.actions])
        assert.ok(Object.isFrozen(value));
    assert.equal(Object.isFrozen(input.actions), false);
    for (const invalid of [
        { ...input, binding: 'field' },
        { ...input, state: 'empty' },
        { ...input, request: null },
        { ...input, access: { ...input.access, describedBy: [1] } },
        { ...input, actions: [input.actions[0], input.actions[0]] },
        { ...input, actions: [{ ...input.actions[0], id: 'present' }] },
        { ...input, actions: [{ ...input.actions[0], disabled: 0 }] },
    ])
        assert.throws(() => snapshotPresenceContext(invalid), /Invalid presence/);
    assert.equal(reflectComponentType(AurPresencePresentationOutlet).isStandalone, true);
});

test('only admitted actions reach the latest host; state and translation changes retain identities', () => {
    const events = [];
    let reconciles = 0;
    const gate = new PresencePresentationGate(() => reconciles++);
    const implementation = {};
    const initial = source((action) => (events.push(['old', action]), true));
    const first = gate.update(initial, implementation);
    const next = gate.update(
        {
            ...initial,
            state: 'null',
            stateLabel: 'Nulo',
            access: { ...initial.access, label: 'Campo', invalid: true },
            actions: initial.actions.map((action) => ({ ...action, label: 'Translated' })),
            request: (action) => (events.push(['new', action]), true),
        },
        implementation,
    );
    assert.equal(first.identity.mount, next.identity.mount);
    assert.deepEqual(events, []);
    assert.equal(first.context.request('unset'), true);
    assert.equal(next.context.request('empty-text'), true);
    assert.equal(first.context.request('present'), false);
    assert.deepEqual(events, [
        ['new', 'unset'],
        ['new', 'empty-text'],
    ]);
    assert.equal(reconciles, 1);
    gate.destroy();
    assert.equal(next.context.request('unset'), false);
});

test('action disappearance and restrictions retire only affected action observations', () => {
    const events = [];
    const gate = new PresencePresentationGate(() => {});
    const implementation = {};
    const initial = source((action) => (events.push(action), true));
    const first = gate.update(initial, implementation);
    const removed = gate.update({ ...initial, actions: initial.actions.slice(1) }, implementation);
    assert.equal(removed.context.request('unset'), false);
    assert.equal(first.context.request('unset'), false);
    const restored = gate.update(initial, implementation);
    assert.equal(first.context.request('unset'), false);
    assert.equal(first.context.request('set-null'), true);
    assert.equal(restored.context.request('unset'), true);
    const disabled = gate.update(
        {
            ...initial,
            actions: initial.actions.map((entry) => ({ ...entry, disabled: entry.id === 'unset' })),
        },
        implementation,
    );
    assert.equal(disabled.context.request('unset'), false);
    assert.equal(restored.context.request('unset'), false);
    const enabled = gate.update(initial, implementation);
    assert.equal(restored.context.request('unset'), false);
    assert.equal(restored.context.request('empty-text'), true);
    assert.equal(enabled.context.request('unset'), true);
    for (const restriction of ['disabled', 'readOnly']) {
        const locked = gate.update(
            { ...initial, access: { ...initial.access, [restriction]: true } },
            implementation,
        );
        assert.equal(locked.context.request('set-null'), false);
        assert.equal(enabled.context.request('set-null'), false);
        gate.update(initial, implementation);
        assert.equal(locked.context.request('set-null'), false);
    }
    assert.deepEqual(events, ['set-null', 'unset', 'empty-text', 'unset']);
});

test('refresh retires replaced mounts and session identities before Angular destroys old views', () => {
    const events = [];
    const owner = {};
    const path = [{ kind: 'property', name: 'field' }];
    let current = {
        ...source((action) => (events.push(action), true)),
        binding: documentEditorIdentity(owner, path),
    };
    let implementation = {};
    const gate = new PresencePresentationGate(
        () => {},
        () => gate.update(current, implementation),
    );
    const first = gate.update(current, implementation);
    implementation = {};
    assert.equal(first.context.request('unset'), false);
    const second = gate.update(current, implementation);
    assert.notEqual(first.identity.mount, second.identity.mount);
    retireDocumentEditors(owner, path);
    assert.equal(second.context.request('unset'), false);
    current = { ...current, binding: documentEditorIdentity(owner, path) };
    assert.equal(second.context.request('unset'), false);
    const third = gate.update(current, implementation);
    assert.equal(third.context.request('set-null'), true);
    current = { ...current, access: { ...current.access, id: 'another' } };
    assert.equal(third.context.request('empty-text'), false);
    assert.deepEqual(events, ['set-null']);
    gate.destroy();
    assert.equal(third.context.request('set-null'), false);
});

test('host rejection reconciles without manufacturing an accepted change', () => {
    let reconciles = 0;
    const gate = new PresencePresentationGate(() => reconciles++);
    const implementation = {};
    const initial = source(() => false);
    const first = gate.update(initial, implementation);
    assert.equal(first.context.request('unset'), false);
    assert.equal(reconciles, 1);
    const malformed = gate.update({ ...initial, request: () => 'yes' }, implementation);
    assert.throws(() => malformed.context.request('set-null'), /Invalid presence request result/);
});

test('compact presence exposes only the explicitly mapped action', () => {
    const edits = [];
    const input = source((action) => (edits.push(action), true));
    const gate = new PresencePresentationGate(() => {});
    const impl = {};
    const original = gate.update(input, impl);
    const compact = { ...input, compact: true, actions: [input.actions[1]] };
    assert.throws(() => snapshotPresenceContext({ ...input, compact: true }), /Invalid presence/);
    assert.throws(() => snapshotPresenceContext({ ...input, compact: 'yes' }), /Invalid presence/);
    const next = gate.update(compact, impl);
    assert.equal(next.context.compact, true);
    assert.equal(original.context.request('unset'), false);
    assert.equal(next.context.request('empty-text'), false);
    assert.equal(next.context.request('set-null'), true);
    assert.deepEqual(edits, ['set-null']);
    gate.destroy();
});
