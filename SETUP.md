# Render Room - Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
# Install root and frontend dependencies
npm run install:all
```

### 2. Configure Environment Variables

The `.env` files are already configured. Just verify:

- **Frontend**: `frontend/.env.local` (for local development)
- **Backend**: `backend/.env` (already configured with your keys)

### 3. Run the Application

```bash
# Run both frontend and backend together
npm run dev
```

This will start:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:8000

### 4. Test the Backend

```bash
# Health check
curl http://localhost:8000/health

# API info
curl http://localhost:8000/
```

## What's New

### Backend Features

The backend now handles:
1. **Product Extraction** - Uses Google Gemini to extract product info from text/URLs
2. **Image Generation** - Creates composite images with products placed in rooms
3. **Parallel Processing** - Both operations run simultaneously for faster responses
4. **Database Integration** - Saves products, cart items, and generation history
5. **Storage Management** - Uploads images to Supabase storage

### Key Endpoints

- `POST /api/products/process` - Main endpoint for product processing
- `GET /health` - Health check
- `GET /` - API information

### Architecture

```
User submits product
      ↓
Frontend (React)
      ↓
Backend API (FastAPI)
      ↓
  ┌───┴───┐
  ↓       ↓
Extract  Generate
Product  Image
  (Gemini) (Gemini)
  ↓       ↓
  └───┬───┘
      ↓
Save to Supabase
      ↓
Return Response
```

## Development

### Running Services Individually

```bash
# Frontend only
npm run dev:frontend

# Backend only (from root)
cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 8000
```

### Viewing Logs

Backend logs appear in the terminal showing:
- Request details
- Processing status
- Errors and warnings

### API Documentation

Once the backend is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Troubleshooting

### Backend won't start

1. Make sure Python 3.11+ is installed: `python3 --version`
2. Verify virtual environment: `cd backend && source venv/bin/activate`
3. Check `.env` file exists in `backend/` directory

### Frontend can't connect to backend

1. Verify backend is running on port 8000
2. Check `VITE_API_URL` in `frontend/.env.local` is set to `http://localhost:8000`
3. Restart frontend: `npm run dev:frontend`

### CORS errors

The backend is configured to accept requests from:
- http://localhost:5173 (frontend dev server)
- http://localhost:3000 (alternative port)

If you change ports, update `CORS_ORIGINS` in `backend/.env`.

## Next Steps

1. **Test the full flow**: Upload a product image and see it placed in a room
2. **Monitor performance**: Check how fast parallel processing is
3. **Review database**: Look at `products`, `cart_items`, and `image_generations` tables
4. **Customize**: Adjust image processing settings in `backend/.env`

## Notes

- The backend uses your existing Google Gemini API key
- Supabase service key is configured (keep it secret!)
- All operations are logged for debugging
- Generated images are automatically saved to Supabase storage