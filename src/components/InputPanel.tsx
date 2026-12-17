import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  FileText,
  Mail,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DocumentType, ParsedDocument } from '../engine/types';
import { parseUploadedFile } from '../engine/fileParser';
import { BrandLogo } from './BrandLogo';

interface InputPanelProps {
  documentType: DocumentType;
  doc: ParsedDocument | null;
  cvText: string;
  offerText: string;
  onDocLoaded: (doc: ParsedDocument) => void;
  onCvTextChange: (text: string) => void;
  onOfferTextChange: (text: string) => void;
  onClearDoc: () => void;
  onLoadSample: () => void;
  onAnalyze: () => void;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  documentType,
  doc,
  cvText,
  offerText,
  onDocLoaded,
  onCvTextChange,
  onOfferTextChange,
  onClearDoc,
  onLoadSample,
  onAnalyze,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLetter = documentType === 'cover_letter';

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const parsed = await parseUploadedFile(file, documentType);
      onDocLoaded(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fichier illisible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="setup-page"
      aria-label={isLetter ? "Importer la lettre de motivation et l'offre" : "Importer le CV et l'offre"}
    >
      <div className="setup-container">
        <div className="setup-intro">
          <div className="setup-heading">
            <BrandLogo size={38} />
            <div>
              <h2>
                {isLetter
                  ? 'Analyse ta lettre de motivation face à une offre'
                  : 'Analyse ton CV face à une offre'}
              </h2>
              <p>Dépose un PDF ou DOCX et colle l’annonce. Tout reste en local.</p>
            </div>
          </div>

          <button type="button" className="btn" onClick={onLoadSample}>
            <Sparkles size={14} />
            Exemple prêt à tester
          </button>
        </div>

        <div className="setup-grid">
          <section className="setup-card">
            <div className="setup-card-head">
              <h3 className="setup-card-title">
                {isLetter ? <Mail size={16} /> : <FileText size={16} />}
                {isLetter ? 'Ta lettre de motivation' : 'Ton CV'}
              </h3>
              <span className="meta-tag">
                {cvText.trim() ? `${cvText.trim().split(/\s+/).length} mots` : 'Requis'}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />

            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
            >
              <Upload size={18} />
              <span className="dropzone-title">
                {loading ? 'Lecture du fichier...' : 'Importer un PDF, DOCX ou TXT'}
              </span>
              <span className="dropzone-sub">Glisse-dépose ou clique ici</span>
            </div>

            {doc && doc.fileType !== 'manual' && (
              <div className="file-chip">
                <span className="file-chip-name" title={doc.fileName}>
                  <FileText size={14} />
                  {doc.fileName}
                </span>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ border: 'none', background: 'transparent', width: 24, height: 24 }}
                  onClick={onClearDoc}
                  aria-label="Retirer le fichier"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}

            {error && (
              <div className="error-banner" role="alert">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            <textarea
              className="textarea"
              aria-label={isLetter ? 'Texte de la lettre de motivation' : 'Texte du CV'}
              placeholder={
                isLetter
                  ? 'Ou colle directement le texte de ta lettre de motivation...'
                  : 'Ou colle directement le texte de ton CV...'
              }
              value={cvText}
              onChange={(e) => onCvTextChange(e.target.value)}
            />
          </section>

          <section className="setup-card">
            <div className="setup-card-head">
              <h3 className="setup-card-title">
                <Briefcase size={16} />
                L’offre d’emploi
              </h3>
              <span className="meta-tag">{offerText.trim() ? 'Prête' : 'Optionnel'}</span>
            </div>

            <textarea
              className="textarea"
              style={{ flex: 1, minHeight: 300 }}
              aria-label="Texte de l'offre d'emploi"
              placeholder={
                isLetter
                  ? 'Colle l’annonce ici pour mesurer l’alignement de ta lettre...'
                  : 'Colle l’annonce ici pour mesurer à combien de % ton CV y répond...'
              }
              value={offerText}
              onChange={(e) => onOfferTextChange(e.target.value)}
            />
          </section>
        </div>

        <div className="setup-footer">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!cvText.trim()}
            onClick={onAnalyze}
          >
            {isLetter ? 'Analyser la lettre' : 'Analyser le CV'}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </main>
  );
};
