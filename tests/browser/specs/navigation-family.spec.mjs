import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
const face = (control, kind) => control.locator(`qa-navigation-${kind}-face`);
for (const mode of ['advanced', 'facade']) {
    for (const id of themes) {
        test(`${mode}: ${id} navigation captions inherit the action family without replacing native triggers`, async ({
            page,
        }, info) => {
            const errors = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await page.goto(
                `/default-theme/?scenario=navigation-family${mode === 'facade' ? '&facade' : ''}`,
            );
            const root = page.getByTestId('navigation-family');
            const choose = (theme) =>
                page.getByTestId(`theme-${theme}`).evaluate((node) => node.click());
            await choose(id);
            await expect(page.locator('aur-theme-scope')).toHaveAttribute('data-theme', id);
            const menu = root.locator('[data-aur-menu="navigation-menu"]');
            const item = (id, role = 'activation') =>
                menu.locator(`[data-aur-menu-focus="${id}"][data-aur-menu-role="${role}"]`);
            const action = item('action');
            const link = item('link');
            const group = item('group', 'disclosure');
            const blocked = item('blocked');
            const first = root.getByRole('tab', { name: 'First', exact: true });
            const second = root.getByRole('tab', { name: 'Second', exact: true });
            const legacy = root.locator('aur-theme-navigation');
            const legacyAction = legacy.getByRole('button', { name: 'Legacy action', exact: true });
            const legacyLink = legacy.getByRole('link', { name: 'Legacy link', exact: true });
            const neutralToggle = root
                .getByTestId('neutral-overflow')
                .getByRole('button', { name: 'More navigation', exact: true });
            const classicToggle = root
                .getByTestId('classic-overflow')
                .getByRole('button', { name: 'More classic', exact: true });
            const future = root.getByTestId('future-navigation');
            const ordinary = root.getByTestId('ordinary-action');
            const local = root.getByTestId('local-navigation');
            const localOrdinary = root.getByTestId('local-ordinary');
            const controls = [
                action,
                link,
                group,
                blocked,
                first,
                second,
                legacyAction,
                legacyLink,
                neutralToggle,
                classicToggle,
                future,
                ordinary,
            ];
            await expect(action).toBeVisible();
            await expect(blocked).toBeDisabled();
            await expect(
                root.locator('qa-navigation-common-face, qa-navigation-type-face'),
            ).toHaveCount(0);
            await expect(face(local, 'instance')).toHaveCount(1);
            await expect(face(localOrdinary, 'instance')).toHaveCount(0);
            const originals = await Promise.all(controls.map((control) => control.elementHandle()));
            const draft = root.getByRole('textbox', { name: 'Retained draft' });
            await draft.fill('Still owned');
            const draftNode = await draft.elementHandle();
            await action.focus();
            await choose(`navigation-${id}`);
            await expect(page.locator('aur-theme-scope')).toHaveAttribute(
                'data-theme',
                `navigation-${id}`,
            );
            await expect(face(action, 'instance')).toHaveText('Menu action');
            await expect(face(link, 'common')).toHaveText('Menu link');
            await expect(face(group, 'type')).toHaveText('Menu group');
            await expect(face(blocked, 'common')).toHaveText('Blocked action');
            await expect(face(first, 'type')).toHaveText('First');
            await expect(face(second, 'instance')).toHaveText('Second');
            for (const control of [
                legacyAction,
                legacyLink,
                neutralToggle,
                classicToggle,
                future,
                ordinary,
                localOrdinary,
            ])
                await expect(face(control, 'common')).toHaveCount(1);
            await expect(face(local, 'instance')).toHaveCount(1);
            await expect(action).toHaveAccessibleName('Menu action');
            await expect(link).toHaveAccessibleName('Menu link');
            await expect(link).toHaveAttribute('href', '#destination');
            await expect(action).toHaveAttribute('aria-current', 'page');
            await expect(action).toBeFocused();
            for (const [index, control] of controls.entries())
                expect(await control.evaluate((node, old) => node === old, originals[index])).toBe(
                    true,
                );

            // Real native interactions, not forced clicks or calls into private presenters.
            await action.click();
            await expect(page.getByTestId('navigation-menu-intent')).toHaveText('action');
            await blocked.dispatchEvent('click');
            await expect(page.getByTestId('navigation-menu-intent')).toHaveText('action');
            await link.click();
            await expect(page.getByTestId('navigation-menu-intent')).toHaveText('link:link');
            expect(new URL(page.url()).hash).toBe('');
            await group.press('Enter');
            await expect(item('child')).toBeVisible();
            await expect(face(item('child'), 'common')).toHaveText('Nested action');
            await item('child').click();
            await expect(page.getByTestId('navigation-menu-intent')).toHaveText('child');
            await first.focus();
            await page.keyboard.press('ArrowRight');
            await expect(second).toBeFocused();
            await expect(second).toHaveAttribute('aria-selected', 'true');
            await expect(root.locator('#navigation-panel-second')).toBeVisible();
            await page.keyboard.press('ArrowLeft');
            await expect(first).toHaveAttribute('aria-selected', 'true');
            await expect(draft).toHaveValue('Still owned');
            expect(await draft.evaluate((node, old) => node === old, draftNode)).toBe(true);
            await legacyAction.click();
            await expect(page.getByTestId('navigation-legacy-intent')).toHaveText('legacy-action');
            await legacyLink.click();
            await expect(page.getByTestId('navigation-legacy-intent')).toHaveText(
                'link:legacy-link',
            );
            expect(new URL(page.url()).hash).toBe('');
            await neutralToggle.click();
            await expect(neutralToggle).toHaveAttribute('aria-expanded', 'true');
            await root.getByRole('button', { name: 'Close navigation', exact: true }).click();
            await expect(neutralToggle).toHaveAttribute('aria-expanded', 'false');
            await classicToggle.click();
            await expect(classicToggle).toHaveAttribute('aria-expanded', 'true');
            await root.getByRole('button', { name: 'Close classic', exact: true }).click();
            await expect(classicToggle).toHaveAttribute('aria-expanded', 'false');
            await future.click();
            await expect(page.getByTestId('navigation-future-count')).toHaveText('1');
            expect(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            ).toBe(true);
            // Capture the specialized surface and prove withdrawing it retains every native control.
            const directory = `/artifacts/testbed/navigation-family/${info.project.name}/${mode}`;
            mkdirSync(directory, { recursive: true });
            await page.mouse.move(0, 0);
            await future.evaluate((node) => node.blur());
            await root.screenshot({ path: `${directory}/${id}.png`, animations: 'disabled' });
            await action.focus();
            await choose(id);
            await expect(
                root.locator('qa-navigation-common-face, qa-navigation-type-face'),
            ).toHaveCount(0);
            await expect(root.locator('qa-navigation-instance-face')).toHaveCount(1);
            await expect(action).toBeFocused();
            for (const [index, control] of controls.entries())
                expect(await control.evaluate((node, old) => node === old, originals[index])).toBe(
                    true,
                );
            await expect(draft).toHaveValue('Still owned');
            expect(errors).toEqual([]);
        });
    }
}
