import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
    compareOfficialVisual,
    cyberpunkRasterizationPolicy,
    visualPolicy,
} from './official-visual-comparison.mjs';

const referencePath = '/artifacts/icons/before/desktop/cyberpunk/viewport.png';

test('visual rasterization exception is scoped and rejects regression boundaries', async ({
    page,
}) => {
    const reference = readFileSync(referencePath);
    const policy = cyberpunkRasterizationPolicy();
    const selected = visualPolicy('desktop', 'cyberpunk', 'viewport', reference);
    const referenceHash = createHash('sha256').update(reference).digest('hex');
    expect(selected).toEqual(referenceHash === policy.referenceSha256 ? policy : null);
    for (const scope of [
        ['mobile', 'cyberpunk', 'viewport'],
        ['desktop', 'cyberpunk', 'full-page'],
        ['desktop', 'default', 'viewport'],
        ['desktop', 'alternative', 'viewport'],
        ['desktop', 'vintage', 'viewport'],
        ['desktop', 'high-contrast', 'viewport'],
    ])
        expect(visualPolicy(...scope, reference)).toBeNull();
    expect(
        visualPolicy('desktop', 'cyberpunk', 'viewport', Buffer.from('new reference')),
    ).toBeNull();

    const limits = Buffer.from(policy.limits, 'base64');
    const inside = limits.findIndex((limit) => limit >= 2);
    const outside = limits.indexOf(0);
    const secondOutside = limits.indexOf(0, outside + 1);
    const strong = limits.indexOf(policy.maximumDelta);
    expect(inside).toBeGreaterThanOrEqual(0);
    expect(outside).toBeGreaterThanOrEqual(0);
    expect(secondOutside).toBeGreaterThan(outside);
    expect(strong).toBeGreaterThanOrEqual(0);
    const original = new Uint8ClampedArray(limits.length * 4).fill(128);
    const shape = [policy.width, policy.height];
    async function check(mutate, selected = policy, shapes = [shape, shape]) {
        const actual = original.slice();
        mutate(actual);
        return compareOfficialVisual({
            policy: selected,
            raw: { shapes, pixels: [original, actual] },
        });
    }
    expect((await check(() => {})).acceptance).toBe('strict');
    expect((await check((a) => (a[outside * 4] += 1), null)).accepted).toBe(true);
    expect((await check((a) => (a[inside * 4] += 2))).acceptance).toBe('bounded-rasterization');
    expect((await check((a) => (a[inside * 4] += 2), null)).accepted).toBe(false);
    expect((await check((a) => (a[outside * 4] += 2))).accepted).toBe(false);
    const outsidePair = await check((a) => {
        a[outside * 4]++;
        a[secondOutside * 4]++;
    });
    expect(outsidePair.outsideChangedPixels).toBe(2);
    expect(outsidePair.outsideMaximumDelta).toBe(1);
    expect(outsidePair.accepted).toBe(false);
    expect((await check((a) => (a[inside * 4] += limits[inside] + 1))).accepted).toBe(false);
    expect((await check((a) => (a[strong * 4] += 28))).accepted).toBe(false);
    expect((await check((a) => (a[inside * 4 + 3] += 2))).accepted).toBe(false);
    const differentSize = await check(() => {}, policy, [shape, [policy.width, policy.height + 1]]);
    expect(differentSize.comparable).toBe(false);

    const extent = await check((a) => {
        for (let i = 0; i < limits.length; i++) if (limits[i]) a[i * 4]++;
    });
    expect(extent.changedPixels).toBeGreaterThan(policy.maximumChangedPixels);
    expect(extent.localLimitViolations).toBe(0);
    expect(extent.accepted).toBe(false);
    const aggregate = await check((a) => {
        let remaining = 10000;
        for (let i = 0; i < limits.length && remaining; i++) {
            if (limits[i] < 4) continue;
            for (let k = 0; k < 3; k++) a[i * 4 + k] += limits[i];
            remaining--;
        }
    });
    expect(aggregate.changedPixels).toBeLessThanOrEqual(policy.maximumChangedPixels);
    expect(aggregate.totalDelta).toBeGreaterThan(policy.maximumTotalDelta);
    expect(aggregate.localLimitViolations).toBe(0);
    expect(aggregate.accepted).toBe(false);

    const source = 'data:image/png;base64,' + reference.toString('base64');
    const regressions = await page.evaluate(async (source) => {
        const image = await new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = source;
        });
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        const samples = [];
        for (const kind of ['position', 'color', 'content']) {
            context.drawImage(image, 0, 0);
            if (kind === 'position')
                context.drawImage(image, 260, 175, 450, 180, 268, 175, 450, 180);
            else if (kind === 'color') {
                context.fillStyle = '#008000';
                context.fillRect(310, 200, 80, 20);
            } else {
                context.fillStyle = '#ffffff';
                context.font = '20px sans-serif';
                context.fillText('Changed navigation', 310, 220);
            }
            samples.push({ kind, source: canvas.toDataURL('image/png') });
        }
        return samples;
    }, source);
    for (const regression of regressions) {
        const result = await page.evaluate(compareOfficialVisual, {
            sources: [source, regression.source],
            policy: selected,
        });
        expect(result.comparable, regression.kind).toBe(true);
        expect(result.accepted, regression.kind).toBe(false);
    }
});
