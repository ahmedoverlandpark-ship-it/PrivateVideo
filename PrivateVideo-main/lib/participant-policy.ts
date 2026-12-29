import type { ParticipantLabel } from './private-invites';

// Role is assigned by the verified invitation, never by a client-supplied role.
export function participantPolicy(name: ParticipantLabel) {
  return {
    canSubscribe: true,
    canPublish: name !== 'Moderator',
    canPublishData: false,
    canUpdateOwnMetadata: false,
    roomAdmin: false,
    roomRecord: false,
    hidden: false,
  };
}
