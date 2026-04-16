const express = require('express')
const router  = express.Router()
const ctrl    = require('../controllers/resultController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

router.use(authenticate)

// GET  /api/results — all reports (teacher/doctor)
router.get('/', authorize('teacher', 'doctor', 'admin'), ctrl.getAllReports)

// GET  /api/results/pending — awaiting doctor confirmation
router.get('/pending', authorize('doctor'), ctrl.getPendingConfirmations)

// GET  /api/results/:reportId
router.get('/:reportId', ctrl.getReport)

// POST /api/results/:reportId/confirm — doctor confirms ADHD
router.post('/:reportId/confirm', authorize('doctor'), ctrl.confirmADHD)

module.exports = router
