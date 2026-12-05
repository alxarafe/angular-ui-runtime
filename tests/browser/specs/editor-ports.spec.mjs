import { test, expect } from '@playwright/test';

test('controlled editor ports: public APF catalog, progressive replacement, caret and role focus', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=editor-ports');
    await expect(page.getByTestId('port-catalog')).toHaveText('true');
    const text = page.getByRole('textbox', { name: 'Exact draft', exact: true });
    await text.fill(' 18446744073709551615.000000001e- ');
    await expect(page.getByTestId('port-value')).toHaveText('18446744073709551615.000000001e-');
    await expect(text).toHaveValue(' 18446744073709551615.000000001e- ');
    await text.focus();
    await text.evaluate((el) => el.setSelectionRange(2, 8));
    const node = await text.elementHandle(),
        count = await page.getByTestId('port-events').textContent();
    await page
        .getByRole('button', { name: 'Change options', exact: true })
        .evaluate((el) => el.click());
    expect(await text.evaluate((el, old) => el === old, node)).toBe(true);
    expect(await text.evaluate((el) => [el.selectionStart, el.selectionEnd])).toEqual([2, 8]);
    await expect(text).toBeFocused();
    await page
        .getByRole('button', { name: 'External presentation', exact: true })
        .evaluate((el) => el.click());
    await expect(page.getByTestId('external-editor')).toBeVisible();
    await expect(text).toBeFocused();
    await expect(page.getByTestId('port-events')).toHaveText(count);
    await page.getByRole('button', { name: 'Host delegated action', exact: true }).click();
    await expect(text).toHaveValue('delegated exact text');
    await page.getByRole('button', { name: 'Focus value role', exact: true }).click();
    await expect(text).toBeFocused();
    expect(errors).toEqual([]);
});

test('controlled editor ports: captured edits/pages retire independently and rejected DOM reconciles', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/default-theme/?scenario=editor-ports');
    await page.getByRole('button', { name: 'External presentation', exact: true }).click();
    await page.getByRole('button', { name: 'Capture observations', exact: true }).click();
    await page.getByRole('button', { name: 'Change options', exact: true }).click();
    await page.getByRole('button', { name: 'Replay captured page', exact: true }).click();
    await expect(page.getByTestId('port-pages')).toHaveText('0');
    await page.getByRole('button', { name: 'Replay captured text', exact: true }).click();
    const text = page.getByRole('textbox', { name: 'Exact draft', exact: true });
    await expect(text).toHaveValue('9007199254740993e-');
    await page.getByRole('button', { name: 'Capture observations', exact: true }).click();
    await page.getByRole('button', { name: 'Replace editing owner', exact: true }).click();
    const count = await page.getByTestId('port-events').textContent();
    await page.getByRole('button', { name: 'Replay captured text', exact: true }).click();
    await page.getByRole('button', { name: 'Replay captured page', exact: true }).click();
    await expect(page.getByTestId('port-events')).toHaveText(count);
    await expect(page.getByTestId('port-pages')).toHaveText('0');
    await page.getByRole('button', { name: 'Toggle rejection', exact: true }).click();
    await text.evaluate((el) => {
        el.value = 'rejected';
        el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(text).toHaveValue('9007199254740993e-');
    await expect(page.getByTestId('port-events')).toHaveText(count);
    await page.getByRole('button', { name: 'Toggle readonly', exact: true }).click();
    await text.evaluate((el) => {
        el.value = 'blocked';
        el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(text).toHaveValue('9007199254740993e-');
    await page.getByRole('button', { name: 'Forge renderer flags', exact: true }).click();
    const delegated = page.getByRole('button', { name: 'Host delegated action', exact: true });
    await expect(delegated).toBeDisabled();
    await expect(delegated).toHaveAttribute('data-delegate-target', 'port-delegate');
    const old = await delegated.elementHandle();
    await page.getByRole('button', { name: 'Change delegated target', exact: true }).click();
    await expect(delegated).toBeDisabled();
    await expect(delegated).toHaveAttribute('data-delegate-target', 'port-delegate-2');
    expect(await old.evaluate((el) => el.isConnected)).toBe(false);
    expect(errors).toEqual([]);
});
