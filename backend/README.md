# Render Room Backend API

FastAPI backend for AI-powered room rendering with product placement.

## Features

- **Parallel Processing**: Product extraction and image generation run concurrently
- **Google Gemini AI Integration**: For product extraction and composite image generation
- **Supabase Integration**: Database and storage operations
- **Type Safety**: Full Pydantic validation for requests/responses
- **Async/Await**: Non-blocking operations for better performance

## Setup

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

```bash
cp .env.example .env
# Edit .env with your actual values
```

Required environment variables:
- `GOOGLE_GEN_AI_KEY` - Your Google Gemini API key
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_KEY` - Your Supabase service role key

### 4. Run the Server

```bash
# Development with auto-reload
uvicorn app.main:app --reload --port 8000

# Production
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Or from the root directory:

```bash
npm run dev:backend
```

## API Endpoints

### POST `/api/products/process`

Process product extraction and image generation in parallel.

**Request Body:**
```json
{
  "product_image": "data:image/jpeg;base64,...",
  "product_description": "Modern leather sofa",
  "environment_image": "data:image/jpeg;base64,...",
  "drop_position": {
    "xPercent": 50,
    "yPercent": 50
  },
  "workspace_id": "uuid",
  "workspace_image_id": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "product": {
    "name": "Modern Leather Sofa",
    "price": 1299.99,
    "description": "...",
    "url": "https://...",
    "image_url": "https://..."
  },
  "generated_image": {
    "final_image_url": "https://...",
    "debug_image_url": "https://...",
    "generation_prompt": "..."
  },
  "cart_item_id": "uuid",
  "errors": []
}
```

### GET `/health`

Health check endpoint.

### GET `/`

API information endpoint.

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI app entry point
│   ├── config.py                  # Configuration
│   ├── models/
│   │   ├── requests.py            # Request models
│   │   └── responses.py           # Response models
│   ├── services/
│   │   ├── product_extraction.py  # Product extraction with Gemini
│   │   ├── image_generation.py    # Image generation with Gemini
│   │   └── supabase_service.py    # Supabase operations
│   ├── routes/
│   │   └── products.py            # Product API routes
│   └── utils/
│       ├── image_processing.py    # Image utilities
│       └── parallel_processor.py  # Parallel execution
├── requirements.txt
├── .env.example
└── README.md
```

## Development

### Testing Locally

```bash
# Start the backend
uvicorn app.main:app --reload --port 8000

# In another terminal, test the health endpoint
curl http://localhost:8000/health
```

### Logging

Logs are configured based on the `LOG_LEVEL` environment variable (default: INFO).

Available levels: DEBUG, INFO, WARNING, ERROR, CRITICAL

## Architecture

### Parallel Processing Flow

```
Frontend Request
    ↓
FastAPI Endpoint
    ↓
Parallel Execution (asyncio.gather)
    ├── Product Extraction (Gemini API)
    └── Image Generation (Gemini API)
    ↓
Both Complete (graceful degradation on failure)
    ↓
Upload to Supabase Storage
    ↓
Save to Database
    ↓
Return Response
```

### Key Features

1. **Graceful Degradation**: If product extraction fails, image generation still proceeds
2. **Error Tracking**: All errors collected and returned in response
3. **Audit Trail**: All generations saved to `image_generations` table
4. **Type Safety**: Pydantic models ensure data integrity

## Deployment

### Railway / Render / Fly.io

1. Set environment variables in platform dashboard
2. Set build command: `pip install -r requirements.txt`
3. Set start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Docker (Optional)

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## Troubleshooting

### Import Errors

Make sure you're running from the `backend/` directory or adjust your `PYTHONPATH`.

### Gemini API Errors

- Verify your API key is correct
- Check quota limits in Google Cloud Console
- Ensure network can reach Google APIs

### Supabase Connection Issues

- Verify URL and service key are correct
- Check RLS policies don't block service role
- Ensure storage buckets exist