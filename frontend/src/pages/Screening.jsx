import { useState, useRef }       from 'react'
import { useNavigate }             from 'react-router-dom'
import { useAuth }                 from '@/context/AuthContext'
import TaskReading                 from '@/components/screening/TaskReading'
import TaskMemory                  from '@/components/screening/TaskMemory'
import TaskAttention               from '@/components/screening/TaskAttention'
import TaskSwitch                  from '@/components/screening/TaskSwitch'
import TaskDyscalculia             from '@/components/screening/TaskDyscalculia'
import TaskWriting                 from '@/components/screening/TaskWriting'
import { screeningService }        from '@/services/screening.service'
import { notifyFromResult }        from '@/lib/notifications'
import { sound }                   from '@/lib/sound'
import {
  scoreADHD, scoreDyslexia,
} from '@/lib/scoring'

// ── 6-task pipeline ───────────────────────────────────────────
const PIPELINE = [
  { key:'reading',   label:'Lecture',          emoji:'📚', sub:'Trouve le bon mot !',                  component: TaskReading   },
  { key:'writing',   label:'Écriture',         emoji:'✍️',  sub:'Lis et écris la phrase de mémoire !', component: TaskWriting   },
  { key:'memory',    label:'Mémoire',          emoji:'🧠', sub:'Répète la séquence de couleurs !',     component: TaskMemory    },
  { key:'attention', label:'Touche / Stop',    emoji:'🎯', sub:'Touche le cercle bleu, pas le rouge !',component: TaskAttention },
  { key:'taskswitch',   label:'Formes & Couleurs', emoji:'🔀', sub:'La règle change parfois !',            component: TaskSwitch      },
  { key:'dyscalculia', label:'Chiffres Magiques', emoji:'🔢', sub:'Compare et calcule les nombres !',  component: TaskDyscalculia },
]

// ── Transition screen ─────────────────────────────────────────
function Transition({ task, step, total, onNext }) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-pop-in">
        <div className="flex justify-center gap-2 mb-6">
          {Array.from({length:total}).map((_,i) => (
            <div key={i} className={`w-3 h-3 rounded-full transition-all ${
              i < step-1 ? 'bg-green-500' : i===step-1 ? 'bg-blue-500 scale-125' : 'bg-gray-200'
            }`}/>
          ))}
        </div>
        <div className="text-7xl mb-4">{task.emoji}</div>
        <p className="text-sm font-bold text-blue-400 uppercase tracking-widest mb-1">
          Activité {step} / {total}
        </p>
        <h2 className="page-title mb-2">{task.label}</h2>
        <p className="text-gray-500 text-xl mb-8">{task.sub}</p>
        <button className="btn-primary w-full text-2xl py-5" onClick={onNext}>
          Commencer ! 🚀
        </button>
      </div>
    </div>
  )
}

