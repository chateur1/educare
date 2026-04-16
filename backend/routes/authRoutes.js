const express = require('express')
const router  = express.Router()
const { login, register, me } = require('../controllers/authController')
const { authenticate }        = require('../middleware/authMiddleware')

// POST /api/auth/login
router.post('/login', login)

// POST /api/auth/register
router.post('/register', register)

// GET  /api/auth/me
router.get('/me', authenticate, me)

// POST /api/auth/logout  (client just drops the token — stateless JWT)
router.post('/logout', (req, res) => res.json({ ok: true }))

module.exports = router
