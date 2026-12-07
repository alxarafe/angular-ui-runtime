import { test, expect } from '@playwright/test';
const ports = ['body', 'tabs', 'section', 'group', 'actions'];
const host = (page) => page.getByRole('form', { name: 'Mixed slots form', exact: true });
const first = (page) => page.getByRole('tab', { name: 'First tab', exact: true });
const second = (page) => page.getByRole('tab', { name: 'Second tab', exact: true });
const custom = (page) => page.getByRole('textbox', { name: 'Custom first', exact: true });
const title = (page) => page.getByRole('textbox', { name: 'Standard title', exact: true });
const section = (page) => page.getByRole('button', { name: 'First section', exact: true });
const action = (page) => page.getByRole('button', { name: 'Inspect slots', exact: true });
const cell = (page) => page.locator('aur-detail-grid aur-form-field[data-aur-cell] input').first();
const switchTheme = (page, id) =>
    page.getByRole('button', { name: id, exact: true }).evaluate((el) => el.click());
const same = async (locator, old) =>
    expect(await locator.evaluate((el, node) => el === node, old)).toBe(true);
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
    const failures = [];
    errors.set(page, failures);
    page.on('pageerror', (error) => failures.push(error.message));
    page.on('console', (event) => {
        if (event.type() === 'error') failures.push(event.text());
    });
    await page.goto('/default-theme/?scenario=form-slots');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));

test('each form presentation can be replaced independently without recreating retained content', async ({
    page,
}) => {
    await custom(page).fill('Local application draft');
    await expect(cell(page)).toBeVisible();
    const nodes = await Promise.all([
        custom(page).elementHandle(),
        title(page).elementHandle(),
        cell(page).elementHandle(),
    ]);
    for (const port of ports) {
        await custom(page).focus();
        await switchTheme(page, `form-external-${port}`);
        await expect(host(page).locator(`qa-external-form-${port}`).first()).toBeAttached();
        for (const other of ports.filter((key) => key !== port))
            await expect(host(page).locator(`qa-external-form-${other}`)).toHaveCount(0);
        await expect(custom(page)).toBeFocused();
        await expect(custom(page)).toHaveValue('Local application draft');
        await same(custom(page), nodes[0]);
        await same(title(page), nodes[1]);
        await same(cell(page), nodes[2]);
        await expect(page.getByTestId('slot-lifetime')).toHaveText('2/0');
        await switchTheme(page, 'default');
        await expect(host(page).locator(`qa-external-form-${port}`)).toHaveCount(0);
        await expect(custom(page)).toBeFocused();
        await same(custom(page), nodes[0]);
    }
});

test('combined external frames preserve drafts, controlled navigation and logical chrome focus', async ({
    page,
}) => {
    await custom(page).fill('Combined retained draft');
    const old = await custom(page).elementHandle();
    await first(page).focus();
    await switchTheme(page, 'form-external-all');
    await expect(page.locator('qa-external-form-frame')).toHaveCount(1);
    for (const port of ports)
        await expect(host(page).locator(`qa-external-form-${port}`).first()).toBeAttached();
    await expect(first(page)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(second(page)).toBeFocused();
    await expect(custom(page)).toBeHidden();
    await page.keyboard.press('Home');
    await expect(first(page)).toBeFocused();
    await expect(custom(page)).toBeVisible();
    await section(page).click();
    await expect(section(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(custom(page)).toBeHidden();
    await switchTheme(page, 'default');
    await expect(section(page)).toBeFocused();
    await expect(section(page)).toHaveAttribute('aria-expanded', 'false');
    await switchTheme(page, 'form-external-all');
    await expect(section(page)).toBeFocused();
    await section(page).click();
    await expect(custom(page)).toHaveValue('Combined retained draft');
    await same(custom(page), old);
    await action(page).focus();
    await switchTheme(page, 'default');
    await expect(action(page)).toBeFocused();
    await switchTheme(page, 'form-external-all');
    await expect(action(page)).toBeFocused();
    await action(page).click();
    await expect(page.getByTestId('slot-action')).toHaveText('inspect');
    await second(page).click();
    const revealed = await page.evaluate(
        () =>
            new Promise((resolve) => {
                const accepted = window.__aurSlotsQa.revealPath(
                    [
                        { kind: 'property', name: 'rows' },
                        { kind: 'row', key: 'one' },
                        { kind: 'property', name: 'value' },
                    ],
                    resolve,
                );
                if (!accepted) resolve(false);
            }),
    );
    expect(revealed).toBe(true);
    await expect(cell(page)).toBeFocused();
    await same(custom(page), old);
    await expect(page.getByTestId('slot-lifetime')).toHaveText('2/0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
    );
});

test('external action callbacks cannot survive hidden scopes or retired presentations', async ({
    page,
}) => {
    await switchTheme(page, 'form-external-all');
    const capture = page.getByRole('button', { name: 'Capture action context', exact: true });
    const request = (id) => page.evaluate((id) => window.__qaFormAction(id), id);
    await capture.click();
    expect(await request('unknown')).toBe(false);
    await section(page).click();
    expect(await request('inspect')).toBe(false);
    await expect(page.getByTestId('slot-action')).toHaveText('');
    await section(page).click();
    expect(await request('inspect')).toBe(false);
    await capture.click();
    await switchTheme(page, 'default');
    expect(await request('inspect')).toBe(false);
    await expect(page.getByTestId('slot-action')).toHaveText('');
    await switchTheme(page, 'form-external-all');
    await capture.click();
    await second(page).click();
    expect(await request('inspect')).toBe(false);
    await first(page).click();
    await capture.click();
    expect(await request('inspect')).toBe(true);
    await expect(page.getByTestId('slot-action')).toHaveText('inspect');
    await page.getByRole('button', { name: 'Toggle form mounted', exact: true }).click();
    await expect(page.locator('aur-form')).toHaveCount(0);
    expect(await request('inspect')).toBe(false);
    // Observe the application-owned destruction counters after rendering.
    await page.getByRole('button', { name: 'Refresh field', exact: true }).click();
    await expect(page.getByTestId('slot-lifetime')).toHaveText('2/2');
    expect(await request('inspect')).toBe(false);
});
