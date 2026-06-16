import type { PullRequestReview, Repository } from '@/types';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

// Persistent JSON-file storage — survives across route module reloads
// Stored in project root .data/ (add to .gitignore) — use a real DB in production
const DATA_DIR = join(process.cwd(), '.data');

function ensureDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON<T>(file: string, fallback: T): T {
  ensureDir();
  const path = join(DATA_DIR, file);
  if (!existsSync(path)) return fallback;
  try { return JSON.parse(readFileSync(path, 'utf-8')); }
  catch { return fallback; }
}

function writeJSON(file: string, data: unknown) {
  ensureDir();
  writeFileSync(join(DATA_DIR, file), JSON.stringify(data, null, 2), 'utf-8');
}

function seedIfEmpty() {
  const reviews = readJSON<PullRequestReview[]>('reviews.json', []);
  if (reviews.length > 0) return; // already seeded

  const demoRepos: Repository[] = [
    {
      id: 'repo-1',
      fullName: 'acme/frontend-app',
      description: 'Main React frontend application',
      language: 'TypeScript',
      private: false,
      defaultBranch: 'main',
      connected: true,
      lastReviewAt: new Date(Date.now() - 3600000).toISOString(),
      totalReviews: 24,
    },
    {
      id: 'repo-2',
      fullName: 'acme/api-service',
      description: 'Node.js REST API backend',
      language: 'JavaScript',
      private: true,
      defaultBranch: 'main',
      connected: true,
      lastReviewAt: new Date(Date.now() - 86400000).toISOString(),
      totalReviews: 18,
    },
    {
      id: 'repo-3',
      fullName: 'acme/data-pipeline',
      description: 'Python ETL data pipeline',
      language: 'Python',
      private: true,
      defaultBranch: 'develop',
      connected: false,
      totalReviews: 0,
    },
  ];

  const demoReviews: PullRequestReview[] = [
    {
      id: 'review-1',
      repoFullName: 'acme/frontend-app',
      prNumber: 142,
      prTitle: 'feat: Add user authentication flow',
      prUrl: 'https://github.com/acme/frontend-app/pull/142',
      prAuthor: 'john_doe',
      prAuthorAvatar: 'https://avatars.githubusercontent.com/u/1?v=4',
      baseBranch: 'main',
      headBranch: 'feature/auth-flow',
      status: 'completed',
      summary:
        'This PR introduces the authentication flow. The AI review found 2 critical security issues related to token storage and XSS, 3 warnings about error handling, and 5 style suggestions.',
      comments: [
        {
          id: 'c1',
          file: 'src/auth/tokenManager.ts',
          line: 23,
          category: 'security',
          severity: 'critical',
          title: 'Insecure Token Storage',
          body: 'Storing JWT tokens in localStorage is vulnerable to XSS attacks. An attacker injecting malicious scripts can steal tokens. Consider using HttpOnly cookies instead.',
          suggestion: '// Use cookie-based storage via your backend auth endpoint\n// Set-Cookie: token=...; HttpOnly; Secure; SameSite=Strict',
        },
        {
          id: 'c2',
          file: 'src/auth/loginForm.tsx',
          line: 45,
          category: 'security',
          severity: 'critical',
          title: 'Missing CSRF Protection',
          body: 'The login form does not include CSRF token validation. This leaves the endpoint vulnerable to Cross-Site Request Forgery attacks.',
          suggestion: "import { useCsrfToken } from '@/hooks/useCsrfToken';\n// Add csrfToken to form submission",
        },
        {
          id: 'c3',
          file: 'src/auth/authService.ts',
          line: 67,
          category: 'bug',
          severity: 'warning',
          title: 'Unhandled Promise Rejection',
          body: 'The refreshToken() call is not wrapped in a try-catch. A network failure here will result in an unhandled promise rejection, potentially crashing the auth state.',
        },
        {
          id: 'c4',
          file: 'src/components/ProtectedRoute.tsx',
          line: 12,
          category: 'performance',
          severity: 'warning',
          title: 'Redundant Re-renders',
          body: 'The auth check in this component runs on every render. Memoize the isAuthenticated selector or use useMemo to prevent unnecessary re-renders.',
        },
        {
          id: 'c5',
          file: 'src/auth/loginForm.tsx',
          line: 88,
          category: 'style',
          severity: 'suggestion',
          title: 'Inconsistent Error Handling Pattern',
          body: 'Other forms in this codebase use a centralized useFormError hook. Consider aligning this component with that pattern for consistency.',
        },
      ],
      stats: { critical: 2, warnings: 3, suggestions: 5, filesReviewed: 8, linesAnalyzed: 342 },
      createdAt: new Date(Date.now() - 7200000).toISOString(),
      completedAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'review-2',
      repoFullName: 'acme/api-service',
      prNumber: 89,
      prTitle: 'fix: Optimize database query performance',
      prUrl: 'https://github.com/acme/api-service/pull/89',
      prAuthor: 'jane_smith',
      prAuthorAvatar: 'https://avatars.githubusercontent.com/u/2?v=4',
      baseBranch: 'main',
      headBranch: 'fix/db-performance',
      status: 'completed',
      summary:
        'Database optimizations look generally sound. One N+1 query issue detected in the user relation loader, and a missing index was identified.',
      comments: [
        {
          id: 'c6',
          file: 'src/services/userService.js',
          line: 34,
          category: 'performance',
          severity: 'critical',
          title: 'N+1 Query Problem',
          body: 'This loop executes a separate DB query for each user record. With 1000 users, this is 1001 queries. Use a JOIN or a batch fetch (WHERE id IN (...)) instead.',
        },
        {
          id: 'c7',
          file: 'migrations/20240315_add_orders_table.sql',
          line: 8,
          category: 'performance',
          severity: 'warning',
          title: 'Missing Index on Foreign Key',
          body: 'The user_id column in the orders table has no index. Queries filtering or joining on user_id will result in full table scans.',
          suggestion: 'CREATE INDEX idx_orders_user_id ON orders(user_id);',
        },
      ],
      stats: { critical: 1, warnings: 1, suggestions: 2, filesReviewed: 5, linesAnalyzed: 198 },
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      completedAt: new Date(Date.now() - 82800000).toISOString(),
    },
    {
      id: 'review-3',
      repoFullName: 'acme/frontend-app',
      prNumber: 143,
      prTitle: 'chore: Update dependencies to latest versions',
      prUrl: 'https://github.com/acme/frontend-app/pull/143',
      prAuthor: 'bob_builder',
      prAuthorAvatar: 'https://avatars.githubusercontent.com/u/3?v=4',
      baseBranch: 'main',
      headBranch: 'chore/update-deps',
      status: 'completed',
      summary: 'Dependency updates reviewed. No breaking changes detected. Minor deprecation warning found.',
      comments: [
        {
          id: 'c8',
          file: 'package.json',
          line: 12,
          category: 'best-practice',
          severity: 'suggestion',
          title: 'Pinned Dependency Versions',
          body: 'Several dependencies use caret (^) ranges which allow minor version drift. For reproducible builds, consider pinning exact versions and using a lockfile-only install policy.',
        },
      ],
      stats: { critical: 0, warnings: 0, suggestions: 1, filesReviewed: 3, linesAnalyzed: 45 },
      createdAt: new Date(Date.now() - 900000).toISOString(),
      completedAt: new Date(Date.now() - 600000).toISOString(),
    },
  ];

  writeJSON('repos.json', demoRepos);
  writeJSON('reviews.json', demoReviews);
}

