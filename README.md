# Scamium — Document-grounded AI

Scamium is a Phase 1 intermediate RAG application. Upload PDF, DOCX, TXT or Markdown documents and ask questions grounded in their contents, with source citations.

## Architecture
- Frontend: Next.js App Router + TypeScript + Tailwind; deploy to Vercel.
- API: FastAPI (deploy separately, e.g. Render or Railway).
- Storage/retrieval: PostgreSQL + pgvector, semantic and PostgreSQL full-text search combined with Reciprocal Rank Fusion.
- Models: OpenAI embeddings and chat completion API.

Vercel hosts the frontend only. Set `NEXT_PUBLIC_API_URL` to the deployed FastAPI origin. Keep model keys and database credentials on the backend.

## Local setup
1. Start PostgreSQL with pgvector: `docker compose up -d`.
2. Copy `backend/.env.example` to `backend/.env`, set `OPENAI_API_KEY`.
3. In backend: `pip install -r requirements.txt && uvicorn app.main:app --reload`.
4. In frontend: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.
5. Open http://localhost:3000; API docs are at http://localhost:8000/docs.

## Deployment
Provision managed PostgreSQL with pgvector, deploy `backend/` as a Python service, then deploy `frontend/` to Vercel with root directory `frontend` and `NEXT_PUBLIC_API_URL` configured. Set backend `CORS_ORIGINS` to the exact frontend origin.

## Scope and limitations
Includes document upload, extraction, chunking, embeddings, hybrid retrieval, grounded answers and citations. This is Phase 1, not Agentic RAG. Add LangGraph/tool orchestration only in a later phase. Authentication, tenant isolation, background jobs, rate limiting and production-grade observability are not included; do not expose sensitive multi-user workloads until those controls exist.
