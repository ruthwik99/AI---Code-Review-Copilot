import { GoogleGenerativeAI } from '@google/generative-ai';
import type { ReviewComment, ReviewCategory, ReviewSeverity, FileDiff } from '@/types';
import { chunkDiffs, formatDiffForPrompt } from './diff-parser';

function uuid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const SYSTEM_PROMPT = `You are an expert AI code reviewer with deep knowledge of security, performance, software architecture, and coding best practices. Your task is to analyze the provided git diff and identify real, actionable issues.

For each issue found, output a JSON array with objects having exactly these fields:
- "file": string (filename)
- "line": number (the specific line number in the NEW file where the issue occurs)
- "category": one of ["security", "bug", "performance", "style", "architecture", "best-practice"]
- "severity": one of ["critical", "warning", "suggestion"]
- "title": string (short, specific, 5-8 words)
- "body": string (clear explanation of the problem and why it matters, 2-4 sentences)
- "suggestion": string | null (optional code snippet or fix recommendation)

Rules:
1. Only report REAL issues — avoid false positives.
2. Lines must be actual changed (+) lines from the diff.
3. Be specific: cite variable names, function names, or patterns from the code.
4. Prioritize: security vulnerabilities > bugs > performance > style.
5. Keep the JSON valid — no trailing commas, no comments.
6. Return ONLY the JSON array, no other text.`;

export async function analyzeWithAI(
  diffs: FileDiff[],
  prTitle: string,
  prDescription?: string
): Promise<ReviewComment[]> {
  const apiKey = process.env.GEMINI_API_KEY;

  // If no API key, return mock results for demo purposes
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return generateMockComments(diffs);
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

  const chunks = chunkDiffs(diffs);
  const allComments: ReviewComment[] = [];

  for (const chunk of chunks) {
    const diffText = formatDiffForPrompt(chunk);
    const prompt = `${SYSTEM_PROMPT}\n\nPR Title: "${prTitle}"\n${prDescription ? `PR Description: "${prDescription}"\n` : ''}\n## Code Diff\n${diffText}`;

    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) continue;

      const parsed = JSON.parse(jsonMatch[0]) as Array<{
        file: string;
        line: number;
        category: ReviewCategory;
        severity: ReviewSeverity;
        title: string;
        body: string;
        suggestion?: string;
      }>;

      const comments: ReviewComment[] = parsed.map((c) => ({
        id: uuid(),
        file: c.file,
        line: c.line,
        category: c.category,
        severity: c.severity,
        title: c.title,
        body: c.body,
        suggestion: c.suggestion ?? undefined,
      }));

      allComments.push(...comments);
    } catch (err) {
      console.error('AI analysis chunk failed:', err);
    }
  }

  return allComments;
}

function generateMockComments(diffs: FileDiff[]): ReviewComment[] {
  if (diffs.length === 0) return [];
  const file = diffs[0].filename;
  return [
    {
      id: uuid(),
      file,
      line: 10,
      category: 'security',
      severity: 'critical',
      title: 'Potential SQL Injection Vulnerability',
      body: 'User-controlled input is directly interpolated into the query string without parameterization. An attacker could craft malicious input to manipulate the database query.',
      suggestion: "db.query('SELECT * FROM users WHERE id = ?', [userId])",
    },
    {
      id: uuid(),
      file,
      line: 25,
      category: 'bug',
      severity: 'warning',
      title: 'Null Reference Dereference Risk',
      body: 'The variable may be `null` or `undefined` at this point. Accessing a property on it without a null check will throw a TypeError at runtime.',
      suggestion: 'const value = obj?.property ?? defaultValue;',
    },
    {
      id: uuid(),
      file,
      line: 40,
      category: 'performance',
      severity: 'suggestion',
      title: 'Avoid Repeated Array Iterations',
      body: 'Multiple `.filter()` and `.map()` calls on the same array create unnecessary intermediate arrays. Combine these operations into a single `.reduce()` for better performance.',
    },
  ];
}
