import { test, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const themes = ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast'];
const measure = (table) =>
    table.evaluate((node) => {
        const rect = (el) => {
            const { width, height, x, y } = el.getBoundingClientRect();
            const css = getComputedStyle(el);
            return {
                width,
                height,
                x,
                y,
                clientWidth: el.clientWidth,
                scrollWidth: el.scrollWidth,
                overflowWrap: css.overflowWrap,
                whiteSpace: css.whiteSpace,
                wordBreak: css.wordBreak,
                minWidth: css.minWidth,
                tableLayout: css.tableLayout,
                padding: css.padding,
                overflowX: css.overflowX,
                fontSize: css.fontSize,
                lineHeight: css.lineHeight,
            };
        };
        const ancestors = [];
        for (let el = node; el; el = el.parentElement) {
            ancestors.push({ tag: el.tagName, className: el.className, ...rect(el) });
        }
        const cells = [...node.querySelectorAll('th,td')].map((cell) => {
            const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
            const words = [];
            while (walker.nextNode()) {
                const text = walker.currentNode;
                for (const match of text.data.matchAll(/\S+/g)) {
                    const range = document.createRange();
                    range.setStart(text, match.index);
                    range.setEnd(text, match.index + match[0].length);
                    words.push({
                        text: match[0],
                        fragments: [...range.getClientRects()].map((r) => ({
                            width: r.width,
                            height: r.height,
                            y: r.y,
                        })),
                    });
                }
            }
            return {
                text: cell.textContent.trim(),
                ...rect(cell),
                words,
                controls: [...cell.querySelectorAll('button,input,select,textarea')].map(rect),
            };
        });
        return {
            viewport: innerWidth,
            documentWidth: document.documentElement.scrollWidth,
            ancestors,
            cells,
        };
    });

for (const scenario of ['list-ports', 'grid']) {
    test(`responsive diagnostic: ${scenario}`, async ({ page }, info) => {
        await page.goto(`/default-theme/?scenario=${scenario}`);
        const directory = `/artifacts/testbed/grid-responsive-diagnostic/${info.project.name}/${scenario}`;
        await mkdir(directory, { recursive: true });
        for (const theme of themes) {
            await page.getByRole('button', { name: theme, exact: true }).click();
            const names =
                scenario === 'grid'
                    ? ['First rows']
                    : ['Responsive diagnostic list', 'Legacy list'];
            for (const name of names) {
                const table = page.getByRole('table', { name, exact: true });
                await expect(table).toBeVisible();
                const host = table.locator(
                    'xpath=ancestor::*[self::aur-list-grid or self::aur-detail-grid][1]',
                );
                await expect(host).toHaveClass(new RegExp(`(?:^|\\s)theme-${theme}(?:\\s|$)`));
                const region = host.getByRole('region', { name, exact: true });
                const result = {};
                const original = await host.evaluate((el) => el.getAttribute('style'));
                try {
                    for (const mode of [
                        'original',
                        'inherited-anywhere',
                        'break-word',
                        'normal',
                        'explicit-anywhere',
                    ]) {
                        await host.evaluate(
                            (el, { mode, original }) => {
                                if (original === null) el.removeAttribute('style');
                                else el.setAttribute('style', original);
                                if (mode !== 'original')
                                    el.style.setProperty('overflow-wrap', 'anywhere');
                                if (['break-word', 'normal', 'explicit-anywhere'].includes(mode)) {
                                    el.style.setProperty(
                                        '--aur-grid-overflow-wrap',
                                        mode === 'explicit-anywhere' ? 'anywhere' : mode,
                                    );
                                }
                            },
                            { mode, original },
                        );
                        result[mode] = await measure(table);
                        if (mode === 'inherited-anywhere') {
                            const sample = result[mode];
                            expect(sample.documentWidth).toBeLessThanOrEqual(sample.viewport);
                            for (const cell of sample.cells) {
                                expect(cell.overflowWrap).toBe('break-word');
                                expect(cell.scrollWidth).toBeLessThanOrEqual(cell.clientWidth + 1);
                                for (const control of cell.controls) {
                                    expect(control.x).toBeGreaterThanOrEqual(cell.x - 1);
                                    expect(control.x + control.width).toBeLessThanOrEqual(
                                        cell.x + cell.width + 1,
                                    );
                                }
                                for (const word of cell.words) {
                                    expect(
                                        new Set(word.fragments.map((fragment) => fragment.y)).size,
                                        word.text,
                                    ).toBeLessThanOrEqual(1);
                                }
                            }
                        }
                        if (mode === 'explicit-anywhere') {
                            expect(
                                result[mode].cells.every(
                                    (cell) => cell.overflowWrap === 'anywhere',
                                ),
                            ).toBe(true);
                        }
                        await region.screenshot({
                            path: `${directory}/${theme}-${name}-${mode}.png`,
                            animations: 'disabled',
                        });
                        await region.focus();
                        await expect(region).toBeFocused();
                        if (
                            mode === 'inherited-anywhere' &&
                            name === 'Responsive diagnostic list' &&
                            info.project.name === 'mobile'
                        ) {
                            await region.evaluate((el) => {
                                el.scrollLeft = 0;
                            });
                            await region.press('ArrowRight');
                            await expect
                                .poll(() => region.evaluate((el) => el.scrollLeft))
                                .toBeGreaterThan(0);
                        }
                        await region.evaluate((el) => {
                            el.scrollLeft = el.scrollWidth;
                        });
                        result[mode].scrollEnd = await region.evaluate((el) => ({
                            left: el.scrollLeft,
                            max: el.scrollWidth - el.clientWidth,
                        }));
                        await region.evaluate((el) => {
                            el.scrollLeft = 0;
                        });
                    }
                } finally {
                    await host.evaluate((el, original) => {
                        if (original === null) el.removeAttribute('style');
                        else el.setAttribute('style', original);
                    }, original);
                }
                const corrected = result['inherited-anywhere'];
                expect(corrected.scrollEnd.left).toBeCloseTo(corrected.scrollEnd.max, 0);
                expect(corrected.ancestors[0].width).toBeCloseTo(
                    result['break-word'].ancestors[0].width,
                    0,
                );
                if (name === 'Legacy list') {
                    expect(corrected.ancestors[0].width).toBeCloseTo(
                        result.original.ancestors[0].width,
                        0,
                    );
                }
                if (name === 'Responsive diagnostic list' && info.project.name === 'mobile') {
                    expect(corrected.scrollEnd.max).toBeGreaterThan(0);
                    expect(corrected.ancestors[0].height).toBeLessThan(
                        result['explicit-anywhere'].ancestors[0].height,
                    );
                }
                await writeFile(
                    `${directory}/${theme}-${name}.json`,
                    JSON.stringify(result, null, 2),
                );
            }
        }
    });
}
