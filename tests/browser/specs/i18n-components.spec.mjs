import { presenceAction } from '../presence-helpers.mjs';
import { openDefaultNavigation } from './default-navigation.mjs';
import { test, expect } from '@playwright/test';
const themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
const qa = (page, name) => page.getByRole('button', { name: 'QA ' + name, exact: true });
async function language(page, name, tag) {
    await qa(page, name).evaluate((element) => element.click());
    await expect(page.getByTestId('qa-language')).toHaveText(tag);
}
async function remember(page, outputs = []) {
    const values = {};
    for (const id of outputs) values[id] = await page.getByTestId(id).textContent();
    await page.evaluate(() => {
        const root = document.querySelector('qa-testbed');
        const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
        window.i18nRetained = {
            root,
            owner,
            session: owner.session,
            elements: [...root.querySelectorAll('*')],
            active: document.activeElement,
            start: document.activeElement.selectionStart,
            end: document.activeElement.selectionEnd,
        };
    });
    return async () => {
        expect(
            await page.evaluate(() => {
                const old = window.i18nRetained,
                    root = document.querySelector('qa-testbed');
                const elements = [...root.querySelectorAll('*')];
                const owner = document.querySelector('qa-i18n-controls').runtimeOwner;
                return (
                    old.owner === owner &&
                    old.session === owner.session &&
                    old.root === root &&
                    elements.length === old.elements.length &&
                    elements.every((el, i) => el === old.elements[i]) &&
                    document.activeElement === old.active &&
                    old.active.selectionStart === old.start &&
                    old.active.selectionEnd === old.end
                );
            }),
        ).toBe(true);
        for (const [id, text] of Object.entries(values))
            await expect(page.getByTestId(id)).toHaveText(text);
    };
}
async function caret(locator) {
    await locator.focus();
    await locator.evaluate((element) => element.setSelectionRange(1, 4));
}

