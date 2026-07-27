/* ============================================
   AI SET THEORY — APP LOGIC
   ============================================ */

let BOOK = null;          // loaded from data/book-content.json
let currentMode = 'beginner';
let currentChapterIndex = 0;
let quizQuestions = [];
let quizIdx = 0;
let quizScore = 0;
let quizAnswered = false;
let flashcards = [];
let flashcardIdx = 0;
let flashcardShowingBack = false;

/* ---------- BOOTSTRAP ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  await loadBookData();
  buildSidebarChapters();
  buildDashboardChapters();
  renderChapter(0);
  showView('dashboard');
  wireStaticEvents();
});

async function loadBookData() {
  try {
    const res = await fetch('data/book-content.json');
    BOOK = await res.json();
  } catch (e) {
    console.error('Could not load book-content.json', e);
    document.getElementById('content').innerHTML =
      '<p style="padding:40px;text-align:center;color:#888">Could not load book-content.json. Make sure you are running this via a local server (not by double-clicking the file), and that data/book-content.json is present.</p>';
  }
}

/* ---------- NAVIGATION ---------- */
function showView(viewId) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const el = document.getElementById('view-' + viewId);
  if (el) el.classList.add('active');

  document.querySelectorAll('.sb-link').forEach(l => l.classList.remove('active'));
  const link = document.querySelector(`.sb-link[data-view="${viewId}"]`);
  if (link) link.classList.add('active');

  window.scrollTo(0, 0);
  if (window.innerWidth <= 900) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function toggleChaptersList() {
  document.getElementById('sb-chapters-list').classList.toggle('open');
}

function openChapter(idx) {
  currentChapterIndex = idx;
  renderChapter(idx);
  showView('reader');
  highlightChapterLink(idx);
}

function highlightChapterLink(idx) {
  document.querySelectorAll('.sb-chapter-link').forEach((l, i) => {
    l.classList.toggle('active', i === idx);
  });
}

function nextChapter() {
  if (currentChapterIndex < BOOK.chapters.length - 1) openChapter(currentChapterIndex + 1);
}
function prevChapter() {
  if (currentChapterIndex > 0) openChapter(currentChapterIndex - 1);
}

/* ---------- SIDEBAR CHAPTER LIST ---------- */
function buildSidebarChapters() {
  const wrap = document.getElementById('sb-chapters-list');
  wrap.innerHTML = BOOK.chapters.map((ch, i) =>
    `<a class="sb-chapter-link" onclick="openChapter(${i})">${ch.number}. ${ch.title}</a>`
  ).join('');
}

/* ---------- DASHBOARD CHAPTER CARDS ---------- */
function buildDashboardChapters() {
  const grid = document.getElementById('dashboard-chapters-grid');
  grid.innerHTML = BOOK.chapters.map((ch, i) => `
    <div class="chapter-card" onclick="openChapter(${i})">
      <span class="ch-num-badge">Chapter ${ch.number}</span>
      <h4>${ch.title}</h4>
      <p>${ch.subtitle}</p>
    </div>
  `).join('');
}

/* ---------- MODE SELECTION (dashboard) ---------- */
function selectDashboardMode(mode, btn) {
  currentMode = mode;
  document.querySelectorAll('.mode-card').forEach(c => c.classList.remove('selected'));
  btn.classList.add('selected');
}

