---
app-url: https://cherevko-ais.student.kpi.fei.tuke.sk
---

# AIS TUKE

Academic Information System project with a FastAPI backend and a statically exported Next.js frontend served by Nginx.

## Run the complete stack with Docker Compose

1. Copy the example environment file to `.env` in the repository root:

   ```powershell
   Copy-Item .env.example .env
   ```

   Replace `SECRET_KEY` with a unique, private value before using the stack beyond local development.

2. Build and start both services:

   ```sh
   docker-compose up --build
   ```

3. Check service status and health:

   ```sh
   docker-compose ps
   ```

   The backend readiness endpoint is available at <http://localhost:8000/health/ready> and returns `{"status":"ready","database":"connected"}` when the database is reachable. The frontend is served at <http://localhost:3000>.

4. Follow service logs:

   ```sh
   docker-compose logs -f
   ```

The backend creates its tables and demo data on startup. The SQLite database is stored in the `ais_database` Docker volume and survives container recreation.

Demo backend credentials:

- Student: `student@tuke.sk` / `password123`
- Teacher: `teacher@tuke.sk` / `password123`
- Administrator: `admin@tuke.sk` / `password123`

The backend API is served under `/api/`; the Nginx frontend container proxies that path to FastAPI. For example, <http://localhost:3000/api/health/ready> reaches the database readiness endpoint.

## Run the backend without Docker

From `backend/`, install `requirements.txt` in a Python 3.12 environment and start the API:

```sh
uvicorn main:app --reload
```

The API documentation is available at <http://localhost:8000/docs>.

## Frontend development with hot reload

Run the backend as above, then start the Next.js development server from `frontend/`:

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. Next.js Fast Refresh applies frontend changes without rebuilding or restarting Docker containers. In development the browser calls the backend at `http://localhost:8000`; the configured backend CORS origins allow this local setup.
