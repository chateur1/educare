/**
 * TaskReading — Upgraded with phonetic error logging
 * Inspired by AFLucas Dyselixa.py: logs typed vs correct for reversal/phonetic analysis
 */
import { useState, useRef, useCallback } from 'react'
import { clsx }                          from 'clsx'
import { sound }                         from '@/lib/sound'
import { analyseReadingLog }             from '@/lib/scoring'
import ProgressBar                       from './ProgressBar'

const QUESTIONS = [
  { id:1,  pic:'🐱', label:'un animal qui miaule',         correct:'chat',    opts:['chat','chats','cha','sha']     },
  { id:2,  pic:'🐶', label:'un animal qui aboie',          correct:'chien',   opts:['chein','chien','shien','chian'] },
  { id:3,  pic:'📖', label:'tu lis dedans',                correct:'livre',   opts:['livre','lèvre','livr','lirve']  },
  { id:4,  pic:'🏠', label:'on y habite',                  correct:'maison',  opts:['maison','maisoon','mainson','maizen'] },
  { id:5,  pic:'🌳', label:'pousse dans la forêt',         correct:'arbre',   opts:['arbre','arbe','albre','abre']   },
  { id:6,  pic:'🐟', label:"nage dans l'eau",              correct:'poisson', opts:['poiçon','poisson','puisson','posson'] },
  { id:7,  pic:'🌙', label:'brille la nuit',               correct:'lune',    opts:['lune','lume','luna','lnu']      },
  { id:8,  pic:'🍎', label:'un fruit rouge',               correct:'pomme',   opts:['paume','pomme','pome','pom']    },
  { id:9,  pic:'🦋', label:'vole dans les jardins',        correct:'papillon',opts:['papilion','papillon','papilon','pappillon'] },
  { id:10, pic:'🚂', label:'roule sur des rails',          correct:'train',   opts:['train','tren','traim','traine'] },
]

export default function TaskReading({ onComplete }) {
  const [qIdx,   setQIdx]   = useState(0)
  const [hint,   setHint]   = useState('')
  const [locked, setLocked] = useState(false)
  const scoreRef = useRef(0)
  const [scoreDisp, setScoreDisp] = useState(0)

  const logRef   = useRef([])        // full log for phonetic analysis
  const tStart   = useRef(Date.now())
  const shuffled = useRef({})

  const q = QUESTIONS[qIdx]

  function getOpts(question) {
    if (!shuffled.current[question.id]) {
      shuffled.current[question.id] = [...question.opts].sort(() => Math.random() - 0.5)
    }
    return shuffled.current[question.id]
  }

  const handleAnswer = useCallback((word) => {
    if (locked) return
    setLocked(true)
    const lat = Date.now() - tStart.current
    const ok  = word === q.correct

    // Log with phonetic detail (key upgrade from AFLucas approach)
    logRef.current.push({
      id:      q.id,
      typed:   word,          // what child chose
      correct: q.correct,     // correct answer
      ok,
      lat_ms:  lat,
    })

    if (!ok) {
      setHint(`✏️ Bonne réponse : ${q.correct}`)
      scoreRef.current = Math.max(0, scoreRef.current - 5); setScoreDisp(scoreRef.current)
      try { sound.wrong() } catch {}
    } else {
      setHint('🎉 Bravo !')
      scoreRef.current += (lat < 2000 ? 20 : lat < 4000 ? 13 : 8); setScoreDisp(scoreRef.current)
      try { sound.correct() } catch {}
    }

    setTimeout(() => {
      setHint('')
      setLocked(false)
      if (qIdx + 1 >= QUESTIONS.length) {
        // Analyse with phonetic engine before completing
        const analysis = analyseReadingLog(logRef.current)
        const finalScore = scoreRef.current
        const stars = finalScore > 150 ? 3 : finalScore > 80 ? 2 : 1
        onComplete?.({
          ...analysis,
          log:   logRef.current,
          score: finalScore,
          stars,
        })
      } else {
        setQIdx(i => i + 1)
        tStart.current = Date.now()
      }
    }, 900)
  }, [locked, q, qIdx, onComplete])

  const opts = getOpts(q)

  return (
    <div className="w-full animate-slide-up">
      <ProgressBar value={qIdx} max={QUESTIONS.length} color="blue" className="mb-6"
        label={`Question ${qIdx + 1} / ${QUESTIONS.length}`} showPct />

      {/* Picture */}
      <div className="flex flex-col items-center mb-6">
        <div className="w-28 h-28 bg-blue-50 border-2 border-blue-200 rounded-2xl
                        flex items-center justify-center text-7xl mb-2">
          {q.pic}
        </div>
        <p className="text-sm text-gray-500 italic">"{q.label}"</p>
      </div>

      {/* Choices */}
      <div className="grid grid-cols-2 gap-3">
        {opts.map(word => (
          <button
            key={word}
            onClick={() => handleAnswer(word)}
            disabled={locked}
            className={clsx(
              'choice-btn font-bold text-2xl py-5 rounded-2xl border-2 transition-all duration-150 select-none',
              locked && word === q.correct && 'bg-green-500 border-green-600 text-white scale-105',
              locked && word !== q.correct && 'opacity-40',
              !locked && 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 hover:border-blue-400 active:scale-95 cursor-pointer'
            )}
          >{word}</button>
        ))}
      </div>

      {/* Hint */}
      <div className="h-8 flex items-center justify-center mt-4">
        {hint && (
          <p className={clsx('font-bold text-xl animate-pop-in',
            hint.startsWith('🎉') ? 'text-green-700' : 'text-yellow-700')}>
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}
