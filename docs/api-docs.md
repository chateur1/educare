# Educare — API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <token>`

---

## Auth

### POST /auth/login
```json
// Request
{ "email": "teacher@demo.educare", "password": "password123" }

// Response 200
{ "token": "eyJ...", "user": { "id": 3, "name": "Mme. Bernard", "role": "teacher" } }
```

### POST /auth/register
```json
// Request
{ "name": "Jean", "email": "jean@ecole.fr", "password": "secret123", "role": "teacher" }

// Response 201
{ "token": "eyJ...", "user": { ... } }
```

### GET /auth/me 🔒
```json
// Response 200
{ "id": 3, "name": "Mme. Bernard", "email": "teacher@demo.educare", "role": "teacher" }
```

---

## Screening

### POST /screening/start 🔒
```json
// Request
{ "childName": "Lucas", "grade": "CM1", "age": 10 }

// Response 201
{ "id": 42, "session_uid": "abc123", "status": "en_cours" }
```

### POST /screening/:sessionId/events 🔒
```json
// Request
{
  "events": [
    { "type": "lecture", "payload": { "ok": true, "lat_ms": 1800 }, "ts": 1714000000 },
    { "type": "attn_hit", "payload": { "lat_ms": 520 }, "ts": 1714000050 }
  ]
}

// Response 200
{ "ok": true, "inserted": 2 }
```

### POST /screening/:sessionId/complete 🔒
```json
// Request
{ "stats": { "score": 280, "accuracy": 72, "stars": 2 } }

// Response 200
{ "ok": true, "report": { "id": 7, "adhd_score": 0.65, "dyslexia_score": 0.42, "risk_level": "moderate" } }
```

### GET /screening/:sessionId/report 🔒
```json
// Response 200
{
  "id": 7, "adhd_score": 0.65, "dyslexia_score": 0.42,
  "risk_level": "moderate", "score_total": 280, "stars": 2,
  "child_name": "Lucas", "grade": "CM1"
}
```

---

## Results

### GET /results 🔒 (teacher/doctor)
Returns array of all reports with session info.

### GET /results/pending 🔒 (doctor only)
Returns high-risk reports awaiting medical confirmation.

### GET /results/:reportId 🔒
Returns single report details.

### POST /results/:reportId/confirm 🔒 (doctor only)
```json
// Request
{ "confirmed": true, "notes": "Symptômes cohérents avec un TDAH de type inattentif." }

// Response 200
{ "ok": true, "message": "TDAH confirmé — programme d'intervention activé" }
```

---

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Enfant | lucas@demo.educare | password123 |
| Enseignant | teacher@demo.educare | password123 |
| Parent | parent@demo.educare | password123 |
| Médecin | doctor@demo.educare | password123 |

---

## Error Responses

```json
{ "error": "Description du problème" }
```

| Code | Meaning |
|------|---------|
| 400 | Données manquantes ou invalides |
| 401 | Token manquant ou expiré |
| 403 | Rôle insuffisant |
| 404 | Ressource introuvable |
| 500 | Erreur interne du serveur |
