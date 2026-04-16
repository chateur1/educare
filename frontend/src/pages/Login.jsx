import { useState }                                from 'react'
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom'
import { useAuth }                                  from '@/context/AuthContext'
import LoadingSpinner                               from '@/components/common/LoadingSpinner'

const ROLE_HOME = {
  child:   '/child',
  teacher: '/teacher',
  parent:  '/parent',
  doctor:  '/doctor',
}

export default function Login() {
  const navigate        = useNavigate()
  const location        = useLocation()
  const { login, user } = useAuth()
  const from            = location.state?.from?.pathname ?? '/home'

  if (user) {
    return <Navigate to={ROLE_HOME[user.role] ?? '/home'} replace />
  }

  const [form,    setForm]    = useState({ email: '', password: '' })
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const loggedUser = await login(form)
      navigate(ROLE_HOME[loggedUser.role] ?? from, { replace: true })
    } catch (err) {
      setError(err?.message ?? 'Identifiants incorrects')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full animate-slide-up">

        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🦉</div>
          <h1 className="page-title mb-1">Connexion</h1>
          <p className="text-gray-500 text-sm">Bienvenue sur Educare</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-bold text-blue-700 mb-1 text-sm">
              Adresse email
            </label>
            <input
              type="email" required placeholder="exemple@email.com"
              value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              className="w-full border-2 border-blue-200 rounded-xl px-4 py-3
                         text-base focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-blue-700 mb-1 text-sm">
              Mot de passe
            </label>
            <input
              type="password" required placeholder="Votre mot de passe"
              value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              className="w-full border-2 border-blue-200 rounded-xl px-4 py-3
                         text-base focus:outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3
                            text-red-700 text-sm font-semibold">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading
              ? <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner size="sm" text=""/> Connexion en cours...
                </span>
              : 'Se connecter'
            }
          </button>
        </form>

        <div className="border-t border-gray-100 pt-4 mt-4 text-center">
          <p className="text-sm text-gray-500">
            Pas encore de compte ?{' '}
            <Link to="/register" className="text-blue-600 font-bold hover:underline">
              Créer un compte
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
