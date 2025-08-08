import {Injectable} from '@nestjs/common';
import * as fs from 'node:fs';
import * as pdfParse from 'pdf-parse';
import * as path from 'path';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import {AzureStorageService} from '../azure-storage/azure-storage.service';
import {DocumentType} from "./dto/upload-document.dto";
import {Response} from "express";
import {exec} from "child_process";
// import { Buffer as  } from 'exceljs/index';

@Injectable()
export class DocumentsService {
    constructor(private readonly azureStorageService: AzureStorageService) {
    }

    isMulterFile(file: any): file is Express.Multer.File {
        return file && typeof file === 'object' && 'path' in file;
    }

    async extractText(file: Express.Multer.File | Buffer, bufferExt?: string): Promise<string> {
        let buffer: Buffer;
        let bufferExtension;
        console.log(file);
        console.log(this.isMulterFile(file));
        if (file instanceof Buffer && bufferExt) {
            buffer = file;  // file is a Buffer
            bufferExtension = bufferExt;
        } else if (this.isMulterFile(file)) {
            // Using the type guard, TypeScript knows this is an Express.Multer.File
            buffer = await this.convertFileToBuffer(file.path);
            bufferExtension = file.path;
        } else {
            throw new Error("Invalid input. Expected a Buffer or a Multer.File.");
        }

        return await this.processBuffer(buffer, bufferExtension);
    }



    async processBuffer(buffer: Buffer,  detectedType: string): Promise<string> {
        console.log("detected type:" + detectedType);
        if (!detectedType) {
            throw new Error('Unable to determine the file type');
        }

        // const mimeType = detectedType.mime;
        // console.log(
        //     `Processing file: ${originalName}, MIME type: ${fileExtension}`,
        // );
        //
        // // Check file extension as a fallback for MIME type
        const fileExt = path.extname(detectedType).toLowerCase();
        //
        // // Handle Excel files first to prevent mammoth errors
        if (
            detectedType.includes('excel') ||
            detectedType.includes('xlsx') ||
            detectedType.includes('xls') ||
            detectedType.includes('spreadsheet') ||
            fileExt === '.xlsx' ||
            fileExt === '.xls' ||
            fileExt === '.csv'
        ) {
            return await this.extractTextFromExcel(buffer);
        } else if (detectedType.includes('pdf') || fileExt === '.pdf') {
            return await this.extractTextFromPDF(buffer);
        } else if (
            detectedType.includes('word') ||
            detectedType.includes('docx') ||
            detectedType.includes('doc') ||
            fileExt === '.doc' ||
            fileExt === '.docx'
        ) {
            return await this.extractTextFromWord(buffer);
        }

        console.log(
            // `Unsupported file format: ${fileExtension}, extension: ${fileExt}`,
        );
        throw new Error(
            'Unsupported file format. Please upload a PDF, Word document, or Excel file.',
        );
    }

    async extractTextFromPDF(dataBuffer: Buffer): Promise<string> {
        const pdfData = await pdfParse(dataBuffer);
        return pdfData.text;
    }

    async extractTextFromWord(buffer: Buffer): Promise<string> {
        const result = await mammoth.extractRawText({buffer});
        return result.value;
    }

    async convertFileToBuffer(filePath: string): Promise<Buffer> {
        try {
            console.log(`Reading Excel file from: ${filePath}`);

            // Check if file exists
            if (!fs.existsSync(filePath)) {
                console.error(`File does not exist: ${filePath}`);
                throw new Error('Excel file not found');
            }

            // Get file stats to check if it's empty
            const stats = fs.statSync(filePath);
            if (stats.size === 0) {
                console.error(`File is empty: ${filePath}`);
                throw new Error('File is empty');
            }

            // Read file as buffer
            return fs.readFileSync(filePath);
        } catch {
            throw new Error(`Cannot read file`);
        }

    }

