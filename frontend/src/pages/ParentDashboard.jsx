import { useState, useEffect } from 'react'
import { useNavigate }         from 'react-router-dom'
import { useAuth }             from '@/context/AuthContext'
import { screeningService }    from '@/services/screening.service'
import RiskBadge               from '@/components/results/RiskBadge'
import { generateParentTips, getGroqKey } from '@/lib/groqService'

const TIPS = {
  dyslexia: {
    moderate: [
      { icon:'—', title:'Lecture quotidienne',   body:'Lisez ensemble 10 min par jour. Utilisez le doigt pour suivre les mots.' },
      { icon:'—', title:'Jeux de syllabes',       body:'Les jeux de syllabes renforcent la conscience phonologique.' },
      { icon:'—', title:'Livres audio',            body:'Associez l\'écoute audio et la lecture du texte en parallèle.' },
    ],
    high: [
      { icon:'—', title:'Lecture quotidienne',   body:'Lisez ensemble 15 min par jour avec voix haute et suivi du doigt.' },
      { icon:'—', title:'Lettres b et d',          body:'Pratiquez la distinction b/d avec des cartes illustrées chaque soir.' },
      { icon:'—', title:'Dictée adaptée',          body:'Faites des petites dictées de 3-4 mots adaptés au niveau phonétique.' },
      { icon:'—',  title:'Consultation spécialisée',body:'Un orthophoniste peut établir un programme personnalisé de rééducation.' },
    ],
  },
  adhd: {
    moderate: [
      { icon:'—', title:'Petites tâches',          body:'Découpez les devoirs en étapes de 10 minutes avec pauses.' },
      { icon:'—', title:'Check-lists visuelles',  body:'Affichez les étapes de la routine sous forme de liste illustrée.' },
      { icon:'—', title:'Récompenses immédiates', body:'Valorisez chaque effort immédiatement après l\'accomplissement.' },
    ],
    high: [
      { icon:'—', title:'Timer visuel',            body:'Utilisez un timer visuel (Time Timer) pour les sessions de travail.' },
      { icon:'', title:'Routine de calme',         body:'5 min de respiration avant chaque devoir pour réduire l\'impulsivité.' },
      { icon:'', title:'Environnement structuré',  body:'Bureau dédié, sans écrans ni distractions pendant les devoirs.' },
      { icon:'—',  title:'Consultation médicale',   body:'Le médecin doit confirmer le diagnostic avant toute intervention TDAH.' },
    ],
  },
  dyscalculia: {
    moderate: [
      { icon:'—', title:'Compter avec les doigts', body:'Encouragez les techniques de comptage visuel et tactile au quotidien.' },
      { icon:'—', title:'Jeux de nombres',          body:'Les jeux de société (dés, dominos) renforcent le sens des quantités.' },
      { icon:'—', title:'Maths du quotidien',       body:'Impliquez votre enfant dans les courses : compter, calculer le prix.' },
    ],
    high: [
      { icon:'—', title:'Ligne numérique',          body:'Affichez une ligne numérique au-dessus du bureau de votre enfant.' },
      { icon:'—', title:'Tables en chanson',         body:'Les tables de multiplication apprises en rythme sont mieux mémorisées.' },
      { icon:'—', title:'Matériel concret',          body:'Utilisez des cubes, billes ou jetons pour visualiser les calculs.' },
      { icon:'—',  title:'Spécialiste en dyscalculie',body:'Un orthophoniste spécialisé peut proposer une rééducation mathématique.' },
    ],
  },
  general: [
    { icon:'—', title:'Parlez à l\'enseignant', body:'Partagez les résultats pour adapter le soutien en classe.' },
    { icon:'—', title:'Valorisez les efforts',  body:'Chaque progrès compte — célébrez les petites victoires quotidiennes.' },
  ],
}

function getTips(last) {
  const tips = []
  const dyslexiaLevel     = last?.dyslexia?.level
  const adhdLevel         = last?.adhd?.level
  const dyscalculiaLevel  = last?.dyscalculia?.level

  if (dyslexiaLevel === 'high')         tips.push(...TIPS.dyslexia.high)
  else if (dyslexiaLevel === 'moderate') tips.push(...TIPS.dyslexia.moderate)

  if (adhdLevel === 'high')         tips.push(...TIPS.adhd.high)
  else if (adhdLevel === 'moderate') tips.push(...TIPS.adhd.moderate)

  if (dyscalculiaLevel === 'high')         tips.push(...TIPS.dyscalculia.high)
  else if (dyscalculiaLevel === 'moderate') tips.push(...TIPS.dyscalculia.moderate)

  tips.push(...TIPS.general)
  return tips.slice(0, 5)
}

