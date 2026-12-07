import { test, expect } from '@playwright/test';
const errors = new WeakMap();
const listProbe = (page) => page.getByTestId('combined-list');
const list = (page) => listProbe(page).locator('aur-list-grid').first();
const gridProbe = (page) => page.getByTestId('combined-grid');
const region = (page) => gridProbe(page).getByRole('region', { name: 'First rows', exact: true });
const detail = (page) =>
    gridProbe(page)
        .locator('aur-detail-grid')
        .filter({ has: page.getByRole('region', { name: 'First rows', exact: true }) });
const feedback = (page) => page.getByTestId('combined-feedback');
const button = (owner, name) => owner.getByRole('button', { name, exact: true });
const query = (page) => list(page).getByRole('textbox', { name: /^Filter text/ });
const amount = (page) => region(page).getByLabel('Amount — Row b', { exact: true });
const next = (page) => button(list(page), 'Next page');
const add = (page) => button(detail(page), 'Add row to First rows');
const remove = (page) => button(region(page), 'Remove Row b');
const listEvents = async (page) => JSON.parse(await page.getByTestId('list-events').textContent());
const listState = (page) => page.getByTestId('list-state').textContent();
const detailEvent = (page) => page.getByTestId('grid-event').textContent();
const detailData = (page) => page.getByTestId('grid-data').textContent();
const feedbackEvents = async (page) =>
    JSON.parse(await page.getByTestId('feedback-events').textContent());
const feedbackState = (page) => page.getByTestId('feedback-state').textContent();
const sameNode = (locator, handle) => locator.evaluate((node, old) => node === old, handle);
const change = async (page, id) => {
    const control = button(page.getByTestId('combined-themes'), id);
    // Preserve the currently focused logical target when initiating a visual change.
    await control.evaluate((node) => node.click());
    await expect(control).toHaveAttribute('aria-pressed', 'true');
};
const all = 'grid-integration-external';
const assertPorts = async (page, id) => {
    const combined = id === all;
    await expect(list(page).locator('qa-external-list-query')).toHaveCount(combined ? 1 : 0);
    await expect(list(page).locator('qa-external-list-pagination')).toHaveCount(combined ? 1 : 0);
    await expect(list(page).locator('qa-list-body-cards')).toHaveCount(
        combined || id === 'list-body-external' ? 1 : 0,
    );
    await expect(region(page).locator('article')).toHaveCount(
        combined || id === 'detail-body-external' ? 2 : 0,
    );
    await expect(region(page).locator('qa-detail-action-list')).toHaveCount(combined ? 2 : 0);
    await expect(
        detail(page)
            .locator('qa-detail-action-list')
            .filter({ has: button(page, 'Add row to First rows') }),
    ).toHaveCount(combined ? 1 : 0);
};
const snapshot = async (page) => ({
    listEvents: await listEvents(page),
    listState: await listState(page),
    detailEvent: await detailEvent(page),
    detailData: await detailData(page),
    feedbackState: await feedbackState(page),
    feedbackEvents: await feedbackEvents(page),
});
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
    await page.goto('/default-theme/?scenario=grid-integration&i18n=1');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('all six ports coexist; independent fallback, logical focus and exact retained editors survive combined swaps', async ({
    page,
}) => {
    const exactQuery = '  9007199254740993e- e\u0301 /?#  ';
    const exactAmount = '9223372036854775808.000000001e-';
    await query(page).fill(exactQuery);
    await expect
        .poll(async () => (await listEvents(page)).edits.at(-1))
        .toEqual({ id: 'filter', value: exactQuery });
    await amount(page).fill(exactAmount);
    await expect
        .poll(async () => JSON.parse((await detailEvent(page)) || 'null'))
        .toMatchObject({ kind: 'cell', key: 'b', field: 'amount', value: exactAmount });
    const score = region(page).getByLabel('Score — Row b', { exact: true });
    const queryNode = await query(page).elementHandle(),
        amountNode = await amount(page).elementHandle(),
        scoreNode = await score.elementHandle();
    const before = await snapshot(page);
    for (const [id, focused] of [
        [all, query(page)],
        ['list-body-external', amount(page)],
        [all, next(page)],
        ['detail-body-external', remove(page)],
        ['default', add(page)],
        [all, amount(page)],
    ]) {
        await focused.focus();
        await change(page, id);
        await assertPorts(page, id);
        await expect(focused).toBeFocused();
        await expect(query(page)).toHaveValue(exactQuery);
        await expect(amount(page)).toHaveValue(exactAmount);
        expect(await sameNode(query(page), queryNode)).toBe(true);
        expect(await sameNode(amount(page), amountNode)).toBe(true);
        expect(await sameNode(score, scoreNode)).toBe(true);
        await expect(region(page).getByLabel('Locked — Row b', { exact: true })).toBeDisabled();
        expect(await snapshot(page)).toEqual(before);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    }
    await amount(page).evaluate((node) => node.setSelectionRange(3, 10, 'backward'));
    await change(page, 'default');
    await assertPorts(page, 'default');
    await expect(amount(page)).toBeFocused();
    expect(
        await amount(page).evaluate((node) => [
            node.selectionStart,
            node.selectionEnd,
            node.selectionDirection,
        ]),
    ).toEqual([3, 10, 'backward']);
    expect(await snapshot(page)).toEqual(before);
});

