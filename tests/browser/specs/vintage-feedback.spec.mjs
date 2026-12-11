import { test, expect } from '@playwright/test';

const activate = (page, id) =>
    page.getByRole('button', { name: id, exact: true }).evaluate((node) => node.click());
const style = (locator, property, pseudo = null) =>
    locator.evaluate(
        (node, [name, pseudo]) => getComputedStyle(node, pseudo).getPropertyValue(name),
        [property, pseudo],
    );

test('HAL NR/1 summary keeps its localized messages, live anchor, focus and token overrides', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=feedback&i18n=1');
    const summary = page.locator('aur-feedback-summary');
    const presentation = summary.locator('aur-feedback-summary-presentation');
    const heading = presentation.locator('h2');
    const errors = summary.getByRole('region', { name: 'Errors', exact: true });
    const deferred = summary.getByRole('region', { name: 'Deferred checks', exact: true });
    const status = summary.getByRole('status');
    const action = summary.getByRole('button', { name: /Unknown field failure/ });
    const state = await page.getByTestId('feedback-state').textContent();
    const text = await presentation.textContent();
    const original = await style(heading, 'background-color');
    const statusNode = await status.elementHandle();
    const actionNode = await action.elementHandle();
    await action.focus();
    await activate(page, 'vintage');
    await expect(heading).toHaveCSS('background-color', 'rgb(0, 0, 128)');
    await expect(errors).toHaveCSS('color', 'rgb(128, 0, 0)');
    await expect(deferred).toHaveCSS('color', 'rgb(0, 0, 128)');
    expect(await style(errors.locator('h3'), 'mask-image', '::before')).toContain(
        'data:image/svg+xml',
    );
    expect(await presentation.textContent()).toBe(text);
    expect(await action.evaluate((node, old) => node === old, actionNode)).toBe(true);
    expect(await status.evaluate((node, old) => node === old, statusNode)).toBe(true);
    await expect(action).toBeFocused();
    await expect(status).toHaveCount(1);
    await errors.evaluate((node) => node.style.setProperty('--aur-error-color', 'rgb(31, 63, 95)'));
    await expect(errors).toHaveCSS('color', 'rgb(31, 63, 95)');
    await errors.evaluate((node) => node.style.removeProperty('--aur-error-color'));
    await action.press('Enter');
    await expect(status).toHaveText('No focusable target for this feedback.');
    await expect(status).toHaveAttribute('aria-atomic', 'true');
    await expect(action).toBeFocused();
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(presentation).toHaveCSS('box-shadow', 'none');
    expect(await style(errors.locator('h3'), 'mask-image', '::before')).toBe('none');
    await page.emulateMedia({ forcedColors: 'none' });
    await activate(page, 'default');
    await expect(heading).toHaveCSS('background-color', original);
    await expect(action).toBeFocused();
    expect(await status.evaluate((node, old) => node === old, statusNode)).toBe(true);
    expect(await page.getByTestId('feedback-state').textContent()).toBe(state);
});

test('HAL NR/1 list loading keeps its real status and selection without adding an announcement', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports&i18n=1');
    await activate(page, 'vintage');
    const list = page.locator('aur-list-grid').first();
    const statuses = list.getByRole('status');
    await expect(statuses).toHaveCount(1);
    const selection = await statuses.first().textContent();
    const anchor = await statuses.first().elementHandle();
    await page.getByRole('button', { name: 'Toggle busy', exact: true }).click();
    await expect(list).toHaveAttribute('aria-busy', 'true');
    await expect(statuses).toHaveCount(2);
    const loading = statuses.last().locator('aur-feedback-messages-presentation p');
    await expect(loading).toHaveText('Loading rows.');
    expect(await style(loading, 'mask-image', '::before')).toContain('data:image/svg+xml');
    expect(await style(statuses.first().locator('p'), 'mask-image', '::before')).toBe('none');
    await expect(list.getByRole('checkbox').first()).toBeDisabled();
    await page.getByRole('button', { name: 'Toggle busy', exact: true }).click();
    await expect(statuses).toHaveCount(1);
    expect(await statuses.first().textContent()).toBe(selection);
    expect(await statuses.first().evaluate((node, old) => node === old, anchor)).toBe(true);
    await expect(list.getByRole('checkbox').first()).toBeEnabled();
});

test('HAL NR/1 footer uses existing contributions and scoped native dialog styling leaves its owner in control', async ({
    page,
}) => {
    await page.goto('/default-theme/');
    await page.locator('[data-package-theme="vintage"]').click();
    const shell = page.locator('aur-vintage-shell');
    const footer = shell.locator('.aur-vintage-footer');
    const primary = footer.locator('[aur-shell-footer]');
    const contribution = footer.locator('[aur-theme-region="footer"]');
    await expect(primary).toHaveText('Application-owned footer');
    await expect(contribution).toHaveText('Footer contribution');
    await expect(primary).toHaveCSS('border-top-style', 'solid');
    await expect(contribution).toHaveCSS('box-shadow', /inset/);
    // Synthetic application-owned native dialog, deliberately inside the real installed theme scope.
    await shell.locator('.aur-vintage-content').evaluate((node) => {
        const dialog = document.createElement('dialog');
        dialog.setAttribute('aria-label', 'QA native dialog');
        const heading = document.createElement('h2');
        heading.textContent = 'Confirm changes';
        const close = document.createElement('button');
        close.textContent = 'Dismiss QA dialog';
        close.addEventListener('click', () => dialog.close());
        dialog.append(heading, close);
        node.append(dialog);
        dialog.showModal();
    });
    const dialog = page.getByRole('dialog', { name: 'QA native dialog' });
    await expect(dialog).toHaveCSS('border-radius', '0px');
    await expect(dialog.locator('h2')).toHaveCSS('background-color', 'rgb(0, 0, 128)');
    await expect(dialog.getByRole('button')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(contribution).toHaveCSS('box-shadow', 'none');
});
