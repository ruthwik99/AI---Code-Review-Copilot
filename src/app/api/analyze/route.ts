import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { analyzeWithAI } from '@/lib/ai-reviewer';
import type { PullRequestReview, FileDiff } from '@/types';

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Fetch PR files using GitHub public API (no auth needed for public repos)
async function fetchPublicPRFiles(owner: string, repo: string, prNumber: number): Promise<FileDiff[]> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'CodePilot-AI/1.0',
  };
  if (token && token !== 'your_github_pat_here') {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/files?per_page=30`,
    { headers }
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${err.slice(0, 200)}`);
  }

  const data = await res.json();
  return data.map((f: any) => ({
    filename: f.filename,
    status: f.status,
    additions: f.additions,
    deletions: f.deletions,
    patch: f.patch,
    previousFilename: f.previous_filename,
  }));
}

// Fetch PR metadata using GitHub public API
async function fetchPublicPRMeta(owner: string, repo: string, prNumber: number) {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'CodePilot-AI/1.0',
  };
  if (token && token !== 'your_github_pat_here') {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
    { headers }
  );

  if (!res.ok) throw new Error(`GitHub API error ${res.status}`);
  const data = await res.json();
  return {
    title: data.title as string,
    url: data.html_url as string,
    author: data.user?.login ?? 'unknown',
    authorAvatar: data.user?.avatar_url as string | undefined,
    baseBranch: data.base?.ref as string,
    headBranch: data.head?.ref as string,
    body: (data.body ?? '') as string,
  };
}

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { repoFullName, prNumber } = body;

  if (!repoFullName || !prNumber) {
    return NextResponse.json({ error: 'Missing required fields: repoFullName, prNumber' }, { status: 400 });
  }

  const prNum = parseInt(String(prNumber), 10);
  if (isNaN(prNum)) {
    return NextResponse.json({ error: 'prNumber must be a number' }, { status: 400 });
  }

  const parts = repoFullName.split('/');
  if (parts.length !== 2) {
    return NextResponse.json({ error: 'repoFullName must be in format owner/repo' }, { status: 400 });
  }

  const [owner, repo] = parts;
  const reviewId = genId();

  // Save initial 'analyzing' state immediately
  const initialReview: PullRequestReview = {
    id: reviewId,
    repoFullName,
    prNumber: prNum,
    prTitle: body.prTitle ?? `PR #${prNum}`,
    prUrl: `https://github.com/${repoFullName}/pull/${prNum}`,
    prAuthor: body.prAuthor ?? 'unknown',
    prAuthorAvatar: body.prAuthorAvatar,
    baseBranch: body.baseBranch ?? 'main',
    headBranch: body.headBranch ?? 'feature-branch',
    status: 'analyzing',
    comments: [],
    summary: '',
    stats: { critical: 0, warnings: 0, suggestions: 0, filesReviewed: 0, linesAnalyzed: 0 },
    createdAt: new Date().toISOString(),
  };

  storage.saveReview(initialReview);

  // Fire-and-forget async analysis
  (async () => {
    try {
      // If no metadata was passed, fetch it from GitHub
      let prTitle = body.prTitle;
      let prAuthor = body.prAuthor;
      let prAuthorAvatar = body.prAuthorAvatar;
      let baseBranch = body.baseBranch;
      let headBranch = body.headBranch;
      let prBody = body.prBody ?? '';

      if (!prTitle) {
        try {
          const meta = await fetchPublicPRMeta(owner, repo, prNum);
          prTitle = meta.title;
          prAuthor = meta.author;
          prAuthorAvatar = meta.authorAvatar;
          baseBranch = meta.baseBranch;
          headBranch = meta.headBranch;
          prBody = meta.body;
          // Update review with real metadata
          storage.updateReview(reviewId, {
            prTitle,
            prUrl: meta.url,
            prAuthor,
            prAuthorAvatar,
            baseBranch,
            headBranch,
          });
        } catch (e) {
          console.error('Unable to fetch PR metadata:', e);
        }
      }

      // Fetch real diff from GitHub
      const files = await fetchPublicPRFiles(owner, repo, prNum);

      if (files.length === 0) {
        storage.updateReview(reviewId, {
          status: 'completed',
          summary: 'No code changes were found in this PR (it may only contain binary files or be empty).',
          stats: { critical: 0, warnings: 0, suggestions: 0, filesReviewed: 0, linesAnalyzed: 0 },
          completedAt: new Date().toISOString(),
        });
        return;
      }

      // Run AI analysis
      const comments = await analyzeWithAI(files, prTitle ?? `PR #${prNum}`, prBody);

      const critical = comments.filter((c) => c.severity === 'critical').length;
      const warnings = comments.filter((c) => c.severity === 'warning').length;
      const suggestions = comments.filter((c) => c.severity === 'suggestion').length;
      const linesAnalyzed = files.reduce((s, f) => s + (f.additions ?? 0), 0);

      const summary = `Analyzed **${files.length} files** with **${linesAnalyzed} lines added** from the public GitHub PR \`${repoFullName}#${prNum}\`.\n\nThe AI review found **${critical} critical issue${critical !== 1 ? 's' : ''}**, **${warnings} warning${warnings !== 1 ? 's' : ''}**, and **${suggestions} suggestion${suggestions !== 1 ? 's' : ''}**.${critical > 0 ? '\n\n⚠️ Critical issues found — should be addressed before merging.' : '\n\n✅ No critical issues detected.'}`;

      storage.updateReview(reviewId, {
        status: 'completed',
        comments,
        summary,
        prTitle: prTitle ?? `PR #${prNum}`,
        prAuthor: prAuthor ?? 'unknown',
        prAuthorAvatar,
        baseBranch: baseBranch ?? 'main',
        headBranch: headBranch ?? 'feature-branch',
        stats: { critical, warnings, suggestions, filesReviewed: files.length, linesAnalyzed },
        completedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error('Analysis failed:', err);
      storage.updateReview(reviewId, {
        status: 'failed',
        error: String(err?.message ?? err),
      });
    }
  })();

  return NextResponse.json({ reviewId, message: 'Analysis started' });
}
