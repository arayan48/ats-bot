export type DocumentType = 'cv' | 'cover_letter';

export type FilterModeId = 'standard' | 'strict' | 'recruiter' | 'keywords' | 'custom';

export interface ModeWeights {
  offer: number;
  structure: number;
  impact: number;
  readability: number;
}

export interface FilterModeConfig {
  id: FilterModeId;
  name: string;
  shortLabel: string;
  description: string;
  weights: ModeWeights;
  matchSynonyms: boolean;
  strictSections: boolean;
  minMetricsTarget: number;
  minWordCount: number;
  maxWordCount: number;
  penalizePassive: boolean;
}

export interface HighlightLayers {
  matchedKeywords: boolean;
  metrics: boolean;
  actionVerbs: boolean;
  warnings: boolean;
}

export type SectionType =
  | 'header'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'languages'
  | 'certifications'
  | 'subject'
  | 'greeting'
  | 'body'
  | 'closing'
  | 'signature'
  | 'other';

export interface ParsedSection {
  id: string;
  title: string;
  type: SectionType;
  startLine: number;
  endLine: number;
  lines: { index: number; text: string }[];
  wordCount: number;
}

export interface ContactInfo {
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  github: string | null;
  portfolio: string | null;
  location: string | null;
}

export type KeywordCategory = 'tech' | 'tool' | 'soft' | 'role' | 'other';

export interface KeywordMatch {
  term: string;
  normalized: string;
  category: KeywordCategory;
  importance: 'high' | 'medium' | 'low';
  frequencyInOffer: number;
  foundInCv: boolean;
  matchedVia?: string;
  occurrencesInCv: number;
  lineIndices: number[];
}

export interface TextSpanHit {
  text: string;
  lineIndex: number;
}

export interface CvIssue {
  id: string;
  severity: 'critical' | 'warning' | 'tip';
  category: 'offer' | 'structure' | 'impact' | 'readability';
  title: string;
  detail: string;
  lineIndex?: number;
}

export interface AtsAnalysisResult {
  documentType: DocumentType;
  globalScore: number;
  offerMatchScore: number | null;
  subscores: {
    offer: number | null;
    structure: number;
    impact: number;
    readability: number;
  };
  verdict: {
    label: string;
    tone: 'good' | 'warn' | 'bad';
    summary: string;
  };
  sections: ParsedSection[];
  contacts: ContactInfo;
  keywords: KeywordMatch[];
  metricsFound: TextSpanHit[];
  actionVerbsFound: TextSpanHit[];
  passivePhrasesFound: TextSpanHit[];
  issues: CvIssue[];
  stats: {
    wordCount: number;
    lineCount: number;
    charCount: number;
    bulletCount: number;
    estimatedReadSeconds: number;
    pageEstimate: number;
  };
}

export interface ParsedDocument {
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'manual';
  text: string;
  pdfPageImages?: string[];
  parseWarnings: string[];
}
