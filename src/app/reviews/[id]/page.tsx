'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { PullRequestReview, ReviewComment } from '@/types';

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const severityIcon: Record<string, string> = {
  critical: '🔴',
  warning: '⚠️',
  suggestion: '💡',
  info: 'ℹ️',
};

const catLabel: Record<string, string> = {
  security: '🔒 Security',
  bug: '🐛 Bug',
  performance: '⚡ Performance',
  style: '🎨 Style',
  architecture: '🏛️ Architecture',
  'best-practice': '✨ Best Practice',
};

export default function ReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [review, setReview] = useState<PullRequestReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

  const fetchReview = async () => {
    const res = await fetch(`/api/reviews/${id}`);
    if (!res.ok) { setLoading(false); return; }
    const data: PullRequestReview = await res.json();
    if (!data || (data as any).error) { setLoading(false); return; }
    // Ensure arrays are always defined
    data.comments = data.comments ?? [];
    setReview(data);
    setLoading(false);
  };

  useEffect(() => { fetchReview(); }, [id]);

  // Poll if still analyzing
  useEffect(() => {
    if (!review || review.status !== 'analyzing') return;
    const interval = setInterval(fetchReview, 3000);
    return () => clearInterval(interval);
  }, [review?.status]);

  const toggleExpand = (cId: string) => {
    setExpandedComments((prev) => {
      const next = new Set(prev);
      if (next.has(cId)) next.delete(cId);
      else next.add(cId);
      return next;
    });
  };

  if (loading) {
    return (
      <>
        <div className="topbar">
          <div className="topbar-left">
            <h1>Loading Review…</h1>
          </div>
        </div>
        <div className="page-content">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 100, borderRadius: 12, marginBottom: 12 }} />
          ))}
        </div>
      </>
    );
  }

  if (!review) {
    return (
      <>
        <div className="topbar"><div className="topbar-left"><h1>Review Not Found</h1></div></div>
        <div className="page-content">
          <div className="empty-state">
            <div className="empty-icon">❌</div>
            <div className="empty-title">Review not found</div>
            <Link href="/reviews" className="btn btn-primary" style={{ marginTop: 16 }}>← Back to Reviews</Link>
          </div>
        </div>
      </>
    );
  }

  const filteredComments = (review.comments ?? []).filter(
    (c) => activeFilter === 'all' || c.severity === activeFilter || c.category === activeFilter
  );

  const groupedByFile: Record<string, ReviewComment[]> = {};
  filteredComments.forEach((c) => {
    if (!groupedByFile[c.file]) groupedByFile[c.file] = [];
    groupedByFile[c.file].push(c);
  });

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <h1 style={{ fontSize: 15 }}>
            <Link href="/reviews" style={{ color: 'var(--text-muted)' }}>Reviews</Link>
            <span style={{ color: 'var(--text-muted)', margin: '0 6px' }}>/</span>
            #{review.prNumber} {review.prTitle}
          </h1>
          <p>{review.repoFullName} · {review.prAuthor} · {timeAgo(review.createdAt)}</p>
        </div>
        <div className="topbar-right">
          <a href={review.prUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
            Open on GitHub ↗
          </a>
        </div>
      </div>

      <div className="page-content fade-in">
        {/* Status Banner */}
        {review.status === 'analyzing' && (
          <div className="alert alert-info" style={{ marginBottom: 20 }}>
            <div className="spinner" />
            <div>
              <strong>AI analysis in progress…</strong>
              <div style={{ fontSize: 12, marginTop: 2 }}>This page auto-refreshes. Results will appear shortly.</div>
            </div>
          </div>
        )}

        {review.status === 'failed' && (
          <div className="alert alert-warning" style={{ marginBottom: 20 }}>
            ❌ <strong>Analysis failed.</strong> {review.error ?? 'An unknown error occurred.'}
          </div>
        )}

        {/* Top Row: PR Info + Stats */}
        <div className="grid-2" style={{ marginBottom: 24 }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Pull Request Info</div>
              <span className={`badge badge-${review.status === 'completed' ? (review.stats.critical > 0 ? 'critical' : 'success') : review.status === 'analyzing' ? 'info' : 'warning'}`}>
                {review.status === 'completed' ? (review.stats.critical > 0 ? 'Changes Requested' : 'Approved') : review.status}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Repository', value: review.repoFullName },
                { label: 'Author', value: review.prAuthor },
                { label: 'Branch', value: `${review.headBranch} → ${review.baseBranch}` },
                { label: 'Created', value: new Date(review.createdAt).toLocaleString() },
                ...(review.completedAt ? [{ label: 'Completed', value: new Date(review.completedAt).toLocaleString() }] : []),
              ].map((row) => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500, maxWidth: '60%', textAlign: 'right', wordBreak: 'break-all' }}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="card">
            <div className="card-header"><div className="card-title">Review Statistics</div></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {[
                { icon: '🔴', label: 'Critical', value: review.stats.critical, cls: 'sev-critical' },
                { icon: '⚠️', label: 'Warnings', value: review.stats.warnings, cls: 'sev-warning' },
                { icon: '💡', label: 'Suggestions', value: review.stats.suggestions, cls: 'sev-suggestion' },
                { icon: '📄', label: 'Files', value: review.stats.filesReviewed, cls: '' },
                { icon: '📝', label: 'Lines', value: review.stats.linesAnalyzed, cls: '' },
                { icon: '💬', label: 'Comments', value: review.comments.length, cls: '' },
              ].map((s) => (
                <div key={s.label} style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border)',
                  display: 'flex', flexDirection: 'column', gap: 2,
                }}>
                  <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* AI Summary */}
        {review.summary && (
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div className="card-title">🤖 AI Summary</div>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {review.summary}
            </p>
          </div>
        )}

        {/* Review Comments */}
        {review.status === 'completed' && review.comments.length > 0 && (
          <>
            <div className="section-header">
              <div className="section-title">💬 Review Comments ({review.comments.length})</div>
              <div className="tabs" style={{ marginBottom: 0 }}>
                {['all', 'critical', 'warning', 'suggestion'].map((f) => (
                  <button
                    key={f}
                    className={`tab ${activeFilter === f ? 'active' : ''}`}
                    onClick={() => setActiveFilter(f)}
                  >
                    {severityIcon[f] ?? '🔘'} {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Grouped by file */}
            {Object.entries(groupedByFile).map(([file, comments]) => (
              <div key={file} style={{ marginBottom: 24 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 14px', borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                  marginBottom: 10, fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 12.5, color: 'var(--accent-cyan)',
                }}>
                  📄 {file}
                  <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: 11 }}>
                    {comments.length} issue{comments.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {comments.map((c) => {
                  const expanded = expandedComments.has(c.id);
                  return (
                    <div key={c.id} className="comment-card">
                      <div className="comment-header" onClick={() => toggleExpand(c.id)} style={{ cursor: 'pointer' }}>
                        <span>{severityIcon[c.severity]}</span>
                        <div className="comment-title">{c.title}</div>
                        <span className={`badge badge badge-${c.severity === 'critical' ? 'critical' : c.severity === 'warning' ? 'warning' : 'suggestion'}`}>
                          {c.severity}
                        </span>
                        <span className={`badge ${`cat-${c.category}`}`}>{catLabel[c.category] ?? c.category}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: 18, marginLeft: 4 }}>{expanded ? '▲' : '▼'}</span>
                      </div>

                      {expanded && (
                        <div className="fade-in-scale">
                          <div className="comment-body">{c.body}</div>
                          {c.suggestion && (
                            <div style={{ padding: '0 18px 14px' }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
                                💡 Suggested Fix
                              </div>
                              <pre className="code-block">{c.suggestion}</pre>
                            </div>
                          )}
                          <div className="comment-file">
                            📄 <span>{c.file}</span>
                            <span style={{ marginLeft: 6 }}>Line {c.line}</span>
                            {c.githubCommentId && (
                              <span style={{ marginLeft: 'auto', color: 'var(--success)' }}>✓ Posted to GitHub</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </>
        )}

        {review.status === 'completed' && review.comments.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <div className="empty-title">No issues found!</div>
            <div className="empty-sub">The AI review found no significant issues in this pull request. Great job!</div>
          </div>
        )}
      </div>
    </>
  );
}
