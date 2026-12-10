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
    assert.equal(result.id, 'official-themes-default-review-001b');
    assert.equal(result.provenance.captureSourceCommit, '80b35c2b2de81694cbe0f3a8ff8d7987c76958ca');
    assert.equal(
        result.provenance.captureSourceTreeSha256,
        'b8a5b748cddefae90fafa51795e219536cac67a7c3dc4a5a89bd4cfe257e216f',
    );
    assert.match(result.provenance.captureSourceStatus, / M packages\/themes\/default\/theme\.css/);
    assert.equal(result.provenance.previousReference.id, 'official-themes-accessibility-001d');
    assert.equal(
        result.provenance.previousReference.manifestSha256,
        '2f4a17a9c07b2bee77bb3cc932fa81cfdea12509176bc128297ef3929ae51957',
    );
    assert.equal(
        result.provenance.previousReference.captureSourceCommit,
        '58d07084a8505d00aa2b8e3be62324c4200e0d16',
    );
    assert.match(result.provenance.preservedFrom, /20261210T113546Z-check-FBhdpz/);
    assert.equal(result.provenance.supersededCandidate.id, 'official-themes-default-review-001');
    assert.equal(
        result.provenance.supersededCandidate.manifestSha256,
        '12a37416e8e290ee956f2d3f3f903b07a209b885d4df7340a2b360ab34dd4808',
    );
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
