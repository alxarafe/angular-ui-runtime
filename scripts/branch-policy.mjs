import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDevelopmentVersion } from './release-metadata.mjs';
import { planVersion } from './version.mjs';

// The caller must supply the proposed merge tree, not just the PR head.
export function validateBranchPolicy(read, { event, base, head }) {
    assert.ok(
        ['pull_request', 'push', 'workflow_dispatch'].includes(event),
        'Unsupported branch policy event',
    );
    assert.ok(['main', 'dev'].includes(base), 'Unsupported protected branch');
    if (event === 'pull_request') {
        const allowed = base === 'main' ? /^(release|hotfix)\/.+$/ : /^(feature|fix)\/.+$/;
        assert.match(head, allowed, `Branch ${head} cannot target ${base}`);
    }
    const { current } = planVersion(read);
    if (base === 'main') {
        assert.ok(!isDevelopmentVersion(current), 'Private development version cannot enter main');
        assert.match(current, /-beta\.[1-9]\d*$/, 'Main requires a public beta version');
    }
    return current;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [root, event, base, head, ...extra] = process.argv.slice(2);
    assert.ok(
        root && event && base && extra.length === 0,
        'Usage: branch-policy.mjs ROOT EVENT BASE [HEAD]',
    );
    const version = validateBranchPolicy((path) => readFileSync(join(root, path), 'utf8'), {
        event,
        base,
        head,
    });
    console.log(`Branch policy: PASS (${base}, ${version})`);
}
