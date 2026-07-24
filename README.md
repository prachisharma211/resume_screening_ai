# ScreenIQ — AI-Based Resume Screening & Ranking System

A complete, full-stack, end-to-end system that lets an HR team post a job, upload a batch of
resumes, and instantly get a **ranked, automatically-screened shortlist** driven by a real
**NLP pipeline** (spaCy preprocessing + TF-IDF/cosine-similarity semantic matching + a curated
skill-taxonomy matcher).

This is not a demo with mocked scores — every score in the UI comes from text actually
extracted from the uploaded resume file and actually compared against the job description.

---

## What it does

- **Automated HR screening** — upload PDF/DOCX/TXT resumes in bulk, and each one is parsed,
  analysed, scored, and automatically bucketed into **Shortlisted / Under Review / Rejected**.
- **Resume ranking system** — candidates for a job are ranked by a weighted 0–100 match score,
  shown with sortable table, search, and status filters.
- **Rank resumes against a job description** — the JD's required skills are auto-extracted by
  the NLP pipeline, then compared against each resume's extracted skills, experience, and
  education, plus a TF-IDF cosine-similarity "semantic fit" score.
- **HR override workflow** — a reviewer can manually promote/reject a candidate with a note;
  overrides are flagged distinctly from automated decisions.
- **CSV export** of the ranked candidate list (optionally filtered by status).
- **Dashboard** with aggregate stats (active jobs, resumes screened, shortlisted count, average
  match score) and a screening-outcome breakdown chart.
- **Candidate detail view** with a score breakdown chart (semantic / skill / experience /
  education) and matched-vs-missing skill chips.

## NLP pipeline (the mandatory technology)

Implemented in `backend/app/nlp/`, run on every resume and job description:

1. **`preprocessing.py`** — spaCy (`en_core_web_sm`) tokenises the text, removes stopwords and
   punctuation, and lemmatises every token. Also runs spaCy NER to help detect candidate names,
   plus regex-based email/phone/years-of-experience extraction.
2. **`extractor.py`** — converts PDF (`pdfplumber`) / DOCX (`python-docx`) / TXT files to raw
   text, then extracts structured fields: candidate name, email, phone, years of experience,
   education level, and a skill list (phrase-matched against a 100+ term skill taxonomy in
   `skills_data.py` covering languages, frameworks, cloud/DevOps, data/ML, soft skills, etc).
3. **`scorer.py`** — the ranking engine:
   - **Semantic score (35%)** — spaCy-cleaned JD text and resume text are vectorised with
     scikit-learn's `TfidfVectorizer` (uni+bi-grams) and compared with **cosine similarity**.
   - **Skill match score (40%)** — overlap between the JD's auto-extracted required skills and
     the candidate's extracted skills.
   - **Experience score (15%)** — candidate's detected years of experience vs. the job's minimum.
   - **Education score (10%)** — candidate's detected education level vs. a bachelor's baseline.
   - The weighted **final score (0–100)** determines the automated status:
     `>= 65` → Shortlisted · `40–64` → Under Review · `< 40` → Rejected (thresholds configurable
     via `.env`).

## Tech stack

| Layer     | Technology                                                                 |
|-----------|-----------------------------------------------------------------------------|
| Frontend  | React 18 (Vite), Tailwind CSS, Framer Motion, Recharts, React Router, Axios |
| Backend   | FastAPI, SQLAlchemy, Pydantic, python-jose (JWT), passlib (bcrypt)          |
| NLP/ML    | spaCy, scikit-learn (TF-IDF + cosine similarity), pdfplumber, python-docx   |
| Database  | SQLite by default (zero setup) — swappable to PostgreSQL via `.env`        |

## Project structure

```
resume-screening-ai/
├── backend/
│   ├── app/
│   │   ├── main.py               # FastAPI app entrypoint
│   │   ├── config.py             # Settings loaded from .env
│   │   ├── database.py           # SQLAlchemy engine/session
│   │   ├── models.py             # ORM models (HRUser, Job, Resume, ScreeningResult)
│   │   ├── schemas.py            # Pydantic request/response schemas
│   │   ├── auth.py               # Password hashing + JWT auth
│   │   ├── nlp/
│   │   │   ├── skills_data.py    # Curated skill taxonomy + education levels
│   │   │   ├── preprocessing.py  # spaCy tokenise/clean/lemmatise + NER + regex extraction
│   │   │   ├── extractor.py      # PDF/DOCX/TXT parsing + structured field extraction
│   │   │   └── scorer.py         # TF-IDF cosine similarity + weighted ranking engine
│   │   ├── routers/
│   │   │   ├── auth.py           # /api/auth/*
│   │   │   ├── jobs.py           # /api/jobs/*
│   │   │   ├── resumes.py        # /api/jobs/{id}/resumes, /api/resumes/{id}
│   │   │   └── screening.py      # status override + /api/dashboard/stats
│   │   └── utils/file_utils.py   # upload validation & storage
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── pages/                # Login, Register, Dashboard, Jobs, CreateJob, JobDetail, CandidateDetail
│   │   ├── components/           # AppShell, ScoreRing, StatusBadge, ResumeUploadZone, etc.
│   │   ├── context/              # AuthContext, ToastContext
│   │   └── api/                  # axios client + API functions
│   ├── package.json
│   └── .env.example
└── README.md
```

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+** and npm
- No external database server required (SQLite file is created automatically). PostgreSQL is
  optional — see `.env.example` in the backend.

