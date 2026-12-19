import { useState } from 'react'
import { getClientId, isLoggedIn, login, logout, redirectUri, setClientId } from '../lib/spotify'

export function Settings({ onChange }: { onChange: () => void }) {
  const [id, setId] = useState(getClientId())
  const [err, setErr] = useState('')
  return (
    <div className="panel">
      <h2>Conectar con Spotify</h2>
      <p className="muted small">Spotify exige una «app» propia (gratis) para dejar entrar a aplicaciones. Es un paso de 2 minutos que haces una sola vez:</p>
      <ol className="steps">
        <li>Entra en <b>developer.spotify.com/dashboard</b> con tu cuenta y pulsa <b>Create app</b>.</li>
        <li>En <b>Redirect URI</b> pega exactamente esta dirección:<code>{redirectUri()}</code></li>
        <li>Marca <b>Web API</b>, guarda, y copia el <b>Client ID</b> aquí abajo.</li>
        <li>Añade tu correo de Spotify en <b>User Management</b> de esa app (modo desarrollo).</li>
      </ol>
      <input placeholder="Client ID de Spotify" value={id} onChange={e => setId(e.target.value)} autoCapitalize="off" autoCorrect="off" />
      <div className="row">
        <button className="btn primary" disabled={!id.trim()} onClick={async () => { setClientId(id); try { await login() } catch (e) { setErr((e as Error).message) } }}>
          {isLoggedIn() ? 'Reconectar' : 'Conectar'}
        </button>
        {isLoggedIn() && <button className="btn" onClick={() => { logout(); onChange() }}>Desconectar</button>}
      </div>
      {err && <p className="error">{err}</p>}
      <p className="muted small">Leer qué suena funciona con cuenta gratis; los botones de pausa/siguiente y reproducir una canción desde Acorde requieren Spotify Premium (norma de Spotify).</p>
    </div>
  )
}