test('menus in all five themes retain open details, overflow, consumer labels and focused drafts in both directions', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=menus&i18n=1');
    for (const theme of themes) {
        await page.getByRole('button', { name: theme, exact: true }).click();
        await expect(page.locator('aur-theme-shell')).toHaveClass(`theme-${theme}`);
        const toggle = page.getByRole('button', { name: 'More menus', exact: true });
        await expect(toggle).toBeVisible();
        if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByRole('region', { name: 'More menus', exact: true })).toBeVisible();
        const details = page.locator('[data-aur-menu="primary0"] details').first();
        if (!(await details.evaluate((node) => node.open))) {
            const summary = details.locator(':scope > summary');
            await expect(summary).toBeVisible();
            await summary.click();
        }
        await expect(details, `${theme}: after opening`).toHaveAttribute('open', '');
        const draft = page.getByRole('textbox', { name: 'Owned draft' });
        await draft.fill('ñ李🙂 exact draft');
        await caret(draft);
        await expect(details, `${theme}: before language change`).toHaveAttribute('open', '');
        const retained = await remember(page, ['menu-intent', 'menu-links', 'menu-diagnostics']);
        await language(page, 'Spanish', 'es');
        await expect(page.getByRole('button', { name: 'Más menús', exact: true })).toHaveAttribute(
            'aria-expanded',
            'true',
        );
        await expect(page.getByRole('region', { name: 'Más menús', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Cerrar menús', exact: true })).toBeVisible();
        await expect(details).toHaveAttribute('open', '');
        await expect(draft).toHaveValue('ñ李🙂 exact draft');
        await retained();
        await language(page, 'English', 'en');
        await retained();
    }
    await language(page, 'Spanish', 'es');
    await qa(page, 'late catalog').evaluate((element) => element.click());
    await expect(
        page.getByRole('button', { name: 'Más menús — catálogo tardío', exact: true }),
    ).toBeVisible();
});

test('controlled list selection, range anchor, paging and Unicode query drafts survive translations and late overrides', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=list-ports&i18n=1');
    const list = page.locator('aur-list-grid').first();
    await page.getByRole('button', { name: 'Toggle selection acceptance', exact: true }).click();
    await list.getByRole('checkbox').nth(1).click();
    const query = list.getByRole('textbox', { name: 'Search term', exact: true });
    await query.fill('ñ李🙂 1e-');
    await caret(query);
    const retained = await remember(page, ['list-state', 'list-events']);
    const anchor = await list.locator('[data-selection-anchor]').getAttribute('data-row-key');
    await language(page, 'Spanish', 'es');
    await expect(list.getByRole('checkbox').nth(0)).toHaveAccessibleName(
        'Incluir Repeated (fila 1)',
    );
    await expect(list.getByRole('checkbox').nth(1)).toBeChecked();
    await expect(list.getByRole('button', { name: 'Página siguiente', exact: true })).toBeVisible();
    await expect(list.getByRole('status')).toContainText('filas seleccionadas');
    expect(await list.locator('[data-selection-anchor]').getAttribute('data-row-key')).toBe(anchor);
    await retained();
    await language(page, 'English', 'en');
    await retained();
    await language(page, 'fallback', 'fr-CA');
    await expect(list.getByRole('button', { name: 'Next page', exact: true })).toBeVisible();
    await retained();
    await language(page, 'Spanish', 'es');
    await qa(page, 'late catalog').evaluate((element) => element.click());
    await expect(
        list.getByRole('button', { name: 'Página siguiente — catálogo tardío' }),
    ).toBeVisible();
    await retained();
    await list
        .getByRole('checkbox')
        .nth(0)
        .click({ modifiers: ['Shift'] });
    await expect
        .poll(
            async () =>
                JSON.parse(await page.getByTestId('list-events').textContent()).ranges.at(-1)
                    ?.anchorKey,
        )
        .toBe(anchor);
    await page.getByRole('button', { name: 'Toggle busy', exact: true }).click();
    await expect(list.getByRole('status').last()).toHaveText('Cargando filas.');
    await page.getByRole('button', { name: 'Toggle busy', exact: true }).click();
    await page.getByRole('button', { name: 'Empty zero total', exact: true }).click();
    await expect(list.getByText('No hay filas.', { exact: true })).toBeVisible();
});

test('forms retain tabs, collapsed sections, field identity and exact text while consumer labels stay literal', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=form&i18n=1');
    await page.getByRole('button', { name: 'Use ordered layout', exact: true }).click();
    await page.getByRole('tab', { name: 'Details', exact: true }).click();
    const section = page.getByRole('button', { name: 'Exact section', exact: true });
    if ((await section.getAttribute('aria-expanded')) === 'false') await section.click();
    const exact = page.getByRole('textbox', { name: 'Exact text', exact: true });
    await exact.fill('18446744073709551615.000000001e-');
    await caret(exact);
    const retained = await remember(page, [
        'form-values',
        'form-state',
        'form-event',
        'form-action',
    ]);
    for (const [name, tag] of [
        ['Spanish', 'es'],
        ['English', 'en'],
    ]) {
        await language(page, name, tag);
        await retained();
        await expect(page.getByRole('tab', { name: 'Details', exact: true })).toHaveAttribute(
            'aria-selected',
            'true',
        );
        await expect(section).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByRole('button', { name: 'Root action', exact: true })).toBeVisible();
        await expect(
            page.getByText(
                tag === 'es' ? 'No hay campos en este formulario.' : 'No fields in this form.',
                { exact: true },
            ),
        ).toBeVisible();
        await expect(
            page
                .getByRole('group', {
                    name: tag === 'es' ? 'Acciones del formulario' : 'Form actions',
                    exact: true,
                })
                .first(),
        ).toBeVisible();
    }
});

