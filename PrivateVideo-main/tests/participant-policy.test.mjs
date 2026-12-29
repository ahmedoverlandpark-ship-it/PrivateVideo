import { test } from 'node:test';
import assert from 'node:assert/strict';
import { participantPolicy } from '../lib/participant-policy.ts';
test('moderator receives but cannot publish, record, or become hidden', () => {
  assert.deepEqual(participantPolicy('Moderator'), {
    canSubscribe: true, canPublish: false, canPublishData: false,
    canUpdateOwnMetadata: false, roomAdmin: false, roomRecord: false, hidden: false,
  });
});
test('guests can publish but cannot record or become hidden', () => {
  for (const name of ['Guest 1', 'Guest 2']) {
    const policy = participantPolicy(name);
    assert.equal(policy.canPublish, true);
    assert.equal(policy.hidden, false);
    assert.equal(policy.roomRecord, false);
  }
});
