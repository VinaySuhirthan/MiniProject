import React, { useState } from 'react';
import { 
  User, 
  Cpu, 
  Copy, 
  Check, 
  Download, 
  RefreshCw, 
  Edit3, 
  ShieldCheck, 
  AlertCircle,
  FileDown
} from 'lucide-react';
import type { Message } from '../types';
import { MarkdownRenderer } from '../utils/markdownRenderer';
import { TransparencyInspector } from './TransparencyInspector';

interface MessageItemProps {
  message: Message;
  onRegenerate?: () => void;
  onEditPrompt?: (text: string) => void;
  onRequestRevision?: (instruction: string) => void;
  isLatestAssistantMessage?: boolean;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  onRegenerate,
  onEditPrompt,
  onRequestRevision,
  isLatestAssistantMessage = false
}) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = () => {
    if (message.content) {
      navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportTxt = () => {
    const title = 'ShortContent-AI-Generation';
    let text = `=======================================================\n`;
    text += `ShortContent AI — Generated Short-Form Content\n`;
    text += `Timestamp: ${message.timestamp}\n`;
    if (message.metrics) {
      text += `Model: ${message.metrics.model} (${message.metrics.provider})\n`;
      text += `Latency: ${message.metrics.latencyMs}ms | Tokens: ${message.metrics.completionTokens}\n`;
    }
    text += `=======================================================\n\n`;
    text += message.content + '\n\n';

    if (message.transparency) {
      text += `-------------------------------------------------------\n`;
      text += `RESEARCH & GROUNDING TRANSPARENCY\n`;
      text += `Grounding Status: ${message.transparency.groundingStatus}\n\n`;
      text += `Source-Verified Claims:\n`;
      message.transparency.sourceFacts.forEach(f => text += `* ${f}\n`);
      text += `\nCreative Additions:\n`;
      message.transparency.creativeElements.forEach(c => text += `* ${c}\n`);
      text += `\nIdentified Information Limitations:\n${message.transparency.limitations}\n`;
      text += `\nCadence & Naturalness:\n${message.transparency.cadenceNote}\n`;
      text += `-------------------------------------------------------\n`;
    }

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    let md = `# ShortContent AI Generation\n\n`;
    md += `*Generated: ${message.timestamp}*\n\n`;
    md += message.content + `\n\n`;
    if (message.rawAnalysis) {
      md += `\n---\n` + message.rawAnalysis + `\n`;
    }
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ShortContent-AI-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`message-wrapper ${isUser ? 'user' : 'assistant'}`}>
      {!isUser && (
        <div className="message-avatar ai-av" title="ShortContent AI (NVIDIA NIM SLM)">
          <Cpu size={18} />
        </div>
      )}

      <div className="message-bubble">
        {/* User source pill if attached */}
        {isUser && message.sourceMaterialAttached && (
          <div className="user-metadata-pill">
            <ShieldCheck size={12} />
            <span>Grounded with Source ({message.sourceMaterialAttached.split(/\s+/).length} words)</span>
          </div>
        )}

        {/* Error message handling */}
        {message.isError ? (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', color: 'var(--accent-rose)' }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Generation Error:</strong>
              <p style={{ fontSize: '0.88rem', marginTop: '0.25rem' }}>{message.errorMessage || message.content}</p>
            </div>
          </div>
        ) : isUser ? (
          <div style={{ whiteSpace: 'pre-wrap' }}>{message.content}</div>
        ) : (
          <div>
            <MarkdownRenderer content={message.content} />
            {message.isStreaming && <span className="streaming-cursor" />}
          </div>
        )}

        {/* AI Action toolbar */}
        {!isUser && !message.isStreaming && !message.isError && (
          <>
            <div className="message-actions-bar">
              <div className="action-buttons-group">
                <button 
                  className={`action-pill-btn ${copied ? 'success' : ''}`}
                  onClick={handleCopy}
                  title="Copy to clipboard"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </button>

                <button className="action-pill-btn" onClick={handleExportTxt} title="Export to plain text (.txt)">
                  <Download size={13} />
                  <span className="hide-on-mobile">Export TXT</span>
                  <span className="show-on-mobile">TXT</span>
                </button>

                <button className="action-pill-btn" onClick={handleExportMarkdown} title="Export to Markdown (.md)">
                  <FileDown size={13} />
                  <span className="hide-on-mobile">Export MD</span>
                  <span className="show-on-mobile">MD</span>
                </button>

                {onRegenerate && (
                  <button className="action-pill-btn" onClick={onRegenerate} title="Regenerate with same settings">
                    <RefreshCw size={13} />
                    <span className="hide-on-mobile">Regenerate</span>
                    <span className="show-on-mobile">Retry</span>
                  </button>
                )}
              </div>

              {message.metrics && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flexWrap: 'wrap' }}>
                  {message.metrics.humanized && (
                    <span style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '3px',
                      background: 'rgba(16, 185, 129, 0.12)', 
                      color: 'var(--accent-emerald)', 
                      border: '1px solid rgba(16, 185, 129, 0.3)', 
                      padding: '1px 7px', 
                      borderRadius: '12px', 
                      fontSize: '0.68rem', 
                      fontWeight: 600
                    }}>
                      ✨ ToHuman.io (4-6 lines)
                    </span>
                  )}
                  <span>{message.metrics.completionWords} words • {message.metrics.latencyMs}ms</span>
                </div>
              )}
            </div>

            {/* Quick Revision pills */}
            {onRequestRevision && isLatestAssistantMessage && (
              <div className="revision-pills-bar">
                <span className="revision-label">Quick Revisions:</span>
                <button 
                  className="revision-pill" 
                  onClick={() => onRequestRevision('Shorten this by 30% while retaining the core facts')}
                >
                  Shorten by 30%
                </button>
                <button 
                  className="revision-pill" 
                  onClick={() => onRequestRevision('Make the tone more conversational and human')}
                >
                  More Conversational
                </button>
                <button 
                  className="revision-pill" 
                  onClick={() => onRequestRevision('Add a punchy, scroll-stopping opening hook')}
                >
                  Punchy Opening Hook
                </button>
                <button 
                  className="revision-pill" 
                  onClick={() => onRequestRevision('Reformat into crisp bullet points')}
                >
                  Format as Bullet Points
                </button>
              </div>
            )}

            {/* Hallucination & Grounding Transparency Inspector */}
            <TransparencyInspector
              transparency={message.transparency}
              metrics={message.metrics}
              rawAnalysis={message.rawAnalysis}
            />
          </>
        )}

        {/* User Edit Prompt action */}
        {isUser && onEditPrompt && (
          <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              onClick={() => onEditPrompt(message.content)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.75rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
              title="Edit and retry"
            >
              <Edit3 size={12} />
              <span>Edit Prompt</span>
            </button>
          </div>
        )}
      </div>

      {isUser && (
        <div className="message-avatar user-av" title="You">
          <User size={18} />
        </div>
      )}
    </div>
  );
};
