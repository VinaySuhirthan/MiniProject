import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { 
  Sidebar 
} from './components/Sidebar';
import { 
  TopNavbar 
} from './components/TopNavbar';
import { 
  WelcomeScreen 
} from './components/WelcomeScreen';
import { 
  ContentConfigBar 
} from './components/ContentConfigBar';
import { 
  SourceMaterialModal 
} from './components/SourceMaterialModal';
import { 
  MessageItem 
} from './components/MessageItem';
import { 
  PromptDock 
} from './components/PromptDock';
import type { 
  Conversation, 
  Message, 
  ContentConfig, 
  BackendStatus
} from './types';

const STORAGE_KEYS = {
  CONVERSATIONS: 'shortcontent_conversations_v1',
  ACTIVE_ID: 'shortcontent_active_conv_id',
  THEME: 'shortcontent_theme',
  CONFIG: 'shortcontent_config_v1',
  SOURCE: 'shortcontent_source_material'
};

const DEFAULT_CONFIG: ContentConfig = {
  contentType: 'blog',
  topic: '',
  tone: 'Conversational & Engaging',
  targetAudience: 'General Audience',
  lengthPreset: 'medium',
  language: 'English',
  keyPoints: [],
  groundingStrictness: 'strict'
};

const ACTIVE_MODEL = 'z-ai/glm-5.3-flash';

