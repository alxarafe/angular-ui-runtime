import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const cell = (page, key) => page.getByRole('textbox', { name: `Code — Row ${key}`, exact: true });
const read = async (page, name) =>
    JSON.parse(await page.getByTestId(`document-owner-${name}`).textContent());
const requests = (page) => page.getByTestId('document-owner-requests');
const snapshot = (page) => read(page, 'snapshot');
const events = (page) => read(page, 'events');
const rows = async (page) => (await snapshot(page)).properties.lines.rows;
const captureActions = async (page, labels) => {
    for (const label of labels) await button(page, `Capture ${label}`).click();
};
const captureCell = async (page, key) => {
    await page
        .getByTestId('host-external')
        .filter({ has: cell(page, key) })
        .getByRole('button', { name: 'Capture host draft', exact: true })
        .click();
};
const open = async (page) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (event) => {
        if (event.type() === 'error') errors.push(event.text());
    });
    await page.goto('/default-theme/?scenario=editor-hosts&document-owner-probe');
    await expect(cell(page, 'b')).toHaveValue('B');
    await expect(page.getByTestId('document-owner-events')).toHaveText('[]');
    // Diagnostic output must not enlarge the page beyond the configured viewport.
    await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(page.viewportSize().width + 1);
    return errors;
};

const allActions = [
    'Root action',
    'Tab action',
    'Section action',
    'Collection action',
    'Business row b',
    'Remove Row b',
    'Add row to Owner lines',
];
const rejects = (labels) => labels.map((label) => [label, true, false]);

for (const [operation, transition, title, code] of [
    ['Accept save and replay', 'accepted', 'Original', 'B'],
    ['Replace session and replay', 'replaced', 'Replacement', 'New B'],
]) {
    test(`document lifetime: ${transition} retires old actions and cell intents before child refresh`, async ({
        page,
    }) => {
        const errors = await open(page);
        // Positive controls for the same public action groups and the captured callback.
        await captureActions(page, [
            'Root action',
            'Tab action',
            'Section action',
            'Collection action',
            'Business row b',
        ]);
        await button(page, 'Replay captured document intents').click();
        await expect(requests(page)).toHaveText(
            JSON.stringify(allActions.slice(0, 5).map((label) => [label, true, true])),
        );
        const initialEvents = await events(page);
        expect(initialEvents).toEqual([
            ['form', 'root'],
            ['form', 'tab'],
            ['form', 'section'],
            ['business', 'lines', null, 'collection'],
            ['business', 'lines', 'b', 'row'],
        ]);
        await captureActions(page, allActions);
        await captureCell(page, 'b');
        await button(page, operation).click();
        await expect(page.getByTestId('document-owner-transition')).toHaveText(transition);
        await expect(requests(page)).toHaveText(JSON.stringify(rejects(allActions)));
        await expect(page.getByTestId('document-owner-cell-alive')).toHaveText('true');
        expect(await events(page)).toEqual(initialEvents);
        expect((await snapshot(page)).properties.title.input).toEqual({
            kind: 'value',
            value: title,
        });
        expect((await rows(page)).map((row) => [row.key, row.value.properties.code.input])).toEqual(
            [
                ['a', { kind: 'value', value: 'A' }],
                ['b', { kind: 'value', value: code }],
            ],
        );
        await expect(cell(page, 'b')).toHaveValue(code);
        // Previously captured requests stay retired after the new projection is mounted.
        await button(page, 'Replay captured document intents').click();
        expect((await read(page, 'requests')).every(([, , admitted]) => !admitted)).toBe(true);
        expect(await events(page)).toEqual(initialEvents);
        await button(page, 'Root action').click();
        await button(page, 'Business row b').click();
        await cell(page, 'b').fill('Current B');
        await expect
            .poll(async () => (await rows(page))[1].value.properties.code.input)
            .toEqual({ kind: 'raw', text: 'Current B' });
        const next = await events(page);
        expect(next.slice(initialEvents.length).map(([kind]) => kind)).toEqual([
            'form',
            'business',
            'cell',
        ]);
        expect(next.at(-1)[1].key).toBe('b');
        expect(errors).toEqual([]);
    });
}

for (const reuseKey of [false, true]) {
    test(`row lifetime: ${reuseKey ? 'same-key replacement' : 'removal'} retires old row but retains unrelated business actions`, async ({
        page,
    }) => {
        const errors = await open(page);
        const labels = [
            'Business row b',
            'Remove Row b',
            'Add row to Owner lines',
            'Business row a',
            'Collection action',
        ];
        await captureActions(page, labels);
        await captureCell(page, 'b');
        await button(page, reuseKey ? 'Replace row and replay' : 'Remove row and replay').click();
        await expect(page.getByTestId('document-owner-transition')).toHaveText(
            reuseKey ? 'row-replaced' : 'row-removed',
        );
        await expect(requests(page)).toHaveText(
            JSON.stringify([
                ...rejects(labels.slice(0, 3)),
                ['Business row a', true, true],
                ['Collection action', true, true],
            ]),
        );
        await expect(page.getByTestId('document-owner-cell-alive')).toHaveText('true');
        const expected = [
            ['business', 'lines', 'a', 'row'],
            ['business', 'lines', null, 'collection'],
        ];
        expect(await events(page)).toEqual(expected);
        expect((await rows(page)).map((row) => row.key)).toEqual(reuseKey ? ['a', 'b'] : ['a']);
        if (reuseKey) {
            await expect(cell(page, 'b')).toHaveValue('New B');
            expect((await rows(page))[1].value.properties.code.input).toEqual({
                kind: 'value',
                value: 'New B',
            });
            await button(page, 'Business row b').click();
            await cell(page, 'b').fill('Current replacement');
            await expect
                .poll(async () => (await rows(page))[1].value.properties.code.input)
                .toEqual({ kind: 'raw', text: 'Current replacement' });
            await button(page, 'Remove Row b').click();
        } else {
            await expect(cell(page, 'b')).toHaveCount(0);
            await button(page, 'Add row to Owner lines').click();
            await expect(cell(page, 'c')).toHaveValue('C');
            await cell(page, 'c').fill('Current added');
            await expect
                .poll(async () => (await rows(page))[1].value.properties.code.input)
                .toEqual({ kind: 'raw', text: 'Current added' });
            await button(page, 'Remove Row c').click();
        }
        await expect.poll(async () => (await rows(page)).map((row) => row.key)).toEqual(['a']);
        expect((await events(page)).slice(expected.length).map(([kind]) => kind)).toEqual(
            reuseKey ? ['business', 'cell', 'structure'] : ['structure', 'cell', 'structure'],
        );
        expect(errors).toEqual([]);
    });
}
