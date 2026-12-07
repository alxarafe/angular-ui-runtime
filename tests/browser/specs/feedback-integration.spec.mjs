import { test, expect } from '@playwright/test';

const errors = new WeakMap();
const button = (owner, name) => owner.getByRole('button', { name, exact: true });
const list = (page) => page.getByTestId('combined-list').locator('aur-list-grid').first();
const grid = (page) => page.getByTestId('combined-grid');
const feedback = (page) => page.getByTestId('combined-feedback');
const summary = (page) => feedback(page).locator('aur-feedback-summary');
const action = (page, message) => summary(page).getByRole('button', { name: new RegExp(message) });
const same = (locator, node) => locator.evaluate((element, old) => element === old, node);
const activate = (owner, name) => button(owner, name).evaluate((element) => element.click());
const both = 'feedback-integration-external';
const grids = 'grid-integration-external';
const change = async (page, id) => {
    const toolbar = page.getByTestId('combined-themes');
    await activate(toolbar, id);
    await expect(button(toolbar, id)).toHaveAttribute('aria-pressed', 'true');
};
const external = (anchor, scope) => anchor.locator(`qa-feedback-messages [data-scope="${scope}"]`);
const events = async (page) => JSON.parse(await page.getByTestId('feedback-events').textContent());
const snapshots = (page) =>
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
async function description(page, owner, pattern) {
    await expect
        .poll(async () =>
            ((await owner.getAttribute('aria-describedby')) ?? '')
                .split(/\s+/)
                .some((value) => pattern.test(value)),
        )
        .toBe(true);
    const ids = (await owner.getAttribute('aria-describedby')).split(/\s+/);
    const id = ids.find((value) => pattern.test(value));
    expect(id).toBeTruthy();
    expect(ids.filter((value) => value === id)).toHaveLength(1);
    const anchor = page.locator(`[id=${JSON.stringify(id)}]`);
    await expect(anchor).toHaveCount(1);
    return anchor;
}

test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
    page.on('request', (request) => {
        if (['fetch', 'xhr'].includes(request.resourceType())) faults.push(request.url());
    });
    // The grid probe has application-specific optional renderers in its QA Default.
    // As in the original combined grid spec, use installed APFs with that registration.
    await page.goto(
        '/default-theme/?scenario=grid-integration&i18n=1&aggregate-feedback=1&summary-probes=1',
    );
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('both feedback ports coexist with six external grid ports and retain accessible anchors, exact state and focus', async ({
    page,
}) => {
    await change(page, grids);
    await activate(grid(page), 'Semantic aggregates');
    const detail = grid(page)
        .getByRole('region', { name: 'First rows', exact: true })
        .and(grid(page).locator('[data-qa-detail-cards]'));
    const amount = detail.getByLabel('Amount — Row b', { exact: true });
    await amount.fill('9223372036854775808.000000001e-');
    await expect
        .poll(async () => JSON.parse(await page.getByTestId('grid-event').textContent()))
        .toMatchObject({ kind: 'cell', key: 'b', value: '9223372036854775808.000000001e-' });
    const row = await description(
        page,
        amount.locator('xpath=ancestor::aur-form-field[1]'),
        /^aur-row-message-/,
    );
    const collection = await description(page, detail, /-message$/);
    await action(page, 'Cell failure one').click();
    const cell = feedback(page).getByRole('textbox', { name: /^Editable cell/ });
    await expect(cell).toBeFocused();
    const field = await description(page, cell, /-feedback$/);
    const status = summary(page).getByRole('status');
    const selection = list(page).getByRole('status');
    await expect(selection).toHaveCount(1);
    await expect(field).toContainText('Text is shorter than the declared minimum length.');
    const anchors = [
        [field, 'field'],
        [row, 'row'],
        [collection, 'collection'],
        [selection, 'list-selection'],
    ];
    const nodes = await Promise.all(anchors.map(([anchor]) => anchor.elementHandle()));
    const cellNode = await cell.elementHandle(),
        amountNode = await amount.elementHandle(),
        statusNode = await status.elementHandle();
    const before = await snapshots(page);
    for (const id of [both, grids, both]) {
        await change(page, id);
        await expect(summary(page).locator('[data-qa-summary]')).toHaveCount(id === both ? 1 : 0);
        await expect(list(page).locator('qa-external-list-query')).toHaveCount(1);
        await expect(list(page).locator('qa-external-list-pagination')).toHaveCount(1);
        await expect(list(page).locator('qa-list-body-cards')).toHaveCount(1);
        await expect(detail.locator('[data-qa-row]')).toHaveCount(2);
        await expect(detail.locator('qa-detail-action-list')).toHaveCount(2);
        await expect(
            grid(page)
                .locator('qa-detail-action-list')
                .filter({ has: button(page, 'Add row to First rows') }),
        ).toHaveCount(1);
        for (const [index, [anchor, scope]] of anchors.entries()) {
            await expect(external(anchor, scope)).toHaveCount(id === both ? 1 : 0);
            expect(await same(anchor, nodes[index])).toBe(true);
        }
        await expect(field).toHaveAttribute('aria-live', 'polite');
        for (const anchor of [row, collection]) {
            await expect(anchor).not.toHaveAttribute('aria-live', /.+/);
            await expect(anchor.locator('[aria-live]')).toHaveCount(0);
        }
        await expect(status).toHaveCount(1);
        await expect(status).toHaveAttribute('aria-atomic', 'true');
        expect(await same(status, statusNode)).toBe(true);
        await expect(cell).toBeFocused();
        expect(await same(cell, cellNode)).toBe(true);
        expect(await same(amount, amountNode)).toBe(true);
        await expect(amount).toHaveValue('9223372036854775808.000000001e-');
        expect(await snapshots(page)).toEqual(before);
    }
    const passiveNode = await external(field, 'field').elementHandle();
    const interactiveNode = await action(page, 'Cell failure one').elementHandle();
    await activate(page, 'QA Spanish');
    await expect(summary(page)).toHaveAttribute('aria-label', 'Revisión del documento');
    await expect(row).toContainText('Comprobación del servidor pendiente.');
    await expect(collection).toContainText('Comprobación del servidor pendiente.');
    await expect(selection).toContainText('filas seleccionadas');
    expect(await same(external(field, 'field'), passiveNode)).toBe(true);
    expect(await same(action(page, 'Cell failure one'), interactiveNode)).toBe(true);
    await expect(cell).toBeFocused();
    expect(await snapshots(page)).toEqual(before);
    await activate(page, 'QA English');
    await activate(page.getByTestId('combined-list'), 'Toggle busy');
    await expect(list(page)).toHaveAttribute('aria-busy', 'true');
    const loading = list(page).getByRole('status').last();
    await expect(list(page).getByRole('status')).toHaveCount(2);
    await expect(external(loading, 'list-loading')).toHaveText('Loading rows.');
    await expect(cell).toBeFocused();
    await activate(page.getByTestId('combined-list'), 'Toggle busy');
    await expect(list(page).getByRole('status')).toHaveCount(1);
    expect(await snapshots(page)).toEqual(before);
});

