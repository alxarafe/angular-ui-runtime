/** SPDX-License-Identifier: Apache-2.0 */
import type { EditorPresentationContext } from './editor-presentation.js';
/** Private host provenance for pages whose options are inside a delegated scalar renderer. */
export const editorHostPageEpochs = new WeakMap<EditorPresentationContext, object>();
