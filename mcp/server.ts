import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { analyzeCv } from '../src/engine/atsAnalyzer.js';
import { getFilterModes } from '../src/engine/presets.js';
import type { DocumentType, FilterModeConfig, FilterModeId } from '../src/engine/types.js';

async function extractTextFromFile(
  filePath: string,
  documentType: DocumentType = 'cv',
): Promise<{ text: string; warnings: string[] }> {
  const resolved = path.resolve(filePath);
  const ext = path.extname(resolved).toLowerCase();
  const warnings: string[] = [];

  if (ext === '.pdf') {
    const buffer = await readFile(resolved);
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      disableFontFace: true,
    });
    const pdf = await loadingTask.promise;

    const maxPages = documentType === 'cover_letter' ? 1 : 2;
    if (pdf.numPages > maxPages) {
      warnings.push(
        documentType === 'cover_letter'
          ? `Le PDF contient ${pdf.numPages} pages. Une lettre de motivation doit tenir sur 1 page.`
          : `Le PDF contient ${pdf.numPages} pages. La plupart des recruteurs et ATS privilégient 1 à 2 pages.`,
      );
    }

    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const rows = new Map<number, { x: number; str: string }[]>();

      for (const item of textContent.items) {
        if (!('str' in item)) continue;
        if (!item.str.trim()) continue;
        const y = Math.round(item.transform[5] / 3) * 3;
        const x = item.transform[4];
        const list = rows.get(y) ?? [];
        list.push({ x, str: item.str });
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
        warnings.push(
          'Mise en page multi-colonnes détectée dans le PDF : certains ATS anciens peuvent mélanger l’ordre de lecture.',
        );
      }

      pageTexts.push(lines.join('\n'));
    }

    const text = pageTexts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
    if (text.length < 60) {
      warnings.push(
        'Très peu de texte extrait du PDF : le fichier est peut-être une image scannée (illisible par un ATS).',
      );
    }
    return { text, warnings };
  }

  if (ext === '.docx') {
    const buffer = await readFile(resolved);
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (text.length < 60) {
      warnings.push('Très peu de texte extrait du DOCX.');
    }
    return { text, warnings };
  }

  if (ext === '.txt' || ext === '.md') {
    const raw = await readFile(resolved, 'utf8');
    return {
      text: raw.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
      warnings,
    };
  }

  throw new Error(`Format non supporté (${ext}). Formats acceptés : .pdf, .docx, .txt, .md`);
}

async function resolveInput(
  text?: string,
  filePath?: string,
  documentType: DocumentType = 'cv',
): Promise<{ text: string; warnings: string[] }> {
  if (filePath && filePath.trim()) {
    return extractTextFromFile(filePath.trim(), documentType);
  }
  return { text: (text ?? '').trim(), warnings: [] };
}

const server = new McpServer({
  name: 'ats-scan',
  version: '1.0.0',
});

const modeEnum = z.enum(['standard', 'strict', 'recruiter', 'keywords', 'custom']);
const docTypeEnum = z.enum(['cv', 'cover_letter']);

const customWeightsSchema = z
  .object({
    offer: z.number().min(0).max(100),
    structure: z.number().min(0).max(100),
    impact: z.number().min(0).max(100),
    readability: z.number().min(0).max(100),
  })
  .optional()
  .describe('Pondérations personnalisées si mode="custom".');

function buildAnalysisPayload(
  docText: string,
  docWarnings: string[],
  offerText: string,
  documentType: DocumentType,
  mode: FilterModeId,
  custom?: {
    customWeights?: FilterModeConfig['weights'];
    matchSynonyms?: boolean;
    strictSections?: boolean;
  },
) {
  const baseMode = getFilterModes(documentType)[mode];
  const modeConfig: FilterModeConfig =
    mode === 'custom'
      ? {
          ...baseMode,
          weights: custom?.customWeights ?? baseMode.weights,
          matchSynonyms: custom?.matchSynonyms ?? baseMode.matchSynonyms,
          strictSections: custom?.strictSections ?? baseMode.strictSections,
        }
      : baseMode;

  const result = analyzeCv(docText, offerText, modeConfig, docWarnings, documentType);

  return {
    documentType,
    mode: modeConfig.id,
    globalScore: result.globalScore,
    offerMatchScore: result.offerMatchScore,
    verdict: result.verdict,
    subscores: result.subscores,
    stats: result.stats,
    contacts: result.contacts,
    sectionsDetected: result.sections.map((s) => ({
      title: s.title,
      type: s.type,
      wordCount: s.wordCount,
    })),
    keywords: {
      total: result.keywords.length,
      foundCount: result.keywords.filter((k) => k.foundInCv).length,
      missing: result.keywords
        .filter((k) => !k.foundInCv)
        .map((k) => ({ term: k.term, category: k.category, importance: k.importance })),
      found: result.keywords
        .filter((k) => k.foundInCv)
        .map((k) => ({
          term: k.term,
          matchedVia: k.matchedVia ?? null,
          occurrences: k.occurrencesInCv,
        })),
    },
    metricsCount: result.metricsFound.length,
    metricsSample: result.metricsFound.slice(0, 10).map((m) => m.text),
    passivePhrases: result.passivePhrasesFound.map((p) => p.text),
    issues: result.issues,
  };
}

server.tool(
  'ats_list_modes',
  'Liste les modes de filtre ATS disponibles avec leurs pondérations et règles (pour CV ou lettre de motivation).',
  {
    documentType: docTypeEnum.default('cv').describe('Type de document : "cv" ou "cover_letter".'),
  },
  async (args) => {
    const modes = Object.values(getFilterModes(args.documentType)).map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      weights: m.weights,
      matchSynonyms: m.matchSynonyms,
      strictSections: m.strictSections,
      minMetricsTarget: m.minMetricsTarget,
      minWordCount: m.minWordCount,
      maxWordCount: m.maxWordCount,
    }));

    return {
      content: [{ type: 'text', text: JSON.stringify({ documentType: args.documentType, modes }, null, 2) }],
    };
  },
);

