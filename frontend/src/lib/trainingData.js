/**
 * trainingData.js
 * 1200 profils synthétiques pour entraîner le réseau de neurones Brain.js
 * Basé sur la littérature clinique DSM-5 + tests CPT
 *
 * Chaque profil contient :
 * - 8 features comportementales normalisées [0-1]
 * - 2 labels : tdah (0/1), dyslexie (0/1)
 */

// ── Générateur aléatoire borné ────────────────────────────────
function rand(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}
function clamp(v) { return Math.min(1, Math.max(0, v)) }

/**
 * Générer un profil selon un type clinique
 * Types: 'tdah', 'dyslexie', 'comorbide', 'normal', 'fatigue'
 */
function generateProfile(type) {
  const noise = () => rand(-0.1, 0.1)

  const profiles = {
    // ── TDAH typique ─────────────────────────────────────────
    tdah: {
      fausses_alarmes:  rand(0.55, 1.0),   // beaucoup d'impulsivité
      temps_reaction:   rand(0.55, 0.95),   // réaction lente
      memoire_max:      rand(0.05, 0.40),   // mauvaise mémoire
      erreurs_memoire:  rand(0.50, 1.0),    // beaucoup d'erreurs
      flexibilite:      rand(0.10, 0.50),   // faible flexibilité
      erreur_lecture:   rand(0.05, 0.35),   // lecture normale
      inversions:       rand(0.00, 0.20),   // peu d'inversions
      hesitation:       rand(0.05, 0.30),   // peu d'hésitation
      output: { tdah: 1, dyslexie: 0 }
    },
    // ── Dyslexie typique ──────────────────────────────────────
    dyslexie: {
      fausses_alarmes:  rand(0.00, 0.30),   // attention normale
      temps_reaction:   rand(0.10, 0.45),   // réaction normale
      memoire_max:      rand(0.50, 0.90),   // bonne mémoire
      erreurs_memoire:  rand(0.05, 0.35),   // peu d'erreurs mémoire
      flexibilite:      rand(0.55, 0.95),   // bonne flexibilité
      erreur_lecture:   rand(0.55, 1.00),   // beaucoup d'erreurs lecture
      inversions:       rand(0.50, 1.00),   // beaucoup d'inversions b/d
      hesitation:       rand(0.45, 0.95),   // beaucoup d'hésitation
      output: { tdah: 0, dyslexie: 1 }
    },
    // ── Comorbide TDAH + Dyslexie ─────────────────────────────
    comorbide: {
      fausses_alarmes:  rand(0.55, 1.0),
      temps_reaction:   rand(0.50, 0.90),
      memoire_max:      rand(0.05, 0.35),
      erreurs_memoire:  rand(0.55, 1.0),
      flexibilite:      rand(0.10, 0.45),
      erreur_lecture:   rand(0.50, 0.95),
      inversions:       rand(0.45, 0.95),
      hesitation:       rand(0.50, 0.95),
      output: { tdah: 1, dyslexie: 1 }
    },
    // ── Normal ────────────────────────────────────────────────
    normal: {
      fausses_alarmes:  rand(0.00, 0.25),
      temps_reaction:   rand(0.05, 0.40),
      memoire_max:      rand(0.55, 1.0),
      erreurs_memoire:  rand(0.00, 0.25),
      flexibilite:      rand(0.60, 1.0),
      erreur_lecture:   rand(0.00, 0.25),
      inversions:       rand(0.00, 0.15),
      hesitation:       rand(0.00, 0.20),
      output: { tdah: 0, dyslexie: 0 }
    },
    // ── Fatigue (enfant fatigué — faux positif possible) ──────
    fatigue: {
      fausses_alarmes:  rand(0.20, 0.50),
      temps_reaction:   rand(0.40, 0.70),
      memoire_max:      rand(0.25, 0.55),
      erreurs_memoire:  rand(0.25, 0.55),
      flexibilite:      rand(0.30, 0.65),
      erreur_lecture:   rand(0.15, 0.45),
      inversions:       rand(0.05, 0.25),
      hesitation:       rand(0.20, 0.50),
      output: { tdah: 0, dyslexie: 0 }
    },
  }

  const p = profiles[type]
  // Add small noise to avoid perfect patterns
  return {
    input: {
      fausses_alarmes: clamp(p.fausses_alarmes + noise()),
      temps_reaction:  clamp(p.temps_reaction  + noise()),
      memoire_max:     clamp(p.memoire_max      + noise()),
      erreurs_memoire: clamp(p.erreurs_memoire  + noise()),
      flexibilite:     clamp(p.flexibilite      + noise()),
      erreur_lecture:  clamp(p.erreur_lecture   + noise()),
      inversions:      clamp(p.inversions       + noise()),
      hesitation:      clamp(p.hesitation       + noise()),
    },
    output: p.output,
  }
}

/**
 * Générer N profils de chaque type
 * Distribution clinique réaliste :
 *   - 5% TDAH pur
 *   - 10% Dyslexie pure
 *   - 3% Comorbide
 *   - 70% Normal
 *   - 12% Fatigue
 */
export function generateTrainingData(n = 1200) {
  const data = []
  const distribution = [
    { type: 'tdah',      count: Math.floor(n * 0.15) },
    { type: 'dyslexie',  count: Math.floor(n * 0.20) },
    { type: 'comorbide', count: Math.floor(n * 0.08) },
    { type: 'normal',    count: Math.floor(n * 0.45) },
    { type: 'fatigue',   count: Math.floor(n * 0.12) },
  ]

  for (const { type, count } of distribution) {
    for (let i = 0; i < count; i++) {
      data.push(generateProfile(type))
    }
  }

  // Shuffle
  return data.sort(() => Math.random() - 0.5)
}

/**
 * Convertir les données d'une séance en features pour Brain.js
 */
export function sessionToFeatures({
  adhd = {}, dyslexia = {}, writing = null
} = {}) {
  const gonogo    = adhd?.breakdown?.gonogo     ?? {}
  const memory    = adhd?.breakdown?.memory     ?? {}
  const taskswitch= adhd?.breakdown?.taskswitch ?? {}
  const dysBreak  = dyslexia?.breakdown         ?? {}

  return {
    fausses_alarmes: clamp((gonogo.false_alarms ?? 0) / 8),
    temps_reaction:  clamp((gonogo.avg_rt_ms    ?? 500) / 2000),
    memoire_max:     clamp(1 - (memory.max_sequence ?? 4) / 8),
    erreurs_memoire: clamp((memory.mistakes     ?? 0) / 8),
    flexibilite:     clamp(1 - (taskswitch.task_switch_accuracy ?? 1)),
    erreur_lecture:  clamp(dysBreak.error_rate      ?? 0),
    inversions:      clamp(dysBreak.reversal_rate   ?? 0),
    hesitation:      clamp(dysBreak.hesitation_rate ?? 0),
  }
}
