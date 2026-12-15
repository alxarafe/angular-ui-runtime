/** SPDX-License-Identifier: Apache-2.0; framework-independent message data contracts. */
export type AurPluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
export type AurMessage =
    string | Readonly<Partial<Record<AurPluralCategory, string>> & { other: string }>;
export type AurMessageParameters = Readonly<Record<string, string | number | boolean>>;
export interface AurMessageDescriptor {
    readonly id: string;
    readonly parameters?: AurMessageParameters;
    /** Cardinal plural operand; also available as the named parameter "count". */
    readonly count?: number;
    /** English plain-text fallback, used only after the English catalog. */
    readonly fallback?: string;
}
/** Optional semantic presentation alongside a compatible plain-text message. */
export interface AurFeedbackMessage {
    readonly message: string;
    readonly messageDescriptor?: AurMessageDescriptor;
    readonly source?: 'local' | 'application' | 'server' | 'deferred' | 'definition';
}
export interface AurCatalog {
    /** Stable owner identity; update replaces this registration atomically. */
    readonly id: string;
    readonly namespace: string;
    readonly language: string;
    readonly messages: Readonly<Record<string, AurMessage>>;
    readonly priority?: number;
    /** Local message keys this layer explicitly permits itself to override. */
    readonly overrides?: readonly string[];
}
export interface AurI18nOptions {
    readonly language?: string;
    readonly locale?: string;
    readonly catalogs?: readonly AurCatalog[];
}
