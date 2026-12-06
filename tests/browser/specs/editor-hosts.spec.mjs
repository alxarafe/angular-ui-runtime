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

test('header reveal scrolls an offscreen field after role focus', async ({ page }) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    const field = page.getByRole('textbox', { name: 'Host exact', exact: true });
    await field.evaluate((el) => {
        const wrapper = el.closest('aur-form-field');
        wrapper.style.display = 'block';
        wrapper.style.marginTop = '160vh';
        window.scrollTo(0, 0);
    });
    await expect(field).not.toBeInViewport();
    await page.getByRole('button', { name: 'Reveal host field', exact: true }).click();
    await expect(field).toBeFocused();
    await expect(field).toBeInViewport();
});

for (const mode of ['ENUM', 'optional']) {
    test(`outer field replacement restores the compatible ${mode} draft before its primary chooser`, async ({
        page,
    }) => {
        await page.goto('/default-theme/?scenario=editor-hosts');
        await page.getByRole('button', { name: `Use ${mode} host`, exact: true }).click();
        const draft = page.getByRole('textbox', { name: 'Host exact draft', exact: true });
        await expect(draft).toBeVisible();
        await draft.focus();
        const original = await draft.elementHandle();
        await page
            .getByRole('button', { name: 'Replace host path', exact: true })
            .evaluate((el) => el.click());
        await expect.poll(() => original.evaluate((el) => el.isConnected)).toBe(false);
        await expect(draft).toBeFocused();
        await expect(page.getByTestId('host-events')).toHaveText('0');
    });
}

test('presentation retirement rejects a captured synchronous delegate before physical destruction', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    await page.getByRole('button', { name: 'Use ENUM host', exact: true }).click();
    const select = page.getByRole('combobox', { name: 'Host exact', exact: true });
    const original = await select.elementHandle();
    await select.selectOption('01');
    await expect(page.getByTestId('host-events')).toHaveText('1');
    // An ordinary scalar projection must preserve the admitted synchronous renderer.
    expect(await select.evaluate((el, old) => el === old, original)).toBe(true);
    await page.getByRole('button', { name: 'Capture delegated output', exact: true }).click();
    await page
        .getByRole('button', { name: 'Replace presentation and replay delegate', exact: true })
        .click();
    await expect(page.getByTestId('delegate-alive-at-replay')).toHaveText('true');
    await expect(page.getByTestId('host-external')).toBeVisible();
    await expect.poll(() => original.evaluate((el) => el.isConnected)).toBe(false);
    await expect(page.getByTestId('host-events')).toHaveText('1');
    await expect(page.getByTestId('host-input')).toHaveText('{"kind":"value","value":"01"}');
    await select.selectOption('02');
    await expect(page.getByTestId('host-events')).toHaveText('2');
});

// C1 integration matrix: actual functional hosts, not manually supplied outlet contexts.
for (const kind of [
    'BOOLEAN',
    'STRING',
    'TEXT',
    'INTEGER',
    'DECIMAL',
    'UUID',
    'DATE',
    'TIME',
    'DATETIME',
    'ENUM',
    'BINARY',
    'selector',
    'optional',
]) {
    test(`C1 host catalog integration: ${kind}`, async ({ page }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(`/default-theme/?scenario=editor-hosts&field=${kind.toLowerCase()}`);
        await expect(page.getByTestId('host-events')).toHaveText('0');
        await page.getByRole('button', { name: 'Replace host presentation', exact: true }).click();
        const presentation = page.getByTestId('host-external');
        await expect(presentation).toHaveAttribute(
            'data-editor-key',
            kind === 'selector'
                ? 'choice-selector'
                : kind === 'optional'
                  ? 'optional-control'
                  : `field.${kind}`,
        );
        await expect(presentation).toHaveAttribute('data-channel', 'lossless');
        await expect(page.getByTestId('host-events')).toHaveText('0');
        if (kind === 'BOOLEAN') {
            await presentation.getByRole('checkbox', { name: 'Host exact', exact: true }).check();
            await expect(page.getByTestId('host-input')).toHaveText(
                '{"kind":"value","value":true}',
            );
        } else {
            const draft = presentation.getByRole('textbox').first();
            await expect(draft).toHaveValue(' +001.230000000000000000e- ');
            await expect(draft).toHaveAttribute('aria-invalid', 'true');
            const descriptions = await draft.getAttribute('aria-describedby');
            expect(descriptions).toContain('-help');
            expect(descriptions).toContain('-feedback');
            await draft.fill(' 9007199254740993e- ');
            await expect(page.getByTestId('host-input')).toHaveText(
                '{"kind":"raw","text":" 9007199254740993e- "}',
            );
            await page.getByRole('button', { name: 'Host readonly', exact: true }).click();
            await expect(draft).toHaveJSProperty('readOnly', true);
            await draft.evaluate((el) => {
                el.value = 'rejected';
                el.dispatchEvent(new Event('input', { bubbles: true }));
            });
            await expect(draft).toHaveValue(' 9007199254740993e- ');
        }
        await expect(page.getByTestId('host-events')).toHaveText('1');
        await expect(page.getByTestId('host-scalar')).toHaveText('0');
        expect(errors).toEqual([]);
    });
}

