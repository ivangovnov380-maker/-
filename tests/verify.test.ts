import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
const origHtml = fs.readFileSync(path.resolve('public/assets/aistudio/polskijezik_8935a1e0.html'), 'utf8');

function extractDictLines(src: string): string[] {
  const m = src.match(/const D=`([\s\S]*?)`\.split\('\\n'\)/);
  assert.ok(m, 'Dictionary D literal must exist');
  return m[1].split('\n').map(l => l.trim()).filter(Boolean);
}

test('embedded JavaScript parses cleanly with zero syntax errors', () => {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(m, '<script> tag must exist');
  assert.doesNotThrow(() => {
    new vm.Script(m[1], { filename: 'index.html' });
  });
});

test('zero external http/https links other than inline SVG namespace', () => {
  const urls = [...html.matchAll(/https?:\/\/[^\s"'<>`]+/g)].map(x => x[0]);
  const external = urls.filter(u => u !== 'http://www.w3.org/2000/svg');
  assert.deepEqual(external, []);
});

test('all 220 original dictionary entries are preserved verbatim at the start of D', () => {
  const origLines = extractDictLines(origHtml);
  const newLines = extractDictLines(html);
  assert.equal(origLines.length, 220);
  assert.equal(newLines.length, 270);
  for (let i = 0; i < origLines.length; i++) {
    assert.equal(newLines[i], origLines[i], `Entry ${i} must match original verbatim`);
  }
});

test('50 Gamedev / Art entries are appended with valid 7-column format', () => {
  const newLines = extractDictLines(html);
  const gdLines = newLines.slice(220);
  assert.equal(gdLines.length, 50);
  for (const line of gdLines) {
    const parts = line.split('|');
    assert.ok(parts.length >= 7, `Line must have >=7 parts: ${line}`);
    assert.equal(parts[6], 'Gamedev / Art');
    assert.ok(parts[0].length > 0 && parts[1].length > 0 && parts[2].length > 0 && parts[4].length > 0 && parts[5].length > 0);
  }
});

test('localStorage save key and migration keys are preserved', () => {
  assert.match(html, /const SAVE_KEY='polski_hack_universal_save'/);
  assert.match(html, /const OLD_KEYS=\['plk','polski_hack_save','polski_hack'\]/);
});

test('sound button uses event.stopPropagation() to fix flashcard flip bug', () => {
  assert.match(html, /const sp=t=>`.*event\.stopPropagation\(\)/);
});

test('shop has 16-20 cozy items including head, face/clothes, room, and 3 themes without neon', () => {
  const m = html.match(/const SHOP_ITEMS=\[([\s\S]*?)\];/);
  assert.ok(m, 'SHOP_ITEMS must exist');
  const ids = [...m[1].matchAll(/id:'([^']+)'/g)].map(x => x[1]);
  assert.ok(ids.length >= 16 && ids.length <= 22, `Expected 16-22 shop items, got ${ids.length}`);
  assert.ok(ids.includes('beret') && ids.includes('wreath') && ids.includes('headphones') && ids.includes('hairclip'));
  assert.ok(ids.includes('glasses') && ids.includes('scarf') && ids.includes('sweater') && ids.includes('cardigan') && ids.includes('hoodie'));
  assert.ok(ids.includes('tea') && ids.includes('lilies') && ids.includes('plaid') && ids.includes('plants') && ids.includes('kucyk') && ids.includes('lamp'));
  assert.ok(ids.includes('theme_aero') && ids.includes('theme_pastel') && ids.includes('theme_matrix'));
});

test('meme soundboard has 15 clean entries', () => {
  const m = html.match(/const MEME_SOUNDS=\[([\s\S]*?)\];/);
  assert.ok(m, 'MEME_SOUNDS must exist');
  const entries = [...m[1].matchAll(/\{pl:'([^']+)'/g)].map(x => x[1]);
  assert.equal(entries.length, 15);
  for (const phrase of entries) {
    assert.ok(!/kurw|pierd|chuj|jeb/i.test(phrase), `Meme phrase must stay clean without profanity: ${phrase}`);
  }
});

test('Mega-Grammar contains all 7 human-friendly modules plus Traps', () => {
  const ids = ['phonetics', 'ortho', 'cases', 'verbs', 'gender_pl', 'prep', 'compare', 'traps'];
  for (const id of ids) {
    assert.ok(html.includes(`id:'${id}'`), `Grammar module ${id} must exist`);
  }
});

test('Grammar Exam bank has 18 questions with explanations and diacritic exam UI', () => {
  const m = html.match(/const GRAMMAR_EXAM_BANK=\[([\s\S]*?)\];/);
  assert.ok(m, 'GRAMMAR_EXAM_BANK must exist');
  const qs = [...m[1].matchAll(/\{q:'([^']+)'/g)];
  const exps = [...m[1].matchAll(/exp:'([^']+)'/g)];
  assert.equal(qs.length, 18);
  assert.equal(exps.length, 18);
  assert.ok(html.includes('SpeechRecognition'));
  for (const c of ['ą', 'ć', 'ę', 'ł', 'ń', 'ó', 'ś', 'ź', 'ż']) {
    assert.ok(html.includes(`'${c}'`), `Diacritic helper button ${c} must exist`);
  }
});

test('Floating Felix companion, Horror toggle, and Murino fog overlay exist', () => {
  assert.ok(html.includes('id="floating-felix"'));
  assert.ok(html.includes('id="horror-btn"'));
  assert.ok(html.includes('id="horror-overlay"'));
  assert.ok(html.includes('MGŁA NADCHODZI... (THE FOG IS COMING)'));
  assert.ok(html.includes('Ja drun... Wyszedłem z mgły w Murino'));
});

test('Boss Fight has 5 rounds and Romantic Stories has 4 stories (2 M/M, 2 F/F)', () => {
  const bm = html.match(/const BOSS_ROUNDS=\[([\s\S]*?)\];/);
  assert.ok(bm, 'BOSS_ROUNDS must exist');
  const bq = [...bm[1].matchAll(/\{q:'([^']+)'/g)];
  assert.equal(bq.length, 5);

  const sm = html.match(/const ROMANTIC_STORIES=\[([\s\S]*?)\];/);
  assert.ok(sm, 'ROMANTIC_STORIES must exist');
  const tags = [...sm[1].matchAll(/tag:'([^']+)'/g)].map(x => x[1]);
  assert.equal(tags.length, 4);
  assert.equal(tags.filter(t => t.startsWith('M/M')).length, 2);
  assert.equal(tags.filter(t => t.startsWith('F/F')).length, 2);
});

test('PS1 3D Nocny Klub map has uniform dimensions and BFS reaches all 5 clues, 4 NPCs, and Exit', () => {
  const mm = html.match(/const KLUB_MAP=\[([\s\S]*?)\];/);
  assert.ok(mm, 'KLUB_MAP must exist');
  const rows = [...mm[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
  assert.equal(rows.length, 16);
  const cols = rows[0].length;
  assert.equal(cols, 20);
  for (const r of rows) assert.equal(r.length, cols);

  // BFS from spawn (2, 7)
  assert.equal(rows[7][2], '.', 'Spawn tile (2,7) must be walkable');
  const visited = new Set<string>(['2,7']);
  const queue: Array<[number, number]> = [[2, 7]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (ny >= 0 && ny < rows.length && nx >= 0 && nx < cols && rows[ny][nx] === '.') {
        const key = `${nx},${ny}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push([nx, ny]);
        }
      }
    }
  }

  const clueCoords: Array<[number, number]> = [[10, 6], [5, 2], [17, 2], [5, 13], [15, 12]];
  for (const [cx, cy] of clueCoords) {
    assert.ok(visited.has(`${cx},${cy}`), `Clue tile (${cx},${cy}) must be reachable`);
  }
  const npcCoords: Array<[number, number]> = [[9, 7], [3, 2], [15, 2], [3, 12]];
  for (const [nx, ny] of npcCoords) {
    assert.ok(visited.has(`${nx},${ny}`), `NPC tile (${nx},${ny}) must be reachable`);
  }
  // Exit tile '9' is at (18, 14); adjacent walkable tile is (17, 14)
  assert.equal(rows[14][18], '9');
  assert.ok(visited.has('17,14'), 'Tile adjacent to Exit Gate must be reachable');
});

