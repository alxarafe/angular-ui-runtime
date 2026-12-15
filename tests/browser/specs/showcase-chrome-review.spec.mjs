import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const capture = async (locator, info, name) => {
    const directory = `/artifacts/testbed/showcase-chrome-review/${info.project.name}`;
    mkdirSync(directory, { recursive: true });
    await locator.screenshot({ path: `${directory}/${name}.png`, animations: 'disabled' });
};

test('Cyberpunk projected settings use the available heading and retain application state', async ({
    page,
}, info) => {
    await page.goto('/default-theme/?headingReview=1');
    await page.locator('[data-package-theme="cyberpunk"]').click();
    const heading = page.locator('.aur-cyberpunk-heading');
    const projection = heading.locator(':scope > [aur-shell-heading]');
    const settings = heading.getByTestId('heading-settings');
    const language = settings.getByRole('combobox', { name: 'Application language' });
    const draft = settings.getByRole('textbox', { name: 'Application heading draft' });
    await expect(settings).toBeVisible();
    const geometry = () =>
        projection.evaluate((node) => {
            const parent = node.parentElement;
            const r = node.getBoundingClientRect();
            const p = parent.getBoundingClientRect();
            const css = getComputedStyle(parent);
            const available =
                parent.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
            return {
                contained: r.left >= p.left && r.right <= p.right + 1,
                ratio: r.width / available,
                overflow: node.scrollWidth - node.clientWidth,
            };
        });
    await expect.poll(async () => (await geometry()).contained).toBe(true);
    if (info.project.name === 'desktop') {
        // The old fixed 54% cap fails this independent projected-content probe.
        await expect.poll(async () => (await geometry()).ratio).toBeGreaterThan(0.65);
    } else {
        await expect.poll(async () => (await geometry()).ratio).toBeGreaterThan(0.95);
    }
    await expect.poll(async () => (await geometry()).overflow).toBeLessThanOrEqual(1);
    await language.selectOption('en');
    await draft.fill('Unsaved heading data');
    await draft.focus();
    await expect(draft).toBeFocused();
    await capture(heading, info, 'cyberpunk-heading');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(heading).toHaveCSS('background-image', 'none');
    await expect.poll(async () => (await geometry()).contained).toBe(true);
    await page.emulateMedia({ forcedColors: 'none' });
    await page.locator('[data-package-theme="default"]').click();
    await page.locator('[data-package-theme="cyberpunk"]').click();
    await expect(language).toHaveValue('en');
    await expect(draft).toHaveValue('Unsaved heading data');
});

test('HAL NR/1 uses a native interrupted bevel for labelled groups', async ({ page }, info) => {
    await page.goto('/default-theme/?scenario=form');
    await page.getByRole('button', { name: 'Use ordered layout', exact: true }).click();
    await page.getByRole('button', { name: 'vintage', exact: true }).click();
    const group = page.getByRole('group', { name: 'Name group', exact: true });
    const legend = group.locator('legend');
    const field = group.getByRole('textbox', { name: 'Name', exact: true });
    await expect(group).toHaveJSProperty('tagName', 'FIELDSET');
    await expect(legend).toBeVisible();
    await expect(group).toHaveCSS('border-top-style', 'groove');
    await expect(group).toHaveCSS('box-shadow', 'none');
    await field.fill('Retained customer');
    await field.focus();
    await expect(field).toBeFocused();
    await capture(group, info, 'vintage-group');
    await group.evaluate((node) => node.style.setProperty('--aur-border-width', '4px'));
    await expect(group).toHaveCSS('border-top-width', '4px');
    await group.evaluate((node) => node.style.removeProperty('--aur-border-width'));
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(group).toHaveCSS('border-top-style', 'solid');
    await expect(group).toHaveCSS('box-shadow', 'none');
    await page.emulateMedia({ forcedColors: 'none' });
    await page.getByRole('button', { name: 'default', exact: true }).click();
    await expect(field).toHaveValue('Retained customer');
    await page.getByRole('button', { name: 'vintage', exact: true }).click();
    await expect(group).toHaveCSS('border-top-style', 'groove');
    await expect(field).toHaveValue('Retained customer');
});
