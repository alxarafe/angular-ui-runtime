import { test, expect } from '@playwright/test';

const activate = (page, id) =>
    page.getByRole('button', { name: id, exact: true }).evaluate((el) => el.click());
const external = (region) => region.locator('qa-feedback-messages');
const feedbackRegion = (control) =>
    control.locator('xpath=ancestor::aur-form-field[1]').locator('[aria-live="polite"]');
const externalTheme = 'feedback-messages-external';

async function checkReference(control, region) {
    await expect(region).toHaveCount(1);
    await expect(region).toHaveAttribute('aria-live', 'polite');
    const id = await region.getAttribute('id');
    expect(id).toBeTruthy();
    await expect
        .poll(async () =>
            (await control.getAttribute('aria-describedby'))?.split(/\s+/).includes(id),
        )
        .toBe(true);
    const refs = (await control.getAttribute('aria-describedby'))?.split(/\s+/) ?? [];
    expect(refs.filter((ref) => ref === id)).toEqual([id]);
    expect(
        await region.evaluate(
            (el) =>
                [...document.querySelectorAll('[id]')].filter((node) => node.id === el.id).length,
        ),
    ).toBe(1);
    expect(
        await control.evaluate((el) =>
            el
                .getAttribute('aria-describedby')
                .split(/\s+/)
                .every((ref) => document.getElementById(ref)),
        ),
    ).toBe(true);
}

const snapshot = async (page, prefix) => [
    await page.getByTestId(prefix + '-state').textContent(),
    await page.getByTestId(prefix + '-events').textContent(),
];

async function replaceFeedback(page, control, region, text, prefix) {
    await expect(region).toContainText(text);
    await checkReference(control, region);
    await control.focus();
    const node = await control.elementHandle();
    const anchor = await region.elementHandle();
    const before = await snapshot(page, prefix);
    for (const theme of [externalTheme, 'default', externalTheme]) {
        await activate(page, theme);
        await expect(external(region)).toHaveCount(theme === externalTheme ? 1 : 0);
        await expect(region).toContainText(text);
        await checkReference(control, region);
        await expect(control).toBeFocused();
        expect(await control.evaluate((el, old) => el === old, node)).toBe(true);
        expect(await region.evaluate((el, old) => el === old, anchor)).toBe(true);
        expect(await snapshot(page, prefix)).toEqual(before);
    }
}

test('external field and cell feedback retains accessible anchors, editor focus and document state', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=feedback&facade=1');
    const summary = page.getByRole('region', { name: 'Document feedback', exact: true });
    await summary.getByRole('button', { name: /Hidden.*Text is shorter/ }).click();
    const hidden = page.getByRole('textbox', { name: 'Hidden error', exact: true });
    await expect(hidden).toBeFocused();
    const text = 'Text is shorter than the declared minimum length.';
    await replaceFeedback(page, hidden, feedbackRegion(hidden), text, 'feedback');
    await expect(external(feedbackRegion(hidden)).locator('[data-source="local"]')).toContainText(
        text,
    );
    await activate(page, 'default');
    await summary.getByRole('button', { name: /Cell failure one/ }).click();
    const cell = page.getByRole('textbox', { name: /^Editable cell/ });
    await expect(cell).toBeFocused();
    await replaceFeedback(page, cell, feedbackRegion(cell), text, 'feedback');
    // Aggregate scopes are now connected independently of the cell presentation.
    for (const scope of ['collection', 'row']) {
        const aggregate = page.locator(
            `aur-detail-grid qa-feedback-messages [data-scope="${scope}"]`,
        );
        await expect(aggregate).toHaveCount(1);
        await expect(aggregate.locator('[data-source="local"]')).toContainText(text);
    }
});

test('standalone and form selectors share passive feedback without duplicating live regions', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=selector&i18n=1&facade=1');
    const ordinary = page.getByRole('combobox', { name: 'Ordinary choice', exact: true });
    const region = page.locator('#ordinary-choice-feedback');
    await expect(region).toHaveCount(0);
    await activate(page, 'Legacy selector feedback');
    await replaceFeedback(page, ordinary, region, 'Literal <b>guidance</b>', 'selector');
    await expect(external(region).locator('b')).toHaveCount(0);
    await expect(external(region).locator('[data-source]')).toHaveCount(0);
    await activate(page, 'Semantic selector feedback');
    await expect(region).toContainText('Authoritative check pending.');
    await expect(region).not.toContainText('Literal');
    await expect(external(region).locator('[data-source="deferred"]')).toHaveCount(1);
    await ordinary.focus();
    const before = await snapshot(page, 'selector');
    const anchor = await region.elementHandle();
    const editor = await ordinary.elementHandle();
    await activate(page, 'QA Spanish');
    await expect(region).toContainText('Comprobación del servidor pendiente.');
    await expect(ordinary).toBeFocused();
    expect(await ordinary.evaluate((el, old) => el === old, editor)).toBe(true);
    expect(await region.evaluate((el, old) => el === old, anchor)).toBe(true);
    expect(await snapshot(page, 'selector')).toEqual(before);
    await activate(page, 'QA English');
    await activate(page, 'Empty semantic feedback');
    await expect(region).toHaveCount(0);
    expect((await ordinary.getAttribute('aria-describedby')) ?? '').not.toContain(
        'ordinary-choice-feedback',
    );

    const header = page.getByRole('combobox', { name: 'Header choice', exact: true });
    await header.selectOption({ value: '' });
    await checkReference(header, feedbackRegion(header));
    await expect(external(feedbackRegion(header))).toContainText(
        'Text is shorter than the declared minimum length.',
    );
    const cell = page.getByRole('combobox', { name: 'Row choice — Row a /?#', exact: true });
    await cell.selectOption({ value: '' });
    await checkReference(cell, feedbackRegion(cell));
    await expect(external(feedbackRegion(cell))).toContainText(
        'Text is shorter than the declared minimum length.',
    );
});

test('query-only scalar guidance uses the same port and retains the query editor and state', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports&facade=1');
    const control = page.getByRole('textbox', { name: /^Filter text/ });
    const group = control.locator('xpath=ancestor::aur-form-field[1]');
    const region = feedbackRegion(control);
    await expect(region).toContainText('Application supplied filter guidance.');
    await checkReference(group, region);
    await control.focus();
    const input = await control.elementHandle();
    const anchor = await region.elementHandle();
    const before = await snapshot(page, 'list');
    for (const theme of [externalTheme, 'default', externalTheme]) {
        await activate(page, theme);
        await expect(external(region)).toHaveCount(theme === externalTheme ? 1 : 0);
        await checkReference(group, region);
        await expect(region).toContainText('Application supplied filter guidance.');
        await expect(control).toBeFocused();
        expect(await control.evaluate((el, old) => el === old, input)).toBe(true);
        expect(await region.evaluate((el, old) => el === old, anchor)).toBe(true);
        expect(await snapshot(page, 'list')).toEqual(before);
    }
});
