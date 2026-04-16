import { useState }          from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService }       from '@/services/auth.service'
import LoadingSpinner        from '@/components/common/LoadingSpinner'

const ROLES = [
  { value: 'child',   label: 'Eleve',          desc: 'Participer aux activites de depistage' },
  { value: 'teacher', label: 'Enseignant(e)',   desc: 'Superviser une classe et suivre les resultats' },
  { value: 'parent',  label: 'Parent',          desc: 'Consulter les resultats de mon enfant' },
  { value: 'doctor',  label: 'Medecin',         desc: 'Confirmer les diagnostics cliniques' },
]

const ROLE_HOME = {
  child:   '/child',
  teacher: '/teacher',
  parent:  '/parent',
  doctor:  '/doctor',
}

export default function Register() {
  const navigate = useNavigate()
  const [step,    setStep]    = useState(1)
  const [role,    setRole]    = useState('')
  const [form,    setForm]    = useState({ name: '', email: '', password: '', confirm: '', parent_code: '' })
  const [errors,  setErrors]  = useState({})
  const [loading, setLoading] = useState(false)
  const [apiErr,  setApiErr]  = useState('')

  function validate() {
    const e = {}
    if (!form.name.trim())             e.name     = 'Le nom est requis'
    if (form.name.trim().length > 100) e.name     = 'Nom trop long'
    if (!form.email.trim())            e.email    = "L'email est requis"
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
                                       e.email    = 'Format email invalide'
    if (!form.password)                e.password = 'Le mot de passe est requis'
    if (form.password.length < 8)      e.password = 'Minimum 8 caracteres'
    if (form.password !== form.confirm) e.confirm = 'Les mots de passe ne correspondent pas'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setLoading(true)
    setApiErr('')
    try {
      const payload = {
        name:     form.name.trim(),
        email:    form.email.trim().toLowerCase(),
        password: form.password,
        role,
      }
      if (role === 'child' && form.parent_code.trim()) {
        payload.parent_code = form.parent_code.trim().toLowerCase()
      }
      const data = await authService.register(payload)
      localStorage.setItem('educare_user',  JSON.stringify(data.user))
      localStorage.setItem('educare_token', data.token)
      window.location.replace(ROLE_HOME[data.user.role] ?? '/')
    } catch (err) {
      setApiErr(err?.error ?? err?.message ?? 'Erreur lors de la creation du compte')
    } finally {
      setLoading(false)
    }
  }

  function field(name, label, type = 'text', placeholder = '') {
    return (
      <div>
        <label className="block font-bold text-blue-700 mb-1 text-sm">{label}</label>
        <input
          type={type}
          placeholder={placeholder}
          value={form[name]}
          onChange={e => {
            setForm(p => ({ ...p, [name]: e.target.value }))
            if (errors[name]) setErrors(p => ({ ...p, [name]: '' }))
          }}
          className={`w-full border-2 rounded-xl px-4 py-3 text-base
                     focus:outline-none transition-colors
                     ${errors[name]
                       ? 'border-red-400 bg-red-50 focus:border-red-500'
                       : 'border-blue-200 focus:border-blue-500'}`}
        />
        {errors[name] && (
          <p className="text-red-600 text-sm mt-1">{errors[name]}</p>
        )}
      </div>
    )
  }

  // Step 1 — role selection
  if (step === 1) return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full animate-slide-up">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🦉</div>
          <h1 className="page-title mb-1">Créer un compte</h1>
          <p className="text-gray-500 text-sm">Sélectionnez votre profil</p>
        </div>

        <div className="space-y-2 mb-6">
          {ROLES.map(r => (
            <button
              key={r.value}
              onClick={() => { setRole(r.value); setStep(2) }}
              className="w-full flex items-center gap-4 p-4 rounded-xl border-2
                         transition-all text-left border-gray-200 bg-white
                         hover:border-blue-400 hover:bg-blue-50"
            >
              <div className="flex-1">
                <p className="font-bold text-blue-900 text-sm">{r.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{r.desc}</p>
              </div>
              <span className="text-gray-400 text-sm">→</span>
            </button>
          ))}
        </div>

        <p className="text-center text-sm text-gray-500">
          Déjà un compte ?{' '}
          <Link to="/login" className="text-blue-600 font-bold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )

  // Step 2 — registration form
  const selectedRole = ROLES.find(r => r.value === role)

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full animate-slide-up">
        <div className="text-center mb-6">
          <div className="inline-flex items-center px-3 py-1 rounded-full
                          bg-blue-50 border border-blue-200 mb-3">
            <span className="text-xs font-bold text-blue-700">{selectedRole?.label}</span>
          </div>
          <h1 className="page-title mb-1">Informations du compte</h1>
          <p className="text-gray-500 text-sm">Remplissez les champs ci-dessous</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {field('name',    role === 'child' ? 'Prénom' : 'Nom complet',
                            'text', role === 'child' ? 'Votre prénom' : 'Nom et prénom')}
          {field('email',   'Adresse email', 'email', 'exemple@email.com')}
          {field('password', 'Mot de passe', 'password', 'Minimum 8 caractères')}
          {field('confirm',  'Confirmer le mot de passe', 'password', 'Répétez votre mot de passe')}

          {role === 'child' && (
            <div>
              <label className="block font-bold text-blue-700 mb-1 text-sm">
                Email du parent <span className="text-gray-400 font-normal">(optionnel)</span>
              </label>
              <input
                type="email"
                placeholder="parent@email.com"
                value={form.parent_code}
                onChange={e => setForm(p => ({ ...p, parent_code: e.target.value }))}
                className="w-full border-2 border-blue-200 rounded-xl px-4 py-3
                           text-base focus:outline-none focus:border-blue-500"
              />
              <p className="text-xs text-gray-400 mt-1">
                Permet au parent de consulter vos résultats
              </p>
            </div>
          )}

          {/* Password strength indicator */}
          {form.password.length > 0 && (
            <div>
              <div className="flex gap-1 mb-1">
                {[1,2,3,4].map(i => {
                  const strength = form.password.length >= 12 ? 4
                                 : form.password.length >= 10 ? 3
                                 : form.password.length >= 8  ? 2 : 1
                  const colors = ['bg-red-400','bg-yellow-400','bg-blue-400','bg-green-500']
                  return (
                    <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors
                      ${i <= strength ? colors[strength-1] : 'bg-gray-200'}`}/>
                  )
                })}
              </div>
              <p className="text-xs text-gray-400">
                {form.password.length < 8  ? 'Trop court'
               : form.password.length < 10 ? 'Acceptable'
               : form.password.length < 12 ? 'Bon'
               :                             'Excellent'}
              </p>
            </div>
          )}

          {apiErr && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3
                            text-red-700 text-sm">
              {apiErr}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading
              ? <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner size="sm" text=""/> Création en cours...
                </span>
              : 'Créer mon compte'
            }
          </button>
        </form>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
          <button onClick={() => { setStep(1); setErrors({}); setApiErr('') }}
                  className="text-sm text-gray-500 hover:text-blue-600 font-semibold">
            Modifier le profil
          </button>
          <Link to="/login" className="text-sm text-blue-600 font-bold hover:underline">
            Déjà un compte ?
          </Link>
        </div>
      </div>
    </div>
  )
}
