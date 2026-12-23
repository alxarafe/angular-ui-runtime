import assert from 'node:assert/strict';

export const versionPattern =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)-(?:alpha\.[1-9]\d*|beta\.[1-9]\d*(?:-dev\.[1-9]\d*)?)$/;
export const isDevelopmentVersion = (version) =>
    versionPattern.test(version) && /-dev\.[1-9]\d*$/.test(version);
const publicConfig = Object.freeze({
    access: 'public',
    tag: 'beta',
    registry: 'https://registry.npmjs.org/',
});

// Validate publication metadata only; this helper never authorizes or performs publication.
export function assertPublicBetaMetadata(pkg) {
    assert.match(pkg.version, versionPattern);
    assert.ok(!isDevelopmentVersion(pkg.version), 'Development versions cannot be published');
    assert.equal(pkg.private, false);
    assert.deepEqual(pkg.publishConfig, publicConfig);
}

export function assertDistributionMetadata(pkg) {
    assert.match(pkg.version, versionPattern);
    if (isDevelopmentVersion(pkg.version)) {
        assert.equal(pkg.private, true);
        assert.equal(pkg.publishConfig, undefined);
    } else assertPublicBetaMetadata(pkg);
}

export function setDistributionMetadata(pkg) {
    assert.match(pkg.version, versionPattern);
    pkg.private = isDevelopmentVersion(pkg.version);
    if (pkg.private) delete pkg.publishConfig;
    else pkg.publishConfig = { ...publicConfig };
}
