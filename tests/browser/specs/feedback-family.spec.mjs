import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

for (const mode of ['advanced', 'facade']) {
    test(`${mode}: passive feedback and text share one mount without replacing semantic owners`, async ({
        page,
    }, info) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=feedback-family${mode === 'facade' ? '&facade' : ''}`,
        );
        const root = page.getByTestId('feedback-family');
        const editor = root.getByRole('textbox', { name: 'Retained editor' });
        const field = root.getByTestId('field');
        const status = root.getByTestId('list-loading');
        const summary = root.getByTestId('summary');
        const reveal = summary.getByRole('button', { name: 'Reveal error' });
        const presence = root.getByTestId('presence').locator('summary');
        const local = root.getByTestId('local-status');
        const future = root.getByTestId('future');
        const help = root.getByTestId('help');
        const localHelp = root.getByTestId('local-help');
        const empty = root.getByTestId('empty-message');
        const scopes = [
            'field',
            'row',
            'collection',
            'list-selection',
            'list-loading',
            'control-fallback',
            'summary-status',
        ];
        const choose = (id) => page.getByTestId(id).evaluate((node) => node.click());
        const sameNode = async (locator, handle) =>
            expect(await locator.evaluate((node, previous) => node === previous, handle)).toBe(
                true,
            );
        await expect(local.locator('qa-exact-feedback-face')).toHaveText('Local loading');
        await expect(root.locator('qa-feedback-face, qa-loading-face, qa-text-face')).toHaveCount(
            0,
        );
        await expect(root.getByRole('status')).toHaveCount(9);
        await expect(editor).toHaveAttribute('aria-describedby', 'field-notice');
        const owned = [
            editor,
            field,
            field.locator('p'),
            status,
            status.locator('p'),
            summary.locator('h2'),
            reveal,
            presence,
        ];
        const originals = await Promise.all(owned.map((locator) => locator.elementHandle()));
        await editor.fill('Still owned');
        await editor.focus();
        await choose('text-theme');
        await expect(page.locator('aur-theme-scope')).toHaveAttribute('data-theme', 'text-family');
        for (const scope of scopes)
            await expect(root.getByTestId(scope).locator('qa-text-face')).toHaveText(
                `${scope} notice`,
            );
        await expect(presence.locator('qa-text-face')).toHaveText('Present');
        await expect(future.locator('qa-text-face')).toHaveText('Future status');
        await expect(reveal.locator('qa-text-face')).toHaveCount(0);
        await expect(local.locator('qa-exact-feedback-face')).toHaveText('Local loading');
        await expect(localHelp.locator('qa-text-face')).toHaveText('Local help');
        await expect(editor).toBeFocused();
        await choose('feedback-theme');
        await expect(page.locator('aur-theme-scope')).toHaveAttribute(
            'data-theme',
            'feedback-family',
        );
        for (const scope of scopes) {
            const face = scope === 'list-loading' ? 'qa-loading-face' : 'qa-feedback-face';
            await expect(root.getByTestId(scope).locator(face)).toHaveText(`${scope} notice`);
        }
        await expect(summary.locator('h2 qa-feedback-face')).toHaveText('Validation');
        await expect(summary.locator('h3 qa-feedback-face')).toHaveCount(2);
        await expect(summary.locator('li span qa-feedback-face')).toHaveText('Invalid value');
        await expect(summary.locator('p qa-feedback-face')).toHaveText('No deferred checks');
        await expect(reveal.locator('qa-text-face')).toHaveText('Reveal error');
        await expect(presence.locator('qa-exact-feedback-face')).toHaveText('Present');
        await expect(help.locator('qa-text-face')).toHaveText('Field help');
        await expect(localHelp.locator('qa-text-face')).toHaveText('Local help');
        await expect(local.locator('qa-exact-feedback-face')).toHaveText('Local loading');
        await expect(future.locator('qa-feedback-face')).toHaveText('Future status');
        await expect(root.getByTestId('unowned').locator('*')).toHaveCount(0);
        await expect(empty.locator('p')).toBeEmpty();
        await expect(empty.locator('p *')).toHaveCount(0);
        await expect(editor).toBeFocused();
        await expect(editor).toHaveValue('Still owned');
        await choose('update-message');
        await expect(field.locator('qa-feedback-face')).toHaveText('field updated');
        await expect(status.locator('qa-loading-face')).toHaveText('list-loading updated');
        for (const [i, locator] of owned.entries()) await sameNode(locator, originals[i]);
        await expect(root.getByRole('status')).toHaveCount(9);
        await reveal.click();
        await expect(page.getByTestId('events')).toHaveText('item-1');
        await expect(reveal).toBeFocused();
        await choose('default-theme');
        await expect(root.locator('qa-feedback-face, qa-loading-face, qa-text-face')).toHaveCount(
            0,
        );
        await expect(reveal).toBeFocused();
        for (const [i, locator] of owned.entries()) await sameNode(locator, originals[i]);
        await expect(field.locator('p')).toHaveText('field updated');
        await expect(local.locator('qa-exact-feedback-face')).toHaveText('Local loading');
        await expect(editor).toHaveValue('Still owned');
        await choose('feedback-theme');
        await expect(future.locator('qa-feedback-face')).toHaveText('Future status');
        await expect(page.getByTestId('events')).toHaveText('item-1');
        await expect
            .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
            .toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
        const directory = `/artifacts/testbed/feedback-family/${info.project.name}`;
        mkdirSync(directory, { recursive: true });
        await page.mouse.move(0, 0);
        await root.screenshot({ path: `${directory}/${mode}.png`, animations: 'disabled' });
        expect(errors).toEqual([]);
    });
}
