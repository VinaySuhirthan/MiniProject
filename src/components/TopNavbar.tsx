import React, { useState } from 'react';
import { 
  PanelLeft, 
  Download, 
  Trash2, 
  Edit2,
  Check
} from 'lucide-react';

interface TopNavbarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeTitle: string;
  onRenameTitle: (newTitle: string) => void;
  onExportChat: () => void;
  onClearChat: () => void;
  hasMessages: boolean;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  sidebarOpen,
  onToggleSidebar,
  activeTitle,
  onRenameTitle,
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
        {/* Sleek Humanized & Zero Plagiarism Badge */}
        <div 
          className="nav-badge" 
          style={{ 
            color: 'var(--accent-emerald)', 
            border: '1px solid rgba(16, 185, 129, 0.25)', 
            background: 'rgba(16, 185, 129, 0.08)',
            fontWeight: 600,
            fontSize: '0.78rem',
            letterSpacing: '0.01em',
            padding: '4px 10px',
            borderRadius: '20px'
          }}
          title="100% Humanized Short-Form Output & Zero Plagiarism"
        >
          ✨ 100% Humanized • Zero Plagiarism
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
