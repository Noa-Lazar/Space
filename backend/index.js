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

app.listen(PORT, () => {
  console.log(`Space backend running on http://localhost:${PORT}`);
});
