'use client';
import React, { useEffect, useState } from 'react';
import { LiveKitRoom, GridLayout, ParticipantTile, ControlBar, RoomAudioRenderer, useTracks, useParticipants } from '@livekit/components-react';
import { Track } from 'livekit-client';
import type { ConnectionDetails } from '@/lib/types';

function CallLayout({ moderator }: { moderator: boolean }) {
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }]);
  // Only show guest camera tiles. The admin stays in the connected count
  // and is explicitly disclosed by the persistent live status below.
  const guestTracks = tracks.filter(track => track.participant.name !== 'Moderator');
  const participants = useParticipants();
  const moderatorPresent = participants.some(p => p.name === 'Moderator');
  return <>
    <header className="pv-call-header">
      <strong>PrivateVideo</strong><span>{participants.length} connected</span>
    </header>
    <div className="pv-call-notice" role="status" aria-live="polite"
      style={moderatorPresent ? { background: '#263c37', color: '#e0fff4', fontWeight: 700 } : undefined}>
      {moderatorPresent ? '...............' : '               '}
    </div>
    <div className="pv-call-notice">No built-in recording; external recording is possible.</div>
    <div className="pv-video-grid">
      {guestTracks.length > 0 ? <GridLayout tracks={guestTracks}><ParticipantTile /></GridLayout> :
        <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>Waiting for guests…</div>}
    </div>
    <RoomAudioRenderer />
    {moderator && <div className="pv-call-notice">You are the visible moderator. Your camera and microphone are disabled.</div>}
    <ControlBar controls={{ microphone: !moderator, camera: !moderator, screenShare: false, chat: false, leave: true }} />
  </>;
}

export function PageClientImpl({ roomName }: { roomName: string }) {
  const [invite, setInvite] = useState('');
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState<ConnectionDetails>();
  const [ended, setEnded] = useState(false);
  useEffect(() => { setInvite(window.location.hash.slice(1)); setReady(true); }, []);
  async function join() {
    if (!consent || !invite) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/connection-details', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomName, invite, consent }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not join.');
      setDetails(data);
      window.history.replaceState(null, '', window.location.pathname);
    } catch (e) { setError(e instanceof Error ? e.message : 'Request failed.'); }
    finally { setBusy(false); }
  }
  if (details && !ended) return (
    <LiveKitRoom className="pv-call" token={details.participantToken} serverUrl={details.serverUrl}
      connect={true} audio={false} video={false} onDisconnected={() => setEnded(true)}
      onError={() => { setError('Connection failed. Please reopen your invitation.'); setEnded(true); }}>
      <CallLayout moderator={details.participantName === 'Moderator'} />
    </LiveKitRoom>
  );
  return <main className="pv-page"><section className="pv-panel">
    <div className="pv-brand"><span className="pv-mark">P</span> PrivateVideo</div>
    <h1>{ended ? 'Call ended' : 'Join your private call'}</h1>
    {ended ? <p>To reconnect, reopen your original invitation.</p> : <>
      <p>No account or real name is needed. Your microphone and camera start off.</p>
      <div className="pv-disclosure"><strong>Before joining</strong><p>A moderator may join and see and hear the call. A visible “Admin viewing” status is shown to everyone whenever the moderator is connected. Their microphone and camera are disabled. The service does not provide recording, but cannot prevent screenshots or external recording. Do not share private contact details or record others without permission.</p></div>
      <label className="pv-consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> I agree to the disclosed live moderation and understand the recording limitations.</label>
      <button className="pv-primary" disabled={!ready || !invite || !consent || busy} onClick={join}>{busy ? 'Joining…' : 'Join call'}</button>
      {ready && !invite && <p role="alert" className="pv-error">A valid individual invitation link is required.</p>}
    </>}
    {error && <p role="alert" className="pv-error">{error}</p>}
  </section></main>;
}