export const App: React.FC = () => {
  // Theme state: LIGHT MODE AS DEFAULT
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem(STORAGE_KEYS.THEME) as 'dark' | 'light') || 'light';
  });

  // Content Configuration state
  const [config, setConfig] = useState<ContentConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CONFIG);
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });

  // Source Material state
  const [sourceMaterial, setSourceMaterial] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.SOURCE) || '';
  });

  // UI Drawer & Modal states (default to closed on mobile viewports)
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    return typeof window !== 'undefined' ? window.innerWidth > 768 : true;
  });
  const [configOpen, setConfigOpen] = useState(false);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);

  // Backend status state
  const [backendStatus, setBackendStatus] = useState<BackendStatus | null>(null);

  // Input & Streaming states
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Conversations state
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        // ignore parse error
      }
    }
    const initialId = 'conv-' + Date.now();
    return [{
      id: initialId,
      title: 'New Generation',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    }];
  });

  const [activeConvId, setActiveConvId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID);
    return saved || (conversations[0]?.id || 'conv-init');
  });

  // Active conversation
  const activeConversation = conversations.find(c => c.id === activeConvId) || conversations[0];

  // Apply theme to HTML attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  // Persist conversations
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
  }, [conversations]);

  // Persist active ID
  useEffect(() => {
    if (activeConvId) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeConvId);
    }
  }, [activeConvId]);

  // Persist config & source
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SOURCE, sourceMaterial);
  }, [sourceMaterial]);

  // Auto scroll messages to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages, isGenerating]);

  // Fetch backend status
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/status');
        if (res.ok) {
          const data = await res.json();
          setBackendStatus(data);
        }
      } catch (err) {
        console.warn('Backend not yet reachable on /api/status:', err);
      }
    };
    fetchStatus();
  }, []);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSelectConversation = (id: string) => {
    setActiveConvId(id);
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  const handleNewConversation = () => {
    const newId = 'conv-' + Date.now();
    const newConv: Conversation = {
      id: newId,
      title: 'New Generation',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    setConversations(prev => [newConv, ...prev]);
    setActiveConvId(newId);
    setPrompt('');
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  const handleDeleteConversation = (id: string) => {
    setConversations(prev => {
      const filtered = prev.filter(c => c.id !== id);
      if (filtered.length === 0) {
        const fallbackId = 'conv-' + Date.now();
        const fallback: Conversation = {
          id: fallbackId,
          title: 'New Generation',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: []
        };
        setActiveConvId(fallbackId);
        return [fallback];
      }
      if (activeConvId === id) {
        setActiveConvId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleRenameConversation = (id: string, newTitle: string) => {
    setConversations(prev => prev.map(c => 
      c.id === id ? { ...c, title: newTitle, updatedAt: new Date().toISOString() } : c
    ));
  };

  const handleClearChat = () => {
    if (!activeConvId) return;
    setConversations(prev => prev.map(c => 
      c.id === activeConvId ? { ...c, messages: [], updatedAt: new Date().toISOString() } : c
    ));
  };

  const handleExportFullChat = () => {
    if (!activeConversation) return;
    let text = `=======================================================\n`;
    text += `ShortContent AI — Conversation Export: ${activeConversation.title}\n`;
    text += `Date: ${new Date().toLocaleString()}\n`;
    text += `Model: GLM-5.3 Flash (${ACTIVE_MODEL}) via NVIDIA NIM\n`;
    text += `=======================================================\n\n`;

    activeConversation.messages.forEach((msg, idx) => {
      const role = msg.role === 'user' ? 'USER' : 'SHORTCONTENT AI (GLM-5.3 FLASH)';
      text += `[${idx + 1}] ${role} (${msg.timestamp}):\n`;
      text += `${msg.content}\n\n`;
      if (msg.rawAnalysis) {
        text += `--- TRANSPARENCY AUDIT ---\n${msg.rawAnalysis}\n\n`;
      }
      text += `-------------------------------------------------------\n\n`;
    });

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeConversation.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);

    // Finalize active assistant message
    setConversations(prev => prev.map(conv => {
      if (conv.id !== activeConvId) return conv;
      const msgs = [...conv.messages];
      const last = msgs[msgs.length - 1];
      if (last && last.role === 'assistant' && last.isStreaming) {
        msgs[msgs.length - 1] = {
          ...last,
          isStreaming: false,
          content: last.content || '*(Generation stopped by user)*'
        };
      }
      return { ...conv, messages: msgs };
    }));
  };

  const executeGeneration = async ({
    promptText,
    revisionInstruction = '',
    customHistory = null
  }: {
    promptText: string;
    revisionInstruction?: string;
    customHistory?: Message[] | null;
  }) => {
    if (!promptText.trim() || isGenerating) return;

    setIsGenerating(true);
    abortControllerRef.current = new AbortController();

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsgId = 'msg-' + Date.now();
    const assistantMsgId = 'msg-' + (Date.now() + 1);

    const userMessage: Message = {
      id: userMsgId,
      role: 'user',
      content: revisionInstruction ? `[Revision Request]: ${revisionInstruction}` : promptText,
      timestamp,
      sourceMaterialAttached: sourceMaterial || undefined,
      config: { ...config }
    };

    const assistantPlaceholder: Message = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp,
      isStreaming: true
    };

    const currentMessages = customHistory !== null ? customHistory : (activeConversation?.messages || []);
    const updatedMessages = [...currentMessages, userMessage, assistantPlaceholder];

    setConversations(prev => prev.map(c => {
      if (c.id !== activeConvId) return c;
      const newTitle = c.messages.length === 0 ? promptText.slice(0, 36) : c.title;
      return {
        ...c,
        title: newTitle,
        updatedAt: new Date().toISOString(),
        messages: updatedMessages
      };
    }));

    setPrompt('');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: promptText,
          sourceMaterial,
          contentType: config.contentType,
          topic: config.topic || promptText,
          tone: config.tone,
          targetAudience: config.targetAudience,
          lengthPreset: config.lengthPreset,
          language: config.language,
          keyPoints: config.keyPoints,
          groundingStrictness: config.groundingStrictness,
          revisionInstruction,
          history: currentMessages.slice(-4),
          model: ACTIVE_MODEL,
          temperature: 0.5,
          top_p: 0.9
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      if (!response.body) {
        throw new Error('Response stream body is empty');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulatedContent = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          if (!evt.trim()) continue;

          let eventType = 'chunk';
          let eventData = '';

          const lines = evt.split('\n');
          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.substring(7).trim();
            } else if (line.startsWith('data: ')) {
              eventData = line.substring(6).trim();
            }
          }

          if (eventType === 'chunk' && eventData) {
            try {
              const { text } = JSON.parse(eventData);
              if (text) {
                accumulatedContent += text;
                setConversations(prev => prev.map(c => {
                  if (c.id !== activeConvId) return c;
                  const msgs = [...c.messages];
                  const last = msgs[msgs.length - 1];
                  if (last && last.id === assistantMsgId) {
                    msgs[msgs.length - 1] = {
                      ...last,
                      content: accumulatedContent
                    };
                  }
                  return { ...c, messages: msgs };
                }));
              }
            } catch (err) {
              // ignore partial parse
            }
          } else if (eventType === 'complete' && eventData) {
            try {
              const { content, transparency, rawAnalysis, metrics } = JSON.parse(eventData);
              setConversations(prev => prev.map(c => {
                if (c.id !== activeConvId) return c;
                const msgs = [...c.messages];
                const last = msgs[msgs.length - 1];
                if (last && last.id === assistantMsgId) {
                  msgs[msgs.length - 1] = {
                    ...last,
                    content: content || accumulatedContent,
                    transparency,
                    rawAnalysis,
                    metrics,
                    isStreaming: false
                  };
                }
                return { ...c, messages: msgs };
              }));

              // Celebratory confetti
              confetti({
                particleCount: 28,
                spread: 45,
                origin: { y: 0.85, x: 0.6 }
              });
            } catch (err) {
              console.error('Error parsing complete event:', err);
            }
          } else if (eventType === 'error' && eventData) {
            try {
              const { message: errMsg } = JSON.parse(eventData);
              throw new Error(errMsg);
            } catch (e: any) {
              throw new Error(e.message || eventData);
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      console.error('Generation error:', err);
      setConversations(prev => prev.map(c => {
        if (c.id !== activeConvId) return c;
        const msgs = [...c.messages];
        const last = msgs[msgs.length - 1];
        if (last && last.id === assistantMsgId) {
          msgs[msgs.length - 1] = {
            ...last,
            isStreaming: false,
            isError: true,
            errorMessage: err.message || 'Failed to complete generation'
          };
        }
        return { ...c, messages: msgs };
      }));
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleRegenerate = () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    const msgs = [...activeConversation.messages];
    let lastUserPrompt = '';
    let sliceIndex = msgs.length;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        lastUserPrompt = msgs[i].content;
        sliceIndex = i;
        break;
      }
    }

    if (lastUserPrompt) {
      const historyUpToUser = msgs.slice(0, sliceIndex);
      executeGeneration({
        promptText: lastUserPrompt,
        customHistory: historyUpToUser
      });
    }
  };

  const handleRequestRevision = (instruction: string) => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    const lastMsg = activeConversation.messages[activeConversation.messages.length - 1];
    executeGeneration({
      promptText: lastMsg.content,
      revisionInstruction: instruction
    });
  };

  const handleEditPrompt = (text: string) => {
    setPrompt(text);
  };

  const sourceWordCount = sourceMaterial.trim() ? sourceMaterial.trim().split(/\s+/).length : 0;
  const hasMessages = Boolean(activeConversation && activeConversation.messages.length > 0);

  return (
    <div className="app-container">
      {/* Collapsible Left Sidebar */}
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConvId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeModel={ACTIVE_MODEL}
        isNvidiaConfigured={Boolean(backendStatus?.isConfigured)}
      />

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div 
          className="sidebar-mobile-backdrop" 
          onClick={() => setSidebarOpen(false)}
          title="Click to close sidebar"
        />
      )}

      {/* Main Workspace */}
      <main className="workspace">
        {/* Top Navbar */}
        <TopNavbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(true)}
          activeTitle={activeConversation?.title || 'New Generation'}
          onRenameTitle={(title) => handleRenameConversation(activeConvId, title)}
          sourceWordCount={sourceWordCount}
          onOpenSourceModal={() => setSourceModalOpen(true)}
          onExportChat={handleExportFullChat}
          onClearChat={handleClearChat}
          hasMessages={hasMessages}
        />

        {/* Content Configuration Drawer/Bar */}
        <ContentConfigBar
          config={config}
          onChangeConfig={setConfig}
          isOpen={configOpen}
          onToggle={() => setConfigOpen(!configOpen)}
        />

        {/* Messages / Welcome View */}
        <div className="messages-container">
          {!hasMessages ? (
            <WelcomeScreen
              onOpenSourceModal={() => setSourceModalOpen(true)}
            />
          ) : (
            <div className="messages-inner">
              {activeConversation.messages.map((msg, idx) => (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  onRegenerate={idx === activeConversation.messages.length - 1 && msg.role === 'assistant' ? handleRegenerate : undefined}
                  onEditPrompt={msg.role === 'user' ? handleEditPrompt : undefined}
                  onRequestRevision={handleRequestRevision}
                  isLatestAssistantMessage={idx === activeConversation.messages.length - 1 && msg.role === 'assistant'}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Floating Input Dock */}
        <PromptDock
          prompt={prompt}
          onChangePrompt={setPrompt}
          onSubmit={() => executeGeneration({ promptText: prompt })}
          isGenerating={isGenerating}
          onStop={handleStopGeneration}
          sourceWordCount={sourceWordCount}
          onOpenSourceModal={() => setSourceModalOpen(true)}
          config={config}
          onToggleConfig={() => setConfigOpen(!configOpen)}
          configOpen={configOpen}
        />
      </main>

      {/* Source Material Modal */}
      <SourceMaterialModal
        isOpen={sourceModalOpen}
        onClose={() => setSourceModalOpen(false)}
        sourceText={sourceMaterial}
        onChangeSourceText={setSourceMaterial}
      />
    </div>
  );
};

export default App;
