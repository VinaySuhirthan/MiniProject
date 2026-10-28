import React, { useState } from 'react';
import { Sliders, Plus, X } from 'lucide-react';
import type { ContentConfig, ContentType, LengthPreset, GroundingStrictness } from '../types';

interface ContentConfigBarProps {
  config: ContentConfig;
  onChangeConfig: (newConfig: ContentConfig) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export const ContentConfigBar: React.FC<ContentConfigBarProps> = ({
  config,
  onChangeConfig,
  isOpen,
  onToggle
}) => {
  const [newPointInput, setNewPointInput] = useState('');

  const handleAddPoint = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
    if (newPointInput.trim()) {
      onChangeConfig({
        ...config,
        keyPoints: [...config.keyPoints, newPointInput.trim()]
      });
      setNewPointInput('');
    }
  };

  const handleRemovePoint = (index: number) => {
    onChangeConfig({
      ...config,
      keyPoints: config.keyPoints.filter((_, i) => i !== index)
    });
  };

  if (!isOpen) return null;

  return (
    <div className="config-bar" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'stretch' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          <Sliders size={15} style={{ color: 'var(--accent-emerald)' }} />
          <span>Content Generation Parameters</span>
        </div>
        <button 
          onClick={onToggle}
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          title="Close parameters bar"
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        {/* Content Type */}
        <div className="config-item">
          <label>Type:</label>
          <select
            className="config-select"
            value={config.contentType}
            onChange={e => onChangeConfig({ ...config, contentType: e.target.value as ContentType })}
          >
            <option value="blog">Short Blog Post</option>
            <option value="social_linkedin">LinkedIn Post</option>
            <option value="social_x">X (Twitter) Post</option>
            <option value="product">Product Description</option>
            <option value="newsletter">Newsletter Segment</option>
            <option value="caption">Social Media Caption</option>
          </select>
        </div>

        {/* Tone */}
        <div className="config-item">
          <label>Tone:</label>
          <select
            className="config-select"
            value={config.tone}
            onChange={e => onChangeConfig({ ...config, tone: e.target.value })}
          >
            <option value="Conversational & Engaging">Conversational & Engaging</option>
            <option value="Authoritative & Academic">Authoritative & Academic</option>
            <option value="Persuasive & High-Energy">Persuasive & High-Energy</option>
            <option value="Witty & Casual">Witty & Casual</option>
            <option value="Clear & Objective">Clear & Objective</option>
            <option value="Empathetic & Thoughtful">Empathetic & Thoughtful</option>
          </select>
        </div>

        {/* Length */}
        <div className="config-item">
          <label>Length:</label>
          <select
            className="config-select"
            value={config.lengthPreset}
            onChange={e => onChangeConfig({ ...config, lengthPreset: e.target.value as LengthPreset })}
          >
            <option value="short">Short (~75 - 120 words)</option>
            <option value="medium">Standard (~150 - 250 words)</option>
            <option value="detailed">Detailed (~300 - 450 words)</option>
          </select>
        </div>

        {/* Grounding Strictness */}
        <div className="config-item">
          <label>Grounding Mode:</label>
          <select
            className="config-select"
            value={config.groundingStrictness}
            onChange={e => onChangeConfig({ ...config, groundingStrictness: e.target.value as GroundingStrictness })}
          >
            <option value="strict">Strict (Source Facts Only)</option>
            <option value="hybrid">Hybrid (Source + Creative Angle)</option>
            <option value="creative">Thematic Exploration</option>
          </select>
        </div>

        {/* Target Audience */}
        <div className="config-item" style={{ flex: 1, minWidth: '180px' }}>
          <label>Audience:</label>
          <input
            type="text"
            className="config-input"
            value={config.targetAudience}
            onChange={e => onChangeConfig({ ...config, targetAudience: e.target.value })}
            placeholder="e.g. AI Engineers, B2B Founders"
            style={{ width: '100%' }}
          />
        </div>
      </div>

      {/* Key Points tags */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
          Key Highlights:
        </span>
        {config.keyPoints.map((point, idx) => (
          <span 
            key={idx}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              color: 'var(--accent-emerald)',
              fontSize: '0.75rem'
            }}
          >
            <span>{point}</span>
            <X 
              size={12} 
              style={{ cursor: 'pointer' }} 
              onClick={() => handleRemovePoint(idx)} 
            />
          </span>
        ))}

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <input
            type="text"
            placeholder="+ Add key spec/point..."
            value={newPointInput}
            onChange={e => setNewPointInput(e.target.value)}
            onKeyDown={handleAddPoint}
            style={{
              padding: '2px 8px',
              fontSize: '0.75rem',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '999px',
              color: 'var(--text-primary)',
              outline: 'none'
            }}
          />
          {newPointInput.trim() && (
            <button 
              onClick={handleAddPoint}
              style={{
                background: 'var(--accent-emerald)',
                border: 'none',
                color: 'white',
                borderRadius: '50%',
                width: '18px',
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <Plus size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
