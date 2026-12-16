import { test, expect } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const probe = (page) => page.getByRole('region', { name: 'Owner probe field' });

for (const manual of [false, true]) {
    for (const scalar of [false, true]) {
        test(`${manual ? 'manual' : 'automatic'} parent rejects stale ${scalar ? 'scalar' : 'lossless and paging'} intents before child refresh`, async ({
            page,
        }) => {
            const errors = [];
            page.on('pageerror', (error) => errors.push(error.message));
            page.on('console', (event) => {
                if (event.type() === 'error') errors.push(event.text());
            });
            await page.goto(
                `/default-theme/?scenario=editor-hosts&owner-probe${manual ? '&manual' : ''}${scalar ? '&scalar' : ''}`,
            );
            const count = page.getByTestId('probe-counts');
            const value = page.getByTestId('probe-value');
            const alive = page.getByTestId('probe-alive');
            const replays = page.getByTestId('probe-replays');
            const field = scalar
                ? probe(page).getByRole('combobox', { name: 'Probe value', exact: true })
                : probe(page).getByRole('textbox');
            const capture = () =>
                button(page, scalar ? 'Capture delegated output' : 'Capture host draft').click();
            const replacement = scalar
                ? { kind: 'value', value: '01' }
                : { kind: 'raw', text: 'replacement draft' };
            const accepted = scalar
                ? { kind: 'value', value: '02' }
                : { kind: 'raw', text: 'captured exact draft' };
            const firstCounts = scalar ? '[1,0,0]' : '[0,1,1]';
            await expect(field).toBeVisible();
            await expect(count).toHaveText('[0,0,0]');
            await capture();
            await button(page, 'Replay current field').click();
            // Positive control: the captured output really reaches this owner.
            await expect(alive).toHaveText('true');
            await expect(count).toHaveText(firstCounts);
            await expect(value).toHaveText(JSON.stringify(accepted));
            await capture();
            await button(page, 'Replace context and replay').click();
            await expect(replays).toHaveText('2');
            await expect(alive).toHaveText('true');
            await expect(count).toHaveText(firstCounts);
            await expect(value).toHaveText(JSON.stringify(replacement));
            await expect(field).toHaveValue(scalar ? '01' : 'replacement draft');
            await capture();
            await button(page, 'Lock parent and replay').click();
            await expect(replays).toHaveText('3');
            await expect(alive).toHaveText('true');
            await expect(count).toHaveText(firstCounts);
            await expect(value).toHaveText(JSON.stringify(replacement));
            if (scalar) await expect(field).toBeDisabled();
            await button(page, 'Unlock parent').click();
            // Current native editing must still work after permissions are restored.
            if (scalar) {
                await expect(field).toBeEnabled();
                await expect(field).toHaveValue('01');
                await field.selectOption('02');
            } else {
                await field.fill('  current exact draft  ');
                await button(page, 'Next choices').click();
            }
            const secondCounts = scalar ? '[2,0,0]' : '[0,2,2]';
            await expect(count).toHaveText(secondCounts);
            await capture();
            await button(page, 'Replace record and replay').click();
            await expect(replays).toHaveText('4');
            await expect(alive).toHaveText('true');
            await expect(count).toHaveText(secondCounts);
            await expect(value).toHaveText(JSON.stringify(replacement));
            await expect(field).toHaveValue(scalar ? '01' : 'replacement draft');
            if (!scalar) {
                // The old public observation callback is still callable after retirement.
                await button(page, 'Replay current field').click();
                await expect(count).toHaveText(secondCounts);
                await expect(value).toHaveText(JSON.stringify(replacement));
            }
            await capture();
            await button(page, 'Replay current field').click();
            await expect(count).toHaveText(scalar ? '[3,0,0]' : '[0,3,3]');
            await expect(value).toHaveText(JSON.stringify(accepted));
            expect(errors).toEqual([]);
        });
    }
    test(`${manual ? 'manual' : 'automatic'} parent retires a deferred touch when the record changes`, async ({
        page,
    }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(
            `/default-theme/?scenario=editor-hosts&owner-probe&touch${manual ? '&manual' : ''}`,
        );
        const draft = probe(page).getByRole('textbox');
        const touched = page.getByTestId('probe-touched');
        await expect(draft).toHaveValue('initial draft');
        await draft.focus();
        await button(page, 'Focus outside').click();
        await expect(touched).toHaveText('1');
        await draft.focus();
        await button(page, 'Replace record and replay').click();
        await expect(draft).toHaveValue('replacement draft');
        await expect(touched).toHaveText('1');
        await draft.focus();
        await button(page, 'Focus outside').click();
        await expect(touched).toHaveText('2');
        await expect(page.getByTestId('probe-counts')).toHaveText('[0,0,0]');
        expect(errors).toEqual([]);
    });
}
