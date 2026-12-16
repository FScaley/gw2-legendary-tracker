// "No material is missing": walks every target's tree and fails on a branch that stops before a real end.
// A leaf is an end only when it is (a) a wallet currency, (b) an achievement, (c) sold on the trading post,
// (d) marked end: "<kind>" in the data (checked by hand or by the generator: no recipe, no vendor).
// Also: every legendary in /v2/legendaryarmory must belong to a target. Exit code 1 when something is wrong.
const { loadData, api, apiIds } = require('./gen/lib');
const DATA = loadData();
const P = DATA.parts;
const IGNORE = new Set([95093]);   // "Legendary Equipment Unlocked!": a notice, not equipment
const FALLBACK = /kaynak derin|ayrıca:|elle bak/;
(async () => {
  const roots = DATA.targets.flatMap(t => t.set ? DATA.sets[t.set].items.map(i => [t, i.root]).concat((DATA.sets[t.set].once || []).map(n => [t, n])) : [[t, t.root]]);
  const bad = [], leaves = {};
  const walk = (n, path, seen) => {
    const p = P[n];
    if (!p) { bad.push(`MISSING PART ${path.concat(n).join(' > ')}`); return; }
    if (path.includes(n)) { bad.push(`CYCLE ${path.concat(n).join(' > ')}`); return; }
    if (seen.has(n)) return; seen.add(n);
    if (FALLBACK.test(p.src || '')) bad.push(`UNRESOLVED ${n}: ${p.src}`);
    const kids = [...(p.in || []), ...(p.bits || [])];
    if (path.length >= 18) bad.push(`TOO DEEP ${path.concat(n).join(' > ')}`);
    if (!kids.length) (leaves[n] = leaves[n] || new Set()).add(path[0] || n);
    for (const [c, q] of kids) { if (!(q > 0)) bad.push(`BAD COUNT ${n} -> ${c}: ${q}`); walk(c, path.concat(n), seen); }
  };
  for (const [, r] of roots) walk(r, [], new Set());
  const ids = Object.keys(leaves).filter(n => P[n].id && !P[n].end).map(n => P[n].id);
  const tp = new Set((await apiIds('/v2/commerce/prices', [...new Set(ids)])).map(x => x.id));
  for (const [n, from] of Object.entries(leaves)) {
    const p = P[n];
    if (p.cur || p.ach || p.end || (p.id && tp.has(p.id))) continue;
    bad.push(`LEAF ${n} (${p.id || 'no id'}) <- ${[...from].slice(0, 3).join(', ')} :: ${(p.src || '').slice(0, 130)}`);
  }
  const covered = new Set(roots.flatMap(([, r]) => P[r] ? [P[r].id, ...(P[r].alt || [])] : []));
  const arm = (await api('/v2/legendaryarmory')).filter(i => !covered.has(i) && !IGNORE.has(i));
  if (arm.length) { const it = await apiIds('/v2/items', arm); for (const i of arm) bad.push(`NOT COVERED ${i} ${(it.find(x => x.id === i) || {}).name}`); }
  // collection pieces whose only source is the game's hint: a hint that names something to make or buy is a missing material
  const auto = [...Object.keys(leaves)].filter(n => P[n].auto), made = /\b(craft|combin|purchas|buy|bought|recipe|trade|(bring|give|deliver|feed)\w* (an?|\d+) )/i;
  for (const n of auto) if (made.test(P[n].src)) bad.push(`HINT NAMES MATERIALS ${n}: ${P[n].src}`);
  if (process.argv.includes('--hints')) console.log(auto.map(n => `hint only: ${n}: ${P[n].src}`).join('\n'));
  bad.sort(); console.log(bad.join('\n'));
  console.log(`targets ${DATA.targets.length}, legendaries ${roots.length}, leaves ${Object.keys(leaves).length} (${auto.length} known only by the game's hint), problems ${bad.length}`);
  if (bad.length) process.exitCode = 1;
})();
