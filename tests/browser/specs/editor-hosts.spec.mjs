import { presenceAction } from '../presence-helpers.mjs';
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
    await expect(await presenceAction(page, 'Unset Host exact')).toBeDisabled();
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

for (const [mode, scalar, external] of [
    ['integer', false, false],
    ['optional', false, false],
    ['selector', false, false],
    ['selector', true, false],
    ['integer', false, true],
    ['optional', false, true],
    ['selector', false, true],
    ['selector', true, true],
]) {
    test(`${external ? 'external' : 'Default'} presence preserves the ${mode} ${scalar ? 'scalar' : 'lossless'} channel`, async ({
        page,
    }) => {
        await page.goto(
            `/default-theme/?scenario=editor-hosts&field=${mode}${scalar ? '&scalar=1' : ''}`,
        );
        if (external) {
            await page.getByRole('button', { name: 'Replace host presence', exact: true }).click();
            await expect(page.getByTestId('host-presence')).toBeVisible();
        }
        await presenceAction(page, 'Set null Host exact');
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

test('presence-only replacement retains the exact value editor and restores action focus in both directions', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    const value = page.getByRole('textbox', { name: 'Host exact', exact: true });
    const action = await presenceAction(page, 'Set null Host exact');
    await expect(value).toHaveValue(' +001.230000000000000000e- ');
    const originalValue = await value.elementHandle();
    const originalAction = await action.elementHandle();
    await action.focus();
    await page
        .getByRole('button', { name: 'Replace host presence', exact: true })
        .evaluate((el) => el.click());
    await expect(page.getByTestId('host-presence')).toBeVisible();
    await expect(action).toBeFocused();
    await expect.poll(() => originalAction.evaluate((el) => el.isConnected)).toBe(false);
    expect(await value.evaluate((el, original) => el === original, originalValue)).toBe(true);
    await expect(value).toHaveValue(' +001.230000000000000000e- ');
    await expect(page.getByTestId('host-presence-state')).toHaveAttribute('data-state', 'draft');
    await page
        .getByRole('button', { name: 'Restore host Default', exact: true })
        .evaluate((el) => el.click());
    await expect(page.getByTestId('host-presence')).toHaveCount(0);
    await expect(action).toBeFocused();
    expect(await value.evaluate((el, original) => el === original, originalValue)).toBe(true);
    await expect(page.getByTestId('host-events')).toHaveText('0');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
});

test('value-only replacement preserves the Default presence fallback and its focused action', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    const action = await presenceAction(page, 'Set null Host exact');
    await action.focus();
    const original = await action.elementHandle();
    await page
        .getByRole('button', { name: 'Replace host presentation', exact: true })
        .evaluate((el) => el.click());
    await expect(page.getByTestId('host-external')).toBeVisible();
    await expect(action).toBeFocused();
    expect(await action.evaluate((el, old) => el === old, original)).toBe(true);
    await expect(page.getByTestId('host-events')).toHaveText('0');
    await action.click();
    await expect(page.getByTestId('host-input')).toHaveText('{"kind":"value","value":null}');
    await expect(page.getByTestId('host-events')).toHaveText('1');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
});

test('external presence rejects retired callbacks before destruction and after reactivation', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    const replace = page.getByRole('button', { name: 'Replace host presence', exact: true });
    const capture = page.getByRole('button', { name: 'Capture host presence', exact: true });
    const replay = page.getByRole('button', { name: 'Replay host presence', exact: true });
    await replace.click();
    await capture.click();
    await page.getByRole('button', { name: 'Replace presence and replay', exact: true }).click();
    await expect(page.getByTestId('presence-alive-at-replay')).toHaveText('true');
    await expect(page.getByTestId('presence-admitted')).toHaveText('false');
    await expect(page.getByTestId('host-presence')).toHaveCount(0);
    await expect(page.getByTestId('host-events')).toHaveText('0');
    await replace.click();
    await replay.click();
    await expect(page.getByTestId('presence-admitted')).toHaveText('false');
    await expect(page.getByTestId('host-events')).toHaveText('0');
    await capture.click();
    await replay.click();
    await expect(page.getByTestId('presence-admitted')).toHaveText('true');
    await expect(page.getByTestId('host-input')).toHaveText('{"kind":"value","value":null}');
    await expect(page.getByTestId('host-events')).toHaveText('1');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
});

