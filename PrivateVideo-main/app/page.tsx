'use client';
import React, { useState } from 'react';

type Invitations = { room: string; expiresAt: number; invitations: { name: string; token: string }[] };

export default function Page() {
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<Invitations>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(''); setResult(undefined);
    try {
      const response = await fetch('/api/invitations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not create invitations.');
      setResult(data); setPassword('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Request failed.'); }
    finally { setBusy(false); }
  }
  return (
    <main className="pv-page">
      <section className="pv-panel">
        <div className="pv-brand"><span className="pv-mark">P</span> PrivateVideo</div>
        <h1>Host a private call</h1>
        <p>Guests join through their own invitation links. No guest accounts or personal names are required.</p>
        <form onSubmit={create} className="pv-form">
          <label htmlFor="admin-password">Administrator password</label>
          <input id="admin-password" type="password" value={password} autoComplete="current-password" onChange={e => setPassword(e.target.value)} required />
          <button className="pv-primary" disabled={busy}>{busy ? 'Creating…' : 'Create invitations'}</button>
        </form>
        {error && <p role="alert" className="pv-error">{error}</p>}
        {result && <section className="pv-invites">
          <h2>Invitations</h2>
          <p>Send each guest only their own link. Links expire at {new Date(result.expiresAt * 1000).toLocaleTimeString()}. They can be reused until expiry.</p>
          {result.invitations.map(invite => {
            const link = window.location.origin + '/rooms/' + result.room + '#' + invite.token;
            return <div className="pv-invite" key={invite.name}>
              <label>{invite.name}<input readOnly value={link} onFocus={e => e.target.select()} aria-label={invite.name + ' invitation link'} /></label>
              <div className="pv-actions"><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(invite.name); } catch { setError('Select and copy the link manually.'); } }}>{copied === invite.name ? 'Copied' : 'Copy link'}</button>
                {invite.name === 'Moderator' && <a href={link} target="_blank" rel="noopener noreferrer">Join as visible view-only moderator</a>}</div>
            </div>;
          })}
        </section>}
        <p><a className="pv-admin-link" href="/admin">Manage active rooms</a></p>
        <p className="pv-note">Moderators are visible in calls and cannot publish audio or video. Recording is not provided; external device recording cannot be prevented.</p>
      </section>
    </main>
  );
}
