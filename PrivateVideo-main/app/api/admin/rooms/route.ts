import { RoomServiceClient } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';
import { passwordMatches } from '@/lib/private-invites';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
const respond = (data: object, status = 200) => NextResponse.json(data, { status, headers });
const validRoom = (value: unknown): value is string => typeof value === 'string' && /^pv-[a-f0-9]{32}$/.test(value);
const validIdentity = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);

export async function POST(request: NextRequest) {
  const key = process.env.LIVEKIT_API_KEY;
  const secret = process.env.LIVEKIT_API_SECRET;
  const url = process.env.LIVEKIT_URL;
  const password = process.env.PRIVATEVIDEO_ADMIN_PASSWORD;
  if (!key || !secret || !url || !password || password.length < 24) return respond({ error: 'Administrator setup is incomplete.' }, 503);
  try {
    const body = await request.json();
    if (!passwordMatches(body.password, password)) return respond({ error: 'Invalid administrator password.' }, 401);
    const host = new URL(url);
    if (host.protocol === 'wss:') host.protocol = 'https:';
    else if (host.protocol === 'ws:') host.protocol = 'http:';
    if (host.protocol !== 'https:' && host.protocol !== 'http:') return respond({ error: 'Invalid service URL.' }, 503);
    const client = new RoomServiceClient(host.origin, key, secret);
    if (body.action === 'list') {
      const rooms = (await client.listRooms()).filter(room => validRoom(room.name));
      const result = await Promise.all(rooms.map(async room => {
        try {
          const participants = await client.listParticipants(room.name);
          return { room: room.name, participants: participants.map(p => ({
            identity: p.identity,
            name: ['Guest 1', 'Guest 2', 'Moderator'].includes(p.name) ? p.name : 'Participant',
            removable: validIdentity(p.identity),
          })), unavailable: false };
        } catch {
          return { room: room.name, participants: [], unavailable: true };
        }
      }));
      return respond({ rooms: result });
    }
    if (!validRoom(body.room)) return respond({ error: 'Invalid room.' }, 400);
    if (body.action === 'end') {
      await client.deleteRoom(body.room);
      return respond({ ok: true });
    }
    if (body.action === 'disconnect' && validIdentity(body.identity)) {
      await client.removeParticipant(body.room, body.identity);
      return respond({ ok: true });
    }
    return respond({ error: 'Invalid action.' }, 400);
  } catch {
    return respond({ error: 'Room service unavailable or room already closed. Refresh and try again.' }, 502);
  }
}
