import { test, expect } from '@playwright/test';

const keys = [
    'BOOLEAN',
    'STRING',
    'TEXT',
    'INTEGER',
    'DECIMAL',
    'UUID',
    'DATE',
    'TIME',
    'DATETIME',
    'ENUM',
    'BINARY',
];
const read = async (page, id) => JSON.parse(await page.getByTestId(id).textContent());
const field = (page, key) => page.getByLabel(key, { exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const editEvent = (id, value) => ({ id, path: [{ kind: 'property', name: id }], value });
const routes = ['', '&facade=1'];
const faults = new WeakMap();
test.beforeEach(({ page }) => {
    const errors = [];
    faults.set(page, errors);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
});
test.afterEach(({ page }) => expect(faults.get(page)).toEqual([]));

for (const suffix of routes) {
    const mode = suffix ? 'facade' : 'advanced runtime';
    const open = (page) => page.goto('/default-theme/?scenario=artifact-conformance' + suffix);
    test(`${mode}: all fifteen external artifacts resolve and mount; projection and navigation stay application controlled`, async ({
        page,
    }) => {
        await open(page);
        await expect(page.locator('qa-conformance-shell')).toBeVisible();
        const result = await read(page, 'artifact-resolution');
        expect(result.theme).toBe('artifact-conformance-external');
        expect(result.artifacts.map((item) => item.key).sort()).toEqual(
            [
                'shell',
                'navigation',
                'panel',
                'field.PASSWORD',
                ...keys.map((key) => 'field.' + key),
            ].sort(),
        );
        expect(result.artifacts.every((item) => item.external)).toBe(true);
        await expect(page.locator('qa-conformance-navigation')).toHaveCount(1);
        await expect(page.locator('qa-conformance-panel aur-form')).toHaveCount(1);
        await expect(
            page.getByRole('heading', { name: 'External artifact consumer', exact: true }),
        ).toHaveCount(1);
        await expect(page.getByText('Consumer footer', { exact: true })).toHaveCount(1);
        await expect(
            page
                .getByRole('complementary', { name: 'Conformance tools' })
                .getByText('Consumer tools'),
        ).toBeVisible();
        await expect(
            page.getByTestId('artifact-unclaimed').getByText('Consumer unclaimed contribution'),
        ).toBeVisible();
        for (const key of keys) await expect(field(page, key)).toBeVisible();
        await expect(
            page.locator('qa-conformance-password').getByLabel('PASSWORD'),
        ).toHaveAttribute('type', 'password');
        await expect(page.locator('qa-conformance-text')).toHaveCount(7);
        for (const kind of ['multiline', 'boolean', 'enum', 'binary']) {
            await expect(page.locator('qa-conformance-' + kind)).toHaveCount(1);
        }
        await expect(
            page.locator(
                'aur-default-shell, aur-default-navigation, aur-default-panel, aur-default-string, aur-default-number, aur-default-text, aur-default-date, aur-default-time, aur-default-boolean, aur-default-enum, aur-default-binary',
            ),
        ).toHaveCount(0);
        const current = page.getByRole('link', { name: 'Current artifact page' });
        await expect(current).toHaveAttribute('aria-current', 'page');
        const before = page.url();
        await current.click();
        expect(page.url()).toBe(before);
        await button(page, 'Consumer action').click();
        await expect(page.getByText('Blocked action', { exact: true })).toHaveAttribute(
            'aria-disabled',
            'true',
        );
        await expect(page.getByRole('link', { name: 'Native download' })).toHaveAttribute(
            'download',
            'artifact.txt',
        );
        await expect(page.getByRole('link', { name: 'Native new tab' })).toHaveAttribute(
            'target',
            '_blank',
        );
        await expect
            .poll(() => read(page, 'artifact-navigation-events'))
            .toEqual([
                { kind: 'link', id: 'current' },
                { kind: 'action', id: 'action' },
            ]);
        expect(await read(page, 'artifact-events')).toEqual([]);
        await expect(page.getByTestId('artifact-unexpected')).toHaveText('0');
    });

    test(`${mode}: external scalar artifacts preserve exact values, accessible feedback, and one admitted channel`, async ({
        page,
    }) => {
        await open(page);
        await expect(field(page, 'INTEGER')).toHaveValue('18446744073709551615');
        await expect(field(page, 'DECIMAL')).toHaveValue('9223372036854775807.123456789');
        await expect(field(page, 'TIME')).toHaveValue('12:34:56.1234567');
        await expect(field(page, 'DATETIME')).toHaveValue('2026-12-08T12:34:56.1234567+01:00');
        await expect(field(page, 'BINARY')).toHaveText('AAEC/w==');
        await expect(field(page, 'INTEGER')).toHaveAttribute('aria-invalid', 'true');
        const described = (await field(page, 'INTEGER').getAttribute('aria-describedby')).split(
            /\s+/,
        );
        expect(described).toEqual(
            expect.arrayContaining(['artifact-INTEGER-help', 'artifact-INTEGER-feedback']),
        );
        await expect(page.locator('#artifact-INTEGER-help')).toHaveText('Exact integer text');
        await expect(page.locator('#artifact-INTEGER-feedback')).toHaveText('Example feedback');
        const edits = [
            ['STRING', '  exact e\u0301  '],
            ['TEXT', 'Another line\nAnd another'],
            ['INTEGER', '18446744073709551616'],
            ['DECIMAL', '-9223372036854775808.000000001'],
            ['UUID', '550e8400-e29b-41d4-a716-446655440001'],
            ['DATE', '2026-12-09'],
            ['TIME', '23:59:59.123456789'],
            ['DATETIME', '2026-12-09T23:59:59.123456789+01:00'],
        ];
        const observedEdits = [];
        for (const [id, value] of edits) {
            const control = field(page, id);
            if (id === 'TEXT') {
                // A multiline fill can produce several native input events in Chromium.
                // Compare every observation, including equal successive values, without deduplication.
                await control.evaluate((node) => {
                    const inputs = [];
                    node.__qaNativeInputs = inputs;
                    node.addEventListener('input', () => inputs.push(node.value), true);
                });
                await control.fill(value);
                const inputs = await control.evaluate((node) => node.__qaNativeInputs);
                expect(inputs.length).toBeGreaterThan(0);
                expect(inputs.at(-1)).toBe(value);
                observedEdits.push(...inputs.map((text) => [id, text]));
                await expect
                    .poll(() => read(page, 'artifact-events'), {
                        message: `TEXT: one intent for each of ${inputs.length} native input events`,
                    })
                    .toEqual(observedEdits.map(([key, text]) => editEvent(key, text)));
            } else {
                await control.fill(value);
                observedEdits.push([id, value]);
            }
            await expect(control).toHaveValue(value);
        }
        expect(await field(page, 'BOOLEAN').evaluate((node) => node.indeterminate)).toBe(true);
        await field(page, 'BOOLEAN').check();
        await field(page, 'BOOLEAN').uncheck();
        await field(page, 'ENUM').selectOption({ index: 1 });
        await field(page, 'ENUM').selectOption({ index: 2 });
        await field(page, 'ENUM').selectOption({ index: 0 });
        const expected = [
            ...observedEdits,
            ['BOOLEAN', true],
            ['BOOLEAN', false],
            ['ENUM', ''],
            ['ENUM', 'ready'],
            ['ENUM', null],
        ].map(([id, value]) => editEvent(id, value));
        await expect.poll(() => read(page, 'artifact-events')).toEqual(expected);
        const values = await read(page, 'artifact-values');
        for (const [id, value] of edits) expect(values[id]).toBe(value);
        expect(values).toMatchObject({ BOOLEAN: false, ENUM: null, BINARY: 'AAEC/w==' });
        for (const restriction of ['Disable artifacts', 'Read-only artifacts']) {
            await button(page, restriction).click();
            await expect(field(page, 'BOOLEAN')).toBeDisabled();
            await expect(field(page, 'ENUM')).toBeDisabled();
            for (const [id] of edits) {
                if (restriction === 'Disable artifacts')
                    await expect(field(page, id)).toBeDisabled();
                else await expect(field(page, id)).toHaveAttribute('readonly', '');
            }
            await field(page, 'INTEGER').dispatchEvent('input');
            await field(page, 'BOOLEAN').dispatchEvent('change');
            await field(page, 'ENUM').dispatchEvent('change');
            expect(await read(page, 'artifact-events')).toEqual(expected);
            expect(await read(page, 'artifact-values')).toEqual(values);
        }
        await button(page, 'Allow edits').click();
        await expect(field(page, 'INTEGER')).toBeEditable();
        await expect(field(page, 'INTEGER')).toHaveValue(values.INTEGER);
        await expect(page.getByTestId('artifact-unexpected')).toHaveText('0');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    });
}
