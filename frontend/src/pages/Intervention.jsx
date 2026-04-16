import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { screeningService } from '@/services/screening.service'
import RiskBadge from '@/components/results/RiskBadge'

// ── Program definitions ───────────────────────────────────────
const PROGRAMS = {
  dyslexia: {
    id: 'dyslexia', title: 'Programme Dyslexie',
     color: 'blue',
    bg: 'bg-blue-50', border: 'border-blue-200',
    description: 'Phonétique, lecture guidée et jeux de mots adaptés.',
    unlockCondition: r => r?.dyslexia?.level !== 'low',
    lockReason: 'Disponible si risque dyslexie modéré ou élevé',
    sessions: [
      { week: 1, title: 'Phonèmes & syllabes', duration: '20 min', activities: [
        {  name: 'Jeu de syllabes',        desc: 'Assemble des syllabes pour former des mots' },
        {  name: 'Écoute phonétique',       desc: 'Identifie les sons dans les mots' },
        {   name: 'Tracé des lettres b/d',  desc: 'Entraîne-toi sur les lettres souvent inversées' },
      ]},
      { week: 2, title: 'Lecture guidée', duration: '25 min', activities: [
        {  name: 'Lecture à voix haute',    desc: 'Lis un texte court avec aide audio' },
        {  name: 'Cherche les erreurs',      desc: 'Trouve les mots mal orthographiés' },
        {  name: 'Mots croisés phonétiques', desc: 'Complète avec des sons similaires' },
      ]},
      { week: 3, title: 'Compréhension écrite', duration: '25 min', activities: [
        {  name: 'Questions sur le texte',  desc: 'Réponds aux questions de compréhension' },
        {  name: 'Illustre l\'histoire',    desc: 'Dessine ce que tu as lu' },
        {  name: 'Dictée adaptée',           desc: 'Écoute et écris les mots simples' },
      ]},
    ],
  },
  adhd: {
    id: 'adhd', title: 'Programme TDAH',
     color: 'yellow',
    bg: 'bg-yellow-50', border: 'border-yellow-200',
    description: 'Concentration, gestion des tâches et autorégulation.',
    unlockCondition: r => r?.adhd?.level === 'high' && r?.medicalConfirmation?.confirmed,
    lockReason: 'Confirmation médicale requise',
    sessions: [
      { week: 1, title: 'Focus & attention', duration: '20 min', activities: [
        {  name: 'Micro-sessions de focus',  desc: 'Reste concentré 3 minutes sur une tâche' },
        {  name: 'Respiration guidée',        desc: 'Exercice de calme de 2 minutes' },
        {   name: 'Chronomètre de tâche',     desc: 'Complète une tâche en temps limité' },
      ]},
      { week: 2, title: 'Organisation', duration: '25 min', activities: [
        {  name: 'Décompose la tâche',       desc: 'Divise un grand travail en petites étapes' },
        {  name: 'Liste de vérification',    desc: 'Coche les étapes au fur et à mesure' },
        {  name: 'Jeu de récompense',        desc: 'Gagne des points en finissant les tâches' },
      ]},
      { week: 3, title: 'Autorégulation', duration: '30 min', activities: [
        {  name: 'Bilan émotionnel',         desc: 'Comment je me sens aujourd\'hui ?' },
        {  name: 'Jeu d\'inhibition',        desc: 'Stop — ne réagis pas trop vite !' },
        {  name: 'Mon journal du jour',      desc: 'Écris une chose dont tu es fier' },
      ]},
    ],
  },
  dyscalculia: {
    id: 'dyscalculia', title: 'Programme Dyscalculie',
     color: 'green',
    bg: 'bg-green-50', border: 'border-green-200',
    description: 'Visualisation des nombres, lignes numériques et maths rythmiques.',
    unlockCondition: r => r?.dyscalculia?.level !== 'low',
    lockReason: 'Disponible si risque dyscalculie modéré ou élevé',
    sessions: [
      { week: 1, title: 'Représentation des quantités', duration: '20 min', activities: [
        {  name: 'Ligne numérique',          desc: 'Positionne les nombres sur la ligne' },
        {  name: 'Compter avec les doigts',  desc: 'Techniques de comptage tactile' },
        {  name: 'Jeu de dés',               desc: 'Reconnais les quantités rapidement' },
      ]},
      { week: 2, title: 'Calcul visuel', duration: '25 min', activities: [
        {  name: 'Blocs de calcul',          desc: 'Additionne et soustrait avec des blocs' },
        {  name: 'Tables en rythme',         desc: 'Apprends les tables avec une mélodie' },
        {   name: 'Carte des nombres',       desc: 'Visualise les relations entre nombres' },
      ]},
    ],
  },
}

