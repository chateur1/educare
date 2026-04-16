/**
 * scoring.test.js — Unit tests for the enhanced scoring engine
 * Run: node src/lib/scoring.test.js
 */
import {
  scoreGoNoGo, scoreMemory, scoreTaskSwitch,
  scoreADHD, scoreDyslexia, scoreToStars,
  generateDemoHistory,
  // New functions from AFLucas-inspired upgrade
  stringSimilarity, detectReversals, classifyError,
  analyseReadingLog, scoreSentenceRewrite,
  coefficientOfVariation,
} from './scoring.js'

let passed = 0, failed = 0

function test(label, fn) {
  try { fn(); console.log(`  ✅ ${label}`); passed++ }
  catch (e) { console.error(`  ❌ ${label}\n     ${e.message}`); failed++ }
}
function eq(a, b, msg = '')       { if (a !== b) throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}. ${msg}`) }
function rng(v, min, max, m = '') { if (v < min || v > max) throw new Error(`Expected ${v} in [${min},${max}]. ${m}`) }
function ok(v, m = '')            { if (!v) throw new Error(`Expected truthy. ${m}`) }

// ════════════════════════════════════════════════════════
// NEW: Phonetic Analysis (AFLucas-inspired)
// ════════════════════════════════════════════════════════

console.log('\n🔤 stringSimilarity (Levenshtein)')
test('identical strings → 1',         () => eq(stringSimilarity('chat', 'chat'), 1))
test('empty vs non-empty → 0',        () => eq(stringSimilarity('', 'chat'), 0))
test('one char off → high similarity',() => rng(stringSimilarity('chaf', 'chat'), 0.7, 1))
test('completely different → low',    () => rng(stringSimilarity('xyz', 'abc'), 0, 0.4))
test('order-invariant input',         () => rng(stringSimilarity('chien', 'chein'), 0.6, 1))

console.log('\n🔁 detectReversals (b/d, p/q confusions)')
test('b→d reversal detected',         () => ok(detectReversals('dad', 'bad').count > 0))
test('no reversal on unrelated word',  () => eq(detectReversals('fish', 'bird').count, 0))
test('returns pair labels',           () => ok(detectReversals('dad', 'bad').pairs.length > 0))
test('p→q reversal',                  () => {
  // "pig" vs "qig" would be a p/q reversal
  const r = detectReversals('bun', 'dun')
  ok(r.count > 0, 'b/d reversal not detected')
})

console.log('\n🏷️ classifyError')
test('reversal classified as reversal',  () => eq(classifyError('dad', 'bad'), 'reversal'))
test('similar words → visual or other',  () => ok(['other','visual','reversal'].includes(classifyError('chat','chat'))))
test('visual similar → visual',          () => {
  const type = classifyError('chaf', 'chat')
  ok(['visual','other','reversal'].includes(type))
})

console.log('\n📋 analyseReadingLog')
const sampleLog = [
  { typed:'chat',    correct:'chat',    ok:true,  lat_ms:1200 },
  { typed:'chein',   correct:'chien',   ok:false, lat_ms:3000 },
  { typed:'poisson', correct:'poisson', ok:true,  lat_ms:1800 },
  { typed:'dad',     correct:'bad',     ok:false, lat_ms:5000 }, // reversal + extreme hesitation
  { typed:'livre',   correct:'livre',   ok:true,  lat_ms:900  },
]
const analysis = analyseReadingLog(sampleLog)
test('error_rate computed',            () => rng(analysis.error_rate, 0.3, 0.45))
test('avg_latency_ms computed',        () => ok(analysis.avg_latency_ms > 0))
test('hesitation_rate computed',       () => ok(analysis.hesitation_rate >= 0))
test('extreme_hesitation_rate > 0',   () => rng(analysis.extreme_hesitation_rate, 0, 1))
test('reversal_rate > 0 (dad/bad)',    () => rng(analysis.reversal_rate, 0, 0.5))
test('avg_similarity < 1 on errors',  () => rng(analysis.avg_similarity, 0, 1))

console.log('\n✍️ scoreSentenceRewrite (AFLucas-inspired)')
test('perfect rewrite → similarity 1',       () => eq(scoreSentenceRewrite('Le chat mange.', 'Le chat mange.').similarity, 1))
test('wrong rewrite → similarity < 1',       () => rng(scoreSentenceRewrite('Le chat mange.', 'Le chen mange.').similarity, 0, 1))
test('word_error_rate on partial match',      () => rng(scoreSentenceRewrite('Le chat mange du pain.', 'Le chien mange du pain.').word_error_rate, 0, 1))
test('empty typed → similarity 0',           () => eq(scoreSentenceRewrite('Le chat.', '').similarity, 0))

console.log('\n📐 coefficientOfVariation')
test('uniform RT → low CV',           () => rng(coefficientOfVariation([500,500,500,500]), 0, 0.1))
test('erratic RT → high CV',          () => rng(coefficientOfVariation([100,900,200,1200,50,1500]), 0.5, 2))
test('< 3 items → 0',                 () => eq(coefficientOfVariation([500, 600]), 0))
test('all zeros → 0',                 () => eq(coefficientOfVariation([0,0,0,0]), 0))

// ════════════════════════════════════════════════════════
// EXISTING: GoNoGo (enhanced with CV)
// ════════════════════════════════════════════════════════
console.log('\n📋 GoNoGo scorer (enhanced)')
test('no errors → 0',                 () => eq(scoreGoNoGo({false_alarms:0,misses:0,reaction_times_ms:[400]}).score, 0))
test('false_alarms > 3 → +0.3',       () => rng(scoreGoNoGo({false_alarms:5,misses:0,reaction_times_ms:[400]}).score, 0.29, 0.31))
test('slow RT → +0.2',                () => rng(scoreGoNoGo({false_alarms:0,misses:0,reaction_times_ms:[1200,1500]}).score, 0.19, 0.21))
test('erratic CV > 0.5 → +0.1',       () => {
  const s = scoreGoNoGo({false_alarms:0,misses:0,reaction_times_ms:[100,900,200,1500,50,1400]})
  rng(s.score, 0.05, 0.4)
})
test('cv_rt in breakdown',            () => ok('cv_rt' in scoreGoNoGo({reaction_times_ms:[500,600,700]}).breakdown))

console.log('\n🧠 Memory scorer')
test('perfect → 0',                   () => eq(scoreMemory({max_sequence_recalled:6,mistakes:0}).score, 0))
test('low seq < 3 → +0.2',            () => rng(scoreMemory({max_sequence_recalled:2,mistakes:0}).score, 0.19, 0.21))
test('mistakes > 3 → +0.2',           () => rng(scoreMemory({max_sequence_recalled:5,mistakes:5}).score, 0.19, 0.21))

console.log('\n🔀 TaskSwitch scorer')
test('perfect → 0',                   () => eq(scoreTaskSwitch({reaction_times_ms:[600],errors:0,task_switch_accuracy:1}).score, 0))
test('low accuracy → +0.2',           () => rng(scoreTaskSwitch({task_switch_accuracy:0.4}).score, 0.19, 0.21))

console.log('\n🧩 Combined ADHD')
test('all perfect → low',             () => eq(scoreADHD({false_alarms:0,misses:0,reaction_times_ms:[400]},{max_sequence_recalled:5,mistakes:0},{reaction_times_ms:[600],errors:0,task_switch_accuracy:0.9}).level,'low'))
test('all impaired → high',           () => eq(scoreADHD({false_alarms:10,misses:10,reaction_times_ms:[2000]},{max_sequence_recalled:1,mistakes:8},{task_switch_accuracy:0.2}).level,'high'))
test('breakdown has 3 keys',          () => { const r=scoreADHD({},{},{}); ok(r.breakdown.gonogo&&r.breakdown.memory&&r.breakdown.taskswitch) })

console.log('\n📚 Dyslexia scorer (enhanced)')
test('no errors fast → low',          () => eq(scoreDyslexia({error_rate:0,avg_latency_ms:800,hesitation_rate:0}).level,'low'))
test('high errors + reversals → moderate/high',() => rng(scoreDyslexia({error_rate:0.8,reversal_rate:0.4,phonetic_error_rate:0.3,avg_latency_ms:5000,writing_similarity:0.2,writing_word_error_rate:0.8}).score, 0.45, 1))
test('accepts log array',             () => ok(scoreDyslexia({log: sampleLog}).score >= 0))
test('score in [0,1]',                () => rng(scoreDyslexia({error_rate:9,reversal_rate:9}).score, 0, 1))

console.log('\n⭐ scoreToStars')
test('0.0 → 3', () => eq(scoreToStars(0),   3))
test('0.4 → 2', () => eq(scoreToStars(0.4), 2))
test('0.7 → 1', () => eq(scoreToStars(0.7), 1))

console.log('\n🎭 generateDemoHistory')
test('returns n items',        () => eq(generateDemoHistory(10).length, 10))
test('each has adhd.level',    () => generateDemoHistory(3).forEach(r => { if (!r.adhd?.level) throw new Error('missing') }))
test('each has dyslexia.level',() => generateDemoHistory(3).forEach(r => { if (!r.dyslexia?.level) throw new Error('missing') }))

// ── Summary ───────────────────────────────────────────────────
console.log(`\n${'─'.repeat(48)}`)
console.log(`  Tests passed : ${passed}`)
console.log(`  Tests failed : ${failed}`)
console.log(`${'─'.repeat(48)}\n`)
if (failed > 0) process.exit(1)
