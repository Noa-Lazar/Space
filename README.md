# Space — Learn the Universe

An AI-powered web app where you can explore any space concept. Type a term like "black hole", "nebula", or "dark matter" and get a clear, beginner-friendly explanation powered by Claude.

---

## Project Structure

```
Space/
├── backend/          # Node.js + Express API
│   ├── index.js      # Server entry point
│   ├── package.json
│   └── .env  # Environment variable template
├── frontend/         # React + Vite UI
│   ├── src/
│   │   ├── App.jsx   # Main component
│   │   ├── App.css   # Styles (dark space theme)
│   │   └── main.jsx  # React entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- An [Anthropic API key](https://console.anthropic.com/)

---

## Setup

### 1. Clone / open the project

```bash
cd Space
```

### 2. Configure the backend environment

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and paste your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-...
PORT=3001
```

### 3. Install backend dependencies

```bash
# inside /backend
npm install
```

### 4. Install frontend dependencies

```bash
cd ../frontend
npm install
```

---

## Running the App

You need two terminals open simultaneously.

**Terminal 1 — Backend**

```bash
cd backend
npm run dev      # uses nodemon for auto-reload
# or
npm start        # plain node
```

The API will be available at `http://localhost:3001`.

**Terminal 2 — Frontend**

```bash
cd frontend
npm run dev
```

Open your browser at `http://localhost:5173`.

---

## How It Works

1. You type a space concept in the search box and press **Enter** (or click **Explore**).
2. The frontend sends a `POST /api/explain` request to the backend with `{ term }`.
3. The backend validates the input, then calls Claude with a "space teacher" system prompt.
4. Claude returns a clear explanation which is displayed in a styled card.

---

## API Reference

### `POST /api/explain`

**Request body**
```json
{ "term": "black hole" }
```

**Success response** `200`
```json
{ "explanation": "A black hole is..." }
```

**Error response** `400 / 500`
```json
{ "error": "Please provide a space term to look up." }
```

---

## Environment Variables

| Variable             | Required | Description                         |
|----------------------|----------|-------------------------------------|
| `ANTHROPIC_API_KEY`  | Yes      | Your Anthropic API key              |
| `PORT`               | No       | Backend port (default: `3001`)      |

---

## Built With

- [React](https://react.dev/) + [Vite](https://vitejs.dev/)
- [Express](https://expressjs.com/)
- [Anthropic Claude](https://www.anthropic.com/) via `@anthropic-ai/sdk`
