import { test, expect } from '@playwright/test';

const keys = [
    'listQuery',
    'listPagination',
    'listGridBody',
    'detailRowActions',
    'detailCollectionActions',
    'detailGridBody',
    'feedbackMessages',
    'feedbackSummary',
];
const listProbe = (page) => page.getByTestId('combined-list');
const list = (page) => listProbe(page).locator('aur-list-grid').first();
const gridProbe = (page) => page.getByTestId('combined-grid');
const detail = (page) =>
    gridProbe(page)
        .locator('aur-detail-grid')
        .filter({
            has: page.getByRole('region', { name: 'First rows', exact: true }),
        });
// Use a stable runtime host rather than the replaceable detail body for shared locators.
const amount = (page) => gridProbe(page).getByLabel('Amount — Row b', { exact: true });
const query = (page) => list(page).getByRole('textbox', { name: /^Filter text/ });
const feedback = (page) => page.getByTestId('combined-feedback');
const summary = (page) => feedback(page).locator('aur-feedback-summary');
const cell = (page) => feedback(page).getByRole('textbox', { name: /^Editable cell/ });
const button = (owner, name) => owner.getByRole('button', { name, exact: true });
const read = async (page, id) => JSON.parse(await page.getByTestId(id).textContent());
const activate = (page, name) => button(page, name).evaluate((node) => node.click());
const same = async (locator, previous) =>
    expect(await locator.evaluate((node, old) => node === old, previous)).toBe(true);
const snapshot = (page) =>
    Promise.all(
        [
            'list-state',
            'list-events',
            'grid-data',
            'grid-event',
            'feedback-state',
            'feedback-events',
        ].map((id) => page.getByTestId(id).textContent()),
    );
const assertPorts = async (page, external) => {
    await expect
        .poll(() => read(page, 'grid-port-resolution'))
        .toEqual(keys.map((key) => ({ key, external })));
    for (const selector of [
        'qa-external-list-query',
        'qa-external-list-pagination',
        'qa-list-body-cards',
        '[data-qa-detail-cards]',
        'qa-detail-action-list',
        'qa-feedback-messages',
        '[data-qa-summary]',
    ]) {
        if (external) await expect(page.locator(selector).first()).toBeAttached();
        else await expect(page.locator(selector)).toHaveCount(0);
    }
    await expect(page.locator('qa-conformance-shell')).toBeAttached();
    await expect(page.getByTestId('external-menu')).toHaveCount(2);
    await expect(page.getByTestId('external-overflow')).toBeAttached();
    await expect(page.locator('qa-external-form-frame').first()).toBeAttached();
    await expect(page.locator('qa-conformance-list-frame').first()).toBeAttached();
    await expect(page.locator('qa-conformance-detail-frame').first()).toBeAttached();
};

