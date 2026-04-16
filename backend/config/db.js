const { Pool } = require('pg')
require('dotenv').config()

const pool = new Pool({
  host:              process.env.DB_HOST     ?? 'localhost',
  port:              parseInt(process.env.DB_PORT ?? '5432', 10),
  database:          process.env.DB_NAME     ?? 'educare',
  user:              process.env.DB_USER     ?? 'postgres',
  password:          process.env.DB_PASSWORD ?? '',
  max:               10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,  // FIX: don't hang forever on bad config
})

pool.on('error', (err) => {
  console.error('[DB] Unexpected PostgreSQL error:', err.message)
})

// FIX: test connection on startup so errors are visible immediately
pool.connect((err, client, release) => {
  if (err) {
    console.error('[DB] ❌ Cannot connect to PostgreSQL:', err.message)
    console.error('[DB]    Check DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD')
  } else {
    console.log('[DB] ✅ PostgreSQL connected')
    release()
  }
})

async function query(text, params) {
  const start  = Date.now()
  const result = await pool.query(text, params)
  if (process.env.NODE_ENV === 'development') {
    console.log(`[DB] ${Date.now()-start}ms — ${text.slice(0, 80)}`)
  }
  return result
}

async function queryOne(text, params) {
  const { rows } = await query(text, params)
  return rows[0] ?? null
}

module.exports = { pool, query, queryOne }
