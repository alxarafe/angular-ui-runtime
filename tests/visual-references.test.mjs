import assert from 'node:assert/strict';
import test from 'node:test';
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import {
    inventory,
    prepare,
    finish,
    verifyInputs,
    verifyVisualReferences,
    visualReferencePath,
} from '../scripts/verification-run.mjs';

const receipt = JSON.parse(readFileSync(join(visualReferencePath, 'manifest.json')));
function fixture(t) {
    const root = mkdtempSync(join(tmpdir(), 'aur-visual-input-test-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    return root;
}
const metadata = {
    id: 'visual-test',
    task: 'check',
    commit: 'fixture',
    status: '',
    theme: 'all',
    environment: { browserImage: receipt.environment.image },
};

test('visual references: the reviewed bundle has real images, pinned provenance and unchanged design approval status', () => {
    const result = verifyVisualReferences(visualReferencePath, receipt.environment.image);
    assert.equal(result.id, 'official-themes-common-control-geometry-001');
    assert.equal(result.provenance.captureSourceCommit, '142a2e9f9c2c6c3c1da74cda6bfa69a227cce5dd');
    assert.equal(
        result.provenance.captureSourceTreeSha256,
        '868d5abcb1688b44ba0c91eae120e3a4a441faeb007db132fcc57008d5460975',
    );
    assert.match(result.provenance.captureSourceStatus, / M packages\/themes\/default\/theme\.css/);
    assert.equal(result.provenance.previousReference.id, 'official-themes-high-contrast-001');
    assert.equal(
        result.provenance.previousReference.manifestSha256,
        '30ad89541aa9eaf640b9c965b98d4cede68c69953111281fb694f18226e12d45',
    );
    assert.equal(
        result.provenance.previousReference.captureSourceCommit,
        'fb52210abc56662b814bb7585a5ce22c6fe410ff',
    );
    assert.match(result.provenance.preservedFrom, /AUR-001G4B-fix02-visual\.tar\.gz/);
    assert.deepEqual(result.provenance.updatedFiles, [
        'desktop/alternative/evidence.json',
        'desktop/alternative/full-page.png',
        'desktop/default/evidence.json',
        'desktop/default/full-page.png',
        'mobile/alternative/evidence.json',
        'mobile/alternative/full-page.png',
        'mobile/default/evidence.json',
        'mobile/default/full-page.png',
    ]);
    for (const [path, height] of [
        ['desktop/default/full-page.png', 2545],
        ['desktop/alternative/full-page.png', 2507],
        ['mobile/default/full-page.png', 3688],
        ['mobile/alternative/full-page.png', 3613],
    ]) {
        assert.equal(readFileSync(join(visualReferencePath, path)).readUInt32BE(20), height, path);
    }
    assert.equal(result.visualApproval, 'pending human review');
    assert.equal(receipt.files.length, 38);
    assert.equal(receipt.comparedImages, 20);
    assert.equal(inventory(visualReferencePath).length, 39);
});

test('visual references: missing inputs produce an actionable diagnostic instead of stat /visual', (t) => {
    const root = fixture(t);
    assert.throws(
        () => verifyVisualReferences(root),
        (error) => {
            assert.equal(error.code, 'VISUAL_REFERENCES_MISSING');
            assert.match(error.message, /manifest.json/);
            assert.match(
                error.message,
                /Restore tests\/visual-references\/official-themes from Git/,
            );
            assert.match(error.message, /Comparisons are not skipped/);
            return true;
        },
    );
});

test('visual references: missing, corrupted and empty references cannot pass admission', (t) => {
    const root = fixture(t);
    for (const mode of ['missing', 'corrupted', 'empty-inventory', 'empty-png']) {
        const bundle = join(root, mode);
        cpSync(visualReferencePath, bundle, { recursive: true });
        const image = join(bundle, 'desktop/default/viewport.png');
        const manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json')));
        if (mode === 'missing') rmSync(image);
        else if (mode === 'corrupted') writeFileSync(image, 'corrupted');
        else if (mode === 'empty-inventory') manifest.files = [];
        else {
            writeFileSync(image, '');
            const file = manifest.files.find((f) => f.path === 'desktop/default/viewport.png');
            file.bytes = 0;
            file.sha256 = createHash('sha256').update('').digest('hex');
        }
        writeFileSync(join(bundle, 'manifest.json'), JSON.stringify(manifest));
        assert.throws(
            () => verifyVisualReferences(bundle),
            /Missing visual references|Invalid visual references/,
            mode,
        );
    }
    assert.throws(
        () => verifyVisualReferences(visualReferencePath, 'other image'),
        /browser image differs/,
    );
});

test('visual references: preparation uses the fixed snapshot with no previous artifacts or /visual mount', (t) => {
    const root = fixture(t);
    const source = join(root, 'repository');
    const liveBundle = join(source, visualReferencePath);
    cpSync(visualReferencePath, liveBundle, { recursive: true });
    const run = join(root, 'run');
    assert(!existsSync(join(root, 'artifacts')));
    const manifest = prepare(
        run,
        source,
        inventory(source).map((f) => f.path),
        metadata,
        [
            {
                from: join(run, 'source', visualReferencePath),
                destination: 'icons/before',
                role: 'versioned-visual-reference',
                origin: `source:${visualReferencePath}`,
            },
        ],
    );
    writeFileSync(join(liveBundle, 'desktop/default/viewport.png'), 'later live edit');
    verifyInputs(run);
    verifyVisualReferences(join(run, 'artifacts/icons/before'), receipt.environment.image);
    assert.equal(manifest.external.entries[0].role, 'versioned-visual-reference');
    assert.equal(manifest.external.entries[0].referenceBundle.id, receipt.id);
    assert.equal(manifest.external.files.length, 39);
    assert.equal(manifest.accepted, false, 'Reference preparation is not test acceptance');
});

test('visual references: missing bundles persist their diagnostic and cannot create acceptance', (t) => {
    const root = fixture(t);
    const source = join(root, 'repository');
    mkdirSync(source);
    writeFileSync(join(source, 'input.txt'), 'source');
    const run = join(root, 'run');
    assert.throws(
        () =>
            prepare(run, source, ['input.txt'], metadata, [
                {
                    from: join(run, 'source', visualReferencePath),
                    destination: 'icons/before',
                    role: 'versioned-visual-reference',
                    origin: `source:${visualReferencePath}`,
                },
            ]),
        /Missing visual references/,
    );
    const result = finish(run, 1);
    assert.equal(result.preparationError.code, 'VISUAL_REFERENCES_MISSING');
    assert.equal(result.status, 'failure');
    assert.equal(result.accepted, false);
    assert.deepEqual(inventory(join(run, 'artifacts')), []);
});
