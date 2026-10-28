import React, { useState } from 'react';
import { 
  Sparkles, 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Settings, 
  Moon, 
  Sun, 
  Cpu,
  PanelLeftClose,
  MessageSquare
} from 'lucide-react';
import type { Conversation } from '../types';

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  onOpenSettings: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  activeModel: string;
  isNvidiaConfigured: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
  isOpen,
  onToggle,
  onOpenSettings,
  theme,
  onToggleTheme,
  activeModel,
  isNvidiaConfigured
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const filteredConversations = conversations.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleStartRename = (c: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(c.id);
    setEditingTitle(c.title);
  };

  const handleSaveRename = (id: string, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    if (editingTitle.trim()) {
      onRenameConversation(id, editingTitle.trim());
    }
    setEditingId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  // Group by date
  const now = new Date();
  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const previous: Conversation[] = [];

  filteredConversations.forEach(c => {
    const d = new Date(c.updatedAt);
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 3600 * 24));
    if (diffDays === 0) today.push(c);
    else if (diffDays === 1) yesterday.push(c);
    else previous.push(c);
  });

  const renderGroup = (title: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div key={title} style={{ marginBottom: '0.75rem' }}>
        <div className="history-group-title">{title}</div>
        {items.map(c => {
          const isActive = c.id === activeConversationId;
          const isEditing = c.id === editingId;

          return (
            <div
              key={c.id}
              className={`history-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectConversation(c.id)}
            >
              <MessageSquare size={14} style={{ marginRight: '0.45rem', flexShrink: 0, opacity: 0.7 }} />
              
              {isEditing ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flex: 1 }} onClick={e => e.stopPropagation()}>
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={e => setEditingTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleSaveRename(c.id, e);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    autoFocus
                    style={{
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--accent-emerald)',
                      color: 'var(--text-primary)',
                      fontSize: '0.8rem',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      width: '100%',
                      outline: 'none'
                    }}
                  />
                  <button className="history-action-btn" onClick={e => handleSaveRename(c.id, e)}>
                    <Check size={13} style={{ color: 'var(--accent-emerald)' }} />
                  </button>
                  <button className="history-action-btn" onClick={handleCancelRename}>
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <span className="history-item-title" title={c.title}>
                    {c.title}
                  </span>
                  <div className="history-item-actions">
                    <button 
                      className="history-action-btn" 
                      onClick={e => handleStartRename(c, e)}
                      title="Rename"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button 
                      className="history-action-btn delete" 
                      onClick={e => {
                        e.stopPropagation();
                        onDeleteConversation(c.id);
                      }}
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <aside className={`sidebar ${!isOpen ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="brand-badge">
          <div className="brand-icon">
            <Sparkles size={18} />
          </div>
          <div>
            <div className="brand-title">ShortContent AI</div>
            <div className="brand-subtitle">NVIDIA NIM • SLM Grounded</div>
          </div>
        </div>
        <button className="icon-btn" onClick={onToggle} title="Collapse Sidebar">
          <PanelLeftClose size={18} />
        </button>
      </div>

      <button className="new-chat-btn" onClick={onNewConversation}>
        <Plus size={18} />
        <span>New Content</span>
      </button>

      <div className="sidebar-search">
        <div className="search-input-wrapper">
          <Search size={14} />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="sidebar-history">
        {renderGroup('Today', today)}
        {renderGroup('Yesterday', yesterday)}
        {renderGroup('Previous 7 Days', previous)}
        {filteredConversations.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            {searchQuery ? 'No matching chats found' : 'No previous generations'}
          </div>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="model-status-pill" title={activeModel}>
          <div className={`status-dot ${isNvidiaConfigured ? '' : 'sandbox'}`} />
          <Cpu size={14} style={{ opacity: 0.8 }} />
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
            {activeModel.split('/')[1] || activeModel}
          </span>
          <span style={{ fontSize: '0.65rem', opacity: 0.6 }}>
            {isNvidiaConfigured ? 'NIM' : 'Sandbox'}
          </span>
        </div>

        <div className="sidebar-footer-actions">
          <button className="footer-btn" onClick={onOpenSettings} title="Settings & API Key">
            <Settings size={15} />
            <span>Settings</span>
          </button>
          <button className="footer-btn" onClick={onToggleTheme} title="Toggle Theme">
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
