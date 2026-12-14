import { DEMO } from './demo.js';
const $ = id => document.getElementById(id);
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
$('key').value = ls.get('cc_key', '');
let deck = ls.get('cc_deck', null);
let turn = ls.get('cc_turn', 0);
let cur = null;

// ---------- Gemini ----------
async function gemini(prompt, schemaHint) {
  const key = $('key').value.trim(); const model = $('model').value.trim() || 'gemini-flash-latest';
  if (!key) throw new Error('Add a Gemini API key, or try the demo deck.');
  ls.set('cc_key', key);
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt + '\n\nReturn ONLY JSON matching: ' + schemaHint }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  return JSON.parse(text.replace(/^```json|```$/g, '').trim());
}

// ---------- agents ----------
const dot = (id, s) => { $('d-' + id).className = 'dot ' + s; };
const log = t => { $('plog').textContent = t; };

async function planner(notes) {
  return gemini(`You are the PLANNER agent in an exam-prep team. Read the study material and list the 3-6 most examinable topics.
For each topic give 1-3 concrete learning objectives (what a student must be able to do in an exam).
Study material:\n"""${notes.slice(0, 60000)}"""`,
  '{"subject":"string","topics":[{"name":"string","objectives":["string"]}]}');
}

async function writer(notes, plan, n) {
  return gemini(`You are the QUESTION WRITER agent. Using ONLY the study material, write ${n} exam-style questions spread across these topics:
${JSON.stringify(plan.topics)}
Mix three kinds: "flash" (short recall, answer in 1-3 lines), "mcq" (4 options, exactly one correct, plausible distractors), "worked" (a calculation or derivation with a step-by-step model answer).
Use plain text math (e.g. x^2, sqrt(), integral from 0 to pi). Every question must be answerable from the material.
Study material:\n"""${notes.slice(0, 60000)}"""`,
  '{"questions":[{"topic":"string","kind":"flash|mcq|worked","q":"string","options":["string"],"correct":0,"answer":"string"}]}  (options/correct only for mcq; answer is the model answer/explanation for all kinds)');
}

async function checker(notes, qs) {
  return gemini(`You are the CHECKER agent. Independently solve every question below using the study material. For each, return verdict:
"ok" if the given answer is correct, "fixed" with corrected fields if it was wrong or ambiguous, or "drop" if it cannot be answered from the material.
Questions:\n${JSON.stringify(qs)}\nStudy material:\n"""${notes.slice(0, 40000)}"""`,
  '{"results":[{"index":0,"verdict":"ok|fixed|drop","q":"string","options":["string"],"correct":0,"answer":"string"}]}');
}

async function build(notes) {
  $('pipeline').classList.remove('hidden'); $('build').disabled = true;
  try {
    dot('plan', 'run'); log('Planner is reading your notes…');
    const plan = await planner(notes); dot('plan', 'done');
    log(`Found ${plan.topics.length} topics: ${plan.topics.map(t => t.name).join(', ')}`);
    dot('write', 'run');
    const { questions } = await writer(notes, plan, +$('count').value); dot('write', 'done');
    dot('check', 'run'); log(`Checker is re-solving ${questions.length} questions…`);
    const { results } = await checker(notes, questions);
    let fixed = 0, dropped = 0;
    const final = [];
    questions.forEach((q, i) => {
      const r = results.find(x => x.index === i) || { verdict: 'ok' };
      if (r.verdict === 'drop') { dropped++; return; }
      if (r.verdict === 'fixed') { fixed++; Object.assign(q, { q: r.q || q.q, options: r.options || q.options, correct: r.correct ?? q.correct, answer: r.answer || q.answer }); }
      final.push(q);
    });
    dot('check', 'done');
    log(`Done. Checker fixed ${fixed} and dropped ${dropped} question(s) before you saw them.`);
    startDeck(plan.subject, final);
  } catch (e) {
    ['plan', 'write', 'check'].forEach(s => { if ($('d-' + s).className.includes('run')) dot(s, 'err'); });
    log('⚠️ ' + e.message);
  } finally { $('build').disabled = false; }
}