test('installed themes translate navigation, ENUM placeholders and BOOLEAN presentation without translating values', async ({
    page,
}) => {
    await page.goto('/default-theme/?i18n=1');
    for (const theme of themes) {
        await page.locator(`[data-package-theme="${theme}"]`).click();
        await expect(page.locator('aur-theme-shell')).toHaveClass('theme-' + theme);
        await expect(
            page.locator(
                ['cyberpunk', 'vintage'].includes(theme)
                    ? `aur-${theme}-shell`
                    : 'aur-default-shell',
            ),
        ).toBeVisible();
        await openDefaultNavigation(page);
        const draft = page.getByRole('textbox', { name: 'Application-owned draft', exact: true });
        await draft.fill('Consumer draft ñ李🙂');
        await caret(draft);
        const retained = await remember(page, ['package-values', 'package-intent']);
        await language(page, 'Spanish', 'es');
        await expect(
            page.getByRole('navigation', { name: 'Secciones de la aplicación', exact: true }),
        ).toBeVisible();
        const enumeration = page.getByRole('combobox', { name: 'ENUM', exact: true });
        await expect(
            enumeration.getByRole('option', { name: 'Sin establecer', exact: true }),
        ).toHaveCount(1);
        await expect(enumeration.getByRole('option', { name: 'Not set', exact: true })).toHaveCount(
            1,
        ); // Literal consumer ENUM value.
        expect(
            await page.evaluate(
                () =>
                    document.documentElement.scrollWidth <=
                    document.documentElement.clientWidth + 1,
            ),
        ).toBe(true);
        await expect(page.getByRole('checkbox', { name: 'BOOLEAN', exact: true })).toHaveCount(1);
        if (theme === 'cyberpunk')
            await expect(
                page.getByRole('complementary', { name: 'Herramientas opcionales', exact: true }),
            ).toBeVisible();
        await retained();
        await language(page, 'English', 'en');
        await retained();
    }
});

test('document editing states and feedback translate without altering session snapshots or validation results', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor&i18n=1');
    const draft = page.getByRole('textbox', { name: 'Title', exact: true });
    await draft.fill('ñ李🙂 exact draft');
    await caret(draft);
    const retained = await remember(page, [
        'editor-snapshot',
        'editor-save',
        'editor-dirty',
        'editor-validity',
        'enum-events',
    ]);
    await language(page, 'Spanish', 'es');
    await expect(
        page.getByRole('region', { name: 'Revisión del documento', exact: true }),
    ).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Ir al primer error', exact: true }),
    ).toBeVisible();
    await expect(
        page.getByRole('button', {
            name: 'Omitir Optional text',
            exact: true,
            includeHidden: true,
        }),
    ).toBeAttached();
    await expect(
        page.getByRole('button', {
            name: 'Establecer nulo en Optional text',
            exact: true,
            includeHidden: true,
        }),
    ).toBeAttached();
    await expect(
        page.getByRole('button', {
            name: 'Establecer texto vacío en Optional text',
            exact: true,
            includeHidden: true,
        }),
    ).toBeAttached();
    await retained();
    await language(page, 'English', 'en');
    await retained();
    await page.getByRole('button', { name: 'Use raw ENUM', exact: true }).click();
    await language(page, 'Spanish', 'es');
    await expect(
        page
            .getByRole('combobox', { name: 'Status', exact: true })
            .getByRole('option', { name: 'Borrador — seleccione para reemplazarlo', exact: true }),
    ).toHaveCount(1);
});

