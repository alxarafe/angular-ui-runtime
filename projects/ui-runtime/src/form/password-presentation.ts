/** SPDX-License-Identifier: Apache-2.0 */
import type { InputSignal } from '@angular/core';

/** Presentation metadata only. The credential never enters this context. */
export interface PasswordPresentationContext {
    readonly inputId: string;
    readonly label: string;
    readonly disabled: boolean;
    readonly required: boolean;
    readonly invalid: boolean;
    readonly describedBy: string;
    readonly autocomplete: 'current-password' | 'new-password';
}

/** Provide an accessible label and exactly one unconditional projection of the native input. */
export interface PasswordPresentation {
    readonly context: InputSignal<PasswordPresentationContext>;
}
