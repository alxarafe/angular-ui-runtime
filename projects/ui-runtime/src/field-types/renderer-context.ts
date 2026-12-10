import type { DateFieldDefinition, TimeFieldDefinition } from '../validation/validate-field.js';
import type { AurMoneyProfile } from '../i18n/money-profile.js';
import type { EditingInput } from '../state/document-state.js';
import type { AurFeedbackMessage } from '../i18n/contracts.js';
import type { ChoiceSelectorOptions } from '../selector/choice-options.js';
import type { EditorBindingIdentity } from '../editor/editor-identity.js';
/**
 * SPDX-License-Identifier: Apache-2.0
 * Modified for AUR; see NOTICE for provenance and changes.
 */
import type { ControlRequest } from '../theme/optional-controls.js';
import { InputSignal, OutputEmitterRef } from '@angular/core';

// Exact numbers, dates, instants and binary values stay strings here. Transport and
// semantic validation belong to consumer applications, not to theme widgets.
export type FieldValue = string | boolean | null;
export interface FieldRendererContext {
    /** Optional opaque editing lifetime; document bindings supply it automatically. */
    readonly editingIdentity?: EditorBindingIdentity;
    readonly id: string;
    readonly label: string;
    /** Presentation hint: a visible column header may replace the visible label, never its accessible name. */
    readonly compactLabel?: boolean;
    readonly value: FieldValue;
    readonly disabled?: boolean;
    readonly readOnly?: boolean;
    readonly choices?: readonly string[];
    /** Opt-in neutral paged selector; not an optional-control domain or a loader. */
    readonly selector?: ChoiceSelectorOptions;
    /** Optional instance domain/presentation used by an opt-in control host. */
    readonly control?: ControlRequest;
    /** Application-owned accessible feedback IDs; no validation semantics. */
    readonly describedBy?: readonly string[];
    /** Optional application-supplied plain text, rendered and described by the field host. */
    readonly help?: string;
    /** Derived presentation only; neither validity nor document data. Omit for legacy behavior. */
    readonly interaction?: { readonly touched: boolean; readonly submitted: boolean };
    /** Optional semantic modification state; a presentation may ignore it. */
    readonly dirty?: boolean;
    /** Opt-in lossless document editing; value is only a legacy display projection. */
    readonly documentInput?: EditingInput;
    /** Optional user-facing clear policy. Omission retains the technical presence actions. */
    readonly clearAction?: 'set-null' | 'empty-text' | 'unset' | 'none';
    /** Resolved monetary policy for a lossless DECIMAL editor; never stored in the value. */
    readonly moneyProfile?: AurMoneyProfile;
    /** Optional percent adornment for exact numeric editing; 10 means 10%, not 0.1. */
    readonly numericUnit?: 'percent';
    /** Native DATE hints; validation remains authoritative. */
    readonly dateConstraints?: DateFieldDefinition['constraints'];
    /** Native TIME assistance uses the existing definition, never separate validation rules. */
    readonly timeDefinition?: TimeFieldDefinition;
    readonly invalid?: boolean;
    /** Host-rendered accessible messages; validation remains outside the renderer. */
    readonly feedback?: readonly string[];
    /** Opt-in semantic alternative to feedback; resolved by presentation only. */
    readonly feedbackMessages?: readonly AurFeedbackMessage[];
}
export interface FieldRenderer {
    /** Opt-in lifecycle conformance: valueChange is synchronous with the originating
     * interaction, never queued or emitted by rendering/context updates. */
    readonly synchronousEdits?: true;
    readonly context: InputSignal<FieldRendererContext>;
    readonly valueChange: OutputEmitterRef<FieldValue>;
}
export const FIELD_RENDERER_BINDINGS = { context: 'context', valueChange: 'valueChange' } as const;
