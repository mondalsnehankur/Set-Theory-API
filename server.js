/**
 * ============================================
 * AI SET THEORY — BACKEND PROXY SERVER
 * (Google AI Studio / Gemini version)
 * ============================================
 *
 * Why this file exists:
 * Your Gemini API key must NEVER be sent to or stored in the browser —
 * anyone could open dev tools and steal it. This tiny server sits in
 * between your website (index.html/app.js) and Google's Generative
 * Language API.
 *
 * Your frontend calls THIS server (e.g. http://localhost:3000/api/chat).
 * THIS server attaches your secret key and forwards the request to
 * Google. The key never touches the browser or any file you upload
 * to GitHub.
 *
 * Setup:
 *   1. npm install
 *   2. Copy .env.example to .env and paste your real Gemini key inside .env
 *   3. npm start
 *   4. Leave this running in a terminal while you use the website
 *
 * Get a free Gemini API key at: https://aistudio.google.com/app/apikey
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

if (!API_KEY) {
  console.error('\n❌ GEMINI_API_KEY is missing.');
  console.error('   Copy .env.example to .env and paste your real Google AI Studio key inside it.\n');
  process.exit(1);
}

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Simple request logging so you can see activity in the terminal
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()}  ${req.method} ${req.path}`);
  next();
});

/**
 * Shared handler: forwards a chat-style request to Google's Gemini API.
 * Both the AI Tutor and the Quiz Generator hit this same endpoint —
 * they just send different "messages" and "system" content.
 *
 * The frontend still sends the same shape it always has —
 * { model, max_tokens, system, messages: [{ role, content }] } —
 * this server translates that into Gemini's expected format so
 * app.js doesn't need to know which AI provider is behind the proxy.
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { system, messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Request body must include a "messages" array.' });
    }

    // Gemini expects "contents" with role "user" or "model" (not "assistant"),
    // and a separate top-level "system_instruction" field for system prompts.
    const contents = messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    const body = { contents };
    if (system) {
      body.system_instruction = { parts: [{ text: system }] };
    }
    console.log("Model:", MODEL);
    console.log("API Key starts with:", API_KEY.substring(0, 12));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
    console.log("Request URL:", url.replace(API_KEY, "***KEY***"));
    
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      }
    );

    const rawText = await geminiRes.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch (parseErr) {
      console.error('Gemini returned a non-JSON response:', rawText.slice(0, 300));
      return res.status(502).json({
        error: 'Gemini API returned an unexpected (non-JSON) response. This usually means a network issue reaching Google\'s servers, or an invalid API key/model name.'
      });
    }

    if (!geminiRes.ok) {
      console.error('Gemini API error:', data);
      return res.status(geminiRes.status).json(data);
    }

    // Translate Gemini's response shape back into the same
    // { content: [{ type: 'text', text: '...' }] } shape the frontend
    // already expects, so app.js needs no changes at all.
    const text =
      (data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0] &&
        data.candidates[0].content.parts[0].text) ||
      '';

    res.json({ content: [{ type: 'text', text }] });
  } catch (err) {
    console.error('Proxy error:', err);
    res.status(500).json({ error: 'Internal proxy error. See server terminal for details.' });
  }
});

// Basic health check — visit http://localhost:3000/health in a browser
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Set Theory proxy server (Gemini) is running.' });
});

app.listen(PORT, () => {
  console.log(`\n✅ AI Set Theory proxy server running at http://localhost:${PORT}`);
  console.log(`   Using model: ${MODEL}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   Your frontend should call: http://localhost:${PORT}/api/chat\n`);
});