test('combined summary actions reveal actual typed targets and retire captured callbacks without changing independent application state', async ({
    page,
}) => {
    await change(page, both);
    const region = summary(page);
    const status = region.getByRole('status');
    const unknown = action(page, 'Unknown field failure');
    const initial = await snapshots(page);
    const capture = () => button(region, 'Capture summary request').click();
    const replay = async (count, admitted) => {
        await activate(feedback(page), 'Replay captured request');
        await expect(feedback(page).getByTestId('summary-replay')).toHaveText(
            `${count}:${admitted}`,
        );
    };
    await capture();
    await replay(1, true);
    await expect(region).toHaveAttribute('aria-busy', 'false');
    await expect(external(status, 'summary-status')).toHaveText(
        'No focusable target for this feedback.',
    );
    expect((await events(page)).requests.length).toBe(1);
    await capture();
    await unknown.focus();
    const statusNode = await status.elementHandle();
    await change(page, grids);
    await expect(region.locator('[data-qa-summary]')).toHaveCount(0);
    await expect(unknown).toBeFocused();
    await expect(external(status, 'summary-status')).toHaveCount(0);
    expect(await same(status, statusNode)).toBe(true);
    await change(page, both);
    await expect(unknown).toBeFocused();
    await replay(2, false);
    expect((await events(page)).requests.length).toBe(1);
    await activate(feedback(page), 'Hold next reveal');
    await unknown.press('Enter');
    await expect(region).toHaveAttribute('aria-busy', 'true');
    await change(page, grids);
    await expect(region).toHaveAttribute('aria-busy', 'true');
    await activate(feedback(page), 'Release held reveal');
    await expect(region).toHaveAttribute('aria-busy', 'false');
    await expect(status).toHaveText('No focusable target for this feedback.');
    await expect(unknown).toBeFocused();
    await change(page, both);
    await expect(unknown).toBeFocused();
    await action(page, 'Cell failure two').click();
    await expect(feedback(page).getByRole('textbox', { name: /^Editable cell/ })).toBeFocused();
    await expect.poll(async () => (await events(page)).results).toEqual([false, false, true]);
    expect((await events(page)).requests.at(-1)).toEqual([
        { kind: 'property', name: 'rows' },
        { kind: 'row', key: 'opaque /?#' },
        { kind: 'property', name: 'value' },
    ]);
    await expect(status).toHaveText('');
    expect(await same(status, statusNode)).toBe(true);
    expect((await events(page)).edits).toBe(0);
    expect((await events(page)).unexpected).toBe(0);
    expect((await snapshots(page)).slice(0, 5)).toEqual(initial.slice(0, 5));
});
