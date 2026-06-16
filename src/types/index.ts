export type ReviewSeverity = 'critical' | 'warning' | 'info' | 'suggestion';
export type ReviewCategory = 'security' | 'bug' | 'performance' | 'style' | 'architecture' | 'best-practice';

export interface ReviewComment {
  id: string;
  file: string;
  line: number;
  side?: 'LEFT' | 'RIGHT';
  category: ReviewCategory;
  severity: ReviewSeverity;
  title: string;
  body: string;
  suggestion?: string;
  githubCommentId?: number;
}

export interface PullRequestReview {
  id: string;
  repoFullName: string;
  prNumber: number;
  prTitle: string;
  prUrl: string;
  prAuthor: string;
  prAuthorAvatar?: string;
  baseBranch: string;
  headBranch: string;
  status: 'pending' | 'analyzing' | 'completed' | 'failed';
  comments: ReviewComment[];
  summary: string;
  stats: {
    critical: number;
    warnings: number;
    suggestions: number;
    filesReviewed: number;
    linesAnalyzed: number;
  };
  createdAt: string;
  completedAt?: string;
  error?: string;
}

export interface Repository {
  id: string;
  fullName: string;
  description?: string;
  language?: string;
  private: boolean;
  defaultBranch: string;
  webhookId?: number;
  connected: boolean;
  lastReviewAt?: string;
  totalReviews: number;
}

export interface DashboardStats {
  totalReviews: number;
  openIssues: number;
  criticalIssues: number;
  connectedRepos: number;
  avgReviewTime: number;
  issuesFixed: number;
}

export interface FileDiff {
  filename: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  additions: number;
  deletions: number;
  patch?: string;
  previousFilename?: string;
}
