import { test, expect } from '@playwright/test';

const keys = [
    'field.BOOLEAN',
    'field.STRING',
    'field.TEXT',
    'field.INTEGER',
    'field.DECIMAL',
    'field.UUID',
    'field.DATE',
    'field.TIME',
    'field.DATETIME',
    'field.ENUM',
    'field.BINARY',
    'choice-selector',
    'optional-control',
];
const field = (page, key) => page.locator('#external-' + key.replace('.', '-'));
const editor = (page, key) => page.locator(`qa-conformance-editor [data-editor-key="${key}"]`);
const read = async (page, name) =>
    JSON.parse(await page.getByTestId(`editor-conformance-${name}`).textContent());
const button = (page, name) => page.getByRole('button', { name, exact: true });
// One originating input event, including multiline text: do not infer a browser
// event count from Playwright's higher-level fill implementation.
async function inputValue(control, value) {
    await control.evaluate((node, text) => {
        node.value = text;
        node.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
}
const textCases = [
    ['field.STRING', '  exact  '],
    ['field.TEXT', 'First\nSecond'],
    ['field.INTEGER', '18446744073709551616'],
    ['field.DECIMAL', '-00012345678901234567890.00000000001'],
    ['field.UUID', '550e8400-e29b-41d4-a716-446655440001'],
    ['field.DATE', '2026-12-09'],
    ['field.TIME', '12:34:57.1234567'],
    ['field.DATETIME', '2026-12-08T12:34:56.1234567+05:30'],
];
const event = (channel, id, value) => ({
    channel,
    event: {
        id,
        path: [{ kind: 'property', name: id }],
        ...(channel === 'lossless' ? { input: value } : { value }),
    },
});
const raw = (text) => ({ kind: 'raw', text });
const present = (value) => ({ kind: 'value', value });

for (const provider of ['advanced', 'facade']) {
    const url = `/default-theme/?scenario=editor-conformance${provider === 'facade' ? '&facade=1' : ''}`;
    for (const channel of ['scalar', 'lossless']) {
        test(`${provider}: all thirteen independent ${channel} editor presentations preserve exact intents`, async ({
            page,
        }) => {
            const errors = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await page.goto(url + (channel === 'scalar' ? '&scalar=1' : ''));
            await expect(page.locator('qa-conformance-editor')).toHaveCount(keys.length);
            await expect(page.locator('aur-editor-value-presentation')).toHaveCount(0);
            expect(await read(page, 'resolution')).toEqual(
                keys.map((key) => ({ key, source: 'active', external: true })),
            );
            for (const key of keys)
                await expect(editor(page, key)).toHaveAttribute('data-channel', channel);
            await expect(field(page, 'field.INTEGER')).toHaveValue('18446744073709551615');
            await expect(field(page, 'field.INTEGER')).toHaveAttribute('aria-invalid', 'true');
            await expect(field(page, 'field.INTEGER')).toHaveAccessibleDescription(
                'Exact integer help Exact integer feedback',
            );
            expect(await read(page, 'events')).toEqual([]);
            const expected = [];
            await field(page, 'field.BOOLEAN').check();
            expected.push(
                event(channel, 'field.BOOLEAN', channel === 'lossless' ? present(true) : true),
            );
            for (const [key, value] of textCases) {
                await inputValue(field(page, key), value);
                expected.push(event(channel, key, channel === 'lossless' ? raw(value) : value));
                await expect(field(page, key)).toHaveValue(value);
            }
            if (channel === 'lossless') {
                await inputValue(field(page, 'field.BINARY'), ' AAE C/w== ');
                expected.push(event(channel, 'field.BINARY', raw(' AAE C/w== ')));
                await inputValue(page.locator('#external-field-DATE-date'), '2026-12-10');
                expected.push(event(channel, 'field.DATE', raw('2026-12-10')));
                await inputValue(page.locator('#external-field-TIME-time'), '12:35:01');
                expected.push(event(channel, 'field.TIME', raw('12:35:01')));
            } else {
                await expect(field(page, 'field.BINARY')).toHaveText('AAEC/w==');
            }
            await field(page, 'field.ENUM').selectOption({ label: '02' });
            expected.push(
                event(channel, 'field.ENUM', channel === 'lossless' ? present('02') : '02'),
            );
            const next = editor(page, 'choice-selector').locator('button[data-page-role="next"]');
            await next.click();
            await expect.poll(() => read(page, 'pages')).toEqual(['next']);
            await field(page, 'choice-selector').selectOption({ label: 'Second choice' });
            expected.push(
                event(channel, 'choice-selector', channel === 'lossless' ? present('02') : '02'),
            );
            await field(page, 'optional-control').check();
            expected.push(
                event(channel, 'optional-control', channel === 'lossless' ? present(true) : true),
            );
            await expect.poll(() => read(page, 'events')).toEqual(expected);
            const values = await read(page, 'inputs');
            for (const [key, value] of textCases) {
                if (channel === 'lossless' && ['field.DATE', 'field.TIME'].includes(key)) continue;
                expect(values[key]).toEqual(channel === 'lossless' ? raw(value) : present(value));
            }
            await button(page, 'Toggle read only').click();
            await expect(field(page, 'field.INTEGER')).toHaveJSProperty('readOnly', true);
            await expect(field(page, 'field.BOOLEAN')).toBeDisabled();
            await expect(field(page, 'field.ENUM')).toBeDisabled();
            await inputValue(field(page, 'field.INTEGER'), 'must not change');
            await expect.poll(() => read(page, 'events')).toEqual(expected);
            await button(page, 'Toggle read only').click();
            await button(page, 'Toggle disabled').click();
            await expect(field(page, 'field.INTEGER')).toBeDisabled();
            await inputValue(field(page, 'field.INTEGER'), 'disabled edit');
            await expect.poll(() => read(page, 'events')).toEqual(expected);
            await button(page, 'Toggle disabled').click();
            await expect(field(page, 'field.INTEGER')).toBeEnabled();
            expect(errors).toEqual([]);
        });
    }
    test(`${provider}: external lossless editor reconciles optional fallback, stale observations and logical focus`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(url);
        const integer = field(page, 'field.INTEGER');
        await expect(integer).toHaveValue('18446744073709551615');
        await integer.focus();
        await inputValue(integer, '18446744073709551615e-');
        await expect
            .poll(() => read(page, 'events'))
            .toEqual([event('lossless', 'field.INTEGER', raw('18446744073709551615e-'))]);
        const original = await integer.elementHandle();
        await button(page, 'Fallback editor').evaluate((node) => node.click());
        await expect(page.locator('qa-conformance-editor')).toHaveCount(0);
        await expect(integer).toBeFocused();
        await expect(integer).toHaveValue('18446744073709551615e-');
        await expect.poll(() => original.evaluate((node) => node.isConnected)).toBe(false);
        await button(page, 'External editor').evaluate((node) => node.click());
        await expect(integer).toBeFocused();
        await button(page, 'Replay observation').click();
        await expect(page.getByTestId('editor-conformance-replay')).toHaveText('false');
        await inputValue(integer, 'new draft');
        await button(page, 'Replace binding').click();
        await button(page, 'Replay observation').click();
        await expect(page.getByTestId('editor-conformance-replay')).toHaveText('false');
        await expect(integer).toHaveValue('new draft');
        await button(page, 'Optional raw').click();
        const choice = field(page, 'optional-control');
        await expect(choice).toHaveJSProperty('tagName', 'SELECT');
        await expect(page.locator('#external-optional-control-draft')).toHaveValue('not a boolean');
        // Force a noncanonical token through one originating native observation.
        await choice.evaluate((node) => {
            node.add(new Option('forged', '1.5'));
            node.value = '1.5';
            node.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await expect(choice).toHaveValue('');
        await expect.poll(() => read(page, 'events')).toHaveLength(2);
        await choice.selectOption('1');
        await expect
            .poll(() => read(page, 'inputs'))
            .toMatchObject({ 'optional-control': present(true) });
        await expect(field(page, 'optional-control')).toBeChecked();
        // Keep the consumer page unchanged so busy is the only retirement boundary.
        await button(page, 'Hold page').click();
        const next = editor(page, 'choice-selector').locator('button[data-page-role="next"]');
        await expect(next).toBeEnabled();
        await next.click();
        await expect.poll(() => read(page, 'pages')).toEqual(['next']);
        await expect(next).toBeEnabled();
        await button(page, 'Toggle page busy').click();
        await expect(next).toBeDisabled();
        await button(page, 'Replay observation').click();
        await expect(page.getByTestId('editor-conformance-replay')).toHaveText('false');
        await button(page, 'Toggle page busy').click();
        await expect(next).toBeEnabled();
        await button(page, 'Replay observation').click();
        await expect(page.getByTestId('editor-conformance-replay')).toHaveText('false');
        await expect.poll(() => read(page, 'pages')).toEqual(['next']);
        // A fresh observation must still be admitted for the same available direction.
        await next.click();
        await expect.poll(() => read(page, 'pages')).toEqual(['next', 'next']);
        await integer.focus();
        const beforeLanguage = await integer.elementHandle();
        await button(page, 'Spanish').evaluate((node) => node.click());
        await expect(integer).toBeFocused();
        expect(await integer.evaluate((node, old) => node === old, beforeLanguage)).toBe(true);
        await expect.poll(() => read(page, 'events')).toHaveLength(3);
        expect(errors).toEqual([]);
    });
}
