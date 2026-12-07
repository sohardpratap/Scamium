# Scamium — Document-grounded AI

Scamium is a Phase 1 intermediate Retrieval-Augmented Generation application. Upload PDF, DOCX, TXT or Markdown documents, then ask questions grounded in their contents with source references.

## What works in the application

- Next.js frontend with a preview mode that renders even when the API is not configured.
- PDF, DOCX, TXT and Markdown text extraction.
- Overlapping chunking and OpenAI embeddings.
- PostgreSQL + pgvector storage.
- Semantic retrieval and PostgreSQL full-text keyword retrieval, fused with Reciprocal Rank Fusion.
- LLM answers grounded in retrieved passages, with source excerpts and page references where available.
- Document listing and deletion.

Scanned/image-only PDFs are not OCR processed. This version is single-workspace: it has no authentication or per-user tenant isolation. Do not use it for confidential multi-user workloads until those are implemented.

## Architecture

- Frontend: Next.js App Router + TypeScript + Tailwind (Vercel).
- API: FastAPI (Render or another Python container host).
- Database: managed PostgreSQL with the pgvector extension (Neon or Supabase).
- Models: OpenAI embeddings and chat completions.

Vercel hosts the frontend only. The Python API and database must be deployed separately. Never put OpenAI or database secrets in frontend environment variables.

## Run locally

1. Install Docker and Python 3.11+, Node.js 20+.
2. Start PostgreSQL with pgvector from the repository root: `docker compose up -d`.
3. Copy `backend/.env.example` to `backend/.env` and add a valid `OPENAI_API_KEY`.
4. In a terminal: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload`.
5. In another terminal: `cd frontend && npm install && npm run dev`.
6. Open `http://localhost:3000`. API docs: `http://localhost:8000/docs`.

If the frontend has no `NEXT_PUBLIC_API_URL`, it starts in clearly labelled preview mode. The preview is for checking the interface only; it does not index files or retrieve real content.

## Deploy the frontend to Vercel

1. Import `sohardpratap/Scamium` into Vercel.
2. Set the project Root Directory to `frontend`.
3. Framework preset: Next.js. Use Node.js 20 or newer.
4. For a UI preview, leave `NEXT_PUBLIC_API_URL` unset. Vercel will build the frontend and show the preview-mode interface.
5. To enable real uploads and RAG chat, set `NEXT_PUBLIC_API_URL` to the public HTTPS origin of the deployed FastAPI API, then redeploy.

The Vercel project configuration is in `frontend/vercel.json`.

## Deploy the backend

1. Create a managed PostgreSQL database that supports pgvector. Enable the `vector` extension for the database.
2. In Render, create a Blueprint from this repository using the root `render.yaml`, or create a Docker web service with Dockerfile path `backend/Dockerfile` and Docker context `backend`.
3. Set `DATABASE_URL` to the provider's PostgreSQL connection string and `OPENAI_API_KEY` to your OpenAI API key.
4. Set `CORS_ORIGINS` to the exact Vercel production origin, e.g. `https://your-project.vercel.app` (comma-separated origins are supported).
5. Wait for `/health` to return `{"status":"ok"}`.
6. Add that API origin to Vercel as `NEXT_PUBLIC_API_URL` and redeploy the frontend.

The API creates its initial tables and indexes on startup. The database user must have permission to enable pgvector and create tables/indexes. For stricter production operations, replace startup DDL with versioned migrations.

## Environment variables

Backend (`backend/.env` or host environment):
- `OPENAI_API_KEY` — required, server-side only.
- `DATABASE_URL` — required PostgreSQL connection string with pgvector available.
- `OPENAI_CHAT_MODEL` — optional, defaults to `gpt-4o-mini`.
- `OPENAI_EMBEDDING_MODEL` — optional, defaults to `text-embedding-3-small` (1536 dimensions).
- `CORS_ORIGINS` — allowed frontend origins.

Frontend (`frontend/.env.local` or Vercel):
- `NEXT_PUBLIC_API_URL` — FastAPI public origin. Optional for frontend preview mode.

## Current limitations

- Single shared workspace; no login, authorization, tenant isolation or per-user document ownership.
- No OCR for scanned PDFs.
- No background task queue; document extraction and embedding run in the upload request.
- No cross-encoder reranker yet; retrieval uses RRF fusion.
- No rate limiting, quotas, malware scanning or production observability.
- Agentic orchestration is intentionally not included; this is Phase 1 RAG.

Do not expose this deployment to untrusted users or upload sensitive documents until access control, isolation, abuse controls and operational safeguards are added.
