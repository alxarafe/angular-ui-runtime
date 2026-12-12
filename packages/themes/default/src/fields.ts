import { AurI18n } from '@alxarafe/ui-runtime';
/** SPDX-License-Identifier: Apache-2.0; Modified for AUR; see NOTICE for provenance and changes. */
import { inject, Component, Directive, computed, input, output } from '@angular/core';
import { FieldRenderer, FieldRendererContext, FieldValue } from '@alxarafe/ui-runtime';

@Directive()
export abstract class FieldRendererBase implements FieldRenderer {
    readonly context = input.required<FieldRendererContext>();
    readonly valueChange = output<FieldValue>();
    readonly text = computed(() => {
        const value = this.context().value;
        return typeof value === 'string' ? value : '';
    });
    update(value: FieldValue): void {
        if (!this.context().disabled && !this.context().readOnly) this.valueChange.emit(value);
    }
}
@Component({
    selector: 'aur-default-boolean',
    host: { class: 'aur-default-field' },
    templateUrl: './boolean.html',
})
export class DefaultBooleanRenderer extends FieldRendererBase {}
@Component({
    selector: 'aur-default-string',
    host: { class: 'aur-default-field' },
    templateUrl: './string.html',
})
export class DefaultStringRenderer extends FieldRendererBase {}
@Component({
    selector: 'aur-default-text',
    host: { class: 'aur-default-field' },
    templateUrl: './text.html',
})
export class DefaultTextRenderer extends FieldRendererBase {}
@Component({
    selector: 'aur-default-number',
    host: { class: 'aur-default-field' },
    templateUrl: './number.html',
})
export class DefaultNumberRenderer extends FieldRendererBase {}
@Component({
    selector: 'aur-default-date',
    host: { class: 'aur-default-field' },
    templateUrl: './date.html',
})
export class DefaultDateRenderer extends FieldRendererBase {}
@Component({
    selector: 'aur-default-time',
    host: { class: 'aur-default-field' },
    templateUrl: './time.html',
})
export class DefaultTimeRenderer extends FieldRendererBase {
    // Native Chromium time inputs cannot represent more than millisecond precision.
    readonly inputType = computed(() =>
        (this.text().split('.')[1]?.length ?? 0) > 3 ? 'text' : 'time',
    );
}
@Component({
    selector: 'aur-default-enum',
    host: { class: 'aur-default-field' },
    templateUrl: './enum.html',
    styles: [
        ':host select { min-height: var(--aur-control-min-height, var(--_aur-theme-control-min-height, 2.25rem)); }',
    ],
})
export class DefaultEnumRenderer extends FieldRendererBase {
    readonly synchronousEdits = true as const;
    protected readonly i18n = inject(AurI18n);
    outside(): boolean {
        const context = this.context();
        return (
            !!context.selector &&
            typeof context.value === 'string' &&
            context.selector.current?.value === context.value &&
            !context.selector.options.some((option) => option.value === context.value)
        );
    }
    selectChoice(control: HTMLSelectElement): void {
        const page = this.context().selector;
        const value = control.selectedOptions[0]?.value;
        // Ignore stale DOM options which are no longer in the supplied page.
        if (
            page &&
            !page.busy &&
            value !== undefined &&
            page.options.some((option) => option.value === value)
        )
            this.update(value);
    }
    readonly placeholder = computed(() => {
        const input = this.context().documentInput;
        if (!input) return this.i18n.translate({ id: 'aur.value.notSet' });
        if (input.kind === 'absent')
            return this.i18n.translate({ id: 'aur.theme.default.enum.absent' });
        if (input.kind === 'raw')
            return this.i18n.translate({ id: 'aur.theme.default.enum.draft' });
        if (input.value === null) return this.i18n.translate({ id: 'aur.theme.default.enum.null' });
        if (this.context().selector && this.context().value !== null)
            return this.i18n.translate({ id: 'aur.theme.default.enum.choose' });
        if (typeof input.value === 'string' && this.context().choices?.includes(input.value))
            return this.i18n.translate({ id: 'aur.theme.default.enum.choose' });
        return this.i18n.translate({ id: 'aur.theme.default.enum.unknown' });
    });
    selectIndex(index: number): void {
        if (index === 0) {
            if (!this.context().documentInput) this.update(null);
        } else {
            const value = this.context().choices?.[index - 1];
            if (value !== undefined) this.update(value);
        }
    }
}
@Component({
    selector: 'aur-default-binary',
    host: { class: 'aur-default-field' },
    templateUrl: './binary.html',
})
export class DefaultBinaryRenderer extends FieldRendererBase {}
