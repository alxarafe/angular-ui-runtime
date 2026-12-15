import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const common = 'qa-common-action-face';
const typed = 'qa-type-action-face';
const instance = 'qa-instance-action-face';
const all = `${common},${typed},${instance}`;

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: one action face specializes native triggers without taking their admission or focus`, async ({
        page,
    }, info) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=action-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const root = page.getByTestId('action-family');
        const byName = (name) => root.getByRole('button', { name, exact: true });
        const select = (name) =>
            page.getByRole('button', { name, exact: true }).evaluate((node) => node.click());
        const save = byName('Save order');
        const preview = byName('Preview order');
        const detail = byName('Add detail');
        const apply = byName('Apply query');
        const next = byName('Next page');
        const previous = byName('Previous page');
        const row = byName('Select one');
        const feedback = byName('Reveal error');
        const section = byName('Expand section');
        const presence = byName('Clear field');
        const choice = root
            .getByTestId('choice-actions')
            .locator('button[data-aur-editor-role="next"]');
        const future = byName('Future action');
        const local = byName('Local action');
        const requests = [
            save,
            preview,
            detail,
            apply,
            next,
            row,
            feedback,
            section,
            presence,
            choice,
            future,
        ];
        await expect(root.locator(all)).toHaveCount(1);
        await expect(local.locator(instance)).toHaveCount(1);
        await expect(previous).toBeDisabled();
        const before = await Promise.all(requests.map((button) => button.elementHandle()));
        await save.focus();
        await select('Action family');
        await expect(save.locator(instance)).toHaveCount(1);
        await expect(detail.locator(typed)).toHaveCount(1);
        for (const button of [
            preview,
            apply,
            next,
            previous,
            row,
            feedback,
            section,
            presence,
            choice,
            future,
        ])
            await expect(button.locator(common)).toHaveCount(1);
        await expect(root.locator(common)).toHaveCount(12);
        await expect(root.locator(typed)).toHaveCount(1);
        await expect(root.locator(instance)).toHaveCount(2);
        await expect(root.locator('button button, button a, button input')).toHaveCount(0);
        await expect(save).toBeFocused();
        for (const [index, button] of requests.entries())
            expect(await button.evaluate((node, old) => node === old, before[index])).toBe(true);
        await save.press('Space');
        // A click originating in the custom face must still follow the native owner's channel.
        await preview.locator(`${common} span`).click();
        for (const button of [
            detail,
            apply,
            next,
            row,
            feedback,
            section,
            presence,
            choice,
            future,
        ])
            await button.click();
        const expected =
            'form:save|form:preview|detail:add|query:apply|pagination:next|row:one|feedback:item-0|section:toggle|presence:unset|choice:next|future';
        await expect(page.getByTestId('action-events')).toHaveText(expected);
        // Accumulating the complete trace must not widen the document on mobile.
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        document.documentElement.scrollWidth - document.documentElement.clientWidth,
                ),
            )
            .toBeLessThanOrEqual(1);
        await expect(section).toHaveAttribute('aria-expanded', 'false');
        await select('Toggle blocked');
        for (const button of [
            save,
            preview,
            detail,
            apply,
            next,
            previous,
            row,
            presence,
            choice,
            future,
        ]) {
            await expect(button).toBeDisabled();
            await button.evaluate((node) => node.click());
        }
        await expect(feedback).toHaveAttribute('aria-disabled', 'true');
        await feedback.evaluate((node) => node.click());
        await section.evaluate((node) => node.click());
        await expect(page.getByTestId('action-events')).toHaveText(expected);
        await select('Toggle blocked');
        await save.focus();
        await select('Default theme');
        await expect(root.locator(all)).toHaveCount(1);
        await expect(local.locator(instance)).toHaveCount(1);
        await expect(save).toBeFocused();
        for (const [index, button] of requests.entries())
            expect(await button.evaluate((node, old) => node === old, before[index])).toBe(true);
        await select('Action family');
        await expect(root.locator(all)).toHaveCount(15);
        await page.mouse.move(0, 0);
        await save.evaluate((node) => node.blur());
        const directory = `/artifacts/testbed/action-family/${info.project.name}`;
        mkdirSync(directory, { recursive: true });
        await root.screenshot({ path: `${directory}/${mode}.png`, animations: 'disabled' });
        expect(errors).toEqual([]);
    });
}
