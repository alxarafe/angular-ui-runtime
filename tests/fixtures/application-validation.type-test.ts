import {
    DocumentSession,
    type ApplicationDocumentValidator,
    type ApplicationValidationIssue,
    type DocumentState,
    type ObjectValidationPlan,
} from '../../projects/ui-runtime/src/public-api.js';

function consumer(state: DocumentState, plan: ObjectValidationPlan): void {
    const issue: ApplicationValidationIssue = {
        source: 'application',
        code: 'application:rule',
        path: [],
        message: 'Rule failed',
    };
    const evaluate: ApplicationDocumentValidator = (_document, _local) => [issue];
    const session = new DocumentSession(state, evaluate);
    for (const item of session.validate(plan).issues) {
        if (item.source === 'application') {
            const code: `application:${string}` = item.code;
            void code;
        }
    }
    // @ts-expect-error Application validation is synchronous.
    new DocumentSession(state, async () => [issue]);
    // @ts-expect-error An application issue cannot use a local code.
    const bad: ApplicationValidationIssue = { ...issue, code: 'required' };
    void bad;
}
void consumer;
