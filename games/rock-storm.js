registerGame({
  id: 'rock-storm',
  title: 'ROCK STORM',
  color: '#5a6aa0',
  blurb: "Guida la navicella e distruggi gli asteroidi prima che ti colpiscano.",
  inputs: ['TOCCO DIRETTO', 'D-PAD', 'VIBRAZIONE'],
  size: [360, 640],
  bg: '#05070f',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    const W = cv.width, H = cv.height;
    const TAU = Math.PI * 2;
    const SIZES = [{ r: 12, pts: 100 }, { r: 22, pts: 50 }, { r: 38, pts: 20 }];

    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, lives = 3, wave = 1, time = 0, msg = '', msgT = 0, respawnT = 0, deadT = 0, cd = 0;
    let ship, bullets = [], rocks = [], touch = null, dust = [];

    const blob = (r) => {
      const n = 10, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 0.72 + Math.random() * 0.4; pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); }
      return pts;
    };
    const makeRock = (x, y, size, vx, vy) => {
      const a = Math.random() * TAU, s = (24 + Math.random() * 38 + wave * 3) * (size === 2 ? 0.8 : size === 1 ? 1.25 : 1.8) * Math.min(1, 0.82 + (wave - 1) * 0.06);
      return { x, y, size, vx: vx !== undefined ? vx : Math.cos(a) * s, vy: vy !== undefined ? vy : Math.sin(a) * s, a: 0, w: (Math.random() - 0.5) * 1.6, pts: blob(SIZES[size].r) };
    };
    const spawnWave = () => {
      rocks = [];
      for (let i = 0; i < Math.min(11, 3 + wave - (wave <= 2 ? 1 : 0)); i++) {
        let x, y; do { x = Math.random() * W; y = Math.random() * H; } while (Math.hypot(x - W / 2, y - H / 2) < 140);
        rocks.push(makeRock(x, y, 2));
      }
    };
    const newShip = () => ({ x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, inv: 2 });
    const saved = () => api.store.get('stage', 1);
    const newGame = (from = 1) => { score = 0; lives = 3; wave = from; bullets = []; blasts = []; dust = []; api.fx.clear(); ship = newShip(); spawnWave(); state = 'play'; };
    const flash = s => { msg = s; msgT = 1.3; };
    const burst = (x, y, c, n) => api.fx.burst(x, y, { n, color: [c, '#6e6c78'], speed: 150, life: 1, size: 3, drag: 0 });
    const shoot = () => {
      if (state !== 'play' || deadT > 0 || cd > 0 || bullets.length >= 5) return;
      cd = 0.16; bullets.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: ship.vx + Math.cos(ship.a) * 440, vy: ship.vy + Math.sin(ship.a) * 440, t: 0.95 });
      api.beep(900, 0.03, 'square', 0.025);
    };
    const hyper = () => {
      if (state !== 'play' || deadT > 0) return;
      ship.x = 30 + Math.random() * (W - 60); ship.y = 80 + Math.random() * (H - 160); ship.vx = ship.vy = 0; ship.inv = 0.8;
      api.haptic(15); api.beep(300, 0.15, 'sine', 0.05);
      if (Math.random() < 0.12) hit();
    };
    const hit = () => {
      if (deadT > 0) return;
      lives--; deadT = 1.4; api.haptic(50); api.beep(110, 0.5, 'sawtooth', 0.07);
      burst(ship.x, ship.y, '#25c4f0', 18); blast(ship.x, ship.y, '#4ab8ff', 50); blast(ship.x, ship.y, '#ff7a2e', 34); api.fx.shake(7, 0.45); api.fx.flash('#e5413b', 0.25, 0.4);
    };
    const wrap = o => { if (o.x < -40) o.x += W + 80; if (o.x > W + 40) o.x -= W + 80; if (o.y < -40) o.y += H + 80; if (o.y > H + 40) o.y -= H + 80; };

    const update = dt => {
      time += dt; blasts.forEach(b => { b.t += dt; }); blasts = blasts.filter(b => b.t < b.life); dust.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.t += dt; }); dust = dust.filter(p => p.t < p.life); msgT = Math.max(0, msgT - dt); cd = Math.max(0, cd - dt);
      if (state !== 'play') return;
      for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.w * dt; wrap(r); }

      if (deadT > 0) {
        deadT -= dt;
        if (deadT <= 0) {
          if (lives <= 0) { state = 'over'; if (score > hi) { hi = score; api.store.set('hi', hi); } return; }
          if (rocks.every(r => Math.hypot(r.x - W / 2, r.y - H / 2) > 110)) ship = newShip(); else deadT = 0.2;
        }
      } else {
        ship.inv = Math.max(0, ship.inv - dt);
        const rot = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        let thrust = !!(held.up || held.b);
        ship.a += rot * 3.6 * dt;
        if (touch) {
          const dx = touch.x - ship.x, dy = touch.y - ship.y, d = Math.hypot(dx, dy);
          if (d > 14) {
            let diff = Math.atan2(dy, dx) - ship.a; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            ship.a += Math.max(-6 * dt, Math.min(6 * dt, diff));
            if (d > 46 && Math.abs(diff) < 1.1) thrust = true;
          }
        }
        if (thrust) { ship.vx += Math.cos(ship.a) * 260 * dt; ship.vy += Math.sin(ship.a) * 260 * dt; }
        const damp = Math.exp(-0.45 * dt); ship.vx *= damp; ship.vy *= damp;
        const sp = Math.hypot(ship.vx, ship.vy); if (sp > 320) { ship.vx *= 320 / sp; ship.vy *= 320 / sp; }
        ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);
        if (held.a) shoot();
      }

      for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; wrap(b); }
      bullets = bullets.filter(b => b.t > 0);

      // colpi contro asteroidi
      const added = [];
      for (const b of bullets) {
        for (const r of rocks) {
          if (r.dead) continue;
          if (Math.hypot(b.x - r.x, b.y - r.y) < SIZES[r.size].r * 0.85) {
            b.t = 0; r.dead = true; score += SIZES[r.size].pts; api.haptic(r.size === 2 ? 14 : 8); api.beep(180 + r.size * 120, 0.08, 'square', 0.04);
            burst(r.x, r.y, oreOf()[0], 6 + r.size * 3); blast(r.x, r.y, oreOf()[3], 14 + r.size * 12); for (let i = 0; i < 3 + r.size * 3; i++) dust.push({ x: r.x, y: r.y, vx: (Math.random() - .5) * 70, vy: (Math.random() - .5) * 70, r: 14 + r.size * 9, c: oreOf()[1], t: 0, life: .8 + Math.random() * .7 }); api.fx.text(r.x, r.y, '+' + SIZES[r.size].pts, { size: 12, color: '#dfe6ff' });
            if (r.size === 2) api.fx.shake(3, 0.15);
            if (r.size > 0) { added.push(makeRock(r.x, r.y, r.size - 1), makeRock(r.x, r.y, r.size - 1)); }
            break;
          }
        }
      }
      rocks = rocks.filter(r => !r.dead).concat(added);
      bullets = bullets.filter(b => b.t > 0);
      // la nave contro gli asteroidi
      if (deadT <= 0 && ship.inv <= 0) for (const r of rocks) if (Math.hypot(ship.x - r.x, ship.y - r.y) < SIZES[r.size].r * 0.85 + 8) { hit(); break; }
      if (!rocks.length && deadT <= 0) { wave++; if (wave > saved()) api.store.set('stage', wave); flash('ONDATA ' + wave); api.haptic(25); spawnWave(); ship.inv = 1.5; }
    };

    const act = k => {
      if (k === 'start') {
        if (state === 'title' || state === 'over') newGame(saved());
        else if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play';
      } else if (k === 'select') { if (state === 'title') api.store.set('stage', 1); newGame(1); }
      else if (k === 'a') { if (state === 'title' || state === 'over') newGame(saved()); else shoot(); }
      else if (k === 'b' && state === 'play' && api.tilt) { /* B è anche la spinta: il teletrasporto è con SELECT+B */ }
    };
    const onPointer = e => {
      if (e.type === 'down') {
        if (state === 'title' || state === 'over') { newGame(saved()); return; }
        if (state === 'pause') { state = 'play'; return; }
        touch = { id: e.id, x: e.x, y: e.y };
      } else if (e.type === 'move' && touch && e.id === touch.id) { touch.x = e.x; touch.y = e.y; }
      else if (e.type === 'up' && touch && e.id === touch.id) touch = null;
    };

    // --- Grafica (v166): forme disegnate una volta sola ad alta definizione su tele fuori schermo, poi copiate ---
    const TAU2 = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, '#05061a', k), rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;
    const kept = {}, memo = (k, f) => kept[k] || (kept[k] = f());
    const sprite = (w, h, draw, ss = 4, ox = w / 2, oy = h / 2) => {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * ss); c.height = Math.ceil(h * ss);
      const q = c.getContext('2d'); q.scale(ss, ss); q.translate(ox, oy); draw(q); return { c, w, h, ox, oy };
    };
    const put = (s, x, y, rot = 0, k = 1, a = 1) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (k !== 1) g.scale(k, k); if (a < 1) g.globalAlpha = Math.max(0, a); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore(); };
    const lin = (q, x0, y0, x1, y1, ...st) => { const r = q.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => r.addColorStop(i / (st.length - 1), c)); return r; };
    const rad = (q, x, y, r, ...st) => { const k = q.createRadialGradient(x, y, 0, x, y, r); st.forEach((c, i) => k.addColorStop(i / (st.length - 1), c)); return k; };
    const shape = (q, pts, fill, stroke, lw = .5) => { q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); if (fill) { q.fillStyle = fill; q.fill(); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(); } };
    const curve2 = (q, d, fill, stroke, lw = .5) => { const p = new Path2D(d); if (fill) { q.fillStyle = fill; q.fill(p); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(p); } };
    const oval = (q, x, y, rx, ry, fill, rot = 0) => { q.fillStyle = fill; q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, TAU2); q.fill(); };
    const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
    const glow = c => memo('glow' + c, () => sprite(64, 64, q => { const r = q.createRadialGradient(0, 0, 0, 0, 0, 32); [[0, 1], [.25, .55], [.6, .14], [1, 0]].forEach(([p, a]) => r.addColorStop(p, rgba(c, a))); q.fillStyle = r; q.fillRect(-32, -32, 64, 64); }, 2));
    const halo = (x, y, r, c, a = 1) => { if (a <= 0 || r <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(glow(c).c, x - r, y - r, r * 2, r * 2); g.restore(); };
    const FONT = 'ui-monospace, Menlo, Consolas, monospace';
    const text = (s, x, y, size, align, c) => {
      g.font = `bold ${size}px ${FONT}`; g.textAlign = align || 'left'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * .18); g.strokeStyle = 'rgba(4,5,22,.8)'; g.strokeText(s, x, y); g.fillStyle = c || '#eef1ff'; g.fillText(s, x, y);
    };
    const fitText = (s, y, size, ...cols) => { g.font = `bold ${size}px ${FONT}`; const w = g.measureText(s).width; if (w > W - 24) size *= (W - 24) / w; text(s, W / 2, y, size, 'center', cols.length > 1 ? lin(g, 0, y, 0, y + size * .9, ...cols) : cols[0]); };
    const logo = (s, x, y, size, cols, edge) => {
      g.save(); g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.font = `900 ${size}px ${FONT}`; g.strokeStyle = '#05061c'; g.lineWidth = size * .25; g.strokeText(s, x, y + size * .07); g.strokeStyle = edge; g.lineWidth = size * .11; g.strokeText(s, x, y); g.fillStyle = lin(g, 0, y, 0, y + size * .9, ...cols); g.fillText(s, x, y);
      const sw = (performance.now() / 1000 * .32 % 1) * (W + 200) - 100; g.fillStyle = lin(g, sw - 36, 0, sw + 36, 0, 'rgba(255,255,255,0)', 'rgba(255,255,255,.85)', 'rgba(255,255,255,0)'); g.fillText(s, x, y); g.restore();
    };
    const banner = rows => {
      const h = rows.length * 26 + 20, w = 270, x = (W - w) / 2, y = (H - h) / 2; halo(W / 2, H / 2, 190, '#3d6bff', .4);
      g.fillStyle = lin(g, 0, y, 0, y + h, 'rgba(26,34,92,.95)', 'rgba(6,8,34,.97)'); g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - 12); g.lineTo(x + w - 12, y + h); g.lineTo(x, y + h); g.lineTo(x, y + 12); g.closePath(); g.fill(); g.strokeStyle = '#7ad0ff'; g.lineWidth = 1.6; g.stroke();
      rows.forEach((t, i) => text(t, W / 2, y + 14 + i * 26, 18, 'center', i ? '#eef1ff' : '#ffd84a'));
    };
    const vignette = (a = .6) => memo('vig' + W + 'x' + H, () => sprite(W, H, q => { const r = q.createRadialGradient(W / 2, H * .5, H * .3, W / 2, H * .5, H * .68); r.addColorStop(0, 'rgba(0,0,10,0)'); r.addColorStop(1, `rgba(0,0,10,${a})`); q.fillStyle = r; q.fillRect(0, 0, W, H); q.fillStyle = lin(q, 0, 0, 0, 44, 'rgba(0,2,16,.8)', 'rgba(0,2,16,0)'); q.fillRect(0, 0, W, 44); }, 1, 0, 0));
    // Esplosione a strati: lampo, fuoco, onda d'urto, scintille e schegge.
    let blasts = [];
    const blast = (x, y, c, r = 24) => { if (blasts.length > 24) blasts.shift(); blasts.push({ x, y, c, r, t: 0, life: .32 + r * .007, a: Math.random() * TAU2 }); };
    const drawBlast = b => {
      const k = b.t / b.life, o = 1 - k, R = b.r, e = 1 - (1 - k) * (1 - k); halo(b.x, b.y, R * (1.4 + k * 1.2), b.c, o * .85); if (k < .35) halo(b.x, b.y, R * (1.1 - k), '#ffffff', 1 - k / .35);
      for (let i = 0; i < 6; i++) { const a = b.a + i / 6 * TAU2, d = R * (.25 + 1.05 * Math.sqrt(k)) * (.7 + (i % 3) * .2); halo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, R * (.6 - k * .35), i % 2 ? '#ff8a2e' : b.c, o * .8); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = lite(b.c, .5); [[4, .2], [1.4, .85]].forEach(([w, a]) => { g.globalAlpha = a * o; g.lineWidth = w; g.beginPath(); g.arc(b.x, b.y, R * (.3 + 1.5 * e), 0, TAU2); g.stroke(); });
      g.globalAlpha = o; g.lineCap = 'round'; g.lineWidth = 1.5 * o + .3; g.beginPath(); for (let i = 0; i < 9; i++) { const a = b.a + i * .698, d = R * (.4 + 1.5 * k), l = R * .5 * o; g.moveTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); g.lineTo(b.x + Math.cos(a) * (d + l), b.y + Math.sin(a) * (d + l)); } g.stroke(); g.restore();
    };
    // Tre famiglie di roccia (pietra, ghiaccio, magma): la tessitura ruota, la luce resta ferma in alto a sinistra.
    const ORE = [['#b9b0a8', '#6d6470', '#2a2436', '#ffcf6a'], ['#d6f2ff', '#6aa4d0', '#1c3a6a', '#7af4ff'], ['#c07a66', '#6a2c34', '#1e0a18', '#ff7a2a'], ['#c8b8f0', '#6c54a8', '#22154a', '#ff8af0']];
    const oreOf = () => ORE[Math.floor((wave - 1) / 2) % ORE.length];
    const rockTex = (r, o) => { // r = asteroide: la sua sagoma vera, con crateri e venature
      if (r.tex && r.ore === o) return r.tex; r.ore = o; const R = SIZES[r.size].r * 1.16, rnd = seeded(1 + ((r.w * 1e6 | 0) & 0xffff) + r.size * 77), d = R * 2 + 6;
      return (r.tex = sprite(d, d, q => {
        const out = [], n = r.pts.length; for (let i = 0; i < n; i++) { const a = r.pts[i], b = r.pts[(i + 1) % n]; for (let j = 0; j < 5; j++) { const k = j / 5, m = 1 + (rnd() - .5) * .075; out.push([(a[0] + (b[0] - a[0]) * k) * m, (a[1] + (b[1] - a[1]) * k) * m]); } }
        shape(q, out, o[1]); q.save(); q.clip();
        for (let i = 0; i < 90; i++) { const x = (rnd() - .5) * d, y = (rnd() - .5) * d, s = R * (.03 + rnd() * .2); oval(q, x, y, s, s * (.4 + rnd() * .6), rgba(rnd() < .5 ? o[0] : o[2], .1 + rnd() * .2), rnd() * 3); }
        if (r.size) for (let i = 0; i < 2 + r.size; i++) { let x = (rnd() - .5) * R, y = (rnd() - .5) * R, a = rnd() * TAU; q.lineCap = 'round'; const pts = [[x, y]]; for (let j = 0; j < 5; j++) { a += (rnd() - .5) * 1.4; x += Math.cos(a) * R * .24; y += Math.sin(a) * R * .24; pts.push([x, y]); } [[3.4, .22], [1.1, .95]].forEach(([w, al]) => { q.strokeStyle = rgba(o[3], al); q.lineWidth = w; q.beginPath(); pts.forEach(([px, py], j) => (j ? q.lineTo(px, py) : q.moveTo(px, py))); q.stroke(); }); }
        for (let i = 0; i < 4 + r.size * 4; i++) { const a = rnd() * TAU, m = Math.sqrt(rnd()) * R * .8, x = Math.cos(a) * m, y = Math.sin(a) * m, s = R * (.07 + Math.pow(rnd(), 2) * .23); oval(q, x, y, s * 1.16, s * 1.08, rgba(o[0], .55)); oval(q, x, y, s, s * .93, rad(q, x + s * .25, y + s * .3, s * 1.2, dark(o[1], .15), dark(o[2], .2))); }
        q.restore(); q.strokeStyle = rgba(o[0], .55); q.lineWidth = .9; q.stroke();
      }, 4));
    };
    const scratch = document.createElement('canvas'); scratch.width = scratch.height = 400; const sq = scratch.getContext('2d');
    const drawRock = (r, k = 1) => {
      const o = r.oreFix || oreOf(), T = rockTex(r, o), R = SIZES[r.size].r * 1.16, S = Math.min(400, Math.ceil(T.w * 1.3 * 3)), u = S / (T.w * 1.3);
      sq.setTransform(1, 0, 0, 1, 0, 0); sq.globalCompositeOperation = 'source-over'; sq.clearRect(0, 0, S + 2, S + 2); sq.setTransform(u, 0, 0, u, S / 2, S / 2); sq.save(); sq.rotate(r.a); sq.drawImage(T.c, -T.ox, -T.oy, T.w, T.h); sq.restore();
      sq.globalCompositeOperation = 'source-atop'; const lg = sq.createRadialGradient(-R * .5, -R * .55, R * .1, -R * .1, -R * .1, R * 1.35); lg.addColorStop(0, 'rgba(255,250,235,.42)'); lg.addColorStop(.35, 'rgba(255,250,235,.02)'); lg.addColorStop(.62, 'rgba(4,3,20,.4)'); lg.addColorStop(1, 'rgba(4,3,20,.93)'); sq.fillStyle = lg; sq.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2);
      const rim = sq.createRadialGradient(-R * .3, -R * .3, R * .9, -R * .3, -R * .3, R * 1.5); rim.addColorStop(0, 'rgba(90,140,255,0)'); rim.addColorStop(1, 'rgba(90,140,255,.7)'); sq.fillStyle = rim; sq.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2);
      halo(r.x, r.y, R * 1.6 * k, o[3], .16); const D = T.w * 1.3 * k; g.drawImage(scratch, 0, 0, S, S, r.x - D / 2, r.y - D / 2, D, D);
    };

    const shipSpr = () => memo('ship', () => sprite(44, 44, q => {
      [1, -1].forEach(s => { q.save(); q.scale(s, 1);
        shape(q, [[2, -4], [14, 8], [16, 14], [8, 10], [3, 11]], lin(q, 2, -4, 16, 12, '#f4f8ff', '#7f93c8', '#2c3a70'), 'rgba(255,255,255,.6)', .4); shape(q, [[7, 1.4], [14, 8.4], [15.4, 12.4], [7.4, 6.4]], lin(q, 7, 0, 15, 12, '#5af0ff', '#0f7ac0')); q.strokeStyle = 'rgba(10,16,50,.5)'; q.lineWidth = .4; q.beginPath(); q.moveTo(5, -1); q.lineTo(6.4, 10); q.moveTo(11, 5); q.lineTo(11.6, 11); q.stroke();
        q.fillStyle = lin(q, 0, -6, 0, 6, '#ffffff', '#46558c'); q.fillRect(8.6, -6, 1.5, 11); oval(q, 9.35, -6, .8, 1.2, '#ffe27a'); shape(q, [[1.6, 7], [5, 8], [4.6, 13], [2, 13]], lin(q, 0, 7, 0, 13, '#8c9bd0', '#1c2650')); q.restore(); });
      curve2(q, 'M0 -17C4.6 -9 5.2 0 4 9L2 12.5L-2 12.5L-4 9C-5.2 0 -4.6 -9 0 -17Z', lin(q, -5, 0, 5, 0, '#5c6da6', '#f6f9ff', '#ffffff', '#5c6da6'), 'rgba(255,255,255,.7)', .4); shape(q, [[0, -17], [2, -12], [-2, -12]], '#ff6a3a'); oval(q, 0, -4, 2.4, 5.4, lin(q, 0, -10, 0, 2, '#fff4d0', '#ffb02e', '#8c3410')); oval(q, -.8, -6.4, .7, 2.1, 'rgba(255,255,255,.9)', .15); q.strokeStyle = 'rgba(20,30,80,.5)'; q.lineWidth = .4; q.beginPath(); q.moveTo(-4.4, 3.6); q.lineTo(4.4, 3.6); q.stroke();
    }, 6));
    const drawShip = (s, scale = 1, thrusting = false) => {
      const S = shipSpr(), t = performance.now() / 1000; g.save(); g.translate(s.x, s.y); g.rotate(s.a + Math.PI / 2); g.scale(scale, scale);
      if (thrusting) { g.save(); g.globalCompositeOperation = 'lighter'; const l = 17 + Math.sin(t * 57) * 4 + Math.sin(t * 33) * 2; [-3.4, 3.4].forEach(ex => [['#ff4a1e', 3.2, 1.2, .55], ['#ffb02e', 2.1, .85, .8], ['#ffffff', 1, .5, 1]].forEach(([c, w, m, a]) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(ex - w, 12.5); g.quadraticCurveTo(ex - w * .5, 12.5 + l * m * .6, ex, 12.5 + l * m); g.quadraticCurveTo(ex + w * .5, 12.5 + l * m * .6, ex + w, 12.5); g.fill(); })); g.restore(); }
      g.drawImage(S.c, -S.ox, -S.oy, S.w, S.h); g.restore();
    };

    const SKY = [['#02030e', '#0e1440', '#1c0c3a', '#4a6aff', '#a04aff', '#ffb27a', '#b8543a', '#3a1430'], ['#010812', '#06304a', '#0c1c4a', '#2ae0ff', '#4a7aff', '#e0fbff', '#4a9ad8', '#10286a'], ['#0a0206', '#3a0c14', '#30102e', '#ff5a2a', '#ff2a6a', '#ffd08a', '#c8402a', '#3a0a1a'], ['#06020f', '#260c4c', '#3a0c44', '#c05aff', '#ff5ab8', '#f0d8ff', '#9a5ad0', '#2a1058']];
    const backdrop = i => memo('sky' + i + W + 'x' + H, () => sprite(W, H, q => {
      const S = SKY[i], rnd = seeded(401 + i * 61); q.fillStyle = lin(q, 0, 0, W, H, S[0], S[1], S[2], S[0]); q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 70; n++) { const t = n / 70, x = W * t + (rnd() - .5) * 150, y = H * (.86 - .72 * t) + (rnd() - .5) * 170, r = 26 + rnd() * 92, c = rnd() < .5 ? S[3] : S[4]; oval(q, x, y, r, r * (.4 + rnd() * .5), rad(q, x, y, r, rgba(c, .14), rgba(c, .045), rgba(c, 0)), rnd() * 3); }
      for (let n = 0; n < 480; n++) { const m = Math.pow(rnd(), 6) * 1.35 + .22, x = rnd() * W, y = rnd() * H; oval(q, x, y, m, m, rgba(['#ffffff', S[3], '#ffe8c8'][n % 3], .3 + rnd() * .6)); if (m > 1) { q.fillStyle = 'rgba(255,255,255,.4)'; q.fillRect(x - 6, y - .25, 12, .5); q.fillRect(x - .25, y - 6, .5, 12); } }
      q.globalCompositeOperation = 'source-over'; const px = W * [.82, .16, .86, .2][i], py = H * [.8, .82, .2, .24][i], r = [92, 74, 60, 82][i];
      oval(q, px, py, r * 1.9, r * 1.9, rad(q, px, py, r * 1.9, rgba(S[6], .55), rgba(S[6], .16), rgba(S[6], 0))); q.save(); q.beginPath(); q.arc(px, py, r, 0, TAU); q.clip(); q.fillStyle = lin(q, px - r, py - r, px + r, py + r, S[5], S[6], S[7]); q.fillRect(px - r, py - r, r * 2, r * 2);
      for (let n = 0; n < 34; n++) { q.fillStyle = rgba(n % 2 ? S[5] : S[7], .07 + rnd() * .16); q.beginPath(); q.ellipse(px + (rnd() - .5) * r * 1.6, py - r + rnd() * r * 2, r * (.2 + rnd() * .9), r * (.015 + rnd() * .07), -.3, 0, TAU); q.fill(); } for (let n = 0; n < 12; n++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * .85, k = r * (.03 + rnd() * .1); oval(q, px + Math.cos(a) * d, py + Math.sin(a) * d, k, k * .85, rgba(S[7], .4)); }
      const s = q.createRadialGradient(px - r * .5, py - r * .5, r * .3, px - r * .15, py - r * .15, r * 1.3); s.addColorStop(0, 'rgba(255,255,255,.14)'); s.addColorStop(.45, 'rgba(0,0,12,.18)'); s.addColorStop(1, 'rgba(0,0,12,.95)'); q.fillStyle = s; q.fillRect(px - r, py - r, r * 2, r * 2); q.restore(); q.strokeStyle = rgba(S[5], .7); q.lineWidth = 1.2; q.beginPath(); q.arc(px, py, r - .5, Math.PI * .85, Math.PI * 1.7); q.stroke();
      // Cintura di polvere e sassi lontani
      for (let n = 0; n < 260; n++) { const t = rnd(), x = W * (1.1 * t - .05), y = H * (.62 - .3 * t) + (rnd() + rnd() - 1) * 60, k = .3 + Math.pow(rnd(), 6) * 5; oval(q, x, y, k, k * .7, lin(q, x - k, y - k, x + k, y + k, rgba(lite(S[6], .4), .8), rgba(S[7], .8)), rnd() * 3); }
      q.fillStyle = 'rgba(2,2,12,.38)'; q.fillRect(0, 0, W, H);
    }, 2, 0, 0));
    let skyNow = 0, skyWas = 0, skyMix = 1, seen = 0;
    const DEMO = [[70, 92, 2, 0], [298, 118, 1, 1], [300, 320, 2, 2], [52, 372, 1, 3], [86, 566, 0, 1], [312, 556, 1, 0]].map(([x, y, size, o], i) => ({ x, y, size, a: i, w: .3 - i * .11, pts: blob(SIZES[size].r), oreFix: ORE[o] }));
    const render = () => {
      const tt = performance.now() / 1000, dt = clamp(tt - seen, 0, .05); seen = tt;
      const k = state === 'title' ? 0 : Math.floor((wave - 1) / 2) % SKY.length; if (k !== skyNow) { skyWas = skyNow; skyNow = k; skyMix = 0; } skyMix = Math.min(1, skyMix + dt * .8);
      const ox = state === 'title' ? 0 : -(ship.x - W / 2) * .025, oy = state === 'title' ? 0 : -(ship.y - H / 2) * .02, sky = i => g.drawImage(backdrop(i).c, -W * .03 + ox, -H * .03 + oy, W * 1.06, H * 1.06);
      if (skyMix < 1) sky(skyWas); g.globalAlpha = skyMix; sky(skyNow); g.globalAlpha = 1;
      for (let i = 0; i < 46; i++) { const d = i % 3 + 1, x = (((i * 97 + ox * d * 6 - tt * d * 2) % W) + W) % W, y = (((i * 211 + oy * d * 6) % H) + H) % H; g.fillStyle = `rgba(235,240,255,${.25 + .25 * d * (.6 + .4 * Math.sin(tt * 2.4 + i)) * .8})`; g.fillRect(x, y, d * .7, d * .7); if (i % 11 === 0) halo(x, y, 7, SKY[skyNow][3], .6); }
      if (state === 'title') {
        DEMO.forEach(r => { r.a += r.w * dt; drawRock({ ...r, y: r.y + Math.sin(tt * .6 + r.w * 20) * 6, tex: r.tex }); if (!r.tex) r.tex = rockTex(r, r.oreFix); });
        halo(W / 2, 200, 190, '#ff7a3a', .5); logo('ROCK', W / 2, 138, 70, ['#ffffff', '#ffe0a8', '#ff9a3a', '#a83a1e'], '#6a2410'); logo('STORM', W / 2, 208, 62, ['#ffffff', '#b8f0ff', '#4a9cff', '#2a3ac0'], '#1c2a8a');
        halo(W / 2, 350, 80, '#ff8a2e', .4); drawShip({ x: W / 2, y: 346, a: -Math.PI / 2 + Math.sin(tt * 1.6) * .4 }, 2, true);
        if (((performance.now() / 500) | 0) % 2 === 0) text('TOCCA PER INIZIARE', W / 2, 420, 17, 'center', '#ffe14a');
        text('DITO = DOVE ANDARE · A SPARA', W / 2, 462, 12, 'center', '#c4d0f4'); text('RECORD ' + hi, W / 2, 500, 14, 'center');
        if (saved() > 1) { text('TOCCA: CONTINUA DALL\'ONDATA ' + saved(), W / 2, 530, 12, 'center', '#8df084'); text('SELECT: RICOMINCIA', W / 2, 550, 11, 'center', '#c4d0f4'); }
        put(vignette(), 0, 0); return;
      }
      dust.forEach(p => halo(p.x, p.y, p.r * (.5 + p.t / p.life), p.c, .4 * (1 - p.t / p.life)));
      rocks.forEach(r => drawRock(r));
      bullets.forEach(b => { const a = Math.atan2(b.vy, b.vx); halo(b.x, b.y, 13, '#ffb02e', .9); g.save(); g.translate(b.x, b.y); g.rotate(a); g.globalCompositeOperation = 'lighter'; oval(g, -7, 0, 14, 3, lin(g, -20, 0, 6, 0, 'rgba(255,120,20,0)', 'rgba(255,190,60,.9)')); oval(g, 0, 0, 5, 1.7, '#ffffff'); g.restore(); });
      const thrust = !!(held.up || held.b || (touch && Math.hypot(touch.x - ship.x, touch.y - ship.y) > 46));
      if (deadT <= 0) {
        halo(ship.x, ship.y, 32, '#4a9cff', .4); if (thrust) halo(ship.x - Math.cos(ship.a) * 20, ship.y - Math.sin(ship.a) * 20, 24, '#ff8a2e', .8); drawShip(ship, 1.08, thrust);
        if (ship.inv > 0) { const R = 25, a = Math.min(1, ship.inv) * (.7 + .3 * Math.sin(tt * 14)); halo(ship.x, ship.y, 44, '#3aa8ff', a * .6); g.save(); g.globalAlpha = a; g.translate(ship.x, ship.y); g.fillStyle = rad(g, 0, 0, R, 'rgba(90,200,255,0)', 'rgba(90,200,255,.06)', 'rgba(140,230,255,.5)'); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.strokeStyle = '#c8f4ff'; g.lineWidth = 1.4; g.stroke(); g.restore(); }
      }
      if (cd > .1 && deadT <= 0) { const mx = ship.x + Math.cos(ship.a) * 19, my = ship.y + Math.sin(ship.a) * 19; halo(mx, my, 15, '#ffc84a', 1); halo(mx, my, 7, '#ffffff', 1); }
      if (touch && deadT <= 0) { g.save(); g.translate(touch.x, touch.y); g.rotate(tt * 2); g.strokeStyle = 'rgba(140,230,255,.7)'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 15, i * TAU / 4, i * TAU / 4 + .9); g.stroke(); } g.restore(); }
      blasts.forEach(drawBlast); g.globalAlpha = 1; put(vignette(), 0, 0);
      text('PUNTI ' + score, 10, 10, 15); text('ONDATA ' + wave, W / 2 + 14, 10, 15, 'center', '#ffe99a');
      for (let i = 0; i < lives; i++) drawShip({ x: W - 20 - i * 24, y: 20, a: -Math.PI / 2 }, 0.6);
      if (msgT > 0) { g.globalAlpha = Math.min(1, msgT * 3); halo(W / 2, 74, 130, '#ff9a2e', .4 * Math.min(1, msgT)); g.globalAlpha = Math.min(1, msgT * 3); fitText(msg, 60, 26, '#ffffff', '#ffe14a', '#ff8a2e'); g.globalAlpha = 1; }
      if (state === 'pause') banner(['PAUSA', 'START']);
      if (state === 'over') banner(['GAME OVER', 'PUNTI ' + score, 'TOCCA']);
    };

    ship = newShip();
    return {
      onPress(k) { if (k === 'select' && held.b) hyper(); else act(k); },
      onPointer,
      onHide() { if (state === 'play') state = 'pause'; touch = null; },
      update, render,
      debug: { newGame, get state() { return state; }, get rocks() { return rocks; }, get ship() { return ship; }, get score() { return score; }, get lives() { return lives; }, shoot, hyper, get bullets() { return bullets; } },
    };
  },
});
