import { Injectable } from '@nestjs/common';
import { DocumentsService } from '../documents.service';
import { documentInstructions, promptTemplate } from './data'; // Import from data.ts
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class GeneratePromptService {
    constructor(private readonly documentsService: DocumentsService) {}


    async generatePrompt(file: Express.Multer.File, purpose: string, complianceStandards: string[]): Promise<string> {
        try {
            // Extract file extension and get document text using DocumentsService
            const extension = path.extname(file.originalname).replace('.', '').toLowerCase();
            const documentText = await this.documentsService.extractText(file, extension);


            // Generate the dynamic instructions for the prompt based on document type and compliance standards
            const dynamicInstructions = await this.generateDynamicInstructions(purpose, complianceStandards, documentText);


            // Build the final prompt using the static template and dynamic instructions
            const finalPrompt = promptTemplate
                .replace('{documentText}', documentText) // Insert extracted document text
                .replace('{dynamicInstructions}', dynamicInstructions); // Insert dynamic instructions


            return finalPrompt;
        } catch (error) {
            console.error('Error generating prompt:', error);
            throw new Error('Failed to generate the prompt');
        }
    }

    async generateDynamicInstructions(purpose: string, complianceStandards: string[], documentText: string): Promise<string> {
        let dynamicInstructions = '';

        // Generate purpose-specific instructions
        if (purpose === 'stakeholder analysis') {
            dynamicInstructions += documentInstructions.stakeholderAnalysis;
            if (documentText.includes('risk')) {
                dynamicInstructions += `
         Ignore questions related to Risk Management, as this document is focused on Stakeholder Analysis.
       `;
            }
        } else if (purpose === 'audit report') {
            dynamicInstructions += documentInstructions.auditReport;
        } else if (purpose === 'risk analysis') {
            dynamicInstructions += documentInstructions.riskAnalysis;
        } else if (purpose === 'value chain analysis') {
            dynamicInstructions += documentInstructions.valueChainAnalysis;
        }

        // Add instructions based on the selected compliance standards
        for (const standard of complianceStandards) {
            dynamicInstructions += `
       For **${standard}**, analyze the document for relevant compliance areas and generate questions based on the content of the document type (${purpose}).
     `;
        }

        return dynamicInstructions;
    }
}

