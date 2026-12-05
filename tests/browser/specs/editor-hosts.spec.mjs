import { test, expect } from '@playwright/test';

test('document host uses the installed editor catalog, preserves caret/focus and rejects retired or blocked drafts', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/default-theme/?scenario=editor-hosts');
    const field = page.getByRole('textbox', { name: 'Host exact', exact: true });
    await expect(field).toHaveValue(' +001.230000000000000000e- ');
    await expect(page.getByTestId('host-events')).toHaveText('0');
    await field.fill('18446744073709551615e-');
    await expect(page.getByTestId('host-input')).toHaveText(
        '{"kind":"raw","text":"18446744073709551615e-"}',
    );
    await field.evaluate((el) => el.setSelectionRange(2, 8));
    const original = await field.elementHandle();
    await field.press('End');
    await field.press('1');
    expect(await field.evaluate((el, original) => el === original, original)).toBe(true);
    await page
        .getByRole('button', { name: 'Replace host presentation', exact: true })
        .evaluate((el) => el.click());
    await expect(page.getByTestId('host-external')).toBeVisible();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('18446744073709551615e-1');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
    await page.getByRole('button', { name: 'Capture host draft', exact: true }).click();
    await page.getByRole('button', { name: 'Replace host owner', exact: true }).click();
    const count = await page.getByTestId('host-events').textContent();
    await page.getByRole('button', { name: 'Replay host draft', exact: true }).click();
    await expect(page.getByTestId('host-events')).toHaveText(count);
    await page.getByRole('button', { name: 'Reveal host field', exact: true }).click();
    await expect(field).toBeFocused();
    await page.getByRole('button', { name: 'Host readonly', exact: true }).click();
    await expect(field).toHaveJSProperty('readOnly', true);
    await field.evaluate((el) => {
        el.value = 'blocked';
        el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect(field).toHaveValue('18446744073709551615e-1');
    await expect(page.getByTestId('host-events')).toHaveText(count);
    await expect(page.getByRole('button', { name: 'Unset Host exact', exact: true })).toBeVisible();
    expect(errors).toEqual([]);
});