test('simultaneous query, page, selection and detail actions remain application controlled and retired callbacks cannot cross ports', async ({
    page,
}) => {
    await change(page, all);
    await assertPorts(page, all);
    const beforeDetail = await detailData(page),
        beforeFeedback = await feedbackState(page);
    await query(page).fill('  exact /?#  ');
    await button(list(page), 'Apply query').click();
    await expect.poll(async () => (await listEvents(page)).applies.length).toBe(1);
    expect((await listEvents(page)).applies[0].find((item) => item.id === 'filter').value).toBe(
        '  exact /?#  ',
    );
    await next(page).click();
    await expect
        .poll(async () => (await listEvents(page)).pages)
        .toEqual([{ direction: 'next', offset: 2, pageSize: 2 }]);
    expect(JSON.parse(await listState(page)).mode).toBe('a');
    await button(listProbe(page), 'Toggle selection acceptance').click();
    const row = list(page).locator('article[data-card-key="b"]');
    await row.getByRole('checkbox').click();
    await expect(row.getByRole('checkbox')).toBeChecked();
    await expect
        .poll(async () => (await listEvents(page)).selection)
        .toEqual([{ key: 'b', selected: true }]);
    await row.getByRole('button', { name: /^Select Repeated/ }).click();
    await expect.poll(async () => (await listEvents(page)).single).toEqual(['b']);
    expect(await detailData(page)).toBe(beforeDetail);
    expect(await feedbackState(page)).toBe(beforeFeedback);
    const afterList = await listEvents(page),
        afterListState = await listState(page);
    await button(region(page), 'Move up Row b').click();
    await expect
        .poll(async () => JSON.parse((await detailEvent(page)) || 'null'))
        .toMatchObject({ kind: 'move-row', key: 'b', before: 'a', collectionId: 'first' });
    await add(page).click();
    await expect
        .poll(async () => JSON.parse((await detailEvent(page)) || 'null'))
        .toMatchObject({ kind: 'add-row', collectionId: 'first' });
    await button(region(page), 'Remove Row new-1').click();
    await expect
        .poll(async () => JSON.parse((await detailEvent(page)) || 'null'))
        .toMatchObject({ kind: 'remove-row', key: 'new-1', collectionId: 'first' });
    expect(await listEvents(page)).toEqual(afterList);
    expect(await listState(page)).toBe(afterListState);
    expect(await feedbackState(page)).toBe(beforeFeedback);
    await button(list(page), 'Capture query callback').click();
    await button(list(page), 'Capture pagination callback').click();
    await button(list(page), 'Capture body callback').click();
    await button(
        region(page)
            .locator('qa-detail-action-list')
            .filter({ has: button(page, 'Remove Row b') }),
        'Capture action callback',
    ).click();
    const captured = await snapshot(page);
    for (const id of ['default', all]) {
        await change(page, id);
        await assertPorts(page, id);
        expect(
            await page.evaluate(() => [
                window.__qaListApply(),
                window.__qaListPage('next'),
                window.__qaListBody({ kind: 'activate', key: 'b' }),
                window.__qaDetailAction('remove'),
            ]),
        ).toEqual([false, false, false, false]);
        expect(await snapshot(page)).toEqual(captured);
    }
});

test('combined ports update translated labels without editing and retain document feedback targets', async ({
    page,
}) => {
    await change(page, all);
    await assertPorts(page, all);
    const summary = feedback(page).getByRole('region', { name: 'Document feedback', exact: true });
    const reveal = summary.getByRole('button', { name: /Cell failure one/ });
    await reveal.click();
    const cell = feedback(page).getByRole('textbox', { name: /^Editable cell/ });
    await expect(cell).toBeFocused();
    const cellNode = await cell.elementHandle();
    await cell.fill('  exact e\u0301  ');
    await expect.poll(async () => (await feedbackEvents(page)).edits).toBe(1);
    const before = await snapshot(page);
    const pager = list(page).locator('qa-external-list-pagination button').first();
    const english = await pager.textContent();
    const queryNode = await query(page).elementHandle();
    await button(page, 'QA Spanish').evaluate((node) => node.click());
    await expect(page.getByTestId('qa-language')).toHaveText('es');
    await expect(pager).not.toHaveText(english.trim());
    await expect(query(page)).toBeVisible();
    expect(await sameNode(query(page), queryNode)).toBe(true);
    await expect(cell).toBeFocused();
    await expect(cell).toHaveValue('  exact e\u0301  ');
    expect(await sameNode(cell, cellNode)).toBe(true);
    expect(await snapshot(page)).toEqual(before);
    await button(page, 'QA English').evaluate((node) => node.click());
    await expect(page.getByTestId('qa-language')).toHaveText('en');
    await expect(pager).toHaveText(english.trim());
    for (const id of ['default', all]) {
        await change(page, id);
        await assertPorts(page, id);
        await expect(cell).toBeFocused();
        expect(await sameNode(cell, cellNode)).toBe(true);
        await expect(cell).toHaveValue('  exact e\u0301  ');
        const count = (await feedbackEvents(page)).results.length;
        await reveal.click();
        await expect.poll(async () => (await feedbackEvents(page)).results.length).toBe(count + 1);
        await expect(cell).toBeFocused();
        expect((await feedbackEvents(page)).results.at(-1)).toBe(true);
        expect((await feedbackEvents(page)).requests.at(-1)).toEqual([
            { kind: 'property', name: 'rows' },
            { kind: 'row', key: 'opaque /?#' },
            { kind: 'property', name: 'value' },
        ]);
        expect(await feedbackState(page)).toBe(before.feedbackState);
        expect((await feedbackEvents(page)).edits).toBe(1);
        expect((await feedbackEvents(page)).unexpected).toBe(0);
    }
});
