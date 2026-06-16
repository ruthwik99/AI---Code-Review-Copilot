'use client';
import { useEffect, useState } from 'react';
import type { Repository } from '@/types';

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const langClass: Record<string, string> = {
  TypeScript: 'lang-typescript',
  JavaScript: 'lang-javascript',
  Python: 'lang-python',
  Java: 'lang-java',
  Go: 'lang-go',
  Rust: 'lang-rust',
  Ruby: 'lang-ruby',
};

export default function RepositoriesPage() {
  const [repos, setRepos] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [repoInput, setRepoInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    fetch('/api/repos')
      .then((r) => r.json())
      .then((data) => { setRepos(data); setLoading(false); });
  }, []);

  const handleAddRepo = async () => {
    if (!repoInput.trim()) return;
    setAdding(true);
    await new Promise((r) => setTimeout(r, 1200));
    setAdding(false);
    setAdded(true);
    setTimeout(() => { setAdded(false); setShowAddModal(false); setRepoInput(''); }, 1500);
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <h1>Repositories</h1>
          <p>Manage connected GitHub repositories</p>
        </div>
        <div className="topbar-right">
          <button className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
            + Connect Repository
          </button>
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Summary bar */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 22, flexWrap: 'wrap' }}>
          {[
            { label: 'Total Repos', value: repos.length, icon: '📁' },
            { label: 'Connected', value: repos.filter((r) => r.connected).length, icon: '🔗' },
            { label: 'Total Reviews', value: repos.reduce((s, r) => s + r.totalReviews, 0), icon: '🔍' },
          ].map((s) => (
            <div key={s.label} className="card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 22 }}>{s.icon}</span>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="repos-grid">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 160, borderRadius: 14 }} />
            ))}
          </div>
        ) : (
          <div className="repos-grid">
            {repos.map((repo) => (
              <div key={repo.id} className="repo-card">
                {/* Connected indicator */}
                {repo.connected && (
                  <div style={{
                    position: 'absolute', top: 14, right: 14,
                    width: 8, height: 8, borderRadius: '50%',
                    background: 'var(--success)',
                    boxShadow: '0 0 8px var(--success)',
                  }} />
                )}

                <div className="repo-header">
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>
                      {repo.fullName.split('/')[0]} /
                    </div>
                    <div className="repo-name">{repo.fullName.split('/')[1]}</div>
                  </div>
                  <span className={`badge ${repo.private ? 'badge-warning' : 'badge-info'}`}>
                    {repo.private ? '🔒 Private' : '🌐 Public'}
                  </span>
                </div>

                <div className="repo-desc">
                  {repo.description ?? 'No description provided.'}
                </div>

                <div className="repo-footer">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                    {repo.language && (
                      <>
                        <span className={`lang-dot ${langClass[repo.language] ?? ''}`} />
                        {repo.language}
                      </>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                    🔍 {repo.totalReviews} reviews
                    {repo.lastReviewAt && <span>· {timeAgo(repo.lastReviewAt)}</span>}
                  </div>
                </div>

                <div className="divider" style={{ margin: '14px 0' }} />

                <div style={{ display: 'flex', gap: 8 }}>
                  {repo.connected ? (
                    <button className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                      ⚙️ Configure
                    </button>
                  ) : (
                    <button className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                      🔗 Connect
                    </button>
                  )}
                  {repo.connected && (
                    <button className="btn btn-ghost btn-sm">
                      ↗
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Add New card */}
            <div
              className="repo-card"
              onClick={() => setShowAddModal(true)}
              style={{
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', minHeight: 180,
                borderStyle: 'dashed',
              }}
            >
              <div style={{ fontSize: 32, marginBottom: 10, opacity: 0.4 }}>➕</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)' }}>Connect Repository</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Add a GitHub repository</div>
            </div>
          </div>
        )}
      </div>

      {/* Add Repo Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowAddModal(false)}>
          <div
            className="card fade-in-scale"
            style={{ width: 480, maxWidth: '90vw' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header">
              <div className="card-title">🔗 Connect Repository</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAddModal(false)}>✕</button>
            </div>

            <div className="alert alert-info" style={{ marginBottom: 16 }}>
              ℹ️ Make sure your GitHub token has <strong>repo</strong> scope access to this repository.
            </div>

            <div className="input-group">
              <label className="input-label">Repository (owner/name)</label>
              <input
                className="input"
                placeholder="e.g. octocat/Hello-World"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={handleAddRepo}
                disabled={adding || added}
              >
                {added ? '✅ Connected!' : adding ? (
                  <><span className="spinner" style={{ width: 14, height: 14 }} /> Connecting…</>
                ) : '🔗 Connect'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
