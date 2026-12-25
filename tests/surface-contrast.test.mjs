import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// These are the current official static palette inputs, not public token defaults.
const paletteNames = [
    'background',
    'surface',
    'text',
    'muted',
    'border',
    'accent',
    'on-accent',
    'link',
    'code',
    'focus',
];

function luminance(hex) {
    const digits = hex.slice(1);
    const expanded =
        digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits;
    const channels = expanded.match(/../g).map((pair) => Number.parseInt(pair, 16) / 255);
    return channels
        .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
        .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
}

test('official solid palette inputs retain readable base foreground/background pairs', () => {
    for (const theme of ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']) {
        const css = readFileSync(`packages/themes/${theme}/theme.css`, 'utf8');
        const colors = Object.fromEntries(
            paletteNames.map((name) => {
                const pattern =
                    theme === 'default'
                        ? `--_aur-default-legacy-${name}: var\\(--theme-${name}, (#[0-9a-f]{3,6})\\);`
                        : `--theme-${name}: (#[0-9a-f]{3,6});`;
                const match = css.match(new RegExp(pattern, 'i'));
                assert.ok(match, `${theme}: missing static palette input ${name}`);
                assert.match(match[1], /^#(?:[\da-f]{3}|[\da-f]{6})$/i);
                return [name, match[1]];
            }),
        );
        for (const [foreground, background, minimum] of [
            ['text', 'background', 4.5],
            ['text', 'surface', 4.5],
            ['text', 'code', 4.5],
            ['muted', 'surface', 4.5],
            ['muted', 'code', 4.5],
            ['link', 'surface', 4.5],
            ['on-accent', 'accent', 4.5],
            ['border', 'surface', 3],
            ['focus', 'surface', 3],
        ]) {
            const a = luminance(colors[foreground]);
            const b = luminance(colors[background]);
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            assert.ok(ratio >= minimum, `${theme}: ${foreground}/${background} = ${ratio}`);
        }
    }
});
