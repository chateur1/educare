import { useNavigate } from 'react-router-dom'
import { useAuth }     from '@/context/AuthContext'

const FEATURES = [
  {
    title: 'Séances ludiques',
    desc:  'Six activités cognitives adaptées aux enfants de 8 à 12 ans.',
    color: 'border-blue-200 bg-blue-50',
    label: 'bg-blue-100 text-blue-700',
    tag:   'Dépistage',
  },
  {
    title: 'Analyse comportementale',
    desc:  'Détection TDAH et dyslexie par réseau de neurones et analyse IA.',
    color: 'border-purple-200 bg-purple-50',
    label: 'bg-purple-100 text-purple-700',
    tag:   'Intelligence artificielle',
  },
  {
    title: 'Boucle médicale sécurisée',
    desc:  'Confirmation obligatoire du médecin avant toute intervention TDAH.',
    color: 'border-green-200 bg-green-50',
    label: 'bg-green-100 text-green-700',
    tag:   'Médical',
  },
  {
    title: 'Tableaux de bord',
    desc:  'Suivi personnalisé pour enseignants, parents et médecins.',
    color: 'border-orange-200 bg-orange-50',
    label: 'bg-orange-100 text-orange-700',
    tag:   'Suivi',
  },
]

const ROLE_HOME = { child: '/child', teacher: '/teacher', parent: '/parent', doctor: '/doctor' }

export default function Landing() {
  const navigate = useNavigate()
  const { user } = useAuth()

  if (user) {
    navigate(ROLE_HOME[user.role] ?? '/home', { replace: true })
    return null
  }

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">

      {/* Hero */}
      <div className="text-center py-16">
        <div className="inline-flex items-center px-3 py-1 rounded-full
                        bg-blue-50 border border-blue-200 mb-6">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">
            Outil de dépistage clinique
          </span>
        </div>
        <h1 className="page-title mb-4">Educare</h1>
        <p className="text-xl text-gray-500 max-w-lg mx-auto mb-10 leading-relaxed">
          Plateforme de dépistage précoce du <strong>TDAH</strong> et de la{' '}
          <strong>Dyslexie</strong> pour les enfants de 8 à 12 ans.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            className="btn-primary text-lg px-10 py-4"
            onClick={() => navigate('/login')}>
            Se connecter
          </button>
          <button
            className="btn-secondary text-lg px-10 py-4"
            onClick={() => navigate('/register')}>
            Créer un compte
          </button>
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
        {FEATURES.map(f => (
          <div key={f.title} className={`card flex flex-col gap-3 border-2 ${f.color}`}>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full self-start ${f.label}`}>
              {f.tag}
            </span>
            <h3 className="font-bold text-blue-900 text-base">{f.title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-gray-400 pb-8 border-t border-gray-100 pt-6">
        Educare est un outil de dépistage uniquement et ne constitue pas un diagnostic medical.
        Tout résultat doit etre confirme par un professionnel de sante qualifie.
      </p>
    </div>
  )
}
