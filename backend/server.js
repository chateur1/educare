'use strict'
require('dotenv').config()

const express = require('express')
const cors    = require('cors')
const path    = require('path')

const authRoutes      = require('./routes/authRoutes')
const screeningRoutes = require('./routes/screeningRoutes')
const resultRoutes    = require('./routes/resultRoutes')

const app  = express()
const PORT = parseInt(process.env.PORT ?? '5000', 10)

// In-memory rate limiter for login endpoint
const loginAttempts = new Map()

function rateLimitLogin(req, res, next) {
  const ip  = req.ip || req.headers['x-forwarded-for'] || 'unknown'
  const now = Date.now()
  const rec = loginAttempts.get(ip) ?? { count: 0, resetAt: now + 60_000 }

  if (now > rec.resetAt) {
    rec.count   = 0
    rec.resetAt = now + 60_000
  }

  rec.count++
  loginAttempts.set(ip, rec)

  if (rec.count > 10) {
    return res.status(429).json({ error: 'Too many attempts. Please try again in 1 minute.' })
  }

  next()
}

setInterval(() => {
  const now = Date.now()
  for (const [ip, rec] of loginAttempts.entries()) {
    if (now > rec.resetAt) loginAttempts.delete(ip)
  }
}, 5 * 60_000)

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('X-XSS-Protection', '1; mode=block')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  next()
})

// CORS
const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:5173').split(',')
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, process.env.NODE_ENV !== 'production')
    cb(null, allowedOrigins.includes(origin))
  },
  credentials: true,
}))

// Body parsing
app.use(express.json({ limit: '500kb' }))
app.use(express.urlencoded({ extended: true, limit: '500kb' }))

// Request logger (development only)
if (process.env.NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`)
    next()
  })
}

// Routes
app.use('/api/auth/login', rateLimitLogin)
app.use('/api/auth',       authRoutes)
app.use('/api/screening',  screeningRoutes)
app.use('/api/results',    resultRoutes)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString(), env: process.env.NODE_ENV })
})

// Static file serving (production)
if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, '../frontend/dist')
  app.use(express.static(dist))
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')))
}

// 404 handler
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }))

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err)
  res.status(err.status ?? 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message ?? 'Internal server error',
  })
})

app.listen(PORT, () => {
  console.log(`\nEducare backend running`)
  console.log(`  http://localhost:${PORT}`)
  console.log(`  ENV: ${process.env.NODE_ENV}`)
  console.log(`  Health: http://localhost:${PORT}/api/health\n`)
})

module.exports = app
