# AI Set Theory — Interactive Digital Book

Built for: **Mr Snehankur Mondal** (MCA Student, CHRIST — Deemed to be University)

## 📁 Folder Structure

Keep this exact structure — the app loads files by relative path:

```
ai-set-theory/                ← main project folder
│
├── index.html                 ← the website — open this in a browser
├── server.js                  ← backend proxy that holds your API key safely
├── package.json                ← lists the 3 small packages server.js needs
├── .env.example                ← template — copy this to ".env" and add your key
├── .env                         ← YOU create this; holds your real key; never shared/committed
├── .gitignore                  ← tells git to never track .env or node_modules
├── README.md                   ← this file
│
├── css/
│   └── style.css               ← all styling
│
├── js/
│   └── app.js                  ← all app logic (navigation, AI chat, quiz, flashcards)
│
└── data/
    └── book-content.json       ← your entire book content, structured by chapter
```

## ▶️ How to Run It (Local Use)

You need **two things running at once**: the backend proxy (holds your key)
and a way to open the website itself. Do this once, then every time after
it's just two commands.

### Step 1 — Install Node.js (one-time only)
Download and install from **nodejs.org** (LTS version) if you don't have it.
Check it worked:
```bash
node --version
```

### Step 2 — Install the backend's dependencies (one-time only)
```bash
cd ai-set-theory
npm install
```
This reads `package.json` and downloads 3 small packages into a
`node_modules` folder (already excluded from git by `.gitignore`).

### Step 3 — Add your real API key (one-time only)
```bash
cp .env.example .env
```
Then open the new `.env` file in any text editor and replace the placeholder
with your real Google AI Studio (Gemini) key — get a free one at
**aistudio.google.com/app/apikey**:
```
GEMINI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```
Save it. **This `.env` file must never be shared, zipped up, or pushed to
GitHub** — `.gitignore` already prevents git from tracking it, but double
check you never manually attach it anywhere.

### Step 4 — Start the backend proxy (every time you use the app)
```bash
npm start
```
Leave this terminal window open — you should see:
```
✅ AI Set Theory proxy server running at http://localhost:3000
```
This is what makes the AI Tutor and Quiz Generator actually work.

### Step 5 — Open the website itself (every time you use the app)
In a **second, separate terminal window** (leave the first one running):
```bash
cd ai-set-theory
python3 -m http.server 8000
```
Then open **http://localhost:8000** in your browser.

You now have two things running side by side:
- `localhost:3000` → the backend proxy (holds your key, talks to Google's Gemini API)
- `localhost:8000` → the website itself (what you see and click on)

If the chatbot ever says it can't reach the AI server, it means the Step 4
terminal isn't running — just restart it with `npm start`.

## 🌐 Publishing It Online (so anyone can use it, not just you)

The frontend (`index.html`, `css/`, `js/`, `data/`) can go on any static host —
Netlify Drop, GitHub Pages, Vercel. But **the backend proxy (`server.js`)
needs to run somewhere too**, since static hosts can't run Node servers.

Good free/cheap options for the backend specifically:
- **Render.com** — free tier, supports Node, has an "Environment Variables"
  dashboard where you paste your key (never in the code)
- **Railway.app** — similar, also has an environment variables dashboard
- **Fly.io** — slightly more setup, generous free tier

Whichever you pick, the process is the same:
1. Push your code to GitHub (see the section below on doing this safely).
2. Connect that GitHub repo to Render/Railway/Fly.
3. In their dashboard, add an environment variable named
   `GEMINI_API_KEY` with your real key as the value.
4. They'll give you a live URL like `https://your-app.onrender.com`.
5. Update `PROXY_URL` near the top of `js/app.js` from
   `http://localhost:3000/api/chat` to
   `https://your-app.onrender.com/api/chat`.
6. Then deploy your frontend files to Netlify/GitHub Pages/Vercel as normal.

## 🔐 Pushing This to GitHub Safely

**Never commit your real `.env` file.** Here's the safe sequence:

```bash
cd ai-set-theory
git init
git add .
git status
```

Before running `git commit`, check the output of `git status` — it should
**NOT** list `.env` anywhere (only `.env.example`). If you see `.env` listed,
stop and check that your `.gitignore` file is present and correctly named
(exactly `.gitignore`, with the leading dot).

```bash
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/your-repo-name.git
git push -u origin main
```

If you ever accidentally commit a real key: treat that key as compromised —
go to aistudio.google.com/app/apikey and delete/rotate it immediately, then
generate a new one. Deleting the file in a later commit does NOT remove it
from git history; the old key remains recoverable until you generate a new one.

## 🤖 About the AI Features

The AI Tutor and Quiz Generator call your local backend proxy at
`http://localhost:3000/api/chat` (see `PROXY_URL` near the top of
`js/app.js`). That proxy — `server.js` — is the only place your API key
ever lives. It reads the key from `.env` and attaches it to requests before
forwarding them to Google's Gemini API. The browser never sees the key.

This project uses **Google AI Studio's Gemini API** (free tier available) —
get a key at **aistudio.google.com/app/apikey**. The default model is
`gemini-2.5-flash`; you can change this via the `GEMINI_MODEL` variable in
your `.env` file.

Look for these two functions in `js/app.js` if you want to customize behavior:
- `sendChatMessage()` — powers the AI Tutor chat
- `generateQuiz()` — powers the Quiz Generator

## 📥 Letting Readers Download the Book

The download icon in the top bar (⬇) and the button next to the search bar
call `downloadBookAsHTML()` in `js/app.js`. This bundles all 12 chapters from
`book-content.json` into a single, self-contained `.html` file and triggers a
browser download — so any reader can save a static, offline copy of the whole
book with one click, no server required for that copy.

## ✏️ Editing Book Content

**You never need to touch the HTML, CSS, or JS to edit the book text.**
Everything readers see in the "Read Book" section comes from
`data/book-content.json`. Open that file, find the chapter by `"id"`, and
edit the `"sections"` array. Section `"type"` can be:

- `"definition"` — a highlighted definition box (needs `"term"` and `"body"`)
- `"example"` — a worked example box (needs `"body"`)
- `"qa"` — a question/answer pair (used in the Viva chapter)
- `"list"` — a bulleted list (needs `"list"`: array of strings)
- `"table"` — a data table (needs `"columns"` and `"rows"`)
- `"text"` — plain paragraph (needs `"body"`)

Each chapter also has an `"explanations"` object with `"beginner"`,
`"intermediate"`, and `"advanced"` text — these power the explanation-mode
toggle inside each chapter.

Each chapter's `"terms"` object powers the hover-tooltip feature — add a
lowercase key (the word to detect) and a definition string as the value.
