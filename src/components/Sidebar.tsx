'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const [analyzingCount, setAnalyzingCount] = useState(0);

  useEffect(() => {
    const fetchCount = () => {
      fetch('/api/reviews')
        .then((r) => r.json())
        .then((reviews: Array<{ status: string }>) => {
          if (Array.isArray(reviews)) {
            setAnalyzingCount(reviews.filter((r) => r.status === 'analyzing').length);
          }
        })
        .catch(() => {});
    };
    fetchCount();
    const interval = setInterval(fetchCount, 5000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { href: '/', icon: '⚡', label: 'Dashboard' },
    { href: '/analyze', icon: '🧪', label: 'Analyze PR' },
    { href: '/reviews', icon: '🔍', label: 'Reviews', badge: analyzingCount > 0 ? String(analyzingCount) : undefined },
    { href: '/repositories', icon: '📁', label: 'Repositories' },
    { href: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">🤖</div>
        <div>
          <div className="logo-text">CodePilot AI</div>
          <div className="logo-sub">Code Review</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">Navigation</div>
        {navItems.map((item) => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={`nav-item ${isActive ? 'active' : ''}`}>
              <span>{item.icon}</span>
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </Link>
          );
        })}

        <div className="nav-section-title" style={{ marginTop: 16 }}>Integrations</div>
        <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="nav-item">
          <span>🔑</span>
          <span>GitHub Token</span>
        </a>
        <a href="/api/webhooks/github" className="nav-item">
          <span>🔗</span>
          <span>Webhook URL</span>
        </a>
      </nav>

      <div className="sidebar-footer">
        <div className="status-badge">
          <div className="status-dot" />
          AI Engine Online
        </div>
      </div>
    </aside>
  );
}
