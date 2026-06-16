'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const POPULAR_REPOS = [
  { label: 'expressjs/express', repo: 'expressjs/express', pr: 3870, desc: 'Add response.locals clarification' },
  { label: 'axios/axios', repo: 'axios/axios', pr: 5300, desc: 'Fix: maxBodyLength handling' },
  { label: 'psf/requests', repo: 'psf/requests', pr: 6733, desc: 'Python requests: session handling fix' },
  { label: 'lodash/lodash', repo: 'lodash/lodash', pr: 4823, desc: 'Fix: cloneDeep edge cases' },
];

export default function AnalyzePage() {
  const router = useRouter();
  const [repoFullName, setRepoFullName] = useState('');
  const [prNumber, setPrNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'idle' | 'fetching' | 'analyzing' | 'done'>('idle');

  const parsePRUrl = (input: string) => {
    // Parse GitHub PR URL like https://github.com/owner/repo/pull/123
    const urlMatch = input.match(/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)/);
    if (urlMatch) {
      return { repo: urlMatch[1], pr: urlMatch[2] };
    }
    return null;
  };

  const handleUrlInput = (val: string) => {
    setRepoFullName(val);
    const parsed = parsePRUrl(val);
    if (parsed) {
      setRepoFullName(parsed.repo);
      setPrNumber(parsed.pr);
    }
  };

  const handleAnalyze = async () => {
    if (!repoFullName.trim() || !prNumber.trim()) {
      setError('Please provide both the repository and PR number.');
      return;
    }
    if (!repoFullName.includes('/')) {
      setError('Repository must be in format: owner/repo (e.g. axios/axios)');
      return;
    }

    setError('');
    setLoading(true);
    setStep('fetching');

    try {
      await new Promise((r) => setTimeout(r, 800)); // brief visual delay
      setStep('analyzing');

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoFullName: repoFullName.trim(), prNumber: prNumber.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? `Server error ${res.status}`);
      }

      const { reviewId } = await res.json();
      setStep('done');
      setTimeout(() => router.push(`/reviews/${reviewId}`), 500);
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong');
      setLoading(false);
      setStep('idle');
    }
  };

  const selectSample = (r: typeof POPULAR_REPOS[0]) => {
    setRepoFullName(r.repo);
    setPrNumber(String(r.pr));
    setError('');
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <h1>Analyze Public PR</h1>
          <p>Paste a GitHub PR URL or enter a repo + number to start an AI review</p>
        </div>
        <div className="topbar-right">
          <Link href="/reviews" className="btn btn-ghost btn-sm">← All Reviews</Link>
        </div>
      </div>

      <div className="page-content fade-in" style={{ maxWidth: 720 }}>
        <div className="hero-glow" />

        {/* Info Banner */}
        <div className="alert alert-info" style={{ marginBottom: 24 }}>
          🌐 Works with <strong>any public GitHub repository</strong>. No GitHub token required for public repos. The AI engine will fetch the real diff and analyze it live.
        </div>

        {/* Main Form */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <div className="card-title">🔗 Enter PR Details</div>
          </div>

          {/* URL shortcut */}
          <div className="input-group">
            <label className="input-label">GitHub PR URL (auto-fills fields below)</label>
            <input
              className="input"
              placeholder="https://github.com/owner/repo/pull/123"
              onChange={(e) => handleUrlInput(e.target.value)}
              disabled={loading}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0 12px' }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>or enter manually</span>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">Repository (owner/repo)</label>
              <input
                className="input"
                placeholder="axios/axios"
                value={repoFullName}
                onChange={(e) => setRepoFullName(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">PR Number</label>
              <input
                className="input"
                placeholder="1234"
                value={prNumber}
                onChange={(e) => setPrNumber(e.target.value.replace(/\D/g, ''))}
                disabled={loading}
                style={{ width: 120 }}
              />
            </div>
          </div>

          {error && (
            <div className="alert alert-warning" style={{ marginTop: 14 }}>
              ⚠️ {error}
            </div>
          )}

          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 16, padding: '12px', fontSize: 15, justifyContent: 'center' }}
            onClick={handleAnalyze}
            disabled={loading}
          >
            {step === 'idle' && '🤖 Analyze with AI'}
            {step === 'fetching' && <><span className="spinner" style={{ width: 16, height: 16 }} /> Fetching PR from GitHub…</>}
            {step === 'analyzing' && <><span className="spinner" style={{ width: 16, height: 16 }} /> AI is analyzing the diff…</>}
            {step === 'done' && '✅ Done! Redirecting…'}
          </button>
        </div>

        {/* How it works */}
        {!loading && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 28 }}>
            {[
              { step: '1', icon: '🔗', label: 'Enter PR URL', desc: 'Paste any public GitHub PR link' },
              { step: '2', icon: '📄', label: 'Fetch Diff', desc: 'GitHub API returns the real file changes' },
              { step: '3', icon: '🤖', label: 'AI Analysis', desc: 'Gemini scans for bugs, security, performance' },
              { step: '4', icon: '💬', label: 'View Results', desc: 'Inline comments grouped by file and severity' },
            ].map((s) => (
              <div key={s.step} className="card" style={{ padding: '16px 14px', textAlign: 'center' }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Step {s.step}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.desc}</div>
              </div>
            ))}
          </div>
        )}

        {/* Sample PRs */}
        {!loading && (
          <div>
            <div className="section-title" style={{ marginBottom: 12 }}>⚡ Try a Sample Public PR</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { repo: 'expressjs/express', pr: '3870', desc: 'Add response.locals clarification', lang: 'JavaScript', langCls: 'lang-javascript' },
                { repo: 'axios/axios', pr: '5300', desc: 'Fix: maxBodyLength handling', lang: 'TypeScript', langCls: 'lang-typescript' },
                { repo: 'psf/requests', pr: '6733', desc: 'Python requests: session handling fix', lang: 'Python', langCls: 'lang-python' },
              ].map((sample) => (
                <button
                  key={`${sample.repo}-${sample.pr}`}
                  className="card"
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'pointer',
                    padding: '14px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    border: (repoFullName === sample.repo && prNumber === sample.pr)
                      ? '1px solid var(--accent-blue)'
                      : '1px solid var(--border)',
                  }}
                  onClick={() => { setRepoFullName(sample.repo); setPrNumber(sample.pr); setError(''); }}
                >
                  <span className={`lang-dot ${sample.langCls}`} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {sample.repo} <span style={{ color: 'var(--text-muted)' }}>#{sample.pr}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{sample.desc}</div>
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-elevated)', padding: '3px 8px', borderRadius: 6 }}>{sample.lang}</span>
                  {(repoFullName === sample.repo && prNumber === sample.pr) && (
                    <span style={{ color: 'var(--accent-blue)', fontSize: 12, fontWeight: 600 }}>Selected ✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
