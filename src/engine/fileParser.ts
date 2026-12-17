import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import type { DocumentType, ParsedDocument } from './types';

// Configure PDF.js worker using Vite's asset URL resolution
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

export async function parseUploadedFile(
  file: File,
  documentType: DocumentType = 'cv',
): Promise<ParsedDocument> {
  const name = file.name;
  const lower = name.toLowerCase();

  if (lower.endsWith('.pdf')) {
    return parsePdf(file, documentType);
  }
  if (lower.endsWith('.docx')) {
    return parseDocx(file);
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const text = await file.text();
    return {
      fileName: name,
      fileType: 'txt',
      text: cleanExtractedText(text),
      parseWarnings: [],
    };
  }

  throw new Error('Format non supporté. Utilise un fichier PDF, DOCX ou TXT.');
}

async function parsePdf(file: File, documentType: DocumentType): Promise<ParsedDocument> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  const pdfPageImages: string[] = [];
  const parseWarnings: string[] = [];

  const maxPages = documentType === 'cover_letter' ? 1 : 2;
  if (pdf.numPages > maxPages) {
    parseWarnings.push(
      documentType === 'cover_letter'
        ? `Le PDF contient ${pdf.numPages} pages. Une lettre de motivation doit tenir sur 1 page.`
        : `Le PDF contient ${pdf.numPages} pages. La plupart des recruteurs et ATS privilégient 1 à 2 pages.`,
    );
  }

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Group items by approximate Y position to preserve real visual lines
    const rows = new Map<number, { x: number; str: string }[]>();
    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      if (!str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      const x = item.transform[4];
      const list = rows.get(y) ?? [];
      list.push({ x, str });
      rows.set(y, list);
    }

    const sortedY = Array.from(rows.keys()).sort((a, b) => b - a);
    const lines: string[] = [];
    let multiColumnSuspects = 0;

    for (const y of sortedY) {
      const cols = rows.get(y)!.sort((a, b) => a.x - b.x);
      let line = '';
      for (let i = 0; i < cols.length; i++) {
        if (i > 0) {
          const gap = cols[i].x - cols[i - 1].x;
          if (gap > 180) {
            multiColumnSuspects++;
            line += ' | ';
          } else {
            line += ' ';
          }
        }
        line += cols[i].str;
      }
      lines.push(line.replace(/\s+/g, ' ').trim());
    }

    if (multiColumnSuspects >= 6 && pageNum === 1) {
      parseWarnings.push(
        'Mise en page multi-colonnes détectée dans le PDF : certains ATS anciens peuvent mélanger l’ordre de lecture.',
      );
    }

    pageTexts.push(lines.join('\n'));

    // Render visual preview of first 3 pages max to keep memory light
    if (pageNum <= 3) {
      const viewport = page.getViewport({ scale: 1.4 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        pdfPageImages.push(canvas.toDataURL('image/png'));
      }
    }
  }

  const fullText = cleanExtractedText(pageTexts.join('\n\n'));
  if (fullText.length < 60) {
    parseWarnings.push(
      'Très peu de texte extrait du PDF : le fichier est peut-être une image scannée (illisible par un ATS).',
    );
  }

  return {
    fileName: file.name,
    fileType: 'pdf',
    text: fullText,
    pdfPageImages,
    parseWarnings,
  };
}

async function parseDocx(file: File): Promise<ParsedDocument> {
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  const text = cleanExtractedText(result.value);
  const parseWarnings: string[] = [];

  if (text.length < 60) {
    parseWarnings.push('Très peu de texte trouvé dans le DOCX. Vérifie que le contenu n’est pas dans des images.');
  }

  return {
    fileName: file.name,
    fileType: 'docx',
    text,
    parseWarnings,
  };
}

function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
