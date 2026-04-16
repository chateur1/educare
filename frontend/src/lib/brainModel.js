/**
 * brainModel.js — Réseau de Neurones Brain.js
 *
 * Architecture :
 *   - Couche entrée  : 8 features comportementales
 *   - Couche cachée 1: 16 neurones (ReLU)
 *   - Couche cachée 2: 8 neurones (ReLU)
 *   - Couche sortie  : 2 neurones (TDAH, Dyslexie) [0-1]
 *
 * Entraîné sur 1200 profils synthétiques basés sur DSM-5 + CPT
 */

import { generateTrainingData, sessionToFeatures } from './trainingData.js'

// ── Lazy-load Brain.js (évite le chargement au démarrage) ─────
let NeuralNetwork = null
async function getBrainJS() {
  if (!NeuralNetwork) {
    try {
      const brain = await import('brain.js')
      // brain.js v1.6: exports { NeuralNetwork, ... } or default.NeuralNetwork
      NeuralNetwork = brain.NeuralNetwork
        ?? brain.default?.NeuralNetwork
        ?? brain.default
      if (typeof NeuralNetwork !== 'function') {
        throw new Error('NeuralNetwork not a constructor')
      }
      console.log('[Brain.js] ✅ Loaded brain.js v1.6')
    } catch (err) {
      console.warn('[Brain.js] Failed to load:', err.message)
      NeuralNetwork = null
    }
  }
  return NeuralNetwork
}

// ── Singleton model ───────────────────────────────────────────
let trainedModel    = null
let trainingMetrics = null

/**
 * Entraîner le modèle sur les données synthétiques
 * Appelé une seule fois au premier usage
 */
export async function trainModel() {
  if (trainedModel) return trainedModel

  const NN = await getBrainJS()
  if (!NN) return null

  console.log('[Brain.js] Generating training data...')
  const trainingData = generateTrainingData(1200)

  const net = new NN({
    hiddenLayers:  [16, 8],
    learningRate:  0.01,
    // No activation option needed for brain.js v1.6 (uses sigmoid by default)
  })

  console.log('[Brain.js] Training neural network...')
  const start = Date.now()

  const result = net.train(trainingData, {
    iterations:  3000,
    errorThresh: 0.01,
    log:         false,
  })

  const elapsed = ((Date.now() - start) / 1000).toFixed(1)
  console.log(`[Brain.js] Training complete in ${elapsed}s — error: ${result.error.toFixed(4)}`)

  // Compute accuracy on held-out test set
  const testData  = generateTrainingData(200)
  let correct     = 0
  for (const { input, output } of testData) {
    const pred = net.run(input)
    const predTDAH = pred.tdah     > 0.5
    const predDys  = pred.dyslexie > 0.5
    const trueTDAH = output.tdah   > 0.5
    const trueDys  = output.dyslexie > 0.5
    if (predTDAH === trueTDAH && predDys === trueDys) correct++
  }
  const accuracy = (correct / testData.length * 100).toFixed(1)

  trainingMetrics = {
    iterations:    result.iterations,
    error:         +result.error.toFixed(4),
    accuracy:      +accuracy,
    trainingSize:  1200,
    testSize:      200,
    elapsed_s:     +elapsed,
    hiddenLayers:  [16, 8],
    architecture:  '8 → 16 → 8 → 2',
  }

  console.log(`[Brain.js] Accuracy: ${accuracy}%`)
  trainedModel = net
  return net
}

/**
 * Prédire TDAH + Dyslexie depuis les données de session
 * @param {object} sessionResult — résultat complet de la séance
 * @returns {object} { tdah, dyslexie, confidence, metrics }
 */
export async function predictWithBrain(sessionResult) {
  try {
    const net = await trainModel()
    if (!net) return null

    const features = sessionToFeatures(sessionResult)
    const raw      = net.run(features)

    // Confidence = moyenne des certitudes (distance à 0.5)
    const conf = Math.round(
      ((Math.abs(raw.tdah - 0.5) + Math.abs(raw.dyslexie - 0.5)) / 2 + 0.5) * 100
    )

    return {
      tdah: {
        score: +raw.tdah.toFixed(3),
        level: raw.tdah >= 0.7 ? 'high' : raw.tdah >= 0.35 ? 'moderate' : 'low',
        pct:   Math.round(raw.tdah * 100),
      },
      dyslexie: {
        score: +raw.dyslexie.toFixed(3),
        level: raw.dyslexie >= 0.7 ? 'high' : raw.dyslexie >= 0.35 ? 'moderate' : 'low',
        pct:   Math.round(raw.dyslexie * 100),
      },
      confidence:  Math.min(99, Math.max(50, conf)),
      features,
      metrics:     trainingMetrics,
    }
  } catch (err) {
    console.error('[Brain.js] Prediction error:', err)
    return null
  }
}

export function getTrainingMetrics() { return trainingMetrics }
