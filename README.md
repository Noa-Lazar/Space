# Space — Learn the Universe

An AI-powered web app to explore and test your knowledge of space. Search any concept for a clear beginner-friendly explanation, take an AI-generated quiz, earn points, and enjoy ambient space music — all powered by Claude.

---

## Features

- **Explore mode** — type any space concept (e.g. "black hole", "nebula", "dark matter") and get a clear explanation powered by Claude
- **Test mode** — AI-generated multiple-choice quiz questions covering planets, stars, missions, physics, and more
- **Score tracking** — earn 1 point per correct quiz answer; your total score is saved in the browser and persists across sessions
- **Ambient space music** — toggle a procedural space drone soundtrack built with the Web Audio API
- **Quick suggestions** — one-click chips for popular topics
- Dark space-themed UI with animated star field

---

## Project Structure

```
Space/
├── backend/               # Node.js + Express API
│   ├── index.js           # Server entry point (2 endpoints)
│   ├── package.json
│   ├── .env               # Your API key (not committed)
│   └── .env.example       # Template for the .env file
├── frontend/              # React + Vite UI
│   ├── src/
│   │   ├── App.jsx        # Main component (Explore + Quiz + Music)
│   │   ├── App.css        # Styles (dark space theme)
│   │   └── main.jsx       # React entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- An [Anthropic API key](https://console.anthropic.com/)

---

## Setup

### 1. Clone the project

```bash
git clone https://github.com/Noa-Lazar/Space.git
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

### 3. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## Running the App

Open two terminals.

**Terminal 1 — Backend**

```bash
cd backend
node index.js
# or with auto-reload:
npm run dev
```

API available at `http://localhost:3001`.

**Terminal 2 — Frontend**

```bash
cd frontend
npm run dev
```

Open your browser at `http://localhost:5173`.

---

## How It Works

### Explore mode
1. Type a space concept and press **Enter** (or click **Explore**)
2. The frontend sends `POST /api/explain` with `{ term }`
3. The backend validates input and calls Claude with a "space teacher" system prompt
4. The explanation is displayed in a styled card

### Test mode
1. Click the **🧠 Test** tab
2. The frontend sends `POST /api/quiz` to fetch a fresh AI-generated question
3. Choose one of 4 options — correct answers earn +1 point
4. Your total score is stored in `localStorage` and shown in the header at all times
5. Click **Next Question** to continue or **Exit Quiz** to return to Explore mode

---

## API Reference

### `POST /api/explain`

**Request body**
```json
{ "term": "black hole" }
```

**Success `200`**
```json
{ "explanation": "A black hole is a region of space..." }
```

**Error `400 / 500`**
```json
{ "error": "Please provide a space term to look up." }
```

---

### `POST /api/quiz`

**Request body** — empty body, no parameters needed

**Success `200`**
```json
{
  "question": "What is the closest star to Earth?",
  "options": ["Sirius", "Proxima Centauri", "Betelgeuse", "Vega"],
  "correctIndex": 1,
  "explanation": "Proxima Centauri is approximately 4.24 light-years from Earth."
}
```

**Error `500`**
```json
{ "error": "Could not generate a quiz question. Please try again." }
```

---

## Environment Variables

| Variable            | Required | Description                     |
|---------------------|----------|---------------------------------|
| `ANTHROPIC_API_KEY` | Yes      | Your Anthropic API key          |
| `PORT`              | No       | Backend port (default: `3001`)  |

---

## Deployment

- **Backend** → [Render](https://render.com): set Root Directory to `backend`, build command `npm install`, start command `node index.js`, add `ANTHROPIC_API_KEY` as an environment variable
- **Frontend** → [Vercel](https://vercel.com): set Root Directory to `frontend`, framework preset Vite, add `VITE_API_URL` pointing to your Render backend URL

---

## Built With

- [React](https://react.dev/) + [Vite](https://vitejs.dev/)
- [Express](https://expressjs.com/)
- [Anthropic Claude](https://www.anthropic.com/) (`claude-haiku-4-5`) via `@anthropic-ai/sdk`
- Web Audio API (ambient music)
