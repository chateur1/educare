import { useNavigate }     from 'react-router-dom'
import { useAuth }         from '@/context/AuthContext'
import RiskBadge           from '@/components/results/RiskBadge'
import Confetti            from '@/components/common/Confetti'
import { exportReportPDF } from '@/lib/exportPDF'
import AIAnalysis        from '@/components/results/AIAnalysis'

function ScoreBar({ score = 0, level }) {
  const pct   = Math.round(score * 100)
  const color = { low:'bg-green-500', moderate:'bg-yellow-500', high:'bg-red-500' }[level] ?? 'bg-blue-500'
  return (
    <div className="mb-2">
      <div className="flex justify-between text-sm font-semibold text-gray-600 mb-1">
        <span>Score</span><span>{pct}%</span>
      </div>
      <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full progress-fill ${color}`} style={{width:`${pct}%`}}/>
      </div>
    </div>
  )
}

function Row({ label, value, good }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <span className={`font-bold text-sm ${good ? 'text-green-700' : 'text-red-600'}`}>{value ?? '—'}</span>
    </div>
  )
}

const ROLE_HOME = { child:'/child', teacher:'/teacher', parent:'/parent', doctor:'/doctor' }

export default function Results() {
  const navigate   = useNavigate()
  const { user }   = useAuth()
  let result = null
  try {
    const raw = localStorage.getItem('educare_last_result')
    result = raw ? JSON.parse(raw) : null
  } catch { result = null }

  if (!result) return (
    <div className="text-center py-20">
      <p className="text-xl text-gray-500 mb-6">Aucun résultat disponible.</p>
      <button className="btn-primary" onClick={() => navigate('/screening')}>
        Lancer une séance
      </button>
    </div>
  )

  const { adhd, dyslexia, dyscalculia, score=0, stars=0, childName, taskScores=[], writingDetail } = result
  const isHighRisk = adhd?.level==='high' || dyslexia?.level==='high' || dyscalculia?.level==='high'
  const b  = adhd?.breakdown?.gonogo ?? {}
  const db = dyslexia?.breakdown ?? {}

  return (
    <div className="max-w-xl mx-auto animate-fade-in">

      {/* Header */}
      <div className="text-center py-8 relative overflow-hidden">
        <Confetti trigger={stars >= 2}/>
        
        <h1 className="page-title mb-1">Rapport de séance</h1>
        <p className="text-gray-500">Résultats pour <strong>{childName}</strong></p>
      </div>

      {/* Stars + score */}
      <div className="card mb-4 text-center relative overflow-hidden">
        <Confetti trigger={stars === 3}/>
        <div className="flex gap-1 justify-center mb-2">
          {[1,2,3].map(i=>(
            <span key={i} className={`w-3 h-3 rounded-full inline-block mx-0.5 ${i<=stars?"bg-blue-600":"bg-gray-200"}`}/>
          ))}
        </div>
        <p className="font-extrabold text-5xl text-blue-700"
           style={{fontFamily:"'Baloo 2',cursive"}}>{score} pts</p>
      </div>

      {/* Per-task scores */}
      {taskScores.length > 0 && (
        <div className="card mb-4">
          <h2 className="section-title mb-3">Résultats par activité</h2>
          <div className="space-y-0">
            {taskScores.map(t => (
              <div key={t.label}
                   className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="font-semibold text-sm text-blue-800">
                  {t.label}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-400">{t.score} pts</span>
                  <div className="flex gap-0.5">
                    {[1,2,3].map(i=>(
                      <span key={i} className={`w-2.5 h-2.5 rounded-full inline-block mx-0.5 ${i<=t.stars?"bg-blue-500":"bg-gray-200"}`}/>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* High risk alert */}
      {isHighRisk && (
        <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-4 mb-4 flex gap-3">
          
          <div>
            <p className="font-bold text-red-700">Risque élevé détecté</p>
            <p className="text-sm text-red-600 mt-0.5">
              Une consultation avec un spécialiste est recommandée.
            </p>
          </div>
        </div>
      )}

      {/* ADHD */}
      <div className="card mb-4">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="section-title">TDAH</h2>
          <span className="ml-auto"><RiskBadge level={adhd?.level}/></span>
        </div>
        <ScoreBar score={adhd?.score??0} level={adhd?.level}/>
        <div className="mt-3">
          <Row label="Fausses alarmes"  value={b.false_alarms??0}  good={(b.false_alarms??0)<=3}/>
          <Row label="Ratés"            value={b.misses??0}         good={(b.misses??0)<=3}/>
          <Row label="Temps réaction"   value={`${b.avg_rt_ms??0} ms`} good={(b.avg_rt_ms??0)<1000}/>
          <Row label="Rythme réaction (CV)" value={b.cv_rt!=null?`${(b.cv_rt*100).toFixed(0)}%`:'—'}
               good={(b.cv_rt??0)<0.5}/>
          <Row label="Séquence mémoire" value={adhd?.breakdown?.memory?.max_sequence??0}
               good={(adhd?.breakdown?.memory?.max_sequence??0)>=3}/>
          <Row label="Précision flexibilité"
               value={`${Math.round((adhd?.breakdown?.taskswitch?.task_switch_accuracy??1)*100)}%`}
               good={(adhd?.breakdown?.taskswitch?.task_switch_accuracy??1)>=0.6}/>
        </div>
      </div>

      {/* Dyslexia — ENHANCED with phonetic breakdown */}
      <div className="card mb-4">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="section-title">Dyslexie</h2>
          <span className="ml-auto"><RiskBadge level={dyslexia?.level}/></span>
        </div>
        <ScoreBar score={dyslexia?.score??0} level={dyslexia?.level}/>

        {/* Phonetic detail — NEW from AFLucas-inspired scorer */}
        {(db.reversal_rate != null || db.phonetic_error_rate != null) && (
          <div className="mt-3">
            <Row label="Taux d'erreur"
                 value={`${Math.round((db.error_rate??0)*100)}%`}
                 good={(db.error_rate??0)<0.3}/>
            <Row label="Inversions de lettres (b↔d, p↔q)"
                 value={`${Math.round((db.reversal_rate??0)*100)}%`}
                 good={(db.reversal_rate??0)<0.1}/>
            <Row label="Confusions phonétiques"
                 value={`${Math.round((db.phonetic_error_rate??0)*100)}%`}
                 good={(db.phonetic_error_rate??0)<0.15}/>
            <Row label="Hésitations extrêmes"
                 value={`${Math.round((db.extreme_hesitation_rate??0)*100)}%`}
                 good={(db.extreme_hesitation_rate??0)<0.2}/>
            <Row label="Similarité moyenne des erreurs"
                 value={`${Math.round((db.avg_similarity??1)*100)}%`}
                 good={(db.avg_similarity??1)>0.7}/>
          </div>
        )}

        {/* Writing task detail */}
        {writingDetail && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-xs font-bold text-gray-500 mb-2">Tâche d'écriture</p>
            <Row label="Similarité phrases"
                 value={`${Math.round((writingDetail.avg_similarity??1)*100)}%`}
                 good={(writingDetail.avg_similarity??1)>0.8}/>
            <Row label="Taux d'erreur mots"
                 value={`${Math.round((writingDetail.avg_word_error_rate??0)*100)}%`}
                 good={(writingDetail.avg_word_error_rate??0)<0.2}/>
            {writingDetail.reversals_found?.length > 0 && (
              <div className="bg-yellow-50 rounded-xl p-2 mt-2">
                <p className="text-xs font-bold text-yellow-700">
                  Inversions détectées : {writingDetail.reversals_found.join(', ')}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dyscalculia */}
      {dyscalculia && (
        <div className="card mb-4">
          <div className="flex items-center gap-2 mb-3">
            
            <h2 className="section-title">Dyscalculie</h2>
            <span className="ml-auto"><RiskBadge level={dyscalculia?.level}/></span>
          </div>
          <ScoreBar score={dyscalculia?.score??0} level={dyscalculia?.level}/>
          {dyscalculia?.breakdown && (
            <div className="mt-3">
              <Row label="Taux d'erreur"
                   value={`${Math.round((dyscalculia.breakdown.error_rate??0)*100)}%`}
                   good={(dyscalculia.breakdown.error_rate??0)<0.3}/>
              <Row label="Inversions de chiffres (12↔21)"
                   value={`${Math.round((dyscalculia.breakdown.digit_reversal_rate??0)*100)}%`}
                   good={(dyscalculia.breakdown.digit_reversal_rate??0)<0.1}/>
              <Row label="Temps moyen par question"
                   value={`${dyscalculia.breakdown.avg_latency_ms??0} ms`}
                   good={(dyscalculia.breakdown.avg_latency_ms??0)<4000}/>
            </div>
          )}
        </div>
      )}

      {/* Medical confirmation */}
      {adhd?.level==='high' && !result.medicalConfirmation && (
        <div className="card mb-4 bg-yellow-50 border-2 border-yellow-300">
          <div className="flex gap-3">
            
            <div>
              <p className="font-bold text-yellow-700">Confirmation médicale requise</p>
              <p className="text-sm text-yellow-700 mt-0.5">
                Le médecin doit confirmer avant l'activation du programme TDAH.
              </p>
              <button className="mt-2 text-sm font-bold text-blue-600 hover:underline"
                      onClick={() => navigate('/doctor')}>
                Aller au portail médecin →
              </button>
            </div>
          </div>
        </div>
      )}

      {result.medicalConfirmation && (
        <div className={`card mb-4 border-2 ${
          result.medicalConfirmation.confirmed
            ? 'bg-green-50 border-green-300'
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex gap-3">
            <span className="text-2xl">
              {result.medicalConfirmation.confirmed ? 'CONFIRMÉ' : 'NON CONFIRMÉ'}
            </span>
            <div>
              <p className={`font-bold ${result.medicalConfirmation.confirmed?'text-green-700':'text-red-700'}`}>
                TDAH {result.medicalConfirmation.confirmed ? 'CONFIRMÉ' : 'NON CONFIRMÉ'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {result.medicalConfirmation.doctor} ·{' '}
                {new Date(result.medicalConfirmation.reviewedAt).toLocaleString('fr-FR')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Intervention link if high risk */}
      {(isHighRisk || result.medicalConfirmation?.confirmed) && (
        <div className="card mb-4 bg-blue-50 border-2 border-blue-200">
          <div className="flex gap-3 items-center">
            
            <div className="flex-1">
              <p className="font-bold text-blue-700">Programme d'intervention disponible</p>
              <p className="text-sm text-gray-500 mt-0.5">
                Accédez aux exercices personnalisés adaptés au profil de {childName}.
              </p>
            </div>
            <button className="btn-primary text-sm px-4 py-2"
                    onClick={() => navigate('/intervention')}>
              Démarrer →
            </button>
          </div>
        </div>
      )}

      {/* IA Analysis — Brain.js + Groq */}
      <div className="mb-4">
        <h2 className="font-bold text-xl text-blue-900 mb-3 flex items-center gap-2">
          Analyse par Intelligence Artificielle
        </h2>
        <AIAnalysis result={result} />
      </div>

      {/* Disclaimer */}
      <div className="bg-gray-50 rounded-2xl p-4 mb-6 text-center">
        <p className="text-xs text-gray-400">
          Educare est un outil de dépistage uniquement et ne constitue pas un diagnostic médical.
          Tout résultat doit être confirmé par un professionnel de santé.
        </p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3 pb-8">
        <button className="btn-primary col-span-2" onClick={() => navigate('/screening')}>
          Nouvelle séance
        </button>
        <button className="btn-secondary" onClick={() => navigate(ROLE_HOME[user?.role] ?? '/')}>
          Tableau de bord
        </button>
        <button className="btn-secondary"
          onClick={() => exportReportPDF({ result, childName, childGrade: result.grade, date: result.date })}>
          Exporter PDF
        </button>
        <button className="btn-secondary" onClick={() => navigate('/intervention')}>
          Programme d'intervention
        </button>
        <button className="btn-secondary" onClick={() => navigate('/settings')}>
          Paramètres
        </button>
      </div>
    </div>
  )
}
