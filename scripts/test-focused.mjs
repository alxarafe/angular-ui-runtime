/** SPDX-License-Identifier: Apache-2.0 */
import { lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

/** Resolve explicit suite stems; never allow an empty or ambiguous focused run. */
export function focusedTestFiles(root, suites) {
    if (!Array.isArray(suites) || !suites.length) throw new Error('Select at least one test suite');
    const seen = new Set();
    return suites.map((suite) => {
        if (typeof suite !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$(?![\s\S])/.test(suite))
            throw new Error('Invalid test suite name');
        if (seen.has(suite)) throw new Error(`Duplicate test suite: ${suite}`);
        seen.add(suite);
        const path = `tests/${suite}.test.mjs`;
        let stat;
        try {
            stat = lstatSync(join(root, path));
        } catch (error) {
            if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
        }
        if (!stat?.isFile()) throw new Error(`Unknown test suite: ${suite}`);
        return path;
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try {
        const files = focusedTestFiles(process.cwd(), process.argv.slice(2));
        const result = spawnSync(
            process.execPath,
            ['--import', '@angular/compiler', '--test', ...files],
            {
                stdio: 'inherit',
            },
        );
        if (result.error) throw result.error;
        process.exitCode = result.status ?? 1;
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
