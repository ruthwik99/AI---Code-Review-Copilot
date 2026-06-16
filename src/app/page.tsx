'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { DashboardStats, PullRequestReview } from '@/types';

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const statCards = (stats: DashboardStats) => [
  {
    icon: '🔍',
    iconBg: 'rgba(79,142,247,0.15)',
    value: stats.totalReviews,
    label: 'Total Reviews',
    trend: '+12%',
    trendUp: true,
  },
  {
    icon: '🔴',
    iconBg: 'rgba(248,113,113,0.15)',
    value: stats.criticalIssues,
    label: 'Critical Issues',
    trend: '-8%',
    trendUp: false,
  },
  {
    icon: '⚠️',
    iconBg: 'rgba(251,191,36,0.15)',
    value: stats.openIssues,
    label: 'Open Issues',
    trend: '+3%',
    trendUp: false,
  },
  {
    icon: '📁',
    iconBg: 'rgba(16,185,129,0.15)',
    value: stats.connectedRepos,
    label: 'Connected Repos',
    trend: '+1',
    trendUp: true,
  },
  {
    icon: '⚡',
    iconBg: 'rgba(168,85,247,0.15)',
    value: `${stats.avgReviewTime}m`,
    label: 'Avg Review Time',
    trend: '-22%',
    trendUp: true,
  },
  {
    icon: '✅',
    iconBg: 'rgba(52,211,153,0.15)',
    value: stats.issuesFixed,
    label: 'Issues Fixed',
    trend: '+18%',
    trendUp: true,
  },
];

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [reviews, setReviews] = useState<PullRequestReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/stats').then((r) => r.json()),
      fetch('/api/reviews').then((r) => r.json()),
    ]).then(([s, r]) => {
      setStats(s);
      setReviews(r.slice(0, 5));
      setLoading(false);
    });
  }, []);

  return (
    <>
      <div className="topbar">
        <div className="topbar-left">
          <h1>Dashboard</h1>
          <p>AI-powered code review insights at a glance</p>
        </div>
        <div className="topbar-right">
          <Link href="/reviews" className="btn btn-secondary btn-sm">View All Reviews</Link>
          <Link href="/repositories" className="btn btn-primary btn-sm">+ Connect Repo</Link>
        </div>
      </div>

      <div className="page-content fade-in">
        <div className="hero-glow" />

        {/* Stats Grid */}
        {loading ? (
          <div className="stats-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="stat-card">
                <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 10, marginBottom: 12 }} />
                <div className="skeleton" style={{ width: '60%', height: 28, marginBottom: 6 }} />
                <div className="skeleton" style={{ width: '80%', height: 14 }} />
              </div>
            ))}
          </div>
        ) : stats ? (
          <div className="stats-grid">
            {statCards(stats).map((s, i) => (
              <div key={i} className="stat-card fade-in" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="stat-icon" style={{ background: s.iconBg }}>{s.icon}</div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
                <div className={`stat-trend ${s.trendUp ? 'trend-up' : 'trend-down'}`}>
                  {s.trendUp ? '↑' : '↓'} {s.trend} this week
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="grid-2" style={{ gap: 24 }}>
          {/* Recent Reviews */}
          <div>
            <div className="section-header">
              <div className="section-title">🔍 Recent Reviews</div>
              <Link href="/reviews" className="btn btn-ghost btn-sm">View all →</Link>
            </div>

            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 76, borderRadius: 12 }} />
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📭</div>
                <div className="empty-title">No reviews yet</div>
                <div className="empty-sub">Connect a GitHub repo and open a PR to trigger your first AI review.</div>
              </div>
            ) : (
              <div className="reviews-list">
                {reviews.map((r) => (
                  <Link key={r.id} href={`/reviews/${r.id}`} className={`review-row status-${r.status}`}>
                    {r.prAuthorAvatar ? (
                      <img src={r.prAuthorAvatar} alt={r.prAuthor} className="review-avatar" />
                    ) : (
                      <div className="review-avatar-fallback">{r.prAuthor[0]?.toUpperCase()}</div>
                    )}
                    <div className="review-info">
                      <div className="review-title">
                        #{r.prNumber} {r.prTitle}
                      </div>
                      <div className="review-meta">
                        <span className="review-meta-item">📁 {r.repoFullName}</span>
                        <span className="review-meta-item">🕐 {timeAgo(r.createdAt)}</span>
                        {r.status === 'analyzing' && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--accent-blue)' }}>
                            <span className="spinner" style={{ width: 10, height: 10, borderWidth: 1.5 }} /> Analyzing…
                          </span>
                        )}
                      </div>
                    </div>
                    {r.status === 'completed' && (
                      <div className="review-severity-summary">
                        {r.stats.critical > 0 && (
                          <span className="severity-chip sev-critical">🔴 {r.stats.critical}</span>
                        )}
                        {r.stats.warnings > 0 && (
                          <span className="severity-chip sev-warning">⚠️ {r.stats.warnings}</span>
                        )}
                        {r.stats.suggestions > 0 && (
                          <span className="severity-chip sev-suggestion">💡 {r.stats.suggestions}</span>
                        )}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right column: AI Summary + Setup Guide */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* AI Engine Status */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">🤖 AI Engine Status</div>
                <span className="badge badge-success">Online</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[
                  { label: 'Gemini 1.5 Pro', value: 85, color: 'var(--accent-blue)' },
                  { label: 'Security Scanner', value: 100, color: 'var(--success)' },
                  { label: 'Bug Detector', value: 100, color: 'var(--success)' },
                  { label: 'Style Analyzer', value: 72, color: 'var(--warning)' },
                ].map((item) => (
                  <div key={item.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.label}</span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: item.color }}>{item.value}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${item.value}%`, background: item.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Setup */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">🚀 Quick Setup</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Add GitHub Token', done: false, href: '/settings' },
                  { label: 'Add Gemini API Key', done: false, href: '/settings' },
                  { label: 'Connect Repository', done: true, href: '/repositories' },
                  { label: 'Setup Webhook', done: false, href: '/settings' },
                ].map((step) => (
                  <Link key={step.label} href={step.href} style={{ textDecoration: 'none' }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      background: step.done ? 'var(--success-bg)' : 'var(--bg-elevated)',
                      border: `1px solid ${step.done ? 'rgba(52,211,153,0.2)' : 'var(--border)'}`,
                      transition: 'all 0.2s',
                    }}>
                      <span style={{ fontSize: 16 }}>{step.done ? '✅' : '⭕'}</span>
                      <span style={{ fontSize: 13, color: step.done ? 'var(--success)' : 'var(--text-secondary)' }}>
                        {step.label}
                      </span>
                      {!step.done && (
                        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--accent-blue)' }}>Setup →</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
