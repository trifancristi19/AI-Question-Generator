import * as fs from 'fs';
import * as pdf from 'html-pdf';

/**
 * Fallback function to convert HTML to PDF when wkhtmltopdf is not available
 * @param htmlPath Path to HTML file
 * @param pdfPath Path to output PDF file
 * @returns Promise that resolves when conversion is complete
 */
export function convertHtmlToPdf(htmlPath: string, pdfPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const htmlContent = fs.readFileSync(htmlPath, 'utf8');
    
    const options = {
      format: 'A4',
      border: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm'
      }
    };
    
    pdf.create(htmlContent, options).toFile(pdfPath, (err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
} 