import { expect } from '@playwright/test';

// Open only the neutral disclosure that owns this action, if one is present.
// External presentations may expose the same action without a disclosure.
export async function presenceAction(scope, name) {
    const action = scope.getByRole('button', { name, exact: true, includeHidden: true });
    await expect(action).toBeAttached();
    const disclosure = action.locator('xpath=ancestor::details[@data-aur-presence-options][1]');
    if ((await disclosure.count()) && !(await disclosure.evaluate((node) => node.open))) {
        await disclosure.locator('summary').click();
    }
    return scope.getByRole('button', { name, exact: true });
}
