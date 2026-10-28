import React, { useState } from 'react';
import { 
  PanelLeft, 
  ShieldCheck, 
  AlertCircle, 
  Download, 
  Trash2, 
  Edit2,
  Check,
  Zap
} from 'lucide-react';

interface TopNavbarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeTitle: string;
  onRenameTitle: (newTitle: string) => void;
  sourceWordCount: number;
  onOpenSourceModal: () => void;
  onExportChat: () => void;
  onClearChat: () => void;
  hasMessages: boolean;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  sidebarOpen,
  onToggleSidebar,
  activeTitle,
  onRenameTitle,
  sourceWordCount,
  onOpenSourceModal,
  onExportChat,
  onClearChat,
  hasMessages
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(activeTitle);

  const handleSaveTitle = () => {
    if (titleInput.trim()) {
      onRenameTitle(titleInput.trim());
    }
    setIsEditingTitle(false);
  };

  return (
    <header className="top-navbar">
      <div className="top-navbar-left">
        {!sidebarOpen && (
          <button className="icon-btn" onClick={onToggleSidebar} title="Open Sidebar">
            <PanelLeft size={18} />
          </button>
        )}

        {isEditingTitle ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <input
              type="text"
              value={titleInput}
              onChange={e => setTitleInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSaveTitle();
                if (e.key === 'Escape') setIsEditingTitle(false);
              }}
              autoFocus
              style={{
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--accent-emerald)',
                borderRadius: '4px',
                padding: '3px 8px',
                color: 'var(--text-primary)',
                fontSize: '0.9rem',
                fontWeight: 600,
                outline: 'none'
              }}
            />
            <button className="icon-btn" style={{ width: '28px', height: '28px' }} onClick={handleSaveTitle}>
              <Check size={14} style={{ color: 'var(--accent-emerald)' }} />
            </button>
          </div>
        ) : (
          <div 
            className="active-chat-title" 
            onClick={() => {
              setTitleInput(activeTitle);
              setIsEditingTitle(true);
            }}
            title="Click to rename"
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <span>{activeTitle}</span>
            <Edit2 size={12} style={{ opacity: 0.5 }} />
          </div>
        )}
      </div>

      <div className="top-navbar-right">
        {/* Source Material Grounding Pill */}
        <button 
          className={`nav-badge ${sourceWordCount > 0 ? 'active-source' : ''}`}
          onClick={onOpenSourceModal}
          style={{ cursor: 'pointer' }}
          title={sourceWordCount > 0 ? 'View or update source material' : 'Attach source material for hallucination-free generation'}
        >
          {sourceWordCount > 0 ? (
            <>
              <ShieldCheck size={14} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
              <span className="hide-on-mobile">Grounded ({sourceWordCount} words)</span>
              <span className="show-on-mobile">{sourceWordCount}w Grounded</span>
            </>
          ) : (
            <>
              <AlertCircle size={14} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
              <span className="hide-on-mobile">+ Ground with Source</span>
              <span className="show-on-mobile">+ Source</span>
            </>
          )}
        </button>

        {/* Dedicated Model Badge: GLM-5.3 Flash */}
        <div 
          className="nav-badge model-nav-badge" 
          title="Active Model: GLM-5.3 Flash (NVIDIA NIM)"
        >
          <Zap size={13} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
          <span className="hide-on-mobile">GLM-5.3 Flash</span>
          <span className="show-on-mobile">GLM-5.3</span>
        </div>

        {/* Action icons */}
        {hasMessages && (
          <>
            <button className="icon-btn" onClick={onExportChat} title="Export conversation to TXT">
              <Download size={16} />
            </button>
            <button className="icon-btn" onClick={onClearChat} title="Clear conversation">
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>
    </header>
  );
};
