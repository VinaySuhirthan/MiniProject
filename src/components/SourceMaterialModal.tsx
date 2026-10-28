import React from 'react';
import { ShieldCheck, X, Trash2, FileText } from 'lucide-react';
import { SAMPLE_BENCHMARKS } from '../data/presets';

interface SourceMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceText: string;
  onChangeSourceText: (text: string) => void;
}

export const SourceMaterialModal: React.FC<SourceMaterialModalProps> = ({
  isOpen,
  onClose,
  sourceText,
  onChangeSourceText
}) => {
  if (!isOpen) return null;

  const wordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0;
  const charCount = sourceText.length;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '680px' }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ 
              width: '32px', 
              height: '32px', 
              borderRadius: '8px', 
              background: 'rgba(16, 185, 129, 0.15)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--accent-emerald)'
            }}>
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="modal-title">Source Material Grounding Context</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Factual anchor for Small Language Models to eliminate unsupported claims.
              </p>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Scientific Grounding Note */}
          <div style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            lineHeight: 1.5
          }}>
            <strong style={{ color: 'var(--accent-emerald)' }}>Research Protocol:</strong> Any factual numbers, dates, benchmarks, or technical claims in the output will be strictly anchored to this source text. The SLM will synthesize natural phrasing while preventing invented statistics.
          </div>

          {/* Quick preset buttons */}
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Load Benchmark Test Document:
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
              {SAMPLE_BENCHMARKS.map(bench => (
                <button
                  key={bench.id}
                  type="button"
                  onClick={() => onChangeSourceText(bench.sourceText)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'var(--accent-emerald)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                >
                  <FileText size={12} />
                  <span>{bench.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Text Area */}
          <div className="form-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label>Source Document / Verified Notes:</label>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {wordCount} words • {charCount} chars
              </span>
            </div>
            <textarea
              className="form-textarea"
              rows={9}
              placeholder="Paste raw research findings, product specifications, whitepaper excerpts, interview transcripts, or release notes here..."
              value={sourceText}
              onChange={e => onChangeSourceText(e.target.value)}
              style={{ fontSize: '0.85rem', lineHeight: 1.6 }}
            />
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <div>
            {sourceText && (
              <button 
                type="button" 
                className="btn-secondary"
                onClick={() => onChangeSourceText('')}
                style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-rose)' }}
              >
                <Trash2 size={14} />
                <span>Clear Source</span>
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn-primary" onClick={onClose}>
              Apply Grounding Context
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
