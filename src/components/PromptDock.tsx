import React, { useRef, useEffect } from 'react';
import { 
  ArrowUp, 
  Square, 
  ShieldCheck, 
  AlertCircle, 
  Sliders
} from 'lucide-react';
import type { ContentConfig } from '../types';

interface PromptDockProps {
  prompt: string;
  onChangePrompt: (val: string) => void;
  onSubmit: () => void;
  isGenerating: boolean;
  onStop: () => void;
  sourceWordCount: number;
  onOpenSourceModal: () => void;
  config: ContentConfig;
  onToggleConfig: () => void;
  configOpen: boolean;
}

export const PromptDock: React.FC<PromptDockProps> = ({
  prompt,
  onChangePrompt,
  onSubmit,
  isGenerating,
  onStop,
  sourceWordCount,
  onOpenSourceModal,
  config,
  onToggleConfig,
  configOpen
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [prompt]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && prompt.trim()) {
        onSubmit();
      }
    }
  };

  return (
    <div className="input-dock">
      <div className="input-box-wrapper">
        {/* Top Pills */}
        <div className="input-top-pills">
          <button 
            type="button" 
            className={`dock-pill-btn ${sourceWordCount > 0 ? 'active' : ''}`}
            onClick={onOpenSourceModal}
            title="Attach or inspect source material to ground factual assertions"
          >
            {sourceWordCount > 0 ? (
              <>
                <ShieldCheck size={13} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
                <span className="hide-on-mobile">Grounded ({sourceWordCount} words)</span>
                <span className="show-on-mobile">{sourceWordCount}w Grounded</span>
              </>
            ) : (
              <>
                <AlertCircle size={13} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
                <span className="hide-on-mobile">+ Attach Source Material</span>
                <span className="show-on-mobile">+ Source</span>
              </>
            )}
          </button>

          <button 
            type="button" 
            className={`dock-pill-btn ${configOpen ? 'active' : ''}`}
            onClick={onToggleConfig}
            title="Adjust content type, tone, and audience"
          >
            <Sliders size={13} style={{ flexShrink: 0 }} />
            <span className="hide-on-mobile">
              {config.contentType.replace('_', ' ').toUpperCase()} • {config.tone.split(' ')[0]}
            </span>
            <span className="show-on-mobile">
              {config.contentType.replace('_', ' ').toUpperCase()}
            </span>
          </button>
        </div>

        {/* Text Input */}
        <textarea
          ref={textareaRef}
          className="prompt-textarea"
          rows={1}
          placeholder="Ask to write a short blog, post, caption, or say hi..."
          value={prompt}
          onChange={e => onChangePrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isGenerating}
        />

        {/* Bottom controls */}
        <div className="input-bottom-controls">
          <div className="input-note">
            {sourceWordCount > 0 ? (
              <span style={{ color: 'var(--accent-emerald)' }}>
                ✓ Strict factual adherence enabled
              </span>
            ) : (
              <>
                <span className="hide-on-mobile">Provide source material above to prevent hallucinations</span>
                <span className="show-on-mobile">Attach source to ground facts</span>
              </>
            )}
          </div>

          <div>
            {isGenerating ? (
              <button 
                type="button" 
                className="stop-btn"
                onClick={onStop}
                title="Stop generation"
              >
                <Square size={13} fill="currentColor" />
                <span>Stop</span>
              </button>
            ) : (
              <button 
                type="button" 
                className="send-btn"
                onClick={onSubmit}
                disabled={!prompt.trim()}
                title="Generate content"
              >
                <ArrowUp size={18} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="input-disclaimer-text">
        ShortContent AI pairs NVIDIA NIM Small Language Models with strict grounding boundaries. Always verify critical domain claims.
      </div>
    </div>
  );
};
