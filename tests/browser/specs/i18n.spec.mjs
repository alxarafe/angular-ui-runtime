import { expect, test } from '@playwright/test';

test('root defaults and reactive translations preserve component, DOM, draft and focus', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=i18n');
    const translation = page.getByTestId('translation');
    const draft = page.getByRole('textbox', { name: 'Independent draft' });
    await expect(translation).toHaveText('Hello, Aur.');
    await expect(page.getByTestId('external-translation')).toHaveText('External greeting');
    await expect(page.getByTestId('locale')).toHaveText('en-GB');
    await draft.fill('Exact ñ draft');
    await draft.focus();
    await draft.evaluate((element) => {
        window.__i18nDraft = element;
        window.__i18nHost = element.closest('qa-testbed');
    });
    await page
        .getByRole('button', { name: 'Spanish', exact: true })
        .evaluate((element) => element.click());
    await expect(translation).toHaveText('Hola, Aur.');
    await expect(page.getByTestId('external-translation')).toHaveText('External greeting');
    await page
        .getByRole('button', { name: 'Load external Spanish catalog' })
        .evaluate((element) => element.click());
    await expect(page.getByTestId('external-translation')).toHaveText('Saludo externo');
    await expect(draft).toHaveValue('Exact ñ draft');
    await expect(draft).toBeFocused();
    await expect(page.getByTestId('locale')).toHaveText('en-GB');
    await page
        .getByRole('button', { name: 'Spanish locale', exact: true })
        .evaluate((element) => element.click());
    await expect(page.getByTestId('locale')).toHaveText('es-ES');
    await page
        .getByRole('button', { name: 'English', exact: true })
        .evaluate((element) => element.click());
    await expect(translation).toHaveText('Hello, Aur.');
    expect(
        await draft.evaluate(
            (element) =>
                element === window.__i18nDraft &&
                element.closest('qa-testbed') === window.__i18nHost,
        ),
    ).toBe(true);
    await expect(draft).toBeFocused();
});
