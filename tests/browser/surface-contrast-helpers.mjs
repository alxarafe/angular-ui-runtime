// Solid base colors only: gradients, shadows and opacity require separate review.
export async function solidPair(locator) {
    return locator.evaluate((node) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        const rgba = (color) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            return Array.from(context.getImageData(0, 0, 1, 1).data);
        };
        const color = rgba(getComputedStyle(node).color);
        for (let ancestor = node; ancestor; ancestor = ancestor.parentElement) {
            const background = rgba(getComputedStyle(ancestor).backgroundColor);
            if (background[3] === 255) return { color, background };
            if (background[3] !== 0) throw new Error('Translucent base color');
        }
        throw new Error('Expected an opaque base surface');
    });
}

export function solidContrast({ color, background }) {
    const luminance = (channels) =>
        channels
            .slice(0, 3)
            .map((channel) => channel / 255)
            .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
            .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    if (color[3] !== 255 || background[3] !== 255) throw new Error('Expected opaque colors');
    const a = luminance(color);
    const b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
