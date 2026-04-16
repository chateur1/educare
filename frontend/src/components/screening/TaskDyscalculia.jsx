/**
 * TaskDyscalculia — Number Sense & Arithmetic Fluency
 * FIXED:
 *   - Removed stale setScore() call (was referencing non-existent state)
 *   - Added intro + done phases (blank screen bug)
 *   - sound wrapped in try/catch
 */
import { useState, useRef, useCallback } from 'react'
import { clsx }   from 'clsx'
import { sound }  from '@/lib/sound'
import ProgressBar from './ProgressBar'

const QUESTIONS = [
  { type:'compare',    q:'Lequel est le plus grand ?',                correct:'b', label_a:'47',  label_b:'74'  },
  { type:'compare',    q:'Lequel est le plus grand ?',                correct:'b', label_a:'13',  label_b:'31'  },
  { type:'compare',    q:'Lequel est le plus petit ?',                correct:'a', label_a:'89',  label_b:'98'  },
  { type:'arithmetic', q:'3 + 5 = ?',                                correct:8,   opts:[6,8,9,7]              },
  { type:'arithmetic', q:'7 + 4 = ?',                                correct:11,  opts:[10,12,11,13]          },
  { type:'arithmetic', q:'9 - 3 = ?',                                correct:6,   opts:[5,6,7,12]             },
  { type:'arithmetic', q:'6 × 2 = ?',                                correct:12,  opts:[8,10,12,14]           },
  { type:'count',      q:'Combien de ⭐ ?', items:'⭐'.repeat(7),   correct:7,   opts:[5,6,7,8]              },
  { type:'count',      q:'Combien de 🔵 ?', items:'🔵'.repeat(9),   correct:9,   opts:[7,8,9,10]             },
  { type:'sequence',   q:'Quel nombre vient après ?  2, 4, 6, 8, ...', correct:10, opts:[9,10,11,12]         },
  { type:'sequence',   q:'Quel nombre manque ?  5, __, 15, 20',      correct:10,  opts:[8,10,12,13]           },
]