test('existing validation and aggregate feedback translate in five themes without validators, events, requests or identity changes', async ({
    page,
}) => {
    const failures = [];
    page.on('pageerror', (error) => failures.push(error.message));
    await page.goto('/default-theme/?scenario=feedback&i18n=1');
    let requests = 0;
    page.on('request', () => requests++);
    for (const theme of themes) {
        await page.getByRole('button', { name: theme, exact: true }).click();
        const summary = page.locator('aur-feedback-summary');
        // Reveal a row and its aggregate messages through the actual summary navigation.
        await summary.getByRole('button', { name: /local: Keyed cell — Text is shorter/ }).click();
        await expect(page.getByRole('textbox', { name: /Editable cell — Row/ })).toBeFocused();
        const draft = page.getByRole('textbox', { name: /Editable cell — Row/ });
        await draft.fill('');
        const retained = await remember(page, ['feedback-state', 'feedback-events']);
        const beforeRequests = requests;
        await language(page, 'Spanish', 'es');
        await expect(summary).toContainText(
            'El texto es más corto que la longitud mínima declarada.',
        );
        await expect(summary).toContainText('Comprobación del servidor pendiente.');
        await expect(summary).toContainText('servidor: Document — Root failure one');
        await expect(
            page.getByRole('textbox', { name: /Editable cell — Fila opaque/ }),
        ).toBeFocused();
        await expect(page.locator('aur-detail-grid')).toContainText(
            'El texto es más corto que la longitud mínima declarada.',
        );
        await retained();
        await language(page, 'English', 'en');
        await expect(summary).toContainText('Text is shorter than the declared minimum length.');
        await retained();
        expect(requests).toBe(beforeRequests);
    }
    await language(page, 'Spanish', 'es');
    const retained = await remember(page, ['feedback-state', 'feedback-events']);
    await qa(page, 'late catalog').evaluate((element) => element.click());
    await expect(page.locator('aur-feedback-summary')).toContainText(
        'Texto demasiado corto — catálogo tardío.',
    );
    await retained();
    await language(page, 'fallback', 'fr-CA');
    await expect(page.locator('aur-feedback-summary')).toContainText(
        'Text is shorter than the declared minimum length.',
    );
    await retained();
    expect(failures).toEqual([]);
});

test('consumer labels update reactively and explicit feedback labels outrank translated defaults', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=i18n&i18n=1');
    const field = page.getByRole('textbox', { name: 'Consumer label', exact: true });
    const identity = await field.elementHandle();
    await page.getByRole('button', { name: 'Update consumer label', exact: true }).click();
    const updated = page.getByRole('textbox', { name: 'Etiqueta ñ李🙂', exact: true });
    expect(await updated.evaluate((node, old) => node === old, identity)).toBe(true);
    await caret(updated);
    const retained = await remember(page);
    await language(page, 'Spanish', 'es');
    await expect(page.getByRole('region', { name: 'Document feedback', exact: true })).toHaveCount(
        1,
    );
    await expect(
        page.getByRole('region', { name: 'Revisión del documento', exact: true }),
    ).toHaveCount(1);
    await expect(page.getByText('Consumer empty ñ', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Consumer apply ñ', exact: true })).toBeVisible();
    await expect(updated).toHaveValue('18446744073709551615');
    await retained();
    await language(page, 'English', 'en');
    await retained();
});

test('absence, null, empty text, drafts and unknown ENUM retain exact values with Spanish state labels', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=editor&i18n=1');
    await language(page, 'Spanish', 'es');
    const optional = page
        .locator('aur-document-input')
        .filter({ has: page.getByRole('textbox', { name: 'Optional text', exact: true }) });
    await expect(optional.getByText('Ausente', { exact: true })).toBeVisible();
    await (await presenceAction(optional, 'Establecer nulo en Optional text')).click();
    await expect(optional.getByText('Nulo', { exact: true })).toBeVisible();
    await (await presenceAction(optional, 'Establecer texto vacío en Optional text')).click();
    await expect
        .poll(
            async () =>
                JSON.parse(await page.getByTestId('editor-snapshot').textContent()).properties
                    .optional.input,
        )
        .toEqual({ kind: 'value', value: '' });
    await optional.getByRole('textbox', { name: 'Optional text', exact: true }).fill('ñ李 1e-');
    await expect(optional.getByText('Borrador', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Use unknown ENUM', exact: true }).click();
    await expect(
        page.getByRole('option', {
            name: 'Valor desconocido — seleccione para reemplazarlo',
            exact: true,
        }),
    ).toHaveCount(1);
    await language(page, 'English', 'en');
    await expect(
        page.getByRole('option', { name: 'Unknown value — choose to replace', exact: true }),
    ).toHaveCount(1);
    await expect
        .poll(
            async () =>
                JSON.parse(await page.getByTestId('editor-snapshot').textContent()).properties
                    .choice.input,
        )
        .toEqual({ kind: 'value', value: 'UNKNOWN' });
});

test('paged selectors translate loading and paging names and keep option values and drafts', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=selector&i18n=1');
    await page.getByRole('button', { name: 'Raw selection', exact: true }).click();
    const draft = page.getByRole('textbox').first();
    await caret(draft);
    const retained = await remember(page, ['selector-state', 'selector-events']);
    await language(page, 'Spanish', 'es');
    await expect(
        page.getByRole('button', { name: 'Opciones siguientes', exact: true }).first(),
    ).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Opciones anteriores', exact: true }).first(),
    ).toBeVisible();
    await retained();
    await language(page, 'English', 'en');
    await retained();
    await language(page, 'Spanish', 'es');
    await page.getByRole('button', { name: 'Busy page', exact: true }).click();
    await expect(page.getByText('Cargando opciones', { exact: true }).first()).toBeVisible();
});

