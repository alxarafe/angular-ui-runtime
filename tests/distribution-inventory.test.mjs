import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyDistributionInventory } from '../scripts/distribution-inventory.mjs';
import { archiveName, distributionPackages } from '../scripts/package-metadata.mjs';

test('current inventory requires every package identity and both archive digests', (t) => {
    const directory = mkdtempSync(join(tmpdir(), 'aur-inventory-'));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const packages = distributionPackages.map(({ name, version }) => {
        const archive = archiveName({ name, version });
        writeFileSync(join(directory, archive), archive);
        return {
            name,
            version,
            archive,
            sha256: createHash('sha256').update(archive).digest('hex'),
            integrity: 'sha512-' + createHash('sha512').update(archive).digest('base64'),
        };
    });
    verifyDistributionInventory(packages, directory);
    assert.throws(() => verifyDistributionInventory(packages.slice(1), directory), /Incomplete/);
    assert.throws(
        () => verifyDistributionInventory([packages[1], ...packages.slice(1)], directory),
        /Missing or duplicate/,
    );
    for (const [field, value, error] of [
        ['archive', '../unexpected.tgz', /identity/],
        ['version', '0.0.0', /identity/],
        ['sha256', 'invalid', /integrity/],
        ['integrity', 'invalid', /integrity/],
    ]) {
        assert.throws(
            () =>
                verifyDistributionInventory(
                    [{ ...packages[0], [field]: value }, ...packages.slice(1)],
                    directory,
                ),
            error,
        );
    }
    writeFileSync(join(directory, packages[0].archive), 'changed');
    assert.throws(() => verifyDistributionInventory(packages, directory), /integrity/);
});
