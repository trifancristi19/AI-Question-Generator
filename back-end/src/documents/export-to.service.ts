import {Response} from "express";
import * as path from "path";
import * as fs from "fs";
import {exec} from "child_process";
import * as XLSX from "xlsx";
import {Injectable} from "@nestjs/common";

@Injectable()
export class ExportToService {
    // Helper method to ensure the uploads directory exists
    private ensureUploadsDir(): string {
        const uploadsDir = path.join(__dirname, '../../uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }
        return uploadsDir;
    }

    async exportToWord(data: any[], res: Response) {
        try {
            // Ensure uploads directory exists
            const uploadsDir = this.ensureUploadsDir();
            
            // Create HTML content for Word document
            let htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Audit Questions</title>
          <style>
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            h1 { text-align: center; }
            .category { background-color: #f9f9f9; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>Audit Questions</h1>
          <table>
            <tr>
              <th>Category</th>
              <th>Question</th>
              <th>Required Documentation</th>
            </tr>
      `;

            // Add data rows
            data.forEach((item) => {
                htmlContent += `
          <tr>
            <td>${item.category}</td>
            <td>${item.question}</td>
            <td>${item.required_documentation}</td>
          </tr>
        `;
            });

            // Close HTML tags
            htmlContent += `
          </table>
        </body>
        </html>
      `;

            // Define file paths
            const htmlFilePath = path.join(
                uploadsDir,
                'audit_questions.html',
            );
            const docxFilePath = path.join(
                uploadsDir,
                'audit_questions.docx',
            );

            // Write HTML to file
            fs.writeFileSync(htmlFilePath, htmlContent);

            // Use child_process to check if pandoc is available
            const { exec } = require('child_process');

            // Check if pandoc is installed
            exec('pandoc --version', async (error) => {
                try {
                    if (error) {
                        console.log('Pandoc not found, using fallback implementation');

                        try {
                            // Use fallback implementation
                            const { createWordDocument } = await import(
                                './utils/word-fallback'
                                );
                            await createWordDocument(data, docxFilePath);

                            // Send file as response
                            return res.download(
                                docxFilePath,
                                'audit_questions.docx',
                                (err) => {
                                    if (err) {
                                        console.error('Error sending DOCX file:', err);
                                        res
                                            .status(500)
                                            .json({ message: 'Error sending Word file' });
                                    }
                                    // Delete files after sending
                                    try {
                                        fs.unlinkSync(htmlFilePath);
                                        fs.unlinkSync(docxFilePath);
                                    } catch (cleanupErr) {
                                        console.error('Error cleaning up files:', cleanupErr);
                                    }
                                },
                            );
                        } catch (fallbackError) {
                            console.error('Error using Word fallback:', fallbackError);
                            // If fallback fails, send HTML as a last resort
                            return res.download(
                                htmlFilePath,
                                'audit_questions.html',
                                (err) => {
                                    if (err) {
                                        console.error('Error sending HTML file:', err);
                                        res
                                            .status(500)
                                            .json({ message: 'Error generating Word file' });
                                    }
                                    // Delete file after sending
                                    try {
                                        fs.unlinkSync(htmlFilePath);
                                    } catch (cleanupErr) {
                                        console.error('Error cleaning up files:', cleanupErr);
                                    }
                                },
                            );
                        }
                    } else {
                        // Use pandoc to convert HTML to DOCX
                        exec(
                            `pandoc -f html -t docx -o "${docxFilePath}" "${htmlFilePath}"`,
                            (convError) => {
                                if (convError) {
                                    console.error('Error converting to DOCX:', convError);
                                    return res.status(500).json({
                                        message: 'Error converting to Word format',
                                        error: convError.message,
                                    });
                                }

                                // Send DOCX file
                                return res.download(
                                    docxFilePath,
                                    'audit_questions.docx',
                                    (err) => {
                                        if (err) {
                                            console.error('Error sending DOCX file:', err);
                                            res
                                                .status(500)
                                                .json({ message: 'Error sending Word file' });
                                        }
                                        // Delete files after sending
                                        try {
                                            fs.unlinkSync(htmlFilePath);
                                            fs.unlinkSync(docxFilePath);
                                        } catch (cleanupErr) {
                                            console.error('Error cleaning up files:', cleanupErr);
                                        }
                                    },
                                );
                            },
                        );
                    }
                } catch (processingError) {
                    console.error('Error in Word export process:', processingError);
                    return res.status(500).json({
                        message: 'Error processing Word export',
                        error: processingError.message,
                    });
                }
            });

            // Note: This function will return before the exec callbacks complete
            // The response will be handled in the callbacks
        } catch (error) {
            console.error('Error exporting to Word:', error);
            return res.status(500).json({
                message: 'Error exporting to Word',
                error: error.message,
            });
        }
    }

    async exportToPdf(data: any[], res: Response) {
        try {
            // Ensure uploads directory exists
            const uploadsDir = this.ensureUploadsDir();
            
            // Create HTML content for PDF
            let htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Audit Questions</title>
          <style>
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            h1 { text-align: center; }
            .category { background-color: #f9f9f9; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>Audit Questions</h1>
          <table>
            <tr>
              <th>Category</th>
              <th>Question</th>
              <th>Required Documentation</th>
            </tr>
      `;

            // Add data rows
            data.forEach((item) => {
                htmlContent += `
          <tr>
            <td>${item.category}</td>
            <td>${item.question}</td>
            <td>${item.required_documentation}</td>
          </tr>
        `;
            });

            // Close HTML tags
            htmlContent += `
          </table>
        </body>
        </html>
      `;

            // Define file paths
            const htmlFilePath = path.join(
                uploadsDir,
                'audit_questions.html',
            );
            const pdfFilePath = path.join(
                uploadsDir,
                'audit_questions.pdf',
            );

            // Write HTML to file
            fs.writeFileSync(htmlFilePath, htmlContent);

            // Use a child process to check if wkhtmltopdf is available
            const { exec } = require('child_process');

            // Check if wkhtmltopdf is installed
            exec('wkhtmltopdf --version', async (error) => {
                try {
                    if (error) {
                        console.log('wkhtmltopdf not found, using fallback implementation');

                        try {
                            // Use fallback implementation
                            const { convertHtmlToPdf } = await import('./utils/pdf-fallback');
                            await convertHtmlToPdf(htmlFilePath, pdfFilePath);

                            // Send file as response
                            return res.download(pdfFilePath, 'audit_questions.pdf', (err) => {
                                if (err) {
                                    console.error('Error sending PDF file:', err);
                                    res.status(500).json({ message: 'Error sending PDF file' });
                                }
                                // Delete files after sending
                                try {
                                    fs.unlinkSync(htmlFilePath);
                                    fs.unlinkSync(pdfFilePath);
                                } catch (cleanupErr) {
                                    console.error('Error cleaning up files:', cleanupErr);
                                }
                            });
                        } catch (fallbackError) {
                            console.error('Error using PDF fallback:', fallbackError);
                            // If fallback fails, send HTML as a last resort
                            return res.download(
                                htmlFilePath,
                                'audit_questions.html',
                                (err) => {
                                    if (err) {
                                        console.error('Error sending HTML file:', err);
                                        res
                                            .status(500)
                                            .json({ message: 'Error generating PDF file' });
                                    }
                                    // Delete file after sending
                                    try {
                                        fs.unlinkSync(htmlFilePath);
                                    } catch (cleanupErr) {
                                        console.error('Error cleaning up files:', cleanupErr);
                                    }
                                },
                            );
                        }
                    } else {
                        // Use wkhtmltopdf to convert HTML to PDF
                        exec(
                            `wkhtmltopdf "${htmlFilePath}" "${pdfFilePath}"`,
                            (convError) => {
                                if (convError) {
                                    console.error('Error converting to PDF:', convError);
                                    return res.status(500).json({
                                        message: 'Error converting to PDF format',
                                        error: convError.message,
                                    });
                                }

                                // Send PDF file
                                return res.download(
                                    pdfFilePath,
                                    'audit_questions.pdf',
                                    (err) => {
                                        if (err) {
                                            console.error('Error sending PDF file:', err);
                                            res
                                                .status(500)
                                                .json({ message: 'Error sending PDF file' });
                                        }
                                        // Delete files after sending
                                        try {
                                            fs.unlinkSync(htmlFilePath);
                                            fs.unlinkSync(pdfFilePath);
                                        } catch (cleanupErr) {
                                            console.error('Error cleaning up files:', cleanupErr);
                                        }
                                    },
                                );
                            },
                        );
                    }
                } catch (processingError) {
                    console.error('Error in PDF export process:', processingError);
                    return res.status(500).json({
                        message: 'Error processing PDF export',
                        error: processingError.message,
                    });
                }
            });

            // Note: This function will return before the exec callbacks complete
            // The response will be handled in the callbacks
        } catch (error) {
            console.error('Error exporting to PDF:', error);
            return res.status(500).json({
                message: 'Error exporting to PDF',
                error: error.message,
            });
        }
    }
    async exportToExcel(data: any[], res: Response) {
        try {
            // Ensure uploads directory exists
            const uploadsDir = this.ensureUploadsDir();
            
            // Convert the data to Excel format
            const excelData = data.map((item) => ({
                Category: item.category,
                Question: item.question,
                Required_Documentation: item.required_documentation,
            }));

            // Create a worksheet
            const worksheet = XLSX.utils.json_to_sheet(excelData);

            // Create a workbook and append worksheet
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Audit Questions');

            // Define file path
            const filePath = path.join(
                uploadsDir,
                'audit_questions.xlsx',
            );

            // Write workbook to file
            XLSX.writeFile(workbook, filePath);

            // Send file as a response
            return res.download(filePath, 'audit_questions.xlsx', (err) => {
                if (err) {
                    console.error('Error sending file:', err);
                    res.status(500).json({ message: 'Error generating Excel file' });
                }
                // Optional: Delete file after sending
                fs.unlinkSync(filePath);
            });
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            return res.status(500).json({
                message: 'Error exporting to Excel',
                error: error.message,
            });
        }
    }

}