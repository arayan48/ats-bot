import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Info,
  Link2,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  SlidersHorizontal,
  Tag,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { getFilterModes } from '../engine/presets';
import type { AtsAnalysisResult, FilterModeConfig, FilterModeId } from '../engine/types';

interface ScorePanelProps {
  analysis: AtsAnalysisResult;
  modeId: FilterModeId;
  activeMode: FilterModeConfig;
  onModeChange: (id: FilterModeId) => void;
  onCustomConfigChange: (patch: Partial<FilterModeConfig>) => void;
  onFocusLine: (lineIndex: number) => void;
}

type SidebarTab = 'keywords' | 'issues' | 'details';

const MODES: { id: FilterModeId; icon: React.ReactNode; hint: string }[] = [
  { id: 'standard', icon: <Gauge size={13} />, hint: 'Équilibré' },
  { id: 'strict', icon: <ShieldAlert size={13} />, hint: 'Exact et strict' },
  { id: 'recruiter', icon: <UserCheck size={13} />, hint: 'Lecture 6 sec' },
  { id: 'keywords', icon: <Tag size={13} />, hint: 'Mots-clés purs' },
  { id: 'custom', icon: <SlidersHorizontal size={13} />, hint: 'Poids libres' },
];

function toneOf(score: number): 'good' | 'warn' | 'bad' {
  if (score >= 75) return 'good';
  if (score >= 50) return 'warn';
  return 'bad';
}

