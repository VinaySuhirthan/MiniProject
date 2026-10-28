import React, { useRef, useEffect } from 'react';
import { 
  ArrowUp, 
  Square
} from 'lucide-react';

interface PromptDockProps {
  prompt: string;
  onChangePrompt: (val: string) => void;
  onSubmit: () => void;
  isGenerating: boolean;
  onStop: () => void;
  sourceWordCount?: number;
  onOpenSourceModal?: () => void;
  config?: any;
  onToggleConfig?: () => void;
  configOpen?: boolean;
}

export const PromptDock: React.FC<PromptDockProps> = ({
  prompt,
  onChangePrompt,
  onSubmit,
  isGenerating,
  onStop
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
            <span style={{ color: 'var(--accent-emerald)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              ✨ 100% Humanized • Zero Plagiarism • 4–6 Lines Max
            </span>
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
                title="Generate humanized content"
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
