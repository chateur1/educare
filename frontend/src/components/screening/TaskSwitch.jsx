/**
 * TaskSwitch — Formes & Couleurs (Cognitive Flexibility)
 * FIXED:
 *   - timeoutRef was used in useEffect but never declared → ReferenceError crash
 *   - endGame defined as useCallback before handleExpire references it
 *   - sound wrapped in try/catch
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { clsx }      from 'clsx'
import { sound }     from '@/lib/sound'
import ProgressBar   from './ProgressBar'
import { useTimer }  from '@/hooks/useTimer'

const SWITCH_EVERY  = 4
const TOTAL_TRIALS  = 20
const GAME_DURATION = 90

const RULES = [
  { id:'color', label:'Touche la forme ROUGE 🔴', emoji:'🔴', judge: s => s.color === 'red'   },
  { id:'shape', label:'Touche le CERCLE ⭕',       emoji:'⭕', judge: s => s.form  === 'circle' },
]

const COLOR_BG = { red:'bg-red-500', blue:'bg-blue-500', green:'bg-green-500', yellow:'bg-yellow-500' }
const COLOR_LT = { red:'bg-red-100', blue:'bg-blue-100', green:'bg-green-100', yellow:'bg-yellow-100' }

function makeShape(forceColor = null, forceForm = null) {
  const colors = ['red','blue','green','yellow']
  const forms  = ['circle','square','triangle']
  return {
    color: forceColor ?? colors[Math.floor(Math.random() * colors.length)],
    form:  forceForm  ?? forms[Math.floor(Math.random()  * forms.length)],
  }
}

/**
 * Generate 3 shapes — always guarantees at least ONE matches the current rule.
 * Without this, the child can't answer correctly if no shape fits the rule.
 */
function makeShapes(ruleId) {
  const positions = [0, 1, 2]
  // Shuffle positions and pick one for the guaranteed correct shape
  const correctPos = Math.floor(Math.random() * 3)
  const shapes = [makeShape(), makeShape(), makeShape()]

  if (ruleId === 'color') {
    // Guarantee at least one RED shape
    shapes[correctPos] = makeShape('red', null)
  } else if (ruleId === 'shape') {
    // Guarantee at least one CIRCLE
    shapes[correctPos] = makeShape(null, 'circle')
  }
  return shapes
}

function ShapeIcon({ shape, size = 'w-16 h-16' }) {
  const fillClass = {
    red:    'fill-red-500',
    blue:   'fill-blue-500',
    green:  'fill-green-500',
    yellow: 'fill-yellow-500',
  }[shape.color]

  if (shape.form === 'circle')
    return <div className={clsx(size, 'rounded-full', COLOR_BG[shape.color])} />
  if (shape.form === 'square')
    return <div className={clsx(size, 'rounded-lg', COLOR_BG[shape.color])} />
  return (
    <svg viewBox="0 0 80 80" className={size}>
      <polygon points="40,5 75,75 5,75" className={fillClass} />
    </svg>
  )
}

