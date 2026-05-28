# AI Lecture Notes Generator

AI Lecture Notes Generator is a modern, production-ready web application that turns long-form university lecture recordings (1-3 hours) into high-fidelity, structured study materials (detailed notes, summaries, active recall flashcards, and exam preparation Q&As) using the **Gemini 2.5 API** and **faster-whisper**.

## Project Highlights & Architecture

- **Speech-to-Text Pipeline**: Powered by `faster-whisper` (or OpenAI Whisper). Audio processing includes optional GPU acceleration and diarization segment formatting.
- **AI Syllabus Detection**: Automatically groups lecture segments into structured Modules/Chapters with timeline markers.
- **Topic-Wise Deep Notes**: Produces high-depth academic study guides in standard Markdown containing formulas (LaTeX), diagrams (Mermaid), tables, code blocks, and common pitfalls.
- **Final Study Materials**: Synthesizes comprehensive summaries, key takeaways, 5 flipped active-recall flashcards, and 5 detailed exam practice questions with model solutions.
- **Search System**: Global search supporting query matching and context snippet highlights across transcripts, titles, and subtopic notes.
- **Asynchronous Task Queue**: Uses an internal async Python worker queue supporting job monitoring, real-time status updates (transcribing, analyzing, completed), and error diagnostics.

---

## Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS (Tailwind v4)
- **State Management**: Zustand
- **Query Caching**: TanStack Query (React Query)
- **Icons**: Lucide React

### Backend
- **Core**: FastAPI (Python 3.11+, fully asynchronous)
- **Database**: PostgreSQL (via `asyncpg` / `SQLAlchemy`), with an automatic local fallback to **SQLite** (`aiosqlite`) for swift testing.
- **LLM Engine**: Google Gemini 2.5 Pro (detailed notes) & Gemini 2.5 Flash (syllabus + synthesis) via the official `google-genai` SDK.
- **Audio Processing**: `faster-whisper` and `pydub` (requires `ffmpeg`).

---

## Quick Start (Docker Compose)

The easiest way to run the entire stack (PostgreSQL + FastAPI + Next.js) is using Docker Compose.

1. **Configure Environment**:
   Clone the repository, copy the env file, and add your API key:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in your `GEMINI_API_KEY`.

2. **Launch Services**:
   ```bash
   docker-compose up --build
   ```

3. **Access Services**:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:8000](http://localhost:8000)
   - **API Docs (Swagger)**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Local Development (Manual Run)

You can run the backend and frontend services locally outside Docker.

### Backend Setup (FastAPI)
1. **Prerequisites**: Ensure you have `ffmpeg` installed on your system.
   - macOS: `brew install ffmpeg`
   - Windows (Choco): `choco install ffmpeg`
   - Linux: `sudo apt-get install ffmpeg`

2. **Navigate and create Virtual Environment**:
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Run Server**:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *Note: On startup, the app automatically initializes a local SQLite file `lecture_notes.db` and runs schema updates.*

### Frontend Setup (Next.js)
1. **Navigate and Install Packages**:
   ```bash
   cd frontend
   npm install
   ```

2. **Run Dev Server**:
   ```bash
   npm run dev
   ```
   Access the app at [http://localhost:3000](http://localhost:3000).

---

## Testing / Mock Mode Configuration

To test the application **without** downloading large Whisper weights (CPU limits) or requiring active Gemini API costs, configure these settings in your `.env` file:

```ini
# Force the Whisper pipeline to bypass model download and load rich pre-structured transcripts
USE_MOCK_TRANSCRIPTION=true

# Leave the Gemini key empty to automatically route LLM stages to high-fidelity mock generators
GEMINI_API_KEY=
```

---

## Folder Structure

```
├── backend/
│   ├── app/
│   │   ├── api/routers/      # API Endpoints (auth, lectures, notes, search)
│   │   ├── core/             # DB settings, security, configuration
│   │   ├── models.py         # SQLAlchemy tables
│   │   ├── schemas.py        # Pydantic schemas
│   │   └── services/         # Storage, Whisper, Gemini SDK, Async Worker
│   ├── requirements.txt      # Python dependencies
│   ├── Dockerfile
│   └── main.py               # Lifespan and app aggregation
├── frontend/
│   ├── src/
│   │   ├── app/              # Next.js Page views
│   │   ├── components/       # Reusable UI widgets
│   │   ├── lib/              # API Client class
│   │   └── store/            # Zustand global state
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## API Routes

| Method | Route | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Register a new user account | No |
| **POST** | `/api/auth/login` | Verify credentials and yield JWT | No |
| **GET** | `/api/auth/me` | Fetch active user credentials | Yes |
| **POST** | `/api/lectures/upload` | Upload audio and queue transcription job | Yes |
| **GET** | `/api/lectures/` | List all user lectures | Yes |
| **GET** | `/api/lectures/{id}` | Detailed lecture view (notes, summaries, jobs) | Yes |
| **GET** | `/api/lectures/{id}/status`| Fetch real-time worker job progress | Yes |
| **DELETE**| `/api/lectures/{id}` | Purge lecture and physical files | Yes |
| **GET** | `/api/notes/{lecture_id}` | Retrieve generated study notes markdown | Yes |
| **GET** | `/api/notes/{id}/export` | Export notes (Markdown download / PDF HTML print) | Yes |
| **GET** | `/api/search/` | Global query search over notes/transcripts | Yes |
