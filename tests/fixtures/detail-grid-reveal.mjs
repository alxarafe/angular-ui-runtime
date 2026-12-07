/** SPDX-License-Identifier: Apache-2.0 */
// Node-only fixture: wire the real retained focus directive and neutral body to
// simulated native controls. Do not emulate a private grid DOM structure.
import assert from 'node:assert/strict';
import { ElementRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { formPathKey } from '../../out-tsc/tests/projects/ui-runtime/src/form/value-path.js';
import { FormFieldOutlet } from '../../out-tsc/tests/projects/ui-runtime/src/form/form-outlets.js';
import { DetailGridCellFocus } from '../../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-cell-focus.js';
import { AurDetailGridBodyPresentation } from '../../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-body.js';
import { DetailGridBodyOutlet } from '../../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-body-outlet.js';

export function attachRevealRegion(grid, region) {
    const presentation = {
        region: () => ({ nativeElement: region }),
        focusRegion: AurDetailGridBodyPresentation.prototype.focusRegion,
    };
    const outlet = {
        component: { instance: presentation },
        focusRegion: DetailGridBodyOutlet.prototype.focusRegion,
    };
    grid.detailBody = () => outlet;
}

export function registerRevealCell(grid, owner, rowKey, columnId, control) {
    const collection = grid.context();
    const column = collection.columns.find((item) => item.id === columnId);
    assert(column);
    const key = JSON.stringify([
        collection.id,
        formPathKey(collection.path),
        rowKey,
        ['cell', column.id, column.field],
    ]);
    const primaryId = control.id;
    const root = {
        ownerDocument: control.ownerDocument,
        isConnected: true,
        contains: (node) => node === control,
        querySelectorAll: () => [control],
    };
    const field = {
        root: { nativeElement: root },
        context: () => ({ id: primaryId }),
        focus: FormFieldOutlet.prototype.focus,
    };
    const injector = Injector.create({
        parent: owner,
        providers: [
            { provide: ElementRef, useValue: { nativeElement: root } },
            { provide: FormFieldOutlet, useValue: field },
        ],
    });
    const target = runInInjectionContext(injector, () => new DetailGridCellFocus());
    target.aurDetailCellFocus = signal(key);
    target.focusRegistry = signal(grid.cellFocus);
    target.ngOnChanges();
    let retired = false;
    const release = () => {
        if (retired) return;
        retired = true;
        target.ngOnDestroy();
        injector.destroy();
    };
    owner.onDestroy(release);
    return release;
}
