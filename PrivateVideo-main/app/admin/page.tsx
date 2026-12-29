'use client';
import React, { useState } from 'react';

type Person = { name: string; identity: string; removable: boolean };
type RoomInfo = { room: string; participants: Person[]; unavailable: boolean };

export default function Dashboard() {
  const [password, setPassword] = useState('');
  const [rooms, setRooms] = useState<RoomInfo[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function request(action: string, room?: string, identity?: string) {
    const response = await fetch('/api/admin/rooms', { method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ password, action, room, identity }), cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401) setRooms(undefined);
      throw new Error(data.error || 'Request failed.');
    }
    return data;
  }
  async function run(action: string, room?: string, person?: Person) {
    if (action === 'end' && !window.confirm('Disconnect everyone in this room now? Unexpired invitations may permit rejoining.')) return;
    if (action === 'disconnect' && !window.confirm('Disconnect ' + person?.name + ' now? An unexpired invitation may allow rejoining.')) return;
    setBusy(true); setError(''); setMessage('');
    try {
      if (action !== 'list') {
        await request(action, room, person?.identity);
        setMessage(action === 'end' ? 'Call ended. Existing invitations may still permit rejoining.' : 'Participant disconnected. Their invitation may still be reusable.');
      }
      const data = await request('list');
      setRooms(data.rooms);
    } catch (e) { setError(e instanceof Error ? e.message : 'Request failed.'); }
    finally { setBusy(false); }
  }
  return <main className="pv-page"><section className="pv-panel pv-dashboard">
    <div className="pv-brand"><span className="pv-mark">P</span> PrivateVideo Admin</div>
    <h1>Active rooms</h1>
    <p>Manage current sessions. This dashboard shows participant labels only, not call video or audio.</p>
    <a className="pv-admin-link" href="/">Create invitations</a>
    <form className="pv-form" onSubmit={e => { e.preventDefault(); void run('list'); }}>
      <label htmlFor="dashboard-password">Administrator password</label>
      <input id="dashboard-password" type="password" autoComplete="current-password" required value={password} onChange={e => { setPassword(e.target.value); setRooms(undefined); }} disabled={busy} />
      <div className="pv-actions">
        <button className="pv-primary" disabled={busy}>{busy ? 'Working…' : rooms ? 'Refresh rooms' : 'Load rooms'}</button>
        {rooms && <button type="button" onClick={() => { setRooms(undefined); setPassword(''); setMessage(''); setError(''); }} disabled={busy}>Clear session</button>}
      </div>
    </form>
    {error && <p role="alert" className="pv-error">{error}</p>}
    {message && <p role="status">{message}</p>}
    {rooms && <>
      <div className="pv-metrics"><div><span>Active rooms</span><strong>{rooms.length}</strong></div><div><span>Listed participants</span><strong>{rooms.reduce((sum, r) => sum + r.participants.length, 0)}</strong></div></div>
      {rooms.length === 0 && <p>No active rooms. A room appears after a guest joins.</p>}
      {rooms.map(room => <section className="pv-room-card" key={room.room}>
        <div className="pv-room-title"><div><strong>Room {room.room.slice(-8)}</strong><p>{room.unavailable ? 'Participant list unavailable' : room.participants.length + ' connected'}</p></div>
          <button type="button" className="pv-danger" disabled={busy} onClick={() => run('end', room.room)}>End call</button></div>
        {room.participants.map(p => <div className="pv-person" key={p.identity}><span>{p.name}{p.name === 'Moderator' ? ' · view-only' : ''}</span><button type="button" disabled={busy || !p.removable} onClick={() => run('disconnect', room.room, p)}>Disconnect</button></div>)}
      </section>)}
      <p className="pv-note">End call and disconnect remove current connections, but do not revoke unexpired invitations. Refresh to see current activity.</p>
    </>}
  </section></main>;
}
