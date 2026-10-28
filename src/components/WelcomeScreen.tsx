import React from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  Layers, 
  CheckCircle2,
  FileText,
  CornerDownRight
} from 'lucide-react';

interface WelcomeScreenProps {
  onOpenSourceModal: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onOpenSourceModal
}) => {
  return (
    <div className="welcome-container" style={{ padding: '3rem 1rem', maxWidth: '780px' }}>
      <div className="welcome-hero-badge">
        <Sparkles size={14} />
        <span>NVIDIA NIM • GLM-5.3 Flash Inference Engine</span>
      </div>

      <h1 className="welcome-title">
        Natural Short-Form Writing.<br />
        Zero Unsupported Hallucinations.
      </h1>

      <p className="welcome-desc">
        ShortContent AI is tuned specifically for <strong>GLM-5.3 Flash</strong> on NVIDIA NIM. Generate captivating short blogs, LinkedIn insights, product updates, and social threads with articulate human cadence while strictly anchoring every factual claim in your source notes.
      </p>

      {/* Feature Highlights */}
      <div style={{ display: 'flex', gap: '1.25rem', marginBottom: '2.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <CheckCircle2 size={16} style={{ color: 'var(--accent-emerald)' }} />
          <span>Rhythmic sentence cadence</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <ShieldCheck size={16} style={{ color: 'var(--accent-emerald)' }} />
          <span>Strict source-grounded facts</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <Zap size={16} style={{ color: 'var(--accent-emerald)' }} />
          <span>GLM-5.3 Flash low latency</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <Layers size={16} style={{ color: 'var(--accent-emerald)' }} />
          <span>Transparent claim inspection</span>
        </div>
      </div>

      {/* Clean Quick-Start Action Box */}
      <div style={{
        width: '100%',
        padding: '1.5rem',
        borderRadius: '16px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        textAlign: 'left'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <CornerDownRight size={16} style={{ color: 'var(--accent-emerald)' }} />
            Ready to Generate
          </span>
          <button
            type="button"
            onClick={onOpenSourceModal}
            style={{
              padding: '0.35rem 0.75rem',
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: 'var(--accent-emerald)',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <FileText size={13} />
            <span>+ Attach Grounding Source</span>
          </button>
        </div>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Type your topic or prompt into the input bar below. To ground factual claims and eliminate hallucinations, click <strong>"+ Attach Grounding Source"</strong> to paste your raw data, notes, or technical specifications.
        </p>
      </div>
    </div>
  );
};
