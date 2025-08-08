import { Body, Controller, Delete, Get, Param, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { OpenAiService } from '../open-ai/open-ai.service';
import { cleanJsonString } from './prompts/utils';
import * as fs from 'fs';
import * as path from 'node:path';
import { ComplianceStandard } from './dto/upload-document.dto';
import { Response } from 'express';
import { ExportToService } from "./export-to.service";
import { GeneratePromptService } from "./prompts/generate.prompt";

@Controller('documents')
export class DocumentsController {
  constructor(
      private readonly documentsService: DocumentsService,
      private readonly exportToService: ExportToService,
      private readonly generatePromptService: GeneratePromptService,
      private openaiService: OpenAiService,
  ) {}

  @Get('standards')
  async getComplianceStandards() {
    try {
      const standards = await this.documentsService.getComplianceStandards();
      return { standards };
    } catch (error) {
      console.error('Error reading standards from Azure:', error);
      return {
        message: 'Error reading standards from Azure Storage',
        error: error.message,
        standards: [],
      };
    }
  }

  @Get('standards/:fileName')
  async downloadStandard(
      @Param('fileName') fileName: string,
      @Res() res: Response,
  ) {
    try {
      const fileData = await this.documentsService.getStandardFile(fileName);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename=${fileName}`,
        'Content-Length': fileData.length,
      });

      return res.send(fileData);
    } catch (error) {
      console.error('Error downloading standard file from Azure:', error);
      return res.status(500).json({
        message: 'Error downloading standard file from Azure Storage',
        error: error.message,
      });
    }
  }

  @Post('test-prompt')
  @UseInterceptors(FileInterceptor('file'))
  async testPromptFromUpload(
      @UploadedFile() file: Express.Multer.File,
      @Body('documentType') documentType: string,
      @Res() res: Response
  ) {
    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    if (!documentType) {
      return res.status(400).json({ message: 'No document type provided' });
    }

    try {
      const promptPurpose = this.documentsService.getPromptPurpose(documentType);
      const prompt = await this.generatePromptService.generatePrompt(file, promptPurpose, []);
      return res.status(200).json({ prompt });
    } catch (error) {
      console.error('Error generating prompt from file:', error);
      return res.status(500).json({
        message: 'Failed to generate prompt from uploaded file',
        error: error.message,
      });
    }
  }

  @Post('standards/upload')
  @UseInterceptors(
      FileInterceptor('file', {
        storage: diskStorage({
          destination: './uploads/temp',
          filename: (req, file, cb) => {
            const sanitizedName = file.originalname.replace(
                /[^a-zA-Z0-9\._-]/g,
                '',
            );
            cb(null, sanitizedName);
          },
        }),
        fileFilter: (req, file, cb) => {
          if (
              file.mimetype !== 'application/pdf' &&
              !file.originalname.toLowerCase().endsWith('.pdf')
          ) {
            return cb(
                new Error('Only PDF files are allowed for standards'),
                false,
            );
          }
          cb(null, true);
        },
      }),
  )
  async uploadStandard(
      @UploadedFile() file: Express.Multer.File,
      @Res() res: Response,
  ) {
    if (!file) {
      return res
          .status(400)
          .json({ message: 'No file uploaded or file is not a PDF' });
    }

    try {
      const result = await this.documentsService.uploadStandard(
          file,
          file.filename,
      );

      return res.status(201).json({
        message: 'Standard uploaded successfully to Azure Storage',
        standard: {
          name: result.name,
          fileName: result.fileName,
          size: result.size,
          lastModified: result.lastModified,
          url: result.url,
        },
      });
    } catch (error) {
      console.error('Error uploading standard to Azure:', error);
      return res.status(500).json({
        message: 'Error uploading standard to Azure Storage',
        error: error.message,
      });
    } finally {
      const uploadsDir = path.join(__dirname, '../../uploads/temp');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
    }
  }

  @Post('upload')
  @UseInterceptors(
      FileInterceptor('file', {
        storage: diskStorage({
          destination: './uploads',
          filename: (req, file, cb) => {
            cb(null, `${Date.now()}${path.extname(file.originalname)}`);
          },
        }),
      }),
  )
  async uploadFile(
      @UploadedFile() file: Express.Multer.File,
      @Body('complianceStandards') complianceStandards: string | string[],  // complianceStandards can be a single string or an array
      @Body('documentType') documentType: string,
      @Res() res: any,
  ) {
    try {
      // Check for file upload
      if (!file) {
        console.error('No file uploaded');
        return res.status(400).json({ message: 'No file uploaded' });
      }

      // Normalize complianceStandards to an array
      const standardsArray = Array.isArray(complianceStandards)
          ? complianceStandards
          : [complianceStandards];  // If it's a single string, convert to array

      // Check if at least one compliance standard is selected
      if (standardsArray.length === 0) {
        return res.status(400).json({ message: 'At least one compliance standard is required' });
      }

      // Validate documentType
      if (!documentType) {
        console.error('Document type is missing');
        return res.status(400).json({ message: 'Document type is required' });
      }

      // Log the start of the process
      console.log('Processing file:', file.originalname);

      // Generate the prompt based on the document type
      const promptPurpose = this.documentsService.getPromptPurpose(documentType);
      const prompt = await this.generatePromptService.generatePrompt(file, promptPurpose, standardsArray);

      let extractedText;
      try {
        extractedText = await this.documentsService.extractText(file);
        if (!extractedText || extractedText.trim() === '') {
          console.error('No text extracted from the file');
          return res.status(400).json({
            message: 'Could not extract any text from the file. Please check if the file contains readable content.',
          });
        }
      } catch (extractError) {
        console.error('Error extracting text from file:', extractError);
        return res.status(500).json({
          message: 'Error extracting text from file',
          error: extractError.message,
        });
      }

      // Process the extracted text with OpenAI
      let openaiRes;
      try {
        openaiRes = await this.openaiService.processText(extractedText, prompt, true);
      } catch (aiError) {
        console.error('Error processing text with OpenAI:', aiError);
        return res.status(500).json({
          message: 'Error processing text with AI',
          error: aiError.message,
        });
      }

      const jsonRes = cleanJsonString(openaiRes);

      let jsonData;
      try {
        jsonData = JSON.parse(jsonRes);
      } catch (error) {
        console.error('Error parsing JSON:', error);
        return res.status(500).json({
          message: 'Error parsing OpenAI response as JSON',
          error: error.message,
          rawResponse: openaiRes.substring(0, 500) + '...', // First 500 chars for debugging
        });
      }

      console.log(jsonData);

      if (!jsonData || typeof jsonData !== 'object' || Object.keys(jsonData).length === 0) {
        console.error('Invalid JSON structure received from AI');
        return res.status(500).json({
          message: 'Invalid JSON structure received from AI',
          error: 'The AI response did not contain valid categories and questions',
        });
      }

      const questionsData: any[] = [];
      try {
        Object.keys(jsonData).forEach((category) => {
          if (!Array.isArray(jsonData[category])) {
            console.warn(`Category ${category} is not an array, skipping`);
            return;
          }

          jsonData[category].forEach((item: any) => {
            if (!item || typeof item !== 'object') {
              console.warn('Invalid item in category, skipping');
              return;
            }

            questionsData.push({
              id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              category: category,
              question: item.question || 'No question provided',
              required_documentation: item.required_documentation || 'No documentation required',
            });
          });
        });
      } catch (formatError) {
        console.error('Error formatting questions data:', formatError);
        return res.status(500).json({
          message: 'Error formatting questions data',
          error: formatError.message,
        });
      }

      if (questionsData.length === 0) {
        console.error('No questions generated');
        return res.status(500).json({
          message: 'No questions could be generated from the document',
          error: 'The AI could not extract meaningful questions from the document content',
        });
      }

      console.log('Returning questions data');
      return res.status(200).json({
        success: true,
        data: questionsData,
      });
    } catch (error) {
      console.error('Error in uploadFile:', error);
      return res.status(500).json({
        message: 'Error processing file',
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      });
    }
  }

  @Post('export')
  async exportDocument(
      @Body('data') data: any[],
      @Body('format') format: string,
      @Res() res: Response,
  ) {
    try {
      console.log('Received export request with format:', format);
      console.log('Data items count:', data?.length || 0);

      if (!data || !Array.isArray(data) || data.length === 0) {
        return res.status(400).json({ message: 'No data provided for export' });
      }

      if (!format) {
        format = 'excel'; // Default to Excel if format not specified
      }

      const validData = data.filter((item) =>
          item &&
          typeof item === 'object' &&
          item.category &&
          item.question &&
          item.required_documentation
      );

      if (validData.length === 0) {
        return res.status(400).json({
          message:
              'Invalid data format. Each item must have category, question, and required_documentation properties',
        });
      }

      try {
        switch (format.toLowerCase()) {
          case 'excel':
            return await this.exportToService.exportToExcel(validData, res);
          case 'word':
            return await this.exportToService.exportToWord(validData, res);
          case 'pdf':
            return await this.exportToService.exportToPdf(validData, res);
          default:
            return res.status(400).json({ message: 'Unsupported export format' });
        }
      } catch (exportError) {
        console.error('Error in export service:', exportError);
        return res.status(500).json({
          message: 'Error in export service',
          error: exportError.message,
        });
      }
    } catch (error) {
      console.error('Error exporting document:', error);
      return res.status(500).json({
        message: 'Error exporting document',
        error: error.message,
      });
    }
  }

  @Delete('standards/:fileName')
  async deleteStandard(
      @Param('fileName') fileName: string,
      @Res() res: Response,
  ) {
    try {
      const result = await this.documentsService.deleteStandard(fileName);

      if (result) {
        return res.status(200).json({
          message: `Standard "${fileName}" deleted successfully`,
          success: true,
        });
      } else {
        return res.status(404).json({
          message: `Standard "${fileName}" not found or could not be deleted`,
          success: false,
        });
      }
    } catch (error) {
      console.error('Error deleting standard file from Azure:', error);
      return res.status(500).json({
        message: 'Error deleting standard file from Azure Storage',
        error: error.message,
        success: false,
      });
    }
  }
}
