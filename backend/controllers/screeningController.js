'use strict'
const { query, queryOne } = require('../config/db')
const aiService           = require('../services/aiService')

// ── POST /api/screening/start ─────────────────────────────────
async function startSession(req, res) {
  try {
    const childName = String(req.body.childName ?? '').trim()
    const grade     = String(req.body.grade     ?? '').trim()

    // FIX: validate required fields
    if (!childName || childName.length > 100) {
      return res.status(400).json({ error: 'childName requis (max 100 chars)' })
    }

    const session = await queryOne(
      `INSERT INTO sessions (child_id, child_name, grade, status, started_at)
       VALUES ($1,$2,$3,'en_cours',NOW()) RETURNING *`,
      [req.user.id, childName, grade]
    )
    res.status(201).json(session)
  } catch (err) {
    console.error('[startSession]', err.message)
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// ── POST /api/screening/:sessionId/events ─────────────────────
async function saveEvents(req, res) {
  try {
    const sessionId = parseInt(req.params.sessionId, 10)
    if (isNaN(sessionId)) return res.status(400).json({ error: 'sessionId invalide' })

    // FIX: verify session belongs to requesting user
    const session = await queryOne(
      'SELECT id FROM sessions WHERE id=$1 AND child_id=$2', [sessionId, req.user.id]
    )
    if (!session) return res.status(403).json({ error: 'Accès refusé' })

    const events = req.body.events
    if (!Array.isArray(events)) return res.status(400).json({ error: 'events doit être un tableau' })

    // FIX: cap events per request to prevent abuse
    const MAX_EVENTS = 500
    const batch = events.slice(0, MAX_EVENTS)

    await Promise.all(batch.map(evt =>
      query(
        `INSERT INTO events (session_id, type, payload, ts) VALUES ($1,$2,$3,$4)`,
        [
          sessionId,
          String(evt.type ?? 'unknown').slice(0, 50),
          JSON.stringify(evt.payload ?? {}),
          Number.isFinite(evt.ts) ? evt.ts : Date.now(),
        ]
      )
    ))

    res.json({ ok: true, inserted: batch.length })
  } catch (err) {
    console.error('[saveEvents]', err.message)
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// ── POST /api/screening/:sessionId/complete ───────────────────
async function completeSession(req, res) {
  try {
    const sessionId = parseInt(req.params.sessionId, 10)
    if (isNaN(sessionId)) return res.status(400).json({ error: 'sessionId invalide' })

    // FIX: verify ownership
    const session = await queryOne(
      'SELECT id FROM sessions WHERE id=$1 AND child_id=$2 AND status=$3',
      [sessionId, req.user.id, 'en_cours']
    )
    if (!session) return res.status(403).json({ error: 'Session invalide ou déjà terminée' })

    const stats = req.body.stats ?? {}

    await query(
      `UPDATE sessions SET status='terminee', finished_at=NOW() WHERE id=$1`,
      [sessionId]
    )

    const { rows: events } = await query(
      'SELECT type, payload FROM events WHERE session_id=$1', [sessionId]
    )

    const result = aiService.score(events, stats)

    // FIX: sanitise stats to prevent SQL injection via float overflow
    const scoreTotal  = Math.min(Math.max(Number(stats.score    ?? 0), 0), 99999)
    const accuracyPct = Math.min(Math.max(Number(stats.accuracy ?? 0), 0), 100)
    const starsVal    = Math.min(Math.max(Math.floor(Number(stats.stars ?? 0)), 0), 3)

    const report = await queryOne(
      `INSERT INTO reports
         (session_id, dyslexia_score, adhd_score, risk_level,
          score_total, accuracy_pct, stars, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [
        sessionId,
        result.dyslexia.score,
        result.adhd.score,
        result.adhd.level,
        scoreTotal,
        accuracyPct,
        starsVal,
        JSON.stringify(result),
      ]
    )

    res.json({ ok: true, report })
  } catch (err) {
    console.error('[completeSession]', err.message)
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// ── GET /api/screening/:sessionId/report ─────────────────────
async function getReport(req, res) {
  try {
    const sessionId = parseInt(req.params.sessionId, 10)
    if (isNaN(sessionId)) return res.status(400).json({ error: 'sessionId invalide' })

    const report = await queryOne(
      `SELECT r.*, s.child_name, s.grade, s.finished_at, s.child_id
       FROM reports r JOIN sessions s ON s.id=r.session_id
       WHERE r.session_id=$1`, [sessionId]
    )
    if (!report) return res.status(404).json({ error: 'Rapport introuvable' })

    // FIX: only allow access to own sessions or privileged roles
    const role = req.user.role
    if (role === 'child' && report.child_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès refusé' })
    }

    res.json(report)
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// ── GET /api/screening/history/:childId ──────────────────────
async function getHistory(req, res) {
  try {
    const childId = parseInt(req.params.childId, 10)
    if (isNaN(childId)) return res.status(400).json({ error: 'childId invalide' })

    // Child can only see own history
    if (req.user.role === 'child' && req.user.id !== childId) {
      return res.status(403).json({ error: 'Accès refusé' })
    }

    // Parent can only see their own children
    if (req.user.role === 'parent') {
      const child = await queryOne(
        'SELECT id FROM users WHERE id=$1 AND parent_id=$2',
        [childId, req.user.id]
      )
      if (!child) return res.status(403).json({ error: 'Accès refusé — enfant non lié' })
    }

    const { rows } = await query(
      `SELECT r.*, s.child_name, s.finished_at
       FROM reports r JOIN sessions s ON s.id=r.session_id
       WHERE s.child_id=$1 ORDER BY s.finished_at DESC LIMIT 50`,
      [childId]
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

module.exports = { startSession, saveEvents, completeSession, getReport, getHistory }