test('optional DocumentControl fallback translates presentation without coercing exact primitives or drafts', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=optional-editor&i18n=1');
    await page.getByRole('button', { name: 'Unavailable presentation', exact: true }).click();
    const field = page.locator('aur-form-field[data-aur-field="main"]');
    const draft = field.getByRole('textbox', { name: 'Optional value draft', exact: true });
    await draft.fill('9223372036854775807.000000001e-');
    await caret(draft);
    const retained = await remember(page, ['optional-snapshot', 'optional-events']);
    await language(page, 'Spanish', 'es');
    const exact = field.getByRole('combobox', {
        name: 'Valor exacto de Optional value',
        exact: true,
    });
    await expect(exact.getByRole('option', { name: 'Booleano false', exact: true })).toHaveCount(1);
    await expect(exact.getByRole('option', { name: 'Texto "false"', exact: true })).toHaveCount(1);
    await expect(
        field.getByText('Esta entrada necesita el editor alternativo sin pérdida de información.', {
            exact: true,
        }),
    ).toBeVisible();
    await retained();
    await language(page, 'English', 'en');
    await retained();
});

test('intentional empty captions stay empty and ARIA identities survive language and late catalog changes', async ({
    page,
}) => {
    await page.goto('/default-theme/?scenario=i18n&i18n=1&empty-text=1');
    const form = page.getByRole('form', { name: 'Consumer form', exact: true });
    const queryButton = page.locator('aur-list-grid .query').getByRole('button');
    const emptyCell = page
        .getByRole('table', { name: 'Consumer table', exact: true })
        .getByRole('cell');
    const summary = page.locator('aur-feedback-summary').last();
    const field = page.getByRole('textbox', { name: 'Consumer label', exact: true });
    await caret(field);
    const retained = await remember(page);
    const references = () =>
        page.evaluate(() =>
            [
                ...document
                    .querySelector('qa-testbed')
                    .querySelectorAll(
                        '[id], [aria-labelledby], [aria-describedby], [aria-controls]',
                    ),
            ].map((element) => {
                const attrs = ['id', 'aria-labelledby', 'aria-describedby', 'aria-controls'].map(
                    (name) => element.getAttribute(name),
                );
                for (const attr of attrs.slice(1))
                    for (const id of (attr ?? '').split(/\s+/).filter(Boolean)) {
                        if (!document.getElementById(id))
                            throw new Error('Broken ARIA reference: ' + id);
                    }
                return attrs;
            }),
        );
    const originalReferences = await references();
    for (const [name, tag, actions] of [
        ['Spanish', 'es', 'Acciones'],
        ['English', 'en', 'Actions'],
    ]) {
        await language(page, name, tag);
        await expect(form.getByRole('tab').first()).toHaveText('');
        await expect(form.getByRole('tab').first()).toHaveAccessibleName('');
        await expect(form.getByRole('tab', { name: 'fallback-tab', exact: true })).toHaveCount(1);
        await expect(form.getByRole('heading', { level: 3 }).first()).toHaveText('');
        await expect(form.locator('legend')).toHaveText('');
        await expect(form.getByRole('group', { name: actions, exact: true })).toHaveCount(2);
        await expect(queryButton).toHaveText('');
        await expect(queryButton).toHaveAccessibleName('');
        await expect(emptyCell).toHaveText('');
        await expect(summary).toHaveAttribute('aria-label', '');
        await expect(summary.getByRole('heading', { level: 2 })).toHaveText('');
        expect(await references()).toEqual(originalReferences);
        await retained();
    }
    await language(page, 'Spanish', 'es');
    await qa(page, 'late catalog').evaluate((element) => element.click());
    await expect(queryButton).toHaveText('');
    await expect(emptyCell).toHaveText('');
    expect(await references()).toEqual(originalReferences);
    await retained();
});

