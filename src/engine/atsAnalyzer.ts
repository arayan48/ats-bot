import type {
  AtsAnalysisResult,
  ContactInfo,
  CvIssue,
  DocumentType,
  FilterModeConfig,
  KeywordCategory,
  KeywordMatch,
  ParsedSection,
  SectionType,
  TextSpanHit,
} from './types';

const STOPWORDS = new Set([
  // French
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux', 'et', 'ou', 'mais', 'donc', 'or', 'ni', 'car',
  'pour', 'par', 'avec', 'sans', 'sous', 'sur', 'dans', 'en', 'chez', 'vers', 'entre', 'dont', 'qui', 'que', 'quoi',
  'ce', 'cet', 'cette', 'ces', 'son', 'sa', 'ses', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'notre', 'nos', 'votre', 'vos',
  'leur', 'leurs', 'nous', 'vous', 'ils', 'elles', 'elle', 'il', 'on', 'se', 's', 'ne', 'pas', 'plus', 'moins', 'tres',
  'très', 'tout', 'tous', 'toute', 'toutes', 'etre', 'être', 'avoir', 'faire', 'est', 'sont', 'sera', 'seront', 'ete',
  'été', 'avez', 'avons', 'ont', 'fait', 'peut', 'peuvent', 'comme', 'aussi', 'ainsi', 'afin', 'lors', 'pendant', 'depuis',
  'poste', 'mission', 'missions', 'profil', 'recherche', 'recherché', 'recherchée', 'recherchons', 'equipe', 'équipe',
  'entreprise', 'societe', 'société', 'client', 'clients', 'projet', 'projets', 'experience', 'expérience', 'experiences',
  'expériences', 'ans', 'an', 'annee', 'années', 'niveau', 'minimum', 'maximum', 'cdi', 'cdd', 'stage', 'alternance',
  'paris', 'lyon', 'france', 'hybride', 'remote', 'teletravail', 'télétravail', 'votre', 'responsabilites', 'responsabilités',
  'sein', 'utilisateurs', 'utilisateur', 'plateforme', 'bonnes', 'pratiques', 'solide', 'maitrise', 'maîtrise',
  'indispensable', 'souhaite', 'souhaitée', 'apprecie', 'appréciée', 'sensibilite', 'sensibilité', 'participer', 'concevoir',
  'developper', 'développer', 'ameliorer', 'améliorer', 'deployer', 'déployer', 'evoluer', 'évoluer', 'personnes', 'autres',
  // English
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'our', 'you', 'will', 'are', 'have', 'has', 'been',
  'into', 'about', 'work', 'working', 'team', 'role', 'position', 'company', 'years', 'experience', 'strong', 'skills',
  'ability', 'knowledge', 'using', 'used', 'including', 'across', 'within', 'their', 'they', 'them', 'more', 'most',
]);

const TECH_TERMS = new Set([
  'typescript', 'javascript', 'react', 'nextjs', 'next.js', 'vue', 'vuejs', 'angular', 'svelte', 'node', 'nodejs', 'node.js',
  'express', 'nestjs', 'python', 'django', 'fastapi', 'flask', 'java', 'spring', 'kotlin', 'swift', 'swiftui', 'go', 'golang',
  'rust', 'c++', 'c#', '.net', 'php', 'laravel', 'symfony', 'ruby', 'rails', 'sql', 'postgresql', 'postgres', 'mysql',
  'mongodb', 'redis', 'elasticsearch', 'graphql', 'rest', 'api', 'html', 'html5', 'css', 'css3', 'tailwind', 'sass', 'scss',
  'vite', 'webpack', 'docker', 'kubernetes', 'k8s', 'aws', 'gcp', 'azure', 'terraform', 'ansible', 'linux', 'bash', 'git',
  'github', 'gitlab', 'ci/cd', 'cicd', 'jenkins', 'playwright', 'cypress', 'jest', 'vitest', 'pytest', 'junit', 'wcag',
  'accessibilité', 'accessibility', 'seo', 'oauth', 'jwt', 'microservices', 'serverless', 'cloudflare', 'vercel', 'supabase',
  'firebase', 'prisma', 'drizzle', 'pandas', 'numpy', 'pytorch', 'tensorflow', 'llm', 'rag', 'sql', 'nosql', 'kafka',
  'rabbitmq', 'prometheus', 'grafana', 'datadog', 'sentry', 'storybook', 'figma',
]);

const TOOL_TERMS = new Set([
  'jira', 'linear', 'notion', 'confluence', 'slack', 'figma', 'miro', 'postman', 'insomnia', 'vscode', 'xcode',
  'github actions', 'gitlab ci', 'tableau', 'power bi', 'excel', 'salesforce', 'hubspot', 'stripe', 'shopify', 'wordpress',
]);

const SOFT_TERMS = new Set([
  'agile', 'scrum', 'kanban', 'leadership', 'autonomie', 'communication', 'collaboration', 'mentorat', 'mentoring',
  'organisation', 'rigueur', 'anglais', 'english', 'produit', 'product', 'architecture', 'sécurité', 'security',
  'performance', 'qualité', 'tests', 'automatisés', 'monitoring', 'revues', 'code review', 'b2b', 'saas', 'full-stack',
  'fullstack', 'front-end', 'frontend', 'back-end', 'backend', 'devops', 'senior', 'lead',
]);

