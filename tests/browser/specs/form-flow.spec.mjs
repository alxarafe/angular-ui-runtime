import { test, expect } from '@playwright/test';

const boxes = (fields) =>
    fields.evaluateAll((nodes) =>
        nodes.map((node) => {
            const { x, y, width, right } = node.getBoundingClientRect();
            return { x, y, width, right };
        }),
    );

test('neutral form fields wrap to available group width without losing focus or values', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/default-theme/?scenario=tokens&facade=1&i18n=1');
    const form = page.locator('#inside-form');
    const fields = form.locator('[data-aur-form-group-content] > [data-aur-form-field]');
    await expect(fields).toHaveCount(2);
    await form.evaluate((node) => {
        node.style.width = '760px';
        node.style.maxWidth = '100%';
    });
    const [left, right] = await boxes(fields);
    expect(Math.abs(left.y - right.y)).toBeLessThan(2);
    expect(right.x).toBeGreaterThan(left.right);
    const input = form.getByRole('textbox').first();
    const initial = await input.inputValue();
    const original = await input.elementHandle();
    await input.focus();
    await form.evaluate((node) => (node.style.width = '320px'));
    await expect
        .poll(async () => {
            const [first, second] = await boxes(fields);
            return second.y > first.y && Math.abs(second.x - first.x) < 2;
        })
        .toBe(true);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue(initial);
    expect(await input.evaluate((node, old) => node === old, original)).toBe(true);
    const [first, second] = await boxes(fields);
    expect(first.width).toBeGreaterThan(0);
    expect(Math.abs(first.width - second.width)).toBeLessThan(2);
    await form.evaluate((node) => {
        node.style.width = '760px';
        node.style.setProperty('--aur-form-field-basis', '100%');
    });
    await expect
        .poll(async () => {
            const [first, second] = await boxes(fields);
            return second.y > first.y;
        })
        .toBe(true);
    await form.evaluate((node) => node.style.removeProperty('--aur-form-field-basis'));
    await expect
        .poll(async () => {
            const [first, second] = await boxes(fields);
            return Math.abs(first.y - second.y) < 2;
        })
        .toBe(true);
});

test('explicit groups retain full-width collections and slots without changing their order', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/default-theme/?scenario=form-slots');
    const form = page.getByRole('form', { name: 'Mixed slots form', exact: true });
    const group = form.locator('[data-aur-form-group-content]').first();
    const items = group.locator(
        ':scope > aur-form-field, :scope > aur-detail-grid, :scope > aur-form-slot',
    );
    await expect(items).toHaveCount(4);
    expect(await items.evaluateAll((nodes) => nodes.map((node) => node.tagName))).toEqual([
        'AUR-FORM-FIELD',
        'AUR-DETAIL-GRID',
        'AUR-FORM-SLOT',
        'AUR-FORM-SLOT',
    ]);
    const rows = await boxes(items);
    for (let i = 1; i < rows.length; i++) {
        expect(rows[i].y).toBeGreaterThan(rows[i - 1].y);
        expect(Math.abs(rows[i].x - rows[0].x)).toBeLessThan(2);
        expect(Math.abs(rows[i].width - rows[0].width)).toBeLessThan(2);
    }
});