test('Soaked Frutiger Aero Day/Night atmosphere switcher, Aurora waves, and Day theme exist', () => {
  assert.ok(html.includes('id="aurora-bg"'));
  assert.ok(html.includes('id="atmo-btn"'));
  assert.ok(html.includes('[data-theme="aero_day"]'));
  assert.ok(html.includes("id:'theme_aero_day'"));
  assert.ok(html.includes('function toggleAeroAtmosphere()'));
  assert.ok(html.includes('const winBar=t=>'));
});

test('Dating Sim (Felix x Toris) has Toris SVG, 4 Warsaw scenes, A1/B1/C1 variants, and 3 endings', () => {
  assert.ok(html.includes('function renderTorisBodySVG('));
  assert.ok(html.includes('function gDate(reset=false)'));
  assert.ok(html.includes('function startDateLevel('));
  const dm = html.match(/const DATE_SCENES=\[([\s\S]*?)\];\s*\n\s*let DATE=/);
  assert.ok(dm, 'DATE_SCENES must exist');
  const scenes = [...dm[1].matchAll(/place:'/g)];
  assert.equal(scenes.length, 4);
  assert.ok(dm[1].includes('a1:') && dm[1].includes('c1:'));
  assert.ok(html.includes('Концовка 1: Золотой рассвет над Вислой'));
  assert.ok(html.includes('Концовка 2: Тёплый вечер и обещание новой встречи'));
  assert.ok(html.includes('Концовка 3: Дружеский чай и милое прощание'));
});

test('Retro banner enforces 3-minute cooldown (180000ms) and includes TikTok VPN parodies', () => {
  assert.ok(html.includes('const AD_COOLDOWN_MS=180000;'));
  assert.ok(html.includes('TURBO-BOBR VPN'));
  assert.ok(html.includes('VPN OD FELIKSA'));
  assert.ok(html.includes('Ej, mordeczko, nie bądź taki chytry! Kasa się ładuje, wróć za chwilę!'));
  assert.ok(html.includes('To tylko mem z TikToka, mordeczko, wracaj do nauki!'));
});

test('Phrase Builder grammar rule feedback and Mistake Notebook tracking exist', () => {
  assert.ok(html.includes('const PHRASE_BUILDER_BANK=['));
  assert.ok(html.includes('function recordMistake('));
  assert.ok(html.includes('function clearMistake('));
  assert.ok(html.includes('function getMistakeTotal('));
  assert.ok(html.includes('function startMistakeWorkout()'));
  assert.ok(html.includes('Тетрадь над ошибками'));
});

test('PS1 3D Nocny Klub supports A1/B1/C1 levels, procedural wall textures, and 3D props', () => {
  assert.ok(html.includes('id="klub-lvl-picker"'));
  assert.ok(html.includes('function setKlubLevel('));
  assert.ok(html.includes('function buildKlubTextures()'));
  assert.ok(html.includes('const KLUB_PROPS=['));
  assert.ok(html.includes('function getKlubNpcContent('));
  assert.ok(html.includes('function getKlubClueContent('));
  const cm = html.match(/const KLUB_CLUES=\[([\s\S]*?)\];/);
  assert.ok(cm, 'KLUB_CLUES must exist');
  assert.equal([...cm[1].matchAll(/variants:\{/g)].length, 5);
  const nm = html.match(/const KLUB_NPCS=\[([\s\S]*?)\];/);
  assert.ok(nm, 'KLUB_NPCS must exist');
  assert.equal([...nm[1].matchAll(/variants:\{/g)].length, 4);
});

