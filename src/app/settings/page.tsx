'use client';
import { useState } from 'react';

type CheckConfig = {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
};

export default function SettingsPage() {
  const [githubToken, setGithubToken] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [showTokens, setShowTokens] = useState(false);
  const [webhookCopied, setWebhookCopied] = useState(false);

  const [checks, setChecks] = useState<CheckConfig[]>([
    { id: 'security', label: 'Security Scanning', description: 'Detect SQL injection, XSS, CSRF, secrets in code, and other security vulnerabilities.', enabled: true },
    { id: 'bugs', label: 'Bug Detection', description: 'Identify null dereferences, unhandled exceptions, race conditions, and logic errors.', enabled: true },
    { id: 'performance', label: 'Performance Analysis', description: 'Flag N+1 queries, unnecessary re-renders, missing indexes, and inefficient algorithms.', enabled: true },
    { id: 'style', label: 'Style & Formatting', description: 'Check for code style, naming conventions, and formatting consistency.', enabled: false },
    { id: 'architecture', label: 'Architecture Review', description: 'Detect SOLID principle violations, circular dependencies, and anti-patterns.', enabled: true },
    { id: 'bestpractice', label: 'Best Practices', description: 'Enforce language-specific best practices and framework conventions.', enabled: true },
  ]);

  const [severity, setSeverity] = useState<'all' | 'critical-only' | 'critical-warnings'>('all');

  const handleSave = async () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const copyWebhook = () => {
    navigator.clipboard.writeText(
      `${window.location.origin}/api/webhooks/github`
    );
    setWebhookCopied(true);
    setTimeout(() => setWebhookCopied(false), 2000);
  };

  const toggleCheck = (id: string) => {
    setChecks((prev) => prev.map((c) => c.id === id ? { ...c, enabled: !c.enabled } : c));
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <h1>Settings</h1>
          <p>Configure integrations, review rules, and AI behavior</p>
        </div>
        <div className="topbar-right">
          <button className="btn btn-primary btn-sm" onClick={handleSave}>
            {saved ? '✅ Saved!' : '💾 Save Changes'}
          </button>
        </div>
      </div>

      <div className="page-content fade-in">
        <div style={{ maxWidth: 760 }}>

          {/* GitHub Integration */}
          <div className="settings-section">
            <div className="settings-section-title">🐙 GitHub Integration</div>
            
            <div className="card" style={{ marginBottom: 12 }}>
              <div className="card-header">
                <div className="card-title">Personal Access Token</div>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowTokens(!showTokens)}>
                  {showTokens ? '🙈 Hide' : '👁 Show'}
                </button>
              </div>
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                ℹ️ Create a token at <strong>github.com → Settings → Developer settings → Personal access tokens</strong>.
                Required scopes: <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 5px', borderRadius: 3 }}>repo</code>, <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 5px', borderRadius: 3 }}>read:user</code>
              </div>
              <div className="input-group">
                <label className="input-label">GitHub Token (stored in .env.local)</label>
                <input
                  className="input"
                  type={showTokens ? 'text' : 'password'}
                  placeholder="ghp_xxxxxxxxxxxx"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label className="input-label">Webhook Secret</label>
                <input
                  className="input"
                  type={showTokens ? 'text' : 'password'}
                  placeholder="Your webhook signing secret"
                  value={webhookSecret}
                  onChange={(e) => setWebhookSecret(e.target.value)}
                />
              </div>
            </div>

            {/* Webhook URL */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">🔗 Webhook Endpoint</div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.6 }}>
                Add this URL as a webhook in your GitHub repository settings. Set the content type to{' '}
                <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 6px', borderRadius: 3 }}>application/json</code>{' '}
                and subscribe to <strong>Pull request</strong> events.
              </p>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <code style={{
                  flex: 1,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                  fontSize: 13,
                  color: 'var(--accent-cyan)',
                  fontFamily: "'JetBrains Mono', monospace",
                  wordBreak: 'break-all',
                }}>
                  {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/webhooks/github
                </code>
                <button className="btn btn-secondary btn-sm" onClick={copyWebhook}>
                  {webhookCopied ? '✅ Copied!' : '📋 Copy'}
                </button>
              </div>
              <div className="alert alert-warning" style={{ marginTop: 14 }}>
                🌐 For local development, use <strong>ngrok</strong> or <strong>localtunnel</strong> to expose your localhost to the internet so GitHub can reach your webhook.
              </div>
            </div>
          </div>

          {/* Gemini AI */}
          <div className="settings-section">
            <div className="settings-section-title">🤖 AI Configuration</div>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Google Gemini API</div>
                <span className="badge badge-info">Gemini 1.5 Pro</span>
              </div>
              <div className="alert alert-info" style={{ marginBottom: 14 }}>
                ℹ️ Get your API key at <strong>aistudio.google.com/apikey</strong>. Without a key, the system uses rich mock data for demo purposes.
              </div>
              <div className="input-group">
                <label className="input-label">Gemini API Key</label>
                <input
                  className="input"
                  type={showTokens ? 'text' : 'password'}
                  placeholder="AIza…"
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Review Rules */}
          <div className="settings-section">
            <div className="settings-section-title">🔍 Review Rules</div>

            <div className="card" style={{ marginBottom: 12 }}>
              <div className="card-header">
                <div className="card-title">Minimum Severity to Report</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { value: 'all', label: '💡 All (incl. Suggestions)' },
                  { value: 'critical-warnings', label: '⚠️ Warnings & Critical' },
                  { value: 'critical-only', label: '🔴 Critical Only' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    className={`btn ${severity === opt.value ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                    onClick={() => setSeverity(opt.value as typeof severity)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="settings-section-title" style={{ marginTop: 16 }}>Analysis Checks</div>
            {checks.map((check) => (
              <div key={check.id} className="settings-row">
                <div className="settings-row-info">
                  <h4>{check.label}</h4>
                  <p>{check.description}</p>
                </div>
                <label className="toggle">
                  <input type="checkbox" checked={check.enabled} onChange={() => toggleCheck(check.id)} />
                  <div className="toggle-track">
                    <div className="toggle-thumb" />
                  </div>
                </label>
              </div>
            ))}
          </div>

          {/* Danger Zone */}
          <div className="settings-section">
            <div className="settings-section-title">⚠️ Danger Zone</div>
            <div className="card" style={{ borderColor: 'var(--critical-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Clear All Review History</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Permanently deletes all stored review data. This cannot be undone.</div>
                </div>
                <button className="btn btn-danger btn-sm">🗑️ Clear Data</button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
