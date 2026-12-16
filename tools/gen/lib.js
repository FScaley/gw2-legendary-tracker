// Shared helpers for the data generators in tools/gen (Node 18+, no packages).
// Each generator owns one block in index.html between "// <gen:NAME>" and "// </gen:NAME>" and rewrites only that block.
// "--check" compares instead of writing and exits 1 when the block would change.
// The GW2 Wiki refuses requests from GitHub's servers, so only the API-only generator (skins) runs in the weekly Action;
// the wiki-based ones (collections, vendorreqs, mastery, achinfo) are run locally.
const fs = require('fs');
const path = require('path');
const INDEX = path.join(__dirname, '..', '..', 'index.html');
const UA = { headers: { 'User-Agent': 'gw2-legendary-tracker-datagen/1.0 (github.com/FScaley/gw2-legendary-tracker)' } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function readIndex() { return fs.readFileSync(INDEX, 'utf8'); }
// What a generated block holds when a generator must not see its own previous output
const EMPTY = {
  collections: 'const COLLECTIONS = { parts: {}, bits: {} };',
  vendorreqs: 'const VENDOR_REQS = {};',
  mastery: 'const MASTERY_OBJECTIVES = {};',
  skins: 'const PART_SKINS = {};',
  achinfo: 'const ACH_INFO = {};',
  legendaries: 'const LEGENDARIES = { parts: {}, sets: {}, sheets: {} };',
};
// DATA as the page sees it (with the generated blocks applied); without: block names to load empty
function loadData({ without = [], ret = 'DATA' } = {}) {
  let script = [...readIndex().matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)][0][1];
  for (const name of without) {
    const open = `// <gen:${name}>`, close = `// </gen:${name}>`;
    const i = script.indexOf(open), j = script.indexOf(close);
    script = script.slice(0, i) + EMPTY[name] + '\n' + script.slice(j + close.length);
  }
  return new Function(script + '; return ' + ret + ';')();
}
// optional disk cache for repeated local runs: GEN_CACHE=path/to/cache.json (never used by the GitHub Action)
const cacheFile = process.env.GEN_CACHE;
const cache = cacheFile && fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
function saveCache() { if (cacheFile) fs.writeFileSync(cacheFile, JSON.stringify(cache)); }
async function getJson(url, opts) {
  if (cacheFile && cache[url] !== undefined) return cache[url];
  let last = '';
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, opts);
      if (r.status === 404) { cache[url] = null; return null; }
      if (r.ok) { const j = await r.json(); cache[url] = j; return j; }
      last = 'HTTP ' + r.status;
    } catch (e) { last = e.message; }
    await sleep(800 * (i + 1));
  }
  throw new Error(`fetch failed (${last}): ${url}`);
}
const api = u => getJson('https://api.guildwars2.com' + u);
async function apiIds(base, ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 200) out.push(...(await api(base + '?ids=' + ids.slice(i, i + 200).join(',')) || []));
  return out;
}
const ask = q => getJson('https://wiki.guildwars2.com/api.php?action=ask&format=json&query=' + encodeURIComponent(q), UA);
async function wikiRaw(title) {
  const url = 'https://wiki.guildwars2.com/index.php?title=' + encodeURIComponent(title.replace(/ /g, '_')) + '&action=raw';
  if (cacheFile && cache[url] !== undefined) return cache[url];
  let last = '';
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, UA);
      if (r.status === 404) { cache[url] = null; return null; }
      if (r.ok) { const t = await r.text(); cache[url] = t; return t; }
      last = 'HTTP ' + r.status;
    } catch (e) { last = e.message; }
    await sleep(800 * (i + 1));
  }
  throw new Error(`wiki failed (${last}): ${title}`);
}