// ---------- spaced repetition (Leitner boxes 1-5) ----------
function startDeck(subject, questions) {
  deck = { subject, cards: questions.map((q, i) => ({ ...q, id: i, box: 1, due: 0, seen: 0, wrong: 0 })) };
  turn = 0; save(); showNext();
}
function save() { ls.set('cc_deck', deck); ls.set('cc_turn', turn); }
const GAP = [0, 1, 3, 6, 12, 24];
function pick() {
  const due = deck.cards.filter(c => c.due <= turn);
  const pool = due.length ? due : deck.cards;
  return pool.sort((a, b) => a.box - b.box || a.due - b.due || a.seen - b.seen)[0];
}
function grade(ok) {
  cur.seen++;
  if (ok) cur.box = Math.min(5, cur.box + 1); else { cur.box = 1; cur.wrong++; }
  turn++; cur.due = turn + GAP[cur.box]; save(); renderTopics();
  $('grade').style.display = 'none'; $('next').classList.remove('hidden');
}
function showNext() {
  $('setup').classList.add('hidden'); $('drill').classList.remove('hidden'); $('topics').classList.remove('hidden');
  $('next').classList.add('hidden'); $('grade').style.display = 'none';
  cur = pick();
  $('qmeta').textContent = `${cur.topic} · ${cur.kind}`;
  const mastered = deck.cards.filter(c => c.box >= 4).length;
  $('qprog').textContent = `${mastered}/${deck.cards.length} mastered`;
  $('qtext').textContent = cur.q;
  const body = $('qbody'); body.innerHTML = '';
  if (cur.kind === 'mcq' && cur.options?.length) {
    cur.options.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'opt'; b.textContent = o;
      b.onclick = () => {
        body.querySelectorAll('.opt').forEach((x, j) => { x.disabled = true; if (j === cur.correct) x.classList.add('right'); });
        if (i !== cur.correct) b.classList.add('wrong');
        reveal(); grade(i === cur.correct);
      };
      body.appendChild(b);
    });
  } else {
    const b = document.createElement('button'); b.textContent = cur.kind === 'worked' ? 'Show model answer' : 'Reveal';
    b.onclick = () => { b.remove(); reveal(); $('grade').style.display = 'flex'; };
    body.appendChild(b);
  }
  renderTopics();
}
function reveal() { const d = document.createElement('div'); d.className = 'ans'; d.textContent = cur.answer; $('qbody').appendChild(d); }
function renderTopics() {
  const by = {};
  deck.cards.forEach(c => { (by[c.topic] ||= []).push(c); });
  $('tlist').innerHTML = Object.entries(by).map(([t, cs]) => {
    const pct = Math.round(100 * cs.reduce((s, c) => s + (c.box - 1), 0) / (cs.length * 4));
    const weak = cs.reduce((s, c) => s + c.wrong, 0);
    return `<div class="topic"><span>${t}${weak ? ` <span class="tag">${weak} miss</span>` : ''}</span><span class="muted">${pct}%</span></div><div class="bar"><i style="width:${pct}%"></i></div>`;
  }).join('');
}

// ---------- inputs ----------
$('pdf').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.type !== 'application/pdf') { $('notes').value = await f.text(); return; }
  const lib = window.pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  const pdf = await lib.getDocument({ data: await f.arrayBuffer() }).promise;
  let text = '';
  for (let p = 1; p <= Math.min(pdf.numPages, 60); p++) {
    const page = await pdf.getPage(p);
    text += (await page.getTextContent()).items.map(i => i.str).join(' ') + '\n';
  }
  $('notes').value = text;
};
$('build').onclick = () => { const n = $('notes').value.trim(); if (n.length < 200) { alert('Paste a bit more material (200+ characters).'); return; } build(n); };
$('demo').onclick = () => startDeck(DEMO.subject, JSON.parse(JSON.stringify(DEMO.questions)));
$('next').onclick = showNext;
$('gotIt').onclick = () => grade(true);
$('missed').onclick = () => grade(false);
$('restart').onclick = () => { $('setup').classList.remove('hidden'); $('drill').classList.add('hidden'); $('topics').classList.add('hidden'); $('pipeline').classList.add('hidden'); };
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' }));
  a.download = 'cramcoach-deck.json'; a.click();
};
if (deck) showNext();
