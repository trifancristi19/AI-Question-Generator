export class UploadDocumentDto {
    complianceStandards: string[];
    documentType: string;
}

export enum ComplianceStandard {
    ISO27001 = 'ISO27001',
    NEN7510 = 'NEN7510',
}

export enum DocumentType {
    VALUE_CHAIN = 'VALUE_CHAIN',
    STAKEHOLDER_ANALYSIS = 'STAKEHOLDER_ANALYSIS',
    AUDIT_REPORT = 'AUDIT_REPORT',
    RISK_ANALYSIS = 'RISK_ANALYSIS',
} 