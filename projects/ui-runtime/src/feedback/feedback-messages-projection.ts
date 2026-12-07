/** SPDX-License-Identifier: Apache-2.0 */
import type { AurFeedbackMessage } from '../i18n/contracts.js';
import type {
    FeedbackMessagesPresentationContext,
    FeedbackMessagesScope,
} from './feedback-messages-presentation.js';

/** Internal projection; semantic arrays take precedence even when explicitly empty. */
export function projectFeedbackMessages(
    scope: FeedbackMessagesScope,
    semantic: readonly AurFeedbackMessage[] | undefined,
    legacy: readonly string[] | undefined,
    translate: (message: AurFeedbackMessage) => string,
): FeedbackMessagesPresentationContext {
    const messages =
        semantic?.map((message) =>
            Object.freeze({
                text: translate(message),
                ...(message.source !== undefined ? { source: message.source } : {}),
            }),
        ) ?? (legacy ?? []).map((text) => Object.freeze({ text }));
    return Object.freeze({ scope, messages: Object.freeze(messages) });
}

/** Internal projection of already localized operational text, not validation feedback. */
export function projectOperationalFeedback(
    scope: Exclude<FeedbackMessagesScope, 'field' | 'row' | 'collection'>,
    text: string,
): FeedbackMessagesPresentationContext {
    return Object.freeze({
        scope,
        messages: Object.freeze(text === '' ? [] : [Object.freeze({ text })]),
    });
}
