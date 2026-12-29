import { NextRequest, NextResponse } from 'next/server';
import { makeInvitations, passwordMatches } from '@/lib/private-invites';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export async function POST(request: NextRequest) {
  const secret = process.env.LIVEKIT_API_SECRET;
  const password = process.env.PRIVATEVIDEO_ADMIN_PASSWORD;
  if (!secret || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_URL || !password || password.length < 24) {
    return NextResponse.json({ error: 'Administrator setup is incomplete.' }, { status: 503, headers });
  }
  try {
    const body = await request.json();
    if (!passwordMatches(body.password, password)) return NextResponse.json({ error: 'Invalid administrator password.' }, { status: 401, headers });
    return NextResponse.json(makeInvitations(secret), { headers });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400, headers });
  }
}
