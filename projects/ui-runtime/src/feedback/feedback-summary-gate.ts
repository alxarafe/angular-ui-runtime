/** SPDX-License-Identifier: Apache-2.0 */
import type { EditorFeedback } from '../editor/document-bindings.js';
import type { FeedbackReveal } from './feedback-summary.js';
import type {
    FeedbackSummaryActionId,
    FeedbackSummaryGroup,
    FeedbackSummaryItem,
    FeedbackSummaryPresentationContext,
} from './feedback-summary-presentation.js';

type GroupLabels = Pick<FeedbackSummaryGroup, 'label' | 'heading' | 'emptyText'>;
export interface FeedbackSummaryState {
    readonly feedback: readonly EditorFeedback[];
    readonly reveal: FeedbackReveal | undefined;
    readonly busy: boolean;
    readonly heading: string;
    readonly errors: GroupLabels;
    readonly deferred: GroupLabels;
    readonly firstInvalidLabel: string;
    readonly text: (item: EditorFeedback) => string;
}
export type FeedbackSummaryTarget = 'first-invalid' | EditorFeedback;
const token = () => Object.freeze({});

/** One owner per summary. No validation, focus, path resolution or asynchronous navigation here. */
export class FeedbackSummaryGate {
    private feedback?: readonly EditorFeedback[];
    private items: readonly EditorFeedback[] = [];
    private reveal?: FeedbackReveal;
    private busy = false;
    private implementation?: unknown;
    private targets = new Map<FeedbackSummaryActionId, FeedbackSummaryTarget>();
    private admission?: object;
    private destroyed = false;
    constructor(
        private readonly emit: (target: FeedbackSummaryTarget) => void,
        private readonly refresh: () => void,
    ) {}
    update(
        state: FeedbackSummaryState,
        implementation: unknown,
    ): FeedbackSummaryPresentationContext | undefined {
        if (this.destroyed) return undefined;
        const targets = new Map<FeedbackSummaryActionId, FeedbackSummaryTarget>();
        const errors: FeedbackSummaryItem[] = [],
            deferred: FeedbackSummaryItem[] = [];
        for (const [id, item] of state.feedback.entries()) {
            const action: FeedbackSummaryActionId | undefined =
                state.reveal && item.path.length ? `item-${id}` : undefined;
            if (action) targets.set(action, item);
            const projected = Object.freeze({
                id,
                source: item.source,
                text: state.text(item),
                ...(action ? { action } : {}),
            });
            (item.source === 'deferred' ? deferred : errors).push(projected);
        }
        const firstInvalid =
            state.reveal && errors.length
                ? Object.freeze({
                      label: state.firstInvalidLabel,
                      enabled: errors.some((item) => !!item.action),
                  })
                : undefined;
        if (firstInvalid?.enabled) targets.set('first-invalid', 'first-invalid');
        if (
            !this.admission ||
            this.feedback !== state.feedback ||
            this.reveal !== state.reveal ||
            this.busy !== state.busy ||
            this.implementation !== implementation ||
            this.items.length !== state.feedback.length ||
            this.items.some((item, index) => item !== state.feedback[index]) ||
            targets.size !== this.targets.size ||
            [...targets].some(([id, target]) => this.targets.get(id) !== target)
        )
            this.admission = token();
        this.feedback = state.feedback;
        this.items = [...state.feedback];
        this.reveal = state.reveal;
        this.busy = state.busy;
        this.implementation = implementation;
        this.targets = targets;
        const admission = this.admission;
        const busy = state.busy;
        const group = (
            kind: FeedbackSummaryGroup['kind'],
            labels: GroupLabels,
            items: FeedbackSummaryItem[],
        ) =>
            Object.freeze({
                kind,
                label: labels.label,
                heading: labels.heading,
                emptyText: labels.emptyText,
                items: Object.freeze(items),
            });
        return Object.freeze({
            heading: state.heading,
            errors: group('errors', state.errors, errors),
            deferred: group('deferred', state.deferred, deferred),
            ...(firstInvalid ? { firstInvalid } : {}),
            busy,
            request: (id: FeedbackSummaryActionId) => {
                if (this.destroyed || busy || !targets.has(id)) return false;
                this.refresh();
                if (
                    this.destroyed ||
                    this.busy ||
                    this.admission !== admission ||
                    !this.targets.has(id)
                )
                    return false;
                this.emit(this.targets.get(id)!);
                return true;
            },
        });
    }
    destroy(): void {
        this.destroyed = true;
        this.admission = undefined;
        this.feedback = undefined;
        this.items = [];
        this.reveal = undefined;
        this.implementation = undefined;
        this.targets.clear();
    }
}
