import { presenceAction } from '../presence-helpers.mjs';
import { test, expect } from '@playwright/test';
test.use({ hasTouch: true });
const main = (page) => page.locator('aur-form-field[data-aur-field="main"]');
const row = (page, key = 'a') =>
    page
        .locator('aur-form-field')
        .filter({ has: page.getByLabel(`Row optional — Row ${key} draft`, { exact: true }) });
const button = (page, name) => page.getByRole('button', { name, exact: true });
const draft = (page) => main(page).getByLabel('Optional value draft', { exact: true });
const summary = (page) => page.getByRole('region', { name: 'Document feedback', exact: true });
const snapshot = (page) => page.getByTestId('optional-snapshot').textContent();
const validation = (page) => page.getByTestId('presentation-validation').textContent();
const presentation = async (page) =>
    JSON.parse(await page.getByTestId('presentation-state').textContent());
const local = (scope) => scope.locator('[id$="-feedback"]').filter({ hasText: 'local:' });
const phase = (scope, value) => expect(scope).toHaveAttribute('data-aur-interaction', value);
const rendered = (page) =>
    page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
    const failures = [];
    errors.set(page, failures);
    page.on('pageerror', (error) => failures.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') failures.push(message.text());
    });
    await page.goto('/default-theme/?scenario=optional-editor&policy=touched');
    await phase(main(page), 'untouched');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('untouched local text is delayed, real pointer/Tab blur touches once, and correction retains exact inputs', async ({
    page,
}) => {
    const before = await snapshot(page),
        result = await validation(page);
    await expect(local(main(page))).toHaveCount(0);
    await expect(main(page).locator('select')).toHaveAttribute('aria-invalid', 'true');
    await expect(summary(page).getByRole('region', { name: 'Errors', exact: true })).toContainText(
        'local:',
    );
    await draft(page).focus();
    await draft(page).evaluate((el) => el.blur());
    await rendered(page);
    await phase(main(page), 'untouched');
    await draft(page).focus();
    await button(page, 'Outside presentation target').tap();
    await phase(main(page), 'touched');
    await expect(local(main(page))).toHaveCount(1);
    expect((await presentation(page)).touches).toEqual([[{ kind: 'property', name: 'main' }]]);
    expect(await snapshot(page)).toBe(before);
    expect(await validation(page)).toBe(result);
    for (const [name, input] of [
        ['Unset Optional value', { kind: 'absent' }],
        ['Set null Optional value', { kind: 'value', value: null }],
        ['Set empty text Optional value', { kind: 'value', value: '' }],
    ]) {
        await (await presenceAction(main(page), name)).click();
        await expect
            .poll(async () => JSON.parse(await snapshot(page)).current.properties.main.input)
            .toEqual(input);
        await phase(main(page), 'touched');
    }
    await draft(page).fill('yes');
    await expect(local(main(page))).toHaveCount(0);
    await expect(draft(page)).not.toHaveAttribute('aria-invalid', 'true');
    await draft(page).fill('');
    await expect(local(main(page))).toHaveCount(1);
    expect(JSON.parse(await snapshot(page)).current.properties.main.input).toEqual({
        kind: 'raw',
        text: '',
    });
    expect((await presentation(page)).touches).toHaveLength(1);
    await button(page, 'Reset presentation').click();
    // Reset re-enables blur observation during rendering. Start the next user
    // interaction only after that state and its listeners have been applied.
    await phase(main(page), 'untouched');
    await draft(page).fill('01');
    await expect
        .poll(async () => JSON.parse(await snapshot(page)).current.properties.main.input)
        .toEqual({ kind: 'raw', text: '01' });
    // The fallback chooser is the first native target in the field after a raw edit.
    await main(page).getByLabel('Optional value exact value', { exact: true }).focus();
    await page.keyboard.press('Shift+Tab');
    await phase(main(page), 'touched');
});

test('submission shows local errors without touching, changing validation or dirty state', async ({
    page,
}) => {
    const before = await snapshot(page),
        result = await validation(page);
    await button(page, 'Submit presentation').click();
    await phase(main(page), 'submitted');
    await expect(local(main(page))).toHaveCount(1);
    expect((await presentation(page)).view.submitted).toBe(true);
    expect((await presentation(page)).touches).toEqual([]);
    expect((await presentation(page)).submission).toBe('blocked');
    expect(await snapshot(page)).toBe(before);
    expect(await validation(page)).toBe(result);
});

