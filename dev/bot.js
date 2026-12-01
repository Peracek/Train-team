/* Test bot for Train Team. Loaded only with index.html?bot
   TT.runBot(n)  - plays level n at full speed, returns the result
   TT.runAll()   - plays every level
   TT.botOn()    - bot plays in real time (for watching); TT.botOff() stops it
   The driver holds "go" and honks half a second after a cow blocks the train.
   The builder is greedy: it always works on the first blocked tile ahead of the train,
   walks without running, and ignores crates. */
(function () {
  const TT = window.TT;
  const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let flip = false, honkT = 0;

  function upcoming(L) {
    const tr = L.train, list = [];
    for (let i = Math.floor(tr.s) + 1; i < tr.route.length; i++) list.push(tr.route[i]);
    let last = tr.route[tr.route.length - 1], prev = tr.route[tr.route.length - 2];
    for (let k = 0; k < 400; k++) {
      const o = TT.fwd(last, prev); if (!o.length) break;
      const n = o.length > 1 ? o[(L.sel.get(last) || 0) % o.length] : o[0];
      list.push(n); prev = last; last = n;
    }
    return list;
  }
  function bfs(sx, sy, goal) {
    const start = TT.T(sx, sy), prev = new Map([[start, null]]), q = [start];
    for (let k = 0; k < 3; k++) {             // the train is in the way too
      const p = TT.carPos(k);
      for (const [ox, oy] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) { const c = TT.T(Math.floor(p.x + ox), Math.floor(p.y + oy)); if (c && c !== start) prev.set(c, null); }
    }
    for (let i = 0; i < q.length; i++) {
      const t = q[i];
      if (goal(t)) { const p = []; let c = t; while (c) { p.unshift(c); c = prev.get(c); } return p; }
      for (const [dx, dy] of D4) { const n = TT.T(t.x + dx, t.y + dy); if (n && !prev.has(n) && !TT.isSolid(n)) { prev.set(n, t); q.push(n); } }
    }
    return null;
  }
  const adjTo = (t, pred) => D4.map(([dx, dy]) => TT.T(t.x + dx, t.y + dy)).find(n => n && pred(n));

  function think() {
    const L = TT.L, w = L.w, out = { dGo: true, dHonk: false, dx: 0, dy: 0, wx: 0, wy: 0, wAct: false, wDrop: false, wRun: false, wTog: false };
    if (L.train.why === 'cow') { honkT += 1 / 60; if (honkT > .5) { out.dHonk = true; honkT = 0; } } else honkT = 0;
    flip = !flip;
    const tasks = upcoming(L).filter(t => !t.rail || t.obst);
    if (!tasks.length) {                      // nothing left to do: get off the track
      const path = bfs(Math.floor(w.x), Math.floor(w.y), q => !q.track);
      if (path && path.length > 1) { const dx = path[1].x + .5 - w.x, dy = path[1].y + .5 - w.y, d = Math.hypot(dx, dy); out.wx = dx / d; out.wy = dy / d; }
      return out;
    }
    const t = tasks[0], need = t.obst ? 'hit' : (t.base === 'water' ? 'plank' : 'rail');
    const wantN = Math.min(2, tasks.slice(0, 3).filter(q => !q.obst && !q.rail && q.base !== 'water').length);
    const p = TT.plan();
    let pred, want;
    if (need === 'hit') { pred = n => n === t; want = 'hit'; }
    else if (w.carry === need) {
      if (need === 'rail' && w.n < wantN && p && p.k === 'take') { out.wAct = flip; return out; }
      pred = n => n === t; want = need;
    } else {
      if (w.carry) { out.wDrop = flip; return out; }
      pred = n => n.pile === need; want = 'take';
    }
    const path = bfs(Math.floor(w.x), Math.floor(w.y), q => !!adjTo(q, pred) || pred(q));
    if (!path) { TT.botStuck = (TT.botStuck || 0) + 1; return out; }
    let ax, ay;
    if (path.length > 1) { ax = path[1].x + .5; ay = path[1].y + .5; }
    else { const tg = adjTo(path[0], pred) || path[0]; ax = tg.x + .5; ay = tg.y + .5; if (p && p.k === want) out.wAct = flip; }
    const dx = ax - w.x, dy = ay - w.y, d = Math.hypot(dx, dy);
    if (d > .05) { out.wx = dx / d; out.wy = dy / d; }
    return out;
  }

  TT.think = think; TT.upcoming = () => upcoming(TT.L);
  TT.botOn =n => { TT.bot = think; if (n !== undefined) TT.startLevel(n); };
  TT.botOff = () => { TT.bot = null; };
  TT.runBot = n => {
    TT.hold = true; TT.mute = true; TT.bot = think; TT.botStuck = 0; TT.startLevel(n);
    let t = 0; while (TT.scene === 'play' && t < 900) { TT.update(1 / 60); t += 1 / 60; }
    const L = TT.L, r = { level: n + 1, done: TT.scene === 'done', time: +L.time.toFixed(1), wait: +L.wait.toFixed(1), stuck: TT.botStuck, s: +L.train.s.toFixed(1), why: L.train.why };
    TT.bot = null; TT.hold = false; TT.mute = false; return r;
  };
  TT.runAll = () => TT.LEVELS.map((_, i) => TT.runBot(i));
})();