export const ScorePanel: React.FC<ScorePanelProps> = ({
  analysis,
  modeId,
  activeMode,
  onModeChange,
  onCustomConfigChange,
  onFocusLine,
}) => {
  const [tab, setTab] = useState<SidebarTab>('keywords');
  const isLetter = analysis.documentType === 'cover_letter';
  const modes = getFilterModes(analysis.documentType);

  const missingKw = analysis.keywords.filter((k) => !k.foundInCv);
  const foundKw = analysis.keywords.filter((k) => k.foundInCv);
  const activeHint =
    modeId === 'recruiter' && isLetter
      ? 'Lecture 30 sec'
      : (MODES.find((m) => m.id === modeId)?.hint ?? '');

  const subscores = [
    { label: 'Offre', val: analysis.subscores.offer },
    { label: 'Structure', val: analysis.subscores.structure },
    { label: 'Impact', val: analysis.subscores.impact },
    { label: 'Lisibilité', val: analysis.subscores.readability },
  ];

  return (
    <aside className="score-sidebar" aria-label="Score et filtres">
      {/* Unified Score Hero */}
      <div className="score-hero">
        <div className="score-hero-top">
          <div>
            <div className="score-main-label">{isLetter ? 'Score lettre' : 'Score ATS'}</div>
            <div className="score-main-num">
              <strong>{analysis.globalScore}</strong>
              <span>/100</span>
            </div>
          </div>

          <span className={`verdict-chip ${analysis.verdict.tone}`}>
            {analysis.verdict.tone === 'good' && <CheckCircle2 size={14} />}
            {analysis.verdict.tone === 'warn' && <AlertTriangle size={14} />}
            {analysis.verdict.tone === 'bad' && <XCircle size={14} />}
            {analysis.verdict.label}
          </span>
        </div>

        <div className="offer-meter">
          <div className="offer-meter-head">
            <span>Réponse à l’offre</span>
            <strong>
              {analysis.offerMatchScore === null
                ? 'Sans offre'
                : `${analysis.offerMatchScore}% (${foundKw.length}/${analysis.keywords.length})`}
            </strong>
          </div>
          <div className="bar-track">
            <div
              className={`bar-fill ${
                analysis.offerMatchScore === null ? '' : toneOf(analysis.offerMatchScore)
              }`}
              style={{ width: `${analysis.offerMatchScore ?? 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filter Modes */}
      <div className="mode-section">
        <div className="section-caption">
          <span>Mode de filtre</span>
          <span>{activeHint}</span>
        </div>
        <div className="mode-pills" role="group" aria-label="Mode du filtre ATS">
          {MODES.map(({ id, icon }) => (
            <button
              key={id}
              type="button"
              className={`mode-pill-btn ${modeId === id ? 'active' : ''}`}
              onClick={() => {
                onModeChange(id);
                if (id === 'custom') setTab('details');
              }}
            >
              {icon}
              <span>{modes[id].shortLabel}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3 Focused Tabs */}
      <div className="panel-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'keywords'}
          className={`panel-tab ${tab === 'keywords' ? 'active' : ''}`}
          onClick={() => setTab('keywords')}
        >
          Mots-clés ({foundKw.length}/{analysis.keywords.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'issues'}
          className={`panel-tab ${tab === 'issues' ? 'active' : ''}`}
          onClick={() => setTab('issues')}
        >
          À corriger ({analysis.issues.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'details'}
          className={`panel-tab ${tab === 'details' ? 'active' : ''}`}
          onClick={() => setTab('details')}
        >
          Détails
        </button>
      </div>

      {/* Tab 1 : Keywords */}
      {tab === 'keywords' && (
        <div className="tab-body">
          {analysis.keywords.length === 0 ? (
            <p className="issue-detail" style={{ margin: 0 }}>
              Colle une offre dans « 1. {isLetter ? 'Lettre & Offre' : 'CV & Offre'} » pour comparer les mots-clés.
            </p>
          ) : (
            <>
              {missingKw.length > 0 && (
                <div>
                  <p className="group-label">Manquants ({missingKw.length})</p>
                  <div className="kw-chips">
                    {missingKw.map((kw) => (
                      <span key={kw.normalized} className="kw-chip missing">
                        <XCircle size={12} />
                        {kw.term}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {foundKw.length > 0 && (
                <div>
                  <p className="group-label">Trouvés ({foundKw.length}) · clique pour localiser</p>
                  <div className="kw-chips">
                    {foundKw.map((kw) => (
                      <button
                        key={kw.normalized}
                        type="button"
                        className="kw-chip found"
                        onClick={() => {
                          if (kw.lineIndices.length > 0) onFocusLine(kw.lineIndices[0]);
                        }}
                      >
                        <CheckCircle2 size={12} />
                        {kw.term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 2 : Issues */}
      {tab === 'issues' && (
        <div className="tab-body">
          {analysis.issues.length === 0 ? (
            <p className="issue-detail" style={{ margin: 0 }}>
              Aucun blocage détecté dans ce mode.
            </p>
          ) : (
            <div className="issue-list">
              {analysis.issues.map((issue) => (
                <div
                  key={issue.id}
                  className={`issue-item ${issue.lineIndex !== undefined ? 'clickable' : ''}`}
                  onClick={() => {
                    if (issue.lineIndex !== undefined) onFocusLine(issue.lineIndex);
                  }}
                >
                  <div className={`issue-head ${issue.severity}`}>
                    {issue.severity === 'critical' && <XCircle size={14} />}
                    {issue.severity === 'warning' && <AlertTriangle size={14} />}
                    {issue.severity === 'tip' && <Info size={14} />}
                    <span>{issue.title}</span>
                  </div>
                  <div className="issue-detail">{issue.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3 : Details + Custom */}
      {tab === 'details' && (
        <div className="tab-body">
          <div className="subscore-list">
            {subscores.map((s) => (
              <div key={s.label} className="subscore-row">
                <div className="subscore-head">
                  <span>{s.label}</span>
                  <span>{s.val === null ? '—' : `${s.val}/100`}</span>
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${s.val === null ? '' : toneOf(s.val)}`}
                    style={{ width: `${s.val ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {isLetter ? (
            <div className="contact-grid">
              {[
                { ok: analysis.sections.some((s) => s.type === 'subject'), labelOk: 'Objet OK', labelKo: 'Objet absent' },
                { ok: analysis.sections.some((s) => s.type === 'greeting'), labelOk: 'Salutation OK', labelKo: 'Salutation absente' },
                { ok: analysis.sections.some((s) => s.type === 'closing'), labelOk: 'Clôture OK', labelKo: 'Clôture absente' },
                { ok: analysis.sections.some((s) => s.type === 'signature'), labelOk: 'Signature OK', labelKo: 'Signature absente' },
                { ok: Boolean(analysis.contacts.email), labelOk: 'E-mail OK', labelKo: 'E-mail absent' },
                { ok: Boolean(analysis.contacts.phone), labelOk: 'Tél. OK', labelKo: 'Tél. absent' },
              ].map((item) => (
                <div key={item.labelOk} className={`contact-item ${item.ok ? 'ok' : ''}`}>
                  <CheckCircle2 size={13} />
                  <span>{item.ok ? item.labelOk : item.labelKo}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="contact-grid">
              <div className={`contact-item ${analysis.contacts.email ? 'ok' : ''}`}>
                <Mail size={13} />
                <span>{analysis.contacts.email ? 'E-mail OK' : 'E-mail absent'}</span>
              </div>
              <div className={`contact-item ${analysis.contacts.phone ? 'ok' : ''}`}>
                <Phone size={13} />
                <span>{analysis.contacts.phone ? 'Tél. OK' : 'Tél. absent'}</span>
              </div>
              <div
                className={`contact-item ${
                  analysis.contacts.linkedin || analysis.contacts.github ? 'ok' : ''
                }`}
              >
                <Link2 size={13} />
                <span>
                  {analysis.contacts.linkedin || analysis.contacts.github ? 'Lien OK' : 'Lien absent'}
                </span>
              </div>
              <div className={`contact-item ${analysis.contacts.location ? 'ok' : ''}`}>
                <MapPin size={13} />
                <span>{analysis.contacts.location ?? 'Ville absente'}</span>
              </div>
            </div>
          )}

          {modeId === 'custom' && (
            <div className="custom-box">
              <p className="group-label" style={{ margin: 0 }}>
                Réglages Custom
              </p>
              {(
                [
                  ['offer', 'Offre'],
                  ['structure', 'Structure'],
                  ['impact', 'Impact'],
                  ['readability', 'Lisibilité'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="slider-row">
                  <div className="slider-label">
                    <span>{label}</span>
                    <strong>{activeMode.weights[key]}%</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={activeMode.weights[key]}
                    onChange={(e) =>
                      onCustomConfigChange({
                        weights: { ...activeMode.weights, [key]: Number(e.target.value) },
                      })
                    }
                  />
                </div>
              ))}
              <label className="toggle-row">
                <span>Accepter les synonymes</span>
                <input
                  type="checkbox"
                  checked={activeMode.matchSynonyms}
                  onChange={(e) => onCustomConfigChange({ matchSynonyms: e.target.checked })}
                />
              </label>
              <label className="toggle-row">
                <span>Sections strictes</span>
                <input
                  type="checkbox"
                  checked={activeMode.strictSections}
                  onChange={(e) => onCustomConfigChange({ strictSections: e.target.checked })}
                />
              </label>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
