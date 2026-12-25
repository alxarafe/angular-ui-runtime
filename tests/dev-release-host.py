#!/usr/bin/env python3
"""Host orchestration tests; substitute only the Docker-backed commands."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

COMMAND = Path(__file__).resolve().parents[1] / 'bin/dev-release'
SERIES = '0.9.0-beta.2-dev.'

KIT = '''#!/usr/bin/env python3
import base64, hashlib, json, pathlib, subprocess, sys
kit, ledger = map(pathlib.Path, sys.argv[2:])
version = pathlib.Path('VERSION').read_text().strip()
commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
kit.mkdir(); (kit / 'packages').mkdir()
entries = []
for name in ['aur', 'aur-minimal', 'ui-runtime'] + ['ui-theme-' + t for t in ['default', 'alternative', 'cyberpunk', 'vintage', 'high-contrast']]:
    archive = 'alxarafe-' + name + '-' + version + '.tgz'
    data = (name + version).encode()
    (kit / 'packages' / archive).write_bytes(data)
    entries.append(dict(name='@alxarafe/' + name, archive=archive, sha256=hashlib.sha256(data).hexdigest(), integrity='sha512-' + base64.b64encode(hashlib.sha512(data).digest()).decode()))
record = json.dumps(dict(version=version, commit=commit, packages=entries))
(kit / 'CANDIDATE.json').write_text(record)
(ledger / (version + '.json')).write_text(record)
(kit / 'RELEASE-NOTES.md').write_bytes(pathlib.Path('RELEASE-NOTES.md').read_bytes())
(kit / 'DOCUMENTATION-COMMIT').write_text(commit + '\\n')
(kit / 'KIT-SHA256SUMS').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest() + '  ' + str(p.relative_to(kit)) + '\\n' for p in sorted(kit.rglob('*')) if p.is_file()))
'''


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        self.base = self.root / 'distribution'
        (self.base / 'ledger').mkdir(parents=True)
        self.git('init', '-q', '-b', 'dev')
        self.git('config', 'user.name', 'Fixture')
        self.git('config', 'user.email', 'fixture@example.invalid')
        (self.repo / 'bin').mkdir()
        shutil.copy2(COMMAND, self.repo / 'bin/dev-release')
        (self.repo / 'scripts').mkdir()
        shutil.copy2(COMMAND.parent.parent / 'scripts/candidate-notes.py', self.repo / 'scripts/candidate-notes.py')
        (self.repo / 'CHANGELOG.md').write_text('# Changelog\n\n## Development changes\n\n- [initial] Added: Initial change.\n')
        (self.repo / 'VERSION').write_text(SERIES + '1\n')
        (self.repo / '.gitignore').write_text('artifacts/\n')
        self.script('version', '#!/bin/bash\nset -e\nif [[ $# == 1 ]]; then echo "$1" > VERSION; fi\ncat VERSION\n')
        self.script('quick-check', '#!/bin/bash\nmkdir -p artifacts/runs/mock-check\n')
        self.script('pack', '#!/bin/bash\nset -e\n[[ ${FAIL_PACK:-0} != 1 ]] || exit 7\nmkdir -p artifacts/runs/mock-pack-run\n')
        self.script('dev-kit', KIT)
        self.git('add', '.')
        self.git('commit', '-qm', 'fixture')
        self.git('clone', '-q', '--bare', '.', str(self.root / 'remote.git'))
        self.git('remote', 'add', 'origin', str(self.root / 'remote.git'))

    def script(self, name, content):
        path = self.repo / 'bin' / name
        path.write_text(content)
        path.chmod(0o755)

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.repo, text=True).strip()

    def issue(self, success=True, **env):
        result = subprocess.run([str(self.repo / 'bin/dev-release'), '--issue', str(self.base)], cwd=self.repo, env={**os.environ, **env}, text=True, capture_output=True, timeout=30)
        self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)
        return result.stdout + result.stderr

    def latest(self):
        return (self.base / 'latest').read_text().strip()

    def advance(self):
        (self.repo / 'change').write_text('new source')
        self.git('add', 'change')
        self.git('commit', '-qm', 'advance')
        self.git('push', '-q', 'origin', 'dev')

    def test_issue_and_reuse(self):
        source = self.git('rev-parse', 'HEAD')
        self.issue()
        version = SERIES + '2'
        self.assertEqual(self.latest(), version)
        self.assertEqual(self.git('rev-parse', 'refs/aur/candidates/' + version + '^'), source)
        self.assertTrue((self.base / 'evidence' / version / 'artifacts').is_dir())
        self.assertIn('Existing candidate:', self.issue())
        self.assertEqual(len(list((self.base / 'ledger').glob('*.json'))), 1)
        self.assertEqual(self.git('status', '--porcelain'), '')
        self.assertEqual(len(self.git('worktree', 'list').splitlines()), 1)

    def test_accumulated_notes(self):
        self.issue()
        first = self.base / self.latest() / 'RELEASE-NOTES.md'
        self.assertIn('[initial]', first.read_text())
        with (self.repo / 'CHANGELOG.md').open('a') as log:
            log.write('- [second] Fixed: Second change.\n')
        self.git('add', 'CHANGELOG.md')
        self.git('commit', '-qm', 'record change')
        self.advance()
        self.issue()
        second = (self.base / self.latest() / 'RELEASE-NOTES.md').read_text()
        self.assertIn('[second]', second)
        self.assertNotIn('[initial]', second)
        self.assertIn('Existing candidate:', self.issue())

    def test_legacy_candidate(self):
        # Simulate the retained snapshot of a candidate issued before the changelog.
        self.git('rm', 'CHANGELOG.md')
        self.git('commit', '-qm', 'legacy snapshot')
        legacy = self.git('rev-parse', 'HEAD')
        version = SERIES + '2'
        (self.base / 'ledger' / (version + '.json')).write_text(json.dumps({'commit': legacy}))
        (self.repo / 'CHANGELOG.md').write_text('# Changelog\n\n## Development changes\n\n- [initial] Added: Initial change.\n')
        self.git('add', 'CHANGELOG.md')
        self.git('commit', '-qm', 'introduce changelog')
        self.advance()
        self.issue()
        notes = (self.base / self.latest() / 'RELEASE-NOTES.md').read_text()
        self.assertIn('Previous issued candidate: ' + version, notes)
        self.assertIn('[initial]', notes)

    def test_no_new_entries(self):
        self.issue()
        self.advance()
        self.issue()
        notes = (self.base / self.latest() / 'RELEASE-NOTES.md').read_text()
        self.assertIn('No newly recorded consumer-facing changes.', notes)
        self.assertNotIn('[initial]', notes)

    def test_invalid_entries(self):
        self.issue()
        original = (self.repo / 'CHANGELOG.md').read_text()
        for content, message in [
            (original + '- [initial] Fixed: Duplicate.\n', 'Invalid or duplicate changelog entry'),
            (original.replace('Initial change.', 'Rewritten.'), 'Previously issued entry changed or removed'),
            (original.replace('- [initial] Added: Initial change.\n', ''), 'Previously issued entry changed or removed'),
        ]:
            with self.subTest(message=message, content=content):
                (self.repo / 'CHANGELOG.md').write_text(content)
                self.git('add', 'CHANGELOG.md')
                self.git('commit', '-qm', 'invalid record')
                self.git('push', '-q', 'origin', 'dev')
                self.assertIn(message, self.issue(False))
                self.assertEqual(self.latest(), SERIES + '2')

    def test_corruption(self):
        self.issue()
        version = self.latest()
        archive = next((self.base / version / 'packages').glob('*.tgz'))
        archive.write_bytes(b'altered')
        self.issue(False)
        self.assertEqual(self.latest(), version)
        self.assertEqual(len(list((self.base / 'ledger').glob('*.json'))), 1)

    def test_lock(self):
        import fcntl
        with (self.base / 'ledger/.dev-release.lock').open('w') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            self.assertIn('Another issuance is active', self.issue(False))
        self.issue()

    def test_failed_pack_then_retry(self):
        self.issue()
        self.advance()
        self.issue(False, FAIL_PACK='1')
        self.assertEqual(self.latest(), SERIES + '2')
        self.assertTrue(self.git('rev-parse', 'refs/aur/candidates/' + SERIES + '3'))
        self.issue()
        self.assertEqual(self.latest(), SERIES + '4')
        self.assertTrue(list((self.base / 'evidence').glob('.issuance-*')))


if __name__ == '__main__':
    unittest.main(verbosity=2)
