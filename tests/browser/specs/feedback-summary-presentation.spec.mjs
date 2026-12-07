import { test, expect } from '@playwright/test';
const failures = new WeakMap();
const summary = (page) => page.locator('aur-feedback-summary');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const action = (page, name) => summary(page).getByRole('button', { name: new RegExp(name) });
const state = (page) => page.getByTestId('feedback-state').textContent();
const events = async (page) => JSON.parse(await page.getByTestId('feedback-events').textContent());
const activate = (page, name) => button(page, name).evaluate((node) => node.click());
const same = (locator, handle) => locator.evaluate((node, old) => node === old, handle);

test.beforeEach(async ({ page }) => {
    const errors = [];
    failures.set(page, errors);
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto('/default-theme/?scenario=feedback&summary-probes=1&i18n=1&facade=1');
});
test.afterEach(async ({ page }) => expect(failures.get(page)).toEqual([]));

test('external installed summary replaces structure, restores logical focus and preserves actual typed reveal, status and state', async ({
    page,
}) => {
    const region = summary(page),
        unknown = action(page, 'Unknown field failure'),
        initial = await state(page),
        before = await events(page);
    const root = await region.elementHandle(),
        status = await region.getByRole('status').elementHandle();
    const original = await unknown.elementHandle();
    await unknown.focus();
    await activate(page, 'External summary');
    await expect(region.locator('[data-qa-summary]')).toHaveCount(1);
    await expect(unknown).toBeFocused();
    expect(await same(unknown, original)).toBe(false);
    expect(await same(region, root)).toBe(true);
    await expect(region.getByRole('status')).toHaveCount(1);
    expect(await same(region.getByRole('status'), status)).toBe(true);
    await expect(region.getByRole('region', { name: 'Errors', exact: true })).toContainText(
        'Root failure one',
    );
    await expect(region.getByRole('button', { name: /Root failure/ })).toHaveCount(0);
    await expect(
        region.getByRole('region', { name: 'Deferred checks', exact: true }),
    ).toContainText('Authoritative check pending.');
    const external = await unknown.elementHandle();
    await activate(page, 'QA Spanish');
    await expect(region).toHaveAttribute('aria-label', 'Revisión del documento');
    await expect(region.getByRole('heading', { level: 2 })).toHaveText('Revisión del documento');
    await expect(region).toContainText('Comprobación del servidor pendiente.');
    await expect(unknown).toBeFocused();
    expect(await same(unknown, external)).toBe(true);
    await activate(page, 'QA English');
    await expect(region).toHaveAttribute('aria-label', 'Document feedback');
    expect(await events(page)).toEqual(before);
    const first = region.getByRole('button', { name: 'Focus first error', exact: true });
    await first.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Hidden error', exact: true })).toBeFocused();
    await expect.poll(async () => (await events(page)).results).toEqual([false, false, true]);
    expect((await events(page)).requests.map((path) => path[0].name)).toEqual([
        'unknown',
        'disabled',
        'hidden',
    ]);
    await action(page, 'Authoritative check pending').click();
    await expect(page.getByRole('textbox', { name: 'Visible check', exact: true })).toBeFocused();
    await expect(region).toHaveAttribute('aria-busy', 'false');
    await unknown.press('Enter');
    await expect(region.getByRole('status')).toHaveText('No focusable target for this feedback.');
    await expect(unknown).toBeFocused();
    await action(page, 'Collection failure').click();
    await expect(page.getByRole('region', { name: 'Keyed details', exact: true })).toBeFocused();
    for (const name of ['Row failure', 'Cell failure one', 'Cell failure two']) {
        await action(page, name).click();
        await expect(page.getByRole('textbox', { name: /^Editable cell/ })).toBeFocused();
    }
    expect((await events(page)).requests.at(-1)).toEqual([
        { kind: 'property', name: 'rows' },
        { kind: 'row', key: 'opaque /?#' },
        { kind: 'property', name: 'value' },
    ]);
    await unknown.focus();
    await activate(page, 'default');
    await expect(region.locator('[data-qa-summary]')).toHaveCount(0);
    await expect(unknown).toBeFocused();
    expect(await same(region.getByRole('status'), status)).toBe(true);
    await button(page, 'External summary').click();
    await expect(button(page, 'External summary')).toBeFocused();
    await button(page, 'Return to feedback').click();
    await expect(region).toBeFocused();
    expect(await state(page)).toBe(initial);
    expect((await events(page)).edits).toBe(0);
    expect((await events(page)).unexpected).toBe(0);
});

test('captured requests retire after snapshot, busy transitions and presentation replacement; pending focus is restored only after failure', async ({
    page,
}) => {
    const region = summary(page),
        unknown = action(page, 'Unknown field failure');
    await activate(page, 'External summary');
    const capture = () => button(page, 'Capture summary request').click();
    let attempt = 0;
    const replay = async (admitted = false) => {
        const count = (await events(page)).requests.length;
        await activate(page, 'Replay captured request');
        await expect(page.getByTestId('summary-replay')).toHaveText(`${++attempt}:${admitted}`);
        expect((await events(page)).requests.length).toBe(count + Number(admitted));
    };
    await capture();
    await replay(true);
    await expect(region).toHaveAttribute('aria-busy', 'false');
    // Same implementation and snapshot: a completed navigation retires the captured callback.
    await replay();
    await capture();
    await activate(page, 'Replace feedback snapshot');
    await replay();
    await capture();
    await activate(page, 'Hold next reveal');
    await unknown.focus();
    await unknown.press('Enter');
    await expect(region).toHaveAttribute('aria-busy', 'true');
    await expect(unknown).toHaveAttribute('aria-disabled', 'true');
    await replay();
    await activate(page, 'default');
    await expect(region.locator('[data-qa-summary]')).toHaveCount(0);
    await expect(region).toHaveAttribute('aria-busy', 'true');
    await activate(page, 'Release held reveal');
    await expect(region).toHaveAttribute('aria-busy', 'false');
    await expect(region.getByRole('status')).toHaveText('No focusable target for this feedback.');
    await expect(unknown).toBeFocused();
    await replay();
    await activate(page, 'External summary');
    await capture();
    await activate(page, 'default');
    await replay();
    await activate(page, 'Hold next reveal');
    await unknown.focus();
    await unknown.press('Enter');
    await expect(region).toHaveAttribute('aria-busy', 'true');
    await activate(page, 'External summary');
    await button(page, 'Outside focus target').focus();
    await activate(page, 'Release held reveal');
    await expect(region).toHaveAttribute('aria-busy', 'false');
    await expect(button(page, 'Outside focus target')).toBeFocused();
    expect((await events(page)).requests.length).toBe(3);
    expect((await events(page)).edits).toBe(0);
});
