import { exactDecimal, localizedDecimal } from '../regional-editing-helpers.mjs';
import { test, expect } from '@playwright/test';

const owner = (page, action, arg) => page.locator('qa-i18n-controls').evaluate(action, arg);
async function activate(page, id) {
    expect(
        await owner(
            page,
            (el, id) => {
                const runtime = el.runtimeOwner;
                return (runtime.theme ?? runtime.themes).activate(id);
            },
            id,
        ),
    ).toBe(true);
    await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
}
function failures(page) {
    const messages = [];
    page.on('pageerror', (error) => messages.push(error.message));
    page.on('console', (message) => {
        if (['warning', 'error'].includes(message.type())) messages.push(message.text());
    });
    return messages;
}
async function retain(page, input, outputs = []) {
    await input.focus();
    await input.evaluate((el) => {
        el.setSelectionRange(1, 4);
        const runtime = document.querySelector('qa-i18n-controls').runtimeOwner;
        window.themeBaseRetained = {
            input: el,
            session: runtime.session,
            state: runtime.session?.state,
            save: runtime.session?.save,
        };
    });
    const values = await Promise.all(outputs.map((id) => page.getByTestId(id).textContent()));
    return async () => {
        await expect(input).toBeFocused();
        expect(
            await page.evaluate(() => {
                const old = window.themeBaseRetained;
                const runtime = document.querySelector('qa-i18n-controls').runtimeOwner;
                return (
                    old.input === document.activeElement &&
                    old.input.selectionStart === 1 &&
                    old.input.selectionEnd === 4 &&
                    old.session === runtime.session &&
                    old.state === runtime.session?.state &&
                    old.save === runtime.session?.save
                );
            }),
        ).toBe(true);
        for (let i = 0; i < outputs.length; i++)
            await expect(page.getByTestId(outputs[i])).toHaveText(values[i]);
    };
}

test('Default needs no extra presentation configuration; consumer CSS and a minimal theme preserve all fourteen ordinary gallery artifacts', async ({
    page,
}) => {
    const errors = failures(page);
    await page.goto('/default-theme/?i18n=1');
    const shell = page.locator('.aur-default-shell');
    await expect(shell).toBeVisible();
    const original = await shell.evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.addStyleTag({
        content:
            '.theme-default .aur-default-shell { --theme-background: rgb(11, 22, 33); } .theme-corporate .aur-default-shell { --theme-background: rgb(22, 33, 44); }',
    });
    await expect(shell).toHaveCSS('background-color', 'rgb(11, 22, 33)');
    expect(original).not.toBe('rgb(11, 22, 33)');
    const input = page.getByRole('textbox', { name: 'Application-owned draft', exact: true });
    await input.fill('Consumer draft ñ');
    const retained = await retain(page, input, ['package-values', 'package-intent']);
    await page.evaluate(() => {
        window.themeBaseNodes = [...document.querySelector('qa-testbed').querySelectorAll('*')];
    });
    await activate(page, 'corporate');
    await expect(shell).toHaveCSS('background-color', 'rgb(22, 33, 44)');
    const resolution = JSON.parse(await page.getByTestId('package-resolution').textContent());
    expect(resolution.overrides).toEqual([]);
    expect(resolution.artifacts).toHaveLength(14);
    expect(resolution.artifacts.every((item) => item.directFallback)).toBe(true);
    expect(
        await page.evaluate(() => {
            const nodes = [...document.querySelector('qa-testbed').querySelectorAll('*')];
            return (
                nodes.length === window.themeBaseNodes.length &&
                nodes.every((node, i) => node === window.themeBaseNodes[i])
            );
        }),
    ).toBe(true);
    await retained();
    await activate(page, 'default');
    await retained();
    expect(errors).toEqual([]);
});

test('one STRING renderer reaches scalar outlets, plain form fields and query inputs while lossless editing retains its existing boundary', async ({
    page,
}) => {
    const errors = failures(page);
    await page.goto('/default-theme/?i18n=1');
    await page.getByRole('textbox', { name: 'STRING', exact: true }).fill('Scalar exact ñ');
    await activate(page, 'single-string');
    await expect(page.locator('[data-field="STRING"] qa-alternative-field input')).toHaveValue(
        'Scalar exact ñ',
    );
    const resolution = JSON.parse(await page.getByTestId('package-resolution').textContent());
    expect(resolution.overrides).toEqual(['field.STRING']);
    expect(resolution.artifacts.every((item) => item.directFallback)).toBe(true);
    await page.goto('/default-theme/?scenario=form&i18n=1');
    await activate(page, 'single-string');
    await expect(
        page.locator('aur-form-field[data-aur-field="name"] qa-alternative-field'),
    ).toHaveCount(1);
    await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Plain form exact');
    await expect(page.getByTestId('form-values')).toContainText('Plain form exact');
    await page.goto('/default-theme/?scenario=list-ports&i18n=1');
    await activate(page, 'single-string');
    await expect(page.locator('aur-list-grid .query qa-alternative-field')).toHaveCount(4);
    await page.goto('/default-theme/?scenario=grid&i18n=1');
    await activate(page, 'single-integer');
    const cell = page.locator('aur-detail-grid qa-alternative-field input').first();
    await expect(cell).toHaveValue('18446744073709551615');
    await cell.fill('9223372036854775808');
    await expect(page.getByTestId('grid-data')).toContainText('9223372036854775808');
    await page.goto('/default-theme/?scenario=editor&i18n=1');
    const title = page.getByRole('textbox', { name: 'Title', exact: true });
    await title.fill('Lossless draft ñ');
    const retained = await retain(page, title, [
        'editor-snapshot',
        'editor-save',
        'editor-dirty',
        'editor-validity',
        'enum-events',
    ]);
    await activate(page, 'single-string');
    await expect(page.locator('aur-form-field qa-alternative-field')).toHaveCount(0);
    await expect(title).toHaveValue('Lossless draft ñ');
    await retained();
    expect(errors).toEqual([]);
});

