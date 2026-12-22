/** Verify the current distribution against its authoritative package metadata. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { archiveName, distributionPackages } from './package-metadata.mjs';

export function verifyDistributionInventory(packages, directory) {
    if (!Array.isArray(packages) || packages.length !== distributionPackages.length)
        throw new Error('Incomplete distribution inventory');
    for (const expected of distributionPackages) {
        const matches = packages.filter((pkg) => pkg.name === expected.name);
        if (matches.length !== 1) throw new Error(`Missing or duplicate package: ${expected.name}`);
        const [pkg] = matches;
        if (pkg.version !== expected.version || pkg.archive !== archiveName(expected))
            throw new Error(`Unexpected package identity: ${expected.name}`);
        const bytes = readFileSync(join(directory, pkg.archive));
        if (
            createHash('sha256').update(bytes).digest('hex') !== pkg.sha256 ||
            'sha512-' + createHash('sha512').update(bytes).digest('base64') !== pkg.integrity
        )
            throw new Error(`Package integrity mismatch: ${pkg.archive}`);
    }
}
