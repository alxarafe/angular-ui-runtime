/** SPDX-License-Identifier: Apache-2.0 */
import type { ValuePath } from '../form/form-definition.js';
import { formPathKey } from '../form/value-path.js';
import { createEditorBindingIdentity, type EditorBindingIdentity } from './editor-identity.js';

const owners = new WeakMap<
    object,
    Map<string, { path: ValuePath; identity: EditorBindingIdentity }>
>();
const retired = new WeakSet<EditorBindingIdentity>();

/** Interaction metadata only: no document values, revisions, validation or subscriptions. */
export function documentEditorIdentity(owner: object, path: ValuePath): EditorBindingIdentity {
    let entries = owners.get(owner);
    if (!entries) owners.set(owner, (entries = new Map()));
    // The empty path denotes the document itself, not a field.
    const key = path.length ? formPathKey(path) : '[]';
    let entry = entries.get(key);
    if (!entry) {
        entry = {
            path: path.map((segment) => ({ ...segment })),
            identity: createEditorBindingIdentity(),
        };
        entries.set(key, entry);
    }
    return entry.identity;
}

export function retireDocumentEditors(owner: object, prefix?: ValuePath): void {
    const entries = owners.get(owner);
    if (!entries) return;
    for (const [key, entry] of entries) {
        if (
            prefix?.length &&
            (entry.path.length < prefix.length ||
                formPathKey(entry.path.slice(0, prefix.length)) !== formPathKey(prefix))
        )
            continue;
        retired.add(entry.identity);
        entries.delete(key);
    }
}

export function editorIdentityCurrent(identity: EditorBindingIdentity | undefined): boolean {
    return identity === undefined || !retired.has(identity);
}

type EditorIdentities = readonly (EditorBindingIdentity | undefined)[];

export function editorIdentitiesCurrent(identities: EditorIdentities = []): boolean {
    return identities.every(editorIdentityCurrent);
}

export function sameEditorIdentities(a: EditorIdentities = [], b: EditorIdentities = []): boolean {
    return a.length === b.length && a.every((identity, index) => identity === b[index]);
}