export default function ParentDashboard() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const history    = screeningService.getHistoryLocal()
  const last       = history[0]

  const [tips,       setTips]       = useState(() => getTips(last))
  const [tipsLoading,setTipsLoading] = useState(false)
  const [tipsFromAI, setTipsFromAI] = useState(false)

  // Auto-generate AI tips if Groq key available
  useEffect(() => {
    if (!last) return
    const key = getGroqKey()
    if (!key || !key.startsWith('gsk_')) return

    setTipsLoading(true)
    generateParentTips({
      childName:   last.childName,
      age:         last.age,
      adhd:        last.adhd,
      dyslexia:    last.dyslexia,
      dyscalculia: last.dyscalculia,
      apiKey:      key,
    }).then(aiTips => {
      if (aiTips && aiTips.length > 0) {
        setTips(aiTips)
        setTipsFromAI(true)
      }
    }).catch(() => {}).finally(() => setTipsLoading(false))
  }, [last?.id])

  return (
    <div className="max-w-xl mx-auto animate-fade-in">
      <h1 className="page-title mb-2">Espace parent</h1>
      <p className="text-gray-500 mb-6">{user?.name}</p>

      {last ? (
        <>
          {/* Child result card */}
          <div className="card mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-100
                              flex items-center justify-center
                              text-xl font-bold text-blue-700">
                {(last.childName?.[0] ?? '?').toUpperCase()}
              </div>
              <div>
                <p className="font-bold text-blue-900 text-lg">{last.childName}</p>
                <p className="text-sm text-gray-400">
                  {new Date(last.date).toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <RiskBadge level={last.adhd?.level}     label="TDAH"/>
              <RiskBadge level={last.dyslexia?.level} label="Dyslexie"/>
              {last.dyscalculia && (
                <RiskBadge level={last.dyscalculia?.level} label="Dyscalculie"/>
              )}
            </div>

            <div className="flex items-center justify-between bg-blue-50 rounded-xl p-3">
              <div className="flex gap-0.5">
                {[1,2,3].map(i => (
                  <span key={i}
                        className={`w-3 h-3 rounded-full inline-block mx-0.5 ${i<=(last.stars??0)?'bg-blue-600':'bg-gray-200'}`}/>
                ))}
              </div>
              <span className="font-bold text-blue-700">{last.score??0} pts</span>
            </div>

            {last.medicalConfirmation && (
              <div className={`mt-3 rounded-xl p-3 text-sm font-semibold ${
                last.medicalConfirmation.confirmed
                  ? 'bg-green-50 text-green-700'
                  : 'bg-gray-50 text-gray-600'
              }`}>
                {last.medicalConfirmation.confirmed
                  ? 'TDAH confirmé par le médecin — programme activé'
                  : 'Examiné par le médecin — suivi recommandé'}
              </div>
            )}

            <button
              className="mt-3 text-sm font-bold text-blue-600 hover:underline"
              onClick={() => navigate('/results')}>
              Voir le rapport complet
            </button>
          </div>

          {/* Personalised tips */}
          <div className="card mb-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-title">Conseils personnalisés</h2>
              {tipsFromAI && (
                <span className="text-xs font-bold text-purple-600
                                 bg-purple-50 px-2 py-1 rounded-full">
                  Générés par IA
                </span>
              )}
            </div>
            {tipsLoading ? (
              <div className="flex items-center gap-2 py-4 text-purple-600">
                
                <span className="text-sm font-semibold">Génération des conseils IA…</span>
              </div>
            ) : (
              <div className="space-y-3">
                {tips.map((t, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-blue-50 rounded-xl">
                    
                    <div>
                      <p className="font-bold text-blue-900 text-sm">{t.title}</p>
                      <p className="text-sm text-gray-600 mt-0.5 leading-relaxed">{t.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* History */}
          {history.length > 1 && (
            <div className="card mb-4">
              <h2 className="section-title mb-3">Historique des séances</h2>
              <div className="space-y-2">
                {history.slice(0, 5).map((h, i) => (
                  <div key={i}
                       className="flex items-center justify-between py-2
                                  border-b border-gray-50 last:border-0">
                    <div>
                      <p className="font-semibold text-sm">{new Date(h.date).toLocaleDateString('fr-FR')}</p>
                      <p className="text-xs text-gray-400">{h.score??0} pts</p>
                    </div>
                    <div className="flex gap-1">
                      <RiskBadge level={h.adhd?.level}     label="TDAH" size="sm"/>
                      <RiskBadge level={h.dyslexia?.level} label="Dys"  size="sm"/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="card text-center py-12">
          
          <p className="text-gray-500 mb-4">
            Aucune séance disponible pour le moment.
          </p>
          <p className="text-sm text-gray-400">
            Votre enfant doit d'abord compléter une séance de dépistage.
          </p>
        </div>
      )}

      <p className="text-xs text-gray-400 text-center pb-8 leading-relaxed">
        Ces résultats sont indicatifs.<br/>
        Consultez un professionnel de santé pour tout diagnostic.
      </p>
    </div>
  )
}
