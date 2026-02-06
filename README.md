# AI Website Agent

An AI-powered website generation backend using Node.js, Express, and Google Gemini AI.

## Features

- 🚀 Express.js REST API
- 🤖 Google Gemini AI integration for website generation
- 📋 Structured JSON response with site plan and generated files
- 🔒 Environment-based configuration

## Project Structure

```
ai-website-agent/
├── src/
│   ├── server.js              # Server entry point
│   ├── app.js                 # Express app configuration
│   ├── routes/
│   │   └── api.routes.js      # API route handlers
│   └── services/
│       └── openai.service.js  # Gemini AI integration
├── .env.example               # Example environment variables
├── package.json
└── README.md
```

## Getting Started

### 1. Install Dependencies

```bash
npm i
```

### 2. Configure Environment

Copy the example environment file and add your Gemini API key:

```bash
cp .env.example .env
```

Edit `.env` and set your `GEMINI_API_KEY` (get it from [Google AI Studio](https://aistudio.google.com/app/apikey)).

### 3. Run the Development Server

```bash
npm run dev
```

The server will start at `http://localhost:3000`.

## API Endpoints

### Health Check

```bash
GET /api/health
```

**Response:**
```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Generate Website

```bash
POST /api/generate
```

**Request Body:**
```json
{
  "prompt": "A portfolio website for a photographer",
  "tone": "elegant and minimal",
  "pages": ["home", "gallery", "about", "contact"]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "sitePlan": {
      "name": "Photography Portfolio",
      "description": "...",
      "tone": "elegant and minimal",
      "structure": { ... },
      "colorScheme": { ... },
      "typography": { ... }
    },
    "files": [
      { "path": "index.html", "content": "..." },
      { "path": "styles/main.css", "content": "..." }
    ]
  }
}
```

## Example cURL Request

```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "A modern landing page for a SaaS startup that offers project management tools",
    "tone": "professional and innovative",
    "pages": ["home", "features", "pricing", "contact"]
  }'
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `GEMINI_API_KEY` | Your Google Gemini API key | Required |

## License

ISC