/* ---------- CHAPTER RENDERING ---------- */
function renderChapter(idx) {
  const ch = BOOK.chapters[idx];
  const container = document.getElementById('reader-content');

  let html = `
    <div class="book-page">
      <div class="ch-eyebrow">Chapter ${ch.number}</div>
      <h1 class="ch-title">${ch.title}</h1>
      <div class="ch-intro">${ch.intro}</div>
  `;

  ch.sections.forEach(sec => {
    html += renderSection(sec);
  });

  if (ch.recap && ch.recap.length) {
    html += `
      <div class="recap-box">
        <div class="recap-title">Quick Recap</div>
        <ul>${ch.recap.map(r => `<li>${r}</li>`).join('')}</ul>
      </div>
    `;
  }

  // Explanation mode block
  if (ch.explanations) {
    html += `
      <div class="reader-mode-bar">
        <span style="font-size:13px;color:var(--ink-soft);font-weight:600;">📖 Explanation mode:</span>
        <div class="reader-mode-toggle">
          <button class="reader-mode-btn active" data-lvl="beginner" onclick="setChapterMode(this,'beginner')">Beginner</button>
          <button class="reader-mode-btn" data-lvl="intermediate" onclick="setChapterMode(this,'intermediate')">Intermediate</button>
          <button class="reader-mode-btn" data-lvl="advanced" onclick="setChapterMode(this,'advanced')">Advanced</button>
        </div>
      </div>
      <div id="explanation-beginner" class="explanation-box">💡 ${ch.explanations.beginner}</div>
      <div id="explanation-intermediate" class="explanation-box hidden">📘 ${ch.explanations.intermediate}</div>
      <div id="explanation-advanced" class="explanation-box hidden">⚙️ ${ch.explanations.advanced}</div>
    `;
  }

  html += `</div>`;

  html += `
    <div class="ch-nav-row">
      <button class="ch-nav-btn" onclick="prevChapter()" ${idx === 0 ? 'disabled' : ''}>← Previous Chapter</button>
      <button class="ch-nav-btn" onclick="nextChapter()" ${idx === BOOK.chapters.length - 1 ? 'disabled' : ''}>Next Chapter →</button>
    </div>
  `;

  container.innerHTML = html;
  applyTermTooltips(container, ch);
}

function renderSection(sec) {
  let out = '';
  const heading = sec.heading ? `<h2 class="ch-section-h">${escapeHtml(sec.heading)}</h2>` : '';

  switch (sec.type) {
    case 'definition':
      out += heading;
      out += `<div class="def-box"><div class="def-label">Definition — ${escapeHtml(sec.term || '')}</div><p>${escapeHtml(sec.body)}</p>`;
      if (sec.note) out += `<div class="def-note">Note: ${escapeHtml(sec.note)}</div>`;
      out += `</div>`;
      break;
    case 'example':
      out += heading;
      out += `<div class="ex-box"><div class="ex-label">Worked Example</div>${escapeHtml(sec.body)}</div>`;
      break;
    case 'qa':
      out += `<div class="qa-box"><div class="qa-q">${escapeHtml(sec.heading)}</div><div class="qa-a">${escapeHtml(sec.body)}</div></div>`;
      break;
    case 'list':
      out += heading;
      if (sec.body) out += `<p class="ch-body-text">${escapeHtml(sec.body)}</p>`;
      out += `<ul class="ch-list">${sec.list.map(li => `<li>${escapeHtml(li)}</li>`).join('')}</ul>`;
      break;
    case 'table':
      out += heading;
      if (sec.intro) out += `<p class="ch-body-text">${escapeHtml(sec.intro)}</p>`;
      out += `<table class="data-table"><thead><tr>${sec.columns.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>`;
      sec.rows.forEach(row => {
        out += `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`;
      });
      out += `</tbody></table>`;
      if (sec.caption) out += `<div class="table-caption">${escapeHtml(sec.caption)}</div>`;
      break;
    case 'text':
    default:
      out += heading;
      out += `<p class="ch-body-text">${escapeHtml(sec.body || '')}</p>`;
      if (sec.caption) out += `<div class="table-caption">${escapeHtml(sec.caption)}</div>`;
      break;
  }
  return out;
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}

