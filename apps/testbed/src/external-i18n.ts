/** Consumer-owned bridge and deferred transport probe, using installed public exports only. */
import { Component, effect, inject, signal } from '@angular/core';
import { AurI18n, AurFormatter, provideAurI18n, type AurCatalog } from '@alxarafe/ui-runtime';

export const CONSUMER_FR: AurCatalog = {
    id: 'consumer.fr',
    namespace: 'consumer',
    language: 'fr',
    messages: {
        label: 'Commande {name}',
        action: 'Enregistrer',
        menu: 'Commandes',
        selected: { one: '{count} commande', other: '{count} commandes' },
    },
};

@Component({
    selector: 'qa-isolated-language',
    providers: provideAurI18n({ language: 'es', locale: 'en-GB' }),
    template: `<output data-testid="isolated-language"
        >{{ i18n.language() }} / {{ i18n.locale() }}</output
    >`,
})
class IsolatedLanguage {
    readonly i18n = inject(AurI18n);
}

@Component({
    selector: 'qa-external-i18n',
    imports: [IsolatedLanguage],
    template: `<aside aria-label="External integration probe">
        <button (click)="language.set('en')">External English</button>
        <button (click)="language.set('es')">External Spanish</button>
        <button (click)="language.set('fr')">External French</button>
        <button (click)="i18n.setLocale('fr-FR')">fr-FR</button>
        <button (click)="begin()">Begin French load</button>
        <button (click)="complete(false)">Resolve French load</button>
        <button (click)="complete(true)">Reject French load</button>
        <button (click)="invalid()">Invalid French catalog</button>
        <output data-testid="load-status">{{ status() }}</output>
        <output data-testid="bridge-writes">{{ writes() }}</output>
        <p data-testid="consumer-label">{{ label() }}</p>
        <nav aria-label="Consumer menu">
            <button>{{ menu() }}</button><button>{{ action() }}</button>
        </nav>
        <p data-testid="consumer-plural">{{ plural() }}</p>
        <p data-testid="extension-message">{{ extension() }} / {{ formatted() }}</p>
        <p data-testid="external-literal">{{ literal() }}</p>
        <p data-testid="external-semantic">{{ semantic() }}</p>
        <qa-isolated-language />
    </aside>`,
})
export class ExternalI18nProbe {
    readonly i18n = inject(AurI18n);
    readonly formatter = inject(AurFormatter);
    // The external system is authoritative. Never mirror AUR back into this signal.
    readonly language = signal('en');
    readonly writes = signal(0);
    readonly status = signal('idle');
    readonly label = this.i18n.message({ id: 'consumer.label', parameters: { name: 'Ada' } });
    readonly menu = this.i18n.message({ id: 'consumer.menu' });
    readonly action = this.i18n.message({ id: 'consumer.action' });
    readonly plural = this.i18n.message({ id: 'consumer.selected', count: 2 });
    readonly extension = this.i18n.message({ id: 'extension.ready' });
    readonly formatted = this.formatter.value('18446744073709551615', { kind: 'integer' });
    readonly literal = () => this.i18n.feedback({ message: 'aur.i18n.greeting' });
    readonly semantic = () =>
        this.i18n.feedback({
            message: 'Server fallback',
            messageDescriptor: { id: 'consumer.label', parameters: { name: 'aur.i18n.greeting' } },
        });
    private pending?: { resolve: (catalog: AurCatalog) => void; reject: (error: Error) => void };
    constructor() {
        for (const language of ['en', 'es'])
            this.i18n.registerCatalog({
                id: `consumer.${language}`,
                namespace: 'consumer',
                language,
                messages:
                    language === 'en'
                        ? {
                              label: 'Order {name}',
                              action: 'Save',
                              menu: 'Orders',
                              selected: { other: '{count} orders' },
                          }
                        : {
                              label: 'Pedido {name}',
                              action: 'Guardar',
                              menu: 'Pedidos',
                              selected: { other: '{count} pedidos' },
                          },
            });
        this.i18n.registerCatalog({
            id: 'extension.en',
            namespace: 'extension',
            language: 'en',
            messages: { ready: 'Ready' },
        });
        effect(() => {
            this.i18n.setLanguage(this.language());
            this.writes.update((n) => n + 1);
        });
    }
    begin(): void {
        if (this.pending) return;
        this.status.set('loading');
        // Transport, failure handling and request ownership belong to the consumer.
        const request = new Promise<AurCatalog>((resolve, reject) => {
            this.pending = { resolve, reject };
        });
        void request
            .then((catalog) => {
                this.i18n.registerCatalog(catalog);
                this.i18n.registerCatalog({
                    id: 'consumer.fr.override',
                    namespace: 'consumer',
                    language: 'fr',
                    priority: 10,
                    overrides: ['action'],
                    messages: { action: 'Confirmer' },
                });
                this.i18n.registerCatalog({
                    id: 'extension.fr',
                    namespace: 'extension',
                    language: 'fr',
                    messages: { ready: 'Prêt' },
                });
                this.status.set('loaded');
            })
            .catch(() => this.status.set('failed'));
    }
    complete(fail: boolean): void {
        const pending = this.pending;
        this.pending = undefined;
        if (fail) pending?.reject(new Error('Simulated transport failure'));
        else pending?.resolve(CONSUMER_FR);
        // Completion never sets language: an obsolete request cannot undo user choice.
    }
    invalid(): void {
        try {
            this.i18n.registerCatalog({
                id: 'consumer.invalid',
                namespace: 'consumer',
                language: 'fr',
                messages: { leaked: 'Must not appear', selected: { other: 'Collision' } },
            });
        } catch {
            this.status.set('invalid rejected');
        }
    }
}
