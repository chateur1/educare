'use strict'

const bcrypt = require('bcryptjs')
const jwt    = require('jsonwebtoken')
const { queryOne } = require('../config/db')

const ALLOWED_ROLES = ['child', 'teacher', 'parent', 'doctor']

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' }
  )
}

async function login(req, res) {
  try {
    const { email, password } = req.body
    const emailClean = String(email ?? '').trim().toLowerCase()

    if (!emailClean || !password || emailClean.length > 200) {
      return res.status(400).json({ error: 'Email and password are required' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      return res.status(400).json({ error: 'Invalid email format' })
    }

    const user = await queryOne('SELECT * FROM users WHERE email = $1', [emailClean])

    // Identical error message prevents user enumeration
    if (!user) return res.status(401).json({ error: 'Invalid credentials' })

    const valid = await bcrypt.compare(String(password), user.password_hash)
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' })

    res.json({
      token: signToken(user),
      user:  { id: user.id, name: user.name, email: user.email, role: user.role },
    })
  } catch (err) {
    console.error('[auth] login error:', err)
    res.status(500).json({ error: 'Server error' })
  }
}

async function register(req, res) {
  try {
    const emailClean = String(req.body.email ?? '').trim().toLowerCase()
    const nameTrim   = String(req.body.name  ?? '').trim()
    const password   = req.body.password
    const role       = ALLOWED_ROLES.includes(req.body.role) ? req.body.role : 'teacher'

    if (!nameTrim || !emailClean || !password) {
      return res.status(400).json({ error: 'All fields are required' })
    }
    if (nameTrim.length > 100) {
      return res.status(400).json({ error: 'Name is too long' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
      return res.status(400).json({ error: 'Invalid email format' })
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' })
    }

    const exists = await queryOne('SELECT id FROM users WHERE email = $1', [emailClean])
    if (exists) return res.status(409).json({ error: 'Email already in use' })

    const hash = await bcrypt.hash(String(password), 12)

    let parentId = null
    if (role === 'child' && req.body.parent_code) {
      const parentEmail = String(req.body.parent_code).trim().toLowerCase()
      const parent = await queryOne(
        "SELECT id FROM users WHERE email = $1 AND role = 'parent'",
        [parentEmail]
      )
      if (parent) parentId = parent.id
    }

    const user = await queryOne(
      'INSERT INTO users (name, email, password_hash, role, parent_id) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,role,parent_id',
      [nameTrim, emailClean, hash, role, parentId]
    )

    res.status(201).json({ token: signToken(user), user })
  } catch (err) {
    console.error('[auth] register error:', err)
    res.status(500).json({ error: 'Server error' })
  }
}

async function me(req, res) {
  try {
    const user = await queryOne(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [req.user.id]
    )
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = { login, register, me }
