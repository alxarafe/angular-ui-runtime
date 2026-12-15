/** Installed APF probe with synthetic data only; never echo a password into evidence. */
import { Component, inject, signal } from '@angular/core';
import {
    AurI18n,
    PasswordField,
    SemanticField,
    ThemeScope,
    ThemeService,
    type FieldRendererContext,
    type FormFieldDefinition,
    type ThemeDefinition,
} from '@alxarafe/aur';
import { QaPassword } from './fixtures';

export const PASSWORD_EXTERNAL_THEME: ThemeDefinition = {
    id: 'password-external',
    cssClass: 'theme-default',
    overrides: { 'field.PASSWORD': QaPassword },
};

@Component({
    selector: 'qa-future-field',
    host: {
        class: 'aur-control-group aur-field-controls aur-field-presentation aur-field-compact',
    },
    template: `<label for="future-input">Future field</label
        ><input id="future-input" type="email" />`,
})
class QaFutureField {}

@Component({
    selector: 'qa-testbed',
    imports: [ThemeScope, PasswordField, SemanticField, QaFutureField],
    template: `<aur-theme-scope [attr.data-theme]="theme.current().id">
        <h1>Manual password field</h1>
        @for (id of themes; track id) {
            <button type="button" (click)="theme.activate(id)">{{ id }}</button>
        }
        <button type="button" (click)="i18n.setLanguage('es')">Spanish</button>
        <button type="button" (click)="i18n.setLocale('en-US')">US locale</button>
        <button type="button" (click)="disabled.update(toggle)">Toggle disabled</button>
        <button type="button" (click)="mounted.update(toggle)">Toggle mounted</button>
        @if (mounted()) {
            <form (submit)="submit($event, password)">
                <section data-testid="manual-password-comparison">
                    <aur-field [field]="referenceField" [context]="referenceContext" />
                    <aur-password-field
                        #password
                        inputId="manual-secret"
                        [label]="i18n.language() === 'es' ? 'Contraseña' : 'Password'"
                        [disabled]="disabled()"
                        [required]="true"
                        [invalid]="invalid()"
                        describedBy="password-help"
                    />
                </section>
                <qa-future-field />
                <p id="password-help">Synthetic credential only</p>
                <button type="submit">Submit</button>
                <button type="button" (click)="password.clear()">Clear</button>
                <button type="button" (click)="password.focus()">Focus password</button>
                <button type="button" (click)="consume(password)">Consume</button>
                <button type="button" (click)="invalid.update(toggle)">Toggle invalid</button>
            </form>
        }
        <output data-testid="password-result">{{ result() }}</output>
    </aur-theme-scope>`,
})
export class PasswordFieldTestbed {
    readonly theme = inject(ThemeService);
    readonly i18n = inject(AurI18n);
    readonly themes = [
        'default',
        'alternative',
        'cyberpunk',
        'vintage',
        'high-contrast',
        'password-external',
        'css-only',
    ];
    readonly mounted = signal(true);
    readonly disabled = signal(false);
    readonly invalid = signal(false);
    readonly toggle = (value: boolean) => !value;
    readonly result = signal('none');
    readonly referenceField: FormFieldDefinition = {
        id: 'reference',
        path: [{ kind: 'property', name: 'reference' }],
        artifact: 'field.STRING',
    };
    readonly referenceContext: FieldRendererContext = {
        id: 'manual-reference',
        label: 'Reference text',
        value: '',
    };

    submit(event: Event, field: PasswordField): void {
        event.preventDefault();
        this.consume(field);
    }

    consume(field: PasswordField): void {
        const value = field.takeValue();
        this.result.set(
            value === undefined
                ? 'unavailable'
                : value === '  synthetic-credential-123  '
                  ? 'exact'
                  : value === ''
                    ? 'empty'
                    : 'unexpected',
        );
    }
}
