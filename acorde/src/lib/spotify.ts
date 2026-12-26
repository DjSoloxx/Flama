// Spotify Web API con Authorization Code + PKCE: no necesita servidor ni secreto.
const SCOPES = 'user-read-playback-state user-modify-playback-state user-read-currently-playing'
const K = { id: 'acorde.spotify.clientId', tok: 'acorde.spotify.token', ver: 'acorde.spotify.verifier' }

export const redirectUri = () => location.origin + location.pathname
export const getClientId = () => localStorage.getItem(K.id) ?? (import.meta.env.VITE_SPOTIFY_CLIENT_ID as string | undefined) ?? ''
export const setClientId = (v: string) => localStorage.setItem(K.id, v.trim())

interface Token { access: string; refresh: string; exp: number }
const readTok = (): Token | null => { try { return JSON.parse(localStorage.getItem(K.tok) ?? 'null') } catch { return null } }
export const isLoggedIn = () => !!readTok()
export const logout = () => localStorage.removeItem(K.tok)

const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export async function login() {
  const clientId = getClientId()
  if (!clientId) throw new Error('Falta el Client ID de Spotify')
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48)).buffer)
  const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
  localStorage.setItem(K.ver, verifier)
  const p = new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirectUri(), scope: SCOPES,
    code_challenge_method: 'S256', code_challenge: challenge,
  })
  location.href = 'https://accounts.spotify.com/authorize?' + p
}

async function tokenRequest(body: Record<string, string>): Promise<Token> {
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: getClientId(), ...body }),
  })
  if (!r.ok) throw new Error('Spotify rechazó el inicio de sesión (' + r.status + ')')
  const j = await r.json()
  const prev = readTok()
  const t: Token = { access: j.access_token, refresh: j.refresh_token ?? prev?.refresh ?? '', exp: Date.now() + (j.expires_in - 60) * 1000 }
  localStorage.setItem(K.tok, JSON.stringify(t))
  return t
}

/** Llamar al arrancar: si volvemos de Spotify con ?code=, lo canjea. */
export async function handleRedirect(): Promise<string | null> {
  const q = new URLSearchParams(location.search)
  const code = q.get('code')
  const err = q.get('error')
  if (!code && !err) return null
  history.replaceState({}, '', location.pathname)
  if (err) return 'Spotify: ' + err
  try {
    await tokenRequest({ grant_type: 'authorization_code', code: code!, redirect_uri: redirectUri(), code_verifier: localStorage.getItem(K.ver) ?? '' })
    return null
  } catch (e) { return (e as Error).message }
}

async function access(): Promise<string> {
  let t = readTok()
  if (!t) throw new Error('no-login')
  if (Date.now() > t.exp) t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh })
  return t.access
}

async function api(path: string, init: RequestInit = {}) {
  const r = await fetch('https://api.spotify.com/v1' + path, { ...init, headers: { Authorization: 'Bearer ' + (await access()), ...(init.headers ?? {}) } })
  if (r.status === 204) return null
  if (r.status === 401) { logout(); throw new Error('no-login') }
  if (!r.ok) {
    const j = await r.json().catch(() => null)
    throw new Error(j?.error?.message ?? 'Error de Spotify ' + r.status)
  }
  return r.json().catch(() => null)
}

export interface Playback {
  id: string; title: string; artist: string; album: string; cover?: string
  durationMs: number; progressMs: number; playing: boolean; at: number
}

export async function getPlayback(): Promise<Playback | null> {
  const j = await api('/me/player?additional_types=track')
  if (!j || !j.item) return null
  return {
    id: j.item.id, title: j.item.name, artist: (j.item.artists ?? []).map((a: { name: string }) => a.name).join(', '),
    album: j.item.album?.name ?? '', cover: j.item.album?.images?.[1]?.url ?? j.item.album?.images?.[0]?.url,
    durationMs: j.item.duration_ms, progressMs: j.progress_ms ?? 0, playing: !!j.is_playing, at: Date.now(),
  }
}

export interface TrackHit { id: string; title: string; artist: string; cover?: string; durationMs: number; uri: string }
export async function searchTracks(q: string): Promise<TrackHit[]> {
  const j = await api('/search?type=track&limit=12&q=' + encodeURIComponent(q))
  return (j?.tracks?.items ?? []).map((t: any) => ({
    id: t.id, title: t.name, artist: t.artists.map((a: { name: string }) => a.name).join(', '),
    cover: t.album?.images?.[2]?.url, durationMs: t.duration_ms, uri: t.uri,
  }))
}

export const play = (uri?: string) => api('/me/player/play', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: uri ? JSON.stringify({ uris: [uri] }) : undefined })
export const pause = () => api('/me/player/pause', { method: 'PUT' })
export const next = () => api('/me/player/next', { method: 'POST' })
export const previous = () => api('/me/player/previous', { method: 'POST' })
export const seek = (ms: number) => api('/me/player/seek?position_ms=' + Math.round(ms), { method: 'PUT' })
