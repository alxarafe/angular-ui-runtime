import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, cpSync, realpathSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
const work = process.cwd();
const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const run = (command, args) => execFileSync(command, args, { stdio: 'inherit' });
const archives = readdirSync('/packages').filter(name => name.endsWith('.tgz')).sort();
assert.equal(archives.length, 7);
const lock = readFileSync('package-lock.json', 'utf8');
const locked = JSON.parse(lock).packages;
const installed = () => JSON.parse(readFileSync('node_modules/.package-lock.json', 'utf8')).packages;
run('npm', ['ci', '--no-audit', '--no-fund']);
const before = installed();
run('npm', ['install', '--no-save', '--strict-peer-deps', '--no-audit', '--no-fund', ...archives.map(name => '/packages/' + name)]);
assert.equal(readFileSync('package-lock.json', 'utf8'), lock);
const after = installed();
const additions = Object.keys(after).filter(key => !Object.hasOwn(before, key));
assert.equal(additions.length, 7);
assert(additions.every(key => /^node_modules\/@alxarafe\/(aur|ui-runtime|ui-theme-(default|alternative|cyberpunk|vintage|high-contrast))$/.test(key)));
for (const [key, entry] of Object.entries(before)) {
    assert(locked[key] && after[key], 'Dependency removed or absent from lock: ' + key);
    for (const field of ['version','resolved','integrity']) {
        assert.equal(entry[field], locked[key][field], key + ' before: ' + field);
        assert.equal(after[key][field], locked[key][field], key + ' after: ' + field);
    }
}
const packages = additions.sort().map(key => {
    const path = realpathSync(resolve(key));
    assert(path.startsWith(work + '/node_modules/'), 'Noninstalled package: ' + path);
    const p = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8'));
    const archive = p.name.replace(/^@/, '').replace('/', '-') + '-' + p.version + '.tgz';
    assert(archives.includes(archive));
    return { name: p.name, version: p.version, archive, sha256: sha('/packages/' + archive), installedPath: path };
});
run('npm', ['run', 'build']);
cpSync('dist/browser', '/artifacts/site', {recursive:true});
writeFileSync('/artifacts/build-evidence.json', JSON.stringify({packages, preservedDependencies: Object.keys(before).length, lockfileSha256: sha('package-lock.json'), node: process.version}, null, 2) + '\n');
