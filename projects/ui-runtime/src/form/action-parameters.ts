/** SPDX-License-Identifier: Apache-2.0 */
import type {
    ActionParameterBinding,
    ContextAction,
    FormDefinition,
    PathSegment,
    ValuePath,
} from './form-definition.js';
import { formPathKey } from './value-path.js';

const flags = ['required', 'nullable', 'allowDeferred'] as const;
const members = ['name', 'path', ...flags];

/** Declarative arrays must not override iteration or hide missing entries. */
function denseDataArray(value: unknown): boolean {
    if (
        !Array.isArray(value) ||
        Object.getPrototypeOf(value) !== Array.prototype ||
        Reflect.ownKeys(value).length !== value.length + 1
    )
        return false;
    for (let index = 0; index < value.length; index++) {
        const entry = Object.getOwnPropertyDescriptor(value, String(index));
        if (!entry || !Object.hasOwn(entry, 'value')) return false;
    }
    return true;
}

function dataRecord(value: unknown): boolean {
    return (
        !!value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        [Object.prototype, null].includes(Object.getPrototypeOf(value)) &&
        Reflect.ownKeys(value).every((key) =>
            Object.hasOwn(Object.getOwnPropertyDescriptor(value, key)!, 'value'),
        )
    );
}

/** Admit effective action metadata before reading identities or permissions. */
export function assertActionCatalogueData(actions: unknown): void {
    if (
        !Array.isArray(actions) ||
        !denseDataArray(actions) ||
        !actions.every(
            (action) =>
                dataRecord(action) &&
                ['id', 'label', 'enabled'].every((key) => Object.hasOwn(action, key)),
        )
    )
        throw new Error('Invalid action catalogue data');
}

/** Validate and detach JSON-shaped metadata without exposing it to visual ports. */
export function snapshotActionParameters(
    parameters: readonly ActionParameterBinding[],
): readonly ActionParameterBinding[] {
    if (!denseDataArray(parameters)) throw new Error('Invalid action parameter bindings');
    const names = new Set<string>();
    return Object.freeze(
        Array.from(parameters, (parameter: ActionParameterBinding, index) => {
            if (
                !Object.hasOwn(parameters, index) ||
                !dataRecord(parameter) ||
                !Object.hasOwn(parameter, 'name') ||
                !Object.hasOwn(parameter, 'path') ||
                Reflect.ownKeys(parameter).some(
                    (key) => typeof key !== 'string' || !members.includes(key),
                ) ||
                typeof parameter.name !== 'string' ||
                !parameter.name.trim() ||
                names.has(parameter.name) ||
                flags.some(
                    (flag) =>
                        Object.hasOwn(parameter, flag) && typeof parameter[flag] !== 'boolean',
                )
            )
                throw new Error('Invalid action parameter binding');
            names.add(parameter.name);
            const path: ValuePath = parameter.path;
            if (!denseDataArray(path) || !path.every(dataRecord))
                throw new Error('Invalid action parameter path');
            formPathKey(path);
            if (
                path[0]?.kind !== 'property' ||
                path.at(-1)?.kind !== 'property' ||
                path.some(
                    (segment: PathSegment, index: number) =>
                        !Object.hasOwn(path, index) ||
                        Reflect.ownKeys(segment).length !== 2 ||
                        !Object.hasOwn(segment, 'kind') ||
                        !Object.hasOwn(segment, segment.kind === 'property' ? 'name' : 'key') ||
                        (segment.kind === 'row' && path[index - 1]?.kind !== 'property'),
                )
            )
                throw new Error('Invalid action parameter path');
            return Object.freeze({
                name: parameter.name,
                path: Object.freeze(
                    path.map((segment: PathSegment) =>
                        Object.freeze(
                            segment.kind === 'property'
                                ? { kind: 'property' as const, name: segment.name }
                                : { kind: 'row' as const, key: segment.key },
                        ),
                    ),
                ),
                ...(parameter.required !== undefined ? { required: parameter.required } : {}),
                ...(parameter.nullable !== undefined ? { nullable: parameter.nullable } : {}),
                ...(parameter.allowDeferred !== undefined
                    ? { allowDeferred: parameter.allowDeferred }
                    : {}),
            });
        }),
    );
}

/** Semantic lifetime of an action's parameter contract, independent of display metadata. */
export function formActionParameterKeys(
    definition: FormDefinition,
    actions: readonly ContextAction[],
): ReadonlyMap<string, string> {
    assertActionCatalogueData(definition.actions ?? []);
    const catalogue = new Map((definition.actions ?? []).map((action) => [action.id, action]));
    const keys = new Map<string, string>();
    for (const action of actions) {
        const parameters = catalogue.get(action.id)?.parameters;
        if (parameters === undefined) continue;
        const bindings = snapshotActionParameters(parameters);
        keys.set(
            action.id,
            JSON.stringify(
                bindings.map((binding) => [
                    binding.name,
                    formPathKey(binding.path),
                    binding.required !== false,
                    binding.nullable === true,
                    binding.allowDeferred === true,
                ]),
            ),
        );
    }
    return keys;
}
