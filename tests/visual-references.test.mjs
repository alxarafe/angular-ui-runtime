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
    assert.equal(result.id, 'official-themes-high-contrast-001');
    assert.equal(result.provenance.captureSourceCommit, 'fb52210abc56662b814bb7585a5ce22c6fe410ff');
    assert.equal(
        result.provenance.captureSourceTreeSha256,
        'ed435d5c5859c9720359161c5333e847a3c504895655648d621e3a29a121cc0b',
    );
    assert.match(
        result.provenance.captureSourceStatus,
        / A projects\/ui-runtime\/src\/theme\/icon-names\.ts/,
    );
    assert.equal(result.provenance.previousReference.id, 'official-themes-alternative-002');
    assert.equal(
        result.provenance.previousReference.manifestSha256,
        'e496c0f1966008b02054a2ccdd6c00a3ddd90c920c20557d32d7d69872723932',
    );
    assert.equal(
        result.provenance.previousReference.captureSourceCommit,
        '3db1e863582dd864c1a6fe4df370456c8d80bde2',
    );
    assert.match(result.provenance.preservedFrom, /20261213T094016Z-check-QmAlTJ/);
    assert.deepEqual(result.provenance.updatedFiles, [
        'desktop/high-contrast/date-control.png',
        'desktop/high-contrast/evidence.json',
        'desktop/high-contrast/full-page.png',
        'desktop/high-contrast/time-control.png',
        'desktop/high-contrast/viewport.png',
        'mobile/high-contrast/date-control.png',
        'mobile/high-contrast/evidence.json',
        'mobile/high-contrast/full-page.png',
        'mobile/high-contrast/time-control.png',
        'mobile/high-contrast/viewport.png',
    ]);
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