---

## 1. Download / unzip the project

If you received this as a `.zip`, extract it, then open a terminal in the extracted
`resume-screening-ai` folder. All commands below assume you're in that folder.

## 2. Backend setup & run

```bash
cd backend

# create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# install dependencies
pip install -r requirements.txt

# download the spaCy English model used by the NLP pipeline
python -m spacy download en_core_web_sm

# create your local environment file
cp .env.example .env            # Windows: copy .env.example .env

# run the API server (auto-creates resume_screening.db on first run)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend is now running at **http://localhost:8000**.
- Interactive API docs (Swagger UI): **http://localhost:8000/docs**
- Health check: **http://localhost:8000/api/health**

## 3. Frontend setup & run

Open a **second terminal**:

```bash
cd frontend

# install dependencies
npm install

# create your local environment file
cp .env.example .env            # Windows: copy .env.example .env

# run the dev server
npm run dev
```

The app is now running at **http://localhost:5173**. Open it in your browser.

## 4. Try it out

1. Go to **http://localhost:5173/register** and create an HR account.
2. Click **New job posting**, paste in a real job description (the more detail, the better the
   skill extraction) and set a minimum experience.
3. Open the job, click **Upload resumes**, and drop in a few PDF/DOCX/TXT resumes.
4. Watch them appear instantly in the **ranked candidates** list with a score ring, matched
   skills, and an automated status.
5. Click into a candidate to see the full score breakdown, matched vs. missing skills, and
   override the automated decision if you want.
6. Use **Export CSV** to download the ranked list.

---

## Configuration reference (`backend/.env`)

| Variable                    | Default                              | Purpose                                   |
|------------------------------|--------------------------------------|--------------------------------------------|
| `DATABASE_URL`               | `sqlite:///./resume_screening.db`    | Swap for a PostgreSQL URL if desired        |
| `SECRET_KEY`                 | *(change in production)*             | JWT signing secret                          |
| `ACCESS_TOKEN_EXPIRE_MINUTES`| `1440`                               | Login session length                        |
| `FRONTEND_ORIGIN`            | `http://localhost:5173`              | Allowed CORS origin                         |
| `MAX_UPLOAD_MB`               | `5`                                  | Max resume file size                        |
| `SHORTLIST_THRESHOLD`        | `65`                                 | Final score ≥ this → Shortlisted            |
| `REVIEW_THRESHOLD`           | `40`                                 | Final score ≥ this → Under Review           |

## Using PostgreSQL instead of SQLite (optional)

1. Create a database, e.g. `createdb resume_screening`.
2. In `backend/.env`, set:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/resume_screening
   ```
3. Install the driver: `pip install psycopg2-binary`
4. Restart the backend — tables are created automatically on startup.

---

## API overview

All endpoints except `/api/auth/register` and `/api/auth/login` require a
`Authorization: Bearer <token>` header. Full interactive docs at `/docs`.

| Method & path                              | Purpose                                      |
|---------------------------------------------|-----------------------------------------------|
| `POST /api/auth/register`                   | Create an HR account                          |
| `POST /api/auth/login`                      | Log in, get a JWT                             |
| `GET  /api/auth/me`                         | Current user                                  |
| `POST /api/jobs`                            | Create a job posting (auto-extracts skills)   |
| `GET  /api/jobs`                            | List your job postings                        |
| `GET/PUT/DELETE /api/jobs/{id}`              | Get / update / delete a job posting           |
| `POST /api/jobs/{id}/resumes`               | Bulk-upload & screen resumes (multipart)      |
| `GET  /api/jobs/{id}/resumes`               | Ranked candidate list (filter by status/search)|
| `GET  /api/jobs/{id}/resumes/export`        | Download ranked list as CSV                   |
| `GET/DELETE /api/resumes/{id}`               | Candidate detail / remove a resume            |
| `PATCH /api/resumes/{id}/status`            | HR override of the screening status           |
| `GET  /api/dashboard/stats`                 | Aggregate dashboard stats                     |

## Security notes

- Passwords are hashed with bcrypt (`passlib`).
- Auth uses signed JWTs (`python-jose`), verified on every protected endpoint.
- File uploads are validated by extension and size before being written to disk with a
  randomised filename.
- Every job/resume endpoint checks that the resource belongs to the authenticated HR user.
- Change `SECRET_KEY` in `.env` before any real deployment.

## Troubleshooting

- **`OSError: [E050] Can't find model 'en_core_web_sm'`** — run
  `python -m spacy download en_core_web_sm` inside the backend virtual environment.
- **CORS errors in the browser console** — make sure `FRONTEND_ORIGIN` in `backend/.env`
  matches the URL the frontend is actually served on.
- **Frontend can't reach the API** — confirm `VITE_API_URL` in `frontend/.env` points to your
  running backend (default `http://localhost:8000`), then restart `npm run dev`.
- **Port already in use** — stop whatever is on 8000/5173, or run with a different port
  (`uvicorn app.main:app --reload --port 8001`, updating `VITE_API_URL` to match).
