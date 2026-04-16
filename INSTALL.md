# Educare — Guide d'installation

## Démarrage rapide (frontend uniquement — mode démo)

> Pas besoin de base de données ni de backend. Fonctionne 100% en localStorage.

### Windows (PowerShell)
```powershell
# 1. Autoriser les scripts (une seule fois)
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

# 2. Aller dans le dossier frontend
cd educare-v2\frontend

# 3. Installer les dépendances
npm install

# 4. Lancer
npm run dev
```

### Mac / Linux
```bash
cd educare-v2/frontend
npm install
npm run dev
```

Ouvrir **http://localhost:5173** dans le navigateur. ✅

---

## Comptes démo (sans backend)

Sur la page d'accueil ou login, clique directement sur un des boutons démo :

| Rôle | Accès |
|------|-------|
| 🧒 Enfant | Séance de dépistage → 4 mini-jeux |
| 👩‍🏫 Enseignant | Dashboard + graphiques |
| 👨‍👩‍👧 Parent | Résultats de l'enfant |
| ⚕️ Médecin | Confirmations TDAH |

---

## Installation complète avec backend (optionnel)

### Prérequis
- Node.js 18+ (`node -v`)
- PostgreSQL 14+ (`psql --version`)

### 1. Base de données
```bash
# Créer la base
psql -U postgres -c "CREATE DATABASE educare;"

# Créer les tables
psql -U postgres -d educare -f database/schema.sql

# Ajouter les données de démo
psql -U postgres -d educare -f database/seed.sql
```

### 2. Backend
```bash
cd educare-v2/backend

# Configurer l'environnement
# Éditer .env : mettre DB_PASSWORD=votre_mot_de_passe

npm install
npm run dev
# → http://localhost:5000
# → http://localhost:5000/api/health ✓
```

### 3. Frontend (avec proxy vers backend)
```bash
cd educare-v2/frontend
npm install
npm run dev
# → http://localhost:5173
```

### Comptes de démo (avec backend)
```
Email : teacher@demo.educare  Mot de passe : password123
Email : doctor@demo.educare   Mot de passe : password123
Email : parent@demo.educare   Mot de passe : password123
Email : lucas@demo.educare    Mot de passe : password123
```

---

## Build production

```bash
cd frontend
npm run build
# → génère frontend/dist/

# Prévisualiser le build
npm run preview
```

## Déploiement Vercel (gratuit)

```bash
# Depuis le dossier frontend/
npx vercel
# Suivre les instructions → URL publique en 60 secondes
```

---

## Résolution de problèmes

| Erreur | Solution |
|--------|----------|
| `npm : Impossible de charger...` | Exécuter `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` |
| `Cannot find package.json` | Vérifier d'être dans `educare-v2/frontend/` |
| Page blanche dans le navigateur | Ouvrir F12 → Console → copier l'erreur |
| `@/ not found` | Vérifier que `vite.config.js` contient `alias: { '@': path.resolve(..., './src') }` |
| Port 5173 occupé | Ajouter `--port 5174` : `npm run dev -- --port 5174` |
