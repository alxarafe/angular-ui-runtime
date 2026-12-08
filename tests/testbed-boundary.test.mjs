import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import test from 'node:test';

test('QA testbed is private, has independent dependencies and no library source aliases', () => {
    const root = resolve('apps/testbed/src');
    const pkg = JSON.parse(readFileSync('apps/testbed/package.json', 'utf8'));
    const lock = JSON.parse(readFileSync('apps/testbed/package-lock.json', 'utf8'));
    const config = JSON.parse(readFileSync('apps/testbed/tsconfig.json', 'utf8'));
    assert.equal(pkg.private, true);
    assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies);
    assert.equal(config.extends, undefined);
    assert.equal(config.compilerOptions.paths, undefined);
    assert.equal(config.compilerOptions.baseUrl, undefined);
    for (const file of readdirSync(root).filter((name) => name.endsWith('.ts'))) {
        const path = resolve(root, file);
        const text = readFileSync(path, 'utf8');
        for (const [, specifier] of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
            if (specifier.startsWith('.')) {
                assert(
                    resolve(dirname(path), specifier).startsWith(`${root}/`),
                    `Import escapes testbed: ${specifier}`,
                );
            } else {
                assert(
                    [
                        '@angular/common',
                        '@angular/core',
                        '@angular/platform-browser',
                        '@alxarafe/ui-runtime',
                        '@alxarafe/aur',
                        '@alxarafe/ui-theme-default',
                        '@alxarafe/ui-theme-alternative',
                        '@alxarafe/ui-theme-cyberpunk',
                        '@alxarafe/ui-theme-vintage',
                        '@alxarafe/ui-theme-high-contrast',
                    ].includes(specifier),
                    `Nonpublic import: ${specifier}`,
                );
                if (specifier.startsWith('@angular/')) {
                    assert(
                        Object.hasOwn(pkg.dependencies, specifier),
                        `Undeclared Angular dependency: ${specifier}`,
                    );
                    assert.equal(
                        lock.packages[`node_modules/${specifier}`]?.version,
                        pkg.dependencies[specifier],
                        `Angular dependency is not pinned to its installed version: ${specifier}`,
                    );
                }
            }
        }
    }
});