test('unplaced field legends translate in place with external overrides and preserve exclusions', async ({
    page,
}) => {
    for (const ordered of [false, true]) {
        await page.goto('/default-theme/?scenario=form&i18n=1');
        if (ordered)
            await page.getByRole('button', { name: 'Use ordered layout', exact: true }).click();
        const form = page.locator('aur-form').first();
        const group = form.getByRole('group', {
            name: ordered ? 'Additional fields' : 'Fields',
            exact: true,
        });
        await expect(group).toBeVisible();
        const draft = form.getByRole('textbox', { name: 'Omitted field', exact: true });
        await draft.fill('ñ李🙂 exact draft');
        await caret(draft);
        const retained = await remember(page, [
            'form-values',
            'form-state',
            'form-event',
            'form-action',
        ]);
        const references = () =>
            form
                .locator('*')
                .evaluateAll((elements) =>
                    elements.map((element) =>
                        ['id', 'aria-labelledby', 'aria-describedby', 'aria-controls'].map((name) =>
                            element.getAttribute(name),
                        ),
                    ),
                );
        const before = await references();
        for (const [name, tag, label] of [
            ['Spanish', 'es', ordered ? 'Campos adicionales' : 'Campos'],
            ['English', 'en', ordered ? 'Additional fields' : 'Fields'],
            ['Spanish', 'es', ordered ? 'Campos adicionales' : 'Campos'],
        ]) {
            await language(page, name, tag);
            await expect(form.getByRole('group', { name: label, exact: true })).toBeVisible();
            await expect(draft).toHaveValue('ñ李🙂 exact draft');
            await expect(form.locator('[data-aur-field="aur-private-field-token"]')).toHaveCount(0);
            expect(await references()).toEqual(before);
            await retained();
        }
        await qa(page, 'late catalog').evaluate((element) => element.click());
        await expect(
            form.getByRole('group', {
                name: ordered ? 'Campos adicionales propios' : 'Campos propios',
                exact: true,
            }),
        ).toBeVisible();
        await retained();
        expect(await references()).toEqual(before);
        await expect(page.locator('aur-form').last().locator('legend')).toHaveCount(0);
    }
    // The existing fully placed fixture has a layout but no additional fieldset.
    await page.goto('/default-theme/?scenario=i18n&i18n=1&empty-text=1');
    for (const [name, tag] of [
        ['Spanish', 'es'],
        ['English', 'en'],
    ]) {
        await language(page, name, tag);
        await expect(page.locator('aur-form > fieldset')).toHaveCount(0);
        await expect(
            page.getByRole('group', { name: /^(Additional fields|Campos adicionales)$/ }),
        ).toHaveCount(0);
    }
});