for (const provider of ['advanced', 'facade']) {
    test.describe(provider, () => {
        const errors = new WeakMap();
        test.beforeEach(async ({ page }) => {
            errors.set(page, []);
            page.on('pageerror', (error) => errors.get(page).push(error.message));
            await page.goto(
                `/default-theme/?scenario=component-conformance&grid-ports&aggregate-feedback=1&summary-probes=1${provider === 'facade' ? '&facade' : ''}`,
            );
        });
        test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

        test('eight external grid and feedback ports compose with the preceding independent catalog', async ({
            page,
        }) => {
            await assertPorts(page, true);
            const score = gridProbe(page).getByLabel('Score — Row b', { exact: true });
            await expect(score).toBeVisible();
            await expect(gridProbe(page).locator('qa-rating-number').first()).toBeAttached();
            await query(page).fill('  9007199254740993e- /?#  ');
            await button(list(page), 'Apply query').click();
            await expect.poll(async () => (await read(page, 'list-events')).applies.length).toBe(1);
            expect(
                (await read(page, 'list-events')).applies[0].find((item) => item.id === 'filter')
                    .value,
            ).toBe('  9007199254740993e- /?#  ');
            await button(list(page), 'Next page').click();
            await expect
                .poll(async () => (await read(page, 'list-events')).pages)
                .toEqual([{ direction: 'next', offset: 2, pageSize: 2 }]);
            expect((await read(page, 'list-state')).mode).toBe('a');
            await button(listProbe(page), 'Toggle selection acceptance').click();
            const row = list(page).locator('article[data-card-key="b"]');
            await row.getByRole('checkbox').click();
            await expect(row.getByRole('checkbox')).toBeChecked();
            await expect
                .poll(async () => (await read(page, 'list-events')).selection)
                .toEqual([{ key: 'b', selected: true }]);
            await row.getByRole('button', { name: /^Select Repeated/ }).click();
            await expect.poll(async () => (await read(page, 'list-events')).single).toEqual(['b']);
            const listBefore = await read(page, 'list-events');
            await button(gridProbe(page), 'Semantic aggregates').click();
            await expect(
                detail(page).locator('qa-feedback-messages [data-scope="collection"]'),
            ).toBeAttached();
            await expect(
                detail(page).locator('qa-feedback-messages [data-scope="row"]').first(),
            ).toBeAttached();
            await amount(page).fill('9223372036854775808.000000001e-');
            await expect
                .poll(() => read(page, 'grid-event'))
                .toMatchObject({
                    kind: 'cell',
                    collectionId: 'first',
                    key: 'b',
                    field: 'amount',
                    value: '9223372036854775808.000000001e-',
                });
            await expect(
                gridProbe(page).getByLabel('Locked — Row b', { exact: true }),
            ).toBeDisabled();
            await button(detail(page), 'Move up Row b').click();
            await expect
                .poll(() => read(page, 'grid-event'))
                .toMatchObject({ kind: 'move-row', key: 'b', before: 'a', collectionId: 'first' });
            await button(detail(page), 'Add row to First rows').click();
            await expect
                .poll(() => read(page, 'grid-event'))
                .toMatchObject({ kind: 'add-row', collectionId: 'first' });
            await button(detail(page), 'Remove Row new-1').click();
            await expect
                .poll(() => read(page, 'grid-event'))
                .toMatchObject({ kind: 'remove-row', key: 'new-1', collectionId: 'first' });
            await expect(amount(page)).toHaveValue('9223372036854775808.000000001e-');
            expect(await read(page, 'list-events')).toEqual(listBefore);
            await summary(page)
                .getByRole('button', { name: /Cell failure one/ })
                .click();
            await expect(cell(page)).toBeFocused();
            await expect
                .poll(async () => (await read(page, 'feedback-events')).results)
                .toEqual([true]);
            expect((await read(page, 'feedback-events')).requests).toEqual([
                [
                    { kind: 'property', name: 'rows' },
                    { kind: 'row', key: 'opaque /?#' },
                    { kind: 'property', name: 'value' },
                ],
            ]);
            const description = (await cell(page).getAttribute('aria-describedby'))
                .split(/\s+/)
                .find((id) => id.endsWith('-feedback'));
            expect(description).toBeTruthy();
            const anchor = page.locator(`[id=${JSON.stringify(description)}]`);
            await expect(anchor).toHaveCount(1);
            await expect(
                anchor.locator('qa-feedback-messages [data-scope="field"]'),
            ).toBeAttached();
            await expect(anchor).toContainText('Text is shorter than the declared minimum length.');
            await cell(page).fill('  exact e\u0301  ');
            await expect.poll(async () => (await read(page, 'feedback-events')).edits).toBe(1);
            expect((await read(page, 'feedback-events')).unexpected).toBe(0);
        });

        test('isolated eight-port replacement retains editors and retires requests without changing application state', async ({
            page,
        }) => {
            await assertPorts(page, true);
            await query(page).fill('  query /?#  ');
            await amount(page).fill('18446744073709551616e-');
            await expect
                .poll(() => read(page, 'grid-event'))
                .toMatchObject({ kind: 'cell', key: 'b', value: '18446744073709551616e-' });
            await summary(page)
                .getByRole('button', { name: /Cell failure one/ })
                .click();
            await expect(cell(page)).toBeFocused();
            await cell(page).fill('  retained draft  ');
            await expect.poll(async () => (await read(page, 'feedback-events')).edits).toBe(1);
            await button(list(page), 'Capture query callback').click();
            await button(list(page), 'Capture pagination callback').click();
            await button(list(page), 'Capture body callback').click();
            await button(
                detail(page)
                    .locator('qa-detail-action-list')
                    .filter({ has: button(page, 'Remove Row b') }),
                'Capture action callback',
            ).click();
            await button(summary(page), 'Capture summary request').click();
            const targets = [query(page), amount(page), cell(page)];
            const nodes = await Promise.all(targets.map((target) => target.elementHandle()));
            const before = await snapshot(page);
            await cell(page).focus();
            for (const [name, external] of [
                ['Fallback grid ports', false],
                ['External grid ports', true],
            ]) {
                await activate(page, name);
                await assertPorts(page, external);
                await expect(cell(page)).toBeFocused();
                for (const [index, target] of targets.entries()) await same(target, nodes[index]);
                await expect(query(page)).toHaveValue('  query /?#  ');
                await expect(amount(page)).toHaveValue('18446744073709551616e-');
                await expect(cell(page)).toHaveValue('  retained draft  ');
                expect(
                    await page.evaluate(() => [
                        window.__qaListApply(),
                        window.__qaListPage('next'),
                        window.__qaListBody({ kind: 'activate', key: 'b' }),
                        window.__qaDetailAction('remove'),
                    ]),
                ).toEqual([false, false, false, false]);
                await button(feedback(page), 'Replay captured request').evaluate((node) =>
                    node.click(),
                );
                await expect(feedback(page).getByTestId('summary-replay')).toHaveText(
                    external ? '2:false' : '1:false',
                );
                expect(await snapshot(page)).toEqual(before);
            }
            // New equivalent callbacks must remain live after reactivation.
            await button(list(page), 'Next page').click();
            await expect.poll(async () => (await read(page, 'list-events')).pages.length).toBe(1);
            await summary(page)
                .getByRole('button', { name: /Cell failure two/ })
                .click();
            await expect(cell(page)).toBeFocused();
            await expect
                .poll(async () => (await read(page, 'feedback-events')).results)
                .toEqual([true, true]);
        });
    });
}