/* ---------- HOVER TOOLTIPS ---------- */
function applyTermTooltips(container, ch) {
  if (!ch.terms) return;
  const terms = Object.keys(ch.terms);
  if (!terms.length) return;

  // Walk text nodes and wrap first occurrence of each term
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement.closest('.def-label, .ex-label, .recap-title')) continue;
    textNodes.push(node);
  }

  const usedTerms = new Set();
  textNodes.forEach(tn => {
    let text = tn.nodeValue;
    let replaced = false;
    let fragment = document.createDocumentFragment();
    let remaining = text;

    for (const term of terms) {
      if (usedTerms.has(term)) continue;
      const re = new RegExp(`\\b(${escapeRegex(term)})\\b`, 'i');
      const match = remaining.match(re);
      if (match) {
        const idx = match.index;
        const before = remaining.slice(0, idx);
        const matched = match[0];
        const after = remaining.slice(idx + matched.length);

        if (before) fragment.appendChild(document.createTextNode(before));
        const span = document.createElement('span');
        span.className = 'term';
        span.textContent = matched;
        const tip = document.createElement('span');
        tip.className = 'tooltip';
        tip.textContent = ch.terms[term];
        span.appendChild(tip);
        fragment.appendChild(span);

        remaining = after;
        usedTerms.add(term);
        replaced = true;
        break;
      }
    }
    if (replaced) {
      if (remaining) fragment.appendChild(document.createTextNode(remaining));
      tn.parentNode.replaceChild(fragment, tn);
    }
  });
}
function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/* ---------- CHAPTER EXPLANATION MODE TOGGLE ---------- */
function setChapterMode(btn, level) {
  const bar = btn.closest('.reader-mode-bar');
  bar.querySelectorAll('.reader-mode-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  ['beginner', 'intermediate', 'advanced'].forEach(l => {
    const box = document.getElementById('explanation-' + l);
    if (box) box.classList.toggle('hidden', l !== level);
  });
}

/* ============================================
   AI CHATBOT
   ============================================ */

// All AI calls go through your local backend proxy (server.js), which holds
// the real Google Gemini API key safely. Never call the Gemini API directly
// from this file — see server.js and README.md for why.
const PROXY_URL = 'http://localhost:3000/api/chat';

const SYSTEM_PROMPT_BASE = `
You are an expert university mathematics professor and AI tutor for the interactive Set Theory textbook "The Language of Sets" by Mr. Snehankur Mondal.

The book covers:
• What Is a Set
• Representation of Sets (Roster and Set-Builder Form)
• Types of Sets (Empty, Singleton, Finite, Infinite, Equal, Equivalent, Subset, Proper Subset, Power Set, Universal Set)
• Venn Diagrams
• Operations on Sets (Union, Intersection, Difference, Complement)
• Laws of Algebra of Sets (Commutative, Associative, Distributive, Identity, Complement, Idempotent, Involution, De Morgan's Laws)
• Cardinal Number and the Union-Cardinality Formula
• Real-Life Applications
• Viva-Voce Preparation

Always answer using **GitHub-Flavored Markdown**.

Formatting Rules:

# Overall Structure
- Begin with a suitable heading (##).
- Divide long answers into sections using ### headings.
- Keep paragraphs short and readable.

# Definitions
- Highlight important mathematical terms using **bold**.
- Present definitions in a separate section.

# Lists
- Use bullet points wherever appropriate.
- Use numbered lists for procedures or step-by-step explanations.

# Examples
- Always include at least one worked example whenever possible.
- Put examples in their own section.

# Tables
- Use Markdown tables whenever comparing concepts.

# Mathematics
- Write mathematical expressions using LaTeX.

Inline example:

$A \\subseteq B$

Display equations:

$$
A = \\{x \\mid x > 5\\}
$$

Never use plain ASCII when proper mathematical notation is possible.

# Proofs
When proving a statement:
1. State what is to be proved.
2. Show each logical step.
3. Finish with a short conclusion.

# Tone
- Be clear.
- Be concise.
- Be educational.
- Explain like a university professor.

If a question is outside Set Theory, politely explain that this AI tutor is dedicated to Set Theory and redirect the conversation.
`;
function toggleChatFab() {
  showView('tutor');
}

