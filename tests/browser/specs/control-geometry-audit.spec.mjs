import { test, expect } from '@playwright/test';

const themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
const scenarios = [
    ['form', 'aur-form', 'Use ordered layout'],
    ['editor', 'aur-form'],
    ['selector', 'aur-choice-selector, aur-form'],
    ['grid', 'aur-list-grid'],
    ['list-ports', 'aur-list-grid'],
    ['feedback', 'aur-feedback-summary'],
    ['common-tabs', '[data-testid="common-tabs"]'],
    ['common-actions', '[data-testid="common-actions"]'],
];

const undersized = (target) => target.width < 24 || target.height < 24;

function targetClearance(a, b) {
    const x = a.x + a.width / 2;
    const y = a.y + a.height / 2;

    if (undersized(b)) {
        return Math.hypot(x - b.x - b.width / 2, y - b.y - b.height / 2) - 24;
    }

    const dx = Math.max(b.x - x, x - b.x - b.width, 0);
    const dy = Math.max(b.y - y, y - b.y - b.height, 0);
    return Math.hypot(dx, dy) - 12;
}

for (const [scenario, scope, setup] of scenarios) {
    test(`geometry inventory: ${scenario}`, async ({ page }, info) => {
        await page.goto(`/default-theme/?scenario=${scenario}&facade`);
        if (setup) await page.getByRole('button', { name: setup, exact: true }).click();
        const report = [];
        for (const theme of themes) {
            await page.getByRole('button', { name: theme, exact: true }).click();
            const roots = page.locator(scope);
            await expect(roots.first()).toBeVisible();
            const targets = await roots.evaluateAll((nodes) => {
                const selector =
                    'button, input:not([type="hidden"]), select, textarea, summary, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="radio"]';
                const elements = [
                    ...new Set(nodes.flatMap((node) => [...node.querySelectorAll(selector)])),
                ];
                return elements.flatMap((element) => {
                    const rect = element.getBoundingClientRect();
                    const style = getComputedStyle(element);
                    if (
                        !rect.width ||
                        !rect.height ||
                        style.visibility !== 'visible' ||
                        !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
                    )
                        return [];
                    if (
                        element.closest('[inert], [aria-hidden="true"]') ||
                        element.matches(':disabled') ||
                        element.closest('[aria-disabled="true"]')
                    )
                        return [];
                    return [
                        {
                            tag: element.tagName.toLowerCase(),
                            role: element.getAttribute('role'),
                            name:
                                element.getAttribute('aria-label') ||
                                element.getAttribute('title') ||
                                element.textContent?.trim().slice(0, 100) ||
                                element.getAttribute('name') ||
                                '',
                            type: element.getAttribute('type'),
                            width: rect.width,
                            height: rect.height,
                            x: rect.x,
                            y: rect.y,
                            minHeight: style.minHeight,
                            padding: style.padding,
                            tokenHeight: style.getPropertyValue('--aur-control-min-height').trim(),
                            themeHeight: style
                                .getPropertyValue('--_aur-theme-control-min-height')
                                .trim(),
                            labels: [...(element.labels || [])].map((label) => ({
                                text: label.textContent?.trim(),
                                width: label.getBoundingClientRect().width,
                                height: label.getBoundingClientRect().height,
                            })),
                        },
                    ];
                });
            });
            expect(targets.length, `${scenario}/${theme}: nonempty inventory`).toBeGreaterThan(0);
            // Qualify the compact checkbox fixtures without imposing
            // a universal minimum visual size on native controls.
            if (scenario === 'editor' || scenario === 'list-ports') {
                const checkboxes = targets.filter(
                    (target) => target.tag === 'input' && target.type === 'checkbox',
                );

                if (theme === 'default') {
                    expect(checkboxes.length).toBeGreaterThan(0);
                    if (scenario === 'editor') {
                        expect(targets.some((target) => target.name === 'Enabled: Value')).toBe(
                            true,
                        );
                    }
                }

                for (const target of checkboxes.filter(undersized)) {
                    for (const neighbour of targets) {
                        if (neighbour === target) continue;
                        const margin = targetClearance(target, neighbour);
                        expect
                            .soft(
                                margin,
                                `${scenario}/${theme}/${info.project.name}: ${target.name || target.type} near ${neighbour.name}`,
                            )
                            .toBeGreaterThan(0);
                    }
                }
            }

            report.push({
                theme,
                targets,
                undersized: targets.filter((target) => target.width < 24 || target.height < 24),
            });
        }
        await info.attach('control-geometry', {
            body: JSON.stringify({ scenario, viewport: info.project.name, report }, null, 2),
            contentType: 'application/json',
        });
        console.log(
            'AUR_GEOMETRY ' +
                JSON.stringify({
                    scenario,
                    viewport: info.project.name,
                    report: report.map(({ theme, targets, undersized }) => ({
                        theme,
                        count: targets.length,
                        undersized,
                    })),
                }),
        );
    });
}
