import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: optional family frame resolves common, type and instance while retaining owned editors`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=field-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const group = page.getByTestId('family-fields');
        const frame = (name) => group.locator(name);
        const input = page.getByLabel('customer_name', { exact: true });
        const secret = page.getByLabel('Secret', { exact: true });
        const integer = page.getByRole('textbox', { name: 'integer', exact: true });
        const select = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((node) => node.click());
        await expect(input).toHaveValue('initial');
        await expect(frame('qa-family-frame, qa-type-frame, qa-instance-frame')).toHaveCount(0);
        const before = await input.elementHandle();
        const secretBefore = await secret.elementHandle();
        const integerBefore = await integer.elementHandle();
        await integer.fill('0009007199254740993123');
        await expect(page.getByTestId('family-edits')).toHaveText('1');
        await secret.fill('  synthetic-secret  ');
        await input.fill('exact draft');
        await expect(page.getByTestId('family-events')).toHaveText('1');
        await input.evaluate((node) => node.setSelectionRange(2, 5));
        await select('family-frame');
        await expect(frame('qa-family-frame')).toHaveCount(13);
        await expect(input).toBeFocused();
        expect(await input.evaluate((node, previous) => node === previous, before)).toBe(true);
        expect(await input.evaluate((node) => [node.selectionStart, node.selectionEnd])).toEqual([
            2, 5,
        ]);
        await select('Add field');
        await expect(frame('qa-family-frame')).toHaveCount(14);
        await select('specific-frame');
        await expect(
            frame('qa-instance-frame').getByLabel('customer_name', { exact: true }),
        ).toHaveCount(1);
        await expect(frame('qa-type-frame').getByLabel('Secret', { exact: true })).toHaveCount(1);
        await expect(frame('qa-type-frame')).toHaveCount(2);
        await expect(integer).toHaveValue('0009007199254740993123');
        expect(await integer.evaluate((node, previous) => node === previous, integerBefore)).toBe(
            true,
        );
        await expect(frame('qa-family-frame')).toHaveCount(11);
        await expect(input).toHaveValue('exact draft');
        await expect(input).toBeFocused();
        expect(await input.evaluate((node, previous) => node === previous, before)).toBe(true);
        expect(await secret.evaluate((node, previous) => node === previous, secretBefore)).toBe(
            true,
        );
        await secret.focus();
        await select('type-frame');
        await expect(frame('qa-family-frame, qa-instance-frame')).toHaveCount(0);
        await expect(frame('qa-type-frame')).toHaveCount(1);
        await expect(secret).toBeFocused();
        await select('default');
        await expect(frame('qa-family-frame, qa-type-frame, qa-instance-frame')).toHaveCount(0);
        await expect(secret).toBeFocused();
        expect(await secret.evaluate((node, previous) => node === previous, secretBefore)).toBe(
            true,
        );
        expect(await input.evaluate((node, previous) => node === previous, before)).toBe(true);
        await expect(page.getByTestId('family-events')).toHaveText('1');
        await expect(page.getByTestId('family-edits')).toHaveText('1');
        await expect(integer).toHaveValue('0009007199254740993123');
        expect(await integer.evaluate((node, previous) => node === previous, integerBefore)).toBe(
            true,
        );
        await select('Consume');
        await expect(page.getByTestId('secret-result')).toHaveText('exact');
        await expect(secret).toHaveValue('');
        await select('family-frame');
        await select('Toggle read only');
        await expect(input).toHaveJSProperty('readOnly', true);
        expect(errors).toEqual([]);
    });
}

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: local frame overrides inherit without a new theme or a second resolver`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=field-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const local = page.getByTestId('local-fields');
        const outer = page.getByTestId('outer-local-fields');
        const ordinary = page.getByTestId('family-fields');
        const input = local.getByLabel('Local name', { exact: true });
        const secret = local.getByLabel('Local secret', { exact: true });
        await expect(
            local.locator('qa-local-instance-frame').getByLabel('Local name', { exact: true }),
        ).toHaveCount(1);
        await expect(
            local.locator('qa-local-common-frame').getByLabel('Local other', { exact: true }),
        ).toHaveCount(1);
        await expect(
            local.locator('qa-local-type-frame').getByLabel('Local secret', { exact: true }),
        ).toHaveCount(1);
        await expect(
            outer.locator('qa-local-common-frame').getByLabel('Outer secret', { exact: true }),
        ).toHaveCount(1);
        await expect(
            ordinary.locator('qa-local-common-frame,qa-local-instance-frame,qa-local-type-frame'),
        ).toHaveCount(0);
        const node = await input.elementHandle();
        const secretNode = await secret.elementHandle();
        await input.fill('local exact draft');
        await secret.fill('synthetic-secret');
        await input.focus();
        await input.evaluate((element) => element.setSelectionRange(2, 6));
        await page
            .getByRole('button', { name: 'specific-frame', exact: true })
            .evaluate((element) => element.click());
        await expect(ordinary.locator('qa-instance-frame')).toHaveCount(1);
        await expect(local.locator('qa-local-instance-frame')).toHaveCount(1);
        await expect(input).toHaveValue('local exact draft');
        await expect(input).toBeFocused();
        expect(await input.evaluate((element, previous) => element === previous, node)).toBe(true);
        expect(
            await input.evaluate((element) => [element.selectionStart, element.selectionEnd]),
        ).toEqual([2, 6]);
        expect(await secret.evaluate((element, previous) => element === previous, secretNode)).toBe(
            true,
        );
        await expect(secret).toHaveValue('synthetic-secret');
        await page
            .getByRole('button', { name: 'default', exact: true })
            .evaluate((element) => element.click());
        await expect(
            ordinary.locator('qa-family-frame,qa-type-frame,qa-instance-frame'),
        ).toHaveCount(0);
        await expect(local.locator('qa-local-instance-frame')).toHaveCount(1);
        await expect(input).toBeFocused();
        expect(errors).toEqual([]);
    });
}

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: direct field entries resolve one frame and never guess a composite identity`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=field-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const root = page.getByTestId('direct-family-fields');
        const selector = root.getByRole('combobox', { name: 'Direct choice', exact: true });
        const nested = root.getByRole('combobox', { name: 'Nested choice', exact: true });
        const editor = root.getByRole('textbox', { name: 'Direct editor', exact: true });
        const composite = root.getByRole('textbox', { name: 'Composite left', exact: true });
        const allFrames = 'qa-family-frame,qa-type-frame,qa-instance-frame';
        const select = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((node) => node.click());
        await expect(root.locator(allFrames)).toHaveCount(0);
        const nodes = await Promise.all(
            [selector, nested, editor, composite].map((x) => x.elementHandle()),
        );
        await selector.selectOption('9007199254740993');
        await nested.selectOption('9007199254740993');
        await editor.fill('  exact draft  ');
        await editor.evaluate((node) => node.setSelectionRange(2, 7));
        await expect(root.getByTestId('direct-choice-events')).toHaveText('1');
        await expect(root.getByTestId('nested-choice-events')).toHaveText('1');
        await expect(root.getByTestId('direct-editor-events')).toHaveText('1');
        await select('family-frame');
        await expect(root.locator('qa-family-frame')).toHaveCount(4);
        await expect(root.locator('qa-family-frame').locator(allFrames)).toHaveCount(0);
        await expect(editor).toBeFocused();
        expect(await editor.evaluate((node) => [node.selectionStart, node.selectionEnd])).toEqual([
            2, 7,
        ]);
        await selector.focus();
        await select('specific-frame');
        await expect(
            root.locator('qa-type-frame').getByRole('combobox', { name: 'Direct choice' }),
        ).toHaveCount(1);
        await expect(
            root.locator('qa-instance-frame').getByRole('combobox', { name: 'Nested choice' }),
        ).toHaveCount(1);
        await expect(
            root.locator('qa-instance-frame').getByRole('textbox', { name: 'Direct editor' }),
        ).toHaveCount(1);
        await expect(
            root.locator('qa-family-frame').getByRole('textbox', { name: 'Composite left' }),
        ).toHaveCount(1);
        await expect(root.locator('qa-instance-frame')).toHaveCount(2);
        await expect(selector).toBeFocused();
        await expect(selector).toHaveValue('9007199254740993');
        await expect(nested).toHaveValue('9007199254740993');
        await expect(editor).toHaveValue('  exact draft  ');
        await composite.focus();
        await select('Toggle composite identity');
        await expect(
            root.locator('qa-instance-frame').getByRole('textbox', { name: 'Composite left' }),
        ).toHaveCount(1);
        await expect(composite).toBeFocused();
        await expect(root.locator('qa-instance-frame')).toHaveCount(3);
        await select('Toggle composite identity');
        await expect(
            root.locator('qa-family-frame').getByRole('textbox', { name: 'Composite left' }),
        ).toHaveCount(1);
        await select('default');
        await expect(root.locator(allFrames)).toHaveCount(0);
        await expect(composite).toBeFocused();
        for (const [i, locator] of [selector, nested, editor, composite].entries())
            expect(await locator.evaluate((node, previous) => node === previous, nodes[i])).toBe(
                true,
            );
        await expect(root.getByTestId('direct-choice-events')).toHaveText('1');
        await expect(root.getByTestId('nested-choice-events')).toHaveText('1');
        await expect(root.getByTestId('direct-editor-events')).toHaveText('1');
        await root
            .locator('aur-choice-selector')
            .first()
            .getByRole('button', { name: 'Next choices' })
            .click();
        await expect(root.getByTestId('direct-page-events')).toHaveText('1');
        expect(errors).toEqual([]);
    });
}

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: independent projecting slots share configuration and retain panel content`, async ({
        page,
    }, info) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=field-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const panels = page.getByTestId('shared-panel');
        const local = page.getByTestId('local-panel');
        const field = page
            .getByTestId('family-fields')
            .getByLabel('customer_name', { exact: true });
        const draft = panels.getByLabel('Panel draft');
        const select = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((node) => node.click());
        await expect(
            panels.locator('qa-family-frame, qa-type-frame, qa-instance-frame'),
        ).toHaveCount(0);
        await expect(local.locator('qa-type-frame')).toHaveCount(1);
        await expect(local.locator('qa-family-frame')).toHaveCount(0);
        const before = await draft.elementHandle();
        await draft.fill('retained panel draft');
        await draft.evaluate((node) => node.setSelectionRange(2, 8));
        await select('shared-slots');
        await expect(panels.locator('qa-instance-frame').getByLabel('Panel draft')).toHaveCount(1);
        await expect(
            panels.locator('qa-type-frame').getByText('Anonymous panel content'),
        ).toHaveCount(1);
        await expect(
            page
                .getByTestId('family-fields')
                .locator('qa-family-frame')
                .getByLabel('customer_name', { exact: true }),
        ).toHaveCount(1);
        await expect(field).toHaveValue('initial');
        await expect(
            local.locator('qa-type-frame qa-family-frame').getByLabel('Local panel field'),
        ).toHaveCount(1);
        await expect(draft).toBeFocused();
        expect(await draft.evaluate((node, previous) => node === previous, before)).toBe(true);
        const directory = `/artifacts/testbed/family-slots/${info.project.name}`;
        mkdirSync(directory, { recursive: true });
        await panels.screenshot({ path: `${directory}/${mode}-shared.png` });
        await local.screenshot({ path: `${directory}/${mode}-local.png` });
        await select('panel-only');
        await expect(panels.locator('qa-family-frame')).toHaveCount(2);
        await expect(local.locator('qa-type-frame')).toHaveCount(1);
        await expect(local.locator('qa-family-frame')).toHaveCount(0);
        await expect(draft).toBeFocused();
        await select('default');
        await expect(
            panels.locator('qa-family-frame, qa-type-frame, qa-instance-frame'),
        ).toHaveCount(0);
        await expect(draft).toHaveValue('retained panel draft');
        await expect(draft).toBeFocused();
        expect(await draft.evaluate((node, previous) => node === previous, before)).toBe(true);
        expect(await draft.evaluate((node) => [node.selectionStart, node.selectionEnd])).toEqual([
            2, 8,
        ]);
        expect(errors).toEqual([]);
    });
}

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: one surface family specializes forms, grids and panels with retained content`, async ({
        page,
    }, info) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=field-family&surface-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const root = page.getByTestId('surface-family');
        const form = root.getByTestId('surface-form');
        const detail = root.getByTestId('surface-detail');
        const draft = form.getByLabel('Surface draft');
        const cell = detail.getByRole('textbox');
        const select = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((node) => node.click());
        await expect(root.locator('qa-family-frame, qa-type-frame, qa-instance-frame')).toHaveCount(
            0,
        );
        await expect(cell).toHaveValue('Detail content');
        const original = await draft.elementHandle();
        const originalCell = await cell.elementHandle();
        await draft.fill('exact surface draft');
        await draft.evaluate((node) => node.setSelectionRange(2, 8));
        await select('surface-family');
        await expect(form.locator('qa-family-frame')).toHaveCount(1);
        await expect(detail.locator('qa-family-frame')).toHaveCount(1);
        await expect(root.getByTestId('surface-panel').locator('qa-family-frame')).toHaveText(
            'Panel surface content',
        );
        await expect(
            root.getByTestId('surface-list').locator('qa-type-frame').getByText('List content'),
        ).toHaveCount(1);
        await expect(
            root
                .getByTestId('surface-special')
                .locator('qa-instance-frame')
                .getByText('List content'),
        ).toHaveCount(1);
        await expect(root.locator('qa-family-frame, qa-type-frame, qa-instance-frame')).toHaveCount(
            5,
        );
        await expect(page.getByTestId('local-panel').locator('qa-type-frame')).toHaveCount(1);
        await expect(page.getByTestId('local-panel').locator('qa-family-frame')).toHaveCount(0);
        await expect(draft).toBeFocused();
        expect(await draft.evaluate((node, old) => node === old, original)).toBe(true);
        expect(await cell.evaluate((node, old) => node === old, originalCell)).toBe(true);
        const directory = `/artifacts/testbed/surface-family/${info.project.name}`;
        mkdirSync(directory, { recursive: true });
        await root.screenshot({ path: `${directory}/${mode}.png` });
        await select('default');
        await expect(root.locator('qa-family-frame, qa-type-frame, qa-instance-frame')).toHaveCount(
            0,
        );
        await expect(draft).toHaveValue('exact surface draft');
        await expect(draft).toBeFocused();
        expect(await draft.evaluate((node, old) => node === old, original)).toBe(true);
        expect(await draft.evaluate((node) => [node.selectionStart, node.selectionEnd])).toEqual([
            2, 8,
        ]);
        expect(await cell.evaluate((node, old) => node === old, originalCell)).toBe(true);
        await expect(root.getByTestId('surface-events')).toHaveText('1');
        expect(errors).toEqual([]);
    });
}

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: typed editor family inherits independently of retained field frames and secrets`, async ({
        page,
    }, info) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=field-family&editor-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const fields = page.getByTestId('family-fields');
        const direct = page.getByTestId('direct-family-fields');
        const name = fields.getByLabel('customer_name', { exact: true });
        const integer = fields.getByRole('textbox', { name: 'integer', exact: true });
        const password = fields.getByLabel('Secret', { exact: true });
        const composite = direct.getByRole('textbox', { name: 'Composite left', exact: true });
        const local = page.getByTestId('local-editor');
        const select = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((node) => node.click());
        const editors = 'qa-common-editor,qa-type-editor,qa-instance-editor';
        await expect(fields.locator(editors)).toHaveCount(0);
        await expect(local.locator('qa-instance-editor')).toHaveCount(1);
        const secret = await password.elementHandle();
        await integer.fill('0009007199254740993123');
        await password.fill('  synthetic-secret  ');
        await name.fill('exact draft');
        await select('typed-editor-family');
        await expect(fields.locator('qa-family-frame')).toHaveCount(13);
        await expect(fields.locator('qa-common-editor')).toHaveCount(10);
        await expect(
            fields.locator('qa-type-editor').getByLabel('integer', { exact: true }),
        ).toHaveCount(1);
        await expect(
            fields.locator('qa-instance-editor').getByLabel('customer_name', { exact: true }),
        ).toHaveCount(1);
        await expect(fields.locator(editors).locator('input[type=password]')).toHaveCount(0);
        await expect(name).toHaveValue('exact draft');
        await expect(integer).toHaveValue('0009007199254740993123');
        await expect(name).toBeFocused();
        expect(await password.evaluate((node, old) => node === old, secret)).toBe(true);
        await expect(local.locator('qa-instance-editor')).toHaveCount(1);
        await expect(direct.locator('qa-type-editor')).toHaveCount(2);
        await expect(
            direct.locator('qa-common-editor').getByLabel('Composite left', { exact: true }),
        ).toHaveCount(1);
        await select('Toggle composite identity');
        await expect(
            direct.locator('qa-instance-editor').getByLabel('Composite left', { exact: true }),
        ).toHaveCount(1);
        await select('Add field');
        await expect(
            fields.locator('qa-common-editor').getByLabel('new_field', { exact: true }),
        ).toHaveCount(1);
        await expect(page.getByTestId('family-events')).toHaveText('1');
        await expect(page.getByTestId('family-edits')).toHaveText('1');
        const directory = `/artifacts/testbed/typed-editor-family/${info.project.name}`;
        mkdirSync(directory, { recursive: true });
        await fields.screenshot({ path: `${directory}/${mode}.png`, animations: 'disabled' });
        await select('default');
        await expect(fields.locator(editors)).toHaveCount(0);
        await expect(fields.locator('qa-family-frame')).toHaveCount(0);
        await expect(integer).toHaveValue('0009007199254740993123');
        await expect(name).toHaveValue('exact draft');
        await expect(local.locator('qa-instance-editor')).toHaveCount(1);
        expect(await password.evaluate((node, old) => node === old, secret)).toBe(true);
        await select('Consume');
        await expect(page.getByTestId('secret-result')).toHaveText('exact');
        expect(errors).toEqual([]);
    });
}
