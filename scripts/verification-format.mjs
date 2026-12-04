/** Format the fixed snapshot, then apply only changes whose live inputs still match. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { atomicJSON, inventory } from './verification-run.mjs';

execFileSync(
    'node_modules/.bin/prettier',
    [
        '--config',
        '.prettierrc.json',
        '--ignore-path',
        '.prettierignore',
        '--write',
        'projects',
        'packages',
        'scripts',
        'apps',
        'tests',
        '.github',
    ],
    { stdio: 'inherit' },
);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const changes = inventory('/run/source').flatMap((before) => {
    const bytes = readFileSync(before.path);
    return sha(bytes) === before.sha256
        ? []
        : [{ path: before.path, before: before.sha256, after: sha(bytes) }];
});
for (const file of changes) {
    if (sha(readFileSync(join('/project', file.path))) !== file.before)
        throw new Error(`Live input changed during formatting: ${file.path}`);
    const artifact = join('/artifacts/formatted', file.path);
    mkdirSync(dirname(artifact), { recursive: true });
    copyFileSync(file.path, artifact);
}
atomicJSON('/artifacts/format-changes.json', changes);
for (const file of changes) copyFileSync(file.path, join('/project', file.path));
