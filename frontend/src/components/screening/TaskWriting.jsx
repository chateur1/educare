/**
 * TaskWriting — Sentence Rewriting Task
 * FIXED:
 *   - cleanup() now called via useEffect on unmount
 *   - finishTask() uses refs not stale closure state
 *   - handleSubmit deps array complete
 *   - 'ready' phase auto-advances on first sentence
 */
import { useState, useRef, useCallback, useEffect } from 'react'
import { clsx }                                      from 'clsx'
import { sound }                                     from '@/lib/sound'
import { scoreSentenceRewrite }                      from '@/lib/scoring'
import ProgressBar                                   from './ProgressBar'

const SENTENCES = [
  { id: 1, text: 'Le chat mange du pain.',         difficulty: 1 },
  { id: 2, text: 'Le chien court dans le parc.',    difficulty: 1 },
  { id: 3, text: 'La petite fille lit un livre.',    difficulty: 2 },
  { id: 4, text: 'Mon papa boit du café le matin.',  difficulty: 2 },
  { id: 5, text: 'Les enfants jouent dans la cour.', difficulty: 2 },
]

const SHOW_MS = 4000
const TOTAL   = SENTENCES.length

export default function TaskWriting({ onComplete }) {
  const [phase,     setPhase]     = useState('intro')
  const [idx,       setIdx]       = useState(0)
  const [countdown, setCountdown] = useState(null)
  const [typed,     setTyped]     = useState('')
  const [feedback,  setFeedback]  = useState(null)

  // FIX: use refs for score/stars so finishTask always reads current values
  const scoreRef   = useRef(0)
  const starsRef   = useRef(0)
  const [scoreDisp, setScoreDisp] = useState(0)
  const [starsDisp, setStarsDisp] = useState(0)

  const rewrites  = useRef([])
  const inputRef  = useRef(null)
  const timerRef  = useRef(null)

  // FIX: cleanup on unmount
  useEffect(() => () => clearInterval(timerRef.current), [])

  const sentence = SENTENCES[idx] ?? SENTENCES[SENTENCES.length - 1]  // guard out-of-bounds

  const startSentence = useCallback(() => {
    setTyped('')
    setFeedback(null)
    setPhase('showing')
    let remaining = Math.ceil(SHOW_MS / 1000)
    setCountdown(remaining)

    clearInterval(timerRef.current) // prevent double interval
    timerRef.current = setInterval(() => {
      remaining--
      setCountdown(remaining)
      if (remaining <= 0) {
        clearInterval(timerRef.current)
        setPhase('typing')
        setCountdown(null)
        setTimeout(() => inputRef.current?.focus(), 100)
      }
    }, 1000)
  }, [])

  // FIX: no stale closure — doesn't capture score/stars from state
  const finishTask = useCallback(() => {
    setPhase('done')
    clearInterval(timerRef.current)
    const sims   = rewrites.current.map(r => r.similarity)
    const wers   = rewrites.current.map(r => r.word_error_rate)
    const allRev = rewrites.current.flatMap(r => r.reversals_found ?? [])
    const avgSim = sims.reduce((a, b) => a + b, 0) / Math.max(sims.length, 1)
    const avgWer = wers.reduce((a, b) => a + b, 0) / Math.max(wers.length, 1)
    onComplete?.({
      rewrites:            rewrites.current,
      avg_similarity:      +avgSim.toFixed(3),
      avg_word_error_rate: +avgWer.toFixed(3),
      reversals_found:     [...new Set(allRev)],
      reversal_rate:       +(allRev.length / Math.max(TOTAL, 1)).toFixed(3),
      score: scoreRef.current,
      stars: starsRef.current,
    })
  }, [onComplete])

  // FIX: complete deps array
  const handleSubmit = useCallback(() => {
    if (!typed.trim()) return
    const result = scoreSentenceRewrite(sentence.text, typed)
    rewrites.current.push(result)

    const good = result.similarity > 0.8
    setFeedback(good ? 'good' : (result.reversals_found?.length ?? 0) > 0 ? 'reversal' : 'errors')

    if (good) {
      scoreRef.current += 20
      setScoreDisp(scoreRef.current)
      if (result.similarity > 0.95) {
        starsRef.current = Math.min(3, starsRef.current + 1)
        setStarsDisp(starsRef.current)
      }
      try { sound.correct() } catch {}
    } else {
      try { sound.wrong() } catch {}
    }

    setTimeout(() => {
      setFeedback(null)
      if (idx + 1 >= TOTAL) {
        finishTask()
      } else {
        setIdx(i => i + 1)
        startSentence()
      }
    }, 1500)
  }, [typed, sentence, idx, startSentence, finishTask])

  const pct = Math.round((idx / TOTAL) * 100)

  if (phase === 'intro') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-slide-up">
        <div className="text-7xl mb-4">✍️</div>
        <h1 className="page-title mb-3">Lis et écris !</h1>
        <p className="text-xl text-gray-500 mb-6 leading-relaxed">
          Tu vas voir une phrase. Lis-la bien, puis écris-la de mémoire !
        </p>
        <div className="bg-blue-50 rounded-2xl p-4 mb-6 text-left space-y-2">
          <p className="text-sm font-bold text-blue-700">Exemple :</p>
          <p className="text-lg font-semibold text-blue-900">"Le soleil brille dans le ciel."</p>
          <p className="text-sm text-gray-500">→ La phrase disparaît → Tu l'écris de mémoire</p>
        </div>
        <button className="btn-primary w-full" onClick={startSentence}>
          Je suis prêt ! ✍️
        </button>
      </div>
    </div>
  )

  if (phase === 'done') return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center animate-pop-in">
        <div className="text-7xl mb-3">🏅</div>
        <h2 className="page-title mb-4">Terminé !</h2>
        <div className="flex gap-1 justify-center mb-4">
          {[1,2,3].map(i => (
            <span key={i} className={clsx('text-5xl', i <= starsDisp ? 'text-yellow-500' : 'text-gray-200')}>★</span>
          ))}
        </div>
        <p className="text-gray-500 font-semibold">
          Score : <strong className="text-blue-700">{scoreDisp} pts</strong>
        </p>
      </div>
    </div>
  )

  return (
    <div className="min-h-[80vh] flex flex-col p-4">
      <ProgressBar value={pct} max={100} color="blue"
        label={`Phrase ${idx + 1} / ${TOTAL}`} showPct className="mb-4"/>

      <div className="flex-1 flex flex-col items-center justify-center gap-6 max-w-lg mx-auto w-full">

        {phase === 'showing' && (
          <div className="w-full animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-bold text-blue-500">👀 Lis bien cette phrase !</p>
              <span className="text-sm font-bold text-orange-500 bg-orange-50 px-3 py-1 rounded-full">
                {countdown}s
              </span>
            </div>
            <div className="bg-blue-50 border-2 border-blue-300 rounded-2xl p-6 text-center">
              <p className="text-2xl font-bold text-blue-900 leading-relaxed reading-text">
                {sentence.text}
              </p>
            </div>
            <ProgressBar value={SHOW_MS/1000 - (countdown ?? 0)}
                         max={SHOW_MS/1000} color="yellow" className="mt-3"/>
          </div>
        )}

        {phase === 'typing' && (
          <div className="w-full animate-slide-up">
            <p className="text-center font-bold text-lg text-blue-700 mb-4">
              ✍️ Maintenant, écris la phrase de mémoire :
            </p>
            <textarea
              ref={inputRef}
              value={typed}
              onChange={e => setTyped(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() } }}
              className="w-full border-2 border-blue-200 rounded-2xl p-4 text-xl
                         font-semibold focus:outline-none focus:border-blue-500
                         resize-none leading-relaxed"
              rows={3}
              placeholder="Écris ici…"
            />
            {feedback ? (
              <div className={clsx('rounded-2xl p-3 mt-3 text-center font-bold animate-pop-in',
                feedback === 'good'     ? 'bg-green-50 text-green-700' :
                feedback === 'reversal' ? 'bg-yellow-50 text-yellow-700' :
                                          'bg-red-50 text-red-700')}>
                {feedback === 'good'     && '🎉 Excellent !'}
                {feedback === 'reversal' && '🔤 Attention aux lettres similaires !'}
                {feedback === 'errors'   && '📝 Quelques différences !'}
              </div>
            ) : (
              <button className="btn-primary w-full mt-4"
                      onClick={handleSubmit} disabled={!typed.trim()}>
                ✅ Valider
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="flex gap-1">
            {[1,2,3].map(i => (
              <span key={i} className={clsx('text-2xl', i <= starsDisp ? 'text-yellow-500' : 'text-gray-200')}>★</span>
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
