# Render Room

A full-stack application I built to explore AI-powered image generation and product placement. Upload a photo of a room, and the app uses Google Gemini to generate a re-rendered version with new furniture placed in it, then finds similar real products you can buy.

## What I Learned

- **AI image generation**: Prompting Gemini for composite image generation with spatial awareness
- **Parallel processing**: Running product extraction and image generation concurrently with `asyncio.gather` in Python
- **Full-stack architecture**: Vite + React frontend with a FastAPI backend, communicating over REST
- **Supabase**: Auth (Google OAuth), Postgres with RLS policies, and Storage for image uploads
- **Drag-and-drop UX**: Building an interactive image upload and product placement interface

## Tech Stack

**Frontend**: React, TypeScript, Vite, Tailwind CSS

**Backend**: Python, FastAPI, Google Gemini API

**Infrastructure**: Supabase (Auth, Database, Storage), Railway

## Project Structure

```
render_room/
├── frontend/          # React + Vite app
│   └── src/
│       ├── components/    # UI components (image upload, product grid, shopping panel)
│       ├── context/       # React context (cart, sidebar, shopping panel)
│       ├── hooks/         # Custom hooks (auth, workspace, images)
│       └── services/      # API service layer
├── backend/           # FastAPI server
│   └── app/
│       ├── services/      # Gemini AI, Supabase, product extraction
│       ├── routes/        # API endpoints
│       └── utils/         # Image processing, parallel execution
└── supabase/          # Database migrations and config
```

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- Supabase project (or local via `supabase start`)

### Setup

```bash
# Install frontend dependencies
cd frontend && npm install

# Set up backend
cd ../backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Configure environment
cp frontend/.env.example frontend/.env.local
cp backend/.env.example backend/.env
# Fill in your API keys

# Run both (from root)
npm run dev
```

See `backend/README.md` for detailed API documentation.