export default function TaskDyscalculia({ onComplete }) {
  const [phase,     setPhase]     = useState('intro')
  const [qIdx,      setQIdx]      = useState(0)
  const [hint,      setHint]      = useState('')
  const [locked,    setLocked]    = useState(false)
  const [scoreDisp, setScoreDisp] = useState(0)
  const [starsDisp, setStarsDisp] = useState(0)

  const scoreRef = useRef(0)
  const starsRef = useRef(0)
  const logRef   = useRef([])
  const tStart   = useRef(Date.now())
  const shuffled = useRef({})

  const q = QUESTIONS[qIdx] ?? QUESTIONS[0]

  function getOpts(idx) {
    const question = QUESTIONS[idx]
    if (!question?.opts) return []
    if (!shuffled.current[idx]) {
      shuffled.current[idx] = [...question.opts].sort(() => Math.random() - 0.5)
    }
    return shuffled.current[idx]
  }

  const handleAnswer = useCallback((answer) => {
    if (locked) return
    setLocked(true)
    const lat = Date.now() - tStart.current
    const ok  = String(answer) === String(q.correct)

    logRef.current.push({ type: q.type, chosen: answer, correct: q.correct, ok, lat_ms: lat })

    if (!ok) {
      setHint(`✏️ La bonne réponse était : ${q.correct}`)
      try { sound.wrong() } catch {}
    } else {
      setHint('🎉 Bravo !')
      scoreRef.current += (lat < 3000 ? 20 : lat < 6000 ? 13 : 8)
      setScoreDisp(scoreRef.current)
      if (lat < 2500) {
        starsRef.current = Math.min(3, starsRef.current + 1)
        setStarsDisp(starsRef.current)
      }
      try { sound.correct() } catch {}
    }

    setTimeout(() => {
      setHint('')
      setLocked(false)
      if (qIdx + 1 >= QUESTIONS.length) {
        finishGame()
      } else {
        setQIdx(i => i + 1)
        tStart.current = Date.now()
      }
    }, 950)
  }, [locked, q, qIdx])

  function finishGame() {
    setPhase('done')
    const log    = logRef.current
    const n      = Math.max(log.length, 1)
    const errors = log.filter(e => !e.ok)
    const lats   = log.map(e => e.lat_ms)
    const avgLat = lats.reduce((a, b) => a + b, 0) / n
    const digRevs = log.filter(e =>
      e.type === 'compare' && !e.ok &&
      String(e.chosen) === String(e.correct).split('').reverse().join('')
    )
    onComplete?.({
      error_rate:          +(errors.length / n).toFixed(3),
      avg_latency_ms:      Math.round(avgLat),
      digit_reversal_rate: +(digRevs.length / n).toFixed(3),
      hesitation_rate:     +(lats.filter(l => l > 5000).length / n).toFixed(3),
      log,
      score: scoreRef.current,
      stars: starsRef.current,
    })
  }

  const Stars = () => (
    <div className="flex items-center gap-4">
      <div className="flex gap-1">
        {[1,2,3].map(i => (
          <span key={i} className={clsx('text-2xl',
            i <= starsDisp ? 'text-yellow-500' : 'text-gray-200')}>★</span>
        ))}
      </div>
      <span className="font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full text-sm">
        {scoreDisp} pts
      </span>
    </div>
  )

  // ── INTRO ───────────────────────────────────────────────────
  if (phase === 'intro') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-slide-up">
        <div className="text-7xl mb-4">🔢</div>
        <h1 className="page-title mb-3">Chiffres Magiques !</h1>
        <p className="text-xl text-gray-500 mb-6 leading-relaxed">
          Compare des nombres, résous de petits calculs et compte des objets !
        </p>
        <div className="bg-blue-50 rounded-2xl p-4 mb-6 text-left space-y-2 text-sm">
          <p className="text-gray-600">🔢 Comparer des nombres</p>
          <p className="text-gray-600">➕ Faire de petits calculs</p>
          <p className="text-gray-600">⭐ Compter des objets</p>
        </div>
        <button
          className="btn-primary w-full text-xl py-4"
          onClick={() => { setPhase('playing'); tStart.current = Date.now() }}>
          C'est parti ! 🚀
        </button>
      </div>
    </div>
  )

  // ── DONE ────────────────────────────────────────────────────
  if (phase === 'done') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-pop-in">
        <div className="text-7xl mb-3">🏅</div>
        <h2 className="page-title mb-4">Terminé !</h2>
        <div className="flex gap-1 justify-center mb-4">
          {[1,2,3].map(i => (
            <span key={i} className={clsx('text-5xl',
              i <= starsDisp ? 'text-yellow-500' : 'text-gray-200')}>★</span>
          ))}
        </div>
        <p className="text-gray-500 font-semibold">
          Score : <strong className="text-blue-700">{scoreDisp} pts</strong>
        </p>
      </div>
    </div>
  )

  // ── PLAYING ─────────────────────────────────────────────────
  const pct = Math.round((qIdx / QUESTIONS.length) * 100)

  if (q.type === 'compare') return (
    <div className="min-h-[80vh] flex flex-col p-4 animate-slide-up">
      <ProgressBar value={pct} max={100} color="blue"
        label={`Question ${qIdx + 1} / ${QUESTIONS.length}`} showPct className="mb-6"/>
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <p className="font-bold text-2xl text-blue-700 text-center">{q.q}</p>
        <div className="flex gap-6">
          {['a','b'].map(side => (
            <button key={side} onClick={() => handleAnswer(side)} disabled={locked}
              className={clsx(
                'w-36 h-36 rounded-2xl font-extrabold text-5xl border-2 transition-all',
                locked && side === String(q.correct)
                  ? 'bg-green-500 border-green-600 text-white scale-105'
                  : locked
                    ? 'opacity-40 bg-gray-100 border-gray-200'
                    : 'bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100 active:scale-95 cursor-pointer'
              )}>
              {side === 'a' ? q.label_a : q.label_b}
            </button>
          ))}
        </div>
        <div className="h-8 flex items-center justify-center">
          {hint && (
            <p className={clsx('font-bold text-xl',
              hint.startsWith('🎉') ? 'text-green-700' : 'text-yellow-700')}>
              {hint}
            </p>
          )}
        </div>
        <Stars/>
      </div>
    </div>
  )

  const opts = getOpts(qIdx)
  return (
    <div className="min-h-[80vh] flex flex-col p-4 animate-slide-up">
      <ProgressBar value={pct} max={100} color="blue"
        label={`Question ${qIdx + 1} / ${QUESTIONS.length}`} showPct className="mb-6"/>
      <div className="flex-1 flex flex-col items-center justify-center gap-5 max-w-sm mx-auto w-full">

        {q.items && (
          <div className="text-4xl text-center leading-relaxed bg-blue-50
                          rounded-2xl p-4 w-full border-2 border-blue-200">
            {q.items}
          </div>
        )}

        <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-5 w-full text-center">
          <p className="font-bold text-2xl text-blue-900">{q.q}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 w-full">
          {opts.map((opt, i) => (
            <button key={i} onClick={() => handleAnswer(opt)} disabled={locked}
              className={clsx(
                'font-bold text-3xl py-5 rounded-2xl border-2 transition-all select-none',
                locked && String(opt) === String(q.correct)
                  ? 'bg-green-500 border-green-600 text-white scale-105'
                  : locked
                    ? 'opacity-40 bg-gray-100 border-gray-200'
                    : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 active:scale-95 cursor-pointer'
              )}>
              {opt}
            </button>
          ))}
        </div>

        <div className="h-8 flex items-center justify-center">
          {hint && (
            <p className={clsx('font-bold text-xl',
              hint.startsWith('🎉') ? 'text-green-700' : 'text-yellow-700')}>
              {hint}
            </p>
          )}
        </div>
        <Stars/>
      </div>
    </div>
  )
}
