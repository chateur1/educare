/**
 * AIAnalysis.jsx — Panneau IA combiné Brain.js + Groq
 * Affiché dans la page Résultats après chaque séance
 */
import { useState, useEffect } from 'react'
import { clsx }                from 'clsx'
import { predictWithBrain }    from '@/lib/brainModel'
import { analyseWithGroq, getGroqKey } from '@/lib/groqService'

// ── Barre de score colorée ─────────────────────────────────────
function ScoreBar({ pct, level }) {
  const color = { low:'bg-green-500', moderate:'bg-yellow-500', high:'bg-red-500' }[level] ?? 'bg-blue-500'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`}
             style={{ width: `${pct}%` }}/>
      </div>
      <span className="font-bold text-sm w-10 text-right">{pct}%</span>
    </div>
  )
}

// ── Badge de niveau ────────────────────────────────────────────
function LevelBadge({ level }) {
  const styles = {
    low:      'bg-green-100 text-green-700',
    moderate: 'bg-yellow-100 text-yellow-700',
    high:     'bg-red-100 text-red-700',
  }
  const labels = { low: 'Faible', moderate: 'Modéré', high: 'Élevé' }
  return (
    <span className={clsx('text-xs font-bold px-2 py-0.5 rounded-full',
      styles[level] ?? 'bg-gray-100 text-gray-600')}>
      {labels[level] ?? '—'}
    </span>
  )
}

export default function AIAnalysis({ result }) {
  const [brainResult,  setBrainResult]  = useState(null)
  const [brainLoading, setBrainLoading] = useState(true)
  const [brainError,   setBrainError]   = useState(null)

  const [groqResult,   setGroqResult]   = useState(null)
  const [groqLoading,  setGroqLoading]  = useState(false)
  const [groqError,    setGroqError]    = useState(null)

  const [apiKey, setApiKey] = useState(() => getGroqKey())
  const [showKeyInput, setShowKeyInput] = useState(false)

  // ── Run Brain.js on mount ────────────────────────────────
  useEffect(() => {
    if (!result) return
    setBrainLoading(true)
    setBrainError(null)
    predictWithBrain(result)
      .then(res => {
        setBrainResult(res)
        setBrainLoading(false)
        // Auto-run Groq if key is available
        const key = getGroqKey()
        if (key && key.startsWith('gsk_')) {
          setApiKey(key)
          // Auto-trigger Groq analysis when key is available
          setTimeout(() => {
            setGroqLoading(true)
            analyseWithGroq({
              childName:     result?.childName ?? "l'enfant",
              age:           result?.age,
              brainResult:   res,
              scoringResult: result,
              apiKey:        key,
              lang:          'fr',
            }).then(r => { setGroqResult(r); setGroqLoading(false) })
              .catch(err => { setGroqError(err.message); setGroqLoading(false) })
          }, 500)
        }
      })
      .catch(err => {
        setBrainError(err.message)
        setBrainLoading(false)
      })
  }, [result])

  // ── Run Groq analysis ──────────────────────────────────────
  async function runGroq() {
    if (!apiKey.trim()) { setShowKeyInput(true); return }
    setGroqLoading(true)
    setGroqError(null)
    try {
      const res = await analyseWithGroq({
        childName:     result?.childName ?? "l'enfant",
        age:           result?.age,
        brainResult,
        scoringResult: result,
        apiKey:        apiKey.trim(),
        lang:          'fr',
      })
      setGroqResult(res)
      try { localStorage.setItem('educare_groq_key', apiKey.trim()) } catch {}
    } catch (err) {
      setGroqError(err.message)
    } finally {
      setGroqLoading(false)
    }
  }

  const metrics = brainResult?.metrics

  return (
    <div className="space-y-4">

      {/* ── Brain.js Neural Network ───────────────────────── */}
      <div className="card border-2 border-blue-200">
        <div className="flex items-center gap-2 mb-4">
          
          <div>
            <h2 className="font-bold text-blue-900">Réseau de Neurones</h2>
            <p className="text-xs text-gray-400">Brain.js Neural Network</p>
          </div>
          {metrics && (
            <span className="ml-auto text-xs font-bold text-green-700
                             bg-green-50 px-2 py-1 rounded-full">
              Précision {metrics.accuracy}%
            </span>
          )}
        </div>

        {brainLoading && (
          <div className="text-center py-8">
            
            <p className="font-bold text-blue-700 mb-1">Entraînement du modèle…</p>
            <p className="text-sm text-gray-400">
              1 200 profils · Architecture 8→16→8→2
            </p>
          </div>
        )}

        {brainError && !brainLoading && (
          <div className="bg-red-50 rounded-xl p-3 text-sm text-red-700">
            {brainError} — Vérifiez que brain.js est installé
          </div>
        )}

        {brainResult && !brainLoading && (
          <>
            {/* Scores */}
            <div className="space-y-3 mb-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm text-gray-700">TDAH</span>
                  <LevelBadge level={brainResult.tdah.level}/>
                </div>
                <ScoreBar pct={brainResult.tdah.pct} level={brainResult.tdah.level}/>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm text-gray-700">Dyslexieexie</span>
                  <LevelBadge level={brainResult.dyslexie.level}/>
                </div>
                <ScoreBar pct={brainResult.dyslexie.pct} level={brainResult.dyslexie.level}/>
              </div>
            </div>

            {/* Confidence */}
            <div className="bg-blue-50 rounded-xl p-3 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-blue-700">
                  Indice de confiance
                </span>
                <span className="font-bold text-blue-900">
                  {brainResult.confidence}%
                </span>
              </div>
              <div className="mt-1.5 h-2 bg-blue-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full"
                     style={{ width: `${brainResult.confidence}%` }}/>
              </div>
              {brainResult.confidence < 70 && (
                <p className="text-xs text-blue-600 mt-1">
                  Confiance modérée — recommandé de refaire le test
                </p>
              )}
            </div>

            {/* Model info */}
            {metrics && (
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="font-bold text-gray-700">{metrics.architecture}</p>
                  <p>Architecture</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="font-bold text-gray-700">{metrics.trainingSize}</p>
                  <p>Profils d'entraînement</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="font-bold text-gray-700">{metrics.accuracy}%</p>
                  <p>Précision</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 text-center">
                  <p className="font-bold text-gray-700">{metrics.iterations}</p>
                  <p>Itérations</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Groq LLM Analysis ─────────────────────────────── */}
      <div className="card border-2 border-purple-200">
        <div className="flex items-center gap-2 mb-4">
          
          <div>
            <h2 className="font-bold text-purple-900">Analyse IA — Groq</h2>
            <p className="text-xs text-gray-400">LLaMA 3 · Analyse clinique</p>
          </div>
        </div>

        {/* API Key input */}
        {showKeyInput && !apiKey && (
          <div className="mb-4 animate-slide-up">
            <label className="block text-sm font-bold text-purple-700 mb-1">
              Clé API Groq
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="gsk_..."
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                className="flex-1 border-2 border-purple-200 rounded-xl px-3 py-2
                           text-sm focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={runGroq}
                disabled={!apiKey.trim()}
                className="bg-purple-600 text-white font-bold rounded-xl px-4 py-2
                           text-sm hover:bg-purple-700 disabled:opacity-40">
                OK
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Gratuit sur{' '}
              <a href="https://console.groq.com" target="_blank" rel="noreferrer"
                 className="text-purple-600 underline">
                console.groq.com
              </a>
            </p>
          </div>
        )}

        {/* Groq result */}
        {groqResult && (
          <div className="animate-fade-in">
            <div className="bg-purple-50 rounded-xl p-4 text-sm text-gray-700
                            leading-relaxed whitespace-pre-line mb-3">
              {groqResult.text}
            </div>
            <p className="text-xs text-gray-400 text-right">
              {groqResult.model} · {new Date(groqResult.generatedAt).toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}

        {groqError && (
          <div className="bg-red-50 rounded-xl p-3 text-sm text-red-700 mb-3">
            {groqError}
            {groqError.includes('401') && (
              <p className="mt-1">Vérifiez votre clé API Groq.</p>
            )}
          </div>
        )}

        {!groqResult && !groqLoading && (
          <button
            onClick={runGroq}
            disabled={brainLoading}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white
                       font-bold rounded-xl py-3 text-sm transition-colors
                       disabled:opacity-40 active:scale-98">
            {groqLoading
              ? 'Analyse en cours...'
              : "Générer l'analyse IA"}
          </button>
        )}

        {groqLoading && (
          <div className="text-center py-6">
            
            <p className="font-bold text-purple-700">LLaMA 3 analyse le profil…</p>
            <p className="text-xs text-gray-400 mt-1">quelques secondes</p>
          </div>
        )}

        {groqResult && (
          <button
            onClick={runGroq}
            className="mt-3 w-full text-sm text-purple-600 hover:underline font-semibold">
            Régénérer l'analyse
          </button>
        )}
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-gray-400 text-center leading-relaxed">
        Brain.js : réseau de neurones entraîné localement sur données synthétiques.<br/>
        Groq : analyse textuelle par LLM. Aucune donnée n'est stockée sur les serveurs Groq.<br/>
        Ces analyses sont des outils d'aide — pas des diagnostics médicaux.
      </p>
    </div>
  )
}