test('external presence updates language without remounting and retires requests on access or owner changes', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts');
    await page.getByRole('button', { name: 'Replace host presence', exact: true }).click();
    const capture = page.getByRole('button', { name: 'Capture host presence', exact: true });
    const replay = page.getByRole('button', { name: 'Replay host presence', exact: true });
    const readonly = page.getByRole('button', { name: 'Host readonly', exact: true });
    const state = page.getByTestId('host-presence-state');
    const action = page.getByRole('button', { name: 'Set null Host exact', exact: true });
    await expect(state).toHaveText('Draft');
    await capture.click();
    const original = await action.elementHandle();
    await action.focus();
    await page
        .getByRole('button', { name: 'Host Spanish', exact: true })
        .evaluate((el) => el.click());
    const translated = page.getByRole('button', {
        name: 'Establecer nulo en Host exact',
        exact: true,
    });
    await expect(state).toHaveText('Borrador');
    await expect(translated).toBeFocused();
    expect(await translated.evaluate((el, old) => el === old, original)).toBe(true);
    await replay.click();
    await expect(page.getByTestId('presence-admitted')).toHaveText('true');
    await expect(state).toHaveAttribute('data-state', 'null');
    await expect(page.getByTestId('host-events')).toHaveText('1');
    await capture.click();
    await readonly.click();
    await expect(translated).toBeDisabled();
    await replay.click();
    await expect(page.getByTestId('presence-admitted')).toHaveText('false');
    await readonly.click();
    await expect(translated).toBeEnabled();
    await replay.click();
    await expect(page.getByTestId('presence-admitted')).toHaveText('false');
    await capture.click();
    await page.getByRole('button', { name: 'Replace host owner', exact: true }).click();
    await replay.click();
    await expect(page.getByTestId('presence-admitted')).toHaveText('false');
    await expect(page.getByTestId('host-events')).toHaveText('1');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
});

test('localized editable DECIMAL retains its exact draft, selection and single edit channel', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts&field=decimal&i18n=1');
    const field = page.getByRole('textbox', { name: 'Host exact', exact: true });
    const setLocale = (tag) =>
        page
            .locator('qa-i18n-controls')
            .evaluate((el, tag) => el.runtimeOwner.i18n.setLocale(tag), tag);
    await setLocale('en-GB');
    const canonical = ' +001.230000000000000000e- ';
    await expect(field).toHaveValue(canonical);
    await field.focus();
    await field.evaluate((el) => el.setSelectionRange(3, 10, 'backward'));
    const original = await field.elementHandle();
    const before = await page.getByTestId('host-input').textContent();
    for (const [tag, value] of [
        ['es-ES', ' +001,230000000000000000e- '],
        ['en-GB', canonical],
        ['es-ES', ' +001,230000000000000000e- '],
    ]) {
        await setLocale(tag);
        await expect(field).toHaveValue(value);
        await expect(field).toBeFocused();
        expect(await field.evaluate((el, old) => el === old, original)).toBe(true);
        expect(
            await field.evaluate((el) => [
                el.selectionStart,
                el.selectionEnd,
                el.selectionDirection,
            ]),
        ).toEqual([3, 10, 'backward']);
        await expect(page.getByTestId('host-input')).toHaveText(before);
        await expect(page.getByTestId('host-events')).toHaveText('0');
    }
    await field.fill('9007199254740993,0001');
    await expect(page.getByTestId('host-input')).toHaveText(
        '{"kind":"raw","text":"9007199254740993.0001"}',
    );
    await expect(page.getByTestId('host-events')).toHaveText('1');
    await expect(page.getByTestId('host-scalar')).toHaveText('0');
    await setLocale('en-GB');
    await expect(field).toHaveValue('9007199254740993.0001');
    await expect(page.getByTestId('host-events')).toHaveText('1');
});

test('Alternative and Default share explicit lossless BOOLEAN presence and permission behavior', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor-hosts&field=boolean');
    const checkbox = page.getByRole('checkbox', { name: 'Host exact', exact: true });
    const input = page.getByTestId('host-input');
    const events = page.getByTestId('host-events');
    const scalar = page.getByTestId('host-scalar');
    await expect(input).toHaveText('{"kind":"value","value":false}');
    await page.getByRole('button', { name: 'Use host Alternative', exact: true }).click();
    await expect(events).toHaveText('0');
    await checkbox.check();
    await expect(input).toHaveText('{"kind":"value","value":true}');
    await checkbox.uncheck();
    await expect(input).toHaveText('{"kind":"value","value":false}');
    await (await presenceAction(page, 'Set null Host exact')).click();
    await expect(input).toHaveText('{"kind":"value","value":null}');
    await page.getByRole('button', { name: 'Restore host Default', exact: true }).click();
    await expect(input).toHaveText('{"kind":"value","value":null}');
    await expect(events).toHaveText('3');
    await page.getByRole('button', { name: 'Use host Alternative', exact: true }).click();
    await (await presenceAction(page, 'Unset Host exact')).click();
    await expect(input).toHaveText('{"kind":"absent"}');
    await checkbox.check();
    await expect(input).toHaveText('{"kind":"value","value":true}');
    await expect(events).toHaveText('5');
    await page.getByRole('button', { name: 'Host Spanish', exact: true }).click();
    const setNull = await presenceAction(page, 'Establecer nulo en Host exact');
    await expect(setNull).toBeVisible();
    await page.getByRole('button', { name: 'Host readonly', exact: true }).click();
    await expect(checkbox).toBeDisabled();
    await expect(setNull).toBeDisabled();
    await checkbox.evaluate((el) => {
        el.checked = false;
        el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(input).toHaveText('{"kind":"value","value":true}');
    await expect(events).toHaveText('5');
    await expect(scalar).toHaveText('0');
});