export default function TaskSwitch({ onComplete }) {
  const [phase,     setPhase]     = useState('intro')
  const [ruleIdx,   setRuleIdx]   = useState(0)
  const [shapes,    setShapes]    = useState([])
  const [feedback,  setFeedback]  = useState(null)
  const [trialIdx,  setTrialIdx]  = useState(0)
  const [switched,  setSwitched]  = useState(false)
  const [scoreDisp, setScoreDisp] = useState(0)
  const [starsDisp, setStarsDisp] = useState(0)

  // Refs
  const trialIdxRef = useRef(0)
  const scoreRef    = useRef(0)
  const starsRef    = useRef(0)
  const dataRef     = useRef({ reaction_times_ms:[], errors:0, switch_trials:0, switch_correct:0 })
  const tStart      = useRef(0)
  const timeoutRef  = useRef(null)   // FIX: was missing — caused ReferenceError

  // FIX: endGame defined as useCallback BEFORE handleExpire
  const endGame = useCallback(() => {
    setPhase('done')
    clearTimeout(timeoutRef.current)
    const d  = dataRef.current
    const sw = d.switch_trials > 0 ? d.switch_correct / d.switch_trials : 1
    onComplete?.({
      reaction_times_ms:    d.reaction_times_ms,
      errors:               d.errors,
      task_switch_accuracy: +sw.toFixed(2),
      score: scoreRef.current,
      stars: starsRef.current,
    })
  }, [onComplete])

  const handleExpire = useCallback(() => endGame(), [endGame])
  const { timeLeft, pct: timerPct, start } = useTimer(GAME_DURATION, handleExpire)
  const timerColor = timerPct > 40 ? 'blue' : timerPct > 20 ? 'yellow' : 'red'

  const nextTrial = useCallback((idx, prevRule) => {
    if (idx >= TOTAL_TRIALS) { endGame(); return }
    trialIdxRef.current = idx
    const newRule   = Math.floor(idx / SWITCH_EVERY) % RULES.length
    const didSwitch = newRule !== prevRule
    setSwitched(didSwitch)
    setRuleIdx(newRule)
    setFeedback(null)
    setShapes(makeShapes(RULES[newRule].id))
    setTrialIdx(idx)
    tStart.current = Date.now()
    if (didSwitch) dataRef.current.switch_trials++
  }, [endGame])

  function startGame() {
    setPhase('playing')
    start()
    nextTrial(0, 0)
  }

  const handleTap = useCallback((shapeIdx) => {
    if (phase !== 'playing') return
    const rt      = Date.now() - tStart.current
    const shape   = shapes[shapeIdx]
    const rule    = RULES[ruleIdx]
    const correct = rule.judge(shape)
    const d       = dataRef.current

    if (correct) {
      d.reaction_times_ms.push(rt)
      if (switched) d.switch_correct++
      scoreRef.current += (rt < 1000 ? 15 : 10)
      setScoreDisp(scoreRef.current)
      if (rt < 800) {
        starsRef.current = Math.min(3, starsRef.current + 1)
        setStarsDisp(starsRef.current)
      }
      setFeedback('correct')
      try { sound.correct() } catch {}
    } else {
      d.errors++
      scoreRef.current = Math.max(0, scoreRef.current - 5)
      setScoreDisp(scoreRef.current)
      setFeedback('wrong')
      try { sound.wrong() } catch {}
    }

    timeoutRef.current = setTimeout(
      () => nextTrial(trialIdxRef.current + 1, ruleIdx), 700
    )
  }, [phase, shapes, ruleIdx, switched, nextTrial])

  // Cleanup on unmount
  useEffect(() => () => clearTimeout(timeoutRef.current), [])

  const rule = RULES[ruleIdx]

  // ── INTRO ───────────────────────────────────────────────────
  if (phase === 'intro') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-slide-up">
        <div className="text-7xl mb-4">🔀</div>
        <h1 className="page-title mb-3">Formes & Couleurs !</h1>
        <p className="text-xl text-gray-500 mb-4 leading-relaxed">
          Touche la bonne forme ! La règle <strong>change</strong> parfois — lis-la bien !
        </p>
        <div className="space-y-2 mb-8 text-left">
          {RULES.map(r => (
            <div key={r.id} className="flex items-center gap-3 bg-blue-50 rounded-xl p-3">
              <span className="text-2xl">{r.emoji}</span>
              <span className="font-semibold text-blue-900">{r.label}</span>
            </div>
          ))}
        </div>
        <button className="btn-primary w-full text-xl py-4" onClick={startGame}>
          Je suis prêt ! 🔀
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
  return (
    <div className="min-h-[80vh] flex flex-col p-4">
      <ProgressBar value={timerPct} max={100} color={timerColor} className="mb-3"
        label={`⏱ ${timeLeft}s — Essai ${Math.min(trialIdx+1, TOTAL_TRIALS)} / ${TOTAL_TRIALS}`}/>

      <div className="flex-1 flex flex-col items-center justify-center gap-4">

        {/* Rule banner */}
        <div className={clsx(
          'w-full max-w-xs rounded-2xl p-3 text-center border-2',
          switched
            ? 'bg-yellow-100 border-yellow-400 animate-pop-in'
            : 'bg-blue-50 border-blue-200'
        )}>
          {switched && (
            <p className="font-bold text-yellow-700 text-sm mb-0.5">🔀 Nouvelle règle !</p>
          )}
          <p className={clsx('font-semibold',
            switched ? 'text-yellow-800 text-base' : 'text-blue-700')}>
            {rule.label}
          </p>
        </div>

        {/* Feedback */}
        <div className="h-10 flex items-center justify-center">
          {feedback === 'correct' && (
            <p className="font-bold text-2xl text-green-700 animate-pop-in">🎉 Bravo !</p>
          )}
          {feedback === 'wrong' && (
            <p className="font-bold text-2xl text-red-700 animate-pop-in">❌ Pas celle-là !</p>
          )}
        </div>

        {/* Shapes */}
        <div className="flex gap-5 items-center justify-center">
          {shapes.map((shape, i) => (
            <button
              key={i}
              onClick={() => handleTap(i)}
              aria-label={`${shape.color} ${shape.form}`}
              className={clsx(
                'w-24 h-24 rounded-2xl flex items-center justify-center',
                COLOR_LT[shape.color],
                'active:scale-90 hover:brightness-95 transition-all cursor-pointer',
              )}
            >
              <ShapeIcon shape={shape} size="w-14 h-14"/>
            </button>
          ))}
        </div>

        {/* Stars + score */}
        <div className="flex items-center gap-4 mt-2">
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
      </div>
    </div>
  )
}
