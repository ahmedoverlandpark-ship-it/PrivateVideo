import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const INVITE_TTL_SECONDS = 60 * 60;
const labels = ['Guest 1', 'Guest 2', 'Moderator'] as const;
export type ParticipantLabel = (typeof labels)[number];
export type Invite = { room: string; identity: string; name: ParticipantLabel; exp: number };

export function passwordMatches(input: unknown, expected: string | undefined): boolean {
  if (!expected || expected.length < 24 || typeof input !== 'string' || input.length > 512) return false;
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(input), digest(expected));
}
function sign(payload: string, secret: string): Buffer {
  if (!secret) throw new Error('Missing invitation signing secret');
  return createHmac('sha256', secret).update('privatevideo-invite-v1:' + payload).digest();
}
export function makeInvitations(secret: string, now = Math.floor(Date.now() / 1000)) {
  const room = 'pv-' + randomBytes(16).toString('hex');
  const invitations = labels.map((name) => {
    const invite: Invite = { room, identity: randomBytes(16).toString('hex'), name, exp: now + INVITE_TTL_SECONDS };
    const payload = Buffer.from(JSON.stringify(invite)).toString('base64url');
    return { name, token: payload + '.' + sign(payload, secret).toString('base64url') };
  });
  return { room, expiresAt: now + INVITE_TTL_SECONDS, invitations };
}
export function verifyInvitation(token: unknown, secret: string, now = Math.floor(Date.now() / 1000)): Invite | null {
  if (typeof token !== 'string' || token.length > 2048 || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts.every((p) => /^[A-Za-z0-9_-]+$/.test(p))) return null;
  const [payload, signature] = parts;
  const actual = Buffer.from(signature, 'base64url');
  const expected = sign(payload, secret);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const v = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Invite;
    if (!/^pv-[a-f0-9]{32}$/.test(v.room) || !/^[a-f0-9]{32}$/.test(v.identity) ||
        !labels.includes(v.name) || !Number.isSafeInteger(v.exp) || v.exp <= now || v.exp > now + INVITE_TTL_SECONDS) return null;
    return v;
  } catch { return null; }
}
