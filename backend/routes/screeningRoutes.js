const express = require('express')
const router  = express.Router()
const ctrl    = require('../controllers/screeningController')
const { authenticate, authorize } = require('../middleware/authMiddleware')

// All screening routes require auth
router.use(authenticate)

// POST /api/screening/start
router.post('/start', authorize('child', 'teacher'), ctrl.startSession)

// POST /api/screening/:sessionId/events
router.post('/:sessionId/events', ctrl.saveEvents)

// POST /api/screening/:sessionId/complete
router.post('/:sessionId/complete', ctrl.completeSession)

// GET  /api/screening/:sessionId/report
router.get('/:sessionId/report', ctrl.getReport)

// GET  /api/screening/history/:childId
router.get('/history/:childId', ctrl.getHistory)

module.exports = router
