# PrivateVideo — Phase 1 (private prototype)

## Deploy the update
1. Keep the Netlify application private. Extract the ZIP, and replace the matching files in the existing GitHub repository with the contents of the extracted PrivateVideo-main directory. Commit to main. Preserve the repository and project configuration; no new dependencies were added.
2. In Netlify, open the **app's** settings (not team settings). Search for Environment variables / Keys and secrets. Ensure LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET are set for this app's server/functions. Add PRIVATEVIDEO_ADMIN_PASSWORD: generate a new random password of at least 24 characters using a password manager. Never commit real secrets, add a NEXT_PUBLIC_ prefix, or share them in screenshots.
3. Redeploy the current main branch; ensure the build succeeds. If the new environment variable cannot be added, recreate the app from the updated repository and fill all four variables at setup; the old app must remain private or be retired.
4. Retire old deployments/sites with the unprotected token and recording endpoints. After confirming the new build, rotate the old LiveKit API key/secret and replace them with a fresh pair in the new deployment; revoke the old pair. The old deploys should not have usable credentials. Redeploy after changing secrets. This invalidates links signed with the former secret.

## Test with non-sensitive video
- On the site homepage, enter the admin password and select Create invitations.
- Copy Guest 1 to one browser and Guest 2 to another. Use the complete link including its fragment. If your private Netlify app restricts access to your account, use two browsers with authorized access for this test.
- Confirm each guest sees the consent disclosure, camera and microphone start disabled, and both assigned nicknames appear when guests join. Check that a bare room URL and an invalid or expired invitation cannot join.
- The optional Moderator link is exclusively for the host. Joining is disclosed, and the Moderator tile and status are visible to all participants. The moderator can participate in the call; there is no hidden monitoring mode.
- Confirm no chat, screen-share or record controls are presented. The server grants allow camera/microphone publishing only and disable user data publishing and recording permissions. The previous recording endpoints return 410 and the old open GET token endpoint is no longer supported.
- Confirm invalid admin passwords are rejected and that changing the room path or the invitation claims prevents joining.

## Limits
- Signed links expire one hour after creation, and media access tokens expire within five minutes. Expiration limits new joins, not the duration of active calls. A link is a bearer credential, not a single-use pass; anyone holding it can join until expiry. A reused link shares the same participant identity and can displace the existing connection. Separate guest links must not be forwarded or exchanged.
- Names are pseudonyms. Users can still voluntarily disclose details verbally or on camera. The service provider and infrastructure can retain connection/usage metadata.
- This web application cannot prevent OS screen capture, external cameras, virtual camera sources, or other recording tools. Never promise recording-proof calls. No end-to-end encryption feature is configured in this prototype; standard LiveKit transport security applies.
- The admin password is a shared high-entropy secret, not an account system. No rate limiting, database-backed single-use invites/revocation, persistent audit trail, age assurance, or enforcement of a no-recording policy is provided. Do not release publicly without additional controls, testing and independent security/privacy review. Obtain informed consent and confirm provider terms and all applicable requirements before any sensitive use.
- This source includes the original dependency versions and license. Local invitation unit tests: Node 24, run `node --test tests/private-invites.test.mjs`. Full app build and call tests still need to be performed in your hosting environment.
