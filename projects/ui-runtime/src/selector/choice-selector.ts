import { visualScopeStyles, visualControlStyles } from '../theme/visual-styles.js';
import { AurI18n } from '../i18n/i18n.js';
/** SPDX-License-Identifier: Apache-2.0 */
import { Component, ElementRef, computed, inject, input, output, viewChild } from '@angular/core';
import { RetainedFieldFrameOutlet } from '../structure/retained-field-frame-outlet.js';
import type { FieldRendererContext, FieldValue } from '../field-types/renderer-context.js';
import { FeedbackMessagesOutlet } from '../feedback/feedback-messages-outlet.js';
import { projectFeedbackMessages } from '../feedback/feedback-messages-projection.js';
import type { EditingInput } from '../state/document-state.js';
import { documentNodeProblem } from '../state/document-state.js';
import { DocumentInput } from '../editor/document-input.js';
import { selectorEdit } from '../editor/input-behavior.js';
import {
    snapshotChoiceOptions,
    type ChoicePageDirection,
    type ChoiceSelectorOptions,
} from './choice-options.js';

export interface ChoiceSelectorContext extends FieldRendererContext {
    readonly selector: ChoiceSelectorOptions;
}
/** Controlled selector: all input state is application/session-owned. */
@Component({
    selector: 'aur-choice-selector',
    host: { class: 'aur-control-group' },
    imports: [DocumentInput, FeedbackMessagesOutlet, RetainedFieldFrameOutlet],
    template: `<aur-document-input
            #ownedEditor
            [context]="binding()"
            [enumeration]="true"
            editorKey="choice-selector"
            [legacy]="context().documentInput === undefined"
            (editChange)="edit($event)"
            (pageChange)="pageChange.emit($event)"
        />
        <ng-container
            [aurRetainedFieldFrame]="{
                node: ownedEditorNode()?.nativeElement,
                type: 'choice-selector',
                id: context().id,
                owned: fieldFrameOwned(),
            }"
        />
        @if (hasFeedback()) {
            <div [id]="context().id + '-feedback'" aria-live="polite">
                <aur-feedback-messages-outlet [context]="feedbackPresentation()" />
            </div>
        }`,
    styles: [
        ':host{display:block;min-width:0}button{min-height:var(--aur-control-min-height,var(--_aur-theme-control-min-height,auto))}',
        visualScopeStyles,
        visualControlStyles,
        'button { font:revert; font-family:var(--aur-font-family,revert); font-size:var(--aur-font-size,var(--_aur-theme-font-size,revert)); line-height:var(--aur-line-height,var(--_aur-theme-line-height,revert)); }',
    ],
})
export class ChoiceSelector {
    private readonly i18n = inject(AurI18n);
    protected readonly hasFeedback = computed(
        () => (this.context().feedbackMessages?.length ?? this.context().feedback?.length ?? 0) > 0,
    );
    protected readonly feedbackPresentation = computed(() =>
        projectFeedbackMessages(
            'field',
            this.context().feedbackMessages,
            this.context().feedback,
            (item) => this.i18n.feedback(item),
        ),
    );

    readonly context = input.required<ChoiceSelectorContext>();
    /** @internal The enclosing FormFieldOutlet already resolves the field frame. */
    readonly fieldFrameOwned = input(false);
    protected readonly ownedEditorNode = viewChild('ownedEditor', { read: ElementRef });
    readonly editChange = output<EditingInput>();
    readonly valueChange = output<FieldValue>();
    private readonly editor = viewChild(DocumentInput);
    focus(): boolean {
        return this.editor()?.focus() ?? false;
    }
    readonly pageChange = output<ChoicePageDirection>();
    protected readonly binding = computed(() => {
        const context = this.context();
        if (context.control !== undefined)
            throw new Error('Choice selectors do not support optional-control requests');
        const documentInput =
            context.documentInput === undefined
                ? {
                      kind: 'value' as const,
                      value: context.value,
                  }
                : context.documentInput;
        if (
            documentNodeProblem({
                kind: 'field',
                equality: { type: 'exact' },
                input: documentInput,
            })
        )
            throw new Error('Invalid selector editing input');
        return {
            ...this.context(),
            selector: snapshotChoiceOptions(this.context().selector),
            describedBy: [
                ...new Set([
                    ...(this.context().describedBy ?? []),
                    ...(this.hasFeedback() ? [this.context().id + '-feedback'] : []),
                    ...(this.context().selector.error
                        ? [this.context().id + '-choices-error']
                        : []),
                ]),
            ],
            documentInput,
        };
    });
    edit(input: EditingInput): void {
        const edit = selectorEdit(this.context(), input);
        if (edit?.kind === 'lossless') this.editChange.emit(edit.input);
        else if (edit?.kind === 'scalar') this.valueChange.emit(edit.value);
    }
}
