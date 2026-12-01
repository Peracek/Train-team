/* Test bot for Train Team - Two Builders. Loaded only with two-builders.html?bot
   TT.runBot(n)  - plays level n at full speed, returns the result
   TT.runAll()   - plays every level
   TT.botOn(n)   - bot plays in real time (for watching); TT.botOff() stops it
   Builder 1 is greedy: it always works on the first blocked tile ahead of the train,
   walks without running and ignores crates and switches.
   Builder 2 only helps where two are needed: it smashes big rocks together with builder 1
   and stands on the button when the train or builder 1 needs a drawbridge. */
(function () {
  const TT = window.TT;
  const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let flip = false, tick = 0;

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
  function bfs(who, goal) {
    const start = TT.T(Math.floor(who.x), Math.floor(who.y)), prev = new Map([[start, null]]), q = [start];
    for (let k = 0; k < 3; k++) {             // the train is in the way too
      const p = TT.carPos(k);
      for (const [ox, oy] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) { const c = TT.T(Math.floor(p.x + ox), Math.floor(p.y + oy)); if (c && c !== start) prev.set(c, null); }
    }
    for (let i = 0; i < q.length; i++) {
      const t = q[i];
      if (goal(t)) { const p = []; let c = t; while (c) { p.unshift(c); c = prev.get(c); } return p; }
      for (const [dx, dy] of D4) { const n = TT.T(t.x + dx, t.y + dy); if (n && !prev.has(n) && !TT.solidFor(who, n)) { prev.set(n, t); q.push(n); } }
    }
    return null;
  }
  const adjTo = (t, pred) => D4.map(([dx, dy]) => TT.T(t.x + dx, t.y + dy)).find(n => n && pred(n));
  function steer(w, K, out, ax, ay) { const dx = ax - w.x, dy = ay - w.y, d = Math.hypot(dx, dy); if (d > .05) { out[K + 'x'] = dx / d; out[K + 'y'] = dy / d; } }
  // walk next to (or onto) a tile matching pred; press A once the A button would do `want`
  function go(w, K, out, pred, want) {
    const liveSwitch = q => q.jopts && !q.locked && !q.passed;   // A on a switch would flip it instead
    const path = bfs(w, q => !liveSwitch(q) && (!!adjTo(q, pred) || pred(q)));
    if (!path) return false;
    if (path.length > 1) steer(w, K, out, path[1].x + .5, path[1].y + .5);
    else {
      const tg = adjTo(path[0], pred) || path[0]; steer(w, K, out, tg.x + .5, tg.y + .5);
      const p = TT.plan(w); if (want && p && p.k === want) out[K + 'Act'] = want === 'hit' ? tick % 8 < 4 : flip;   // smashing at a human 7 taps a second
    }
    return true;
  }
  function stepOff(w, K, out) {
    const path = bfs(w, q => !q.track);
    if (path && path.length > 1) steer(w, K, out, path[1].x + .5, path[1].y + .5);
  }

  // fetch coal and feed the engine; returns false when there is no way to do it
  function coalJob(w, K, out) {
    if (w.carry === 'coal') {
      const e = TT.carPos(0), lt = TT.T(Math.floor(e.x), Math.floor(e.y)), p = TT.plan(w);
      if (p && p.k === 'fuel') { out[K + 'Act'] = flip; return true; }
      return go(w, K, out, n => n === lt, null);
    }
    if (w.carry) { out[K + 'Drop'] = flip; return true; }
    return go(w, K, out, n => n.pile === 'coal', 'take');
  }

  // passengers: how many animals get home if the train goes prev -> t and takes the best switches from there
  function homes(t, prev, riders) {
    let got = 0;
    for (let k = 0; k < 600; k++) {
      if (t.pick != null && !t.served) riders |= 1 << t.pick;
      if (t.home != null && !t.served && (riders >> t.home & 1)) { got++; riders &= ~(1 << t.home); }
      const o = TT.fwd(t, prev); if (!o.length) break;
      if (o.length > 1) return got + Math.max(...o.map(n => homes(n, t, riders)));
      prev = t; t = o[0];
    }
    return got;
  }
  function switchJob(L, out) {                // flip the next switch when another way brings more animals home
    const j = TT.nextJunction(); if (!j) return;
    const riders = L.train.riders.reduce((m, a) => m | 1 << a, 0), sc = j.opts.map(n => homes(n, j.tile, riders));
    const cur = (L.sel.get(j.tile) || 0) % j.opts.length;
    if (sc[cur] < Math.max(...sc)) out.w0Tog = flip;
  }

  function think() {
    const L = TT.L, w = L.ws[0], h = L.ws[1];
    const out = { w0x: 0, w0y: 0, w0Act: false, w0Drop: false, w0Run: false, w0Tog: false, w1x: 0, w1y: 0, w1Act: false, w1Drop: false, w1Run: false, w1Tog: false };
    const cowAt = t => L.cows.some(c => Math.floor(c.x) === t.x && Math.floor(c.y) === t.y);
    flip = !flip; tick++;
    if (L.pax.length) switchJob(L, out);
    // unicorns first: each builder without one walks to a free unicorn and hops on
    const free = L.unis.filter(u => !u.rider);
    if (free.length) {
      let k = 0, busy = false;
      for (const [b, K] of [[w, 'w0'], [h, 'w1']]) if (!b.uni && free[k]) { const u = free[k++], ut = TT.T(Math.floor(u.x), Math.floor(u.y)); if (go(b, K, out, n => n === ut, 'ride')) busy = true; }
      if (busy) return out;
    }
    const up = upcoming(L), tasks = up.filter(t => !t.rail || t.obst || t.snow > .05 || t.fire || cowAt(t)), t = tasks[0];
    // a two-button bridge is next and nothing else is in the way: both go and stand on a button
    const isTask = q => !q.rail || q.obst || q.snow > .05 || q.fire || cowAt(q);
    const ti = up.slice(0, 5).findIndex(q => q.twin);
    if (ti >= 0 && !up.slice(0, ti).some(isTask) && !(L.def.coal && L.train.fuel <= .02) && L.plates2.length === 2) {
      const stand = (b, K, q) => { const path = bfs(b, n => n === q); if (!path) return false; const c = path[Math.min(1, path.length - 1)]; steer(b, K, out, c.x + .5, c.y + .5); return true; };
      const [a, c] = L.plates2;
      if (!(stand(w, 'w0', a) && stand(h, 'w1', c))) { out.w0x = out.w0y = out.w1x = out.w1y = 0; stand(w, 'w0', c); stand(h, 'w1', a); }
      return out;
    }
    // builder 1
    let blocked = false;
    const coal = !!L.def.coal, fuel = L.train.fuel;
    if (coal && (fuel <= .02 || w.carry === 'coal')) blocked = !coalJob(w, 'w0', out);   // the train is out of coal: that comes first
    else if (!t) stepOff(w, 'w0', out);
    else {
      const need = t.obst ? 'hit' : t.fire ? 'water' : !t.rail ? (t.base === 'water' ? 'plank' : 'rail') : 'cow';
      const wantN = Math.min(2, tasks.slice(0, 3).filter(q => !q.obst && !q.rail && q.base !== 'water').length);
      const p = TT.plan(w);
      if (need === 'hit' || need === 'cow') blocked = !go(w, 'w0', out, n => n === t, 'hit');
      else if (w.carry === need) {
        if (need === 'rail' && w.n < wantN && p && p.k === 'take') out.w0Act = flip;
        else blocked = !go(w, 'w0', out, n => n === t, need === 'water' ? 'douse' : need);
      } else if (w.carry) out.w0Drop = flip;
      else blocked = !go(w, 'w0', out, n => n.pile === need, 'take');
    }
    if (blocked) TT.botStuck = (TT.botStuck || 0) + 1;
    // builder 2
    const giant = t && t.obst === 'giant';
    const drawSoon = L.train.why === 'draw' || up.slice(0, 5).some(q => q.draw);
    if (coal && (fuel <= .2 || h.carry === 'coal') && coalJob(h, 'w1', out)) { /* feeding the engine */ }
    else if (drawSoon || blocked) {
      const path = bfs(h, q => q.plate);
      if (path) { const c = path[Math.min(1, path.length - 1)]; steer(h, 'w1', out, c.x + .5, c.y + .5); }
    } else if (giant) go(h, 'w1', out, n => n === t, 'hit');
    else if (coal && fuel < .55 && coalJob(h, 'w1', out)) { /* topping up */ }
    else stepOff(h, 'w1', out);
    return out;
  }

  TT.think = think; TT.upcoming = () => upcoming(TT.L);
  TT.botOn = n => { TT.bot = think; if (n !== undefined) TT.startLevel(n); };
  TT.botOff = () => { TT.bot = null; };
  TT.runBot = n => {
    TT.hold = true; TT.mute = true; TT.bot = think; TT.botStuck = 0; TT.startLevel(n);
    let t = 0; while (TT.scene === 'play' && t < 900) { TT.update(1 / 60); t += 1 / 60; }
    const L = TT.L, r = { level: n + 1, done: TT.scene === 'done', stars: TT.result && TT.result.stars, home: L.pax.filter(a => a.state === 2).length + '/' + L.pax.length, time: +L.time.toFixed(1), wait: +L.wait.toFixed(1), stuck: TT.botStuck, s: +L.train.s.toFixed(1), why: L.train.why };
    TT.bot = null; TT.hold = false; TT.mute = false; return r;
  };
  TT.runAll = () => TT.LEVELS.map((_, i) => TT.runBot(i));
})();
