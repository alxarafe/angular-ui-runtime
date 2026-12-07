import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Injector, ElementRef, runInInjectionContext, signal } from '@angular/core';
import {
    AurI18n,
    provideAurI18n,
    provideThemeRuntime,
    validateField,
    validateDocument,
    DocumentSession,
    createDocumentState,
    bindDocumentEditor,
    presentDocumentEditor,
    FeedbackSummary,
    DetailGrid,
    ChoiceSelector,
    AUR_EN_CATALOG,
    AUR_ES_CATALOG,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import { validateFieldDefinition } from '../out-tsc/tests/projects/ui-runtime/src/validation/validate-field.js';
import {
    validationMessage,
    VALIDATION_EN_MESSAGES,
    validationMessageText,
} from '../out-tsc/tests/projects/ui-runtime/src/validation/messages.js';
const p = (name) => ({ kind: 'property', name });
const path = [p('value')];
const definitions = {
    BOOLEAN: {},
    INTEGER: {},
    DECIMAL: { allowExponent: false },
    STRING: {},
    TEXT: {},
    ENUM: { choices: ['yes'] },
    BINARY: { format: 'base64' },
    UUID: { casing: 'lower' },
    DATE: { format: 'gregorian-date' },
    TIME: { format: 'local-time', fractionalDigits: 2 },
    DATETIME: { format: 'offset-instant', fractionalDigits: 7 },
};
const definition = (type, extra = {}) => ({
    type,
    required: true,
    nullable: false,
    ...definitions[type],
    ...extra,
});
const check = (type, input, extra) =>
    validateField({ definition: definition(type, extra), input, path });
function descriptor(item, i18n = new AurI18n()) {
    assert(item.messageDescriptor, JSON.stringify(item));
    assert(Object.isFrozen(item.messageDescriptor));
    assert.equal(i18n.translate(item.messageDescriptor), item.message);
    i18n.setLanguage('es');
    assert.notEqual(i18n.translate(item.messageDescriptor), item.message);
    i18n.setLanguage('en');
    assert.equal(i18n.translate(item.messageDescriptor), item.message);
}

test('all scalar families and presence variants retain English messages and explicit semantics', () => {
    for (const type of Object.keys(definitions)) {
        const required = check(type, { kind: 'absent' }).issues[0];
        assert.equal(required.message, 'The property must be present.');
        descriptor(required);
        const nullable = check(type, { kind: 'value', value: null }).issues[0];
        assert.equal(nullable.message, 'Explicit null is not allowed.');
        descriptor(nullable);
        const typed = check(type, { kind: 'value', value: type === 'BOOLEAN' ? 'false' : false })
            .issues[0];
        descriptor(typed);
        if (type !== 'BOOLEAN') assert.deepEqual(typed.messageDescriptor.parameters, { type });
    }
    const cases = [
        ['INTEGER', '1.2'],
        ['INTEGER', '128', { capacity: { bits: 8, signed: true } }],
        ['INTEGER', '1', { constraints: { minimum: { value: '2' } } }],
        ['INTEGER', '3', { constraints: { maximum: { value: '2' } } }],
        ['INTEGER', '3', { constraints: { multipleOf: '2' } }],
        ['INTEGER', '1'.repeat(4097)],
        ['DECIMAL', '1.'],
        ['DECIMAL', '1e100001', { allowExponent: true }],
        ['DECIMAL', '0'.repeat(4097)],
        ['DECIMAL', '1', { constraints: { minimum: { value: '2' } } }],
        ['DECIMAL', '3', { constraints: { maximum: { value: '2' } } }],
        ['DECIMAL', '3.1', { constraints: { multipleOf: '2', precision: 1, scale: 0 } }],
        ['TEXT', '\ud800'],
        ['TEXT', '', { constraints: { minimumLength: 2 } }],
        ['TEXT', '🙂李', { constraints: { maximumLength: 1 } }],
        ['ENUM', 'no'],
        ['BINARY', '%%%'],
        ['UUID', 'x'],
        ['DATE', '2023-02-29'],
        ['TIME', '25:00:00'],
        ['DATETIME', '2024-01-01'],
        ['DATE', '2024-01-01', { constraints: { minimum: { value: '2024-01-02' } } }],
        ['TIME', '12:00:00', { constraints: { maximum: { value: '11:00:00' } } }],
        [
            'TEXT',
            'b',
            { constraints: { pattern: { dialect: 'portable-ascii-v1', source: '^a$' } } },
        ],
    ];
    const issues = cases.flatMap(([type, text, extra]) => {
        const result = check(type, { kind: 'raw', text }, extra);
        assert.equal(result.state, 'invalid', `${type}: ${text.slice(0, 30)}`);
        result.issues.forEach((issue) => descriptor(issue));
        return result.issues;
    });
    assert.notEqual(
        issues.find((i) => i.messageDescriptor.id === 'aur.validation.integer.inputLimit')
            .messageDescriptor.id,
        issues.find((i) => i.messageDescriptor.id === 'aur.validation.decimal.exponentLimit')
            .messageDescriptor.id,
    );
    const minimums = issues.filter((i) => i.code === 'minimum');
    assert.equal(new Set(minimums.map((i) => i.messageDescriptor.id)).size, 3);
});

test('definition, document, row schema and deferred diagnostics carry descriptors', () => {
    for (const type of Object.keys(definitions)) {
        const diagnostic = validateFieldDefinition(
            { ...definition(type), required: undefined },
            path,
        )[0];
        descriptor(diagnostic);
    }
    for (const extra of [{ constraints: { precision: -1 } }, { constraints: { scale: 4097 } }]) {
        const item = validateFieldDefinition(definition('DECIMAL', extra), path)[0];
        descriptor(item);
        assert.deepEqual(item.messageDescriptor.parameters, {
            name: extra.constraints.precision ? 'precision' : 'scale',
        });
    }
    const pending = check(
        'TEXT',
        { kind: 'raw', text: 'exact' },
        { constraints: { pattern: { dialect: 'server', source: 'x' } } },
    );
    descriptor(pending.diagnostics[0]);
    const malformed = validateDocument({
        document: {},
        plan: { kind: 'object', properties: { rows: { kind: 'collection', row: {} } } },
    });
    assert(malformed.diagnostics.length >= 2);
    malformed.diagnostics.forEach((i) => descriptor(i));
    const cycle = { kind: 'object', properties: {} };
    cycle.properties.self = cycle;
    validateDocument({
        document: { kind: 'object', properties: {} },
        plan: cycle,
    }).diagnostics.forEach((i) => descriptor(i));
});

test('every validation catalog entry preserves fallback and is serializable; no English text dispatch', () => {
    // Independent compatibility baseline extracted from main before AUR-I18N-004.
    const baseline = JSON.parse(readFileSync('tests/fixtures/validation-english.json', 'utf8'));
    const templates = Object.entries(VALIDATION_EN_MESSAGES)
        .filter(([id]) => !['feedback.authoritativePending', 'grid.generatedRow'].includes(id))
        .map(([, text]) => text)
        .sort();
    assert.deepEqual(templates, baseline);
    for (const id of Object.keys(VALIDATION_EN_MESSAGES)) {
        const parameters = {
            name: 'precision',
            type: 'INTEGER',
            key: 'ñ李🙂 {key} $& 18446744073709551615',
        };
        const data = validationMessage(id, parameters);
        const i18n = new AurI18n();
        assert.equal(i18n.translate(data), validationMessageText(data));
        assert.equal(
            i18n.translate({ ...data, id: 'missing.semantic.key' }),
            validationMessageText(data),
        );
        assert.deepEqual(JSON.parse(JSON.stringify(data)), data);
        assert(Object.isFrozen(data.parameters));
        assert.equal(typeof AUR_EN_CATALOG.messages[id], 'string');
        assert.equal(typeof AUR_ES_CATALOG.messages[id], 'string');
    }
    for (const file of ['validate-field.ts', 'validate-document.ts']) {
        const source = readFileSync('projects/ui-runtime/src/validation/' + file, 'utf8');
        assert.doesNotMatch(source, /message\s*===\s*['"]|message\.includes|AurI18n|@angular/);
    }
});

test('pure validation executes in a Node process without loading Angular or a translation service', () => {
    execFileSync(
        process.execPath,
        [
            '--input-type=module',
            '-e',
            `
        import { registerHooks } from 'node:module';
        registerHooks({ resolve(specifier, context, next) {
            if (specifier.includes('@angular') || specifier.endsWith('/i18n.js')) throw Error('Forbidden validation dependency: ' + specifier);
            return next(specifier, context);
        }});
        const { validateField } = await import('./out-tsc/tests/projects/ui-runtime/src/validation/validate-field.js');
        const { validateDocument } = await import('./out-tsc/tests/projects/ui-runtime/src/validation/validate-document.js');
        const { DocumentSession } = await import('./out-tsc/tests/projects/ui-runtime/src/state/document-session.js');
        const { bindDocumentEditor, presentDocumentEditor } = await import('./out-tsc/tests/projects/ui-runtime/src/editor/document-bindings.js');
        const { validateGrid } = await import('./out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js');
        if (![DocumentSession, bindDocumentEditor, presentDocumentEditor, validateGrid].every(value => typeof value === 'function')) throw Error('Missing pure producer');
        const result = validateField({ definition: { type: 'INTEGER', required: true, nullable: false }, input: { kind: 'raw', text: '-' }, path: [{ kind: 'property', name: 'value' }] });
        if (!result.issues[0].messageDescriptor) throw Error('Missing descriptor');
        if (!validateDocument({}).diagnostics[0].messageDescriptor) throw Error('Missing structural descriptor');
    `,
        ],
        { stdio: 'pipe' },
    );
});

test('external descriptor snapshots preserve hidden and inherited metadata, plural counts and JSON parameters', () => {
    const service = new AurI18n();
    service.registerCatalog({
        id: 'snapshot.en',
        namespace: 'adapter',
        language: 'en',
        messages: {
            plural: { one: '{count} item: {exact}', other: '{count} items: {exact}' },
        },
    });
    service.registerCatalog({
        id: 'snapshot.es',
        namespace: 'adapter',
        language: 'es',
        messages: {
            plural: { one: '{count} elemento: {exact}', other: '{count} elementos: {exact}' },
        },
    });
    const parameters = Object.create(null);
    Object.defineProperty(parameters, 'exact', {
        value: '+00018446744073709551615 {exact} ñ李🙂',
        configurable: true,
    });
    const metadata = {
        id: 'adapter.plural',
        count: 2,
        fallback: 'Fallback {count}: {exact}',
        parameters,
    };
    const hidden = Object.create(
        null,
        Object.fromEntries(Object.entries(metadata).map(([key, value]) => [key, { value }])),
    );
    const inherited = Object.create(metadata);
    for (const descriptor of [
        hidden,
        inherited,
        Object.create({ ...metadata, count: 0, fallback: '' }),
    ]) {
        const document = { kind: 'object', properties: {} };
        const session = new DocumentSession(createDocumentState(document));
        const plan = { kind: 'object', properties: {} };
        const submission = session.submit(plan).submission;
        const state = session.state;
        assert(
            session.resolve(submission, {
                kind: 'rejected',
                reason: 'validation',
                issues: [
                    {
                        path: [],
                        code: 'required',
                        message: 'Literal fallback',
                        messageDescriptor: descriptor,
                    },
                ],
            }),
        );
        assert.equal(session.state, state);
        assert.equal(session.save.kind, 'idle');
        const bound = bindDocumentEditor(session, {
            definition: { id: 'form', label: 'Form', fields: [] },
            plan,
            fields: {},
            collections: {},
        });
        const snapshot = bound.feedback[0].messageDescriptor;
        assert.equal(snapshot.id, metadata.id);
        assert.equal(snapshot.count, descriptor.count);
        assert.equal(snapshot.fallback, descriptor.fallback);
        assert.notEqual(snapshot.parameters, parameters);
        const json = JSON.parse(JSON.stringify(bound.feedback))[0];
        for (const language of ['en', 'es', 'fr-CA', 'en']) {
            service.setLanguage(language);
            assert.equal(service.translate(snapshot), service.translate(descriptor));
            assert.equal(service.translate(json.messageDescriptor), service.translate(descriptor));
            assert.match(service.feedback(json), /\+00018446744073709551615 \{exact\} ñ李🙂/);
        }
        assert.equal(
            service.translate({ ...json.messageDescriptor, id: 'adapter.missing' }),
            descriptor.fallback === '' ? '' : 'Fallback 2: +00018446744073709551615 {exact} ñ李🙂',
        );
        assert(Object.isFrozen(snapshot));
        assert(Object.isFrozen(snapshot.parameters));
    }
});

test('semantic metadata does not change validation deduplication, save admission or reconciliation', () => {
    const invalid = {
        type: 'INTEGER',
        required: true,
        nullable: false,
        capacity: { bits: 3, signed: true },
    };
    const document = {
        kind: 'object',
        properties: {
            value: {
                kind: 'field',
                equality: { type: 'exact' },
                input: { kind: 'value', value: '1' },
            },
        },
    };
    const plan = { kind: 'object', properties: { value: { kind: 'field', definition: invalid } } };
    const session = new DocumentSession(createDocumentState(document));
    const service = new AurI18n();
    const validation = validateDocument({ document: session.state.current, plan });
    // Definition prevalidation and field validation report the same diagnostic once.
    assert.equal(validation.diagnostics.length, 1);
    assert(validation.diagnostics[0].messageDescriptor);
    const before = JSON.stringify(validation);
    for (const language of ['en', 'es', 'en']) {
        service.setLanguage(language);
        validation.diagnostics.forEach((item) => service.translate(item.messageDescriptor));
        assert.equal(
            JSON.stringify(validateDocument({ document: session.state.current, plan })),
            before,
        );
        assert.equal(session.submit(plan).kind, 'blocked');
        assert.equal(session.save.kind, 'idle');
    }
    const validPlan = {
        kind: 'object',
        properties: { value: { kind: 'field', definition: definition('INTEGER') } },
    };
    const submission = session.submit(validPlan).submission;
    assert(submission);
    assert(session.resolve(submission, { kind: 'committed' }));
    const save = session.save;
    for (const language of ['es', 'en']) {
        service.setLanguage(language);
        assert.equal(session.save, save);
        assert.equal(session.state.revision, 0);
    }
    assert(session.recover(submission, document));
    assert.equal(session.save.kind, 'idle');
    assert.equal(session.state.revision, 1);
});

test('external bodies are literal unless explicitly semantic; late catalogs, fallback and interpolation are single pass', () => {
    const i18n = new AurI18n();
    const literal = {
        source: 'server',
        code: 'required',
        message: 'aur.validation.presence.required {value}',
    };
    const semantic = {
        ...literal,
        messageDescriptor: {
            id: 'external.check',
            parameters: { value: '{value} ñ李🙂 $&' },
            fallback: 'Check {value}',
        },
    };
    i18n.setLanguage('es');
    assert.equal(i18n.feedback(literal), 'servidor: ' + literal.message);
    assert.equal(i18n.feedback(semantic), 'servidor: Check {value} ñ李🙂 $&');
    i18n.registerCatalog({
        id: 'external.es',
        namespace: 'external',
        language: 'es',
        messages: { check: 'Comprobar {value}' },
    });
    assert.equal(i18n.feedback(semantic), 'servidor: Comprobar {value} ñ李🙂 $&');
    i18n.setLanguage('fr-CA');
    assert.equal(i18n.feedback(semantic), 'server: Check {value} ñ李🙂 $&');
});

test('bindings, nested objects, row/collection aggregates and visibility preserve semantic data without revalidation', async () => {
    let reads = 0,
        events = 0;
    const integer = definition('INTEGER');
    Object.defineProperty(integer, 'required', {
        enumerable: true,
        get: () => {
            reads++;
            return true;
        },
    });
    const field = {
        kind: 'field',
        equality: { type: 'exact' },
        input: { kind: 'value', value: '1' },
    };
    const session = new DocumentSession(
        createDocumentState({
            kind: 'object',
            properties: {
                nested: { kind: 'object', properties: { value: field } },
                rows: {
                    kind: 'collection',
                    ordered: true,
                    allowAdd: true,
                    allowRemove: true,
                    allowReorder: true,
                    rows: [
                        {
                            key: 'ñ李{key}',
                            value: { kind: 'object', properties: { value: field } },
                        },
                    ],
                },
            },
        }),
    );
    session.change({
        kind: 'field',
        path: [p('nested'), p('value')],
        input: { kind: 'raw', text: '-' },
    });
    session.change({
        kind: 'field',
        path: [p('rows'), { kind: 'row', key: 'ñ李{key}' }, p('value')],
        input: { kind: 'raw', text: '-' },
    });
    session.subscribe(() => events++);
    const options = {
        definition: {
            id: 'form',
            label: 'Form',
            fields: [{ id: 'value', artifact: 'field.INTEGER', path: [p('nested'), p('value')] }],
            collections: [{ id: 'rows', path: [p('rows')] }],
        },
        plan: {
            kind: 'object',
            properties: {
                nested: {
                    kind: 'object',
                    properties: { value: { kind: 'field', definition: integer } },
                },
                rows: {
                    kind: 'collection',
                    row: {
                        kind: 'object',
                        properties: { value: { kind: 'field', definition: integer } },
                    },
                },
            },
        },
        fields: { value: { id: 'value', label: 'Exact' } },
        collections: {
            rows: {
                label: 'Rows',
                columns: [
                    { id: 'value', field: 'value', label: 'Exact', artifact: 'field.INTEGER' },
                ],
            },
        },
    };
    const bound = bindDocumentEditor(session, options);
    const presented = presentDocumentEditor(bound, options.definition, { localErrors: 'always' });
    assert.equal(presented.validation, bound.validation);
    assert.equal(presented.feedback, bound.feedback);
    const row = presented.collectionContexts.rows.rows[0];
    assert.equal(row.label, 'Row ñ李{key}');
    assert.equal(row.labelDescriptor.parameters.key, row.key);
    for (const messages of [
        presented.contexts.value.feedbackMessages,
        row.feedbackMessages,
        row.contexts.value.feedbackMessages,
        presented.collectionContexts.rows.feedbackMessages,
    ]) {
        assert.equal(
            messages[0].messageDescriptor,
            bound.feedback.find((item) => item.path === messages[0].path).messageDescriptor,
        );
    }
    const hidden = presentDocumentEditor(bound, options.definition, {
        localErrors: 'touched-or-submitted',
    });
    assert.equal(hidden.contexts.value.feedbackMessages.length, 0);
    assert.equal(hidden.collectionContexts.rows.feedbackMessages, undefined);
    assert.equal(hidden.collectionContexts.rows.rows[0].feedbackMessages, undefined);
    const injector = Injector.create({
        providers: [
            provideAurI18n(),
            provideThemeRuntime([DEFAULT_THEME]),
            { provide: ElementRef, useValue: { nativeElement: {} } },
        ],
    });
    try {
        const i18n = injector.get(AurI18n);
        const grid = runInInjectionContext(injector, () => new DetailGrid());
        grid.context = signal(presented.collectionContexts.rows);
        const selector = runInInjectionContext(injector, () => new ChoiceSelector());
        selector.context = signal({ ...presented.contexts.value, selector: {} });
        const summary = runInInjectionContext(injector, () => new FeedbackSummary());
        summary.feedback = signal(bound.feedback);
        const before = {
            reads,
            events,
            state: session.state,
            save: session.save,
            feedback: JSON.stringify(bound.feedback),
        };
        for (const language of ['en', 'es', 'en']) {
            i18n.setLanguage(language);
            assert.equal(selector.hasFeedback(), true);
            const projection = selector.feedbackPresentation();
            assert.equal(projection.scope, 'field');
            assert.match(projection.messages[0].text, language === 'es' ? /Introduzca/ : /Use/);
            assert.equal(grid.rowLabel(row), (language === 'es' ? 'Fila ' : 'Row ') + row.key);
            assert.equal(grid.rowMessage(row), grid.collectionMessage());
            assert.match(summary.text(bound.feedback[0]), language === 'es' ? /Introduzca/ : /Use/);
        }
        assert.equal(reads, before.reads);
        assert.equal(events, before.events);
        assert.equal(session.state, before.state);
        assert.equal(session.save, before.save);
        assert.equal(JSON.stringify(bound.feedback), before.feedback);
        const explicit = bindDocumentEditor(session, {
            ...options,
            collections: { rows: { ...options.collections.rows, rowLabel: () => row.label } },
        });
        assert.equal(explicit.collectionContexts.rows.rows[0].labelDescriptor, undefined);
        grid.context.set(explicit.collectionContexts.rows);
        i18n.setLanguage('es');
        assert.equal(grid.rowLabel(explicit.collectionContexts.rows.rows[0]), row.label);
    } finally {
        injector.destroy();
    }
});

test('pending save and explicit external descriptors retain state, exact parameters and event/request counts', () => {
    let reads = 0,
        events = 0,
        requests = 0;
    const scalar = definition('INTEGER');
    Object.defineProperty(scalar, 'required', {
        enumerable: true,
        get() {
            reads++;
            return true;
        },
    });
    const session = new DocumentSession(
        createDocumentState({
            kind: 'object',
            properties: {
                value: {
                    kind: 'field',
                    equality: { type: 'exact' },
                    input: { kind: 'value', value: '+00018446744073709551615' },
                },
            },
        }),
    );
    session.subscribe(() => {
        events++;
        if (session.save.kind === 'saving') requests++; // Simulated application adapter dispatch.
    });
    const plan = { kind: 'object', properties: { value: { kind: 'field', definition: scalar } } };
    const options = {
        plan,
        definition: {
            id: 'form',
            label: 'Form',
            fields: [{ id: 'value', path, artifact: 'field.INTEGER' }],
        },
        fields: { value: { id: 'value', label: 'Value' } },
        collections: {},
    };
    const submission = session.submit(plan).submission;
    assert(submission);
    assert.equal(requests, 1);
    const pending = bindDocumentEditor(session, options);
    const i18n = new AurI18n();
    const before = { reads, events, requests, state: session.state, save: session.save };
    for (const language of ['es', 'en', 'fr-CA']) {
        i18n.setLanguage(language);
        pending.feedback.forEach((item) => i18n.feedback(item));
        assert.equal(reads, before.reads);
        assert.equal(events, before.events);
        assert.equal(requests, before.requests);
        assert.equal(session.state, before.state);
        assert.equal(session.save, before.save);
    }
    const parameters = { value: '+00018446744073709551615 {value} ñ李🙂' };
    Object.defineProperty(parameters, 'hidden', { value: 'exact hidden parameter' });
    const external = { id: 'adapter.error', parameters, fallback: 'Check {value}' };
    session.resolve(submission, {
        kind: 'rejected',
        reason: 'validation',
        issues: [
            { path: [], code: 'required', message: 'A literal root error' },
            {
                path,
                code: 'required',
                message: 'Original server error',
                messageDescriptor: external,
            },
        ],
    });
    parameters.value = 'changed';
    const bound = bindDocumentEditor(session, options);
    assert.equal(bound.feedback[1].code, 'required');
    assert.equal(
        bound.feedback[1].messageDescriptor.parameters.value,
        '+00018446744073709551615 {value} ñ李🙂',
    );
    assert(Object.isFrozen(bound.feedback[1].messageDescriptor.parameters));
    assert.equal(bound.feedback[1].messageDescriptor.parameters.hidden, 'exact hidden parameter');
    i18n.setLanguage('es');
    assert.equal(i18n.feedback(bound.feedback[0]), 'servidor: A literal root error');
    assert.equal(
        i18n.feedback(bound.feedback[1]),
        'servidor: Check +00018446744073709551615 {value} ñ李🙂',
    );
    i18n.registerCatalog({
        id: 'adapter.es',
        namespace: 'adapter',
        language: 'es',
        messages: { error: 'Revisar {value}' },
    });
    assert.equal(
        i18n.feedback(bound.feedback[1]),
        'servidor: Revisar +00018446744073709551615 {value} ñ李🙂',
    );
    assert.equal(bound.contexts.value.feedbackMessages[0], bound.feedback[1]);
});

test('navigation results and accessible summary bodies react without repeating reveal or moving focus', async () => {
    let calls = 0;
    const document = { body: {}, activeElement: {} };
    const origin = document.activeElement;
    const injector = Injector.create({
        providers: [
            provideAurI18n(),
            { provide: ElementRef, useValue: { nativeElement: { ownerDocument: document } } },
        ],
    });
    try {
        const summary = runInInjectionContext(injector, () => new FeedbackSummary());
        const i18n = injector.get(AurI18n);
        const result = check('INTEGER', { kind: 'raw', text: '-' });
        const items = result.issues.map((issue) => ({ ...issue }));
        summary.feedback = signal(items);
        summary.reveal = signal(() => {
            calls++;
            return false;
        });
        assert.equal(await summary.focusFirstInvalid(), false);
        for (const language of ['es', 'en']) {
            i18n.setLanguage(language);
            assert.match(
                summary.status(),
                language === 'es' ? /No hay un destino/ : /No focusable target/,
            );
            assert.match(summary.text(items[0]), language === 'es' ? /Introduzca/ : /Use/);
            assert.equal(summary.feedback(), items);
            assert.equal(document.activeElement, origin);
            assert.equal(calls, 1);
        }
    } finally {
        injector.destroy();
    }
});
