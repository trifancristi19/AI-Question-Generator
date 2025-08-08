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