test('theme activation, context refresh and summary/keyed reveal never touch fields', async ({
    page,
}) => {
    const before = await snapshot(page),
        result = await validation(page);
    const node = await draft(page).elementHandle();
    await draft(page).focus();
    await button(page, 'Outside presentation target').evaluate((el) =>
        el.addEventListener('click', () => document.getElementById('optional-main-draft').focus(), {
            once: true,
        }),
    );
    await button(page, 'Outside presentation target').click();
    await expect(draft(page)).toBeFocused();
    await rendered(page);
    await phase(main(page), 'untouched');
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await draft(page).focus();
        await button(page, theme).evaluate((el) => el.click());
        await expect(draft(page)).toBeFocused();
        await phase(main(page), 'untouched');
        await draft(page).focus();
        // A real click blurs before activating the theme, including the already-active theme.
        await button(page, theme).click();
        await rendered(page);
        await phase(main(page), 'untouched');
        await draft(page).focus();
        await button(page, 'Refresh optional contexts').click();
        await rendered(page);
        await phase(main(page), 'untouched');
        expect(await draft(page).evaluate((el, old) => el === old, node)).toBe(true);
        await draft(page).focus();
        await button(page, 'Reveal optional row a').click();
        await expect(row(page).locator('select')).toBeFocused();
        await phase(main(page), 'untouched');
        await phase(row(page), 'untouched');
        await summary(page).getByRole('button', { name: 'Focus first error', exact: true }).click();
        await expect(main(page).locator('select')).toBeFocused();
        await phase(row(page), 'untouched');
        expect((await presentation(page)).touches).toEqual([]);
        expect(await snapshot(page)).toBe(before);
        expect(await validation(page)).toBe(result);
    }
});

test('keyed touch survives reorder and is forgotten before removal/recreation and confirmed discard', async ({
    page,
}) => {
    const before = await snapshot(page);
    const control = row(page).getByLabel('Row optional — Row a draft', { exact: true });
    const retained = await control.elementHandle();
    await control.focus();
    await button(page, 'Outside presentation target').click();
    await phase(row(page), 'touched');
    expect(await snapshot(page)).toBe(before);
    await button(page, 'Reorder optional rows').click();
    expect(await control.evaluate((el, old) => el === old, retained)).toBe(true);
    await phase(row(page), 'touched');
    await phase(row(page, 'b'), 'untouched');
    const node = await control.elementHandle();
    await button(page, 'Remove presentation row a').click();
    await expect(control).toHaveCount(0);
    expect(await node.evaluate((el) => el.isConnected)).toBe(false);
    await button(page, 'Recreate presentation row a').click();
    await phase(row(page), 'untouched');
    expect((await presentation(page)).view.touchedPaths).toEqual([]);
    await draft(page).fill('dirty');
    await button(page, 'Outside presentation target').click();
    await phase(main(page), 'touched');
    await button(page, 'Discard presentation draft').click();
    await phase(main(page), 'untouched');
    expect((await presentation(page)).view.touchedPaths).toEqual([]);
    expect(JSON.parse(await snapshot(page)).dirty).toBe(false);
});

test('readonly, disabled and saving guards suppress touches; server/deferred evidence stays visible under both policies', async ({
    page,
}) => {
    const before = await snapshot(page);
    await expect(
        page.locator('aur-form-field[data-aur-field="fixed"] [id$="-feedback"]'),
    ).toContainText('deferred:');
    await draft(page).focus();
    await button(page, 'Toggle editor read-only').click();
    await draft(page).focus();
    await button(page, 'Outside presentation target').click();
    await phase(main(page), 'untouched');
    await button(page, 'Toggle editor read-only').click();
    await draft(page).focus();
    await button(page, 'Start synthetic save').click();
    await expect(draft(page)).toBeDisabled();
    await expect(page.locator('aur-form-field[data-aur-field="disabled"] textarea')).toBeDisabled();
    expect((await presentation(page)).touches).toEqual([]);
    await button(page, 'Reject synthetic save').click();
    await expect(main(page).locator('[id$="-feedback"]')).toContainText(
        'server: Server review required.',
    );
    await expect(local(main(page))).toHaveCount(0);
    await button(page, 'Toggle always-visible errors').click();
    await expect(local(main(page))).toHaveCount(1);
    await button(page, 'Toggle always-visible errors').click();
    await expect(local(main(page))).toHaveCount(0);
    await expect(main(page).locator('[id$="-feedback"]')).toContainText(
        'server: Server review required.',
    );
    expect((await presentation(page)).touches).toEqual([]);
    expect(await snapshot(page)).toBe(before);
});
