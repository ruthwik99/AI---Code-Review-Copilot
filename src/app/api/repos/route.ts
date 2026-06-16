import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';

export async function GET() {
  try {
    const repos = storage.getRepos();
    return NextResponse.json(repos);
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch repos' }, { status: 500 });
  }
}
