const { query, queryOne } = require('../config/db')

// GET /api/results — all reports (teacher/doctor view)
async function getAllReports(req, res) {
  try {
    const { rows } = await query(
      `SELECT r.id, r.session_id, r.dyslexia_score, r.adhd_score,
              r.risk_level, r.score_total, r.accuracy_pct, r.stars,
              r.created_at, s.child_name, s.grade, s.finished_at
       FROM reports r
       JOIN sessions s ON s.id = r.session_id
       ORDER BY r.created_at DESC
       LIMIT 100`
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// GET /api/results/:reportId
async function getReport(req, res) {
  try {
    const report = await queryOne(
      `SELECT r.*, s.child_name, s.grade, s.finished_at, s.child_id
       FROM reports r
       JOIN sessions s ON s.id = r.session_id
       WHERE r.id = $1`,
      [req.params.reportId]
    )
    if (!report) return res.status(404).json({ error: 'Rapport introuvable' })
    res.json(report)
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// POST /api/results/:reportId/confirm — doctor confirms ADHD
async function confirmADHD(req, res) {
  try {
    const { confirmed, notes } = req.body
    const { reportId } = req.params

    const updated = await queryOne(
      `UPDATE reports
       SET medical_confirmed = $1,
           medical_notes     = $2,
           doctor_id         = $3,
           reviewed_at       = NOW()
       WHERE id = $4
       RETURNING *`,
      [confirmed, notes ?? '', req.user.id, reportId]
    )

    if (!updated) return res.status(404).json({ error: 'Rapport introuvable' })

    res.json({
      ok: true,
      report: updated,
      message: confirmed
        ? 'TDAH confirmé — programme d\'intervention activé'
        : 'TDAH non confirmé',
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

// GET /api/results/pending — reports awaiting doctor confirmation
async function getPendingConfirmations(req, res) {
  try {
    const { rows } = await query(
      `SELECT r.id, r.adhd_score, r.dyslexia_score, r.risk_level,
              r.details, r.created_at,
              s.child_name, s.grade
       FROM reports r
       JOIN sessions s ON s.id = r.session_id
       WHERE r.risk_level = 'high'
         AND r.medical_confirmed IS NULL
       ORDER BY r.created_at DESC`
    )
    res.json(rows)
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' })
  }
}

module.exports = { getAllReports, getReport, confirmADHD, getPendingConfirmations }