// --- batched wiki access (api.php): 50 pages or 12 subjects per request instead of one each
async function wikiPost(params) {
  const key = 'POST ' + JSON.stringify(params);
  if (cacheFile && cache[key] !== undefined) return cache[key];
  let last = '';
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch('https://wiki.guildwars2.com/api.php', { method: 'POST', headers: { ...UA.headers, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ format: 'json', ...params }) });
      if (r.ok) { const j = await r.json(); if (!j.error) return cache[key] = j; last = JSON.stringify(j.error).slice(0, 200); }
      else last = 'HTTP ' + r.status;
    } catch (e) { last = e.message; }
    await sleep(1500 * (i + 1));
  }
  throw new Error(`wiki failed (${last}): ${key.slice(0, 160)}`);
}
// titles -> Map(title as asked -> { title, raw }) with redirects followed; a page that does not exist has raw null
async function wikiPages(titles) {
  const out = new Map(), todo = [...new Set(titles)];
  for (let i = 0; i < todo.length; i += 50) {
    const b = todo.slice(i, i + 50);
    const j = await wikiPost({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', formatversion: '2', titles: b.join('|') });
    const to = {}, raw = {};
    for (const x of [...(j.query.normalized || []), ...(j.query.redirects || [])]) to[x.from] = x.to;
    for (const p of j.query.pages) raw[p.title] = p.revisions ? p.revisions[0].slots.main.content : null;
    for (const n of b) { let t = n; for (let k = 0; k < 5 && to[t]; k++) t = to[t]; out.set(n, { title: t, raw: raw[t] == null ? null : raw[t] }); }
  }
  return out;
}
// semantic query over many values: [[prop::a||b||c]] -> [[subject, printouts]]
async function wikiAsk(prop, values, printouts, per = 12) {
  const out = [], todo = [...new Set(values)];
  for (let i = 0; i < todo.length; i += per) {
    const b = todo.slice(i, i + per);
    for (let off = 0; ;) {
      const j = await wikiPost({ action: 'ask', query: `[[${prop}::${b.join('||')}]]|${printouts.map(p => '?' + p).join('|')}|limit=500|offset=${off}` });
      const R = j.query && j.query.results;
      if (R && !Array.isArray(R)) for (const [s, v] of Object.entries(R)) out.push([s, v.printouts]);
      if (j['query-continue-offset']) off = j['query-continue-offset']; else break;
    }
  }
  return out;
}

// the wiki page whose achievement table lists achievement id (a category's "<name> (achievements)" page, or "<name>")
async function achTable(catName, id) {
  for (const t of [catName + ' (achievements)', catName]) {
    let raw = await wikiRaw(t);
    if (raw && /^#REDIRECT/i.test(raw)) { const to = raw.match(/\[\[([^\]#|]+)/); raw = to ? await wikiRaw(to[1]) : null; }
    if (raw && idField(id).test(raw)) return raw;
  }
  return null;
}
const idField = id => new RegExp('\\|\\s*id\\s*=\\s*' + id + '\\b');
// one row of a wiki achievement table: { field: value }
function achRow(raw, id) {
  const row = raw.split('{{Achievement table row').find(r => idField(id).test(r));
  if (!row) return null;
  const out = {};
  for (const m of row.matchAll(/\n\|\s*([a-z ]+?)\s*=([\s\S]*?)(?=\n\||\n\}\})/g)) out[m[1]] = m[2].trim();
  return out;
}
// replace (or check) the generated block NAME; body is JavaScript
function writeBlock(name, body) {
  const html = readIndex();
  const open = `// <gen:${name}>`, close = `// </gen:${name}>`;
  const i = html.indexOf(open), j = html.indexOf(close);
  if (i < 0 || j < i) throw new Error(`index.html has no ${open} ... ${close} block`);
  const nl = html.includes('\r\n') ? '\r\n' : '\n';   // keep the file's line endings
  const next = html.slice(0, i) + open + nl + body.trimEnd().replace(/\r?\n/g, nl) + nl + html.slice(j);
  const changed = next !== html;
  if (process.argv.includes('--check')) {
    console.log(changed ? `CHANGED: the ${name} block differs from the wiki/API (run: node tools/gen/${name}.js)` : `${name}: up to date`);
    if (changed) process.exitCode = 1;
    return changed;
  }
  if (changed) fs.writeFileSync(INDEX, next);
  console.log(changed ? `${name}: block updated` : `${name}: no change`);
  return changed;
}
const js = v => JSON.stringify(v, null, 0).replace(/,"/g, ', "').replace(/":/g, '": ');

module.exports = { wikiPages, wikiAsk, readIndex, loadData, api, apiIds, ask, wikiRaw, achTable, achRow, writeBlock, js, sleep, saveCache };