    async extractTextFromExcel(buffer: Buffer): Promise<string> {
        try {
            // Try to read the workbook with different options
            let workbook;
            try {
                // Use type: 'buffer' for reading from buffer
                workbook = XLSX.read(buffer, {
                    type: 'buffer',
                    cellDates: true,
                    cellNF: false,
                    cellText: true,
                });
            } catch (readError) {
                console.error(`Error reading Excel with buffer type:`, readError);
            }

            if (
                !workbook ||
                !workbook.SheetNames ||
                workbook.SheetNames.length === 0
            ) {
                console.error('No sheets found in workbook');
                return 'No content found in the Excel file.';
            }

            console.log(
                `Successfully read workbook. Sheets: ${workbook.SheetNames.join(', ')}`,
            );

            let result = '';

            // Process each sheet
            for (const sheetName of workbook.SheetNames) {
                try {
                    console.log(`Processing sheet: ${sheetName}`);
                    const worksheet = workbook.Sheets[sheetName];

                    if (!worksheet) {
                        console.log(`Sheet ${sheetName} is empty or invalid`);
                        continue;
                    }

                    // Add sheet name as a header
                    result += `Sheet: ${sheetName}\n`;

                    // Try to convert to text using sheet_to_txt (if available) or sheet_to_csv
                    try {
                        // First try CSV conversion (most reliable for text extraction)
                        const csv = XLSX.utils.sheet_to_csv(worksheet, {
                            blankrows: false,
                            skipHidden: true,
                        });

                        if (csv && csv.length > 0) {
                            result += `${csv}\n\n`;
                            continue;
                        }
                    } catch (csvError) {
                        console.error(`Error converting sheet to CSV:`, csvError);
                        // Fall back to JSON method
                    }

                    // Fall back to JSON method if CSV fails
                    try {
                        // Convert sheet to JSON with error handling
                        const sheetData = XLSX.utils.sheet_to_json(worksheet, {
                            header: 1,
                            defval: '', // Default value for empty cells
                            blankrows: false,
                        });

                        if (
                            !sheetData ||
                            !Array.isArray(sheetData) ||
                            sheetData.length === 0
                        ) {
                            console.log(`No data found in sheet ${sheetName}`);
                            continue;
                        }

                        console.log(`Converted sheet to JSON. Rows: ${sheetData.length}`);

                        // Convert rows to text
                        for (const row of sheetData) {
                            if (Array.isArray(row) && row.length > 0) {
                                // Convert all cell values to strings and handle null/undefined
                                const rowText = row
                                    .map((cell) => {
                                        if (cell === null || cell === undefined) return '';
                                        if (typeof cell === 'object') {
                                            try {
                                                return JSON.stringify(cell);
                                            } catch (e) {
                                                return String(cell);
                                            }
                                        }
                                        return String(cell);
                                    })
                                    .join(' ');

                                if (rowText.trim()) {
                                    result += rowText + '\n';
                                }
                            }
                        }

                        result += '\n';
                    } catch (jsonError) {
                        console.error(
                            `Error processing sheet ${sheetName} as JSON:`,
                            jsonError,
                        );
                        result += `Error processing sheet ${sheetName}: ${jsonError.message}\n\n`;
                    }
                } catch (sheetError) {
                    console.error(`Error processing sheet ${sheetName}:`, sheetError);
                    result += `Error processing sheet ${sheetName}: ${sheetError.message}\n\n`;
                }
            }

            if (!result || result.trim() === '') {
                console.log('No content extracted from Excel file');
                return 'No readable content found in the Excel file.';
            }

            console.log('Successfully extracted text from Excel file');
            return result;
        } catch (error) {
            console.error('Error extracting text from Excel file:', error);
            throw error; // Propagate the original error for better debugging
        }
    }

    async getComplianceStandards() {
        try {
            // Only get standards from Azure Blob Storage
            const standards = await this.azureStorageService.listFiles();

            // Map Azure file data to compliance standards format
            return standards.map((file) => ({
                name: path.basename(file.name, path.extname(file.name)),
                fileName: file.name,
                size: file.size || 0,
                lastModified: file.lastModified || new Date(),
            }));
        } catch (error) {
            console.error('Error reading standards from Azure:', error);
            throw new Error(`Failed to read standards from Azure: ${error.message}`);
        }
    }

    async uploadStandard(file: Express.Multer.File, fileName: string) {
        try {
            // Only upload to Azure Blob Storage
            const result = await this.azureStorageService.uploadFile(file, fileName);
            return {
                url: result,
                fileName: fileName,
                name: path.basename(fileName, path.extname(fileName)),
                size: file.size,
                lastModified: new Date(),
            };
        } catch (error) {
            console.error('Error uploading standard to Azure:', error);
            throw error;
        }
    }

    async getStandardFile(fileName: string): Promise<Buffer> {
        try {
            // Only get from Azure Blob Storage
            const fileData = await this.azureStorageService.downloadFile(fileName);
            return fileData as Buffer;
        } catch (error) {
            console.error(`Error getting standard ${fileName} from Azure:`, error);
            throw new Error(`Standard file ${fileName} not found in Azure storage`);
        }
    }

    async deleteStandard(fileName: string): Promise<boolean> {
        try {
            // Delete from Azure Blob Storage
            return await this.azureStorageService.deleteFile(fileName);
        } catch (error) {
            console.error(`Error deleting standard ${fileName} from Azure:`, error);
            throw new Error(
                `Failed to delete standard file ${fileName} from Azure storage: ${error.message}`,
            );
        }
    }


    getPromptPurpose(documentType: string): string {
        switch (documentType) {
            case DocumentType.VALUE_CHAIN:
                return 'value chain analysis';
            case DocumentType.STAKEHOLDER_ANALYSIS:
                return 'stakeholder analysis';
            case DocumentType.AUDIT_REPORT:
                return 'internal audit';
            case DocumentType.RISK_ANALYSIS:
                return 'risk analysis';
            default:
                return 'internal audit'; // Default to internal audit
        }
    }
}
