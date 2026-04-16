/**
 * groqService.js — Intégration API Groq (LLaMA 3)
 *
 * Génère :
 *   1. Analyse clinique textuelle du profil
 *   2. Recommandations personnalisées
 *   3. Résumé pour les parents (langage simple)
 *   4. Note pour le médecin
 *
 * Groq est gratuit : https://console.groq.com
 * Modèle utilisé : llama3-8b-8192 (rapide + gratuit)
 */

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL        = 'llama-3.3-70b-versatile'  // Updated April 2026

// Read API key from env (Vite) or localStorage (user input)
export function getGroqKey() {
  // Try Vite env first (set in frontend/.env)
  try {
    const envKey = import.meta.env?.VITE_GROQ_API_KEY
    if (envKey && envKey.startsWith('gsk_')) return envKey
  } catch {}
  // Fallback: localStorage (user entered manually)
  try { return localStorage.getItem('educare_groq_key') ?? '' } catch { return '' }
}

/**
 * Appel API Groq
 */
async function groqChat(systemPrompt, userPrompt, apiKey) {
  const res = await fetch(GROQ_API_URL, {
    method:  'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model:       MODEL,
      max_tokens:  600,
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt   },
      ],
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message ?? `Groq API error ${res.status}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content ?? ''
}

/**
 * Analyser un profil comportemental avec Groq
 * @param {object} params
 * @param {string} params.childName
 * @param {number} params.age
 * @param {object} params.brainResult   — résultat Brain.js
 * @param {object} params.scoringResult — résultat scoring.js
 * @param {string} params.apiKey        — clé Groq
 * @param {string} params.lang          — 'fr' ou 'en'
 */
export async function analyseWithGroq({
  childName, age,
  brainResult, scoringResult,
  apiKey, lang = 'fr',
}) {
  if (!apiKey) throw new Error('Clé API Groq manquante')

  const adhd     = brainResult?.tdah    ?? scoringResult?.adhd
  const dyslexie = brainResult?.dyslexie ?? scoringResult?.dyslexia
  const gonogo   = scoringResult?.adhd?.breakdown?.gonogo     ?? {}
  const memory   = scoringResult?.adhd?.breakdown?.memory     ?? {}
  const dysBreak = scoringResult?.dyslexia?.breakdown         ?? {}

  const langInstruction = lang === 'fr'
    ? 'Réponds UNIQUEMENT en français.'
    : 'Respond ONLY in English.'

  // ── System prompt ──────────────────────────────────────────
  const SYSTEM = `Tu es un neuropsychologue spécialisé en troubles de l'apprentissage chez l'enfant.
Tu analyses des données comportementales d'un test de dépistage informatisé.
${langInstruction}
Ton analyse doit être :
- Professionnelle mais accessible
- Basée uniquement sur les données fournies
- Sans jamais poser de diagnostic définitif
- Bienveillante envers l'enfant
Maximum 4 paragraphes courts.`

  // ── User prompt avec données ───────────────────────────────
  const USER = `
Analyse le profil comportemental suivant :

**Enfant :** ${childName}, ${age ?? '—'} ans

**Résultats du réseau de neurones (Brain.js) :**
- TDAH : ${adhd?.pct ?? Math.round((adhd?.score ?? 0)*100)}% — Niveau ${adhd?.level ?? '—'}
- Dyslexie : ${dyslexie?.pct ?? Math.round((dyslexie?.score ?? 0)*100)}% — Niveau ${dyslexie?.level ?? '—'}
- Confiance : ${brainResult?.confidence ?? '—'}%

**Données comportementales détaillées :**
- Fausses alarmes (impulsivité) : ${gonogo.false_alarms ?? '—'}
- Temps de réaction moyen : ${gonogo.avg_rt_ms ?? '—'} ms
- Séquence mémoire maximale : ${memory.max_sequence ?? '—'} éléments
- Erreurs de mémoire : ${memory.mistakes ?? '—'}
- Taux d'erreur en lecture : ${Math.round((dysBreak.error_rate ?? 0)*100)}%
- Taux d'inversions (b/d) : ${Math.round((dysBreak.reversal_rate ?? 0)*100)}%
- Hésitations en lecture : ${Math.round((dysBreak.hesitation_rate ?? 0)*100)}%

Fournis :
1. Une analyse clinique brève du profil
2. 3 recommandations concrètes pour les parents/enseignants
3. Une phrase de conclusion bienveillante pour l'enfant

IMPORTANT : Rappelle que ceci est un outil de dépistage, pas un diagnostic médical.`

  const text = await groqChat(SYSTEM, USER, apiKey)
  return {
    text,
    model:   MODEL,
    lang,
    childName,
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Générer un résumé simplifié pour les parents
 */
export async function parentSummary({
  childName, brainResult, scoringResult, apiKey, lang = 'fr',
}) {
  if (!apiKey) throw new Error('Clé API Groq manquante')

  const adhd     = brainResult?.tdah    ?? scoringResult?.adhd
  const dyslexie = brainResult?.dyslexie ?? scoringResult?.dyslexia

  const langInstruction = lang === 'fr'
    ? 'Réponds UNIQUEMENT en français, en langage très simple.'
    : 'Respond ONLY in English, in very simple language.'

  const SYSTEM = `Tu es un pédiatre qui explique des résultats de dépistage aux parents.
${langInstruction}
Utilise un langage simple, rassurant et positif.
Maximum 3 paragraphes courts.
Ne jamais utiliser de jargon médical complexe.`

  const USER = `
Explique ces résultats à un parent non-médecin :

Enfant : ${childName}
- Score TDAH : ${adhd?.pct ?? Math.round((adhd?.score ?? 0)*100)}% (${adhd?.level ?? '—'})
- Score Dyslexie : ${dyslexie?.pct ?? Math.round((dyslexie?.score ?? 0)*100)}% (${dyslexie?.level ?? '—'})

Explique :
1. Ce que ces résultats signifient concrètement
2. Ce que le parent peut faire à la maison
3. Si une consultation professionnelle est recommandée

Reste positif et encourageant.`

  const text = await groqChat(SYSTEM, USER, apiKey)
  return { text, model: MODEL, generatedAt: new Date().toISOString() }
}

/**
 * Générer des conseils personnalisés pour les parents via Groq
 * @param {object} params
 * @param {string} params.childName
 * @param {number} params.age
 * @param {object} params.adhd       — { level, score }
 * @param {object} params.dyslexia   — { level, score }
 * @param {object} params.dyscalculia — { level, score }
 * @param {string} params.apiKey
 */
export async function generateParentTips({
  childName, age, adhd, dyslexia, dyscalculia, apiKey
}) {
  if (!apiKey) throw new Error('Clé API Groq manquante')

  const riskFr = l => ({ low:'Faible', moderate:'Modéré', high:'Élevé' }[l] ?? 'Faible')

  const SYSTEM = `Tu es un pédiatre bienveillant qui donne des conseils pratiques aux parents.
Réponds UNIQUEMENT en français.
Génère exactement 4 conseils pratiques et concrets basés sur le profil de l'enfant.
Format de réponse: JSON uniquement, sans markdown, sans texte avant ou après.
Format: [{"icon":"emoji","title":"titre court","body":"conseil pratique en 1-2 phrases"}]`

  const USER = `Profil de ${childName}, ${age ?? '—'} ans :
- TDAH : ${riskFr(adhd?.level)} (${Math.round((adhd?.score??0)*100)}%)
- Dyslexie : ${riskFr(dyslexia?.level)} (${Math.round((dyslexia?.score??0)*100)}%)
- Dyscalculie : ${riskFr(dyscalculia?.level)} (${Math.round((dyscalculia?.score??0)*100)}%)

Génère 4 conseils personnalisés pour les parents, adaptés exactement à ce profil.
Utilise des emojis pertinents. Conseils pratiques, pas génériques.`

  const raw = await groqChat(SYSTEM, USER, apiKey)

  try {
    // Clean potential markdown fences
    const clean = raw.replace(/```json|```/g, '').trim()
    const tips  = JSON.parse(clean)
    if (!Array.isArray(tips)) throw new Error('Not an array')
    return tips.slice(0, 4)
  } catch {
    // Fallback: parse as text and return default
    console.warn('[Groq] Could not parse tips JSON, using text response')
    return null
  }
}
