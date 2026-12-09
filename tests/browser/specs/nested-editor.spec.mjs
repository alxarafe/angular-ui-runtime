import { presenceAction } from '../presence-helpers.mjs';
import { test, expect } from '@playwright/test';
const p = (name) => ({ kind: 'property', name });
const r = (key) => ({ kind: 'row', key });
const rows = [p('alpha'), p('rows')];
const note = [p('alpha'), p('meta'), p('deep'), p('note')];
const rowNote = [...rows, r('a'), p('profile'), p('deep'), p('note')];
const childValue = [...rows, r('a'), p('profile'), p('children'), r('n'), p('value')];
const read = async (page, id) => JSON.parse(await page.getByTestId(`nested-${id}`).textContent());
const at = (state, path) =>
    path.reduce(
        (node, part) =>
            part.kind === 'property'
                ? node.properties[part.name]
                : node.rows.find((row) => row.key === part.key).value,
        state.current,
    );
const control = (page, name) => page.getByRole('textbox', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function reveal(page, name, focused = true) {
    const before = (await read(page, 'reveal')).sequence;
    await button(page, name).click();
    await expect.poll(() => read(page, 'reveal')).toEqual({ sequence: before + 1, focused });
}
async function edit(page, name, path, text, channel) {
    const before = await read(page, 'events');
    const target = control(page, name);
    // Chromium can split a multiline Unicode fill into several native input events.
    // Count those events independently and require exactly one intent for each.
    await target.evaluate((el) => {
        if (el.hasAttribute('data-native-inputs')) return;
        el.setAttribute('data-native-inputs', '0');
        el.addEventListener('input', () =>
            el.setAttribute(
                'data-native-inputs',
                String(Number(el.getAttribute('data-native-inputs')) + 1),
            ),
        );
    });
    const nativeBefore = Number(await target.getAttribute('data-native-inputs'));
    await target.fill(text);
    await expect
        .poll(async () => at(await read(page, 'state'), path).input)
        .toEqual({ kind: 'raw', text });
    const inputs = Number(await target.getAttribute('data-native-inputs')) - nativeBefore;
    expect(inputs).toBeGreaterThan(0);
    expect((await read(page, 'events'))[channel]).toBe(before[channel] + inputs);
    const after = await read(page, 'events');
    expect(after.legacy).toBe(0);
    expect(after[channel === 'fields' ? 'cells' : 'fields']).toBe(
        before[channel === 'fields' ? 'cells' : 'fields'],
    );
    expect(after.last.path).toEqual(path);
    expect(after.last.input).toEqual({ kind: 'raw', text });
    expect(at(await read(page, 'state'), path).input).toEqual({ kind: 'raw', text });
}
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
    const failures = [];
    errors.set(page, failures);
    page.on('pageerror', (error) => failures.push(error.message));
    page.on('console', (message) => {
        if (message.type() === 'error') failures.push(message.text());
    });
    await page.goto('/default-theme/?scenario=nested-editor');
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));
test('explicit nested leaves and collections preserve inputs, feedback navigation, help and event channels', async ({
    page,
}) => {
    const initial = await read(page, 'state');
    expect(initial.dirty).toBe(false);
    expect(
        await page
            .locator('[data-aur-field]:visible')
            .evaluateAll((fields) => fields.map((field) => field.getAttribute('data-aur-field'))),
    ).toEqual(['betaNote', 'note', 'amount']);
    await button(page, 'Toggle nested error delay').click();
    const summary = page.getByRole('region', { name: 'Document feedback', exact: true });
    await summary
        .getByRole('button', { name: /local: Child value/ })
        .first()
        .click();
    const child = control(page, 'Child value — Row n');
    await expect(child).toBeFocused();
    await expect(child).toHaveAttribute('aria-invalid', 'true');
    expect(
        await child.evaluate((el) =>
            el
                .getAttribute('aria-describedby')
                .split(' ')
                .every((id) => !!document.getElementById(id)),
        ),
    ).toBe(true);
    expect(await read(page, 'events')).toMatchObject({ fields: 0, cells: 0, legacy: 0 });
    expect(await read(page, 'state')).toEqual(initial);
    await expect(page.locator('[data-aur-field="value"]')).toHaveAttribute(
        'data-aur-interaction',
        'untouched',
    );
    await button(page, 'Outside nested target').click();
    await expect(page.locator('[data-aur-field="value"]')).toHaveAttribute(
        'data-aur-interaction',
        'touched',
    );
    expect(await read(page, 'state')).toEqual(initial);
    await edit(page, 'Child value — Row n', childValue, ' child\n e\u0301 é ', 'cells');
    await reveal(page, 'Reveal root note');
    await edit(page, 'Root nested note', note, ' root\n draft ', 'fields');
    for (const [action, input] of [
        ['Unset', { kind: 'absent' }],
        ['Set null', { kind: 'value', value: null }],
        ['Set empty text', { kind: 'value', value: '' }],
    ]) {
        const before = (await read(page, 'events')).fields;
        await (await presenceAction(page, `${action} Root nested note`)).click();
        await expect.poll(async () => (await read(page, 'events')).fields).toBe(before + 1);
        expect(at(await read(page, 'state'), note).input).toEqual(input);
    }
    await edit(page, 'Root nested note', note, ' corrected\n root ', 'fields');
    const amount = [p('alpha'), p('meta'), p('deep'), p('amount')];
    await edit(page, 'Deep exact amount', amount, '1e-', 'fields');
    await expect(control(page, 'Deep exact amount')).toHaveAttribute('aria-invalid', 'true');
    await summary
        .getByRole('button', { name: /local: Deep exact amount/ })
        .first()
        .click();
    await expect(control(page, 'Deep exact amount')).toBeFocused();
    await edit(page, 'Deep exact amount', amount, '18446744073709551615', 'fields');
    await reveal(page, 'Reveal keyed object note');
    await edit(page, 'Keyed object note', rowNote, ' keyed\n draft ', 'fields');
    await reveal(page, 'Reveal independent note');
    await edit(
        page,
        'Independent nested note',
        [p('beta'), p('record'), p('note')],
        'independent',
        'fields',
    );
    expect((await read(page, 'events')).legacy).toBe(0);
});
test('keyed object controls retain DOM, focus and drafts through reorder and all themes; stale paths fail safely', async ({
    page,
}) => {
    await reveal(page, 'Reveal keyed object note');
    await edit(page, 'Keyed object note', rowNote, ' retained\n draft ', 'fields');
    const leaf = control(page, 'Keyed object note');
    const retained = await leaf.elementHandle();
    await button(page, 'Reorder parent rows').click();
    await expect
        .poll(async () => at(await read(page, 'state'), rows).rows.map((row) => row.key))
        .toEqual(['b', 'a']);
    expect(await leaf.evaluate((el, previous) => el === previous, retained)).toBe(true);
    await leaf.focus();
    const state = await read(page, 'state'),
        events = await read(page, 'events'),
        view = await read(page, 'view');
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        await button(page, theme).evaluate((el) => el.click());
        await expect(page.locator('qa-testbed')).toHaveClass('theme-' + theme);
        await expect(leaf).toBeFocused();
        expect(await leaf.evaluate((el, previous) => el === previous, retained)).toBe(true);
        await expect(leaf).toHaveValue(' retained\n draft ');
        expect(await read(page, 'state')).toEqual(state);
        expect(await read(page, 'events')).toEqual(events);
        expect(await read(page, 'view')).toEqual(view);
    }
    await button(page, 'Remove parent row a').click();
    await expect(leaf).toHaveCount(0);
    expect(await retained.evaluate((el) => el.isConnected)).toBe(false);
    const removed = await read(page, 'state');
    for (const name of [
        'Reveal keyed object note',
        'Reveal child value',
        'Reveal unknown nested field',
        'Reveal excluded nested field',
        'Reveal excluded nested collection',
        'Reveal disabled nested field',
    ]) {
        await reveal(page, name, false);
        await expect(button(page, name)).toBeFocused();
        expect(await read(page, 'state')).toEqual(removed);
        expect(await read(page, 'events')).toEqual(events);
    }
    expect(at(removed, rows).rows.map((row) => row.key)).toEqual(['b']);
    expect(at(removed, [p('beta'), p('rows')]).rows.map((row) => row.key)).toEqual(['z']);
});
test('nested restrictions, submission locks, server feedback and discard preserve session ownership', async ({
    page,
}) => {
    await page.getByRole('tab', { name: 'Restrictions', exact: true }).click();
    await expect(control(page, 'Readonly nested note')).toHaveJSProperty('readOnly', true);
    await expect(control(page, 'Disabled nested note')).toBeDisabled();
    const initial = await read(page, 'state');
    await control(page, 'Readonly nested note').evaluate((el) => {
        const original = el.value;
        el.value = 'synthetic';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.value = original;
    });
    expect(await read(page, 'state')).toEqual(initial);
    expect(await read(page, 'events')).toMatchObject({ fields: 0, cells: 0, legacy: 0 });
    await button(page, 'Submit nested document').click();
    await expect(page.getByTestId('nested-save')).toHaveText('blocked');
    expect((await read(page, 'state')).dirty).toBe(false);
    await reveal(page, 'Reveal child value');
    await edit(page, 'Child value — Row n', childValue, ' accepted\n child ', 'cells');
    await reveal(page, 'Reveal keyed object note');
    await edit(page, 'Keyed object note', rowNote, 'accepted keyed', 'fields');
    const dirty = await read(page, 'state');
    await button(page, 'Cancel nested discard').click();
    await expect(page.getByTestId('nested-save')).toHaveText('cancelled');
    expect(await read(page, 'state')).toEqual(dirty);
    await button(page, 'Submit nested document').click();
    await expect(page.getByTestId('nested-save')).toHaveText('ready');
    await expect(control(page, 'Keyed object note')).toBeDisabled();
    await button(page, 'Reject nested save').click();
    await expect(
        page
            .locator('[data-aur-field="rowNote"]')
            .getByText('server: Nested keyed rejection', { exact: true }),
    ).toBeVisible();
    await page
        .getByRole('region', { name: 'Document feedback', exact: true })
        .getByRole('button', { name: /server: Keyed object note/ })
        .click();
    await expect(control(page, 'Keyed object note')).toBeFocused();
    expect(await read(page, 'state')).toEqual(dirty);
    await button(page, 'Submit nested document').click();
    await expect(page.getByTestId('nested-save')).toHaveText('ready');
    await button(page, 'Accept nested save').click();
    await expect.poll(async () => (await read(page, 'state')).dirty).toBe(false);
    expect(at(await read(page, 'state'), childValue).input).toEqual({
        kind: 'value',
        value: ' accepted\n child ',
    });
    await edit(page, 'Keyed object note', rowNote, 'later', 'fields');
    await button(page, 'Confirm nested discard').click();
    await expect(page.getByTestId('nested-save')).toHaveText('allowed');
    await expect.poll(async () => (await read(page, 'state')).dirty).toBe(false);
    expect(at(await read(page, 'state'), rowNote).input).toEqual({
        kind: 'value',
        value: 'accepted keyed',
    });
    expect((await read(page, 'events')).legacy).toBe(0);
});
