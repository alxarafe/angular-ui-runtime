/** SPDX-License-Identifier: Apache-2.0; additive public contracts and legacy producers. */
import type {
    AurFeedbackMessage,
    EditorFeedback,
    ValidationIssue,
    DefinitionDiagnostic,
    PatternDiagnostic,
    DocumentStructureDiagnostic,
    DocumentSaveIssue,
    FieldRendererContext,
    GridRow,
} from '../../projects/ui-runtime/src/public-api.js';

const path = [{ kind: 'property' as const, name: 'value' }];
const legacy: EditorFeedback = { source: 'server', path, message: 'Literal' };
const message: AurFeedbackMessage = {
    ...legacy,
    messageDescriptor: {
        id: 'consumer.issue',
        parameters: { exact: '+001.2300' },
        fallback: 'Issue',
    },
};
const issue: ValidationIssue = { source: 'local', code: 'type', path, message: 'Literal' };
const definition: DefinitionDiagnostic = {
    source: 'definition',
    code: 'constraint',
    path,
    message: 'Literal',
};
const pattern: PatternDiagnostic = {
    source: 'pattern',
    code: 'pattern-unsupported',
    path,
    message: 'Literal',
};
const structure: DocumentStructureDiagnostic = {
    source: 'definition',
    code: 'malformed-plan',
    path,
    message: 'Literal',
};
const save: DocumentSaveIssue = { code: 'opaque', path, ...message };
const field: FieldRendererContext = {
    id: 'value',
    label: '',
    value: '+001.2300',
    feedback: ['Literal'],
    feedbackMessages: [message],
};
const row: GridRow = {
    key: 'opaque',
    label: 'Row opaque',
    values: {},
    labelDescriptor: { id: 'consumer.row', fallback: 'Row opaque' },
    feedbackMessages: [message],
};
void [legacy, issue, definition, pattern, structure, save, field, row];
