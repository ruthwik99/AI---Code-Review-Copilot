'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PullRequestReview } from '@/types';

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

type FilterStatus = 'all' | 'completed' | 'analyzing' | 'failed';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<PullRequestReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/reviews')
      .then((r) => r.json())
      .then((data) => { setReviews(data); setLoading(false); });
  }, []);

  // Auto-refresh analyzing reviews
  useEffect(() => {
    const hasAnalyzing = reviews.some((r) => r.status === 'analyzing');
    if (!hasAnalyzing) return;
    const interval = setInterval(async () => {
      const data = await fetch('/api/reviews').then((r) => r.json());
      setReviews(data);
    }, 4000);
    return () => clearInterval(interval);
  }, [reviews]);

  const filtered = reviews.filter((r) => {
    const matchesStatus = filter === 'all' || r.status === filter;
    const matchesSearch =
      !search ||
      r.prTitle.toLowerCase().includes(search.toLowerCase()) ||
      r.repoFullName.toLowerCase().includes(search.toLowerCase()) ||
      r.prAuthor.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const counts = {
    all: reviews.length,
    completed: reviews.filter((r) => r.status === 'completed').length,
    analyzing: reviews.filter((r) => r.status === 'analyzing').length,
    failed: reviews.filter((r) => r.status === 'failed').length,
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <h1>PR Reviews</h1>
          <p>All AI-analyzed pull requests</p>
        </div>
        <div className="topbar-right">
          <input
            className="input"
            style={{ width: 240 }}
            placeholder="🔍  Search reviews…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Filters */}
        <div className="tabs" style={{ marginBottom: 20 }}>
          {(['all', 'completed', 'analyzing', 'failed'] as FilterStatus[]).map((f) => (
            <button
              key={f}
              className={`tab ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}{' '}
              <span style={{ opacity: 0.6, fontSize: 11, marginLeft: 4 }}>({counts[f]})</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12 }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <div className="empty-title">No reviews found</div>
            <div className="empty-sub">
              {search ? 'Try a different search term.' : 'Connect a GitHub repo and open a PR to get started.'}
            </div>
          </div>
        ) : (
          <div className="reviews-list">
            {filtered.map((r) => (
              <Link key={r.id} href={`/reviews/${r.id}`} className={`review-row status-${r.status}`}>
                {r.prAuthorAvatar ? (
                  <img src={r.prAuthorAvatar} alt={r.prAuthor} className="review-avatar" />
                ) : (
                  <div className="review-avatar-fallback">{r.prAuthor[0]?.toUpperCase()}</div>
                )}

                <div className="review-info">
                  <div className="review-title">
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>#{r.prNumber}</span>{' '}
                    {r.prTitle}
                  </div>
                  <div className="review-meta">
                    <span className="review-meta-item">📁 {r.repoFullName}</span>
                    <span className="review-meta-item">👤 {r.prAuthor}</span>
                    <span className="review-meta-item">
                      🌿 {r.headBranch} → {r.baseBranch}
                    </span>
                    <span className="review-meta-item">🕐 {timeAgo(r.createdAt)}</span>
                    {r.status === 'analyzing' && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--accent-blue)' }}>
                        <span className="spinner" style={{ width: 10, height: 10, borderWidth: 1.5 }} />
                        Analyzing…
                      </span>
                    )}
                    {r.status === 'failed' && (
                      <span style={{ color: 'var(--critical)', fontSize: 12 }}>❌ Failed</span>
                    )}
                  </div>
                </div>

                {r.status === 'completed' && (
                  <div className="review-severity-summary">
                    <span
                      className="severity-chip sev-critical"
                      title="Critical issues"
                      style={{ opacity: r.stats.critical === 0 ? 0.4 : 1 }}
                    >
                      🔴 {r.stats.critical}
                    </span>
                    <span
                      className="severity-chip sev-warning"
                      title="Warnings"
                      style={{ opacity: r.stats.warnings === 0 ? 0.4 : 1 }}
                    >
                      ⚠️ {r.stats.warnings}
                    </span>
                    <span
                      className="severity-chip sev-suggestion"
                      title="Suggestions"
                      style={{ opacity: r.stats.suggestions === 0 ? 0.4 : 1 }}
                    >
                      💡 {r.stats.suggestions}
                    </span>
                    <span
                      style={{
                        fontSize: 11, color: 'var(--text-muted)',
                        borderLeft: '1px solid var(--border)',
                        paddingLeft: 8, marginLeft: 2,
                      }}
                    >
                      {r.stats.filesReviewed} files
                    </span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
