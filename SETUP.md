# SGU Analytics Dashboard — Setup Guide

## Prerequisites
- Node.js >= 18
- A Google Cloud project with BigQuery enabled
- A service account with **BigQuery Data Viewer** + **BigQuery Job User** roles

---

## BigQuery Schema

Create these tables in your dataset (`sgu_analytics`):

### `students`
| Column           | Type   |
|------------------|--------|
| student_id       | STRING |
| name             | STRING |
| department       | STRING |
| enrollment_date  | DATE   |

### `courses`
| Column      | Type    |
|-------------|---------|
| course_id   | STRING  |
| course_name | STRING  |
| department  | STRING  |
| credits     | INTEGER |

### `enrollments`
| Column     | Type    |
|------------|---------|
| student_id | STRING  |
| course_id  | STRING  |
| semester   | STRING  |
| marks      | FLOAT   |
| grade      | STRING  |

---

## Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env — fill in GOOGLE_CLOUD_PROJECT_ID and path to service account key
npm install
npm run dev
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## Production Build

```bash
# Frontend
cd frontend && npm run build   # outputs to frontend/dist/

# Backend
cd backend && NODE_ENV=production npm start
```

## Environment Variables (backend/.env)

| Variable                        | Description                                  |
|---------------------------------|----------------------------------------------|
| GOOGLE_CLOUD_PROJECT_ID         | Your GCP project ID                          |
| GOOGLE_APPLICATION_CREDENTIALS  | Path to service account JSON key             |
| BIGQUERY_DATASET                | Dataset name (default: sgu_analytics)        |
| PORT                            | API server port (default: 5000)              |
| CORS_ORIGINS                    | Comma-separated allowed frontend origins     |
| CACHE_TTL                       | Query cache TTL in seconds (default: 300)    |
