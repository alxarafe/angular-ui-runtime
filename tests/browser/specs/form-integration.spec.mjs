import { test, expect } from '@playwright/test';

test('the latest reveal owns focus and each completion is delivered once', async ({ page }) => {
    await page.goto('/default-theme/?scenario=form');
    const omitted = page.getByLabel('Omitted field', { exact: true });
    const origin = page.getByRole('button', { name: 'Use ordered layout', exact: true });
    await expect(omitted).toBeVisible();
    await origin.focus();
    const results = await page.evaluate(
        () =>
            new Promise((resolve) => {
                const results = [];
                const complete = (name) => (focused) => {
                    results.push([name, focused]);
                    if (results.length === 2) resolve(Object.fromEntries(results));
                };
                window.__aurFormQa.revealPath(
                    [
                        { kind: 'property', name: 'header' },
                        { kind: 'property', name: 'name' },
                    ],
                    complete('first'),
                );
                window.__aurFormQa.revealPath(
                    [{ kind: 'property', name: 'omitted' }],
                    complete('latest'),
                );
            }),
    );
    expect(results).toEqual({ first: false, latest: true });
    await expect(omitted).toBeFocused();
    await origin.focus();
    const canceled = await page.evaluate(
        () =>
            new Promise((resolve) => {
                const results = [];
                const complete = (name) => (focused) => {
                    results.push([name, focused]);
                    if (results.length === 2) resolve(Object.fromEntries(results));
                };
                window.__aurFormQa.revealPath(
                    [{ kind: 'property', name: 'omitted' }],
                    complete('first'),
                );
                window.__aurFormQa.revealPath(
                    [{ kind: 'property', name: 'missing' }],
                    complete('latest'),
                );
            }),
    );
    expect(canceled).toEqual({ first: false, latest: false });
    await expect(origin).toBeFocused();
    await expect(page.getByTestId('form-event')).toHaveText('');
});

test('retained slot content, foreign tabs and keyed detail reveal coexist after frame replacement', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=form-slots&foreign-tabs=1');
    const first = page.getByRole('tab', { name: 'First tab', exact: true });
    const second = page.getByRole('tab', { name: 'Second tab', exact: true });
    const foreign = page.getByRole('tab', { name: 'Application tab', exact: true });
    const custom = page.getByRole('textbox', { name: 'Custom first', exact: true });
    const cell = page.locator('aur-detail-grid aur-form-field[data-aur-cell] input').first();
    await custom.fill('Uncommitted application draft');
    const node = await custom.elementHandle();
    await expect(foreign).toBeVisible();
    await foreign.focus();
    await page.keyboard.press('ArrowRight');
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(foreign).toBeFocused();
    await first.focus();
    await page.keyboard.press('End');
    await expect(second).toBeFocused();
    await expect(custom).toBeHidden();
    await page.getByRole('button', { name: 'form-frame', exact: true }).click();
    const result = await page.evaluate(
        () =>
            new Promise((resolve) => {
                const accepted = window.__aurSlotsQa.revealPath(
                    [
                        { kind: 'property', name: 'rows' },
                        { kind: 'row', key: 'one' },
                        { kind: 'property', name: 'value' },
                    ],
                    (focused) => resolve(focused),
                );
                if (!accepted) resolve(false);
            }),
    );
    expect(result).toBe(true);
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(cell).toBeFocused();
    await expect(custom).toHaveValue('Uncommitted application draft');
    expect(await custom.evaluate((el, old) => el === old, node)).toBe(true);
    await expect(page.getByTestId('slot-lifetime')).toHaveText('2/0');
});
