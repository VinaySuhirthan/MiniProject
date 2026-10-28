import React from 'react';
import { 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  ArrowRight,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { SAMPLE_BENCHMARKS } from '../data/presets';
import type { SampleBenchmark } from '../data/presets';

interface WelcomeScreenProps {
  onSelectBenchmark: (benchmark: SampleBenchmark) => void;
  activeModel: string;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onSelectBenchmark,
  activeModel
}) => {
  return (
    <div className="welcome-container">
      <div className="welcome-hero-badge">
        <Sparkles size={14} />
        <span>NVIDIA NIM • Small Language Model Research Engine</span>
      </div>

      <h1 className="welcome-title">
        Natural Short-Form Writing.<br />
        Zero Unsupported Hallucinations.
      </h1>

      <p className="welcome-desc">
        ShortContent AI pairs parameter-efficient Small Language Models (SLMs) like <strong>{activeModel.split('/')[1] || activeModel}</strong> with strict factual grounding protocols. Generate captivating blogs, articles, and social threads that read like an articulate human while anchoring every verifiable claim directly in your source material.
      </p>

      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)' }} />
          <span>Rhythmic sentence cadence</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <ShieldCheck size={15} style={{ color: 'var(--accent-emerald)' }} />
          <span>Source-grounded facts only</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <Zap size={15} style={{ color: 'var(--accent-emerald)' }} />
          <span>Low-latency SLM inference</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <Layers size={15} style={{ color: 'var(--accent-emerald)' }} />
          <span>Transparent claim inspection</span>
        </div>
      </div>

      <div style={{ width: '100%', textAlign: 'left', marginBottom: '0.75rem' }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Select a Research Benchmark & Verified Source
        </h3>
      </div>

      <div className="preset-cards-grid">
        {SAMPLE_BENCHMARKS.map(bench => (
          <div 
            key={bench.id} 
            className="preset-card"
            onClick={() => onSelectBenchmark(bench)}
          >
            <div className="preset-card-category">{bench.category}</div>
            <div className="preset-card-title">{bench.title}</div>
            <div className="preset-card-prompt">{bench.recommendedPrompt}</div>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {bench.config.contentType.replace('_', ' ').toUpperCase()} • {bench.config.tone}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--accent-emerald)', fontSize: '0.75rem', fontWeight: 600 }}>
                <span>Load & Test</span>
                <ArrowRight size={13} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
