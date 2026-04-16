import { useNavigate } from 'react-router-dom'
import { useAuth }     from '@/context/AuthContext'
import { screeningService } from '@/services/screening.service'

export default function ChildHome() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const history    = screeningService.getHistoryLocal()
  const last       = history[0]
  const hasRisk    = last?.adhd?.level !== 'low' || last?.dyslexia?.level !== 'low'

  return (
    <div className="max-w-sm mx-auto text-center animate-fade-in pt-6">

      <div className="text-8xl mb-4 animate-wiggle inline-block">🦉</div>
      <h1 className="font-extrabold text-4xl text-blue-900 mb-2"
          style={{ fontFamily:"'Baloo 2',cursive" }}>
        Bonjour {user?.name ?? 'explorateur'} !
      </h1>
      <p className="text-gray-500 text-lg mb-8">Prêt pour une aventure ? 🚀</p>

      <button className="btn-primary w-full text-2xl py-6 mb-3"
              onClick={() => navigate('/screening')}>
        🎮 Commencer la séance
      </button>

      {hasRisk && (
        <button className="btn-secondary w-full text-xl py-4 mb-4"
                onClick={() => navigate('/intervention')}>
          🎓 Mes programmes d'entraînement
        </button>
      )}

      {last && (
        <div className="card bg-blue-50 border-2 border-blue-200 text-left">
          <p className="font-bold text-blue-700 mb-2">📋 Dernière séance</p>
          <p className="text-sm text-gray-500">
            {new Date(last.date).toLocaleDateString('fr-FR')} · {last.score ?? 0} pts
          </p>
          <div className="flex gap-1 mt-1">
            {[1,2,3].map(i => (
              <span key={i} className={i <= (last.stars??0) ? 'text-yellow-500' : 'text-gray-200'}>★</span>
            ))}
          </div>
          {last.dyslexia?.breakdown?.reversal_rate > 0.1 && (
            <p className="text-xs text-yellow-700 mt-2 bg-yellow-50 rounded-lg p-2">
              🔤 Des inversions de lettres ont été détectées. Entraîne-toi !
            </p>
          )}
          <button className="text-sm text-blue-600 font-bold mt-2 hover:underline"
                  onClick={() => navigate('/results')}>
            Voir mon rapport →
          </button>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-8 leading-relaxed">
        🔒 Tes réponses sont privées.<br/>
        Fais de ton mieux — il n'y a pas de mauvaises réponses !
      </p>
    </div>
  )
}
