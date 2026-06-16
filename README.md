# Code Review Copilot

An AI-assisted code review dashboard built with Next.js, TypeScript, GitHub integration, and Gemini-powered analysis. The app is designed to connect repositories, inspect pull request diffs, run automated review logic, and present actionable feedback in a clean dashboard.

## Features

- Connect GitHub repositories
- Analyze pull requests and changed files
- AI-assisted review comments and summaries
- Review history pages and detail views
- Settings page for local configuration
- Local storage-backed development flow

## Tech Stack

- Next.js App Router
- React and TypeScript
- Octokit and GitHub APIs
- Google Gemini API
- Custom diff parsing and review pipeline

## Run Locally

```bash
npm install
npm run dev
```

## Environment Variables

Create `.env.local` locally for your own keys. Keep it private and never commit it.

Expected keys include:

- `GEMINI_API_KEY`
- GitHub credentials or tokens used by your local setup

## Notes

- `.env.local` is intentionally ignored.
- Add screenshots and a short demo section to make the repo stronger on GitHub.
