// The full material tree of every legendary that DATA.parts does not describe by hand, down to things you can buy,
// earn as a currency, or only get by playing. Writes the LEGENDARIES block of index.html: parts and sets.
// How an item is resolved, in order: RULES (below) -> trading post -> Mystic Forge recipe (wiki) -> API recipe ->
// other wiki recipe -> achievement reward -> vendor -> salvaged from -> container of an achievement -> map/event reward.
// Anything that ends up with none of these is an error, not a guess: add a rule for it.
// Also resolved: every name DATA.parts mentions in an "in" list without defining it.
const { loadData, api, apiIds, wikiPages, wikiAsk, writeBlock, saveCache } = require('./lib');
const RULES = require('./legendaries.rules');
const REPORT = process.argv.includes('--report');

const DATA = loadData({ without: ['legendaries', 'vendorreqs', 'skins'] });
const FEST = /Dragon Bash|Festival|Wintersday|Halloween|Mad King|Lunar|Super Adventure|Four Winds|Black Lion|Commemorative|historical/i;
const strip = s => s.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').trim();
const title = n => { n = n.split('|')[0].replace(/#.*$/, '').trim(); return n[0].toUpperCase() + n.slice(1); };
const num = s => +String(s).replace(/,/g, '');
const alias = id => RULES.idAlias[id] || id;
const chunk = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

// ---------- what the API and the wiki say ----------
const items = {}, price = {}, cur = {}, curByName = {}, ach = {}, achOf = {}, recipeOf = {}, recipes = {};
async function loadItems(ids) {
  const todo = [...new Set(ids)].filter(i => i && !(i in items));
  for (const i of todo) items[i] = null;
  for (const x of await apiIds('/v2/items', todo)) items[x.id] = x;
  for (const x of await apiIds('/v2/commerce/prices', todo)) if (x.sells && x.sells.unit_price) price[x.id] = x.sells.unit_price;
}
async function loadStatic() {
  for (const c of await api('/v2/currencies?ids=all')) { cur[c.id] = c; curByName[c.name.toLowerCase()] = c.id; }
  Object.assign(curByName, { coins: 1, 'ascended shard of glory': 33, 'tale of dungeon delving': 69, 'magnetite shards': 28 });
  const ids = await api('/v2/achievements');
  for (const part of chunk(chunk(ids, 200), 8)) for (const l of await Promise.all(part.map(c => api('/v2/achievements?ids=' + c.join(','))))) for (const a of l || []) {
    ach[a.id] = a; for (const r of a.rewards || []) if (r.type === 'Item') (achOf[r.id] = achOf[r.id] || []).push(a.id);
  }
}
async function loadRecipes(ids) {
  for (const c of chunk(ids.filter(i => !(i in recipeOf)), 12)) await Promise.all(c.map(async i => { recipeOf[i] = (await api('/v2/recipes/search?output=' + i)) || []; }));
  for (const r of await apiIds('/v2/recipes', [...new Set(ids.flatMap(i => recipeOf[i]))].filter(r => !recipes[r]))) recipes[r.id] = r;
}
const pages = new Map();
async function loadPages(names) { const todo = [...new Set(names.map(title))].filter(n => !pages.has(n)); for (const n of todo.filter(n => /[<>[\]{}]/.test(n))) pages.set(n, { title: n, raw: null }); for (const [n, p] of await wikiPages(todo.filter(n => !pages.has(n)))) pages.set(n, p); }
const page = n => pages.get(title(n)) || { title: n, raw: null };
const fields = block => { const f = {}; for (const l of block.matchAll(/\|\s*([a-z0-9 ]+?)\s*=\s*([^\n]*)/gi)) if (!(l[1].toLowerCase() in f)) f[l[1].toLowerCase()] = strip(l[2]); return f; };
const variants = raw => [...(raw || '').matchAll(/\{\{equipment variant table row\s*\n([\s\S]*?)\n\}\}/gi)].map(m => fields(m[1]));
// "X#item2" is the second row of the page's variant table (ascended and legendary versions share one name)
const idsOf = n => { const raw = page(n).raw, v = n.match(/#item(\d+)/); if (v) { const r = variants(raw)[v[1] - 1]; return r ? [+r.id] : []; } return [...(raw || '').matchAll(/(?:^|\n)\s*\|\s*id\s*=\s*([0-9][0-9, ]*)/g)].flatMap(m => m[1].split(',').map(num)).filter(Boolean); };
const ingredients = f => Object.keys(f).filter(k => /^ingredient\d+$/.test(k) && f[k]).map(k => { const x = f[k].match(/^([\d,.]+)\s+(.+)$/); return x ? [x[2].trim(), num(x[1])] : [f[k], 1]; });
function wikiRecipes(raw, id) {
  return [...(raw || '').matchAll(/\{\{\s*recipe\s*\n([\s\S]*?)\n?\s*\}\}/gi)].map(m => fields(m[1])).filter(f => !f['output item id'] || +f['output item id'] === id)
    .map(f => ({ forge: /mystic forge/i.test(f.source || ''), source: f.source, disc: f.disciplines, rating: f.rating, sheet: f.sheet, out: num(f.quantity || 1) || 1, ing: ingredients(f) })).filter(r => r.ing.length);
}
const costOf = c => c.split(/\s+\+\s+/).map(x => { const m = x.match(/^([\d,]+)\s+(.+)$/); return m ? [m[2].trim(), num(m[1])] : [x, 1]; });

// [name, qty] of the wiki -> [node key, qty]; node key: item id, "cur:N" or "?name"
function toNode([n, q]) {
  if (/^gold$/i.test(n)) return ['cur:1', q * 10000]; if (/^silver$/i.test(n)) return ['cur:1', q * 100];
  if (RULES.alias[n]) n = RULES.alias[n];
  const c = curByName[n.toLowerCase()] || curByName[n.toLowerCase().replace(/s$/, '')] || curByName[n.toLowerCase() + 's']; if (c) return ['cur:' + c, q];
  const t = title(n).replace(/ \([^)]*\)$/, '').toLowerCase(), ids = idsOf(n), bare = page(n).title.replace(/ \([^)]*\)$/, '').toLowerCase();
  const id = ids.find(i => items[i] && [t, bare].includes(items[i].name.toLowerCase())) || (/#item/.test(n) && ids[0]);
  return [alias(id) || '?' + n, q];
}
const offers = {}, inBox = {}, rewardedBy = {}, salvagedFrom = {}, giveAch = {};
async function loadOffers(titles) {
  const todo = [...new Set(titles)].filter(t => !offers[t]); for (const t of todo) offers[t] = [];
  for (const [s, p] of await wikiAsk('Sells item', todo, ['Sells item', 'Has item cost', 'Has item quantity', 'Located in', 'Has requirement'])) for (const x of p['Sells item'] || []) {
    const l = offers[x.fulltext], vendor = s.split('#')[0], where = ((p['Located in'] || [])[0] || {}).fulltext || '';
    const cost = (p['Has item cost'] || []).map(c => [((c['Has item currency'] || {}).item || [''])[0], num(((c['Has item value'] || {}).item || [0])[0])]);
    if (l && cost.length && cost.every(c => c[0] && c[1]) && !FEST.test(vendor) && !FEST.test(where)) l.push({ vendor: vendor.split('/')[0], where, out: (p['Has item quantity'] || [1])[0] || 1, cost, req: strip(((p['Has requirement'] || [])[0]) || '') });
  }
}
async function loadLeafFacts(titles) {
  const todo = [...new Set(titles)].filter(t => !inBox[t]); for (const t of todo) { inBox[t] = []; rewardedBy[t] = []; salvagedFrom[t] = []; giveAch[t] = []; }
  for (const [prop, into] of [['Contains item', inBox], ['Rewards item', rewardedBy], ['Salvages into', salvagedFrom], ['Gives item', giveAch]])
    for (const [s, p] of await wikiAsk(prop, todo, [prop, 'Has game id'])) for (const x of p[prop] || []) if (into[x.fulltext]) into[x.fulltext].push([s.split('#')[0], (p['Has game id'] || [])[0]]);
  await loadPages(todo.flatMap(t => [...inBox[t], ...salvagedFrom[t]].slice(0, 40).map(x => x[0])));
  await loadItems(todo.flatMap(t => [...inBox[t], ...salvagedFrom[t]].slice(0, 40).flatMap(x => idsOf(x[0]))));
}

// ---------- resolving ----------
const handId = {}; for (const [n, p] of Object.entries(DATA.parts)) if (p.id && !handId[p.id]) handId[p.id] = n;
const node = {}, problems = [], softNotes = [];   // node[id] = { name, part }
// soft: a collection piece (and what only it needs). Hundreds of them, so where a legendary's own part would stop with
// "decide with a rule", the first plain offer is taken, and a piece without any source ends with the game's own description.
const soft = new Set();
const ask = (n, text) => (soft.has(n.id) ? softNotes : problems).push(text);
const lc = s => s.toLowerCase();
async function resolveLevel(list) {   // list: [id, title, isRoot]
  await loadItems(list.map(x => x[0]));
  // old collection pieces the API does not list: name and page from the wiki, by the game id
  const gone = list.map(x => x[0]).filter(i => !items[i]);
  for (const [s, p] of await wikiAsk('Has game id', gone, ['Has game id', 'Has canonical name', 'Has context', 'Has item rarity'])) for (const i of p['Has game id'] || []) if (gone.includes(+i) && !items[i] && !s.includes('#') && (p['Has context'] || [])[0] === 'Item')
    items[i] = { id: +i, name: (p['Has canonical name'] || [s])[0], rarity: (p['Has item rarity'] || ['Basic'])[0], type: 'Trophy', description: '', noapi: true, page: s };
  const work = [];
  for (const [id, t, root] of list) {
    const it = items[id]; if (!it) { problems.push(`no such item: ${id} ${t || ''}`); node[id] = { name: t || '#' + id, part: { id } }; continue; }
    const n = node[id] = { id, name: it.name, title: t ? title(t) : it.page || it.name, anchor: t, root, part: { id, ...(it.noapi ? { noapi: true } : {}) }, kids: [] };
    const rule = n.rule = RULES.items[id] || RULES.items[it.name] || (RULES.patterns.find(([re]) => re.test(it.rarity + ' ' + it.name)) || [])[1];
    if (rule && rule.page) n.title = rule.page;
    if (!root && handId[id]) { n.hand = true; n.key = handId[id]; continue; }
    if (!root && !rule && price[id]) { n.part.src = 'TP'; continue; }
    work.push(n);
  }
  await loadPages(work.map(n => n.title)); for (const n of work) n.title = page(n.title).title;
  await loadRecipes(work.map(n => n.id)); await loadOffers(work.map(n => n.title));
  const names = [];
  for (const n of work) {
    const raw = page(n.title).raw, va = variants(raw).find(v => +v.id === n.id);
    n.rec = wikiRecipes(raw, n.id); n.off = va && va.cost ? [{ vendor: RULES.variantVendor(n.name), where: '', out: 1, cost: costOf(va.cost) }] : offers[n.title];
    names.push(...n.rec.flatMap(r => [...r.ing.map(x => x[0]), ...(r.sheet ? [r.sheet] : [])]), ...n.off.flatMap(o => o.cost.map(c => c[0])), ...[...((n.rule || {}).in || []), ...((RULES.extra[n.name] || {}).in || [])].map(x => x[0]).filter(x => typeof x === 'string' && !/^ach:/.test(x)));
  }
  await loadPages(names); await loadItems([...new Set(names)].flatMap(idsOf));
  const leaf = [];
  for (const n of work) if (!choose(n)) leaf.push(n);
  // also for what a vendor sells or an achievement gives: the same item may be a map completion or event reward
  const check = work.filter(n => !leaf.includes(n) && !n.rule && (n.how === 'vendor' || n.how === 'ach'));
  await loadLeafFacts([...leaf, ...check].map(n => n.title));
  for (const n of leaf) { n.made = soft.has(n.id) ? madeOf(page(n.title).raw) : []; }
  await loadPages(leaf.flatMap(n => n.made.map(x => x[0]))); await loadItems(leaf.flatMap(n => n.made.flatMap(x => idsOf(x[0]))));
  for (const n of leaf) chooseLeaf(n);
  for (const n of work) if (RULES.extra[n.name]) { n.kids = (n.kids || []).concat(RULES.extra[n.name].in.map(x => typeof x[0] === 'number' || /^ach:/.test(x[0]) ? x : toNode(x))); n.part.src = RULES.extra[n.name].src + (n.part.src ? ' · ' + n.part.src : ''); delete n.part.end; delete n.part.auto; }
  for (const n of check) {
    const w = [...new Set(rewardedBy[n.title].map(x => x[0]))], g = giveAch[n.title].map(x => +x[1]).filter(i => ach[i] && n.how === 'vendor');
    if (w.length || g.length) ask(n, `also a reward, decide with a rule: ${n.name}: chosen ${n.how} (${n.part.src.slice(0, 90)} ${n.off.slice(0, 1).map(o => o.cost.map(c => c[1] + ' ' + c[0]).join(' + '))}) | rewarded by ${w.slice(0, 5).join(', ')}${w.length > 5 ? ' +' + (w.length - 5) : ''} | achievements ${g.map(i => i + ' ' + ach[i].name).slice(0, 4).join(', ')}`);
  }
}
// collection pieces: item bits as they are, skin bits through the item that unlocks the skin, minis through their item
const bits = {}, hint = {};   // hint: what the collection says about the piece
async function loadBits(ids) {
  const todo = ids.filter(a => !bits[a]); for (const a of todo) bits[a] = [];
  const B = todo.flatMap(a => (ach[a].bits || []).map((b, i) => ({ a, i, b })));
  const skins = Object.fromEntries((await apiIds('/v2/skins', [...new Set(B.filter(x => x.b.type === 'Skin').map(x => x.b.id))])).map(x => [x.id, x.name]));
  const minis = Object.fromEntries((await apiIds('/v2/minis', [...new Set(B.filter(x => x.b.type === 'Minipet').map(x => x.b.id))])).map(x => [x.id, x.item_id]));
  const itemOf = {}; for (const [s, p] of await wikiAsk('Has skin', [...new Set(Object.values(skins).flatMap(n => [n + ' (skin)', n]))], ['Has skin', 'Has game id'])) for (const x of p['Has skin'] || []) { const id = (p['Has game id'] || [])[0]; if (id && !s.includes('#')) (itemOf[x.fulltext.replace(/ \(skin\)$/, '')] = itemOf[x.fulltext.replace(/ \(skin\)$/, '')] || []).push([+id, s]); }
  for (const { a, i, b } of B) {
    if (b.type === 'Item') { bits[a].push([b.id, i, null]); if (b.text) hint[b.id] = strip(b.text); } else if (b.type === 'Minipet' && minis[b.id]) bits[a].push([minis[b.id], i, null]);
    else if (b.type === 'Skin') { const l = itemOf[skins[b.id]] || []; if (l[0]) bits[a].push([l[0][0], i, l[0][1]]); else softNotes.push(`skin without an item: ${skins[b.id]} (${ach[a].name})`); }
  }
}
const desc = it => strip((it.description || '').replace(/<br>/g, ' ')).replace(/\s+/g, ' ');
function rewardAch(id) { const l = (achOf[id] || []).filter(a => ach[a].flags.includes('Permanent')); return l.find(a => !ach[a].flags.includes('Repeatable')) || l[0]; }
function useRecipe(n, r, how) { n.kids = r.ing.map(toNode); if (r.out > 1) n.part.out = r.out; n.part.src = how; n.sheet = r.sheet; return true; }
function apiRecipe(id) {
  const r = recipes[recipeOf[id][0]]; if (!r) return null;
  return { r, kids: r.ingredients.map(g => [g.type === 'Currency' ? 'cur:' + (g.id ?? g.item_id) : alias(g.id ?? g.item_id), g.count]), craft: r.disciplines.map(d => [d, r.min_rating]), learned: r.flags.includes('LearnedFromItem') };
}
const offerTxt = o => `${o.vendor}${o.where ? ' (' + o.where + ')' : ''}`;
function useOffer(n, o) { n.how = 'vendor'; n.kids = o.cost.map(toNode); if (o.out > 1) n.part.out = o.out; n.part.src = 'Satıcı: ' + offerTxt(o) + (o.req ? ' · şart: ' + o.req.slice(0, 140) : ''); return true; }
const copyNote = n => n.off && n.off.length ? ` Ek kopya: ${offerTxt(n.off[0])}, ${n.off[0].cost.map(c => /^coins?$/i.test(c[0]) ? (c[1] / 10000) + ' altın' : /^gold$/i.test(c[0]) ? c[1] + ' altın' : c[1].toLocaleString('tr-TR') + ' ' + c[0]).join(' + ')}.` : '';
function useAch(n, a, via) { n.how = 'ach'; n.kids = [['ach:' + a, 1]]; n.part.src = (via ? via + ': ' : '') + `${ach[a].name} achievement'ının ödülü.` + copyNote(n); return true; }
function choose(n) {
  const R = n.rule;
  if (R) {
    if (R.tg) n.part.tg = true; if (R.free) n.part.free = R.free; if (R.alt) n.part.alt = R.alt; if (R.skins) n.part.skins = true;   // its ingredients are skins to unlock (tools/gen/skins.js)
    if (R.end) { n.part.end = R.end; n.part.src = R.src; return true; }
    if (R.in) { n.kids = R.in.map(x => typeof x[0] === 'number' || /^ach:/.test(x[0]) ? x : toNode(x)); n.part.src = R.src; if (R.out) n.part.out = R.out; return true; }
    if (R.vendor) { const fit = n.off.filter(o => R.vendor.test(o.vendor) && (!R.cost || o.cost.some(c => R.cost.test(c[0])))), o = fit.find(o => !o.req) || fit[0]; if (!o) { problems.push(`rule for ${n.name}: no such offer (${n.off.map(o => o.vendor).slice(0, 6).join(', ')})`); return true; } useOffer(n, o); if (R.src) n.part.src = R.src; return true; }
    if (R.ach) return useAch(n, R.ach);
    if (R.forge != null) { const f = n.rec.filter(r => r.forge && (!R.forge || r.ing.some(x => R.forge.test(x[0])))); if (!f.length) { problems.push(`rule for ${n.name}: no such forge recipe`); return true; } useRecipe(n, f[0], 'Mystic Forge' + (R.src ? ' · ' + R.src : '')); return true; }
  }
  const forge = n.rec.filter(r => r.forge);
  if (forge.length) { if (forge.length > 1 && new Set(forge.map(r => JSON.stringify(r.ing.map(toNode)))).size > 1) ask(n, `several forge recipes, pick one with a rule: ${n.name}: ${forge.map(r => r.ing.map(x => x[1] + ' ' + x[0]).join(' + ')).join('  |  ')}`); return useRecipe(n, forge[0], 'Mystic Forge'); }
  const a = apiRecipe(n.id);
  if (a) { n.kids = a.kids; if (a.r.output_item_count > 1) n.part.out = a.r.output_item_count; n.part.src = 'Craft: ' + a.r.disciplines.join('/') + ' ' + a.r.min_rating; n.craft = a.craft; if (a.learned) { n.rid = a.r.id; n.sheet = RULES.sheet[n.name] || (n.rec.find(r => r.sheet) || {}).sheet; if (!n.sheet) (n.note = n.note || []).push('recipe sheet unknown'); } return true; }
  const w = n.rec[0]; if (w) return useRecipe(n, w, 'Craft: ' + (w.disc || w.source) + (w.rating ? ' ' + w.rating : ''));
  const ac = rewardAch(n.id); if (ac) return useAch(n, ac);
  if (n.off.length) { const l = new Set(n.off.map(o => JSON.stringify(o.cost.map(toNode).sort()) + o.out)); if (l.size > 1) ask(n, `several prices, pick one with a rule: ${n.name}: ${[...new Set(n.off.map(o => o.vendor + ': ' + (o.out > 1 ? o.out + 'x = ' : '') + o.cost.map(c => c[1] + ' ' + c[0]).join(' + ')))].slice(0, 8).join('  |  ')}`); return useOffer(n, n.off[0]); }
  return false;
}
function madeOf(raw) {
  const a = (raw || '').match(/==\s*Acquisition\s*==([\s\S]*?)(?=\n==[^=]|$)/i), t = a ? a[1] : '';
  if (!/combin|following (?:items|star charts)|trade the following|^\W*trade \d|components and take them|Created by/i.test(t)) return [];
  return [...t.matchAll(/\{\{item icon\|([^|}]+)[^}]*\}\}(?:\s*\((\d+)\))?/gi)].map(m => [m[1].trim(), +(m[2] || (t.slice(0, m.index).match(/\b(\d+)\s*$/) || [])[1] || 1)]);
}
function chooseLeaf(n) {
  const g = giveAch[n.title].map(x => +x[1]).filter(i => ach[i]), s = salvagedFrom[n.title], b = inBox[n.title], w = [...new Set(rewardedBy[n.title].map(x => x[0]))];
  const maps = w.filter(x => x !== 'Map completion');
  if (w.includes('Map completion')) { n.part.end = 'reward'; n.part.src = `Harita tamamlama ödülü: ${maps.join(', ')}`; return; }
  if (g.length) return useAch(n, g[0]);
  if (s.length === 1) { n.kids = [toNode([s[0][0], 1])]; n.part.src = `${s[0][0]} salvage edilince çıkar`; return; }
  for (const [box] of b) for (const i of idsOf(box)) { const a = rewardAch(i); if (a) return useAch(n, a, box); }
  if (w.length) { n.part.end = 'reward'; n.part.src = `Ödül: ${maps.slice(0, 4).join(', ')}`; return; }
  if (n.made.length) { n.how = 'made'; n.kids = n.made.map(toNode); n.part.src = (hint[n.id] || 'Parçaları birleştirilir').slice(0, 220); return; }
  if (soft.has(n.id)) { n.part.end = 'drop'; n.part.auto = true;   // nothing found: the source is only the collection's hint (tools/completeness.js lists them)
    n.part.src = (hint[n.id] || desc(items[n.id])).slice(0, 220) || `Kaynak: wiki (${n.title})`; return; }
  problems.push(`no source: ${n.id} ${n.name} [${items[n.id].type}] ${desc(items[n.id]).slice(0, 160)} | boxes: ${b.map(x => x[0]).slice(0, 5).join(', ')}`);
}

(async () => {
  await loadStatic();
  // --- roots: every legendary the hand data does not have, and names DATA.parts mentions without defining
  const armory = await api('/v2/legendaryarmory?ids=all'), max = Object.fromEntries(armory.map(a => [a.id, a.max_count]));
  await loadItems(armory.map(a => a.id));
  let level = [];
  for (const a of armory) if (!handId[a.id] && !RULES.skip.includes(a.id)) level.push([a.id, null, true]);
  const books = Object.values(RULES.unlock); await loadPages([...RULES.extraRoots, ...books]); await loadItems([...RULES.extraRoots, ...books].flatMap(idsOf));
  for (const n of RULES.extraRoots) level.push([toNode([n, 1])[0], n, true]);
  const unlock = Object.fromEntries(Object.entries(RULES.unlock).map(([a, n]) => [a, toNode([n, 1])[0]]));
  const missing = [...new Set(Object.values(DATA.parts).flatMap(p => [...(p.in || []), ...(p.bitsExtra || [])].map(x => x[0])).filter(n => !DATA.parts[n]))].filter(n => !RULES.sets.some(s => s.root === n));
  await loadPages(missing); await loadItems(missing.flatMap(idsOf));
  for (const n of missing) { const [k] = toNode([n, 1]); if (typeof k !== 'number') { if (!k.startsWith('cur:')) problems.push('DATA.parts mentions an unknown name: ' + n); } else level.push([k, n, false]); }
  const achUsed = new Set(), seen = new Set(level.map(x => x[0]));
  const handAch = Object.entries(DATA.parts).filter(([, p]) => p.ach && ach[p.ach] && !/\(achievement\)$/.test(p.name || ''));   // their collection pieces are resolved here as well
  const sheets = {}, handSheet = {};
  // recipe sheets of the hand-written parts (learned once; the page reads the account's recipes)
  {
    const hand = Object.entries(DATA.parts).filter(([, p]) => p.id && p.in && !p.ach); await loadItems(hand.map(([, p]) => p.id)); await loadRecipes(hand.map(([, p]) => p.id)); await loadPages(hand.map(([n]) => n));
    const l = hand.filter(([, p]) => !price[p.id] && (recipes[recipeOf[p.id][0]] || { flags: [] }).flags.includes('LearnedFromItem')).map(([n, p]) => [n, p, RULES.sheet[n] || (wikiRecipes(page(n).raw, p.id).find(r => r.sheet) || {}).sheet]);
    await loadPages(l.map(x => x[2]).filter(Boolean)); await loadItems(l.flatMap(x => x[2] ? idsOf(x[2]) : []));
    for (const [n, p, sh] of l) { const k = sh && toNode([sh, 1])[0]; if (typeof k !== 'number') { problems.push(`recipe sheet of ${n} not found: ${sh}`); continue; } handSheet[n] = k; (sheets[k] = sheets[k] || []).push(recipeOf[p.id][0]); if (!seen.has(k)) { seen.add(k); level.push([k, sh, false]); } }
  }
  for (let depth = 0; level.length; depth++) {
    if (depth > 25) throw new Error('tree deeper than 25 levels');
    await resolveLevel(level); const next = [];
    const push = (k, t, isSoft) => { if (typeof k === 'number' && !seen.has(k)) { seen.add(k); if (isSoft) soft.add(k); next.push([k, t || null, false]); } };
    for (const [id] of level) {
      const n = node[id]; if (n.hand || !n.kids) continue;
      const src = new Map(); for (const r of n.rec || []) for (const x of r.ing) src.set(toNode(x)[0], x[0]); for (const o of n.off || []) for (const x of o.cost) src.set(toNode(x)[0], x[0]); for (const x of [...((n.rule || {}).in || []), ...((RULES.extra[n.name] || {}).in || []), ...(n.made || [])]) if (typeof x[0] === 'string' && !/^ach:/.test(x[0])) src.set(toNode(x)[0], x[0]);
      for (const [k] of n.kids) { if (String(k).startsWith('?')) ask(n, `unknown ingredient of ${n.name}: ${k.slice(1)}`); if (String(k).startsWith('ach:')) achUsed.add(+k.slice(4)); push(k, src.get(k), soft.has(id)); }
      if (n.sheet && n.rid) { await loadPages([n.sheet]); await loadItems(idsOf(n.sheet)); const [k] = toNode([n.sheet, 1]); if (typeof k === 'number') { sheets[k] = sheets[k] || []; sheets[k].push(n.rid); n.sheetId = k; push(k, n.sheet, soft.has(id)); } else (n.note = n.note || []).push('sheet page without id: ' + n.sheet); }
    }
    // what opens an achievement (a book from a vendor); an item that the same tree crafts anyway is not a cost
    for (const a of Object.values(RULES.needAch)) achUsed.add(a);
    for (const a of achUsed) { for (const b of RULES.after[a] || []) achUsed.add(b); if (unlock[a]) push(unlock[a], RULES.unlock[a]); }
    const withBits = [...new Set([...achUsed, ...handAch.map(([, p]) => p.ach)])];
    await loadBits(withBits); for (const a of withBits) for (const [i, , t] of bits[a]) push(i, t, true);
    console.log(`level ${depth}: ${level.length} items`); level = next;
  }

  for (const n of Object.values(node)) for (const [k, q] of n.kids || []) if (q > 1 && node[k] && node[k].how === 'ach') problems.push(`needed ${q}x but resolved as a one-time achievement reward: ${node[k].name} (for ${n.name})`);

  // --- names: the API name; a second item with the same name gets its rarity or class in brackets
  const used = new Map(Object.keys(DATA.parts).map(n => [n, 0]));
  const keyOf = id => { const n = node[id]; return n.key; };
  for (const n of Object.values(node).sort((a, b) => (b.root ? 1 : 0) - (a.root ? 1 : 0))) {
    if (n.key) continue; const it = items[n.id]; let k = n.name;
    if ((RULES.items[n.id] || {}).key) k = RULES.items[n.id].key;
    if (used.has(k)) k = `${n.name} (${lc(it ? it.rarity : 'item')})`;
    for (let i = 2; used.has(k) && soft.has(n.id); i++) k = `${n.name} (${i})`;   // several collection pieces with one name
    if (used.has(k)) problems.push(`two items would be called ${k} (${n.id})`); used.set(k, n.id); n.key = k;
  }
  const achKey = {};
  for (const a of new Set([...achUsed])) { const hand = Object.entries(DATA.parts).find(([, p]) => p.ach === a); let k = hand ? hand[0] : ach[a].name; if (!hand && used.has(k)) k += ' (achievement)'; achKey[a] = k; }
  const parts = {}, curPart = {};
  const ref = ([k, q]) => {
    if (typeof k === 'number') return [keyOf(k), q];
    if (k.startsWith('ach:')) return [achKey[k.slice(4)], q];
    if (k.startsWith('cur:')) { const id = +k.slice(4), hand = Object.entries(DATA.parts).find(([, p]) => p.cur === id); if (!hand) curPart[cur[id].name] = id; return [hand ? hand[0] : cur[id].name, q]; }
    return [k.slice(1), q];
  };
  for (const n of Object.values(node)) {
    if (n.hand) continue; const p = n.part, kids = (n.kids || []).map(ref), m = new Map(); for (const [k, q] of kids) m.set(k, (m.get(k) || 0) + q);
    if (m.size) p.in = [...m]; if (n.sheetId) p.in.push([keyOf(n.sheetId), 1]); if (n.craft && !price[n.id]) p.craft = n.craft;
    if (sheets[n.id]) { p.rid = sheets[n.id]; p.once = true; p.src = 'Tarif (bir kez öğrenilir). ' + (p.src || ''); }
    if (n.note && REPORT) console.log('note', n.name, n.note.join('; '));
    parts[n.key] = p;
  }
  for (const a of achUsed) if (!DATA.parts[achKey[a]]) {
    const A = ach[a], p = parts[achKey[a]] = { ach: a, src: RULES.achSrc[a] || strip(A.requirement || A.description || '') || A.name }, u = unlock[a], pre = RULES.after[a] || [];
    const kids = []; for (const b of pre) kids.push([achKey[b], 1]); if (u) { kids.push([keyOf(u), 1]); parts[keyOf(u)].start = a; parts[keyOf(u)].once = true; } if (kids.length) p.in = kids; const bl = bits[a].filter(([i]) => node[i]).map(([i, k]) => [keyOf(i), 1, k]); if (bl.length) p.bits = bl;
    if (bl.length < (ach[a].bits || []).filter(b => b.type !== 'Text').length) problems.push(`${ach[a].name}: ${(ach[a].bits || []).filter(b => b.type !== 'Text').length - bl.length} pieces without an item`);
  }
  for (const [n, id] of Object.entries(curPart)) parts[n] = { cur: id, src: RULES.curSrc[n] || strip(cur[id].description || 'Cüzdan') };
  for (const n of Object.keys(RULES.curSrc)) if (!parts[n] && REPORT) console.log('note: curSrc not used', n);

  // --- collection pieces of the hand-written achievements
  const handBits = {};
  for (const [name, p] of handAch) {
    const A = ach[p.ach], extra = new Set((p.bitsExtra || []).map(b => b[2])), l = bits[p.ach].filter(([i]) => node[i]).map(([i, k]) => [keyOf(i), 1, k]); if (l.length) handBits[name] = l;
    const have = new Set(l.map(b => b[2])), gone = (A.bits || []).map((b, i) => [b, i]).filter(([b, i]) => b.type !== 'Text' && !have.has(i) && !extra.has(i) && !(b.type === 'Skin' && RULES.masterySkins.includes(b.id))); if (gone.length) problems.push(`${A.name}: pieces without an item: ${gone.map(([b, i]) => `${i} ${b.type} ${b.id}`).join(', ')}`);
  }

  // --- sets
  const sets = {};
  for (const s of RULES.sets) {
    const list = armory.map(a => items[a.id]).filter(it => it && s.match(it)).map(it => ({ it, key: s.key(it), name: s.name(it), sec: s.sec ? s.sec(it) : undefined, order: s.order(it) }));
    list.sort((a, b) => a.order - b.order);
    sets[s.set] = list.map(x => ({ key: x.key, name: x.name, ...(x.sec ? { sec: x.sec } : {}), root: handId[x.it.id] || node[x.it.id].key, ...(max[x.it.id] > 1 ? { max: max[x.it.id] } : {}) }));
    if (new Set(sets[s.set].map(x => x.key)).size !== list.length) problems.push('duplicate keys in set ' + s.set);
  }
  // --- armor tiers: a vendor sells a tier only when the skin of the tier before it is unlocked for that slot
  for (const t of RULES.tiers) {
    const skin = (name, o) => { const k = name + ' (skin)'; if (!parts[k]) parts[k] = { once: true, ...o }; return [k, 1]; };
    for (const x of sets[t.set]) {
      const leg = node[armory.find(a => node[a.id] && node[a.id].key === x.root).id], asc = node[leg.kids[0][0]], slot = items[leg.id].details.type, name = leg.name, m = t.of.find(o => o.re.test(name)); if (!m) continue;
      const need = [], prev = m.prev(name), prevLeg = Object.values(node).find(n => n.root && n.name === prev);
      if (m.paid) { const base = prev.replace("Hero's ", ''); await loadPages([base]); await loadItems(idsOf(base)); const b = toNode([base, 1])[0]; if (typeof b !== 'number' || !items[b].default_skin) { problems.push('no first-tier skin: ' + base); continue; }
        const first = skin(base, { skin: items[b].default_skin, end: 'reward', src: m.firstSrc });
        need.push(m.paid === 'first' ? first : skin(prev, { skin: items[prevLeg.id].default_skin, in: [...m.paid(slot), first], src: m.src })); }
      else need.push(skin(prev, { skin: items[prevLeg.id].default_skin, in: [[node[prevLeg.kids[0][0]].key, 1]], src: m.src }));
      const p = parts[asc.key]; p.in = (p.in || []).concat(need.filter(x => !(p.in || []).some(y => y[0] === x[0]))); if (m.note) p.src += ' · şart: ' + m.note;
    }
  }
  saveCache();
  if (REPORT) for (const n of Object.values(node)) if (!n.hand && n.part.src !== 'TP') console.log(`${n.id} ${n.key} | ${n.part.src} | ${(n.part.in || []).map(x => x[1] + ' ' + x[0]).join(' + ') || n.part.end || ''}`);
  console.log(`parts ${Object.keys(parts).length}, achievements ${achUsed.size}, sets ${Object.entries(sets).map(([k, l]) => k + ' ' + l.length).join(', ')}, problems ${problems.length}`);
  if (REPORT) console.log([...new Set(softNotes)].map(x => 'soft: ' + x).join('\n'));
  if (problems.length) { console.log([...new Set(problems)].join('\n')); process.exitCode = 1; return; }
  const hs = Object.fromEntries(Object.entries(handSheet).map(([n, k]) => [n, keyOf(k)]));
  const line = ([k, v]) => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(v);
  writeBlock('legendaries', `// ---- Elle yazılmamış bütün legendary'lerin tam malzeme ağacı (otomatik: wiki + GW2 API; tools/gen/legendaries.js) ----
// Elle düzeltme burada yapılmaz: aynı adı DATA.parts'ta tanımla (o önce gelir) ya da tools/gen/legendaries.rules.js'e kural ekle.
const LEGENDARIES = {
  parts: {
${Object.entries(parts).sort((a, b) => a[0] < b[0] ? -1 : 1).map(line).join(',\n')}
  },
  sets: {
${Object.entries(sets).map(line).join(',\n')}
  },
  // elle yazılmış achievement'ların koleksiyon parçaları: [[parça, adet, bit sırası]]
  bits: {
${Object.entries(handBits).map(line).join(',\n')}
  },
  // elle yazılmış parçaların tarif kağıtları
  sheets: ${JSON.stringify(hs)}
};`);
})().catch(e => { saveCache(); console.error(e); process.exit(1); });
