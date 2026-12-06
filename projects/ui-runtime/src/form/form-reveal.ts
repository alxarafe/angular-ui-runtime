/** SPDX-License-Identifier: Apache-2.0 */
import type { FormDefinition, ValuePath } from './form-definition.js';
import { formPathKey } from './value-path.js';

/** A later reveal, including an unrecognized path, supersedes an earlier scheduled focus. */
export class FormRevealLifetime {
    private generation = 0;
    begin(): () => boolean {
        const generation = ++this.generation;
        return () => this.generation === generation;
    }
}

/** Resolve only effective collection paths; the longest matching typed prefix wins. */
export function revealCollection(definition: FormDefinition, path: ValuePath) {
    return (definition.collections ?? [])
        .filter(
            (item) =>
                !item.excluded &&
                item.path.length <= path.length &&
                formPathKey(path.slice(0, item.path.length)) === formPathKey(item.path),
        )
        .sort((a, b) => b.path.length - a.path.length)[0];
}

/** A projected application component may itself contain a form with the same field id. */
export function isOwnedFormField(node: HTMLElement, owner: HTMLElement, id: string): boolean {
    return node.dataset['aurField'] === id && node.closest('aur-form') === owner;
}