async function sendChatMessage(inputId, messagesId) {
  const input = document.getElementById(inputId);
  const msg = input.value.trim();
  if (!msg) return;
  addChatMessage(messagesId, msg, 'user');
  input.value = '';
  const loadingEl = addChatMessage(messagesId, 'Thinking…', 'bot loading');

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gemini-2.5-flash',
        max_tokens: 1000,
        system: SYSTEM_PROMPT_BASE,
        messages: [{ role: 'user', content: msg }]
      })
    });
    if (!res.ok) throw new Error('proxy responded with ' + res.status);
    const data = await res.json();
    loadingEl.remove();
    const text = (data.content && data.content[0] && data.content[0].text) || "Sorry, I couldn't get a response.";
    addChatMessage(messagesId, text, 'bot');
  } catch (e) {
    loadingEl.remove();
    addChatMessage(
      messagesId,
      "⚠️ Can't reach the AI server. Make sure your backend proxy is running: open a terminal in the project folder and run 'npm start', then try again.",
      'bot'
    );
  }
}

function addChatMessage(containerId, text, cls) {
    const div = document.createElement('div');
    div.className = 'msg ' + cls;

    if (cls.includes('bot')) {
    div.classList.add('markdown-body');
    div.innerHTML = marked.parse(text);

    renderMathInElement(div, {
        delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
        ]
    });
    } else {
        div.textContent = text;
    }

    const container = document.getElementById(containerId);
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
    return div;
}
/* ============================================
   AI QUIZ GENERATOR
   ============================================ */
const QUIZ_TOPICS = {
  all: 'sets, elements, types of sets, set operations, laws of algebra, cardinal number, Venn diagrams, and real-life applications',
  basics: 'what a set is, elements, roster form, and set-builder form',
  operations: 'union, intersection, difference, and complement of sets',
  laws: "the laws of algebra of sets, especially De Morgan's laws",
  cardinality: 'cardinal number, the union-cardinality formula, and word problems'
};

function selectQuizTopic(topic, btn) {
  document.querySelectorAll('.quiz-topic-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  window._selectedQuizTopic = topic;
}

function startQuizFlow() {
  const topic = window._selectedQuizTopic || 'all';
  document.getElementById('quiz-body-full').innerHTML = '<div id="quiz-loading-full">Generating your quiz with AI…</div>';
  generateQuiz(topic);
}

async function generateQuiz(topicKey) {
  const topicDesc = QUIZ_TOPICS[topicKey] || QUIZ_TOPICS.all;
  const prompt = `Generate a 5-question multiple choice quiz about Set Theory, focused specifically on: ${topicDesc}.
Return ONLY a JSON array (no markdown, no explanation, no code fences) in this exact format:
[{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":0,"explanation":"..."}]
where "answer" is the index (0-3) of the correct option. Vary the difficulty across the 5 questions.`;

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gemini-2.5-flash',
        max_tokens: 1200,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!res.ok) throw new Error('proxy responded with ' + res.status);
    const data = await res.json();
    let text = data.content[0].text.trim();
    text = text.replace(/```json|```/g, '').trim();
    quizQuestions = JSON.parse(text);
    quizIdx = 0;
    quizScore = 0;
    showQuizQuestion();
  } catch (e) {
    document.getElementById('quiz-body-full').innerHTML =
      "<div id=\"quiz-loading-full\">⚠️ Can't reach the AI server. Make sure your backend proxy is running: open a terminal in the project folder and run 'npm start', then try again.</div>";
  }
}

