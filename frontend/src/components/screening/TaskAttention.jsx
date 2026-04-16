import { useState, useEffect, useRef, useCallback } from 'react'
import { clsx }     from 'clsx'
import { sound }    from '@/lib/sound'
import ProgressBar  from './ProgressBar'
import { useTimer } from '@/hooks/useTimer'

const DURATION = 60
const SHOW_MS  = 800
const INTER_MS = 600
const TOTAL    = 24
const GO_RATIO = 0.67

export default function TaskAttention({ onComplete }) {
  const [phase,     setPhase]     = useState('intro')
  const [circle,    setCircle]    = useState(null)
  const [feedback,  setFeedback]  = useState(null)
  const [started,   setStarted]   = useState(false)
  const [scoreDisp, setScoreDisp] = useState(0)
  const [starsDisp, setStarsDisp] = useState(0)

  const scoreRef    = useRef(0)
  const starsRef    = useRef(0)
  const dataRef     = useRef({ hits:0, misses:0, false_alarms:0, reaction_times_ms:[], log:[] })
  const trialIdx    = useRef(0)
  const trialStart  = useRef(0)
  const trialActive = useRef(false)
  const timeoutRef  = useRef(null)
  const runTrialRef = useRef(null)

  // endGame defined BEFORE handleExpire
  const endGame = useCallback(() => {
    clearTimeout(timeoutRef.current)
    trialActive.current = false
    setPhase('done')
    const d = dataRef.current
    onComplete?.({
      hits:              d.hits,
      misses:            d.misses,
      false_alarms:      d.false_alarms,
      reaction_times_ms: d.reaction_times_ms,
      hits_log:          d.log.filter(e => e.responded && e.isGo),
      misses_log:        d.log.filter(e => !e.responded && e.isGo),
      false_log:         d.log.filter(e => e.responded && !e.isGo),
      accuracy:          d.hits / Math.max(d.hits + d.misses, 1),
      score: scoreRef.current,
      stars: starsRef.current,
    })
  }, [onComplete])

  const handleExpire = useCallback(() => endGame(), [endGame])
  const { timeLeft, start, pct } = useTimer(DURATION, handleExpire)
  const timerColor = pct > 40 ? 'blue' : pct > 20 ? 'yellow' : 'red'

  const runTrial = useCallback(() => {
    if (trialIdx.current >= TOTAL) { endGame(); return }
    const isGo = Math.random() < GO_RATIO
    trialIdx.current++
    trialActive.current = true
    trialStart.current  = Date.now()
    setCircle({ isGo })
    setFeedback(null)

    timeoutRef.current = setTimeout(() => {
      if (!trialActive.current) return
      trialActive.current = false
      const d = dataRef.current
      if (isGo) {
        d.misses++
        d.log.push({ isGo, responded: false })
        setFeedback('miss')
        scoreRef.current = Math.max(0, scoreRef.current - 5)
        setScoreDisp(scoreRef.current)
      } else {
        d.log.push({ isGo, responded: false })
        setFeedback('cr')
      }
      setCircle(null)
      timeoutRef.current = setTimeout(() => runTrialRef.current?.(), INTER_MS)
    }, SHOW_MS)
  }, [endGame])

  useEffect(() => { runTrialRef.current = runTrial }, [runTrial])

  const handleTap = useCallback(() => {
    if (!trialActive.current || !circle) return
    clearTimeout(timeoutRef.current)
    trialActive.current = false
    const rt = Date.now() - trialStart.current
    const d  = dataRef.current

    if (circle.isGo) {
      d.hits++
      d.reaction_times_ms.push(rt)
      d.log.push({ isGo: true, responded: true, rt_ms: rt })
      setFeedback('hit')
      scoreRef.current += 10
      setScoreDisp(scoreRef.current)
      if (rt < 600) {
        starsRef.current = Math.min(3, starsRef.current + 1)
        setStarsDisp(starsRef.current)
      }
      try { sound.correct() } catch {}
    } else {
      d.false_alarms++
      d.log.push({ isGo: false, responded: true, rt_ms: rt })
      setFeedback('false')
      scoreRef.current = Math.max(0, scoreRef.current - 10)
      setScoreDisp(scoreRef.current)
      try { sound.wrong() } catch {}
    }
    setCircle(null)
    timeoutRef.current = setTimeout(() => runTrialRef.current?.(), INTER_MS)
  }, [circle])

  function startGame() {
    setStarted(true)
    setPhase('playing')
    start()
    setTimeout(() => runTrialRef.current?.(), 500)
  }

  useEffect(() => () => clearTimeout(timeoutRef.current), [])

  const FB = {
    hit:   { text: 'Super ! 🎉',     cls: 'text-green-700'  },
    miss:  { text: 'Raté ! 😅',      cls: 'text-yellow-700' },
    false: { text: 'Attention ! 🙈', cls: 'text-red-700'    },
    cr:    { text: 'Bien ! ✋',      cls: 'text-green-700'  },
  }

  // ── INTRO ────────────────────────────────────────────────────
  if (phase === 'intro') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-slide-up">
        <div className="text-7xl mb-4">🎯</div>
        <h1 className="page-title mb-3">Touche / Stop !</h1>
        <p className="text-xl text-gray-500 mb-6 leading-relaxed">
          Touche le cercle <strong className="text-blue-600">BLEU</strong> rapidement !<br/>
          <strong className="text-red-500">STOP</strong> si le cercle est rouge !
        </p>
        <div className="flex justify-center gap-6 mb-8">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-blue-600 mx-auto mb-2"/>
            <p className="text-sm font-bold text-blue-600">👆 Touche !</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-red-500 mx-auto mb-2"/>
            <p className="text-sm font-bold text-red-500">✋ Stop !</p>
          </div>
        </div>
        <button className="btn-primary w-full text-xl py-4" onClick={startGame}>
          C'est parti ! 🚀
        </button>
      </div>
    </div>
  )

  // ── DONE ─────────────────────────────────────────────────────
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

  // ── PLAYING ──────────────────────────────────────────────────
  return (
    <div className="w-full animate-slide-up">
      <ProgressBar value={pct} max={100} color={timerColor} className="mb-4"
        label={`⏱ ${timeLeft}s — Essai ${Math.min(trialIdx.current + 1, TOTAL)}/${TOTAL}`}/>

      <div
        className="w-full min-h-64 flex flex-col items-center justify-center gap-6
                   cursor-pointer select-none"
        onClick={handleTap}
        role="button" tabIndex={0}
        onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && handleTap()}
        aria-label="Zone de jeu"
      >
        <div className="h-48 flex items-center justify-center">
          {circle ? (
            <div className={clsx(
              'w-40 h-40 rounded-full shadow-lg animate-pop-in',
              circle.isGo ? 'bg-blue-600' : 'bg-red-500'
            )}/>
          ) : (
            <div className="w-40 h-40 rounded-full bg-blue-50
                            border-4 border-dashed border-blue-200"/>
          )}
        </div>

        <div className="h-10 flex items-center justify-center">
          {feedback && (
            <p className={clsx('font-bold text-2xl animate-pop-in', FB[feedback]?.cls)}>
              {FB[feedback]?.text}
            </p>
          )}
        </div>
      </div>

      {/* Stars + score */}
      <div className="flex items-center justify-center gap-4 mt-4">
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
  )
}
