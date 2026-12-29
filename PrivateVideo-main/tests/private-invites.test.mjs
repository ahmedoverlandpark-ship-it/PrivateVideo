import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeInvitations, verifyInvitation, passwordMatches, INVITE_TTL_SECONDS } from '../lib/private-invites.ts';
const secret = 'test-key-not-a-real-secret';
const now = 1000;
test('three invitations share a room, have unique identities and assigned names', () => {
  const result = makeInvitations(secret, now);
  const claims = result.invitations.map(i => verifyInvitation(i.token, secret, now));
  assert.deepEqual(claims.map(c => c.name), ['Guest 1', 'Guest 2', 'Moderator']);
  assert.ok(claims.every(c => c.room === result.room));
  assert.equal(new Set(claims.map(c => c.identity)).size, 3);
  assert.notEqual(makeInvitations(secret, now).room, result.room);
});
test('wrong secret, unsigned claims, changes, malformed tokens and expiration rejected', () => {
  const token = makeInvitations(secret, now).invitations[0].token;
  const [payload, sig] = token.split('.');
  const changed = JSON.parse(Buffer.from(payload, 'base64url').toString());
  changed.name = 'Moderator';
  const altered = Buffer.from(JSON.stringify(changed)).toString('base64url') + '.' + sig;
  assert.equal(verifyInvitation(token, 'wrong-key', now), null);
  assert.equal(verifyInvitation(altered, secret, now), null);
  assert.equal(verifyInvitation(payload, secret, now), null);
  assert.equal(verifyInvitation('invalid.invalid', secret, now), null);
  assert.equal(verifyInvitation(token, secret, now + INVITE_TTL_SECONDS), null);
  assert.ok(verifyInvitation(token, secret, now + INVITE_TTL_SECONDS - 1));
});
test('admin password fails closed', () => {
  const password = 'this-is-a-long-test-password';
  assert.equal(passwordMatches(password, password), true);
  assert.equal(passwordMatches('wrong', password), false);
  assert.equal(passwordMatches('short', 'short'), false);
  assert.equal(passwordMatches('', undefined), false);
});
