/** SPDX-License-Identifier: Apache-2.0 */
import type { ValuePath } from './form-definition.js';

type PathPart = readonly ['property' | 'row', string];

/** Read only own declarative data, independently of array methods and enumerability. */
function readFormPath(path: ValuePath): readonly PathPart[] {
    if (
        !Array.isArray(path) ||
        !path.length ||
        Object.getPrototypeOf(path) !== Array.prototype ||
        Reflect.ownKeys(path).length !== path.length + 1
    )
        throw new Error('Invalid field path');
    const parts: PathPart[] = [];
    for (let index = 0; index < path.length; index++) {
        const entry = Object.getOwnPropertyDescriptor(path, String(index));
        if (!entry || !Object.hasOwn(entry, 'value')) throw new Error('Invalid field path');
        const segment = entry.value;
        if (
            !segment ||
            typeof segment !== 'object' ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(segment)) ||
            Reflect.ownKeys(segment).length !== 2
        )
            throw new Error('Invalid field path');
        const kind = Object.getOwnPropertyDescriptor(segment, 'kind');
        if (
            !kind ||
            !Object.hasOwn(kind, 'value') ||
            (kind.value !== 'property' && kind.value !== 'row')
        )
            throw new Error('Invalid field path');
        const identity = Object.getOwnPropertyDescriptor(
            segment,
            kind.value === 'property' ? 'name' : 'key',
        );
        if (
            !identity ||
            !Object.hasOwn(identity, 'value') ||
            typeof identity.value !== 'string' ||
            !identity.value.trim()
        )
            throw new Error('Invalid form identity');
        parts.push([kind.value, identity.value]);
    }
    return parts;
}

export function formPathKey(path: ValuePath): string {
    return JSON.stringify(readFormPath(path));
}

/** Detached path with exactly the same identity as the admitted path key. */
export function snapshotFormPath(path: ValuePath): ValuePath {
    return Object.freeze(
        readFormPath(path).map(([kind, identity]) =>
            Object.freeze(
                kind === 'property'
                    ? { kind: 'property' as const, name: identity }
                    : { kind: 'row' as const, key: identity },
            ),
        ),
    );
}