const SYNONYM_GROUPS: string[][] = [
  ['javascript', 'js', 'es6', 'es2023'],
  ['typescript', 'ts'],
  ['react', 'reactjs', 'react.js'],
  ['next.js', 'nextjs'],
  ['node.js', 'nodejs', 'node'],
  ['postgresql', 'postgres', 'psql'],
  ['kubernetes', 'k8s'],
  ['ci/cd', 'cicd', 'github actions', 'gitlab ci', 'intégration continue'],
  ['rest', 'api rest', 'restful'],
  ['wcag', 'accessibilité', 'accessibility', 'a11y'],
  ['full-stack', 'fullstack', 'full stack'],
  ['front-end', 'frontend', 'front end'],
  ['back-end', 'backend', 'back end'],
  ['tests automatisés', 'playwright', 'vitest', 'jest', 'cypress', 'testing'],
  ['agile', 'scrum', 'kanban'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud'],
  ['docker', 'conteneurs', 'containers'],
  ['anglais', 'english'],
];

const ACTION_VERBS = [
  'conçu', 'développé', 'piloté', 'optimisé', 'réduit', 'augmenté', 'automatisé', 'déployé', 'migré', 'dirigé',
  'créé', 'lancé', 'architecturé', 'amélioré', 'accéléré', 'livré', 'structuré', 'encadré', 'négocié', 'sécurisé',
  'résolu', 'refondu', 'intégré', 'coordonné', 'supervisé', 'géré', 'mis en place', 'collaboré', 'formé',
  'built', 'led', 'designed', 'developed', 'launched', 'scaled', 'reduced', 'increased', 'automated', 'deployed',
  'migrated', 'delivered', 'improved', 'architected', 'mentored', 'managed', 'created', 'engineered',
  'conçois', 'développe', 'pilote', 'optimise', 'réduis', 'augmente', 'automatise', 'déploie', 'contribue',
  'apporte', 'accompagne', 'construis', 'concevoir', 'optimiser', 'réduire', 'automatiser', 'contribuer',
];

const PASSIVE_PHRASES = [
  'responsable de',
  'chargé de',
  'chargée de',
  'en charge de',
  'participation à',
  'participé à',
  'aide à',
  'aidé à',
  'diverses tâches',
  'tâches diverses',
  'responsible for',
  'helped with',
  'duties included',
  'worked on',
];

const CLICHE_PHRASES = [
  'dynamique et motivé',
  'dynamique et motivée',
  'motivé et dynamique',
  'motivée et dynamique',
  'vivement intéressé',
  'vivement intéressée',
  'suite à votre annonce',
  "c'est avec un grand intérêt",
  'c’est avec un grand intérêt',
  'je me permets de vous écrire',
  'je me permets de vous adresser',
  'je me permets de postuler',
  'rigoureux et autonome',
  'rigoureuse et autonome',
  'autonome et rigoureux',
  'autonome et rigoureuse',
  'candidat idéal',
  'candidate idéale',
  'correspond en tous points',
  'forger une expérience',
  'mettre à profit mes compétences',
  'to whom it may concern',
  'i am writing to apply',
  'passionate and motivated',
  'hard-working',
  'team player',
  'think outside the box',
];

const SUBJECT_REGEX = /^(objet|réf\.?|ref\.?|subject)\s*:/i;
const GREETING_REGEX = /^(bonjour|madame|monsieur|mesdames|messieurs|chère?s?|dear|hello|hi)\b/i;
const GENERIC_GREETING_REGEX = /^(madame\s*,?\s*monsieur|monsieur\s*,?\s*madame|madame\s+ou\s+monsieur|to whom it may concern|dear sir\s*\/?\s*madam)\b/i;
const CLOSING_REGEX = /^(je reste à votre disposition|je demeure à votre disposition|dans l['’]attente|veuillez agréer|je vous prie d['’]agréer|cordialement|bien cordialement|très cordialement|respectueusement|sincères salutations|salutations distinguées|sincerely|best regards|kind regards|warm regards|respectfully|yours faithfully|yours sincerely|looking forward to hearing)/i;
const CTA_REGEX = /\b(entretien|échanger|echanger|rencontrer|disponible|disposition|discuter|discutons|appeler|appel|entrevue|rendez-vous|interview|call|meet|discuss|chat)\b/i;

const SECTION_PATTERNS: { type: SectionType; regex: RegExp }[] = [
  { type: 'summary', regex: /^(profil|résumé|resume|à propos|a propos|summary|profile|about|objectif|présentation)\b/i },
  { type: 'experience', regex: /^(expériences?|experiences?|parcours professionnel|work experience|employment|career)\b/i },
  { type: 'education', regex: /^(formations?|éducation|education|diplômes?|études|academic)\b/i },
  { type: 'skills', regex: /^(compétences?|competences?|skills|technologies|stack|savoir-faire|outils)\b/i },
  { type: 'projects', regex: /^(projets?|projects?|réalisations|portfolio)\b/i },
  { type: 'languages', regex: /^(langues?|languages?)\b/i },
  { type: 'certifications', regex: /^(certifications?|licences?|awards?|distinctions?)\b/i },
];

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseSections(lines: string[]): ParsedSection[] {
  const sections: ParsedSection[] = [];
  let current: ParsedSection = {
    id: 'sec-0',
    title: 'En-tête & Coordonnées',
    type: 'header',
    startLine: 0,
    endLine: 0,
    lines: [],
    wordCount: 0,
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    const isHeadingCandidate =
      trimmed.length > 0 &&
      trimmed.length <= 54 &&
      !trimmed.startsWith('-') &&
      !trimmed.startsWith('•') &&
      !trimmed.includes('@');

    let matchedType: SectionType | null = null;
    if (isHeadingCandidate) {
      for (const p of SECTION_PATTERNS) {
        if (p.regex.test(trimmed)) {
          matchedType = p.type;
          break;
        }
      }
    }

    if (matchedType && i > 0) {
      if (current.lines.length > 0) {
        current.endLine = i - 1;
        current.wordCount = countWords(current.lines.map((l) => l.text).join(' '));
        sections.push(current);
      }
      current = {
        id: `sec-${sections.length + 1}`,
        title: trimmed.replace(/[:]+$/, ''),
        type: matchedType,
        startLine: i,
        endLine: i,
        lines: [{ index: i, text: raw }],
        wordCount: 0,
      };
    } else {
      current.lines.push({ index: i, text: raw });
    }
  }

  if (current.lines.length > 0) {
    current.endLine = lines.length - 1;
    current.wordCount = countWords(current.lines.map((l) => l.text).join(' '));
    sections.push(current);
  }

  return sections;
}

function parseCoverLetterSections(lines: string[]): ParsedSection[] {
  const sections: ParsedSection[] = [];
  let current: ParsedSection = {
    id: 'sec-0',
    title: 'En-tête & Coordonnées',
    type: 'header',
    startLine: 0,
    endLine: 0,
    lines: [],
    wordCount: 0,
  };

  const pushCurrent = (endLine: number) => {
    if (current.lines.length === 0) return;
    current.endLine = endLine;
    current.wordCount = countWords(current.lines.map((l) => l.text).join(' '));
    sections.push(current);
  };

  const startSection = (type: SectionType, title: string, index: number, raw: string) => {
    pushCurrent(index - 1);
    current = {
      id: `sec-${sections.length + 1}`,
      title,
      type,
      startLine: index,
      endLine: index,
      lines: [{ index, text: raw }],
      wordCount: 0,
    };
  };

  const nonEmptyIndices = lines
    .map((l, idx) => ({ idx, trimmed: l.trim() }))
    .filter((x) => x.trimmed.length > 0);
  const lastNonEmptyIdx = nonEmptyIndices[nonEmptyIndices.length - 1]?.idx ?? -1;

  let seenBody = false;
  let seenClosing = false;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      current.lines.push({ index: i, text: raw });
      continue;
    }

    if (!seenBody && SUBJECT_REGEX.test(trimmed)) {
      startSection('subject', 'Objet', i, raw);
      continue;
    }

    if (!seenBody && trimmed.length <= 90 && GREETING_REGEX.test(trimmed)) {
      startSection('greeting', 'Salutation', i, raw);
      continue;
    }

    if (
      !seenClosing &&
      (seenBody || current.type === 'greeting') &&
      CLOSING_REGEX.test(trimmed)
    ) {
      seenClosing = true;
      startSection('closing', 'Formule de clôture', i, raw);
      continue;
    }

    if (seenClosing && current.type === 'closing') {
      // Short trailing line(s) after a closing line (e.g. candidate name)
      const isShortSignature = trimmed.length <= 50 && !/[.!?]$/.test(trimmed) && !CLOSING_REGEX.test(trimmed);
      if (isShortSignature && i >= lastNonEmptyIdx - 2) {
        startSection('signature', 'Signature', i, raw);
        continue;
      }
      current.lines.push({ index: i, text: raw });
      continue;
    }

    if (current.type === 'greeting' || current.type === 'subject') {
      seenBody = true;
      startSection('body', 'Corps de la lettre', i, raw);
      continue;
    }

    if (current.type === 'header' && !seenBody && trimmed.length > 100 && !trimmed.includes('@')) {
      seenBody = true;
      startSection('body', 'Corps de la lettre', i, raw);
      continue;
    }

    current.lines.push({ index: i, text: raw });
  }

  pushCurrent(lines.length - 1);
  return sections;
}

