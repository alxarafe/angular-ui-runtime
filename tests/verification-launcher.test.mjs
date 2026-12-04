import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import {
    chmodSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

test(
    'verification launcher: cancellation still stops its own container during finalization',
    { timeout: 10000 },
    async (t) => {
        const root = mkdtempSync(join(tmpdir(), 'aur-launcher-test-'));
        const bin = join(root, 'bin');
        mkdirSync(bin);
        // Docker is a deterministic subprocess stand-in here, not a nested Docker daemon.
        // The test itself runs inside the pinned Node container through bin/test.
        const launcher = process.env.AUR_VERIFICATION_LAUNCHER ?? resolve('bin/run');
        writeFileSync(join(bin, 'run'), readFileSync(launcher));
        writeFileSync(
            join(bin, 'git'),
            `#!/bin/sh
case "$*" in
  *ls-files*) printf 'scripts/verification-run.mjs\\0' ;;
  *rev-parse*) printf '%s\\n' fixture ;;
esac
`,
        );
        writeFileSync(
            join(bin, 'docker'),
            `#!/bin/sh
if [ "$1" = stop ]; then
  printf '%s\\n' "$*" >> "$AUR_LAUNCHER_FIXTURE/stop.log"
  kill -TERM "$(cat "$AUR_LAUNCHER_FIXTURE/finalizer.pid")"
  exit 0
fi
phase=''
id=''
while [ "$#" -gt 0 ]; do
  case "$1" in
    --name) shift; phase="$1" ;;
    AUR_RUN_ID=*) id="$(printf '%s' "$1" | cut -d= -f2-)" ;;
  esac
  shift
done
run="$AUR_LAUNCHER_FIXTURE/artifacts/runs/$id"
case "$phase" in
  *-prepare)
    mkdir -p "$run/source/scripts" "$run/external"
    printf '%s\\n' fixture > "$run/source/scripts/verification-run.mjs"
    ;;
  *-finalize)
    echo $$ > "$AUR_LAUNCHER_FIXTURE/finalizer.pid"
    trap 'exit 0' TERM
    echo FINALIZER_READY
    while :; do sleep 0.1; done
    ;;
esac
`,
        );
        chmodSync(join(bin, 'git'), 0o755);
        chmodSync(join(bin, 'docker'), 0o755);
        const runner = spawn('bash', [join(bin, 'run'), 'format-check'], {
            detached: true,
            env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, AUR_LAUNCHER_FIXTURE: root },
        });
        t.after(() => {
            try {
                process.kill(-runner.pid, 'SIGKILL');
            } catch (error) {
                if (error.code !== 'ESRCH') throw error;
            }
            rmSync(root, { recursive: true, force: true });
        });
        let output = '';
        let signalled = false;
        runner.stderr.on('data', () => {});
        runner.stdout.on('data', (data) => {
            output += data.toString();
            if (!signalled && output.includes('FINALIZER_READY')) {
                signalled = true;
                runner.kill('SIGTERM');
            }
        });
        const result = await new Promise((resolve) =>
            runner.once('exit', (code, signal) => resolve({ code, signal })),
        );
        assert.equal(signalled, true, output);
        assert(
            existsSync(join(root, 'stop.log')),
            'Finalization cancellation must stop its own container',
        );
        assert.match(readFileSync(join(root, 'stop.log'), 'utf8'), /aur-.*-finalize/);
        assert.equal(result.code, 143);
    },
);
