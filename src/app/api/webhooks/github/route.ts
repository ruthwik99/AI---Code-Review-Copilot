import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { storage } from '@/lib/storage';
import { getPRFiles, getPRDetails, postReviewSummary, getLatestCommitSha, postReviewComment } from '@/lib/github';
import { analyzeWithAI } from '@/lib/ai-reviewer';
import type { PullRequestReview } from '@/types';

function verifySignature(payload: string, signature: string, secret: string): boolean {
  const hmac = crypto.createHmac('sha256', secret);
  const digest = 'sha256=' + hmac.update(payload).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
  } catch {
    return false;
  }
}

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const secret = process.env.GITHUB_WEBHOOK_SECRET ?? '';
  const signature = req.headers.get('x-hub-signature-256') ?? '';

  if (secret && !verifySignature(payload, signature, secret)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = req.headers.get('x-github-event');
  const body = JSON.parse(payload);

  if (event !== 'pull_request') {
    return NextResponse.json({ message: 'Event ignored' });
  }

  const action = body.action;
  if (!['opened', 'synchronize', 'reopened'].includes(action)) {
    return NextResponse.json({ message: 'Action ignored' });
  }

  const prNumber = body.pull_request.number as number;
  const repoFullName = body.repository.full_name as string;
  const [owner, repo] = repoFullName.split('/');

  const reviewId = genId();

  // Save immediately as 'analyzing'
  const initialReview: PullRequestReview = {
    id: reviewId,
    repoFullName,
    prNumber,
    prTitle: body.pull_request.title,
    prUrl: body.pull_request.html_url,
    prAuthor: body.pull_request.user.login,
    prAuthorAvatar: body.pull_request.user.avatar_url,
    baseBranch: body.pull_request.base.ref,
    headBranch: body.pull_request.head.ref,
    status: 'analyzing',
    comments: [],
    summary: '',
    stats: { critical: 0, warnings: 0, suggestions: 0, filesReviewed: 0, linesAnalyzed: 0 },
    createdAt: new Date().toISOString(),
  };
  storage.saveReview(initialReview);

  // Run analysis asynchronously (fire and forget — respond to GitHub immediately)
  (async () => {
    try {
      const [files, commitSha] = await Promise.all([
        getPRFiles(owner, repo, prNumber),
        getLatestCommitSha(owner, repo, prNumber),
      ]);

      const comments = await analyzeWithAI(files, body.pull_request.title, body.pull_request.body ?? '');

      const critical = comments.filter((c) => c.severity === 'critical').length;
      const warnings = comments.filter((c) => c.severity === 'warning').length;
      const suggestions = comments.filter((c) => c.severity === 'suggestion').length;
      const linesAnalyzed = files.reduce((s, f) => s + f.additions, 0);

      const summary = `🤖 **AI Code Review Complete**\n\nAnalyzed **${files.length} files** (${linesAnalyzed} lines added).\n\n| Severity | Count |\n|---|---|\n| 🔴 Critical | ${critical} |\n| 🟡 Warning | ${warnings} |\n| 💡 Suggestion | ${suggestions} |\n\n${critical > 0 ? '⚠️ Critical issues found — please address before merging.' : '✅ No critical issues detected.'}`;

      // Post inline comments to GitHub
      if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN !== 'your_github_pat_here') {
        for (const comment of comments) {
          try {
            const ghId = await postReviewComment(owner, repo, prNumber, commitSha, comment.file, comment.line, `**[${comment.severity.toUpperCase()}] ${comment.title}**\n\n${comment.body}${comment.suggestion ? `\n\n**Suggested fix:**\n\`\`\`\n${comment.suggestion}\n\`\`\`` : ''}`);
            comment.githubCommentId = ghId;
          } catch { /* skip individual comment failures */ }
        }
        await postReviewSummary(owner, repo, prNumber, summary, critical > 0 ? 'REQUEST_CHANGES' : 'COMMENT');
      }

      storage.updateReview(reviewId, {
        status: 'completed',
        comments,
        summary,
        stats: { critical, warnings, suggestions, filesReviewed: files.length, linesAnalyzed },
        completedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Review failed:', err);
      storage.updateReview(reviewId, { status: 'failed', error: String(err) });
    }
  })();

  return NextResponse.json({ message: 'Review started', reviewId });
}
