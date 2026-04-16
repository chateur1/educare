# Educare — Architecture

## Overview

```
┌─────────────────────────────────────────────────────┐
│                   React PWA (Vite)                   │
│  Landing · Login · Screening · Results · Dashboards  │
└──────────────────────┬──────────────────────────────┘
                       │ HTTP (Axios) / JWT
┌──────────────────────▼──────────────────────────────┐
│              Node.js / Express API                   │
│  /api/auth  ·  /api/screening  ·  /api/results       │
│                                                      │
│  aiService.js — Rule-based ADHD & Dyslexia scorer    │
└──────────────────────┬──────────────────────────────┘
                       │ pg (node-postgres)
┌──────────────────────▼──────────────────────────────┐
│                  PostgreSQL                          │
│  users · sessions · events · reports · interventions │
└─────────────────────────────────────────────────────┘
```

## Data Flow

```
Child plays screening games
        │
        ▼
Behavioral events logged → POST /api/screening/:id/events
        │
        ▼
Session complete → POST /api/screening/:id/complete
        │
        ▼
aiService.score(events) → ADHD score + Dyslexia score
        │
        ▼
Report saved to DB → GET /api/results/:id
        │
        ├── Teacher dashboard (Recharts)
        ├── Parent dashboard
        └── Doctor portal (if ADHD high → confirm/reject)
```

## AI Scoring Rules (ADHD)

| Signal | Condition | Weight |
|--------|-----------|--------|
| Impulsivity | false_alarms > 3 OR misses > 3 | +0.3 |
| Slow reaction | avg RT > 1000ms | +0.2 |
| Low memory | sequence < 3 | +0.2 |
| Many mistakes | mistakes > 3 | +0.2 |
| Low flexibility | accuracy < 60% | +0.2 |
| Slow switching | avg RT > 1500ms | +0.1 |

**Thresholds:** < 0.3 = Low · 0.3–0.7 = Moderate · ≥ 0.7 = High

## Role-Based Access

| Role | Access |
|------|--------|
| `child` | /child, /screening, /results |
| `teacher` | /teacher (all sessions), /screening |
| `parent` | /parent (own child only) |
| `doctor` | /doctor (confirmations), all reports |
| `admin` | everything |

## Security

- JWT tokens (7d expiry), stored in localStorage
- bcrypt (12 rounds) for password hashing
- Role-based middleware on all API routes
- CORS restricted to frontend origin
- No PII in JWT payload (only id + role + name)
