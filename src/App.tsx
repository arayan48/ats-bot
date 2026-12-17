import { useEffect, useMemo, useState } from 'react';
import { FileText, Gauge, Mail, Moon, Sun } from 'lucide-react';
import { analyzeCv } from './engine/atsAnalyzer';
import {
  getFilterModes,
  SAMPLE_COVER_LETTER,
  SAMPLE_CV,
  SAMPLE_OFFER,
} from './engine/presets';
import type {
  DocumentType,
  FilterModeConfig,
  FilterModeId,
  HighlightLayers,
  ParsedDocument,
} from './engine/types';
import { BrandLogo } from './components/BrandLogo';
import { InputPanel } from './components/InputPanel';
import { CvVisualizer } from './components/CvVisualizer';
import { ScorePanel } from './components/ScorePanel';

type Screen = 'setup' | 'analyze';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [documentType, setDocumentType] = useState<DocumentType>('cv');
  const [screen, setScreen] = useState<Screen>('analyze');
  const [modeId, setModeId] = useState<FilterModeId>('standard');
  const [customConfigs, setCustomConfigs] = useState<Record<DocumentType, FilterModeConfig>>({
    cv: { ...getFilterModes('cv').custom },
    cover_letter: { ...getFilterModes('cover_letter').custom },
  });

  const [cvDoc, setCvDoc] = useState<ParsedDocument | null>(null);
  const [cvText, setCvText] = useState<string>(SAMPLE_CV);
  const [letterDoc, setLetterDoc] = useState<ParsedDocument | null>(null);
  const [letterText, setLetterText] = useState<string>(SAMPLE_COVER_LETTER);
  const [offerText, setOfferText] = useState<string>(SAMPLE_OFFER);
  const [focusedLine, setFocusedLine] = useState<number | null>(null);

  const [layers, setLayers] = useState<HighlightLayers>({
    matchedKeywords: true,
    metrics: true,
    actionVerbs: false,
    warnings: true,
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const isLetter = documentType === 'cover_letter';
  const doc = isLetter ? letterDoc : cvDoc;
  const activeText = isLetter ? letterText : cvText;
  const modes = getFilterModes(documentType);
  const activeMode = modeId === 'custom' ? customConfigs[documentType] : modes[modeId];

  const analysis = useMemo(() => {
    if (!activeText.trim()) return null;
    return analyzeCv(activeText, offerText, activeMode, doc?.parseWarnings ?? [], documentType);
  }, [activeText, offerText, activeMode, doc, documentType]);

  const handleToggleLayer = (layer: keyof HighlightLayers) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleSwitchDocumentType = (next: DocumentType) => {
    setDocumentType(next);
    setFocusedLine(null);
  };

  const handleLoadSample = () => {
    if (isLetter) {
      setLetterDoc(null);
      setLetterText(SAMPLE_COVER_LETTER);
    } else {
      setCvDoc(null);
      setCvText(SAMPLE_CV);
    }
    setOfferText(SAMPLE_OFFER);
    setFocusedLine(null);
  };

  const handleDocLoaded = (loaded: ParsedDocument) => {
    if (isLetter) {
      setLetterDoc(loaded);
      setLetterText(loaded.text);
    } else {
      setCvDoc(loaded);
      setCvText(loaded.text);
    }
    setFocusedLine(null);
  };

  const handleFocusLine = (lineIdx: number) => {
    setFocusedLine(lineIdx);
    window.setTimeout(() => {
      setFocusedLine((curr) => (curr === lineIdx ? null : curr));
    }, 2200);
  };

  const effectiveScreen: Screen = !analysis ? 'setup' : screen;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <BrandLogo size={28} />
          <h1 className="brand-title">ATS Scan</h1>
        </div>

        <nav className="step-tabs" aria-label="Navigation">
          <button
            type="button"
            className={`step-tab ${effectiveScreen === 'setup' ? 'active' : ''}`}
            onClick={() => setScreen('setup')}
          >
            <FileText size={14} />
            1. {isLetter ? 'Lettre & Offre' : 'CV & Offre'}
          </button>
          <button
            type="button"
            className={`step-tab ${effectiveScreen === 'analyze' ? 'active' : ''}`}
            disabled={!analysis}
            onClick={() => setScreen('analyze')}
          >
            <Gauge size={14} />
            2. Score & Visuel
            {analysis && <span className="step-badge">{analysis.globalScore}</span>}
          </button>
        </nav>

        <div className="topbar-actions">
          <div className="step-tabs doc-switch" role="group" aria-label="Type de document">
            <button
              type="button"
              className={`step-tab doc-switch-btn ${!isLetter ? 'active' : ''}`}
              aria-pressed={!isLetter}
              onClick={() => handleSwitchDocumentType('cv')}
            >
              <FileText size={13} />
              CV
            </button>
            <button
              type="button"
              className={`step-tab doc-switch-btn ${isLetter ? 'active' : ''}`}
              aria-pressed={isLetter}
              onClick={() => handleSwitchDocumentType('cover_letter')}
            >
              <Mail size={13} />
              Lettre
            </button>
          </div>
          <button
            type="button"
            className="btn btn-icon"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Mode sombre' : 'Mode clair'}
            title={theme === 'light' ? 'Mode sombre' : 'Mode clair'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {effectiveScreen === 'setup' && (
        <InputPanel
          documentType={documentType}
          doc={doc}
          cvText={activeText}
          offerText={offerText}
          onDocLoaded={handleDocLoaded}
          onCvTextChange={(text) => {
            if (isLetter) {
              setLetterText(text);
              if (letterDoc && letterDoc.fileType !== 'manual') setLetterDoc({ ...letterDoc, text });
            } else {
              setCvText(text);
              if (cvDoc && cvDoc.fileType !== 'manual') setCvDoc({ ...cvDoc, text });
            }
          }}
          onOfferTextChange={setOfferText}
          onClearDoc={() => {
            if (isLetter) {
              setLetterDoc(null);
              setLetterText('');
            } else {
              setCvDoc(null);
              setCvText('');
            }
          }}
          onLoadSample={handleLoadSample}
          onAnalyze={() => setScreen('analyze')}
        />
      )}

      {effectiveScreen === 'analyze' && analysis && (
        <div className="analysis-workspace">
          <CvVisualizer
            cvText={activeText}
            doc={doc}
            analysis={analysis}
            layers={layers}
            focusedLine={focusedLine}
            onToggleLayer={handleToggleLayer}
          />

          <ScorePanel
            analysis={analysis}
            modeId={modeId}
            activeMode={activeMode}
            onModeChange={setModeId}
            onCustomConfigChange={(patch) =>
              setCustomConfigs((prev) => ({
                ...prev,
                [documentType]: { ...prev[documentType], ...patch },
              }))
            }
            onFocusLine={handleFocusLine}
          />
        </div>
      )}
    </div>
  );
}