function extractContacts(text: string): ContactInfo {
  const email = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] ?? null;
  const phone = text.match(/(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}|\+\d{1,3}[\s.-]?\d{6,12}/)?.[0] ?? null;
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s|,;)]+/i)?.[0] ?? null;
  const github = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,;)]+/i)?.[0] ?? null;
  const portfolio =
    text.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[^\s|,;)]+/i)?.[0] ?? null;

  const firstLines = text.split('\n').slice(0, 6).join(' ');
  const locationMatch = firstLines.match(
    /\b(Paris|Lyon|Marseille|Toulouse|Bordeaux|Nantes|Lille|Strasbourg|Montpellier|Nice|Rennes|Grenoble|Genève|Bruxelles|Montréal|France|Remote|Télétravail)\b/i,
  );

  return {
    email,
    phone,
    linkedin,
    github,
    portfolio,
    location: locationMatch?.[0] ?? null,
  };
}

function countWords(text: string): number {
  const matches = text.match(/[a-zA-ZÀ-ÿ0-9+#.-]+/g);
  return matches ? matches.length : 0;
}

function classifyKeyword(termLower: string): KeywordCategory {
  if (TECH_TERMS.has(termLower)) return 'tech';
  if (TOOL_TERMS.has(termLower)) return 'tool';
  if (SOFT_TERMS.has(termLower)) return 'soft';
  if (/(développ|engineer|architect|designer|manager|analyst|consultant|lead|senior|junior|product)/i.test(termLower)) {
    return 'role';
  }
  return 'other';
}

function extractOfferKeywords(
  offerText: string,
  maxKeywords = 32,
): { term: string; normalized: string; freq: number; category: KeywordCategory }[] {
  if (!offerText.trim()) return [];

  const counts = new Map<string, { display: string; freq: number; category: KeywordCategory }>();

  // 1. Multi-word known expressions first
  const multiWordTerms = [
    'github actions', 'gitlab ci', 'ci/cd', 'api rest', 'rest api', 'node.js', 'next.js', 'tailwind css',
    'design system', 'tests automatisés', 'revues de code', 'code review', 'power bi', 'google cloud',
    'amazon web services', 'full-stack', 'front-end', 'back-end', 'machine learning', 'data science',
  ];

  const lowerOffer = offerText.toLowerCase();
  for (const phrase of multiWordTerms) {
    const regex = new RegExp(`(?<![a-z0-9])${escapeRegExp(phrase)}(?![a-z0-9])`, 'gi');
    const matches = lowerOffer.match(regex);
    if (matches && matches.length > 0) {
      const norm = normalizeText(phrase);
      counts.set(norm, {
        display: phrase,
        freq: matches.length,
        category: classifyKeyword(phrase),
      });
    }
  }

  // 2. Single tokens (preserve tech tokens like C++, C#, .NET, Next.js, CI/CD)
  const tokens = offerText.match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9+#./-]{1,28}/g) ?? [];
  for (const rawTok of tokens) {
    const cleaned = rawTok.replace(/^[./-]+|[.,;:!?()[\]"'/-]+$/g, '');
    if (cleaned.length < 2) continue;
    const lower = cleaned.toLowerCase();
    const norm = normalizeText(cleaned);

    if (STOPWORDS.has(lower) || STOPWORDS.has(norm)) continue;
    if (/^\d+$/.test(norm)) continue;

    const category = classifyKeyword(lower);
    const isKnown = category !== 'other';
    // Keep known terms even if freq = 1; unknown words only if length >= 4
    if (!isKnown && cleaned.length < 4) continue;

    const existing = counts.get(norm);
    if (existing) {
      existing.freq += 1;
    } else {
      counts.set(norm, {
        display: cleaned,
        freq: 1,
        category,
      });
    }
  }

  // Filter & rank: prioritize tech/tool/soft/role terms and frequent words
  const ranked = Array.from(counts.entries())
    .map(([normalized, data]) => ({
      term: data.display,
      normalized,
      freq: data.freq,
      category: data.category,
      weight:
        (data.category === 'tech' ? 5 : data.category === 'tool' ? 4 : data.category === 'soft' ? 3 : data.category === 'role' ? 2.5 : 1) +
        data.freq * 1.4,
    }))
    .filter((item) => item.category !== 'other' || item.freq >= 2)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, maxKeywords);

  return ranked;
}

function findSynonyms(normalizedTerm: string): string[] {
  for (const group of SYNONYM_GROUPS) {
    const normGroup = group.map(normalizeText);
    if (normGroup.includes(normalizedTerm)) {
      return normGroup.filter((g) => g !== normalizedTerm);
    }
  }
  return [];
}

function matchKeywordsAgainstCv(
  offerKeywords: ReturnType<typeof extractOfferKeywords>,
  cvLines: string[],
  matchSynonyms: boolean,
): KeywordMatch[] {
  const normLines = cvLines.map(normalizeText);

  return offerKeywords.map((kw, idx) => {
    const importance: 'high' | 'medium' | 'low' =
      kw.category === 'tech' || kw.freq >= 2 || idx < 8
        ? 'high'
        : kw.category === 'tool' || kw.category === 'soft'
          ? 'medium'
          : 'low';

    const exactRegex = new RegExp(`(?<![a-z0-9])${escapeRegExp(kw.normalized)}(?![a-z0-9])`, 'g');
    const lineIndices: number[] = [];
    let occurrences = 0;

    normLines.forEach((line, lineIdx) => {
      const m = line.match(exactRegex);
      if (m && m.length > 0) {
        occurrences += m.length;
        lineIndices.push(lineIdx);
      }
    });

    let matchedVia: string | undefined;

    if (occurrences === 0 && matchSynonyms) {
      const syns = findSynonyms(kw.normalized);
      for (const syn of syns) {
        const synRegex = new RegExp(`(?<![a-z0-9])${escapeRegExp(syn)}(?![a-z0-9])`, 'g');
        normLines.forEach((line, lineIdx) => {
          const m = line.match(synRegex);
          if (m && m.length > 0) {
            occurrences += m.length;
            if (!lineIndices.includes(lineIdx)) lineIndices.push(lineIdx);
            matchedVia = syn;
          }
        });
        if (occurrences > 0) break;
      }
    }

    return {
      term: kw.term,
      normalized: kw.normalized,
      category: kw.category,
      importance,
      frequencyInOffer: kw.freq,
      foundInCv: occurrences > 0,
      matchedVia,
      occurrencesInCv: occurrences,
      lineIndices,
    };
  });
}

function detectMetrics(lines: string[]): TextSpanHit[] {
  const hits: TextSpanHit[] = [];
  const metricRegex =
    /(?:[+-]?\d+(?:[.,]\d+)?\s?%|\b\d+(?:[\s.,]\d+)?\s?(?:k€|M€|€|\$|k\$|ms|s|x|fois|clients?|utilisateurs?|personnes?|composants?|produits?|sprints?|projets?|membres?|heures?|jours?|mois|ans?)\b|\bx\d+(?:[.,]\d+)?\b)/gi;

  lines.forEach((line, lineIndex) => {
    // Skip dates like "2021 – 2023" or phone numbers
    const sanitized = line
      .replace(/(?:\+33|0)[1-9](?:[\s.-]?\d{2}){4}/g, '')
      .replace(/\b(?:19|20)\d{2}\b/g, '');
    const matches = sanitized.match(metricRegex);
    if (matches) {
      for (const m of matches) {
        hits.push({ text: m.trim(), lineIndex });
      }
    }
  });
  return hits;
}

function detectActionVerbs(lines: string[]): TextSpanHit[] {
  const hits: TextSpanHit[] = [];
  const verbPattern = new RegExp(`\\b(${ACTION_VERBS.map(escapeRegExp).join('|')})\\b`, 'gi');

  lines.forEach((line, lineIndex) => {
    const matches = line.match(verbPattern);
    if (matches) {
      for (const m of matches) {
        hits.push({ text: m, lineIndex });
      }
    }
  });
  return hits;
}

function detectPassivePhrases(lines: string[], includeCliches = false): TextSpanHit[] {
  const hits: TextSpanHit[] = [];
  const phrases = includeCliches ? [...PASSIVE_PHRASES, ...CLICHE_PHRASES] : PASSIVE_PHRASES;
  const passivePattern = new RegExp(`(?<![A-Za-zÀ-ÿ])(${phrases.map(escapeRegExp).join('|')})(?![A-Za-zÀ-ÿ])`, 'gi');

  lines.forEach((line, lineIndex) => {
    const matches = line.match(passivePattern);
    if (matches) {
      for (const m of matches) {
        hits.push({ text: m, lineIndex });
      }
    }
  });
  return hits;
}

function detectCliches(lines: string[]): TextSpanHit[] {
  const hits: TextSpanHit[] = [];
  const pattern = new RegExp(`(?<![A-Za-zÀ-ÿ])(${CLICHE_PHRASES.map(escapeRegExp).join('|')})(?![A-Za-zÀ-ÿ])`, 'gi');
  lines.forEach((line, lineIndex) => {
    const matches = line.match(pattern);
    if (matches) {
      for (const m of matches) {
        hits.push({ text: m, lineIndex });
      }
    }
  });
  return hits;
}

export function analyzeCv(
  cvText: string,
  offerText: string,
  mode: FilterModeConfig,
  parseWarnings: string[] = [],
  documentType: DocumentType = 'cv',
): AtsAnalysisResult {
  const isLetter = documentType === 'cover_letter';
  const lines = cvText.split('\n');
  const sections = isLetter ? parseCoverLetterSections(lines) : parseSections(lines);
  const contacts = extractContacts(cvText);
  const wordCount = countWords(cvText);
  const bulletCount = lines.filter((l) => /^\s*[-•*▪‣]\s+/.test(l)).length;
  const pageEstimate = Math.max(
    1,
    Math.round((wordCount / (isLetter ? 360 : 480)) * 10) / 10,
  );
  const estimatedReadSeconds = Math.max(5, Math.round((wordCount / 220) * 60));

  const offerKeywords = extractOfferKeywords(offerText, isLetter ? 16 : 32);
  const keywords = matchKeywordsAgainstCv(offerKeywords, lines, mode.matchSynonyms);
  const metricsFound = detectMetrics(lines);
  const actionVerbsFound = detectActionVerbs(lines);
  const passivePhrasesFound = detectPassivePhrases(lines, isLetter);
  const clichesFound = isLetter ? detectCliches(lines) : [];

  const issues: CvIssue[] = [];

  for (let i = 0; i < parseWarnings.length; i++) {
    issues.push({
      id: `parse-${i}`,
      severity: 'warning',
      category: 'structure',
      title: 'Attention à la lecture du fichier',
      detail: parseWarnings[i],
    });
  }

  // 1. Offer Match Score
  let offerMatchScore: number | null = null;
  if (keywords.length > 0) {
    let earnedWeight = 0;
    let totalWeight = 0;
    for (const kw of keywords) {
      const w = kw.importance === 'high' ? 3 : kw.importance === 'medium' ? 2 : 1;
      totalWeight += w;
      if (kw.foundInCv) {
        earnedWeight += kw.matchedVia ? w * 0.85 : w;
      }
    }
    offerMatchScore = Math.round((earnedWeight / Math.max(1, totalWeight)) * 100);

    const missingHigh = keywords.filter((k) => !k.foundInCv && k.importance === 'high');
    if (missingHigh.length > 0) {
      issues.push({
        id: 'missing-high-kw',
        severity: missingHigh.length >= (isLetter ? 6 : 4) ? 'critical' : 'warning',
        category: 'offer',
        title: `${missingHigh.length} mot${missingHigh.length > 1 ? 's' : ''}-clé${missingHigh.length > 1 ? 's' : ''} prioritaire${missingHigh.length > 1 ? 's' : ''} absent${missingHigh.length > 1 ? 's' : ''}`,
        detail: isLetter
          ? `Intègre naturellement les plus pertinents (sans forcer) : ${missingHigh
              .slice(0, 6)
              .map((k) => k.term)
              .join(', ')}.`
          : `Ajoute si tu les maîtrises : ${missingHigh
              .slice(0, 6)
              .map((k) => k.term)
              .join(', ')}.`,
      });
    }
  }

  // 2. Structure Score
  let structureScore = 100;
  const sectionTypes = new Set(sections.map((s) => s.type));

  if (isLetter) {
    if (!sectionTypes.has('subject')) {
      structureScore -= mode.strictSections ? 16 : 12;
      issues.push({
        id: 'missing-subject',
        severity: mode.strictSections ? 'critical' : 'warning',
        category: 'structure',
        title: 'Objet de la lettre absent',
        detail: 'Ajoute une ligne « Objet : Candidature au poste de… » pour identifier le poste immédiatement.',
      });
    }

    const greetingSec = sections.find((s) => s.type === 'greeting');
    if (!greetingSec) {
      structureScore -= 18;
      issues.push({
        id: 'missing-greeting',
        severity: 'critical',
        category: 'structure',
        title: 'Formule d’appel non détectée',
        detail: 'Commence par une salutation claire (ex. « Bonjour Madame Martin, » ou « Madame, Monsieur, »).',
      });
    } else {
      const greetingLine = greetingSec.lines.find((l) => l.text.trim())?.text.trim() ?? '';
      if (GENERIC_GREETING_REGEX.test(greetingLine)) {
        if (mode.strictSections) structureScore -= 6;
        issues.push({
          id: 'generic-greeting',
          severity: 'tip',
          category: 'structure',
          title: 'Salutation générique',
          detail: 'Personnalise avec le nom du recruteur si tu peux le trouver dans l’offre ou sur LinkedIn.',
          lineIndex: greetingSec.startLine,
        });
      }
    }

    const bodySec = sections.find((s) => s.type === 'body');
    const bodyParagraphs = bodySec
      ? bodySec.lines
          .map((l) => l.text.trim())
          .join('\n')
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
      : [];

    if (!bodySec || bodyParagraphs.length === 0) {
      structureScore -= 35;
      issues.push({
        id: 'missing-body',
        severity: 'critical',
        category: 'structure',
        title: 'Corps de la lettre introuvable',
        detail: 'Rédige 3 à 4 paragraphes courts : accroche, preuves concrètes, adéquation avec l’équipe.',
      });
    } else if (bodyParagraphs.length < 2) {
      structureScore -= 12;
      issues.push({
        id: 'single-paragraph',
        severity: 'warning',
        category: 'structure',
        title: 'Un seul bloc de texte',
        detail: 'Aère ta lettre en 3 à 4 paragraphes distincts (accroche, parcours, projection).',
        lineIndex: bodySec.startLine,
      });
    }

    if (!sectionTypes.has('closing')) {
      structureScore -= 18;
      issues.push({
        id: 'missing-closing',
        severity: 'critical',
        category: 'structure',
        title: 'Formule de politesse absente',
        detail: 'Termine par une formule simple et professionnelle (ex. « Bien cordialement, »).',
      });
    }

    if (!sectionTypes.has('signature')) {
      structureScore -= 6;
      issues.push({
        id: 'missing-signature',
        severity: 'tip',
        category: 'structure',
        title: 'Signature non détectée',
        detail: 'Signe avec ton prénom et ton nom sous la formule de politesse.',
      });
    }

    const closingAndEndText = sections
      .filter((s) => s.type === 'closing' || s.type === 'body')
      .flatMap((s) => s.lines.map((l) => l.text))
      .join(' ');
    if (bodySec && !CTA_REGEX.test(closingAndEndText)) {
      structureScore -= 8;
      issues.push({
        id: 'missing-cta',
        severity: 'warning',
        category: 'structure',
        title: 'Aucun appel à l’action',
        detail: 'Propose explicitement un échange ou un entretien en fin de lettre.',
      });
    }

    if (!contacts.email) {
      structureScore -= 10;
      issues.push({
        id: 'missing-email',
        severity: 'warning',
        category: 'structure',
        title: 'Adresse e-mail introuvable',
        detail: 'Ajoute ton e-mail en en-tête pour que le recruteur puisse te répondre directement.',
      });
    }
    if (!contacts.phone) {
      structureScore -= 5;
      issues.push({
        id: 'missing-phone',
        severity: 'tip',
        category: 'structure',
        title: 'Numéro de téléphone absent',
        detail: 'Un numéro en en-tête facilite la prise de contact pour un entretien.',
      });
    }
  } else {
    const requiredSections: { type: SectionType; label: string; penalty: number }[] = [
      { type: 'experience', label: 'Expériences professionnelles', penalty: mode.strictSections ? 28 : 22 },
      { type: 'skills', label: 'Compétences', penalty: mode.strictSections ? 22 : 16 },
      { type: 'education', label: 'Formation', penalty: mode.strictSections ? 18 : 12 },
    ];

    for (const req of requiredSections) {
      if (!sectionTypes.has(req.type)) {
        structureScore -= req.penalty;
        issues.push({
          id: `missing-sec-${req.type}`,
          severity: 'critical',
          category: 'structure',
          title: `Section « ${req.label} » non détectée`,
          detail: `Utilise un titre standard reconnu par les ATS (ex. ${req.label.toUpperCase()}).`,
        });
      }
    }

    if (!contacts.email) {
      structureScore -= 15;
      issues.push({
        id: 'missing-email',
        severity: 'critical',
        category: 'structure',
        title: 'Adresse e-mail introuvable',
        detail: 'Place une adresse e-mail en texte clair en haut du CV.',
      });
    }
    if (!contacts.phone) {
      structureScore -= 8;
      issues.push({
        id: 'missing-phone',
        severity: 'warning',
        category: 'structure',
        title: 'Numéro de téléphone absent',
        detail: 'Ajoute un numéro joignable en en-tête pour faciliter le rappel.',
      });
    }
    if (!contacts.linkedin && !contacts.github && !contacts.portfolio) {
      structureScore -= 7;
      issues.push({
        id: 'missing-links',
        severity: 'tip',
        category: 'structure',
        title: 'Aucun lien LinkedIn, GitHub ou portfolio',
        detail: 'Un lien cliquable rassure le recruteur et complète ton profil.',
      });
    }
    if (!sectionTypes.has('summary') && mode.strictSections) {
      structureScore -= 8;
      issues.push({
        id: 'missing-summary',
        severity: 'tip',
        category: 'structure',
        title: 'Pas d’accroche / résumé en haut',
        detail: 'Un résumé de 2 à 3 lignes aide à cadrer ton profil dès les premières secondes.',
      });
    }
  }
  structureScore = Math.max(0, Math.min(100, structureScore));

  // 3. Impact Score (metrics + action verbs - passive phrases/clichés)
  const metricRatio = Math.min(1, metricsFound.length / Math.max(1, mode.minMetricsTarget));
  const verbRatio = Math.min(1, actionVerbsFound.length / (isLetter ? 4 : 6));
  const passivePenalty = mode.penalizePassive
    ? Math.min(isLetter ? 28 : 25, passivePhrasesFound.length * (isLetter ? 6 : 8))
    : 0;

  let impactScore: number;
  if (isLetter) {
    const bodyText = sections
      .filter((s) => s.type === 'body' || s.type === 'closing')
      .flatMap((s) => s.lines.map((l) => l.text))
      .join(' ');
    const selfCount = (bodyText.match(/\b(je|j['’]|mon|ma|mes|moi|i|my|me)\b/gi) ?? []).length;
    const youCount = (bodyText.match(/\b(vous|votre|vos|you|your)\b/gi) ?? []).length;
    const totalPronouns = selfCount + youCount;
    const youRatio = totalPronouns > 0 ? youCount / totalPronouns : 0.3;
    const focusScore = youRatio >= 0.25 ? 1 : youRatio / 0.25;

    impactScore = Math.max(
      0,
      Math.min(100, Math.round(metricRatio * 40 + verbRatio * 30 + focusScore * 30 - passivePenalty)),
    );

    if (totalPronouns >= 6 && youRatio < 0.2) {
      issues.push({
        id: 'self-centered',
        severity: 'warning',
        category: 'impact',
        title: 'Lettre très centrée sur toi',
        detail: 'Parle davantage de l’entreprise, de ses enjeux et de ce que tu peux lui apporter (« vous », « votre »).',
      });
    }
  } else {
    impactScore = Math.max(
      0,
      Math.min(100, Math.round(metricRatio * 60 + verbRatio * 40 - passivePenalty)),
    );
  }

  if (metricsFound.length < mode.minMetricsTarget) {
    issues.push({
      id: 'low-metrics',
      severity: metricsFound.length === 0 ? 'critical' : 'warning',
      category: 'impact',
      title: `Peu de résultats chiffrés (${metricsFound.length}/${mode.minMetricsTarget} visés)`,
      detail: 'Ajoute des ordres de grandeur : %, nombre d’utilisateurs, budget, délai réduit ou taille d’équipe.',
    });
  }

  if (isLetter && mode.penalizePassive && clichesFound.length > 0) {
    const first = clichesFound[0];
    issues.push({
      id: 'cliche-phrases',
      severity: 'warning',
      category: 'impact',
      title: `${clichesFound.length} formule${clichesFound.length > 1 ? 's' : ''} bateau détectée${clichesFound.length > 1 ? 's' : ''}`,
      detail: `Remplace « ${first.text} » par un fait précis ou une raison concrète de postuler.`,
      lineIndex: first.lineIndex,
    });
  }

  const purePassiveCount = isLetter
    ? passivePhrasesFound.length - clichesFound.length
    : passivePhrasesFound.length;

  if (mode.penalizePassive && purePassiveCount > 0) {
    const first = isLetter
      ? (passivePhrasesFound.find(
          (p) => !clichesFound.some((c) => c.lineIndex === p.lineIndex && c.text === p.text),
        ) ?? passivePhrasesFound[0])
      : passivePhrasesFound[0];
    issues.push({
      id: 'passive-phrases',
      severity: 'warning',
      category: 'impact',
      title: `${purePassiveCount} tournure${purePassiveCount > 1 ? 's' : ''} passive${purePassiveCount > 1 ? 's' : ''} détectée${purePassiveCount > 1 ? 's' : ''}`,
      detail: `Remplace « ${first.text} » par un verbe d’action direct (Conçu, Piloté, Optimisé, Déployé).`,
      lineIndex: first.lineIndex,
    });
  }

  // 4. Readability Score
  let readabilityScore = 100;
  const docLabel = isLetter ? 'Lettre' : 'CV';
  if (wordCount < mode.minWordCount) {
    readabilityScore -= 28;
    issues.push({
      id: 'too-short',
      severity: 'warning',
      category: 'readability',
      title: `${docLabel} trop court${isLetter ? 'e' : ''} (${wordCount} mots)`,
      detail: isLetter
        ? `Vise au moins ${mode.minWordCount} mots pour argumenter ton parcours et ton intérêt.`
        : `Vise au moins ${mode.minWordCount} mots pour donner assez de contexte aux filtres ATS.`,
    });
  } else if (wordCount > mode.maxWordCount) {
    readabilityScore -= 22;
    issues.push({
      id: 'too-long',
      severity: 'warning',
      category: 'readability',
      title: `${docLabel} dense (${wordCount} mots)`,
      detail: `Dans ce mode, vise moins de ${mode.maxWordCount} mots pour garder une lecture fluide.`,
    });
  }

  if (isLetter) {
    if (pageEstimate > 1.2) {
      readabilityScore -= 15;
      issues.push({
        id: 'over-one-page',
        severity: 'warning',
        category: 'readability',
        title: `Risque de dépasser 1 page (~${pageEstimate} p.)`,
        detail: 'Une lettre de motivation doit rester sur une seule page (environ 200 à 350 mots).',
      });
    }

    const longParagraphs = lines
      .map((text, index) => ({ text: text.trim(), index }))
      .filter((l) => l.text.length > 480);

    if (longParagraphs.length > 0) {
      readabilityScore -= Math.min(20, longParagraphs.length * 8);
      issues.push({
        id: 'long-blocks',
        severity: 'tip',
        category: 'readability',
        title: `${longParagraphs.length} paragraphe${longParagraphs.length > 1 ? 's' : ''} trop long${longParagraphs.length > 1 ? 's' : ''}`,
        detail: 'Raccourcis les paragraphes au-delà de 5 lignes pour faciliter la lecture.',
        lineIndex: longParagraphs[0].index,
      });
    }
  } else {
    if (bulletCount < 4) {
      readabilityScore -= 18;
      issues.push({
        id: 'few-bullets',
        severity: 'tip',
        category: 'readability',
        title: 'Peu de listes à puces',
        detail: 'Structure tes réalisations avec des puces courtes (1 à 2 lignes max par point).',
      });
    }

    const longLines = lines
      .map((text, index) => ({ text: text.trim(), index }))
      .filter((l) => l.text.length > 190);

    if (longLines.length > 0) {
      readabilityScore -= Math.min(20, longLines.length * 6);
      issues.push({
        id: 'long-blocks',
        severity: 'tip',
        category: 'readability',
        title: `${longLines.length} paragraphe${longLines.length > 1 ? 's' : ''} très long${longLines.length > 1 ? 's' : ''}`,
        detail: 'Découpe les blocs denses en puces concises pour la lecture rapide.',
        lineIndex: longLines[0].index,
      });
    }
  }

  readabilityScore = Math.max(0, Math.min(100, readabilityScore));

  // Weighted global score
  const w = mode.weights;
  let globalScore: number;
  if (offerMatchScore === null) {
    const denom = Math.max(1, w.structure + w.impact + w.readability);
    globalScore = Math.round(
      (structureScore * w.structure + impactScore * w.impact + readabilityScore * w.readability) / denom,
    );
  } else {
    const denom = Math.max(1, w.offer + w.structure + w.impact + w.readability);
    globalScore = Math.round(
      (offerMatchScore * w.offer +
        structureScore * w.structure +
        impactScore * w.impact +
        readabilityScore * w.readability) /
        denom,
    );
  }

  const verdict =
    globalScore >= 78
      ? {
          label: isLetter ? 'Prête à envoyer' : 'Passe le filtre ATS',
          tone: 'good' as const,
          summary:
            offerMatchScore !== null
              ? `Bon alignement avec l’offre (${offerMatchScore}%) et structure lisible.`
              : 'Structure solide et contenu clair. Ajoute une offre pour mesurer la correspondance exacte.',
        }
      : globalScore >= 56
        ? {
            label: isLetter ? 'Bonne base, à affiner' : 'Moyen, à optimiser',
            tone: 'warn' as const,
            summary:
              offerMatchScore !== null
                ? `Correspondance partielle (${offerMatchScore}%). Quelques ajustements ciblés peuvent te faire passer le seuil.`
                : 'Base correcte, mais plusieurs leviers (chiffres, structure) restent à renforcer.',
          }
        : {
            label: isLetter ? 'À retravailler' : 'Risque de rejet ATS',
            tone: 'bad' as const,
            summary:
              offerMatchScore !== null
                ? `Trop de mots-clés manquants (${offerMatchScore}%) ou structure fragile pour ce mode.`
                : isLetter
                  ? 'La lettre manque de repères clés (objet, salutation, clôture ou preuves concrètes).'
                  : 'Le CV manque de repères clés (sections, contacts ou impact mesurable).',
          };

  // Sort issues by severity
  const sevOrder = { critical: 0, warning: 1, tip: 2 };
  issues.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);

  return {
    documentType,
    globalScore,
    offerMatchScore,
    subscores: {
      offer: offerMatchScore,
      structure: structureScore,
      impact: impactScore,
      readability: readabilityScore,
    },
    verdict,
    sections,
    contacts,
    keywords,
    metricsFound,
    actionVerbsFound,
    passivePhrasesFound,
    issues,
    stats: {
      wordCount,
      lineCount: lines.length,
      charCount: cvText.length,
      bulletCount,
      estimatedReadSeconds,
      pageEstimate,
    },
  };
}
