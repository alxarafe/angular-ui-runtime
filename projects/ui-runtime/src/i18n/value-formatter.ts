/** SPDX-License-Identifier: Apache-2.0 */
import { Component, computed, inject, input } from '@angular/core';
import { AurFormatter } from './i18n.js';
import type { AurValueFormat } from './value-format.js';

/** Presentation only; editors and exact document state never depend on this component. */
@Component({ selector: 'aur-formatted-value', template: '{{ text() }}' })
export class AurFormattedValue {
    readonly value = input.required<string>();
    readonly format = input.required<AurValueFormat>();
    private readonly formatter = inject(AurFormatter);
    protected readonly text = computed(() => this.formatter.format(this.value(), this.format()));
}