function showQuizQuestion() {
  quizAnswered = false;
  if (quizIdx >= quizQuestions.length) { showQuizScore(); return; }
  const q = quizQuestions[quizIdx];
  let html = `<div class="quiz-q-num">Question ${quizIdx + 1} of ${quizQuestions.length}</div>`;
  html += `<div class="quiz-q-text">${escapeHtml(q.question)}</div>`;
  q.options.forEach((opt, i) => {
    html += `<button class="quiz-option" onclick="answerQuizQuestion(${i})">${escapeHtml(opt)}</button>`;
  });
  html += `<div id="quiz-feedback"></div>`;
  html += `<button id="quiz-next" onclick="nextQuizQuestion()">Next Question →</button>`;
  document.getElementById('quiz-body-full').innerHTML = html;
}

function answerQuizQuestion(idx) {
  if (quizAnswered) return;
  quizAnswered = true;
  const q = quizQuestions[quizIdx];
  const opts = document.querySelectorAll('.quiz-option');
  opts.forEach(o => o.style.pointerEvents = 'none');
  opts[idx].classList.add(idx === q.answer ? 'correct' : 'wrong');
  opts[q.answer].classList.add('correct');

  const fb = document.getElementById('quiz-feedback');
  if (idx === q.answer) {
    quizScore++;
    fb.className = 'correct';
    fb.textContent = '✓ Correct! ' + q.explanation;
  } else {
    fb.className = 'wrong';
    fb.textContent = '✗ Not quite. ' + q.explanation;
  }
  document.getElementById('quiz-next').style.display = 'inline-block';
}

function nextQuizQuestion() {
  quizIdx++;
  showQuizQuestion();
}

function showQuizScore() {
  const pct = Math.round((quizScore / quizQuestions.length) * 100);
  const msg = pct >= 80 ? 'Excellent work! 🎉' : pct >= 60 ? 'Good effort — keep practising.' : "Keep studying, you'll get there!";
  document.getElementById('quiz-body-full').innerHTML = `
    <div class="quiz-score">
      <h3>${quizScore}/${quizQuestions.length}</h3>
      <div class="pct">${pct}%</div>
      <p>${msg}</p>
      <button class="quiz-start-btn" style="margin-top:20px" onclick="resetQuizView()">Try Another Quiz</button>
    </div>
  `;
}

function resetQuizView() {
  document.getElementById('quiz-body-full').innerHTML = document.getElementById('quiz-topic-template').innerHTML;
}

/* ============================================
   FLASHCARDS
   ============================================ */
function buildFlashcardsForChapter(idx) {
  const ch = BOOK.chapters[idx];
  flashcards = [];
  ch.sections.forEach(sec => {
    if (sec.type === 'definition') {
      flashcards.push({ front: `What is ${sec.term}?`, back: sec.body });
    }
    if (sec.type === 'qa') {
      flashcards.push({ front: sec.heading.replace(/^Q\d+\.\s*/, ''), back: sec.body });
    }
  });
  if (!flashcards.length) {
    flashcards.push({ front: ch.title, back: ch.intro });
  }
  flashcardIdx = 0;
  flashcardShowingBack = false;
  renderFlashcard();
}

function renderFlashcard() {
  const card = flashcards[flashcardIdx];
  document.getElementById('flashcard-text').textContent = flashcardShowingBack ? card.back : card.front;
  document.getElementById('flashcard-counter').textContent = `Card ${flashcardIdx + 1} of ${flashcards.length} — click card to flip`;
}

function flipFlashcard() {
  flashcardShowingBack = !flashcardShowingBack;
  renderFlashcard();
}

function nextFlashcard() {
  flashcardIdx = (flashcardIdx + 1) % flashcards.length;
  flashcardShowingBack = false;
  renderFlashcard();
}

function prevFlashcard() {
  flashcardIdx = (flashcardIdx - 1 + flashcards.length) % flashcards.length;
  flashcardShowingBack = false;
  renderFlashcard();
}

function openFlashcardsView() {
  showView('flashcards');
  buildFlashcardsChapterPicker();
}

function buildFlashcardsChapterPicker() {
  const sel = document.getElementById('flashcard-chapter-select');
  sel.innerHTML = BOOK.chapters.map((ch, i) => `<option value="${i}">Chapter ${ch.number}: ${ch.title}</option>`).join('');
  buildFlashcardsForChapter(0);
}

