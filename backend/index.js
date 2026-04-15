require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const client = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT =
  'You are a friendly space teacher. Explain space concepts clearly and simply for beginners. ' +
  'If the input is not a space-related concept, politely say so and suggest a real space topic instead. ' +
  'Keep your response focused, engaging, and under 200 words.';

app.post('/api/explain', async (req, res) => {
  const { term } = req.body;

  if (!term || typeof term !== 'string' || term.trim().length === 0) {
    return res.status(400).json({ error: 'Please provide a space term to look up.' });
  }

  const trimmed = term.trim();

  if (trimmed.length < 2) {
    return res.status(400).json({ error: 'Your search is too short. Try something like "black hole" or "nebula".' });
  }

  if (trimmed.length > 200) {
    return res.status(400).json({ error: 'Input is too long. Please keep your search under 200 characters.' });
  }

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Explain this space concept: "${trimmed}"`,
        },
      ],
    });

    const explanation = message.content[0]?.text ?? 'No explanation returned.';
    res.json({ explanation });
  } catch (error) {
    console.error('Anthropic API error:', error.message);

    if (error.status === 401) {
      return res.status(500).json({ error: 'Invalid API key. Please check your .env file.' });
    }

    if (error.status === 429) {
      return res.status(429).json({ error: 'Rate limit reached. Please wait a moment and try again.' });
    }

    res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
  }
});

const QUIZ_SYSTEM_PROMPT =
  'You are a space quiz generator. Generate a unique multiple-choice question about astronomy or space science. ' +
  'Vary the topics widely: planets, stars, galaxies, black holes, missions, astronauts, physics, moons, comets, etc. ' +
  'Return ONLY a valid JSON object — no markdown, no explanation, no extra text — in exactly this shape: ' +
  '{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"One sentence why the answer is correct."}';

app.post('/api/quiz', async (req, res) => {
  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 300,
      system: QUIZ_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: 'Generate a space quiz question.',
        },
      ],
    });

    let raw = message.content[0]?.text ?? '';
    // Strip markdown code fences if Claude wraps the JSON
    raw = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();

    const parsed = JSON.parse(raw);

    if (
      typeof parsed.question !== 'string' ||
      !Array.isArray(parsed.options) ||
      parsed.options.length !== 4 ||
      typeof parsed.correctIndex !== 'number' ||
      parsed.correctIndex < 0 ||
      parsed.correctIndex > 3
    ) {
      throw new Error('Unexpected JSON shape from model');
    }

    res.json(parsed);
  } catch (error) {
    console.error('Quiz API error:', error.message);

    if (error.status === 401) {
      return res.status(500).json({ error: 'Invalid API key. Please check your .env file.' });
    }
    if (error.status === 429) {
      return res.status(429).json({ error: 'Rate limit reached. Please wait a moment and try again.' });
    }

    res.status(500).json({ error: 'Could not generate a quiz question. Please try again.' });
  }
});

app.listen(PORT, () => {
  console.log(`Space backend running on http://localhost:${PORT}`);
});
