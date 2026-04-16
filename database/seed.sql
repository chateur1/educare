-- =====================================================
-- EDUCARE — Seed Data (Demo / Development)
-- Run AFTER schema.sql
-- Passwords: all "password123" (hashed with bcrypt 12 rounds)
-- =====================================================

-- Connected to educare (set by Docker)

-- ── Demo users ────────────────────────────────────────────────
-- password for all: "password123"
-- Insert users (children first, then parents linked by parent_id)
INSERT INTO users (name, email, password_hash, role, school, age) VALUES
  ('Lucas Dupont',   'lucas@demo.educare',
   '$2a$12$RxrTzBIInEuUGay.S0MdWe4dVPGiqvQXCXJfDKwZnkF0j0.IrZTyC',
   'child', 'École Jules Ferry', 10),
  ('Sophie Martin',  'sophie@demo.educare',
   '$2a$12$RxrTzBIInEuUGay.S0MdWe4dVPGiqvQXCXJfDKwZnkF0j0.IrZTyC',
   'child', 'École Jules Ferry', 9),
  ('Mme. Bernard',   'teacher@demo.educare',
   '$2a$12$RxrTzBIInEuUGay.S0MdWe4dVPGiqvQXCXJfDKwZnkF0j0.IrZTyC',
   'teacher', 'École Jules Ferry', NULL),
  ('M. Dupont',      'parent@demo.educare',
   '$2a$12$RxrTzBIInEuUGay.S0MdWe4dVPGiqvQXCXJfDKwZnkF0j0.IrZTyC',
   'parent', NULL, NULL),
  ('Dr. Dubois',     'doctor@demo.educare',
   '$2a$12$RxrTzBIInEuUGay.S0MdWe4dVPGiqvQXCXJfDKwZnkF0j0.IrZTyC',
   'doctor', NULL, NULL),
  ('Admin',          'admin@demo.educare',
   '$2a$12$RxrTzBIInEuUGay.S0MdWe4dVPGiqvQXCXJfDKwZnkF0j0.IrZTyC',
   'admin', NULL, NULL)
ON CONFLICT (email) DO NOTHING;

-- Link Lucas to M. Dupont (parent)
UPDATE users SET parent_id = (SELECT id FROM users WHERE email='parent@demo.educare')
WHERE email = 'lucas@demo.educare';
UPDATE users SET parent_id = (SELECT id FROM users WHERE email='parent@demo.educare')
WHERE email = 'sophie@demo.educare';

-- ── Demo sessions ─────────────────────────────────────────────
INSERT INTO sessions (child_id, child_name, grade, session_uid, status, started_at, finished_at)
SELECT
  u.id,
  'Lucas Dupont',
  'CM1',
  'demo-session-001',
  'terminee',
  NOW() - INTERVAL '2 days',
  NOW() - INTERVAL '2 days' + INTERVAL '8 minutes'
FROM users u WHERE u.email = 'lucas@demo.educare'
ON CONFLICT DO NOTHING;

-- ── Demo report ───────────────────────────────────────────────
INSERT INTO reports
  (session_id, dyslexia_score, adhd_score, risk_level, score_total, accuracy_pct, stars, details)
SELECT
  s.id,
  0.62,
  0.75,
  'high',
  320,
  68,
  2,
  '{"adhd":{"score":0.75,"level":"high"},"dyslexia":{"score":0.62,"level":"moderate"}}'::jsonb
FROM sessions s WHERE s.session_uid = 'demo-session-001'
ON CONFLICT DO NOTHING;

-- ── Summary ───────────────────────────────────────────────────
SELECT 'Users:'    AS entity, COUNT(*) FROM users;
SELECT 'Sessions:' AS entity, COUNT(*) FROM sessions;
SELECT 'Reports:'  AS entity, COUNT(*) FROM reports;
