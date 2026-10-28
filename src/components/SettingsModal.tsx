import React, { useState } from 'react';
import { 
  X, 
  Settings, 
  Key, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import type { AppSettings, ModelOption } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
  availableModels: ModelOption[];
  isConfiguredInEnv: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  availableModels,
  isConfiguredInEnv
}) => {
  const [localSettings, setLocalSettings] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ connected: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleTestKey = async () => {
    setTestingConnection(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/verify-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: localSettings.apiKey,
          baseUrl: localSettings.baseUrl
        })
      });
      const data = await res.json();
      setTestResult(data);
    } catch (err: any) {
      setTestResult({
        connected: false,
        message: err.message || 'Failed to connect to backend verification endpoint.'
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSave = () => {
    onSaveSettings(localSettings);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ 
              width: '32px', 
              height: '32px', 
              borderRadius: '8px', 
              background: 'rgba(99, 102, 241, 0.15)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              color: 'var(--accent-indigo)'
            }}>
              <Settings size={18} />
            </div>
            <div>
              <h3 className="modal-title">NVIDIA NIM & Research Settings</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Configure inference endpoint and model parameters
              </p>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* API Key */}
          <div className="form-group">
            <label>
              <span>NVIDIA NIM API Key:</span>
              <a 
                href="https://build.nvidia.com/" 
                target="_blank" 
                rel="noreferrer"
                style={{ color: 'var(--accent-emerald)', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none' }}
              >
                <span>Get NVIDIA Key</span>
                <ExternalLink size={11} />
              </a>
            </label>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <input
                  type={showKey ? 'text' : 'password'}
                  className="form-input"
                  placeholder={isConfiguredInEnv ? "Configured via backend .env (or override here)" : "nvapi-..."}
                  value={localSettings.apiKey}
                  onChange={e => setLocalSettings({ ...localSettings, apiKey: e.target.value })}
                  style={{ paddingRight: '2.5rem' }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  style={{
                    position: 'absolute',
                    right: '0.6rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer'
                  }}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={handleTestKey}
                disabled={testingConnection || (!localSettings.apiKey && !isConfiguredInEnv)}
                style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                {testingConnection ? <RefreshCw size={13} className="spin" /> : <Key size={13} />}
                <span>{testingConnection ? 'Testing...' : 'Test Key'}</span>
              </button>
            </div>

            {testResult && (
              <div style={{
                marginTop: '0.4rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '6px',
                fontSize: '0.78rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: testResult.connected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
                color: testResult.connected ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                border: `1px solid ${testResult.connected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`
              }}>
                {testResult.connected ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                <span>{testResult.message}</span>
              </div>
            )}

            <span className="form-help">
              {isConfiguredInEnv 
                ? "Key is loaded from backend .env file. Setting a key here will override it in session."
                : "No key in .env. Enter your key here or add NVIDIA_API_KEY in .env. Sandbox mode is active without a key."}
            </span>
          </div>

          {/* Model Selection */}
          <div className="form-group">
            <label>Small Language Model (NVIDIA NIM):</label>
            <select
              className="form-select"
              value={localSettings.model}
              onChange={e => setLocalSettings({ ...localSettings, model: e.target.value })}
            >
              {availableModels.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.parameterSize}) {m.recommended ? '— Recommended' : ''}
                </option>
              ))}
            </select>
            <span className="form-help">
              Small Language Models (3B–8B) offer ultra-low latency and tight instruction adherence for short-form grounding.
            </span>
          </div>

          {/* Base URL */}
          <div className="form-group">
            <label>NVIDIA NIM Base URL:</label>
            <input
              type="text"
              className="form-input"
              value={localSettings.baseUrl}
              onChange={e => setLocalSettings({ ...localSettings, baseUrl: e.target.value })}
            />
          </div>

          {/* Temperature & Top-P */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label>
                <span>Temperature:</span>
                <span style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>
                  {localSettings.temperature}
                </span>
              </label>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={localSettings.temperature}
                onChange={e => setLocalSettings({ ...localSettings, temperature: parseFloat(e.target.value) })}
                style={{ accentColor: 'var(--accent-emerald)' }}
              />
              <span className="form-help">Lower = stricter grounding; higher = more creative flair.</span>
            </div>

            <div className="form-group">
              <label>
                <span>Top-P:</span>
                <span style={{ color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>
                  {localSettings.topP}
                </span>
              </label>
              <input
                type="range"
                min="0.5"
                max="1.0"
                step="0.05"
                value={localSettings.topP}
                onChange={e => setLocalSettings({ ...localSettings, topP: parseFloat(e.target.value) })}
                style={{ accentColor: 'var(--accent-emerald)' }}
              />
              <span className="form-help">Nucleus sampling threshold.</span>
            </div>
          </div>

          {/* Research Mode */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            padding: '0.75rem',
            background: 'var(--bg-tertiary)',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)'
          }}>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Research Evaluation Mode
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Automatically expand transparency blocks and display latency benchmarks
              </div>
            </div>
            <input
              type="checkbox"
              checked={localSettings.researchMode}
              onChange={e => setLocalSettings({ ...localSettings, researchMode: e.target.checked })}
              style={{ width: '18px', height: '18px', accentColor: 'var(--accent-emerald)', cursor: 'pointer' }}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSave}>
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
