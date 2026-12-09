import Papa from 'papaparse';
import { AppError } from './AppError.js';

const MAX_EXTRACTED_CHARS = 180_000;

export function getFileExtension(filename = '') {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function isValidPdfMagicBytes(buffer) {
  return Boolean(buffer && buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-');
}

function normalizeWhitespace(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extrae texto plano verificable desde archivos PDF, TXT o CSV.
 */
export async function extractTextFromDocument({ buffer, filename, mimeType }) {
  const ext = getFileExtension(filename);

  if (!['.pdf', '.txt', '.csv'].includes(ext)) {
    throw AppError.badRequest('Extensión no permitida. Solo se aceptan archivos .pdf, .txt y .csv.');
  }

  let rawText = '';

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    if (!isValidPdfMagicBytes(buffer)) {
      throw AppError.badRequest('El archivo no corresponde a un PDF válido.');
    }
    try {
      const { PDFParse } = await import('pdf-parse');
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        const parsed = await parser.getText();
        rawText = parsed?.text || '';
      } finally {
        await parser.destroy();
      }
    } catch (err) {
      throw AppError.badRequest(
        `No se pudo extraer texto del PDF (puede estar cifrado o dañado): ${err.message}`,
      );
    }
  } else if (ext === '.csv' || mimeType === 'text/csv' || mimeType === 'application/vnd.ms-excel') {
    const csvText = buffer.toString('utf8');
    if (csvText.includes('\uFFFD')) {
      throw AppError.badRequest('El archivo CSV debe estar codificado en UTF-8.');
    }
    const parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
    if (parsed.errors?.length && !parsed.data?.length) {
      throw AppError.badRequest('No se pudo interpretar la estructura del archivo CSV.');
    }
    rawText = parsed.data
      .map((row) =>
        Object.entries(row)
          .filter(([, v]) => v != null && String(v).trim() !== '')
          .map(([k, v]) => `${k.trim()}: ${String(v).trim()}`)
          .join(' | '),
      )
      .filter(Boolean)
      .join('\n');
  } else {
    const txt = buffer.toString('utf8');
    if (txt.includes('\uFFFD')) {
      throw AppError.badRequest('El archivo TXT debe estar codificado en UTF-8.');
    }
    rawText = txt;
  }

  const normalized = normalizeWhitespace(rawText);
  if (!normalized || normalized.length < 20) {
    throw AppError.badRequest('El documento no contiene suficiente texto extraíble.');
  }
  if (normalized.length > MAX_EXTRACTED_CHARS) {
    return normalized.slice(0, MAX_EXTRACTED_CHARS);
  }
  return normalized;
}