for (const kind of ['BOOLEAN', 'STRING']) {
    test(`C1 scalar host catalog integration: ${kind}`, async ({ page }) => {
        await page.goto(
            `/default-theme/?scenario=editor-hosts&field=${kind.toLowerCase()}&scalar=1`,
        );
        await page.getByRole('button', { name: 'Replace host presentation', exact: true }).click();
        const presentation = page.getByTestId('host-external');
        await expect(presentation).toHaveAttribute('data-channel', 'scalar');
        if (kind === 'BOOLEAN') await presentation.getByRole('checkbox').check();
        else await presentation.getByRole('textbox').fill('scalar exact');
        await expect(page.getByTestId('host-scalar')).toHaveText('1');
        await expect(page.getByTestId('host-events')).toHaveText('0');
    });
}

test('C1 selector host retires captured pages independently of rapid drafts', async ({ page }) => {
    await page.goto('/default-theme/?scenario=editor-hosts&field=selector');
    await page.getByRole('button', { name: 'Replace host presentation', exact: true }).click();
    await page.getByRole('button', { name: 'Capture host draft', exact: true }).click();
    await page.getByRole('button', { name: 'Change host options', exact: true }).click();
    await page.getByRole('button', { name: 'Replay host page', exact: true }).click();
    await expect(page.getByTestId('host-pages')).toHaveText('0');
    await page.getByRole('button', { name: 'Replay host draft', exact: true }).click();
    await expect(page.getByTestId('host-input')).toHaveText(
        '{"kind":"raw","text":"captured exact draft"}',
    );
    await page.getByRole('button', { name: 'Next choices', exact: true }).click();
    await expect(page.getByTestId('host-pages')).toHaveText('1');
});

for (const [mode, scalar] of [
    ['integer', false],
    ['optional', false],
    ['selector', false],
    ['selector', true],
]) {
    test(`presence operations preserve the ${mode} ${scalar ? 'scalar' : 'lossless'} channel`, async ({
        page,
    }) => {
        await page.goto(
            `/default-theme/?scenario=editor-hosts&field=${mode}${scalar ? '&scalar=1' : ''}`,
        );
        const unset = page.getByRole('button', { name: 'Unset Host exact', exact: true });
        const setNull = page.getByRole('button', { name: 'Set null Host exact', exact: true });
        const empty = page.getByRole('button', { name: 'Set empty text Host exact', exact: true });
        await expect(page.getByTestId('host-events')).toHaveText('0');
        await expect(page.getByTestId('host-scalar')).toHaveText('0');
        if (scalar) await expect(unset).toHaveCount(0);
        else {
            await unset.click();
            await expect(page.getByTestId('host-input')).toHaveText('{"kind":"absent"}');
        }
        await setNull.click();
        await expect(page.getByTestId('host-input')).toHaveText('{"kind":"value","value":null}');
        await empty.click();
        await expect(page.getByTestId('host-input')).toHaveText('{"kind":"value","value":""}');
        await expect(page.getByTestId('host-events')).toHaveText(scalar ? '0' : '3');
        await expect(page.getByTestId('host-scalar')).toHaveText(scalar ? '2' : '0');
        await page.getByRole('button', { name: 'Host readonly', exact: true }).click();
        await expect(setNull).toBeDisabled();
        await expect(empty).toBeDisabled();
        if (!scalar) await expect(unset).toBeDisabled();
    });
}
