import { test, expect } from '@playwright/test';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const activate = (page, name) => button(page, name).evaluate((el) => el.click());
const region = (page) => page.getByRole('region', { name: 'First rows', exact: true });
const amount = (page, key) => region(page).getByLabel('Amount — Row ' + key, { exact: true });
const same = (locator, handle) => locator.evaluate((el, old) => el === old, handle);
const snapshot = async (page) => [
    await page.getByTestId('grid-data').textContent(),
    await page.getByTestId('grid-event').textContent(),
];
// Legacy scalar renderers expose aggregate descriptions on the runtime-owned field group.
const descriptionOwner = (control, scope) =>
    scope === 'row' ? control.locator('xpath=ancestor::aur-form-field[1]') : control;
async function anchor(page, control, scope) {
    const owner = descriptionOwner(control, scope);
    await expect(owner).toHaveAttribute(
        'aria-describedby',
        scope === 'row' ? /(?:^|\s)aur-row-message-\S+/ : /(?:^|\s)\S+-message(?:\s|$)/,
    );
    const id = await owner.evaluate((el, scope) => {
        const refs = (el.getAttribute('aria-describedby') ?? '').split(/\s+/);
        return refs.find((ref) =>
            scope === 'row' ? ref.startsWith('aur-row-message-') : ref.endsWith('-message'),
        );
    }, scope);
    expect(id).toBeTruthy();
    const target = page.locator(`[id=${JSON.stringify(id)}]`);
    await expect(target).toHaveCount(1);
    await expect(target).not.toHaveAttribute('aria-live', /.+/);
    await expect(target.locator('[aria-live]')).toHaveCount(0);
    return target;
}
const contents = (anchor) => anchor.locator('qa-feedback-messages');
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
    // This grid fixture extends Default with application-owned optional controls.
    // The facade deliberately installs the unmodified packaged Default instead.
    await page.goto('/default-theme/?scenario=grid&aggregate-feedback=1&i18n=1');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('aggregate presentations replace independently of body placements, preserving references, exact draft and focus', async ({
    page,
}) => {
    await activate(page, 'Legacy aggregates');
    const cell = amount(page, 'b');
    const row = await anchor(page, cell, 'row');
    const collection = await anchor(page, region(page), 'collection');
    await expect(row).toHaveText('Legacy <b>b</b>');
    await expect(collection).toHaveText('Legacy <b>first</b>');
    const exact = '9223372036854775808.000000001e-';
    await cell.fill(exact);
    await expect
        .poll(async () => JSON.parse((await snapshot(page))[1]))
        .toMatchObject({ kind: 'cell', key: 'b', value: exact });
    await cell.focus();
    await cell.evaluate((el) => el.setSelectionRange(3, 10, 'backward'));
    const before = await snapshot(page);
    const [editor, rowNode, collectionNode] = await Promise.all(
        [cell, row, collection].map((locator) => locator.elementHandle()),
    );
    for (const [name, cards, feedback] of [
        ['External feedback', false, true],
        ['External body and feedback', true, true],
        ['External detail body', true, false],
        ['default', false, false],
        ['External body and feedback', true, true],
    ]) {
        await activate(page, name);
        await expect(region(page).locator('[data-qa-row]')).toHaveCount(cards ? 2 : 0);
        for (const [target, scope, text] of [
            [row, 'row', 'Legacy <b>b</b>'],
            [collection, 'collection', 'Legacy <b>first</b>'],
        ]) {
            await expect(contents(target)).toHaveCount(feedback ? 1 : 0);
            if (feedback)
                await expect(contents(target).locator('ul')).toHaveAttribute('data-scope', scope);
            await expect(target).toHaveText(text);
            await expect(target.locator('b')).toHaveCount(0);
        }
        await anchor(page, cell, 'row');
        await anchor(page, region(page), 'collection');
        await expect(cell).toBeFocused();
        await expect(cell).toHaveValue(exact);
        expect(
            await cell.evaluate((el) => [
                el.selectionStart,
                el.selectionEnd,
                el.selectionDirection,
            ]),
        ).toEqual([3, 10, 'backward']);
        expect(await same(cell, editor)).toBe(true);
        expect(await same(row, rowNode)).toBe(true);
        expect(await same(collection, collectionNode)).toBe(true);
        expect(await snapshot(page)).toEqual(before);
    }
});

test('aggregate semantics translate in place, retire keyed rows and suppress stale descriptions when empty', async ({
    page,
}) => {
    await activate(page, 'External body and feedback');
    await activate(page, 'Semantic aggregates');
    const a = amount(page, 'a'),
        b = amount(page, 'b');
    const rowA = await anchor(page, a, 'row');
    const rowB = await anchor(page, b, 'row');
    const collection = await anchor(page, region(page), 'collection');
    const [nodeA, nodeB, editor, collectionNode] = await Promise.all(
        [rowA, rowB, b, collection].map((locator) => locator.elementHandle()),
    );
    const rowId = await rowB.getAttribute('id'),
        collectionId = await collection.getAttribute('id');
    await expect(rowB.locator('li')).toHaveCount(3);
    await expect(rowB.locator('li').first()).toHaveText('b literal');
    await expect(rowB.locator('li').last()).toHaveText('b literal');
    await expect(rowB.locator('[data-source="deferred"]')).toContainText(
        'Authoritative check pending.',
    );
    await expect(collection).not.toContainText('Legacy');
    await b.focus();
    const before = await snapshot(page);
    await activate(page, 'QA Spanish');
    await expect(rowB.locator('[data-source="deferred"]')).toContainText(
        'Comprobación del servidor pendiente.',
    );
    await expect(collection).toContainText('Comprobación del servidor pendiente.');
    // Row labels supplied by the app are literal, but the cell-label separator is localized.
    const focused = page.locator(':focus');
    expect(await same(focused, editor)).toBe(true);
    expect(await same(rowB, nodeB)).toBe(true);
    expect(await same(collection, collectionNode)).toBe(true);
    expect(await snapshot(page)).toEqual(before);
    await activate(page, 'QA English');
    await button(page, 'Move up Row b').click();
    await expect(region(page).locator('[data-qa-row]').first()).toHaveAttribute('data-qa-row', 'b');
    expect(await same(rowB, nodeB)).toBe(true);
    expect(await same(b, editor)).toBe(true);
    await button(page, 'Remove Row a').click();
    await expect(rowA).toHaveCount(0);
    expect(await nodeA.evaluate((el) => el.isConnected)).toBe(false);
    expect(await same(rowB, nodeB)).toBe(true);
    for (const mode of ['Empty semantic aggregates', 'Blank aggregates']) {
        await activate(page, mode);
        await expect(rowB).toHaveCount(0);
        await expect(collection).toHaveCount(0);
        expect(
            (await descriptionOwner(b, 'row').getAttribute('aria-describedby')) ?? '',
        ).not.toContain(rowId);
        expect((await b.getAttribute('aria-describedby')) ?? '').not.toContain(rowId);
        expect((await region(page).getAttribute('aria-describedby')) ?? '').not.toContain(
            collectionId,
        );
        expect(await same(b, editor)).toBe(true);
    }
    await activate(page, 'Semantic aggregates');
    await expect(rowB).toHaveCount(1);
    await expect(collection).toHaveCount(1);
    expect(await same(rowB, nodeB)).toBe(false);
    expect(await same(collection, collectionNode)).toBe(false);
    expect(await same(b, editor)).toBe(true);
});
