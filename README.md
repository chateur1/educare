# Educare

Early detection platform for ADHD and dyslexia in children aged 8 to 12.

Built for the **Code2Cure x IEEE SIGHT Day Congress 4.0 — 2026**.

---

## Table of Contents

- [Description](#description)
- [Features](#features)
- [Technologies](#technologies)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Demo Accounts](#demo-accounts)
- [Scoring Model](#scoring-model)
- [Example Output](#example-output)
- [Contributing](#contributing)
- [License](#license)

---

## Description

Educare is a full-stack web application that assists educators, parents, and clinicians in identifying early behavioural indicators of ADHD and dyslexia. Children aged 8 to 12 complete a series of six gamified cognitive tasks. Their responses are analysed in real time using a rule-based scoring engine, a client-side neural network (Brain.js), and an optional LLM-generated clinical summary via the Groq API.

Results are presented through role-specific dashboards for teachers, parents, and physicians. High-risk ADHD results are routed through a structured medical review workflow before any intervention programme is activated.

> **Important:** Educare is a screening tool only. It does not produce clinical diagnoses. All results must be confirmed by a qualified healthcare professional.

---

## Features

### Screening
- Six gamified cognitive tasks: reading accuracy, phonemic awareness, working memory, sustained attention, cognitive flexibility, and number sense
- Real-time behavioural scoring with normalised risk scores between 0 and 1
- Phonetic error detection including letter reversal classification (b/d, p/q)
- Sentence rewriting accuracy analysis for dyslexia detection

### Artificial Intelligence
- Client-side neural network (Brain.js) trained on 1,200 synthetic profiles
- LLM-generated clinical summaries and personalised recommendations via Groq API (LLaMA 3.3 70B)
- Confidence scoring for each prediction
- Fallback to rule-based engine when AI is unavailable

### User Management
- Role-based access control with four roles: child, teacher, parent, and physician
- JWT authentication with bcrypt password hashing
- Parent-child account linking at registration

### Dashboards
- Teacher dashboard with class-level risk data, charts, and high-risk student alerts
- Parent dashboard with personalised AI-generated recommendations
- Physician portal for medical review and ADHD confirmation workflow

### Accessibility
- OpenDyslexic font toggle
- Sound feedback toggle
- Progressive Web App with offline support

---

## Technologies

| Layer      | Technology                                      | Version  |
|------------|-------------------------------------------------|----------|
| Frontend   | React                                           | 18.2     |
| Frontend   | Vite                                            | 5.2      |
| Frontend   | Tailwind CSS                                    | 3.4      |
| Frontend   | Recharts                                        | 2.12     |
| Frontend   | React Router                                    | 6.22     |
| AI (local) | Brain.js                                        | 1.6      |
| AI (cloud) | Groq API — LLaMA 3.3 70B                       | —        |
| Backend    | Node.js                                         | 20       |
| Backend    | Express                                         | 4.19     |
| Database   | PostgreSQL                                      | 16       |
| Auth       | JSON Web Tokens + bcryptjs                      | —        |
| DevOps     | Docker, Docker Compose                          | —        |

---

## Project Structure

```
educare/
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── manifest.json
│   │   └── sw.js                        # Service worker (PWA)
│   └── src/
│       ├── components/
│       │   ├── common/                  # Button, LoadingSpinner, Confetti, NotificationBell
│       │   ├── layout/                  # Navbar, ProtectedRoute
│       │   ├── results/                 # RiskBadge, AIAnalysis
│       │   └── screening/               # Six task components, ProgressBar
│       ├── context/
│       │   └── AuthContext.jsx          # JWT authentication and role management
│       ├── hooks/
│       │   ├── useLocalStorage.js
│       │   ├── useNotifications.js
│       │   └── useTimer.js
│       ├── lib/
│       │   ├── scoring.js               # Behavioural scoring engine (ADHD + dyslexia)
│       │   ├── brainModel.js            # Brain.js neural network
│       │   ├── trainingData.js          # Synthetic training profiles
│       │   ├── groqService.js           # Groq API integration
│       │   ├── exportPDF.js             # PDF report generation
│       │   ├── notifications.js         # In-app notification system
│       │   └── sound.js                 # Web Audio API feedback
│       ├── pages/                       # Route-level page components
│       ├── routes/
│       │   └── AppRouter.jsx            # Role-based routing
│       └── services/
│           ├── api.js                   # Axios instance with JWT interceptor
│           ├── auth.service.js
│           └── screening.service.js
├── backend/
│   ├── config/
│   │   └── db.js                        # PostgreSQL connection pool
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── screeningController.js
│   │   └── resultController.js
│   ├── middleware/
│   │   └── authMiddleware.js            # JWT verification and role authorisation
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── screeningRoutes.js
│   │   └── resultRoutes.js
│   ├── services/
│   │   └── aiService.js                 # Server-side scoring engine
│   └── server.js
├── database/
│   ├── schema.sql                       # PostgreSQL schema
│   └── seed.sql                         # Demo accounts and sample data
├── docs/
│   ├── api-docs.md
│   └── architecture.md
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose
- Node.js 20 or higher (for local development without Docker)
- A free Groq API key — available at [console.groq.com](https://console.groq.com)

---

## Installation

### Option 1 — Docker (recommended)

```bash
# Clone the repository
git clone https://github.com/chateur1/projet.git
cd projet

# Copy the environment file
cp frontend/.env.example frontend/.env

# Add your Groq API key to frontend/.env
# VITE_GROQ_API_KEY=gsk_your_key_here

# Start all services
docker-compose up --build
```

| Service   | URL                              |
|-----------|----------------------------------|
| Frontend  | http://localhost:5173            |
| Backend   | http://localhost:5000/api/health |
| pgAdmin   | http://localhost:8081            |

### Option 2 — Local development

```bash
# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npm run dev

# Frontend (separate terminal)
cd frontend
npm install brain.js
npm run dev
```

### Reset the database

```bash
docker-compose down
docker volume rm projet_educare_db_data
docker-compose up --build
```

---

## Configuration

### frontend/.env

```env
VITE_API_URL=http://localhost:5000/api
VITE_GROQ_API_KEY=gsk_your_groq_api_key_here
```

### backend/.env

```env
PORT=5000
NODE_ENV=development
DB_HOST=db
DB_PORT=5432
DB_NAME=educare
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

> The `.env` files are listed in `.gitignore` and will not be committed to version control.

---

## Usage

### Screening workflow

1. A child logs in and navigates to the screening page.
2. The child completes six cognitive tasks in sequence (approximately 10 minutes).
3. Results are scored automatically and saved to the session history.
4. The child and parent are shown a detailed results report.
5. High-risk ADHD results are flagged and sent to the physician portal.
6. The physician reviews the behavioural data and confirms or rejects the flag.
7. Once confirmed, the corresponding intervention programme is unlocked.

### Running the scoring tests

```bash
cd frontend
npm test
# Expected: 49 tests passed, 0 failed
```

---

## Demo Accounts

The seed data provides the following accounts for testing:

| Role       | Email                      | Password     |
|------------|----------------------------|--------------|
| Child      | lucas@demo.educare         | password123  |
| Teacher    | teacher@demo.educare       | password123  |
| Parent     | parent@demo.educare        | password123  |
| Physician  | doctor@demo.educare        | password123  |

---

## Scoring Model

### ADHD signals

| Signal                    | Condition                             | Weight |
|---------------------------|---------------------------------------|--------|
| Impulsivity               | False alarms or misses greater than 3 | +0.30  |
| Slow reaction time        | Mean reaction time above 1000 ms      | +0.20  |
| Erratic timing rhythm     | Coefficient of variation above 0.5    | +0.10  |
| Low working memory        | Max sequence recalled below 3         | +0.20  |
| High memory error rate    | Memory mistakes above 3               | +0.20  |
| Low cognitive flexibility | Task switch accuracy below 60%        | +0.20  |

### Dyslexia signals

| Signal                       | Weight |
|------------------------------|--------|
| Reading error rate           | 25%    |
| Hesitation rate              | 10%    |
| Letter reversals (b/d, p/q)  | 15%    |
| Phoneme confusions           | 10%    |
| Writing reproduction score   | 25%    |
| Word error rate in writing   | 10%    |
| Error quality (similarity)   | 5%     |

**Risk thresholds:** below 0.30 = Low, 0.30 to 0.69 = Moderate, 0.70 and above = High.

---

## Example Output

After completing a screening session, the results page displays:

```
Session Report — Lucas Dupont

ADHD          Score: 28%   Level: Low
Dyslexia      Score: 45%   Level: Moderate
Dyscalculia   Score: 31%   Level: Moderate

Neural Network (Brain.js)
  Architecture : 8 -> 16 -> 8 -> 2
  Training set : 1,200 synthetic profiles
  Accuracy     : 89.3%
  Confidence   : 74%

AI Analysis (Groq — LLaMA 3.3 70B)
  "Lucas shows moderate phonological difficulty indicators.
   Recommended: daily reading sessions with phoneme reinforcement
   exercises. No ADHD indicators detected at this time."
```

---

## Contributing

Contributions are welcome. To contribute to this project:

1. Fork the repository.
2. Create a feature branch from `main`.

   ```bash
   git checkout -b feature/your-feature-name
   ```

3. Make your changes and commit them with a clear message.

   ```bash
   git commit -m "feat: add description of your change"
   ```

4. Push the branch and open a pull request.

   ```bash
   git push origin feature/your-feature-name
   ```

### Commit convention

| Prefix   | Description                         |
|----------|-------------------------------------|
| feat     | New feature                         |
| fix      | Bug fix                             |
| docs     | Documentation changes               |
| refactor | Code refactoring without new feature|
| test     | Adding or updating tests            |
| chore    | Build or configuration changes      |

### Code standards

- Frontend: React functional components with hooks only. No class components.
- Backend: CommonJS modules. Async/await for all database queries.
- All new scoring logic must include corresponding test cases in `scoring.test.js`.
- Do not commit `.env` files or API keys.

---

## Known Limitations

- Session data is stored in browser `localStorage`. Clearing the browser cache removes all history. A production deployment should persist data exclusively through the PostgreSQL backend.
- The neural network is trained on synthetic data and has not undergone clinical validation.
- JWT tokens are stored in `localStorage`, which is susceptible to XSS attacks. A production deployment should use HttpOnly cookies.
- The `/screening` route is restricted to the child role. Teachers must use a child account to run a session.

---

## License

This project is licensed under the MIT License.

```
MIT License

Copyright (c) 2026 Educare — Code2Cure x IEEE SIGHT Day Congress 4.0

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