// ── Activity item ─────────────────────────────────────────────
function ActivityItem({ activity, done, onToggle }) {
  return (
    <div
      onClick={onToggle}
      className="flex items-center gap-3 p-3 rounded-xl cursor-pointer
                 hover:bg-gray-50 transition-colors"
    >
      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center
                       shrink-0 transition-all text-sm font-bold
                       ${done ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 text-transparent'}`}>
        {done && <span className="text-green-600 text-xs font-bold">OK</span>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`font-semibold text-sm ${done ? 'line-through text-gray-400' : 'text-gray-800'}`}>
            {activity.name}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">{activity.desc}</p>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────
export default function Intervention() {
  const navigate    = useNavigate()
  const [programs,  setPrograms]  = useState(PROGRAMS)
  const [active,    setActive]    = useState(null)
  const [progress,  setProgress]  = useState({})   // { programId: { weekIdx_actIdx: bool } }

  const { user } = useAuth()

  // Load result based on role:
  // - Child/Parent: use their own last result
  // - Teacher/Doctor: find the WORST-CASE result from all history
  //   so programs unlock if ANY student needs them
  let result = null
  try {
    const isTeacherOrDoctor = user?.role === 'teacher' || user?.role === 'doctor'

    if (isTeacherOrDoctor) {
      const history = screeningService.getHistoryLocal()
      if (history.length > 0) {
        // Use the highest-risk student profile to unlock programs
        const worst = history.reduce((worst, h) => {
          const hScore = (h.adhd?.score ?? 0) + (h.dyslexia?.score ?? 0) + (h.dyscalculia?.score ?? 0)
          const wScore = (worst.adhd?.score ?? 0) + (worst.dyslexia?.score ?? 0) + (worst.dyscalculia?.score ?? 0)
          return hScore > wScore ? h : worst
        }, history[0])
        result = worst
      }
    } else {
      const raw = localStorage.getItem('educare_last_result')
      result = raw ? JSON.parse(raw) : null
    }
  } catch { result = null }

  function isUnlocked(prog) {
    // Teacher and doctor: all programs always accessible
    if (user?.role === 'teacher' || user?.role === 'doctor') return true
    return prog.unlockCondition(result)
  }

  function toggleActivity(programId, weekIdx, actIdx) {
    const key = `${weekIdx}_${actIdx}`
    setProgress(prev => ({
      ...prev,
      [programId]: {
        ...(prev[programId] ?? {}),
        [key]: !(prev[programId]?.[key]),
      },
    }))
  }

  function isDone(programId, weekIdx, actIdx) {
    return !!progress[programId]?.[`${weekIdx}_${actIdx}`]
  }

  function completionPct(prog) {
    const all   = prog.sessions.flatMap((s, si) => s.activities.map((_, ai) => `${si}_${ai}`))
    const done  = all.filter(k => progress[prog.id]?.[k]).length
    return all.length ? Math.round((done / all.length) * 100) : 0
  }

  // ── Detail view ────────────────────────────────────────────
  if (active) {
    const prog = programs[active]
    const pct  = completionPct(prog)
    return (
      <div className="max-w-xl mx-auto animate-fade-in">
        <button
          onClick={() => setActive(null)}
          className="flex items-center gap-2 text-blue-600 font-bold mb-4 hover:underline"
        >
          ← Retour aux programmes
        </button>

        <h1 className="page-title mb-2">{prog.title}</h1>
        <p className="text-gray-500 mb-5">{prog.description}</p>

        {/* Global progress */}
        <div className="mb-6">
          <div className="flex justify-between text-sm font-semibold text-gray-600 mb-1">
            <span>Progression globale</span>
            <span className="text-green-700 font-bold">{pct}%</span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full progress-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Sessions */}
        <div className="space-y-4 pb-8">
          {prog.sessions.map((session, si) => {
            const doneCnt = session.activities.filter((_,ai) => isDone(prog.id, si, ai)).length
            return (
              <div key={si} className="card">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="font-bold text-blue-700 text-lg">
                      Semaine {session.week} · {session.title}
                    </h2>
                    <p className="text-xs text-gray-400">
                      {session.duration} · {doneCnt}/{session.activities.length} activités
                    </p>
                  </div>
                  {doneCnt === session.activities.length && (
                    <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      Complet
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {session.activities.map((act, ai) => (
                    <ActivityItem
                      key={ai}
                      activity={act}
                      done={isDone(prog.id, si, ai)}
                      onToggle={() => toggleActivity(prog.id, si, ai)}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // ── Program list ───────────────────────────────────────────
  return (
    <div className="max-w-xl mx-auto animate-fade-in">
      <h1 className="page-title mb-2">Programmes d'intervention</h1>
      <p className="text-gray-500 mb-5">
        Programmes personnalisés basés sur les résultats du dépistage.
      </p>

      {/* Current risk */}
      {result && (
        <div className="card bg-blue-50 border-2 border-blue-100 mb-6">
          <p className="font-bold text-blue-700 mb-2">Profil de l'enfant</p>
          <div className="flex flex-wrap gap-2">
            <RiskBadge level={result.adhd?.level}     label="TDAH"     />
            <RiskBadge level={result.dyslexia?.level} label="Dyslexie" />
            {result.medicalConfirmation?.confirmed && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full
                               text-sm font-bold bg-green-100 text-green-700">
                Confirmé par le médecin
              </span>
            )}
          </div>
        </div>
      )}

      {!result && (
        <div className="card text-center py-10 mb-6">
          
          <p className="text-gray-500 mb-4">
            Effectue d'abord une séance de dépistage.
          </p>
          <button className="btn-primary" onClick={() => navigate('/screening')}>
            Lancer une séance
          </button>
        </div>
      )}

      {/* Program cards */}
      <div className="space-y-4 pb-8">
        {Object.values(programs).map(prog => {
          const unlocked = isUnlocked(prog)
          const pct      = completionPct(prog)
          const totalAct = prog.sessions.flatMap(s => s.activities).length

          return (
            <div
              key={prog.id}
              onClick={() => unlocked && setActive(prog.id)}
              className={`bg-white rounded-2xl shadow-lg p-5 border-2 transition-all duration-200
                ${unlocked
                  ? `${prog.border} cursor-pointer hover:shadow-xl hover:-translate-y-0.5`
                  : 'border-gray-100 opacity-60 cursor-not-allowed'}`}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className={`w-3 h-full min-h-[60px] rounded-l-xl ${prog.bg.replace("bg-","bg-")} shrink-0`}/>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h2 className="font-bold text-blue-900 text-lg">{prog.title}</h2>
                    {!unlocked && <span className="text-lg"></span>}
                    {unlocked && (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                        ${prog.color === 'blue'   ? 'bg-blue-100   text-blue-700'   : ''}
                        ${prog.color === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                        ${prog.color === 'green'  ? 'bg-green-100  text-green-700'  : ''}`}>
                        Disponible
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-3 leading-relaxed">{prog.description}</p>

                  {unlocked ? (
                    <>
                      <div className="flex justify-between text-xs text-gray-400 mb-1">
                        <span>{prog.sessions.length} semaines · {totalAct} activités</span>
                        <span className="font-bold text-green-700">{pct}% complété</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full progress-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-gray-400 italic">
                       {prog.lockReason}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <p className="text-center text-xs text-gray-400 pb-6 leading-relaxed">
        Les programmes s'adaptent aux résultats de chaque séance.<br/>
        La confirmation médicale est obligatoire pour le programme TDAH.
      </p>
    </div>
  )
}
