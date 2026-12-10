/** Explicit user interaction for tests that exercise navigation, not collapsed chrome. */
export async function openDefaultNavigation(page) {
    const toggle = page.locator(
        'aur-default-shell .aur-default-navigation-toggle, aur-cyberpunk-shell .aur-cyberpunk-navigation-toggle',
    );
    if (await toggle.isVisible()) {
        const panel = toggle.locator('..');
        if (!(await panel.evaluate((element) => element.open))) await toggle.click();
    }
}
