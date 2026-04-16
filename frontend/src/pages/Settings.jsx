import { useState }        from 'react'
import { useLocalStorage }  from '@/hooks/useLocalStorage'
import { useAuth } from '@/context/AuthContext'
import { useNavigate } from 'react-router-dom'

function Toggle({ label, desc, checked, onChange }) {
  return (
    <div className="flex items-center justify-between py-4
                    border-b border-gray-100 last:border-0">
      <div className="flex-1 pr-4">
        <p className="font-semibold text-gray-800">{label}</p>
        {desc && <p className="text-sm text-gray-400 mt-0.5">{desc}</p>}
      </div>
      <button
        role="switch" aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-6 rounded-full transition-colors duration-200
          ${checked ? 'bg-blue-600' : 'bg-gray-300'}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full
                          shadow transition-transform duration-200
                          ${checked ? 'translate-x-6' : 'translate-x-0'}`}
        />
      </button>
    </div>
  )
}

export default function Settings() {
  const [groqKey, setGroqKey] = useState(
    () => { try { return localStorage.getItem('educare_groq_key') ?? '' } catch { return '' } }
  )
  function saveGroqKey() {
    try { localStorage.setItem('educare_groq_key', groqKey.trim()) } catch {}
    alert('Clé API sauvegardée')
  }
  const { user, logout } = useAuth()
  const navigate         = useNavigate()
  const [dyslexic,  setDyslexic]  = useLocalStorage('educare_dyslexic',  false)
  const [sounds,    setSounds]    = useLocalStorage('educare_sounds',     true)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="max-w-xl mx-auto animate-fade-in">
      <h1 className="page-title mb-6">Paramètres</h1>

      {/* Profile */}
      <div className="card mb-4">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center
                          justify-center text-2xl font-bold text-blue-700">
            {(user?.name?.[0] ?? '?').toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-blue-900 text-lg">{user?.name}</p>
            <p className="text-sm text-gray-400 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Accessibility */}
      <div className="card mb-4">
        <h2 className="section-title mb-2">Accessibilité</h2>
        <Toggle
          label="Police dyslexique (OpenDyslexic)"
          desc="Active une police spéciale pour les personnes dyslexiques"
          checked={dyslexic}
          onChange={setDyslexic}
        />
        <Toggle
          label="Sons activés"
          desc="Joue des sons de feedback pendant les jeux"
          checked={sounds}
          onChange={setSounds}
        />
      </div>

      {/* About */}
      <div className="card mb-6 text-sm text-gray-500">
        <p className="font-bold text-gray-700 mb-2">À propos d'Educare</p>
        <p className="leading-relaxed">
          Educare v0.2.0 — Prototype de démonstration.<br/>
          Les données sont stockées localement dans votre navigateur.<br/>
          Aucune donnée n'est envoyée à un serveur externe en mode démo.
        </p>
        <p className="mt-3 text-xs text-gray-400">
          Code2Cure × IEEE SIGHT Day Congress 4.0 · 2026
        </p>
      </div>

      <button
        onClick={handleLogout}
        className="w-full btn-danger"
      >
        Déconnexion
      </button>
    </div>
  )
}