server.tool(
  'ats_analyze_cv',
  'Analyse un CV ou une lettre de motivation (texte ou chemin PDF/DOCX/TXT) face à une offre d’emploi optionnelle selon un mode de filtre ATS.',
  {
    cvPath: z.string().optional().describe('Chemin absolu vers le fichier (.pdf, .docx, .txt, .md).'),
    cvText: z.string().optional().describe('Texte brut du document si aucun fichier n’est fourni.'),
    offerPath: z.string().optional().describe('Chemin absolu vers un fichier contenant l’offre d’emploi.'),
    offerText: z.string().optional().describe('Texte de l’offre d’emploi pour calculer le % de correspondance.'),
    documentType: docTypeEnum.default('cv').describe('Type de document : "cv" (défaut) ou "cover_letter".'),
    mode: modeEnum.default('standard').describe('Mode de filtre ATS à appliquer.'),
    customWeights: customWeightsSchema,
    matchSynonyms: z.boolean().optional().describe('Accepter les synonymes (ex. JS/JavaScript) si mode="custom".'),
    strictSections: z.boolean().optional().describe('Exiger toutes les sections standard si mode="custom".'),
  },
  async (args) => {
    const doc = await resolveInput(args.cvText, args.cvPath, args.documentType);
    if (!doc.text) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Fournis soit cvPath (fichier), soit cvText (texte du document).' }],
      };
    }

    const offer = await resolveInput(args.offerText, args.offerPath);
    const payload = buildAnalysisPayload(doc.text, doc.warnings, offer.text, args.documentType, args.mode, {
      customWeights: args.customWeights,
      matchSynonyms: args.matchSynonyms,
      strictSections: args.strictSections,
    });

    return {
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    };
  },
);

server.tool(
  'ats_analyze_cover_letter',
  'Analyse une lettre de motivation (texte ou chemin PDF/DOCX/TXT) face à une offre d’emploi optionnelle : score (/100), structure (objet, salutation, appel à l’action, clôture, signature), formules bateau, équilibre vous/je et mots-clés.',
  {
    letterPath: z.string().optional().describe('Chemin absolu vers la lettre de motivation (.pdf, .docx, .txt, .md).'),
    letterText: z.string().optional().describe('Texte brut de la lettre de motivation si aucun fichier n’est fourni.'),
    offerPath: z.string().optional().describe('Chemin absolu vers un fichier contenant l’offre d’emploi.'),
    offerText: z.string().optional().describe('Texte de l’offre d’emploi pour mesurer l’alignement.'),
    mode: modeEnum.default('standard').describe('Mode de filtre à appliquer.'),
    customWeights: customWeightsSchema,
    matchSynonyms: z.boolean().optional().describe('Accepter les synonymes si mode="custom".'),
    strictSections: z.boolean().optional().describe('Exiger une structure stricte si mode="custom".'),
  },
  async (args) => {
    const doc = await resolveInput(args.letterText, args.letterPath, 'cover_letter');
    if (!doc.text) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Fournis soit letterPath (fichier), soit letterText (texte de la lettre).' }],
      };
    }

    const offer = await resolveInput(args.offerText, args.offerPath);
    const payload = buildAnalysisPayload(doc.text, doc.warnings, offer.text, 'cover_letter', args.mode, {
      customWeights: args.customWeights,
      matchSynonyms: args.matchSynonyms,
      strictSections: args.strictSections,
    });

    return {
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    };
  },
);

server.tool(
  'ats_compare_modes',
  'Compare les résultats d’un CV ou d’une lettre de motivation sur les 4 modes principaux (standard, strict, recruiter, keywords) en un seul appel.',
  {
    cvPath: z.string().optional().describe('Chemin absolu vers le fichier (.pdf, .docx, .txt, .md).'),
    cvText: z.string().optional().describe('Texte brut du document si aucun fichier n’est fourni.'),
    offerPath: z.string().optional().describe('Chemin absolu vers un fichier contenant l’offre d’emploi.'),
    offerText: z.string().optional().describe('Texte de l’offre d’emploi.'),
    documentType: docTypeEnum.default('cv').describe('Type de document : "cv" (défaut) ou "cover_letter".'),
  },
  async (args) => {
    const doc = await resolveInput(args.cvText, args.cvPath, args.documentType);
    if (!doc.text) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Fournis soit cvPath (fichier), soit cvText (texte du document).' }],
      };
    }

    const offer = await resolveInput(args.offerText, args.offerPath);
    const modes = getFilterModes(args.documentType);
    const modeIds: FilterModeId[] = ['standard', 'strict', 'recruiter', 'keywords'];

    const comparison = modeIds.map((id) => {
      const r = analyzeCv(doc.text, offer.text, modes[id], doc.warnings, args.documentType);
      return {
        mode: id,
        name: modes[id].name,
        globalScore: r.globalScore,
        offerMatchScore: r.offerMatchScore,
        verdict: r.verdict.label,
        subscores: r.subscores,
        topIssues: r.issues.slice(0, 3).map((i) => i.title),
      };
    });

    const std = analyzeCv(doc.text, offer.text, modes.standard, doc.warnings, args.documentType);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              documentType: args.documentType,
              comparison,
              missingKeywords: std.keywords
                .filter((k) => !k.foundInCv)
                .map((k) => ({ term: k.term, importance: k.importance })),
              stats: std.stats,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
