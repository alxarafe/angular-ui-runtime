/** Low-level APF consumer: no theme providers, components, styles or Default import. */
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { DocumentSession, createDocumentState } from '@alxarafe/ui-runtime';
@Component({ selector: 'aur-consumer', template: '<output>{{ session.state.dirty }}</output>' })
class Consumer {
    readonly session = new DocumentSession(createDocumentState({ kind: 'object', properties: {} }));
}
bootstrapApplication(Consumer).catch((error) => {
    console.error(error);
    throw error;
});
