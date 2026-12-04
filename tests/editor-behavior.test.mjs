import assert from 'node:assert/strict';
import test from 'node:test';
import { DocumentInput } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-input.js';
import { ChoiceSelector } from '../out-tsc/tests/projects/ui-runtime/src/selector/choice-selector.js';
import {
    checkboxInput,
    dateSelection,
    editingText,
    enumerationDraft,
    fieldEditsBlocked,
    inputEditsBlocked,
    knownChoice,
    nativeInputText,
    selectionContext,
    selectorEdit,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/input-behavior.js';
import { fieldEditMode } from '../out-tsc/tests/projects/ui-runtime/src/editor/field-edit-mode.js';
import {
    controlIndexInput,
    controlValueInput,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/document-control-binding.js';

const context = (documentInput, extra = {}) => ({
    id: 'exact',
    label: 'Exact',
    value: 'legacy',
    documentInput,
    ...extra,
});
function host(input, extra = {}) {
    const probe = Object.create(DocumentInput.prototype);
    Object.assign(probe, {
        context: () => context(input, extra),
        boolean: () => true,
        enumeration: () => true,
        draftLabel: () => false,
        editChange: { emit: (value) => probe.events.push(value) },
        events: [],
    });
    return probe;
}

test('editor characterization: exact projection never collapses document envelopes or repairs lexical text', () => {
    for (const [input, text] of [
        [undefined, ''],
        [{ kind: 'absent' }, ''],
        [{ kind: 'value', value: null }, ''],
        [{ kind: 'value', value: '' }, ''],
        [{ kind: 'raw', text: '' }, ''],
        [{ kind: 'value', value: false }, 'false'],
        [{ kind: 'value', value: '18446744073709551615' }, '18446744073709551615'],
        [{ kind: 'raw', text: ' +001.230000000000000000e-' }, ' +001.230000000000000000e-'],
        [{ kind: 'raw', text: 'a\r\nb\rc\n e\u0301 ' }, 'a\r\nb\rc\n e\u0301 '],
    ]) {
        const probe = host(input);
        assert.equal(probe.text(), text);
        assert.equal(probe.context().documentInput, input);
        assert.deepEqual(probe.events, []);
    }
});

test('editor characterization: enumeration drafts and boolean admission reflect the envelope rather than displayed text', () => {
    const options = { choices: ['', '01', 'e\u0301'] };
    for (const [input, draft, checkbox] of [
        [{ kind: 'absent' }, false, true],
        [{ kind: 'value', value: null }, false, true],
        [{ kind: 'value', value: false }, true, true],
        [{ kind: 'value', value: '' }, false, false],
        [{ kind: 'raw', text: '01' }, true, false],
        [{ kind: 'value', value: '01' }, false, false],
        [{ kind: 'value', value: 'é' }, true, false],
    ]) {
        const probe = host(input, options);
        assert.equal(probe.draft(), draft);
        assert.equal(probe.checkbox(), checkbox);
        assert.equal(probe.checked(), false);
    }
    const probe = host(
        { kind: 'value', value: 'outside' },
        {
            choices: ['ignored'],
            selector: {
                options: [],
                previous: false,
                next: false,
                current: { value: 'outside', label: 'Current' },
            },
        },
    );
    assert.equal(probe.draft(), false);
    assert.equal(host({ kind: 'value', value: true }).checked(), true);
});

test('editor characterization: selector chooses exactly one legacy/lossless channel and blocks edits while busy', () => {
    for (const lossless of [false, true])
        for (const blocked of [undefined, 'disabled', 'readOnly', 'busy']) {
            const events = [];
            const probe = {
                context: () => ({
                    ...context(lossless ? { kind: 'absent' } : undefined),
                    disabled: blocked === 'disabled',
                    readOnly: blocked === 'readOnly',
                    selector: {
                        options: [],
                        previous: false,
                        next: false,
                        busy: blocked === 'busy',
                    },
                }),
                editChange: { emit: (input) => events.push({ input }) },
                valueChange: { emit: (value) => events.push({ value }) },
            };
            for (const input of [
                { kind: 'absent' },
                { kind: 'value', value: null },
                { kind: 'value', value: '' },
                { kind: 'raw', text: '01' },
            ]) {
                const count = events.length;
                ChoiceSelector.prototype.edit.call(probe, input);
                const expected = blocked
                    ? []
                    : lossless
                      ? [{ input }]
                      : input.kind === 'absent'
                        ? []
                        : [{ value: input.kind === 'raw' ? input.text : input.value }];
                assert.deepEqual(events.slice(count), expected);
            }
        }
});

test('editor characterization: native ignored events restore the projection and preserve DATE/TIME differences', () => {
    const date = host({ kind: 'raw', text: '2024-02-29' });
    const invalid = { value: '' };
    date.selectDate({ target: invalid });
    assert.equal(invalid.value, '2024-02-29');
    date.selectDate({ target: { value: '2024-03-01' } });
    assert.deepEqual(date.events, [{ kind: 'raw', text: '2024-03-01' }]);
    const time = host({ kind: 'raw', text: '12:30:45' });
    time.timeBounds = () => ({ min: '00:00:00', max: '23:59:59' });
    time.selectTime({ target: { value: '12:31' } });
    assert.deepEqual(time.events, [{ kind: 'raw', text: '12:31:00' }]);
    for (const extra of [{ readOnly: true }, { disabled: true }, { selector: { busy: true } }]) {
        time.context = () => context({ kind: 'raw', text: '12:30:45' }, extra);
        const control = { value: '13:00' };
        time.selectTime({ target: control });
        assert.equal(control.value, '12:30:45');
    }
    assert.equal(time.events.length, 1);
    time.context = () => context({ kind: 'raw', text: '12:30:45.1234567' });
    time.timeBounds = () => undefined;
    const unsupported = { value: '12:00' };
    time.selectTime({ target: unsupported });
    assert.equal(unsupported.value, '');
    assert.equal(time.events.length, 1);
});

test('pure input projections preserve raw identity and distinguish choices, controls and busy availability', () => {
    const raw = Object.freeze({ kind: 'raw', text: '01' });
    const source = Object.freeze(context(raw, { choices: Object.freeze(['01']) }));
    const projected = selectionContext(source);
    assert.notEqual(projected, source);
    assert.equal(projected.value, null);
    assert.equal(projected.documentInput, raw);
    assert.equal(editingText(raw), '01');
    assert.equal(enumerationDraft(source), true);
    const page = {
        options: [{ value: '01', label: 'Zero one' }],
        previous: false,
        next: true,
        busy: true,
    };
    const paged = context({ kind: 'value', value: '01' }, { choices: ['ignored'], selector: page });
    assert.equal(knownChoice(paged, 'ignored'), false);
    assert.equal(selectionContext(paged).value, '01');
    assert.equal(fieldEditsBlocked(paged), false);
    assert.equal(inputEditsBlocked(paged), true);
    assert.equal(selectorEdit(paged, raw), undefined);
    assert.throws(() => selectorEdit(context(undefined), raw), TypeError);
    assert.equal(checkboxInput(false, { kind: 'value', value: true }), false);
    assert.equal(nativeInputText({ kind: 'raw', text: '0001-01-01' }, 'DATE'), '0001-01-01');
    assert.equal(nativeInputText({ kind: 'raw', text: '2023-02-29' }, 'DATE'), '');
    assert.equal(nativeInputText({ kind: 'raw', text: '12:30:45.1234567' }, 'TIME'), '');
    assert.equal(dateSelection(''), undefined);
    assert.deepEqual(dateSelection('2024-02-29'), { kind: 'raw', text: '2024-02-29' });
});

test('pure dispatch preserves ListGrid presentationOnly precedence and rejects ambiguous or malformed editing contexts', () => {
    const artifact = {
        id: 'value',
        path: [{ kind: 'property', name: 'value' }],
        artifact: 'field.STRING',
    };
    const control = { id: 'value', path: artifact.path, kind: 'control', controlId: 'optional' };
    const selector = { options: [], previous: false, next: false };
    assert.equal(fieldEditMode(artifact, context(undefined), false), 'scalar');
    assert.equal(fieldEditMode(artifact, context({ kind: 'raw', text: '' }), false), 'input');
    assert.equal(fieldEditMode(artifact, context(undefined, { selector }), false), 'selector');
    assert.equal(
        fieldEditMode(artifact, context({ kind: 'value', value: '' }, { selector }), false),
        'selector',
    );
    for (const extra of [{}, { selector }])
        assert.equal(
            fieldEditMode(artifact, context({ kind: 'value', value: 'opaque' }, extra), true),
            'scalar',
        );
    assert.equal(fieldEditMode(control, context({ kind: 'absent' }), false), 'control');
    assert.equal(fieldEditMode(control, context({ kind: 'absent' }), true), 'control');
    assert.equal(fieldEditMode(control, context(undefined), false), 'scalar');
    assert.throws(
        () => fieldEditMode(control, context({ kind: 'absent' }, { selector }), true),
        /Choice selectors/,
    );
    assert.throws(
        () => fieldEditMode(artifact, context({ kind: 'raw', value: 'wrong member' }), true),
        /Unsupported document editing context/,
    );
});

test('pure optional admission uses the current exact domain and rejects retired sources and noncanonical indexes', () => {
    const active = class Active {},
        retired = class Retired {};
    const values = [null, '', true, false, 'false', '01', '18446744073709551615'];
    const binding = {
        request: { domain: { semantic: 'exact', values } },
        component: active,
        scalarContext: {},
        index: 5,
    };
    for (const value of values)
        assert.deepEqual(controlValueInput(binding, active, value), { kind: 'value', value });
    assert.equal(controlValueInput(binding, retired, '01'), undefined);
    const refreshed = {
        ...binding,
        request: { domain: { semantic: 'exact', values: [null, 'new'] } },
    };
    assert.equal(controlValueInput(refreshed, active, '01'), undefined);
    assert.equal(controlIndexInput(binding, '0'), undefined);
    const neutral = { ...binding, component: undefined, scalarContext: undefined };
    for (let i = 0; i < values.length; i++)
        assert.deepEqual(controlIndexInput(neutral, String(i)), {
            kind: 'value',
            value: values[i],
        });
    for (const token of ['', '01', '-0', '1.0', '1.5', '-1', 'Infinity', 'NaN', '9', ' 1', '1e0'])
        assert.equal(controlIndexInput(neutral, token), undefined, token);
});
