import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';

export async function GET() {
  const stats = storage.getDashboardStats();
  return NextResponse.json(stats);
}
