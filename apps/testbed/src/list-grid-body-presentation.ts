/** SPDX-License-Identifier: Apache-2.0 */
// Private installed-APF consumer. Own markup, no neutral component or DOM dependency.
import { Component, ElementRef, inject, input } from '@angular/core';
import type {
    ListGridBodyFocusTarget,
    ListGridBodyIntent,
    ListGridBodyPresentation,
    ListGridBodyPresentationContext,
    ListGridBodyRow,
    ThemeDefinition,
} from '@alxarafe/ui-runtime';

@Component({
    selector: 'qa-list-body-cards',
    standalone: true,
    template: `<section [attr.aria-label]="context().label" tabindex="0">
        <button type="button" (click)="capture()">Capture body callback</button>
        <ul>
            @for (row of context().rows; track row.key) {
                <li>
                    <article
                        [attr.data-card-key]="row.key"
                        [attr.tabindex]="context().multiple && !context().blocked ? 0 : null"
                        (click)="cardClick(row, $event)"
                        (keydown)="keyStep(row, $event)"
                    >
                        <dl>
                            @for (column of context().columns; track column.id) {
                                <dt>{{ column.label }}</dt>
                                <dd>{{ text(row, column.id) }}</dd>
                            }
                        </dl>
                        @if (context().multiple) {
                            <input
                                type="checkbox"
                                [attr.aria-label]="row.includeLabel"
                                [checked]="row.selected"
                                [disabled]="context().blocked"
                                (change)="changeSelection(row, $event)"
                            />
                        }
                        @if (context().selectable) {
                            <button
                                type="button"
                                [attr.aria-label]="row.selectLabel"
                                [disabled]="context().blocked"
                                (click)="activate(row, $event)"
                            >
                                {{ context().selectCaption }}
                            </button>
                        }
                    </article>
                </li>
            } @empty {
                <li>{{ context().emptyLabel }}</li>
            }
        </ul>
    </section>`,
    styles: [
        ':host{display:block;min-width:0}section{padding:.25rem;min-width:0}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.5rem}li,article,dl,dd{min-width:0}article{padding:.5rem;border:1px solid currentColor;overflow-wrap:anywhere}dt{font-weight:bold}dd{margin:0 0 .5rem}button{font:inherit;max-width:100%;overflow-wrap:anywhere}:focus-visible{outline:3px solid currentColor}',
    ],
})
class CardsBody implements ListGridBodyPresentation {
    readonly context = input.required<ListGridBodyPresentationContext>();
    private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
    protected text(row: ListGridBodyRow, id: string): string {
        return row.cells.find((cell) => cell.id === id)?.text ?? '';
    }
    protected capture(): void {
        (
            globalThis as typeof globalThis & {
                __qaListBody?: (intent: ListGridBodyIntent) => boolean;
            }
        ).__qaListBody = this.context().request;
    }
    protected changeSelection(row: ListGridBodyRow, event: Event): void {
        const node = event.target as HTMLInputElement;
        this.context().request({ kind: 'select', key: row.key, selected: node.checked });
        node.checked = this.context().selected(row.key);
    }
    protected activate(row: ListGridBodyRow, event: MouseEvent): void {
        if (this.context().multiple && (event.shiftKey || event.ctrlKey || event.metaKey)) return;
        this.context().request({ kind: 'activate', key: row.key });
    }
    protected cardClick(row: ListGridBodyRow, event: MouseEvent): void {
        const context = this.context();
        if (!context.multiple) return;
        const control = (event.target as HTMLElement).closest('input,button');
        if (control && !(event.shiftKey || event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        if (control instanceof HTMLInputElement)
            queueMicrotask(() => {
                if (control.isConnected) control.checked = this.context().selected(row.key);
            });
        if (event.shiftKey) context.request({ kind: 'range', key: row.key });
        else
            context.request({ kind: 'select', key: row.key, selected: !context.selected(row.key) });
    }
    protected keyStep(row: ListGridBodyRow, event: KeyboardEvent): void {
        if (
            !this.context().multiple ||
            this.context().blocked ||
            !event.shiftKey ||
            !['ArrowUp', 'ArrowDown'].includes(event.key)
        )
            return;
        event.preventDefault();
        const active = event.target;
        this.context().request({
            kind: 'step',
            target: {
                key: row.key,
                kind:
                    active instanceof HTMLInputElement
                        ? 'selection'
                        : active instanceof HTMLButtonElement
                          ? 'activation'
                          : 'row',
                direction: event.key === 'ArrowUp' ? 'previous' : 'next',
            },
        });
    }
    private card(key: string): HTMLElement | undefined {
        return [...this.root.nativeElement.querySelectorAll<HTMLElement>('[data-card-key]')].find(
            (node) => node.dataset['cardKey'] === key,
        );
    }
    focus(target: ListGridBodyFocusTarget): boolean {
        const root = this.root.nativeElement;
        let node: HTMLElement | null | undefined;
        if (target.kind === 'region') node = root.querySelector('section');
        else {
            const card = this.card(target.key);
            node =
                target.kind === 'row'
                    ? card
                    : card?.querySelector<HTMLElement>(
                          target.kind === 'selection' ? 'input' : 'button',
                      );
        }
        if (!node?.isConnected || node.matches(':disabled')) return false;
        node.focus();
        return root.ownerDocument.activeElement === node;
    }
    activeTarget(): ListGridBodyFocusTarget | undefined {
        const root = this.root.nativeElement,
            active = root.ownerDocument.activeElement;
        if (!active || !root.contains(active)) return undefined;
        if (active === root.querySelector('section')) return { kind: 'region' };
        const card = active.closest<HTMLElement>('[data-card-key]'),
            key = card?.dataset['cardKey'];
        if (key === undefined) return undefined;
        if (active === card) return { kind: 'row', key };
        if (active === card?.querySelector('input')) return { kind: 'selection', key };
        if (active === card?.querySelector('button')) return { kind: 'activation', key };
        return undefined;
    }
}
export const LIST_BODY_THEME: ThemeDefinition = {
    id: 'list-body-external',
    cssClass: 'theme-default',
    overrides: {},
    components: { listGridBody: CardsBody },
};
