import type { FileDiff } from '@/types';

export function parsePatch(patch: string, filename: string): { line: number; content: string }[] {
  const lines: { line: number; content: string }[] = [];
  let currentLine = 0;

  for (const rawLine of patch.split('\n')) {
    const hunkMatch = rawLine.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      currentLine = parseInt(hunkMatch[1], 10) - 1;
      continue;
    }
    if (rawLine.startsWith('+')) {
      currentLine++;
      lines.push({ line: currentLine, content: rawLine.slice(1) });
    } else if (!rawLine.startsWith('-')) {
      currentLine++;
    }
  }
  return lines;
}

export function chunkDiffs(diffs: FileDiff[], maxChunkChars = 12000): FileDiff[][] {
  const chunks: FileDiff[][] = [];
  let current: FileDiff[] = [];
  let currentSize = 0;

  for (const diff of diffs) {
    const size = (diff.patch ?? '').length;
    if (currentSize + size > maxChunkChars && current.length > 0) {
      chunks.push(current);
      current = [];
      currentSize = 0;
    }
    current.push(diff);
    currentSize += size;
  }

  if (current.length > 0) chunks.push(current);
  return chunks;
}

export function formatDiffForPrompt(diffs: FileDiff[]): string {
  return diffs
    .filter((d) => d.patch)
    .map(
      (d) =>
        `### File: ${d.filename} (${d.status}, +${d.additions}/-${d.deletions})\n\`\`\`diff\n${d.patch}\n\`\`\``
    )
    .join('\n\n');
}
