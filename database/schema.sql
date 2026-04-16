-- =====================================================
-- EDUCARE — PostgreSQL Schema
-- Run: psql -U postgres -d educare -f schema.sql
-- =====================================================

-- Database is created automatically by Docker via POSTGRES_DB env var

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL       PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'teacher'
                CHECK (role IN ('child','teacher','parent','doctor','admin')),
  school        VARCHAR(150),
  age           INT,
  parent_id     INT         REFERENCES users(id) ON DELETE SET NULL,  -- child's parent
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role  ON users(role);

-- ── Screening Sessions ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  id          SERIAL      PRIMARY KEY,
  child_id    INT         REFERENCES users(id) ON DELETE SET NULL,
  child_name  VARCHAR(100),
  grade       VARCHAR(20),
  session_uid VARCHAR(50) UNIQUE,
  status      VARCHAR(20) DEFAULT 'en_cours'
              CHECK (status IN ('en_cours','terminee','abandonnee')),
  started_at  TIMESTAMPTZ DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sessions_child   ON sessions(child_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status  ON sessions(status);

-- ── Behavioral Events ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS events (
  id         BIGSERIAL   PRIMARY KEY,
  session_id INT         NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  type       VARCHAR(50) NOT NULL,
  payload    JSONB       DEFAULT '{}',
  ts         BIGINT      NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id);
CREATE INDEX IF NOT EXISTS idx_events_type    ON events(type);

-- ── Reports ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reports (
  id                 SERIAL      PRIMARY KEY,
  session_id         INT         UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
  dyslexia_score     FLOAT       DEFAULT 0,
  adhd_score         FLOAT       DEFAULT 0,
  risk_level         VARCHAR(20) DEFAULT 'low'
                     CHECK (risk_level IN ('low','moderate','high')),
  score_total        INT         DEFAULT 0,
  accuracy_pct       INT         DEFAULT 0,
  stars              INT         DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
  details            JSONB       DEFAULT '{}',
  -- Medical confirmation
  medical_confirmed  BOOLEAN,
  medical_notes      TEXT,
  doctor_id          INT         REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at        TIMESTAMPTZ,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_session    ON reports(session_id);
CREATE INDEX IF NOT EXISTS idx_reports_risk_level ON reports(risk_level);
CREATE INDEX IF NOT EXISTS idx_reports_pending
  ON reports(medical_confirmed) WHERE risk_level = 'high';

-- ── Intervention Programs ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS interventions (
  id           SERIAL      PRIMARY KEY,
  report_id    INT         REFERENCES reports(id) ON DELETE CASCADE,
  child_id     INT         REFERENCES users(id)   ON DELETE CASCADE,
  program_type VARCHAR(30) NOT NULL
               CHECK (program_type IN ('dyslexia','adhd','dyscalculia')),
  status       VARCHAR(20) DEFAULT 'active'
               CHECK (status IN ('active','paused','completed')),
  progress_pct INT         DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Notifications ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         SERIAL      PRIMARY KEY,
  user_id    INT         REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(50) NOT NULL,
  title      VARCHAR(200),
  body       TEXT,
  level      VARCHAR(20) DEFAULT 'info'
             CHECK (level IN ('info','warn','danger')),
  read       BOOLEAN     DEFAULT FALSE,
  payload    JSONB       DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read);

-- ── Updated_at trigger ────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER interventions_updated_at
  BEFORE UPDATE ON interventions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
