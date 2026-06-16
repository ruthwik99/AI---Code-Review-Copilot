import { Octokit } from '@octokit/rest';
import type { FileDiff } from '@/types';

function getOctokit() {
  return new Octokit({ auth: process.env.GITHUB_TOKEN });
}

export async function getPRFiles(
  owner: string,
  repo: string,
  pullNumber: number
): Promise<FileDiff[]> {
  const octokit = getOctokit();
  const { data } = await octokit.pulls.listFiles({ owner, repo, pull_number: pullNumber });
  return data.map((f) => ({
    filename: f.filename,
    status: f.status as FileDiff['status'],
    additions: f.additions,
    deletions: f.deletions,
    patch: f.patch,
    previousFilename: f.previous_filename,
  }));
}

export async function getPRDetails(owner: string, repo: string, pullNumber: number) {
  const octokit = getOctokit();
  const { data } = await octokit.pulls.get({ owner, repo, pull_number: pullNumber });
  return {
    title: data.title,
    url: data.html_url,
    author: data.user?.login ?? 'unknown',
    authorAvatar: data.user?.avatar_url,
    baseBranch: data.base.ref,
    headBranch: data.head.ref,
  };
}

export async function postReviewComment(
  owner: string,
  repo: string,
  pullNumber: number,
  commitId: string,
  path: string,
  line: number,
  body: string
): Promise<number> {
  const octokit = getOctokit();
  const { data } = await octokit.pulls.createReviewComment({
    owner,
    repo,
    pull_number: pullNumber,
    commit_id: commitId,
    path,
    line,
    body,
    side: 'RIGHT',
  });
  return data.id;
}

export async function postReviewSummary(
  owner: string,
  repo: string,
  pullNumber: number,
  body: string,
  event: 'COMMENT' | 'REQUEST_CHANGES' | 'APPROVE' = 'COMMENT'
) {
  const octokit = getOctokit();
  await octokit.pulls.createReview({ owner, repo, pull_number: pullNumber, body, event });
}

export async function getLatestCommitSha(
  owner: string,
  repo: string,
  pullNumber: number
): Promise<string> {
  const octokit = getOctokit();
  const { data } = await octokit.pulls.get({ owner, repo, pull_number: pullNumber });
  return data.head.sha;
}

export async function listUserRepos() {
  const octokit = getOctokit();
  const { data } = await octokit.repos.listForAuthenticatedUser({
    sort: 'updated',
    per_page: 50,
  });
  return data;
}
