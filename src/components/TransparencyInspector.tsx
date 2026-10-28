import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp, 
  AlertTriangle, 
  Sparkles, 
  Info, 
  CheckCircle, 
  FileCheck
} from 'lucide-react';
import type { GroundingTransparency, GenerationMetrics } from '../types';

interface TransparencyInspectorProps {
  transparency?: GroundingTransparency | null;
  metrics?: GenerationMetrics;
  rawAnalysis?: string;
}

export const TransparencyInspector: React.FC<TransparencyInspectorProps> = ({
  transparency,
  metrics,
  rawAnalysis
}) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!transparency && !metrics && !rawAnalysis) return null;

  const groundingStatus = transparency?.groundingStatus || 'Partially Grounded / Hybrid';
  const isStrictlyGrounded = groundingStatus.toLowerCase().includes('strict');
  const isGeneralKnowledge = groundingStatus.toLowerCase().includes('general') || groundingStatus.toLowerCase().includes('no source');

  const statusClass = isStrictlyGrounded ? 'grounded' : isGeneralKnowledge ? 'unconstrained' : 'hybrid';

  return (
    <div className="transparency-inspector">
      <div 
        className={`inspector-header ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="inspector-title-area">
          <div className="inspector-title">
            <ShieldCheck size={16} style={{ color: 'var(--accent-emerald)' }} />
            <span>Grounding & Research Transparency</span>
          </div>

          <span className={`grounding-status-pill ${statusClass}`}>
            {groundingStatus}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          {metrics && (
            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {metrics.latencyMs}ms • {metrics.completionTokens} tok
            </span>
          )}
          {isOpen ? <ChevronUp size={16} style={{ color: 'var(--text-muted)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />}
        </div>
      </div>

      {isOpen && (
        <div className="inspector-body">
          {/* Source Verified Facts */}
          {transparency?.sourceFacts && transparency.sourceFacts.length > 0 && (
            <div className="inspector-section">
              <span className="section-label">
                <FileCheck size={13} style={{ color: 'var(--accent-emerald)' }} />
                Source-Verified Claims Incorporated:
              </span>
              <ul className="inspector-list">
                {transparency.sourceFacts.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Creative / Rhetorical Additions */}
          {transparency?.creativeElements && transparency.creativeElements.length > 0 && (
            <div className="inspector-section">
              <span className="section-label">
                <Sparkles size={13} style={{ color: 'var(--accent-cyan)' }} />
                Creative & Stylistic Framing Additions:
              </span>
              <ul className="inspector-list">
                {transparency.creativeElements.map((elem, idx) => (
                  <li key={idx} style={{ color: 'var(--text-secondary)' }}>{elem}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Identified Information Limitations */}
          {transparency?.limitations && (
            <div className="inspector-section">
              <span className="section-label">
                <AlertTriangle size={13} style={{ color: 'var(--accent-amber)' }} />
                Identified Information Limitations / Source Gaps:
              </span>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', paddingLeft: '0.25rem' }}>
                {transparency.limitations}
              </p>
            </div>
          )}

          {/* Natural Human Cadence Assessment */}
          {transparency?.cadenceNote && (
            <div className="inspector-section">
              <span className="section-label">
                <CheckCircle size={13} style={{ color: 'var(--accent-emerald)' }} />
                Human-Like Cadence & Rhythm Assessment:
              </span>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', paddingLeft: '0.25rem' }}>
                {transparency.cadenceNote}
              </p>
            </div>
          )}

          {/* Research Metrics Grid */}
          {metrics && (
            <div className="inspector-metrics-grid">
              <div className="metric-card">
                <span className="metric-value">{metrics.latencyMs}ms</span>
                <span className="metric-label">Total Latency</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">{metrics.ttftMs}ms</span>
                <span className="metric-label">Time to First Token</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">{metrics.tokensPerSecond || (metrics.completionTokens / ((metrics.latencyMs || 1) / 1000)).toFixed(1)}</span>
                <span className="metric-label">Tokens / Sec</span>
              </div>
              <div className="metric-card">
                <span className="metric-value">{metrics.completionWords}w ({metrics.completionTokens}t)</span>
                <span className="metric-label">Generation Size</span>
              </div>
            </div>
          )}

          {/* Technical Metadata */}
          {metrics && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', paddingTop: '0.4rem' }}>
              <span>Model: <strong style={{ color: 'var(--text-secondary)' }}>{metrics.model}</strong></span>
              <span>Provider: <strong style={{ color: 'var(--text-secondary)' }}>{metrics.provider}</strong></span>
              <span>Source Words: <strong style={{ color: 'var(--text-secondary)' }}>{metrics.sourceWordCount}</strong></span>
            </div>
          )}

          {/* Academic Transparency Note */}
          <div className="academic-disclaimer">
            <Info size={16} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--accent-indigo)' }} />
            <span>
              <strong>SLM Research Evaluation:</strong> Factual grounding constraints significantly reduce hallucinations in Small Language Models. No AI model guarantees 100% elimination of errors. Always verify mission-critical data.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
