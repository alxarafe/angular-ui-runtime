import { test, expect } from '@playwright/test';
const errors = new WeakMap();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const activate = (page, name) => button(page, name).evaluate((node) => node.click());
const same = (locator, old) => locator.evaluate((node, previous) => node === previous, old);
const external = (region, scope) => region.locator(`qa-feedback-messages [data-scope="${scope}"]`);
const read = (page, ids) => Promise.all(ids.map((id) => page.getByTestId(id).textContent()));
test.beforeEach(async ({ page }) => {
    const faults = [];
    errors.set(page, faults);
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') faults.push(message.text());
    });
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('list selection and loading use independent passive presentation without changing state, events or retained controls', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports&i18n=1');
    const host = page.locator('aur-list-grid').first();
    const statuses = host.getByRole('status');
    const selection = statuses.first();
    const search = host.getByRole('textbox', { name: 'Search term', exact: true });
    await search.fill('  exact e\u0301  ');
    await expect(search).toHaveValue('  exact e\u0301  ');
    await expect(statuses).toHaveCount(1);
    await expect(selection).toContainText('1 outside this page');
    const original = await selection.textContent();
    const selectionNode = await selection.elementHandle(),
        inputNode = await search.elementHandle();
    const ids = ['list-state', 'list-events'];
    const before = await read(page, ids);
    await search.focus();
    await activate(page, 'feedback-messages-external');
    await expect(external(selection, 'list-selection')).toHaveCount(1);
    await expect(selection).toHaveText(original.trim());
    expect(await same(selection, selectionNode)).toBe(true);
    expect(await same(search, inputNode)).toBe(true);
    await expect(search).toBeFocused();
    expect(await read(page, ids)).toEqual(before);
    const presentation = await external(selection, 'list-selection').elementHandle();
    await activate(page, 'QA Spanish');
    await expect(selection).toContainText('filas seleccionadas');
    expect(await same(external(selection, 'list-selection'), presentation)).toBe(true);
    await expect(search).toBeFocused();
    expect(await read(page, ids)).toEqual(before);
    await button(page, 'Toggle busy').click();
    await expect(host).toHaveAttribute('aria-busy', 'true');
    await expect(statuses).toHaveCount(2);
    const loading = statuses.last();
    await expect(loading).toHaveText('Cargando filas.');
    await expect(external(loading, 'list-loading')).toHaveCount(1);
    const loadingNode = await loading.elementHandle();
    await activate(page, 'default');
    await expect(external(loading, 'list-loading')).toHaveCount(0);
    await expect(loading).toHaveText('Cargando filas.');
    expect(await same(loading, loadingNode)).toBe(true);
    expect(await same(selection, selectionNode)).toBe(true);
    await expect(host.getByRole('checkbox').first()).toBeDisabled();
    await button(page, 'Toggle busy').click();
    await expect(statuses).toHaveCount(1);
    expect(await loadingNode.evaluate((node) => node.isConnected)).toBe(false);
    await expect(host.getByRole('checkbox').first()).toBeEnabled();
    await expect(search).toHaveValue('  exact e\u0301  ');
    expect(await read(page, ids)).toEqual(before);
});

test('summary navigation status retains its single atomic region across passive theme and language changes', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=feedback&i18n=1');
    const summary = page.locator('aur-feedback-summary');
    const status = summary.getByRole('status');
    const action = summary.getByRole('button', { name: /Unknown field failure/ });
    await expect(status).toHaveCount(1);
    await expect(status).toHaveText('');
    const statusNode = await status.elementHandle();
    await action.focus();
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('No focusable target for this feedback.');
    await expect(action).toBeFocused();
    const actionNode = await action.elementHandle();
    const ids = ['feedback-state', 'feedback-events'];
    const before = await read(page, ids);
    await activate(page, 'feedback-messages-external');
    await expect(external(status, 'summary-status')).toHaveCount(1);
    await expect(status).toHaveText('No focusable target for this feedback.');
    await expect(status).toHaveAttribute('aria-atomic', 'true');
    expect(await same(status, statusNode)).toBe(true);
    expect(await same(action, actionNode)).toBe(true);
    await expect(action).toBeFocused();
    await activate(page, 'QA Spanish');
    await expect(status).toHaveText(
        'No hay un destino que pueda recibir el foco para este mensaje.',
    );
    await expect(action).toBeFocused();
    expect(await read(page, ids)).toEqual(before);
    await activate(page, 'QA English');
    await summary.getByRole('button', { name: /Cell failure one/ }).click();
    await expect(page.getByRole('textbox', { name: /^Editable cell/ })).toBeFocused();
    await expect(status).toHaveText('');
    expect(await same(status, statusNode)).toBe(true);
    await expect(status).toHaveCount(1);
    expect(await page.getByTestId('feedback-state').textContent()).toBe(before[0]);
});

test('lossless optional-control fallback notice is passive and retains the actual draft and editing channel', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=optional-editor&i18n=1');
    const header = page.locator('aur-form-field[data-aur-field="main"]');
    // The scalar QA renderer also contains an output with implicit role=status.
    // Only the runtime-owned fallback announcement is the subject of this test.
    const status = header.locator('aur-document-control > [role="status"]');
    await expect(status).toHaveCount(0);
    await button(page, 'Use matching raw draft').click();
    const draft = header.locator('textarea[id$="-draft"]');
    const fallback = header.getByLabel('Optional value exact value', { exact: true });
    await expect(draft).toHaveValue('01');
    await expect(fallback).toHaveValue('');
    await expect(status).toHaveText('This document input needs the lossless fallback.');
    const statusNode = await status.elementHandle(),
        draftNode = await draft.elementHandle();
    const ids = ['optional-snapshot', 'optional-events'];
    const before = await read(page, ids);
    await draft.focus();
    await activate(page, 'feedback-messages-external');
    await expect(external(status, 'control-fallback')).toHaveCount(1);
    expect(await same(status, statusNode)).toBe(true);
    expect(await same(draft, draftNode)).toBe(true);
    await expect(draft).toBeFocused();
    await activate(page, 'QA Spanish');
    await expect(status).toHaveText(
        'Esta entrada necesita el editor alternativo sin pérdida de información.',
    );
    await expect(draft).toHaveValue('01');
    await expect(draft).toBeFocused();
    expect(await read(page, ids)).toEqual(before);
    await activate(page, 'QA English');
    await fallback.selectOption('5');
    await expect(status).toHaveCount(0);
    await expect(
        header.getByLabel('Optional value optional selection', { exact: true }),
    ).toHaveValue('5');
    const after = JSON.parse((await read(page, ids))[1]);
    const prior = JSON.parse(before[1]);
    expect(after.fields).toBe(prior.fields + 1);
    expect(after.cells).toBe(prior.cells);
    expect(after.legacy).toBe(prior.legacy);
});
