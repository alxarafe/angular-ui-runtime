import { test, expect } from '@playwright/test';

// Exercise the existing installed mixed and manual fixtures with a minimal
// automatic form in one retained, application-owned navigation host.
test('automatic, mixed and manual pages retain exact drafts and current admission across configuration', async ({
    page,
}) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (event) => {
        if (event.type() === 'error') errors.push(event.text());
    });
    await page.goto('/default-theme/?scenario=integrated&composition=1');
    const controls = page.getByTestId('composition-controls');
    const toolbar = page.getByTestId('integration-toolbar');
    const automatic = page.getByTestId('integrated-automatic');
    const mixed = page.getByTestId('integrated-editor');
    const manual = page.getByTestId('integrated-manual');
    const navigate = (name) => controls.getByRole('button', { name, exact: true }).click();
    const automaticName = automatic.getByRole('textbox', { name: 'Automatic name', exact: true });
    const mixedTitle = mixed.getByRole('textbox', { name: 'Title', exact: true });
    const manualDraft = manual.getByRole('textbox', { name: 'Document value', exact: true });
    const automaticValue = '0009007199254740993123';
    const mixedValue = '  mixed draft  ';
    const manualValue = '  manual draft  ';
    const mixedFields = async () =>
        JSON.parse(await mixed.getByTestId('integration-editor-events').textContent()).fields;
    const automaticEvents = automatic.getByTestId('automatic-events');
    const manualCounts = manual.getByTestId('manual-counts');

    await expect(mixed).toBeVisible();
    const initialMixed = await mixedFields();
    await mixedTitle.fill(mixedValue);
    await expect.poll(mixedFields).toBe(initialMixed + 1);
    await navigate('Automatic page');
    await expect(mixed).toBeHidden();
    await expect(automaticName).toHaveValue('Initial automatic value');
    await automaticName.fill(automaticValue);
    const expectedAutomatic = [
        {
            id: 'name',
            path: [{ kind: 'property', name: 'name' }],
            value: automaticValue,
        },
    ];
    await expect(automaticEvents).toHaveText(JSON.stringify(expectedAutomatic));
    await navigate('Manual page');
    await expect(automatic).toBeHidden();
    await expect(manualDraft).toHaveValue('initial');
    await manualDraft.fill(manualValue);
    await expect(manualCounts).toHaveText('[0,1,0]');

    const settings = controls.getByTestId('composition-settings');
    await expect(settings).toHaveText('["en","en-GB"]');
    await controls.getByRole('button', { name: 'Spanish messages', exact: true }).click();
    await expect(settings).toHaveText('["es","en-GB"]');
    await controls.getByRole('button', { name: 'Spanish locale', exact: true }).click();
    await expect(settings).toHaveText('["es","es-ES"]');
    for (const id of ['alternative', 'cyberpunk', 'vintage', 'high-contrast', 'default']) {
        await manualDraft.focus();
        await toolbar.getByRole('button', { name: id, exact: true }).evaluate((el) => el.click());
        await expect(page.locator('aur-theme-shell')).toHaveClass('theme-' + id);
        await expect(manualDraft).toBeFocused();
        await expect(manualDraft).toHaveValue(manualValue);
        await expect(manualCounts).toHaveText('[0,1,0]');
        await expect(settings).toHaveText('["es","es-ES"]');
    }
    await navigate('Mixed page');
    await expect(manual).toBeHidden();
    await expect(mixedTitle).toHaveValue(mixedValue);
    await expect.poll(mixedFields).toBe(initialMixed + 1);
    await navigate('Automatic page');
    await expect(automaticName).toHaveValue(automaticValue);
    await expect(automaticEvents).toHaveText(JSON.stringify(expectedAutomatic));
    await controls.getByRole('button', { name: 'English messages', exact: true }).click();
    await expect(settings).toHaveText('["en","es-ES"]');

    const injectInput = (field, original) =>
        field.evaluate((el, value) => {
            el.value = 'blocked';
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.value = value;
        }, original);
    const automaticLock = automatic.getByRole('button', { name: 'Toggle automatic read-only' });
    await automaticLock.click();
    await expect(automaticName).toHaveJSProperty('readOnly', true);
    await injectInput(automaticName, automaticValue);
    await expect(automaticEvents).toHaveText(JSON.stringify(expectedAutomatic));
    await automaticLock.click();
    await automaticName.fill('current automatic edit');
    await expect(automaticEvents).toHaveText(
        JSON.stringify([
            ...expectedAutomatic,
            { ...expectedAutomatic[0], value: 'current automatic edit' },
        ]),
    );

    await navigate('Manual page');
    await expect(manualDraft).toHaveValue(manualValue);
    const manualLock = manual.getByRole('button', { name: 'Toggle read only', exact: true });
    await manualLock.click();
    await expect(manualDraft).toHaveJSProperty('readOnly', true);
    await injectInput(manualDraft, manualValue);
    await expect(manualCounts).toHaveText('[0,1,0]');
    await manualLock.click();
    await manualDraft.fill('  current manual edit  ');
    await expect(manualCounts).toHaveText('[0,2,0]');
    await expect(manual.getByTestId('document-event')).toHaveText(
        JSON.stringify({
            id: 'document',
            path: [{ kind: 'property', name: 'document' }],
            input: { kind: 'raw', text: '  current manual edit  ' },
        }),
    );
    await navigate('Mixed page');
    await expect(mixedTitle).toHaveValue(mixedValue);
    await expect.poll(mixedFields).toBe(initialMixed + 1);
    expect(errors).toEqual([]);
});
