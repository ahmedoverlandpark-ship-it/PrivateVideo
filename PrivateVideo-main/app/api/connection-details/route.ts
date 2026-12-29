import { AccessToken, TrackSource } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';
import { verifyInvitation } from '@/lib/private-invites';
import type { ConnectionDetails } from '@/lib/types';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export async function POST(request: NextRequest) {
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  const serverUrl = process.env.LIVEKIT_URL;
  if (!key || !secret || !serverUrl) return NextResponse.json({ error: 'Service not configured.' }, { status: 503, headers });
  try {
    const body = await request.json();
    const now = Math.floor(Date.now() / 1000);
    const invite = verifyInvitation(body.invite, secret, now);
    if (!invite || invite.room !== body.room || body.consent !== true) {
      return NextResponse.json({ error: 'Invitation invalid or expired, or consent not provided.' }, { status: 403, headers });
    }
    const token = new AccessToken(key, secret, { identity: invite.identity, name: invite.name, ttl: Math.min(300, invite.exp - now) });
    token.addGrant({
      room: invite.room,
      roomJoin: true,
      canSubscribe: true,
      canPublish: true,
      canPublishSources: [TrackSource.CAMERA, TrackSource.MICROPHONE],
      canPublishData: false,
      canUpdateOwnMetadata: false,
      roomAdmin: false,
      roomRecord: false,
      hidden: false,
    });
    const data: ConnectionDetails = {
      serverUrl, roomName: invite.room, participantName: invite.name, participantToken: await token.toJwt(),
    };
    return NextResponse.json(data, { headers });
  } catch {
    return NextResponse.json({ error: 'Unable to join. Ask your host for a new invitation.' }, { status: 400, headers });
  }
}
