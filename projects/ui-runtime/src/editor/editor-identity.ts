/** SPDX-License-Identifier: Apache-2.0 */
declare const editorBindingBrand: unique symbol;
/** Opaque in-process identity. Compare by reference; never serialize or reconstruct. */
export interface EditorBindingIdentity {
    readonly [editorBindingBrand]: true;
}
/** Manual controlled owners may replace this token when their editing lifetime changes. */
export function createEditorBindingIdentity(): EditorBindingIdentity {
    return Object.freeze({}) as EditorBindingIdentity;
}
