#!/usr/bin/env python3
"""Disposable external AUR consumer; run from the clean runtime checkout using Docker."""
import hashlib
import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

BASE = '65120233950c04f35ce20d4aedcadde49473032e'
NODE = 'node:24.22.2-bookworm-slim@sha256:01d566e8d94d8c619591d78652babfccd3c6992a3dffa9ed5ab39e11cf6c70e9'
BROWSER = 'mcr.microsoft.com/playwright:v1.58.2-noble@sha256:65cefd09a5e943921ecd3a6e5414c603db2eb161e9eb48f2e2ccc63486dc7dc0'
CONSUMER = Path(__file__).resolve().parent

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def sha(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()

def git(*args):
    return subprocess.check_output(['git', *args], text=True).strip()

def logged(command, log, cwd):
    print('Executing:', ' '.join(map(str, command)), flush=True)
    with log.open('w') as stream:
        p = subprocess.Popen(command, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace')
        for line in p.stdout:
            print(line, end='', flush=True)
            stream.write(line)
        return p.wait()

def inventory(directory):
    return [{'path': str(p.relative_to(directory)), 'bytes': p.stat().st_size, 'sha256': sha(p)} for p in sorted(directory.rglob('*')) if p.is_file()]

def verify(directory, entry):
    p = directory / entry['path']
    require(p.is_file() and not p.is_symlink() and p.stat().st_size == entry['bytes'] and sha(p) == entry['sha256'], 'Evidence mismatch: ' + str(p))
    return p

root = Path(git('rev-parse', '--show-toplevel'))
os.chdir(root)
require(git('rev-parse', 'HEAD') == BASE, 'Unexpected AUR base commit.')
require(not git('status', '--porcelain'), 'AUR checkout must be clean.')
require(not CONSUMER.is_relative_to(root), 'Extract the independent consumer outside the AUR checkout.')
parent = root / 'artifacts' / 'diagnostics'
parent.mkdir(parents=True, exist_ok=True)
out = Path(tempfile.mkdtemp(prefix='AUR-CTR-09-ACCEPTANCE-004-', dir=parent))
packages = out / 'packages'
packages.mkdir()
artifacts = out / 'artifacts'
artifacts.mkdir()
source = out / 'consumer-source'
# Explicit independent project inputs, not a copy of the QA testbed or AUR sources.
for name in ['package.json', 'package-lock.json', 'angular.json', 'tsconfig.json', 'build.mjs', 'check.py', 'README.md', 'src', 'browser']:
    p = CONSUMER / name
    if p.is_dir():
        shutil.copytree(p, source / name, ignore=shutil.ignore_patterns('node_modules', 'dist', '__pycache__'))
    else:
        source.mkdir(exist_ok=True)
        shutil.copyfile(p, source / name)
source_inventory = inventory(source)
receipt = {'scope': 'independent external consumer; focused acceptance, not full release verification', 'accepted': False, 'base': BASE, 'status': 'incomplete', 'nodeImage': NODE, 'browserImage': BROWSER, 'consumerSource': source_inventory}

def docker():
    return ['docker','run','--rm','--init','--user',f'{os.getuid()}:{os.getgid()}', '--env','HOME=/tmp','--env','NG_CLI_ANALYTICS=false', '--mount',f'type=bind,src={source},dst=/consumer,readonly', '--mount',f'type=bind,src={packages},dst=/packages,readonly', '--mount',f'type=bind,src={artifacts},dst=/artifacts']

rc = 1
try:
    receipt['packExitCode'] = logged(['./bin/pack'], out / 'pack.log', root)
    require(receipt['packExitCode'] == 0, 'Pack failed.')
    ids = re.findall(r'^AUR execution: (\S+)$', (out / 'pack.log').read_text(), re.M)
    require(len(ids) == 1, 'Expected exactly one pack execution.')
    run = root / 'artifacts' / 'runs' / ids[0]
    manifest_path = run / 'manifest.json'
    manifest = json.loads(manifest_path.read_text())
    require(manifest['id'] == ids[0] and manifest['task'] == 'pack' and manifest['status'] == 'success' and manifest['exitCode'] == 0 and manifest['source']['commit'] == BASE and manifest['environment']['nodeImage'] == NODE and manifest['environment']['browserImage'] == BROWSER, 'Pack manifest is not eligible.')
    shutil.copyfile(manifest_path, out / 'pack-manifest.json')
    receipt['packRun'] = manifest['id']
    receipt['sourceSha256'] = manifest['source']['sha256']
    for entry in manifest['source']['files']:
        verify(run / 'source', entry)
        verify(root, entry)
    package_entries = [e for e in manifest['artifacts'] if '/' not in e['path'] and e['path'].endswith('.tgz')]
    require(len(package_entries) == 7, 'Expected seven APF archives.')
    for entry in package_entries:
        shutil.copyfile(verify(run / 'artifacts', entry), packages / entry['path'])
    receipt['packages'] = package_entries
    receipt['buildExitCode'] = logged(docker() + [NODE,'bash','-c','set -euo pipefail; mkdir /tmp/workspace; cp -a /consumer/. /tmp/workspace/; cd /tmp/workspace; node build.mjs'], out / 'build.log', root)
    require(receipt['buildExitCode'] == 0, 'Independent consumer build failed.')
    build = artifacts / 'build-evidence.json'
    evidence = json.loads(build.read_text())
    require({(e['archive'], e['sha256']) for e in evidence['packages']} == {(e['path'], e['sha256']) for e in package_entries}, 'Consumer archive mismatch.')
    receipt['buildEvidenceSha256'] = sha(build)
    receipt['siteFiles'] = inventory(artifacts / 'site')
    require((artifacts / 'site' / 'index.html').is_file(), 'Site missing.')
    receipt['browserExitCode'] = logged(docker() + ['--platform','linux/amd64','--shm-size=1g','--env','PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1',BROWSER,'bash','-c','set -euo pipefail; mkdir /tmp/browser; cp -a /consumer/browser/. /tmp/browser/; cd /tmp/browser; npm ci --no-audit --no-fund; ./node_modules/.bin/playwright test'], out / 'browser.log', root)
    report = artifacts / 'results.json'
    if report.is_file():
        receipt['resultsSha256'] = sha(report)
        receipt['stats'] = json.loads(report.read_text())['stats']
    require(receipt['browserExitCode'] == 0 and report.is_file(), 'Independent browser verification failed.')
    stats = receipt['stats']
    require(stats['expected'] == 8 and stats['unexpected'] == stats['flaky'] == stats['skipped'] == 0, 'Expected eight passes, no skips or retries.')
    require(inventory(source) == source_inventory and inventory(artifacts / 'site') == receipt['siteFiles'] and sha(build) == receipt['buildEvidenceSha256'], 'Consumer evidence changed.')
    for entry in package_entries:
        verify(packages, entry)
    for entry in manifest['source']['files']:
        verify(root, entry)
    require(not git('status', '--porcelain'), 'AUR checkout changed.')
    receipt['status'] = 'success'
    rc = 0
except (Exception, KeyboardInterrupt) as e:
    receipt['status'] = 'failure'
    receipt['error'] = str(e)
    print('Diagnostic failed:', e, flush=True)
finally:
    receipt['logs'] = [{'path': p.name, 'sha256': sha(p)} for p in sorted(out.glob('*.log'))]
    (out / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
    bundle = out / 'evidence.tar.gz'
    with tarfile.open(bundle, 'w:gz') as archive:
        for p in [out / 'receipt.json', out / 'pack-manifest.json', source, *sorted(out.glob('*.log')), artifacts / 'build-evidence.json', artifacts / 'results.json']:
            if p.exists():
                archive.add(p, arcname=str(p.relative_to(out)))
    print('Diagnostic evidence:', bundle, flush=True)
    print('Browser report and traces:', artifacts, flush=True)
raise SystemExit(rc)
