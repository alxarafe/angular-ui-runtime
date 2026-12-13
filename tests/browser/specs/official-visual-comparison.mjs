import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const policy = JSON.parse(
    readFileSync(new URL('./cyberpunk-viewport-rasterization.json', import.meta.url), 'utf8'),
);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const map = inflateSync(Buffer.from(policy.map, 'base64'), {
    maxOutputLength: policy.width * policy.height,
});
if (
    map.length !== policy.width * policy.height ||
    hash(map) !== policy.mapSha256 ||
    map.some((limit) => limit > policy.maximumDelta) ||
    map.reduce((count, limit) => count + Number(limit > 0), 0) !== policy.allowedMapPixels
)
    throw new Error('Invalid Cyberpunk visual tolerance map');

export function visualPolicy(viewport, theme, capture, reference) {
    if (
        viewport !== 'desktop' ||
        theme !== 'cyberpunk' ||
        capture !== 'viewport' ||
        hash(reference) !== policy.referenceSha256
    )
        return null;
    return cyberpunkRasterizationPolicy();
}

// The boundary tests exercise the frozen map even if a future reference is strict.
export function cyberpunkRasterizationPolicy() {
    return {
        id: policy.id,
        referenceSha256: policy.referenceSha256,
        width: policy.width,
        height: policy.height,
        maximumChangedPixels: policy.maximumChangedPixels,
        maximumDelta: policy.maximumDelta,
        maximumTotalDelta: policy.maximumTotalDelta,
        limits: map.toString('base64'),
    };
}

// Self-contained for Playwright page.evaluate. Raw RGBA inputs also support
// deterministic policy boundary tests without requiring a second implementation.
export async function compareOfficialVisual({ sources, policy, raw }) {
    let shapes, pixels;
    if (raw) {
        ({ shapes, pixels } = raw);
    } else {
        const images = await Promise.all(
            sources.map(
                (src) =>
                    new Promise((resolve, reject) => {
                        const image = new Image();
                        image.onload = () => resolve(image);
                        image.onerror = reject;
                        image.src = src;
                    }),
            ),
        );
        shapes = images.map((image) => [image.width, image.height]);
        if (JSON.stringify(shapes[0]) !== JSON.stringify(shapes[1]))
            return { shapes, comparable: false, accepted: false };
        pixels = images.map((image) => {
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext('2d');
            context.drawImage(image, 0, 0);
            return context.getImageData(0, 0, canvas.width, canvas.height).data;
        });
    }
    if (JSON.stringify(shapes[0]) !== JSON.stringify(shapes[1]))
        return { shapes, comparable: false, accepted: false };
    const [width, height] = shapes[0];
    if (pixels.some((image) => image.length !== width * height * 4))
        throw new Error('Invalid visual comparison pixel buffer');
    const active = policy && width === policy.width && height === policy.height;
    const limits = active ? atob(policy.limits) : '';
    if (active && limits.length !== width * height)
        throw new Error('Invalid visual tolerance size');
    let changedPixels = 0,
        maximumDelta = 0,
        totalDelta = 0,
        outsideChangedPixels = 0,
        outsideMaximumDelta = 0,
        localLimitViolations = 0,
        alphaChangedPixels = 0;
    for (let i = 0; i < pixels[0].length; i += 4) {
        let delta = 0;
        for (let k = 0; k < 4; k++) {
            const channel = Math.abs(pixels[0][i + k] - pixels[1][i + k]);
            delta = Math.max(delta, channel);
            totalDelta += channel;
        }
        if (!delta) continue;
        changedPixels++;
        maximumDelta = Math.max(maximumDelta, delta);
        if (pixels[0][i + 3] !== pixels[1][i + 3]) alphaChangedPixels++;
        const limit = active ? limits.charCodeAt(i / 4) : 0;
        if (limit === 0) {
            outsideChangedPixels++;
            outsideMaximumDelta = Math.max(outsideMaximumDelta, delta);
        } else if (delta > limit) localLimitViolations++;
    }
    const strict = changedPixels <= 1 && maximumDelta <= 1;
    const withinRasterization =
        active &&
        changedPixels <= policy.maximumChangedPixels &&
        maximumDelta <= policy.maximumDelta &&
        totalDelta <= policy.maximumTotalDelta &&
        outsideChangedPixels <= 1 &&
        outsideMaximumDelta <= 1 &&
        localLimitViolations === 0 &&
        alphaChangedPixels === 0;
    return {
        shapes,
        comparable: true,
        changedPixels,
        maximumDelta,
        totalDelta,
        outsideChangedPixels,
        outsideMaximumDelta,
        localLimitViolations,
        alphaChangedPixels,
        policy: active ? policy.id : 'strict',
        acceptance: strict ? 'strict' : withinRasterization ? 'bounded-rasterization' : 'rejected',
        accepted: Boolean(strict || withinRasterization),
    };
}
