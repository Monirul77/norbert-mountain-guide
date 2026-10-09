import { PDFParse } from "pdf-parse";

/**
 * Extracts plain text from a PDF buffer for assertions. PDFKit applies
 * per-character kerning, which fragments strings in the raw PDF stream, so
 * naive substring search on the bytes does not work — this goes through a
 * real PDF text layer parser instead.
 */
export async function extractPdfText(pdf: Buffer): Promise<string> {
  const parser = new PDFParse({ data: pdf });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}
