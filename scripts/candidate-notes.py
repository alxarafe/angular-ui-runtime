#!/usr/bin/env python3
"""Generate deterministic notes from tracked cumulative entries."""
import argparse
import pathlib
import re
import subprocess


def entries(content):
    heading = '\n## Development changes\n'
    if content.count(heading) != 1:
        raise ValueError('Expected exactly one Development changes section')
    section = content.split(heading, 1)[1].split('\n## ', 1)[0]
    result = {}
    for line in section.splitlines():
        if not line.strip():
            continue
        match = re.fullmatch(r'- \[([A-Za-z0-9._-]+)\] (.+)', line)
        if not match or match[1] in result:
            raise ValueError(f'Invalid or duplicate changelog entry: {line}')
        result[match[1]] = line
    return result


def notes(current, previous, version, baseline):
    new = entries(current)
    old = entries(previous) if previous else {}
    for key, line in old.items():
        if new.get(key) != line:
            raise ValueError(f'Previously issued entry changed or removed: {key}')
    changes = [line for key, line in new.items() if key not in old]
    return (f'# Release notes: {version}\n\nPrevious issued candidate: {baseline}\n\n'
            + ('\n'.join(changes) if changes else 'No newly recorded consumer-facing changes.') + '\n')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('version')
    parser.add_argument('baseline')
    parser.add_argument('previous_commit', nargs='?')
    args = parser.parse_args()
    previous = ''
    if args.previous_commit:
        previous = subprocess.check_output(['git', 'show', args.previous_commit + ':CHANGELOG.md'], text=True)
    pathlib.Path('RELEASE-NOTES.md').write_text(notes(pathlib.Path('CHANGELOG.md').read_text(), previous, args.version, args.baseline))


if __name__ == '__main__':
    main()
