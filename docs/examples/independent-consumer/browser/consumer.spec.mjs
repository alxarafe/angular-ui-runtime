import { test, expect } from '@playwright/test';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const navigate = (page, name) => button(page, name).click();
const read = async (page, id) => JSON.parse(await page.getByTestId(id).textContent());
const open = async (page, query = '') => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
    await page.goto('/' + query);
    return errors;
};
const settings = page => page.getByTestId('settings');
const theme = async (page, id) => {
    await page.getByRole('combobox', { name: 'Visual theme', exact: true }).selectOption({ label: id });
    await expect.poll(async () => (await read(page, 'settings'))[0]).toBe(id);
};
const quantity = page => page.getByRole('textbox', { name: 'Exact quantity', exact: true });
const slot = page => page.getByRole('textbox', { name: 'Application note', exact: true });
const manual = page => page.getByRole('textbox', { name: 'Manual draft', exact: true });
const name = page => page.getByRole('textbox', { name: 'Customer name', exact: true });

test('independent automatic, mixed and manual pages retain drafts across all official themes', async ({ page }) => {
    const errors = await open(page);
    await expect(name(page)).toHaveValue('Initial name');
    await name(page).fill('  0009007199254740993123  ');
    await expect(page.getByTestId('automatic-value')).toHaveText(JSON.stringify('  0009007199254740993123  '));
    await navigate(page, 'Mixed');
    await quantity(page).fill('900719925474099312345');
    await slot(page).fill('  retained note  ');
    const expected = await read(page, 'document');
    expect(expected.properties.quantity.input).toEqual({ kind: 'raw', text: '900719925474099312345' });
    await navigate(page, 'Manual');
    await manual(page).fill('  retained manual draft  ');
    await expect(page.getByTestId('manual-value')).toHaveText(JSON.stringify({ kind: 'raw', text: '  retained manual draft  ' }));
    await expect(settings(page)).toHaveText('["default","en","en-GB"]');
    await button(page, 'Spanish messages').click();
    await expect(settings(page)).toHaveText('["default","es","en-GB"]');
    await button(page, 'Spanish locale').click();
    for (const id of ['alternative', 'cyberpunk', 'vintage', 'high-contrast', 'default']) {
        await theme(page, id);
        await expect(settings(page)).toHaveText(JSON.stringify([id, 'es', 'es-ES']));
        await expect(manual(page)).toHaveValue('  retained manual draft  ');
        await navigate(page, 'Mixed');
        expect(await read(page, 'document')).toEqual(expected);
        await expect(slot(page)).toHaveValue('  retained note  ');
        await navigate(page, 'Automatic');
        await expect(name(page)).toHaveValue('  0009007199254740993123  ');
        await navigate(page, 'Manual');
    }
    await button(page, 'English messages').click();
    await expect(settings(page)).toHaveText('["default","en","es-ES"]');
    expect(errors).toEqual([]);
});

test('document submission uses validation and exact canonical values; mixed slot observes permissions', async ({ page }) => {
    const errors = await open(page);
    await navigate(page, 'Mixed');
    await quantity(page).fill('1e-');
    await button(page, 'Save order').click();
    await expect(page.getByTestId('save-result')).toHaveText('blocked');
    await quantity(page).fill('900719925474099312345');
    await slot(page).fill('current slot');
    await button(page, 'Toggle permissions').click();
    await expect(slot(page)).toHaveJSProperty('readOnly', true);
    await expect(quantity(page)).toHaveJSProperty('readOnly', true);
    await button(page, 'Toggle permissions').click();
    await expect(slot(page)).toHaveJSProperty('readOnly', false);
    await slot(page).fill('new slot');
    await button(page, 'Save order').click();
    await expect(page.getByTestId('save-result')).toHaveText('accepted');
    expect((await read(page, 'document')).properties.quantity.input).toEqual({ kind: 'value', value: '900719925474099312345' });
    await expect(page.getByTestId('slot-value')).toHaveText('"new slot"');
    expect(await page.locator('form form').count()).toBe(0);
    expect(errors).toEqual([]);
});

test('manual password keeps an ephemeral native input through theme changes and explicit consumption', async ({ page }) => {
    const errors = await open(page);
    await navigate(page, 'Manual');
    const password = page.getByLabel('Password', { exact: true });
    await expect(password).toHaveAttribute('type', 'password');
    await expect(password).toHaveJSProperty('required', true);
    await password.fill('synthetic-only-004');
    for (const id of ['alternative', 'cyberpunk', 'vintage', 'high-contrast', 'default']) {
        await theme(page, id);
        await expect(password).toHaveValue('synthetic-only-004');
    }
    expect(await password.getAttribute('name')).toBeNull();
    await button(page, 'Consume password').click();
    await expect(page.getByTestId('consumed')).toHaveText('1');
    await expect(password).toHaveValue('');
    await password.fill('cancel-synthetic');
    await button(page, 'Cancel password').click();
    await expect(password).toHaveValue('');
    expect(await page.getByTestId('document').textContent()).not.toContain('synthetic');
    expect(errors).toEqual([]);
});

test('independent consumer optional control uses its own theme and exact controlled values', async ({ page }) => {
    const errors = await open(page, '?optional');
    const select = page.getByRole('combobox', { name: 'Priority', exact: true });
    await expect(select).toHaveValue('1');
    await select.selectOption('3');
    await expect(page.getByTestId('priority')).toHaveText('3');
    await button(page, 'Toggle permissions').click();
    await expect(select).toBeDisabled();
    await button(page, 'Toggle permissions').click();
    await expect(select).toBeEnabled();
    await select.selectOption('2');
    await expect(page.getByTestId('priority')).toHaveText('2');
    expect(errors).toEqual([]);
});