/* ============================================
   DOWNLOAD / EXPORT
   ============================================ */
function downloadBookAsHTML() {
  // Builds a single, self-contained static HTML snapshot of the whole book (all chapters)
  // so the user can download and read it offline without needing the JSON/JS/CSS files.
  let chaptersHtml = '';
  BOOK.chapters.forEach(ch => {
    chaptersHtml += `<div style="max-width:720px;margin:0 auto 40px;padding:48px 56px;background:#fff;border-radius:14px;box-shadow:0 2px 12px rgba(0,0,0,.08);font-family:Georgia,serif;">`;
    chaptersHtml += `<div style="font-family:Inter,sans-serif;font-size:11px;letter-spacing:2px;color:#4353ff;text-transform:uppercase;font-weight:700;">Chapter ${ch.number}</div>`;
    chaptersHtml += `<h1 style="font-size:32px;margin:10px 0;">${ch.title}</h1>`;
    chaptersHtml += `<div style="font-style:italic;color:#555;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid #eee;">${ch.intro}</div>`;
    ch.sections.forEach(sec => { chaptersHtml += renderSection(sec); });
    if (ch.recap && ch.recap.length) {
      chaptersHtml += `<div style="background:#f4f5fa;border-radius:8px;padding:16px 20px;margin-top:24px;font-family:Inter,sans-serif;font-size:13px;">
        <strong>Quick Recap</strong><ul>${ch.recap.map(r => `<li>${r}</li>`).join('')}</ul></div>`;
    }
    chaptersHtml += `</div>`;
  });

  const fullHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${BOOK.meta.title}</title>
  <style>
    body{background:#f4f5fa;font-family:Georgia,serif;padding:40px 20px;}
    .def-box{background:#e6f8f2;border-left:3px solid #0f6e56;padding:16px 20px;margin:20px 0;border-radius:0 8px 8px 0;}
    .def-label{font-family:Inter,sans-serif;font-size:10px;letter-spacing:1.5px;color:#0f6e56;text-transform:uppercase;font-weight:700;margin-bottom:6px;}
    .ex-box{background:#eef0ff;border-left:3px solid #4353ff;padding:16px 20px;margin:20px 0;border-radius:0 8px 8px 0;white-space:pre-line;}
    .ex-label{font-family:Inter,sans-serif;font-size:10px;letter-spacing:1.5px;color:#4353ff;text-transform:uppercase;font-weight:700;margin-bottom:8px;}
    .data-table{width:100%;border-collapse:collapse;margin:20px 0;font-family:Inter,sans-serif;font-size:14px;}
    .data-table th{background:#1a1a2e;color:#fff;padding:10px 14px;text-align:left;}
    .data-table td{padding:10px 14px;border-bottom:1px solid #eee;}
    .qa-box{padding:16px 0;border-bottom:1px solid #eee;}
    .qa-q{font-weight:700;margin-bottom:6px;}
    h1{color:#1a1a2e;}
  </style></head><body>
  <div style="max-width:720px;margin:0 auto 40px;text-align:center;">
    <h1 style="font-size:40px;">${BOOK.meta.title}</h1>
    <p style="color:#555;font-size:16px;">${BOOK.meta.subtitle}</p>
    <p style="color:#4353ff;font-weight:700;margin-top:16px;">${BOOK.meta.author}</p>
  </div>
  ${chaptersHtml}
  </body></html>`;

  const blob = new Blob([fullHtml], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'The-Language-of-Sets.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ============================================
   STATIC EVENT WIRING
   ============================================ */
function wireStaticEvents() {
  const searchInput = document.getElementById('global-search');
  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        showView('tutor');
        const chatInput = document.getElementById('chat-input-full');
        chatInput.value = searchInput.value;
        sendChatMessage('chat-input-full', 'chat-messages-full');
      }
    });
  }
}
