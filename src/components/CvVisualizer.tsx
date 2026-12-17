import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Code2, Eye, FileImage } from 'lucide-react';
import type {
  AtsAnalysisResult,
  HighlightLayers,
  ParsedDocument,
  SectionType,
} from '../engine/types';

interface CvVisualizerProps {
  cvText: string;
  doc: ParsedDocument | null;
  analysis: AtsAnalysisResult;
  layers: HighlightLayers;
  focusedLine: number | null;
  onToggleLayer: (layer: keyof HighlightLayers) => void;
}

type ViewMode = 'annotated' | 'pdf' | 'raw';

const SECTION_LABELS: Record<SectionType, string> = {
  header: 'En-tête',
  summary: 'Profil',
  experience: 'Expérience',
  education: 'Formation',
  skills: 'Compétences',
  projects: 'Projets',
  languages: 'Langues',
  certifications: 'Certifications',
  subject: 'Objet',
  greeting: 'Salutation',
  body: 'Corps',
  closing: 'Clôture',
  signature: 'Signature',
  other: 'Section',
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface HighlightToken {
  start: number;
  end: number;
  kind: 'keyword' | 'metric' | 'warning';
}

function renderHighlightedLine(
  line: string,
  lineIndex: number,
  analysis: AtsAnalysisResult,
  layers: HighlightLayers,
): React.ReactNode {
  if (!line.trim()) return '\u00A0';

  const spans: HighlightToken[] = [];

  const collectMatches = (terms: string[], kind: HighlightToken['kind']) => {
    for (const term of terms) {
      if (!term || term.length < 2) continue;
      const rx = new RegExp(`(?<![A-Za-zÀ-ÿ0-9])${escapeRegExp(term)}(?![A-Za-zÀ-ÿ0-9])`, 'gi');
      let m: RegExpExecArray | null;
      while ((m = rx.exec(line)) !== null) {
        spans.push({ start: m.index, end: m.index + m[0].length, kind });
      }
    }
  };

  if (layers.warnings) {
    collectMatches(
      analysis.passivePhrasesFound.filter((p) => p.lineIndex === lineIndex).map((p) => p.text),
      'warning',
    );
  }
  if (layers.matchedKeywords) {
    collectMatches(
      analysis.keywords
        .filter((k) => k.foundInCv && k.lineIndices.includes(lineIndex))
        .flatMap((k) => (k.matchedVia ? [k.term, k.matchedVia] : [k.term])),
      'keyword',
    );
  }
  if (layers.metrics) {
    collectMatches(
      analysis.metricsFound.filter((m) => m.lineIndex === lineIndex).map((m) => m.text),
      'metric',
    );
  }

  if (spans.length === 0) return line;

  const priority: Record<HighlightToken['kind'], number> = {
    warning: 3,
    keyword: 2,
    metric: 1,
  };

  spans.sort((a, b) => a.start - b.start || priority[b.kind] - priority[a.kind]);

  const merged: HighlightToken[] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (!last || s.start >= last.end) {
      merged.push(s);
    } else if (priority[s.kind] > priority[last.kind]) {
      merged[merged.length - 1] = s;
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;

  merged.forEach((span, idx) => {
    if (span.start > cursor) parts.push(line.slice(cursor, span.start));
    const cls =
      span.kind === 'keyword'
        ? 'hl-keyword'
        : span.kind === 'metric'
          ? 'hl-metric'
          : 'hl-warning';
    parts.push(
      <mark key={`${lineIndex}-${idx}`} className={cls}>
        {line.slice(span.start, span.end)}
      </mark>,
    );
    cursor = span.end;
  });

  if (cursor < line.length) parts.push(line.slice(cursor));
  return parts;
}

export const CvVisualizer: React.FC<CvVisualizerProps> = ({
  cvText,
  doc,
  analysis,
  layers,
  focusedLine,
  onToggleLayer,
}) => {
  const [view, setView] = useState<ViewMode>('annotated');
  const lineRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const hasPdfImages = Boolean(doc?.pdfPageImages && doc.pdfPageImages.length > 0);
  const effectiveView: ViewMode = view === 'pdf' && !hasPdfImages ? 'annotated' : view;

  useEffect(() => {
    if (focusedLine === null) return;
    if (effectiveView !== 'annotated') setView('annotated');
    lineRefs.current.get(focusedLine)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusedLine, effectiveView]);

  const isLetter = analysis.documentType === 'cover_letter';
  const rawLines = useMemo(() => cvText.split('\n'), [cvText]);

  return (
    <section className="cv-stage" aria-label={isLetter ? 'Visuel de la lettre' : 'Visuel du CV'}>
      <div className="viz-toolbar">
        <div className="tab-group" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={effectiveView === 'annotated'}
            className={`tab-btn ${effectiveView === 'annotated' ? 'active' : ''}`}
            onClick={() => setView('annotated')}
          >
            <Eye size={14} />
            Annoté
          </button>
          {hasPdfImages && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveView === 'pdf'}
              className={`tab-btn ${effectiveView === 'pdf' ? 'active' : ''}`}
              onClick={() => setView('pdf')}
            >
              <FileImage size={14} />
              PDF
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={effectiveView === 'raw'}
            className={`tab-btn ${effectiveView === 'raw' ? 'active' : ''}`}
            onClick={() => setView('raw')}
          >
            <Code2 size={14} />
            Robot ATS
          </button>
        </div>

        {effectiveView === 'annotated' && (
          <div className="layer-toggles">
            <button
              type="button"
              className={`layer-pill ${layers.matchedKeywords ? 'active-good' : ''}`}
              onClick={() => onToggleLayer('matchedKeywords')}
            >
              <span className="dot" style={{ background: 'var(--good)' }} />
              Mots-clés
            </button>
            <button
              type="button"
              className={`layer-pill ${layers.metrics ? 'active-accent' : ''}`}
              onClick={() => onToggleLayer('metrics')}
            >
              <span className="dot" style={{ background: 'var(--accent)' }} />
              Chiffres
            </button>
            <button
              type="button"
              className={`layer-pill ${layers.warnings ? 'active-bad' : ''}`}
              onClick={() => onToggleLayer('warnings')}
            >
              <span className="dot" style={{ background: 'var(--bad)' }} />
              {isLetter ? 'Clichés / Passif' : 'Passif'}
            </button>
          </div>
        )}
      </div>

      {effectiveView === 'annotated' && (
        <div className="cv-sheet-wrap">
          <div className="cv-sheet-meta">
            <span>{doc?.fileName ?? (isLetter ? 'Aperçu de la lettre' : 'Aperçu du CV')}</span>
            <span>
              {analysis.stats.wordCount} mots · ~{analysis.stats.pageEstimate} p.
            </span>
          </div>

          <article className="cv-paper">
            {analysis.sections.map((section) => {
              const sectionKwCount = analysis.keywords.filter(
                (k) =>
                  k.foundInCv &&
                  k.lineIndices.some((li) => li >= section.startLine && li <= section.endLine),
              ).length;

              return (
                <section key={section.id} className="cv-section">
                  {section.type !== 'header' && (
                    <div className="cv-section-head">
                      <span className="cv-section-name">{section.title}</span>
                      <span className="cv-section-meta">
                        {sectionKwCount > 0 && (
                          <span className="cv-section-hit">
                            +{sectionKwCount} mot{sectionKwCount > 1 ? 's' : ''}-clé{sectionKwCount > 1 ? 's' : ''}
                          </span>
                        )}
                        <span>{SECTION_LABELS[section.type]}</span>
                      </span>
                    </div>
                  )}

                  {section.lines.map((lineObj, idx) => {
                    if (!isLetter && section.type !== 'header' && idx === 0) return null;
                    const trimmed = lineObj.text.trim();
                    const isName = section.type === 'header' && idx === 0;
                    const isRole = !isLetter && section.type === 'header' && idx === 1;
                    const isBullet = /^[-•*▪‣]\s+/.test(trimmed);

                    return (
                      <div
                        key={lineObj.index}
                        ref={(el) => {
                          if (el) lineRefs.current.set(lineObj.index, el);
                          else lineRefs.current.delete(lineObj.index);
                        }}
                        className={[
                          'cv-line',
                          isName ? 'is-name' : '',
                          isRole ? 'is-role' : '',
                          isBullet ? 'is-bullet' : '',
                          focusedLine === lineObj.index ? 'is-focused' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {renderHighlightedLine(lineObj.text, lineObj.index, analysis, layers)}
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </article>
        </div>
      )}

      {effectiveView === 'pdf' && doc?.pdfPageImages && (
        <div className="pdf-pages">
          {doc.pdfPageImages.map((src, i) => (
            <img key={i} src={src} alt={`Page ${i + 1}`} className="pdf-page-img" />
          ))}
        </div>
      )}

      {effectiveView === 'raw' && (
        <div className="raw-box">
          {rawLines.map((line, i) => (
            <div key={i} className="raw-line">
              <span className="raw-num">{i + 1}</span>
              <span>{line || ' '}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
