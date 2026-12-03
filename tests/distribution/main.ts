import { Component, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
    provideAur,
    ThemeService,
    ThemeShellOutlet,
    FormComposition,
    AurI18n,
    AurFormattedValue,
    type ThemeDefinition,
} from '@alxarafe/aur';
// ADDITIONAL_IMPORTS
const additional: readonly ThemeDefinition[] = [/* ADDITIONAL_THEMES */];
@Component({
    selector: 'aur-consumer',
    imports: [ThemeShellOutlet, FormComposition, AurFormattedValue],
    template: `<button (click)="theme.activate('default')">Default</button>
        @for (id of ids; track id) {
            <button (click)="theme.activate(id)">{{ id }}</button>
        }
        <button (click)="i18n.setLanguage('es')">Spanish</button>
        <button (click)="i18n.setLocale('es-ES')">Spanish locale</button>
        <output data-testid="theme">{{ theme.current().id }}</output>
        <aur-theme-shell [content]="content" />
        <ng-template #content>
            <label for="owned">Owned draft</label><input id="owned" value="Owned exact draft" />
            <aur-form
                [definition]="definition"
                [contexts]="{
                    title: {
                        id: 'title',
                        label: 'Exact value',
                        value: value(),
                        feedback: ['Consumer feedback'],
                    },
                }"
                (fieldChange)="value.set($event.value); edits.update(increment)"
            />
            <output data-testid="value">{{ value() }}</output><output data-testid="edits">{{
                edits()
            }}</output>
            <output data-testid="regional"
                ><aur-formatted-value [value]="'1234.50'" [format]="{ kind: 'decimal' }"
            /></output>
        </ng-template>`,
})
class Consumer {
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    readonly value = signal<string | boolean | null>('9223372036854775807.000000001e-');
    readonly edits = signal(0);
    readonly increment = (n: number) => n + 1;
    readonly ids = additional.map((theme) => theme.id);
    readonly definition = {
        id: 'exact',
        label: 'Exact form',
        fields: [
            {
                id: 'title',
                path: [{ kind: 'property' as const, name: 'title' }],
                artifact: 'field.STRING' as const,
            },
        ],
    };
}
bootstrapApplication(Consumer, { providers: [provideAur({ themes: additional })] }).catch(
    (error) => {
        console.error(error);
        throw error;
    },
);
