// DEAD HOURS — after the match: what you did, which of your records fell, and the three things you are closest to.
//   SS.Almost.start(g)   remembers how things stood when the match began (js/game.js)
//   SS.Almost.end(g)     what the results screen gets: { recs, near }
//   SS.Almost.html(r)    the screen itself (js/main.js showResult)
// In the save: SS.Save.data.rec = { kills, heads, points } (the best of one match), next to best (waves per map) and mbest (per mode)
(function (SS) {
  'use strict';
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const rec = () => { const s = SS.Save.data; return s.rec && typeof s.rec === 'object' ? s.rec : (s.rec = {}); };
  const TIER = ['Easy contract', 'Medium contract', 'Hard contract'];

  // everything that is on its way, with how far along it is (0..1)
  function all(g, wide) { // wide: also what you have not started, and weapons you did not use this time
    const s = SS.Save.data, P = SS.Prog, D = P.data(), L = [];
    if (SS.Prestige && SS.Prestige.can()) L.push({ kind: 'rank', k: 0.999, icon: P.emblem(1, D.circle + 1, 46), title: `Prestige ${SS.Prestige.ROMAN[SS.Prestige.level() + 1]}`, sub: `${SS.Prestige.item(SS.Prestige.REWARDS[SS.Prestige.level() + 1]).name} and a black and gold name`, left: 'waiting for you', go: 'contracts' });
    if (D.rank < P.MAX_RANK) L.push({ kind: 'rank', k: D.xp / P.need(D.rank), icon: P.emblem(D.rank + 1, D.circle, 46), title: P.rankName(D.rank + 1), sub: `Rank ${D.rank + 1} · +${fmt(P.rankCoins(D.rank + 1, D.circle))} ¢${P.rankKeys(D.rank + 1) ? ' and a chest key' : ''}`, left: `${fmt(P.need(D.rank) - D.xp)} XP to go`, go: 'contracts' });
    const con = (c, week) => { const max = P.isMax(c), d = c.goal - c.n; if (!c.done && (wide || c.n > 0)) L.push({ kind: week ? 'week' : 'con', k: (c.n / c.goal) * (max ? 0.9 : 1), icon: P.seal(week ? 3 : c.tier, 46), title: P.conText(c), sub: week ? 'Contract of the week' : TIER[c.tier], left: max ? `best so far ${fmt(c.n)} of ${fmt(c.goal)}` : `${fmt(d)} to go`, go: 'contracts' }); };
    D.daily.forEach((c) => con(c, false)); if (D.weekly) con(D.weekly, true);
    if (SS.Mastery) L.push(...SS.Mastery.near(wide ? Object.assign({ pistol: 1 }, s.mast) : g && g.mastK)); if (SS.Book) L.push(...SS.Book.near()); if (SS.Nightly) L.push(...SS.Nightly.near());
    const m = SS.MAPS.filter((x) => x.unlock > (s.bestWave || 0)).sort((a, b) => a.unlock - b.unlock)[0]; if (m) L.push({ kind: 'map', k: ((s.bestWave || 0) / m.unlock) * 0.95, icon: `<i class="so-map" style="background-image:url(${(SS.Sky && SS.Sky.card(m.id)) || ''})"></i>`, title: m.name, sub: 'A new map', left: `reach wave ${m.unlock} (best ${s.bestWave || 0})`, go: 'play' });
    const pr = SS.SKIN_PRICE || 1000; if (s.coins < pr) L.push({ kind: 'chest', k: s.coins / pr, icon: '<i class="so-ch"></i>', title: 'A chest', sub: 'Holds a weapon skin you do not have', left: `${fmt(pr - s.coins)} ¢ to go`, go: 'shop' });
    return L.filter((x) => x.k < 1 && (wide || x.k > 0));
  }
  // the three nearest, each of a different sort
  function nearest(g) {
    const L = all(g).sort((a, b) => b.k - a.k), out = [], seen = new Set(), grp = { page: 'book', week: 'con' };
    for (const x of L) { const k = grp[x.kind] || x.kind; if (seen.has(k)) continue; seen.add(k); out.push(x); if (out.length === 3) return out; } const T = new Set(out.map((x) => x.title)); for (const x of L.concat(all(g, true).sort((a, b) => b.k - a.k))) if (!T.has(x.title) && out.length < 3) { T.add(x.title); out.push(x); } return out;
  }

  SS.Almost = {
    all, nearest,
    start(g) {
      const s = SS.Save.data, R = rec(), mb = s.mbest && s.mbest[g.mode.id]; g.was = { map: s.best[g.map.id] || 0, mode: mb ? mb.n : 0, kills: R.kills || 0, heads: R.heads || 0, points: R.points || 0, chain: SS.Chain ? SS.Chain.best() : 0 };
    },
    end(g) {
      const w = g.was; if (g.mode.unranked) return { recs: {}, near: nearest(g), camos: [], got: [], modeId: g.mode.id, mapId: g.map.id, rules: g.mode.rules, free: true }; if (!w) return null; const R = rec(), top = g.ch ? g.ch.top : 0, out = {};
      if (g.mode.road) return { recs: {}, chain: top, near: nearest(g), camos: (g.unl || []).slice(), got: (g.got || []).slice(), modeId: g.mode.id, mapId: g.map.id }; // (a stop on the way is not a match: no records)
      const cmp = (id, now, old) => { if (now > old && now > 0) out[id] = old; }; // (a record: what it was before)
      if (g.mode.id === 'classic') cmp('wave', g.wave, w.map); else cmp('wave', g.wave, w.mode);
      cmp('kills', g.kills, w.kills); cmp('heads', g.headshots, w.heads); cmp('points', g.points, w.points); cmp('chain', top, w.chain);
      R.kills = Math.max(R.kills || 0, g.kills); R.heads = Math.max(R.heads || 0, g.headshots); R.points = Math.max(R.points || 0, g.points); SS.Save.save();
      return { recs: out, chain: top, near: nearest(g), camos: (g.unl || []).slice(), got: (g.got || []).slice(), modeId: g.mode.id, mapId: g.map.id };
    },
    html(r) {
      const A = r.almost || { recs: {}, near: [], camos: [], got: [] }, R = A.recs, N = r.night, art = SS.Sky && A.mapId && SS.Sky.card(A.mapId, 2);
      const st = (id) => (R[id] > 0 ? `<em class="rs-new">New record<i>was ${fmt(R[id])}</i></em>` : ''), any = Object.keys(R).some((k) => R[k] > 0);
      const row = (id, name, v) => `<div class="${R[id] === undefined ? '' : 'rec'}"><span>${name}</span><b>${v}</b>${st(id)}</div>`;
      const got = [...r.unlocked.map((n) => `<li><b>${esc(n)}</b> is open: a new map</li>`), ...A.camos.map((id) => { const k = SS.WSKIN[id]; return k ? `<li><img src="${SS.Skins.icon(id)}" alt=""><b>${k.name}</b> for the ${SS.WEAPONS[k.mastery].name}</li>` : ''; }), ...A.got.map((n) => `<li><b>${esc(n)}</b> is in your Wardrobe</li>`)];
      return `<div class="rs-art" style="background-image:url(${art || ''})"></div><header class="rs-h"><div class="rt">${r.won ? esc(r.won[0]) : r.lost ? esc(r.lost[0].charAt(0) + r.lost[0].slice(1).toLowerCase()) : r.coop ? 'Squad wiped' : 'You died'}</div><div class="rs">${esc(r.map)}${r.coop ? ' · online' : ''}${any ? ' · <b>a record fell</b>' : ''}</div></header>
        <div class="rs-l"><div class="rs-big"><span>${r.row ? esc(r.row[0]) : 'Wave'}</span><b class="${r.row && String(r.row[1]).length > 4 ? 'long' : ''}">${r.row ? esc(r.row[1]) : r.wave}</b>${st('wave')}</div>
          <div class="rs-rows">${r.rows ? r.rows.map(([n, v]) => row('', n, fmt(v))).join('') : `${row('kills', 'Kills', fmt(r.kills))}${row('heads', 'Headshots', fmt(r.headshots))}${row('points', 'Points', fmt(r.points))}`}${A.chain > 1 ? row('chain', 'Longest chain', fmt(A.chain)) : ''}
          ${A.free && !r.coins ? `<div class="tot free"><span>${A.rules ? `These rules: <b>${esc(A.rules)}</b>` : 'This one does not count'}</span></div>` : ''}<div class="tot${A.free && !r.coins ? ' hidden' : ''}"><span>Coins${r.won && !A.free ? `, ${fmt(r.prize)} for winning` : ''}${r.tonight ? ", tonight's mode" : ''}</span><b>+${fmt(r.coins)} ¢</b></div></div>
          ${N ? `<div class="rs-night">${SS.Nightly.medal(N.s, 54)}<p><b>${N.best ? (N.old.w ? 'Your best run tonight' : 'Your first run tonight') : `Your best tonight is wave ${N.w}`}</b>${N.next ? `Wave ${N.next.wave} is the ${N.next.name.toLowerCase()} seal.` : 'You have the gold seal. Tomorrow there is another one.'}</p></div>` : ''}
          ${r.board ? '<div class="rs-bd" id="rsBoard"></div>' : ''}
          ${r.way ? `<div class="pacts-res way-res"><span>The way out</span><b>${esc(r.way.name)}</b><span>Endings</span><b>${r.way.n} of ${r.way.of}</b></div>` : ''}
          ${r.pacts ? `<div class="pacts-res"><span>Pacts signed</span><b>${r.pacts.length ? r.pacts.join('') : 'None'}</b><span>Best combo</span><b>${r.combo} kills</b></div>` : ''}
          ${got.length ? `<ul class="rs-got">${got.join('')}</ul>` : ''}</div>
        <div class="rs-r"><h4>So close</h4><div class="rs-near">${A.near.map((n, i) => `<button class="so ${n.kind}" data-so="${n.go}" data-arg="${n.arg || ''}" style="--d:${i}"><span class="so-i">${n.icon}</span><span class="so-t"><b>${n.title}</b><small>${n.sub}</small><i class="so-b"><s data-k="${(n.k * 100).toFixed(1)}"></s></i></span><em>${n.left}</em></button>`).join('')}</div>
          ${SS.Prog && r.prog ? SS.Prog.resultHTML(r.prog) : ''}</div>
        <footer class="rs-f"><button class="btn go" id="resAgain"></button><button class="btn" id="resOk">Back to the menu</button><p id="resHint"></p></footer>`;
    },
  };
})(window.SS);