test('Navigation and each presentation slot can be replaced without replacing their peers or emitting intents', async ({
    page,
}) => {
    const errors = failures(page);
    await page.goto('/default-theme/?i18n=1');
    await page.evaluate(() => {
        window.themeBaseShell = document.querySelector('aur-default-shell');
        window.themeBasePanel = document.querySelector('aur-default-panel');
    });
    await activate(page, 'navigation-only');
    await expect(page.getByTestId('progressive-navigation')).toHaveCount(1);
    expect(
        await page.evaluate(
            () =>
                window.themeBaseShell === document.querySelector('aur-default-shell') &&
                window.themeBasePanel === document.querySelector('aur-default-panel'),
        ),
    ).toBe(true);
    await expect(page.getByTestId('package-intent')).toHaveText('none');
    await page.getByRole('button', { name: 'Application action', exact: true }).click();
    await expect(page.getByTestId('package-intent')).toHaveText('refresh-view');
    for (const [id, selector] of [
        ['form-only', 'aur-form'],
        ['list-only', 'aur-list-grid'],
        ['detail-only', 'aur-detail-grid'],
    ]) {
        await page.goto('/default-theme/?scenario=grid&i18n=1');
        const input = page.locator('aur-detail-grid input').first();
        const retained = await retain(page, input, ['grid-data', 'grid-event']);
        await activate(page, id);
        await expect(
            page.locator(`${selector} [data-testid="progressive-frame"]`).first(),
        ).toBeVisible();
        const peers = ['aur-form', 'aur-list-grid', 'aur-detail-grid'].filter(
            (item) => item !== selector,
        );
        for (const peer of peers)
            await expect(
                page.locator(`${peer} > aur-form-frame > [data-progressive-frame]`),
            ).toHaveCount(0);
        await retained();
        await activate(page, 'default');
        await retained();
    }
    expect(errors).toEqual([]);
});

test('minimal CSS theme retains session, feedback, validation, focus and exact drafts across theme, language and locale changes', async ({
    page,
}) => {
    const errors = failures(page);
    await page.goto('/default-theme/?scenario=feedback&i18n=1');
    await page
        .locator('aur-feedback-summary')
        .getByRole('button', { name: /local: Keyed cell — Text is shorter/ })
        .click();
    const draft = page.getByRole('textbox', { name: /Editable cell — Row/ });
    await draft.fill('');
    await draft.focus();
    // Empty native inputs clamp the caret to zero; test a separate, nonempty exact draft in the regional scene below.
    const state = await page.getByTestId('feedback-state').textContent();
    const events = await page.getByTestId('feedback-events').textContent();
    const element = await draft.elementHandle();
    await activate(page, 'corporate');
    await expect(draft).toBeFocused();
    expect(await draft.evaluate((node, old) => node === old, element)).toBe(true);
    await expect(page.getByTestId('feedback-state')).toHaveText(state);
    await expect(page.getByTestId('feedback-events')).toHaveText(events);
    await expect(page.locator('aur-feedback-summary')).toContainText(
        'Text is shorter than the declared minimum length.',
    );
    await page.goto('/default-theme/?scenario=regional&i18n=1');
    const exact = page.locator('aur-detail-grid input').first();
    await expect(exact).toHaveValue(exactDecimal);
    const retained = await retain(page, exact, ['regional-state', 'regional-counters']);
    await activate(page, 'corporate');
    await retained();
    await page
        .getByRole('button', { name: 'QA Spanish', exact: true })
        .evaluate((el) => el.click());
    await expect(page.locator('aur-form legend').first()).toHaveText('Campos');
    await retained();
    await page.getByRole('button', { name: 'es-ES', exact: true }).evaluate((el) => el.click());
    const expected = await owner(page, (el) =>
        el.runtimeOwner.formatter.format(el.runtimeOwner.exact, el.runtimeOwner.decimal),
    );
    await expect(page.getByTestId('decimal')).toHaveText(expected);
    await expect(exact).toHaveValue(await localizedDecimal(page));
    await retained();
    await activate(page, 'default');
    await retained();
    expect(errors).toEqual([]);
});