seedIfEmpty();

export const storage = {
  getReviews: (): PullRequestReview[] => {
    const reviews = readJSON<PullRequestReview[]>('reviews.json', []);
    return reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getReview: (id: string): PullRequestReview | undefined => {
    const reviews = readJSON<PullRequestReview[]>('reviews.json', []);
    return reviews.find((r) => r.id === id);
  },

  saveReview: (review: PullRequestReview): void => {
    const reviews = readJSON<PullRequestReview[]>('reviews.json', []);
    const idx = reviews.findIndex((r) => r.id === review.id);
    if (idx >= 0) reviews[idx] = review;
    else reviews.push(review);
    writeJSON('reviews.json', reviews);
  },

  updateReview: (id: string, updates: Partial<PullRequestReview>): PullRequestReview | null => {
    const reviews = readJSON<PullRequestReview[]>('reviews.json', []);
    const idx = reviews.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    reviews[idx] = { ...reviews[idx], ...updates };
    writeJSON('reviews.json', reviews);
    return reviews[idx];
  },

  getRepos: (): Repository[] => readJSON<Repository[]>('repos.json', []),

  getRepo: (id: string): Repository | undefined => {
    const repos = readJSON<Repository[]>('repos.json', []);
    return repos.find((r) => r.id === id);
  },

  saveRepo: (repo: Repository): void => {
    const repos = readJSON<Repository[]>('repos.json', []);
    const idx = repos.findIndex((r) => r.id === repo.id);
    if (idx >= 0) repos[idx] = repo;
    else repos.push(repo);
    writeJSON('repos.json', repos);
  },

  updateRepo: (id: string, updates: Partial<Repository>): Repository | null => {
    const repos = readJSON<Repository[]>('repos.json', []);
    const idx = repos.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    repos[idx] = { ...repos[idx], ...updates };
    writeJSON('repos.json', repos);
    return repos[idx];
  },

  getDashboardStats: () => {
    const reviews = readJSON<PullRequestReview[]>('reviews.json', []);
    const repos = readJSON<Repository[]>('repos.json', []);
    const completed = reviews.filter((r) => r.status === 'completed');
    const totalCritical = completed.reduce((s, r) => s + r.stats.critical, 0);
    const totalWarnings = completed.reduce((s, r) => s + r.stats.warnings, 0);
    return {
      totalReviews: reviews.length,
      openIssues: totalCritical + totalWarnings,
      criticalIssues: totalCritical,
      connectedRepos: repos.filter((r) => r.connected).length,
      avgReviewTime: 4.2,
      issuesFixed: 38,
    };
  },
};
