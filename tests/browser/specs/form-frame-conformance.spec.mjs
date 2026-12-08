import { test, expect } from '@playwright/test';

const frames = [
    ['form', 'qa-external-form-frame'],
    ['formBody', 'qa-external-form-body'],
    ['formTabs', 'qa-external-form-tabs'],
    ['formSection', 'qa-external-form-section'],
    ['formGroup', 'qa-external-form-group'],
    ['formActions', 'qa-external-form-actions'],
    ['listGrid', 'qa-conformance-list-frame'],
    ['detailGrid', 'qa-conformance-detail-frame'],
];
const amount = (page) => page.getByLabel('Frame exact amount', { exact: true });
const cell = (page) => page.getByLabel('Quantity — Line one', { exact: true });
const draft = (page) => page.getByLabel('Frame-owned draft', { exact: true });
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const section = (page) => page.getByRole('button', { name: 'Frame details', exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const read = async (page, id) => JSON.parse(await page.getByTestId(`frame-${id}`).textContent());
const switchTheme = (page, name) => button(page, name).evaluate((node) => node.click());
const same = async (locator, original) =>
    expect(await locator.evaluate((node, previous) => node === previous, original)).toBe(true);
const resolution = async (page, external) => {
    await expect
        .poll(() => read(page, 'resolution'))
        .toEqual(frames.map(([key]) => ({ key, external })));
    for (const [, selector] of frames) {
        if (external) await expect(page.locator(selector).first()).toBeAttached();
        else await expect(page.locator(selector)).toHaveCount(0);
    }
};

for (const provider of ['advanced', 'facade']) {
    test.describe(provider, () => {
        const errors = new WeakMap();
        test.beforeEach(async ({ page }) => {
            errors.set(page, []);
            page.on('pageerror', (error) => errors.get(page).push(error.message));
            await page.goto(
                `/default-theme/?scenario=component-conformance&frames${provider === 'facade' ? '&facade' : ''}`,
            );
        });
        test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

        test('all eight external frames compose with D1 and preserve functional hosts', async ({
            page,
        }) => {
            await resolution(page, true);
            await expect(page.locator('qa-conformance-shell')).toBeAttached();
            await expect(page.getByTestId('external-menu')).toHaveCount(2);
            await expect(page.getByTestId('external-overflow')).toBeAttached();
            await expect(page.getByTestId('host-presence')).toBeAttached();
            await expect(
                page.getByRole('form', { name: 'Frame conformance form', exact: true }),
            ).toBeVisible();
            await expect(amount(page)).toHaveValue('18446744073709551615');
            await expect(amount(page)).toHaveAccessibleDescription('Exact amount help');
            await expect(cell(page)).toHaveValue('18446744073709551615');
            await expect(button(page, 'Blocked frame action')).toBeDisabled();
            await button(page, 'Inspect frame').click();
            await expect.poll(() => read(page, 'actions')).toEqual(['inspect']);
            await amount(page).fill('18446744073709551616e-');
            await expect
                .poll(() => read(page, 'input'))
                .toEqual({ kind: 'raw', text: '18446744073709551616e-' });
            await expect
                .poll(() => read(page, 'edits'))
                .toEqual([
                    {
                        id: 'amount',
                        path: [{ kind: 'property', name: 'amount' }],
                        input: { kind: 'raw', text: '18446744073709551616e-' },
                    },
                ]);
            await expect(page.getByTestId('frame-scalar')).toHaveText('0');
            await cell(page).fill('18446744073709551617');
            await expect
                .poll(() => read(page, 'changes'))
                .toEqual([
                    {
                        kind: 'cell',
                        collectionId: 'rows',
                        collectionPath: [{ kind: 'property', name: 'rows' }],
                        key: 'one',
                        field: 'quantity',
                        path: [
                            { kind: 'property', name: 'rows' },
                            { kind: 'row', key: 'one' },
                            { kind: 'property', name: 'quantity' },
                        ],
                        value: '18446744073709551617',
                    },
                ]);
            const list = page.getByRole('table', { name: 'Frame list', exact: true });
            await expect(list).toContainText('18446744073709551617');
            await list.getByRole('button', { name: 'Select Line one', exact: true }).click();
            await expect(page.getByTestId('frame-selection')).toHaveText('one');
            await tab(page, 'Frame main tab').focus();
            await page.keyboard.press('ArrowDown');
            await expect(tab(page, 'Frame other tab')).toBeFocused();
            await expect(tab(page, 'Frame other tab')).toHaveAttribute('aria-selected', 'true');
            await expect(amount(page)).toBeHidden();
            await expect(
                page.getByRole('group', { name: 'Frame empty group', exact: true }),
            ).toBeVisible();
            await button(page, 'Reveal frame cell').click();
            await expect(cell(page)).toBeFocused();
            await expect(tab(page, 'Frame main tab')).toHaveAttribute('aria-selected', 'true');
            await button(page, 'Toggle frame read only').click();
            await expect(amount(page)).toHaveJSProperty('readOnly', true);
            await expect(cell(page)).toHaveJSProperty('readOnly', true);
            await expect(draft(page)).toHaveJSProperty('readOnly', true);
            await expect.poll(() => read(page, 'edits')).toHaveLength(1);
            await expect.poll(() => read(page, 'changes')).toHaveLength(1);
        });

        test('isolated frame replacement retains views, focus and rejects retired form actions', async ({
            page,
        }) => {
            await resolution(page, true);
            await draft(page).fill('Retained application state');
            await amount(page).fill('18446744073709551618');
            const nodes = await Promise.all([
                draft(page).elementHandle(),
                amount(page).elementHandle(),
                cell(page).elementHandle(),
            ]);
            const capture = page
                .locator('qa-external-form-actions')
                .getByRole('button', { name: 'Capture action context', exact: true });
            const replay = () => page.evaluate(() => window.__qaFormAction('inspect'));
            await capture.click();
            await draft(page).focus();
            await switchTheme(page, 'Fallback frames');
            await resolution(page, false);
            await expect(draft(page)).toBeFocused();
            await same(draft(page), nodes[0]);
            await same(amount(page), nodes[1]);
            await same(cell(page), nodes[2]);
            expect(await replay()).toBe(false);
            await expect.poll(() => read(page, 'actions')).toEqual([]);
            await section(page).click();
            await expect(draft(page)).toBeHidden();
            await switchTheme(page, 'External frames');
            await resolution(page, true);
            await expect(section(page)).toBeFocused();
            await expect(section(page)).toHaveAttribute('aria-expanded', 'false');
            await section(page).click();
            await expect(draft(page)).toHaveValue('Retained application state');
            await expect(amount(page)).toHaveValue('18446744073709551618');
            await same(draft(page), nodes[0]);
            await same(amount(page), nodes[1]);
            await same(cell(page), nodes[2]);
            expect(await replay()).toBe(false);
            await capture.click();
            expect(await replay()).toBe(true);
            await expect.poll(() => read(page, 'actions')).toEqual(['inspect']);
            await expect.poll(() => read(page, 'edits')).toHaveLength(1);
            await expect.poll(() => read(page, 'changes')).toEqual([]);
        });
    });
}