export default function Screening() {
  const { user }  = useAuth()
  const navigate  = useNavigate()
  const [phase,   setPhase]   = useState('setup')
  const [taskIdx, setTaskIdx] = useState(0)
  const [child,   setChild]   = useState({
    name: user?.name ?? '',
    age:  user?.age  ?? '',
  })
  const gameData = useRef({})

  function handleSetup(e) {
    e.preventDefault()
    setPhase('transition')
  }

  function handleGameDone(data) {
    gameData.current[PIPELINE[taskIdx].key] = data
    if (taskIdx + 1 >= PIPELINE.length) {
      finishSession()
    } else {
      setTaskIdx(i => i + 1)
      setPhase('transition')
    }
  }

  function finishSession() {
    const d = gameData.current

    // ADHD from attention + memory + taskswitch
    const adhd = scoreADHD(
      d.attention  ?? {},
      d.memory     ?? {},
      d.taskswitch ?? {},
    )

    // Dyslexia from reading + writing (both contribute to score)
    const readingSignals = {
      ...(d.reading ?? {}),
      // Combine reversal signals from reading AND writing tasks
      reversal_rate: ((d.reading?.reversal_rate ?? 0) +
                      (d.writing?.reversal_rate  ?? 0)) / 2,
      // Pass writing task signals directly into dyslexia scorer
      writing_similarity:      d.writing?.avg_similarity      ?? 1,
      writing_word_error_rate: d.writing?.avg_word_error_rate ?? 0,
    }
    const dyslexia = scoreDyslexia(readingSignals)

    const totalScore = PIPELINE.reduce((sum, t) => sum + (d[t.key]?.score ?? 0), 0)
    const maxStars   = Math.max(...PIPELINE.map(t => d[t.key]?.stars ?? 0), 0)

    // Dyscalculia signals
    const dyscalcData = d.dyscalculia ?? {}
    const dyscalculia = {
      score: Math.min(1, (dyscalcData.error_rate??0)*0.5 +
        (dyscalcData.digit_reversal_rate??0)*0.3 +
        (dyscalcData.hesitation_rate??0)*0.2),
      level: (dyscalcData.error_rate??0) > 0.6 ? 'high' :
             (dyscalcData.error_rate??0) > 0.35 ? 'moderate' : 'low',
      breakdown: {
        error_rate:          dyscalcData.error_rate ?? 0,
        digit_reversal_rate: dyscalcData.digit_reversal_rate ?? 0,
        avg_latency_ms:      dyscalcData.avg_latency_ms ?? 0,
      }
    }

    const result = {
      id:        Date.now().toString(36),
      date:      new Date().toISOString(),
      childName: child.name,
      age:       child.age,
      adhd, dyslexia,
      score: Math.round(totalScore),
      stars: maxStars,
      taskScores: PIPELINE.map(t => ({
        label: t.label,
        emoji: t.emoji,
        score: Math.round(d[t.key]?.score ?? 0),
        stars: d[t.key]?.stars ?? 0,
      })),
      dyscalculia,
      writingDetail: d.writing ? {
        avg_similarity:     d.writing.avg_similarity,
        reversals_found:    d.writing.reversals_found,
        avg_word_error_rate:d.writing.avg_word_error_rate,
      } : null,
    }

    screeningService.saveResultLocal(result)
    try { localStorage.setItem('educare_last_result', JSON.stringify(result)) } catch {}
    notifyFromResult({ childName: child.name, adhd: result.adhd, dyslexia: result.dyslexia })
    try { sound.fanfare() } catch {}
    navigate('/results')
  }

  const task          = PIPELINE[taskIdx]
  const GameComponent = task?.component

  // ── Setup form ────────────────────────────────────────────
  if (phase === 'setup') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full animate-slide-up">
        <div className="text-center mb-6">
          <div className="text-6xl mb-3">🦉</div>
          <h1 className="page-title">Bonjour !</h1>
          <p className="text-gray-500 mt-1">Dis-nous comment tu t'appelles</p>
        </div>
        <form onSubmit={handleSetup} className="space-y-4">
          <div>
            <label className="block font-bold text-blue-700 mb-1">Ton prénom *</label>
            <input type="text" required placeholder="ex : Lucas"
              value={child.name}
              onChange={e => setChild(p => ({...p, name: e.target.value}))}
              className="w-full border-2 border-blue-200 rounded-xl px-4 py-3 text-xl
                         font-semibold focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block font-bold text-blue-700 mb-1">Âge</label>
            <select value={child.age} onChange={e => setChild(p => ({...p, age: e.target.value}))}
              className="w-full border-2 border-blue-200 rounded-xl px-4 py-3 font-semibold
                         focus:outline-none focus:border-blue-500 bg-white">
              <option value="">—</option>
              {[7,8,9,10,11,12].map(a => <option key={a}>{a} ans</option>)}
            </select>
          </div>

          {/* Task preview */}
          <div className="bg-blue-50 rounded-xl p-3 text-sm text-blue-700">
            <p className="font-bold mb-2">🎮 {PIPELINE.length} activités t'attendent !</p>
            <div className="flex flex-wrap gap-1.5">
              {PIPELINE.map(t => (
                <span key={t.key} className="bg-white border border-blue-200 rounded-lg
                                             px-2 py-0.5 text-xs font-semibold">
                  {t.emoji} {t.label}
                </span>
              ))}
            </div>
            <p className="text-gray-400 mt-2 text-xs">Durée totale : environ 10 minutes</p>
          </div>

          <button type="submit" className="btn-primary w-full text-2xl py-5">
            C'est parti ! 🚀
          </button>
        </form>
        <p className="text-center text-xs text-gray-400 mt-4">
          🔒 Tes réponses sont privées.
        </p>
      </div>
    </div>
  )

  if (phase === 'transition') return (
    <Transition task={task} step={taskIdx + 1} total={PIPELINE.length}
      onNext={() => setPhase('playing')} />
  )

  if (phase === 'playing' && GameComponent) return (
    <GameComponent onComplete={handleGameDone} />
  )

  return null
}
