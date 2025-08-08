const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Checking for external dependencies...');

// Function to check if a command is available
function checkCommand(command, name, installInstructions) {
  return new Promise((resolve) => {
    exec(`${command} --version`, (error, stdout) => {
      if (error) {
        console.warn(`⚠️ ${name} is not installed or not in PATH.`);
        console.log(`ℹ️ ${installInstructions}`);
        resolve(false);
      } else {
        console.log(`✅ ${name} is installed: ${stdout.trim()}`);
        resolve(true);
      }
    });
  });
}

// Check for pandoc (for Word document generation)
const pandocInstructions = 
  'To install Pandoc (for Word document export):\n' +
  '- Windows: Download from https://pandoc.org/installing.html\n' +
  '- macOS: brew install pandoc\n' +
  '- Linux: sudo apt-get install pandoc';

// Check for wkhtmltopdf (for PDF generation)
const wkhtmltopdfInstructions = 
  'To install wkhtmltopdf (for PDF export):\n' +
  '- Windows: Download from https://wkhtmltopdf.org/downloads.html\n' +
  '- macOS: brew install wkhtmltopdf\n' +
  '- Linux: sudo apt-get install wkhtmltopdf';

// Create a fallback implementation for PDF generation
function createPdfFallback() {
  const fallbackDir = path.join(__dirname, '../src/documents/utils');
  const fallbackFile = path.join(fallbackDir, 'pdf-fallback.ts');
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(fallbackDir)) {
    fs.mkdirSync(fallbackDir, { recursive: true });
  }
  
  // Check if fallback already exists
  if (fs.existsSync(fallbackFile)) {
    console.log(`✅ PDF fallback implementation already exists at ${fallbackFile}`);
    return;
  }
  
  // Create fallback implementation using html-pdf or pdfkit
  const fallbackContent = `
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
`;

  // Write the fallback file
  fs.writeFileSync(fallbackFile, fallbackContent);
  console.log(`✅ Created PDF fallback implementation at ${fallbackFile}`);
}

// Create a fallback implementation for Word document generation
function createWordFallback() {
  const fallbackDir = path.join(__dirname, '../src/documents/utils');
  const fallbackFile = path.join(fallbackDir, 'word-fallback.ts');
  
  // Create directory if it doesn't exist
  if (!fs.existsSync(fallbackDir)) {
    fs.mkdirSync(fallbackDir, { recursive: true });
  }
  
  // Check if fallback already exists
  if (fs.existsSync(fallbackFile)) {
    console.log(`✅ Word fallback implementation already exists at ${fallbackFile}`);
    return;
  }
  
  // Create fallback implementation using docx
  const fallbackContent = `
import * as fs from 'fs';
import { Document, Packer, Paragraph, Table, TableCell, TableRow, HeadingLevel, AlignmentType, BorderStyle } from 'docx';

/**
 * Fallback function to create a Word document when pandoc is not available
 * @param data Array of question data
 * @param outputPath Path to output DOCX file
 * @returns Promise that resolves when document is created
 */
export async function createWordDocument(data: any[], outputPath: string): Promise<void> {
  // Create table with header row
  const table = new Table({
    width: {
      size: 100,
      type: "pct",
    },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: "auto" },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: "auto" },
      left: { style: BorderStyle.SINGLE, size: 1, color: "auto" },
      right: { style: BorderStyle.SINGLE, size: 1, color: "auto" },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "auto" },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: "auto" },
    },
    rows: [
      // Header row
      new TableRow({
        tableHeader: true,
        children: [
          new TableCell({
            shading: {
              fill: "F2F2F2",
            },
            children: [new Paragraph("Category")],
          }),
          new TableCell({
            shading: {
              fill: "F2F2F2",
            },
            children: [new Paragraph("Question")],
          }),
          new TableCell({
            shading: {
              fill: "F2F2F2",
            },
            children: [new Paragraph("Required Documentation")],
          }),
        ],
      }),
      // Data rows
      ...data.map(
        (item) =>
          new TableRow({
            children: [
              new TableCell({
                children: [new Paragraph(item.category)],
              }),
              new TableCell({
                children: [new Paragraph(item.question)],
              }),
              new TableCell({
                children: [new Paragraph(item.required_documentation)],
              }),
            ],
          })
      ),
    ],
  });

  // Create document with sections
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: "Audit Questions",
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
          }),
          table,
        ],
      },
    ],
  });

  // Generate document
  const buffer = await Packer.toBuffer(doc);
  
  // Write to file
  fs.writeFileSync(outputPath, buffer);
}
`;

  // Write the fallback file
  fs.writeFileSync(fallbackFile, fallbackContent);
  console.log(`✅ Created Word fallback implementation at ${fallbackFile}`);
}

// Run checks
async function runChecks() {
  const hasPandoc = await checkCommand('pandoc', 'Pandoc', pandocInstructions);
  const hasWkhtmltopdf = await checkCommand('wkhtmltopdf', 'wkhtmltopdf', wkhtmltopdfInstructions);
  
  // Create fallbacks if needed
  if (!hasPandoc) {
    createWordFallback();
  }
  
  if (!hasWkhtmltopdf) {
    createPdfFallback();
  }
  
  console.log('\nDependency check complete. You can still use the application, but some export features may use fallback implementations.');
}

runChecks(); 