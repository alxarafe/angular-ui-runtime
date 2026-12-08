import { test, expect } from '@playwright/test';

const scopes = ['field-help', 'empty-form', 'empty-tab', 'empty-section', 'empty-group'];
const whole = 'whole-conformance-external';
const english = {
    'empty-form': 'No fields in this form.',
    'empty-tab': 'No fields in this tab.',
    'empty-section': 'No fields in this section.',
    'empty-group': 'No fields in this group.',
};
const spanish = {
    'empty-form': 'No hay campos en este formulario.',
    'empty-tab': 'No hay campos en esta pestaña.',
    'empty-section': 'No hay campos en esta sección.',
    'empty-group': 'No hay campos en este grupo.',
};
const read = async (page, id) => JSON.parse(await page.getByTestId(id).textContent());
const same = async (locator, handle) =>
    expect(await locator.evaluate((node, old) => node === old, handle)).toBe(true);
const click = (owner, name) =>
    owner.getByRole('button', { name, exact: true }).evaluate((node) => node.click());

for (const provider of ['advanced', 'facade']) {
    test(`${provider}: passive form text replaces all five leaves without owning their semantics`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            '/default-theme/?scenario=whole-theme-conformance&aggregate-feedback=1&summary-probes=1&form-text-probes=1' +
                (provider === 'facade' ? '&facade=1' : ''),
        );
        await expect(page.getByTestId('whole-resolution')).toContainText(whole);
        const probe = page.getByTestId('form-text-probe');
        const field = probe.locator('#g2-help-field');
        const help = probe.locator('#g2-help-field-help');
        const leaf = (scope) => probe.locator(`[data-text-scope="${scope}"]`);
        await expect(field).toHaveValue('exact draft ñ');
        await expect(field).toHaveAccessibleDescription('Literal help ñ');
        await expect(help).toHaveCount(1);
        for (const scope of scopes) await expect(leaf(scope)).toHaveCount(1);
        await click(probe, 'Text English');
        for (const [scope, text] of Object.entries(english))
            await expect(leaf(scope)).toHaveText(text);
        const owner = await help.elementHandle();
        const retained = await field.elementHandle();
        const textNode = await leaf('field-help').elementHandle();
        await field.focus();
        await field.evaluate((node) => {
            node.value = 'lossless draft ñ';
            node.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await expect
            .poll(() => read(page, 'form-text-input'))
            .toEqual({ kind: 'raw', text: 'lossless draft ñ' });
        const events = await read(page, 'form-text-events');
        expect(events).toHaveLength(1);
        await click(probe, 'Update help');
        await expect(field).toHaveAccessibleDescription('Updated literal ñ');
        await same(help, owner);
        await same(leaf('field-help'), textNode);
        await click(probe, 'Text Spanish');
        for (const [scope, text] of Object.entries(spanish))
            await expect(leaf(scope)).toHaveText(text);
        await expect(field).toHaveAccessibleDescription('Updated literal ñ');
        await same(field, retained);
        await expect(field).toBeFocused();
        const translated = { ...spanish, 'field-help': 'Updated literal ñ' };
        await click(page, 'whole-fallback-components');
        await expect
            .poll(async () => (await read(page, 'whole-fallback-resolution')).components?.formText)
            .toBe('default');
        await expect(probe.locator('qa-conformance-form-text')).toHaveCount(0);
        await expect(probe.locator('aur-form-text-presentation')).toHaveCount(5);
        for (const text of Object.values(translated))
            await expect(
                probe.locator('aur-form-text-presentation').filter({ hasText: text }),
            ).toHaveCount(1);
        await expect(help).toHaveText('Updated literal ñ');
        await expect(field).toHaveAccessibleDescription('Updated literal ñ');
        await same(help, owner);
        await same(field, retained);
        await expect(field).toBeFocused();
        await click(page, 'Whole external theme');
        await expect
            .poll(async () => (await read(page, 'whole-fallback-resolution')).components?.formText)
            .toBe('external');
        for (const scope of scopes) await expect(leaf(scope)).toHaveText(translated[scope]);
        await same(help, owner);
        await same(field, retained);
        await expect(field).toBeFocused();
        await expect(field).toHaveValue('lossless draft ñ');
        await click(probe, 'Remove help');
        await expect(help).toHaveCount(0);
        await expect(field).not.toHaveAccessibleDescription('Updated literal ñ');
        expect((await field.getAttribute('aria-describedby')) ?? '').not.toContain(
            'g2-help-field-help',
        );
        await expect.poll(() => read(page, 'form-text-events')).toEqual(events);
        await expect
            .poll(() => read(page, 'form-text-input'))
            .toEqual({ kind: 'raw', text: 'lossless draft ñ' });
        // Empty tab text is retained but its visibility remains a host decision.
        await expect(leaf('empty-tab')).toBeHidden();
        await probe.getByRole('tab', { name: 'Text empty tab', exact: true }).click();
        await expect(leaf('empty-tab')).toBeVisible();
        await expect(leaf('empty-section')).toBeHidden();
        await expect(leaf('empty-group')).toBeHidden();
        await expect(leaf('empty-form')).toBeVisible();
        expect(errors).toEqual([]);
    });
}
