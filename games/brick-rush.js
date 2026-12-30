registerGame({
  id: 'brick-rush',
  title: 'BRICK RUSH',
  color: '#e5413b',
  blurb: "Rompi i mattoncini: trascina la racchetta e raccogli i bonus.",
  inputs: ['TRASCINA', 'TOCCO: LANCIO / LASER'],
  size: [360, 640],
  bg: '#0b1020',
  flexH: true,
  create(api) {
    const { cv, g, held } = api;
    let W = cv.width, H = cv.height;
    const PAD_H = 12, R = 5.5, COLS = 13, BH = 13, TOP = 78, WALL_T = 56, SIDE = 10;
    const PAD_BOTTOM_OFFSET = 122; // Spazio per trascinare il dito sotto la racchetta.
    let PAD_Y = H - PAD_BOTTOM_OFFSET, BW = (W - SIDE * 2) / COLS;

    // Colori e punteggi (w bianco, o arancio, c azzurro, g verde, r rosso, b blu, m viola, y giallo, s argento, G oro)
    const BR = {
      w: ['#eef1ff', 50], o: ['#f58a25', 60], c: ['#25c4f0', 70], g: ['#4cc24a', 80], r: ['#e5413b', 90],
      b: ['#3d5fe0', 100], m: ['#e050c8', 110], y: ['#f5d31c', 120], s: ['#aab4c4', 50], G: ['#d8a82a', 0],
    };
    // 24 quadri originali: i primi dodici conservati, dodici nuove figure; poi si ricomincia.
    const LV = [
      ['sssssssssssss', 'rrrrrrrrrrrrr', 'yyyyyyyyyyyyy', 'bbbbbbbbbbbbb', 'mmmmmmmmmmmmm', 'ggggggggggggg'],
      ['......G......', '.....ooo.....', '....ccccc....', '...ggggggg...', '..rrrrrrrrr..', '.bbbbbbbbbbb.', 'mmmmmmmmmmmmm'],
      ['G.G.G.G.G.G.G', '.o.o.o.o.o.o.', 'cscscscscscsc', '.g.g.g.g.g.g.', 'rsrsrsrsrsrsr', '.b.b.b.b.b.b.', 'ymymymymymymy'],
      ['wwwwwwGwwwwww', 'oooooo.oooooo', 'ccccccGcccccc', 'gggggg.gggggg', 'rrrrrrGrrrrrr', 'bbbbbb.bbbbbb'],
      ['G.s.G.s.G.s.G', 'G.o.G.c.G.g.G', 'G.r.G.b.G.m.G', 'G.y.G.o.G.c.G', 'G.g.G.r.G.b.G', 'G.m.G.y.G.o.G'],
      ['......o......', '.....ccc.....', '....ggggg....', '...rrrrrrr...', '..bbbbbbbbb..', '...mmmmmmm...', '....yyyyy....', '.....sss.....', '......s......'],
      ['o.o.o.o.o.o.o', '.c.c.c.c.c.c.', 'g.g.g.g.g.g.g', '.r.r.r.r.r.r.', 'b.b.b.b.b.b.b', '.m.m.m.m.m.m.', 'y.y.y.y.y.y.y'],
      ['GGGGGGGGGGGGG', 'G...........G', 'G.sssssssss.G', 'G.srrrrrrrs.G', 'G.sybbbbbys.G', 'G.sssssssss.G'],
      ['rrr..........', 'yyyrrr.......', '.bbbyyyrrr...', '...mmmbbbyyy.', '......gggmmmb', '.........cccc'],
      ['GGGGGGGGGGGGG', 'GsssssssssssG', 'GsrrrrrrrrrsG', 'GsrbbbbbbbrsG', 'GsrbmmmmmbrsG', 'GsrbmyyymbrsG'],
      ['sssssssssssss', 'ogogogogogogo', 'gogogogogogog', 'rbrbrbrbrbrbr', 'brbrbrbrbrbrb', 'mymymymymymym', 'ymymymymymymy'],
      ['GG...........', 'sGG..........', 'osGG.........', 'cosGG........', 'gcosGG.......', 'rgcosGG......', 'brgcosGG.....'],
      ["......y......", ".....yyy.....", "....yyyyy....", "...oo.oo.oo..", "..cc.....cc..", ".gg.......gg.", "rrrrrrrrrrrrr"],
      ["..rrr...rrr..", ".rooor.rooor.", "rocccccccccor", "rgcccccccccgr", ".rgggggggggr.", "..rgggggggr..", "...rrrrrrr..."],
      ["..ccc...ccc..", ".ccbcc.ccbcc.", "ccbbbcccbbbcc", ".ccbcc.ccbcc.", "..ccc...ccc..", ".....sss.....", "......s......"],
      ["y...y...y...y", ".y.y.y.y.y.y.", "..y...y...y..", ".o.o.o.o.o.o.", "ccccccccccccc", "..g..g..g..g.", "rr..rr.rr..rr"],
      ["..mmm...mmm..", ".m...m.m...m.", "m..s..m..s..m", ".m...m.m...m.", "..mmm...mmm..", "....ccccc....", "...ggggggg..."],
      ["......r......", ".....ror.....", "....rcccr....", "...rgggggr...", "..rbbbbbbbr..", ".rmmmmmmmmmr.", "rrrrrr.rrrrrr"],
      ["...sss.sss...", "..sooo.ooos..", ".scccc.ccccs.", "sggggg.gggggs", "..bbbb.bbbb..", "...mmm.mmm..."],
      ["y.y.y.y.y.y.y", ".o.o.o.o.o.o.", "..c.c.c.c.c..", "...g.g.g.g...", "....r.r.r....", ".....b.b.....", "......m......"],
      [".sss.....sss.", "s...s...s...s", "s.r.s...s.r.s", "s...s...s...s", ".sss.....sss.", ".....ccc.....", "....ggggg...."],
      ["rrrr..G..rrrr", ".yyy.....yyy.", "..bbb...bbb..", "...mmm.mmm...", "....ggggg....", ".....ccc.....", "......s......"],
      ["..y..y.y..y..", ".ooo.ooo.ooo.", "ccccc...ccccc", ".ggg.ggg.ggg.", "..r..r.r..r..", "...bbbbbbb...", "....mmmmm...."],
      ["......y......", ".s...yyy...s.", "sss.yyyyy.sss", ".s.ccccccccs.", "..ggggggggg..", "...rrrrrrr...", "....bbbbb....", ".....mmm....."],
    ];
    const CAP = { S: ['#f58a25', 'RALLENTA'], C: ['#4cc24a', 'ATTACCA'], E: ['#3d5fe0', 'ALLARGA'], D: ['#25c4f0', 'TRE PALLE'], L: ['#e5413b', 'LASER'], B: ['#e050c8', 'USCITA'], P: ['#aab4c4', 'VITA'] };
    const CAPKEYS = 'SSCCEEDDLLBPP';

    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, lives = 3, level = 1, msg = '', msgT = 0, time = 0, hits = 0, nextExtra = 20000, introT = 0;
    let pad = { x: W / 2, w: 64, mode: '' }, balls = [], bricks = [], caps = [], enemies = [], bolts = [], target = null, touching = false;
    let slow = false, exitOpen = false, laserCd = 0, enemyT = 8, shards = [];
    const THEMES = [
      { name: 'NEON BLU', top: '#0b1230', bottom: '#060a1c', glow: 'rgba(70,90,200,.20)', grid: 'rgba(120,140,220,.07)' },
      { name: 'TRAMONTO', top: '#321c38', bottom: '#160e25', glow: 'rgba(232,124,91,.17)', grid: 'rgba(220,150,180,.07)' },
      { name: 'ACQUAMARINA', top: '#0b2c36', bottom: '#06181f', glow: 'rgba(58,188,190,.16)', grid: 'rgba(120,220,220,.07)' },
      { name: 'AURORA', top: '#231c46', bottom: '#100e25', glow: 'rgba(177,115,231,.18)', grid: 'rgba(190,160,235,.07)' },
    ];
    const theme = () => THEMES[Math.floor((level - 1) / 6) % THEMES.length];
    const effect = (name, f = 640) => api.sound ? api.sound(name, { gain: .035, frequency: f }) : api.beep(f, .06);

    const baseSpeed = () => Math.min(400, 262 + level * 7) * Math.min(1, 0.88 + (level - 1) * 0.04);
    const ballSpeed = () => Math.min(540, baseSpeed() + Math.min(130, hits * 1.3)) * (slow ? 0.72 : 1);
    const flash = (s, t) => { msg = s; msgT = t || 1.4; };
    const burst = (x, y, c, n) => {
      api.fx.burst(x, y, { n, color: c, speed: 160, life: 0.8, size: 2.4, gravity: 300, drag: 0, glow: true }); blast(x, y, c, n > 8 ? 26 : 15);
      for (let i = 0; i < n + 2 && shards.length < 90; i++) { const s = 2.5 + Math.random() * 4.5, a = Math.random() * 6.28, v = 40 + Math.random() * 130; shards.push({ x: x + (Math.random() - .5) * 16, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, r: a, w: 4 + Math.random() * 9, s, t: 0, life: .7 + Math.random() * .6, c, p: [[-s, -s * .5], [s * .7, -s * .8], [s * .4, s * .8]] }); }
    };
    const addScore = n => { score += n; while (score >= nextExtra) { lives = Math.min(8, lives + 1); nextExtra += nextExtra === 20000 ? 40000 : 60000; flash('VITA EXTRA'); [660, 880, 1100].forEach((f, i) => setTimeout(() => api.beep(f, 0.1, 'triangle', 0.05), i * 90)); } };

    const build = () => {
      bricks = []; const L = LV[(level - 1) % LV.length], sil = 2 + Math.floor((level - 1) / 8);
      L.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === '.') return;
        const d = BR[ch];
        bricks.push({ x: SIDE + c * BW, y: TOP + r * (BH + 1.5), w: BW - 1.5, h: BH, k: ch, color: d[0], pts: ch === 's' ? 50 * level : d[1], hp: ch === 'G' ? 99 : ch === 's' ? sil : 1, gold: ch === 'G', flashT: 0 });
      }));
    };
    const resetBall = () => { balls = [{ x: pad.x, y: PAD_Y - R - 1, vx: 0, vy: 0, on: true, off: 0 }]; slow = false; };
    const clearPowers = () => { pad.mode = ''; pad.w = 64 + Math.max(0, 4 - level) * 4; slow = false; caps = []; bolts = []; exitOpen = false; };
    const startLevel = () => { build(); clearPowers(); resetBall(); enemies = []; enemyT = 9; introT = 1.8; };
    const saved = () => { const n = api.store.get('stage', 1); return Number.isInteger(n) && n >= 1 && n <= 1000000 ? n : 1; };
    const newGame = (from = 1) => { score = 0; lives = 3; level = from; hits = 0; nextExtra = 20000; pad.x = W / 2; state = 'play'; startLevel(); };
    const launch = () => {
      let any = false;
      balls.forEach(b => { if (!b.on) return; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.5, s = ballSpeed(); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; b.on = false; any = true; });
      if (any) api.beep(520, 0.05);
    };

    const split = () => {
      const src = balls.find(b => !b.on); if (!src) return;
      const a = Math.atan2(src.vy, src.vx), s = Math.hypot(src.vx, src.vy);
      [-0.35, 0.35].forEach(o => balls.push({ x: src.x, y: src.y, vx: Math.cos(a + o) * s, vy: Math.sin(a + o) * s, on: false, off: 0 }));
    };
    const power = k => {
      api.haptic(14);
      if (k === 'P') { lives = Math.min(8, lives + 1); flash('VITA EXTRA'); }
      else if (k === 'S') { slow = true; hits = 0; flash('PALLA LENTA'); balls.forEach(b => { if (!b.on) { const s = ballSpeed(), m = Math.hypot(b.vx, b.vy) || 1; b.vx *= s / m; b.vy *= s / m; } }); }
      else if (k === 'D') { split(); flash('TRE PALLE'); }
      else if (k === 'B') { exitOpen = true; flash('USCITA APERTA!'); }
      else { pad.mode = k === 'C' ? 'catch' : k === 'L' ? 'laser' : ''; pad.w = k === 'E' ? 100 : 64; flash(CAP[k][1]); if (k !== 'C') balls.forEach(b => { if (b.on && b.stuck) { b.stuck = false; } }); }
      [740, 988].forEach((f, i) => setTimeout(() => api.beep(f, 0.07, 'triangle', 0.05), i * 70));
    };
    const normalize = b => {
      const s = ballSpeed(); let m = Math.hypot(b.vx, b.vy) || 1; b.vx *= s / m; b.vy *= s / m;
      const minV = s * 0.28; if (Math.abs(b.vy) < minV) { b.vy = (b.vy < 0 ? -1 : 1) * minV; m = Math.hypot(b.vx, b.vy); b.vx *= s / m; b.vy *= s / m; }
    };
    const hitBrick = (b, dmg) => {
      if (b.gold) { b.flashT = 0.25; effect('metal', 1500); return; }
      b.hp -= dmg;
      if (b.hp <= 0) {
        b.dead = true; addScore(b.pts); burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 6); api.haptic(8);
        effect('brick', 640 + (b.y % 7) * 40);
        if (caps.length < 2 && Math.random() < 0.15) caps.push({ x: b.x + b.w / 2, y: b.y, k: CAPKEYS[(Math.random() * CAPKEYS.length) | 0], t: 0 });
      } else { b.flashT = 0.25; effect('metal', 380); }
    };

    const stepBall = (b, dt) => {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < SIDE + R) { b.x = SIDE + R; b.vx = Math.abs(b.vx); }
      if (b.x > W - SIDE - R) { b.x = W - SIDE - R; b.vx = -Math.abs(b.vx); }
      if (b.y < WALL_T + R) { b.y = WALL_T + R; b.vy = Math.abs(b.vy); hits++; normalize(b); }
      if (b.vy > 0 && b.y + R >= PAD_Y && b.y - R <= PAD_Y + PAD_H && Math.abs(b.x - pad.x) <= pad.w / 2 + R) {
        hits++;
        const rel = Math.max(-1, Math.min(1, (b.x - pad.x) / (pad.w / 2))), ang = rel * 1.05, s = ballSpeed();
        b.vx = Math.sin(ang) * s; b.vy = -Math.cos(ang) * s; b.y = PAD_Y - R;
        api.haptic(6); api.beep(300, 0.03, 'triangle', 0.05);
        if (pad.mode === 'catch') { b.on = true; b.stuck = true; b.off = Math.max(-pad.w / 2 + 6, Math.min(pad.w / 2 - 6, b.x - pad.x)); b.vx = b.vy = 0; }
      }
      for (const br of bricks) {
        if (br.dead) continue;
        const nx = Math.max(br.x, Math.min(b.x, br.x + br.w)), ny = Math.max(br.y, Math.min(b.y, br.y + br.h)), dx = b.x - nx, dy = b.y - ny;
        if (dx * dx + dy * dy >= R * R) continue;
        if (Math.abs(dx) > Math.abs(dy)) b.vx = dx > 0 ? Math.abs(b.vx) : -Math.abs(b.vx); else b.vy = dy > 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
        hits++; hitBrick(br, 1); normalize(b); break;
      }
      for (const e of enemies) {
        if (e.dead) continue;
        if (Math.hypot(b.x - e.x, b.y - e.y) < 12 + R) { e.dead = true; addScore(100); burst(e.x, e.y, '#e8a6ff', 10); api.fx.text(e.x, e.y, '+100', { color: '#e8a6ff' }); api.beep(220, 0.1, 'sawtooth', 0.05); b.vy = -b.vy; }
      }
    };

    const loseLife = () => {
      lives--; api.haptic(40); api.beep(140, 0.3, 'sawtooth', 0.06); clearPowers();
      api.fx.shake(6, 0.35); api.fx.flash('#e5413b', 0.25, 0.35);
      if (lives <= 0) { state = 'over'; if (score > hi) { hi = score; api.store.set('hi', hi); } } else resetBall();
    };

    const update = dt => {
      time += dt; blasts.forEach(b => { b.t += dt; }); blasts = blasts.filter(b => b.t < b.life); shards.forEach(p => { p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; p.t += dt; }); shards = shards.filter(p => p.t < p.life); msgT = Math.max(0, msgT - dt);
      bricks.forEach(b => { b.flashT = Math.max(0, b.flashT - dt); });
      if (state !== 'play') return;
      introT = Math.max(0, introT - dt);
      pad.x += ((held.right ? 1 : 0) - (held.left ? 1 : 0)) * 400 * dt;
      if (target !== null) pad.x += (target - pad.x) * Math.min(1, dt * 20);
      pad.x = Math.max(pad.w / 2 + SIDE, Math.min(W - pad.w / 2 - (exitOpen ? 0 : SIDE), pad.x));
      if (exitOpen && pad.x >= W - pad.w / 2 - 0.5) { exitOpen = false; level++; if (level > saved()) api.store.set('stage', level); startLevel(); flash('QUADRO ' + level); api.haptic(25); [660, 880, 1100].forEach((f, i) => setTimeout(() => api.beep(f, 0.1), i * 110)); return; }
      // laser
      laserCd = Math.max(0, laserCd - dt);
      if (pad.mode === 'laser' && (touching || held.a || held.b) && laserCd <= 0 && !balls.every(b => b.on && !b.stuck && false)) {
        bolts.push({ x: pad.x - pad.w / 2 + 6, y: PAD_Y - 4 }, { x: pad.x + pad.w / 2 - 6, y: PAD_Y - 4 }); laserCd = 0.24; api.beep(1500, 0.03, 'square', 0.02);
      }
      for (const bo of bolts) {
        bo.y -= 560 * dt;
        for (const br of bricks) if (!br.dead && bo.x > br.x && bo.x < br.x + br.w && bo.y < br.y + br.h && bo.y > br.y - 6) { hitBrick(br, 1); bo.dead = true; break; }
        if (!bo.dead) for (const e of enemies) if (!e.dead && Math.hypot(bo.x - e.x, bo.y - e.y) < 14) { e.dead = true; bo.dead = true; addScore(100); burst(e.x, e.y, '#e8a6ff', 10); api.fx.text(e.x, e.y, '+100', { color: '#e8a6ff' }); }
        if (bo.y < WALL_T) bo.dead = true;
      }
      bolts = bolts.filter(b => !b.dead);
      // palle
      balls.forEach(b => { if (b.on) { b.x = pad.x + (b.stuck ? b.off : 0); b.y = PAD_Y - R - 1; } });
      for (const b of balls) {
        if (b.on) continue;
        const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / 3));
        for (let i = 0; i < n; i++) { stepBall(b, dt / n); if (b.on) break; }
        if (b.y > H + R) b.dead = true;
      }
      balls = balls.filter(b => !b.dead);
      if (!balls.length) loseLife();
      bricks = bricks.filter(b => !b.dead);
      // capsule
      for (const c of caps) {
        c.t += dt; c.y += 95 * dt;
        if (c.y > PAD_Y - 4 && c.y < PAD_Y + PAD_H + 10 && Math.abs(c.x - pad.x) < pad.w / 2 + 14) { c.dead = true; power(c.k); }
        if (c.y > H + 20) c.dead = true;
      }
      caps = caps.filter(c => !c.dead);
      // nemici
      enemyT -= dt;
      if (enemyT <= 0 && bricks.some(b => !b.gold) && enemies.length < 3) { enemies.push({ x: Math.random() < 0.5 ? W * 0.3 : W * 0.7, y: WALL_T + 4, t: Math.random() * 6, dead: false }); enemyT = 9 + Math.random() * 6; }
      for (const e of enemies) {
        e.t += dt; e.y += 36 * dt; e.x += Math.cos(e.t * 1.8) * 34 * dt; e.x = Math.max(SIDE + 14, Math.min(W - SIDE - 14, e.x));
        if (e.y > PAD_Y + 6 || (e.y > PAD_Y - 8 && Math.abs(e.x - pad.x) < pad.w / 2 + 10)) e.dead = true;
      }
      enemies = enemies.filter(e => !e.dead);
      if (!bricks.some(b => !b.gold)) { level++; if (level > saved()) api.store.set('stage', level); startLevel(); flash('QUADRO ' + level); api.haptic(25); [660, 880, 1100].forEach((f, i) => setTimeout(() => api.beep(f, 0.1), i * 110)); }
    };

    const act = k => {
      if (k === 'start') {
        if (state === 'title' || state === 'over') newGame(saved());
        else if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play';
      } else if (k === 'select') { if (state === 'title') api.store.set('stage', 1); newGame(1); }
      else if ((k === 'a' || k === 'b') && state === 'play') launch();
    };
    const onPointer = e => {
      if (e.type === 'down') {
        if (state === 'title' || state === 'over') { newGame(saved()); return; }
        if (state === 'pause') { state = 'play'; return; }
        target = e.x; touching = true; launch();
      } else if (e.type === 'move' && state === 'play') target = e.x;
      else if (e.type === 'up') touching = false;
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
    // Quattro ambienti: città al neon, tramonto sul mare, fondale marino, aurora sul bosco innevato.
    const THK = () => Math.floor((level - 1) / 6) % THEMES.length;
    const backdrop = i => memo('bg' + i + W + 'x' + H, () => sprite(W, H, q => {
      const rnd = seeded(71 + i * 29), stars = (n, h) => { for (let k = 0; k < n; k++) { const m = Math.pow(rnd(), 5) * 1.2 + .25, x = rnd() * W, y = rnd() * h; oval(q, x, y, m, m, `rgba(255,255,255,${.3 + rnd() * .6})`); } };
      const puff = (n, x0, y0, w, h, cs, a) => { q.globalCompositeOperation = 'lighter'; for (let k = 0; k < n; k++) { const x = x0 + (rnd() - .5) * w, y = y0 + (rnd() - .5) * h, r = 30 + rnd() * 80, c = cs[k % cs.length]; oval(q, x, y, r * 1.4, r * .7, rad(q, x, y, r * 1.4, rgba(c, a), rgba(c, a * .3), rgba(c, 0))); } q.globalCompositeOperation = 'source-over'; };
      if (i === 0) {
        q.fillStyle = lin(q, 0, 0, 0, H * .72, '#04061c', '#141250', '#4a1a7a', '#d0409a'); q.fillRect(0, 0, W, H); stars(160, H * .5); puff(24, W / 2, H * .42, W * 1.3, 200, ['#5a3cff', '#ff3ca0', '#2a8cff'], .13);
        const hy = H * .7, sy = H * .52, R = 92; oval(q, W / 2, sy, R * 2.1, R * 2.1, rad(q, W / 2, sy, R * 2.1, 'rgba(255,90,160,.6)', 'rgba(255,60,160,.14)', 'rgba(255,60,160,0)')); q.save(); q.beginPath(); q.arc(W / 2, sy, R, 0, TAU2); q.clip(); q.fillStyle = lin(q, 0, sy - R, 0, sy + R, '#fff08a', '#ff8a4a', '#ff2a8a'); q.fillRect(0, sy - R, W, R * 2); q.fillStyle = '#5a1c80'; for (let k = 0; k < 8; k++) q.fillRect(0, sy + 4 + k * 11, W, 1.6 + k * .95); q.restore();
        for (const [L, c, hh] of [[0, '#3a1a72', 120], [1, '#1a0e48', 84]]) { let x = -6; while (x < W + 6) { const w = 14 + rnd() * 24, h = hh * (.35 + rnd() * .8); q.fillStyle = lin(q, 0, hy - h, 0, hy, lite(c, .1), c); q.fillRect(x, hy - h, w, h); if (rnd() < .3) { q.fillRect(x + w / 2 - .6, hy - h - 14, 1.2, 14); oval(q, x + w / 2, hy - h - 14, 1.4, 1.4, '#ff5a7a'); } for (let yy = hy - h + 5; yy < hy - 4; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 4.6) if (rnd() < .42) { q.fillStyle = [`rgba(255,220,130,${.35 + L * .4})`, `rgba(90,230,255,${.35 + L * .4})`, `rgba(255,110,210,${.35 + L * .4})`][(rnd() * 3) | 0]; q.fillRect(xx, yy, 2, 2.6); } x += w + (L ? 1 : -1); } }
        q.fillStyle = lin(q, 0, hy, 0, H, '#2a0c5a', '#06041e'); q.fillRect(0, hy, W, H - hy); q.globalCompositeOperation = 'lighter'; for (const [lw, a] of [[3.5, .16], [1, .75]]) { q.lineWidth = lw; for (let k = 0; k < 15; k++) { const y = hy + Math.pow(k / 14, 2) * (H - hy); q.strokeStyle = `rgba(90,200,255,${a})`; q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); } for (let k = -16; k <= 16; k++) { q.strokeStyle = `rgba(255,80,200,${a * .8})`; q.beginPath(); q.moveTo(W / 2 + k * 12, hy); q.lineTo(W / 2 + k * 72, H); q.stroke(); } } q.globalCompositeOperation = 'source-over';
      } else if (i === 1) {
        q.fillStyle = lin(q, 0, 0, 0, H * .7, '#1c1040', '#6a2464', '#e05a5a', '#ffc070'); q.fillRect(0, 0, W, H); stars(60, H * .25); const hy = H * .68, sx = W * .66, sy = H * .56; oval(q, sx, sy, 230, 230, rad(q, sx, sy, 230, 'rgba(255,230,150,.75)', 'rgba(255,150,80,.2)', 'rgba(255,120,80,0)')); oval(q, sx, sy, 38, 38, rad(q, sx, sy, 38, '#ffffff', '#fff0b0', '#ffc860'));
        for (let c = 0; c < 9; c++) { const cx = rnd() * W, cy = H * (.14 + rnd() * .38), k = .5 + rnd() * .9; for (let n = 0; n < 16; n++) { const x = cx + (rnd() - .5) * 150 * k, y = cy + (rnd() - .5) * 18 * k, r = (10 + rnd() * 18) * k; oval(q, x, y, r * 1.6, r * .7, lin(q, 0, y - r, 0, y + r, 'rgba(120,50,110,.32)', 'rgba(255,170,120,.34)')); } }
        [['#a84a6a', 70], ['#6a2c5c', 44]].forEach(([c, a], L) => { const p = [[0, hy]]; for (let x = 0; x <= W; x += 9) p.push([x, hy - a * (.25 + .5 * Math.abs(Math.sin(x * .014 + L * 2 + 1)) + .16 * Math.sin(x * .06 + L))]); p.push([W, hy]); shape(q, p, lin(q, 0, hy - a, 0, hy, c, lite(c, .22))); });
        q.fillStyle = lin(q, 0, hy, 0, H, '#ff9a6a', '#8a3060', '#1c0c34'); q.fillRect(0, hy, W, H - hy); for (let n = 0; n < 240; n++) { const t = Math.pow(rnd(), 1.6), y = hy + 2 + t * (H - hy), w = (4 + rnd() * 26) * (.4 + t), x = sx + (rnd() + rnd() - 1) * (30 + t * 190); q.fillStyle = `rgba(255,225,160,${.12 + rnd() * .4})`; q.fillRect(x - w / 2, y, w, .7 + t * 1.8); }
        shape(q, [[60, hy + 26], [104, hy + 26], [96, hy + 34], [68, hy + 34]], '#2a1030'); shape(q, [[82, hy - 30], [82, hy + 23], [54, hy + 23]], '#5a2450'); shape(q, [[85, hy - 24], [85, hy + 23], [106, hy + 23]], '#ffd0a0');
      } else if (i === 2) {
        q.fillStyle = lin(q, 0, 0, 0, H, '#3ae0e0', '#0c7a9a', '#063a62', '#021226'); q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'lighter'; for (let n = 0; n < 11; n++) { const x = rnd() * W * 1.2 - 40, w = 12 + rnd() * 42; q.fillStyle = lin(q, 0, 0, 0, H * .85, `rgba(190,255,240,${.1 + rnd() * .16})`, 'rgba(120,230,255,0)'); q.beginPath(); q.moveTo(x, -10); q.lineTo(x + w, -10); q.lineTo(x + w * 2.4 - 110, H * .9); q.lineTo(x - w - 130, H * .9); q.fill(); } q.globalCompositeOperation = 'source-over';
        for (let L = 0; L < 3; L++) { const base = H - 104 + L * 38, c = ['#0f5a7a', '#0a3a5c', '#05203c'][L], p = [[0, H]]; for (let x = 0; x <= W; x += 8) p.push([x, base - 34 * Math.abs(Math.sin(x * .019 + L * 1.7)) - 10 * Math.sin(x * .07 + L)]); p.push([W, H]); shape(q, p, c); for (let n = 0; n < 9; n++) { const x = rnd() * W, col = [['#ff7a8a', '#ffb05a', '#c07aff'], ['#e05a80', '#e08a3a', '#8a5ae0'], ['#7a2a5a', '#7a4a2a', '#4a2a8a']][L][n % 3], h = 26 + rnd() * 44; q.strokeStyle = col; q.lineCap = 'round'; const grow = (bx, by, a, l, d) => { if (!d) return; const nx = bx + Math.cos(a) * l, ny = by + Math.sin(a) * l; q.lineWidth = d * 1.6; q.beginPath(); q.moveTo(bx, by); q.lineTo(nx, ny); q.stroke(); oval(q, nx, ny, d * .8, d * .8, lite(col, .3)); grow(nx, ny, a - .3 - rnd() * .3, l * .74, d - 1); grow(nx, ny, a + .3 + rnd() * .3, l * .74, d - 1); }; grow(x, base + 6, -Math.PI / 2, h * .4, 4); } }
        for (let n = 0; n < 26; n++) { const x = rnd() * W, y = H * (.25 + rnd() * .5), s = 3 + rnd() * 5, c = ['#ffd24a', '#ff8a5a', '#8af0ff'][n % 3]; q.globalAlpha = .55; oval(q, x, y, s, s * .5, c); shape(q, [[x - s, y], [x - s * 1.7, y - s * .5], [x - s * 1.7, y + s * .5]], c); q.globalAlpha = 1; }
      } else {
        q.fillStyle = lin(q, 0, 0, 0, H, '#050620', '#141a58', '#2c2a78', '#6a5ab0'); q.fillRect(0, 0, W, H); stars(260, H * .7); q.globalCompositeOperation = 'lighter';
        [['#3affb0', .3], ['#5a9cff', .4], ['#c06aff', .24]].forEach(([c, y0], b) => { for (let x = -10; x < W + 10; x += 2) { const y = H * y0 + Math.sin(x * .016 + b * 2.1) * 42 + Math.sin(x * .045 + b) * 12, h = 90 + Math.sin(x * .05 + b) * 40 + rnd() * 24; q.fillStyle = lin(q, 0, y - h, 0, y + 12, rgba(c, 0), rgba(c, .28), rgba(c, 0)); q.fillRect(x, y - h, 2.4, h + 12); } }); q.globalCompositeOperation = 'source-over';
        for (let L = 0; L < 3; L++) { const base = H - 130 + L * 46, c = ['#5a62b0', '#2f3680', '#10143e'][L], p = [[0, H]]; for (let x = 0; x <= W; x += 10) p.push([x, base - 30 * Math.sin(x * .013 + L * 2.4) - 8 * Math.sin(x * .05)]); p.push([W, H]); shape(q, p, lin(q, 0, base - 34, 0, H, lite(c, .5), c)); for (let n = 0; n < 16; n++) { const x = rnd() * W, y = base - 30 * Math.sin(x * .013 + L * 2.4) + 8, h = (20 + rnd() * 26) * (1 + L * .45); for (let s = 0; s < 4; s++) { const yy = y - h * s * .23, w = h * (.32 - s * .06); shape(q, [[x - w, yy], [x, yy - h * .4], [x + w, yy]], dark(c, .35)); shape(q, [[x - w * .9, yy - 1], [x, yy - h * .4], [x + w * .1, yy - h * .2]], 'rgba(225,240,255,.6)'); } } }
      }
      q.fillStyle = 'rgba(4,5,24,.5)'; q.fillRect(0, 0, W, H); q.fillStyle = lin(q, 0, 0, 0, H * .62, 'rgba(4,5,24,.4)', 'rgba(4,5,24,0)'); q.fillRect(0, 0, W, H);
    }, 2, 0, 0));

    const box = (q, x, y, w, h, r) => { q.beginPath(); q.roundRect(x, y, w, h, r); };
    const rr = (x, y, w, h, r) => box(g, x, y, w, h, r);
    // Mattoncini di vetro sfaccettato, argento spazzolato (si incrina) e oro cesellato.
    const brickSpr = (k, c, w, h, crack) => memo('br' + k + w.toFixed(1) + crack, () => sprite(w + 4, h + 4, q => {
      q.translate(-w / 2, -h / 2); const r = 3;
      if (k === 'G') {
        q.fillStyle = lin(q, 0, 0, 0, h, '#fff8c8', '#f0be3a', '#a86a10', '#e8b040'); box(q, 0, 0, w, h, r); q.fill(); q.strokeStyle = '#5a3406'; q.lineWidth = .7; box(q, 2.4, 2.4, w - 4.8, h - 4.8, 1.6); q.stroke(); q.strokeStyle = 'rgba(255,250,200,.9)'; q.lineWidth = .6; box(q, .5, .5, w - 1, h - 1, r); q.stroke(); shape(q, [[w / 2, 3.2], [w / 2 + 4, h / 2], [w / 2, h - 3.2], [w / 2 - 4, h / 2]], lin(q, 0, 3, 0, h - 3, '#ffffff', '#ffd23a', '#8a4a08'), '#6a3c08', .4); [[4, h / 2], [w - 4, h / 2]].forEach(([x, y]) => { oval(q, x, y, 1.3, 1.3, '#5a3406'); oval(q, x - .3, y - .4, .6, .6, '#fff4b0'); });
      } else if (k === 's') {
        q.fillStyle = lin(q, 0, 0, 0, h, '#ffffff', '#b8c4d8', '#6a7690', '#a0acc4'); box(q, 0, 0, w, h, r); q.fill(); q.save(); q.clip(); const rnd = seeded(5); for (let i = 0; i < 26; i++) { q.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '30,40,70'},.13)`; q.fillRect(0, rnd() * h, w, .5); } shape(q, [[w * .2, 0], [w * .42, 0], [w * .26, h], [w * .04, h]], 'rgba(255,255,255,.4)'); q.restore(); q.strokeStyle = 'rgba(255,255,255,.85)'; q.lineWidth = .6; box(q, .4, .4, w - .8, h - .8, r); q.stroke(); [[3, 3], [w - 3, 3], [3, h - 3], [w - 3, h - 3]].forEach(([x, y]) => oval(q, x, y, .8, .8, '#46506a'));
        if (crack) { q.strokeStyle = '#1c2236'; q.lineWidth = .9; q.beginPath(); q.moveTo(w * .5, 0); q.lineTo(w * .42, h * .35); q.lineTo(w * .6, h * .55); q.lineTo(w * .48, h); q.moveTo(w * .42, h * .35); q.lineTo(w * .14, h * .6); q.moveTo(w * .6, h * .55); q.lineTo(w * .88, h * .3); q.stroke(); }
      } else {
        q.fillStyle = lin(q, 0, 0, 0, h, lite(c, .35), c, dark(c, .28)); box(q, 0, 0, w, h, r); q.fill(); q.save(); q.clip(); shape(q, [[0, 0], [w, 0], [w - 4, 3.4], [4, 3.4]], 'rgba(255,255,255,.62)'); shape(q, [[0, 0], [4, 3.4], [4, h - 3.4], [0, h]], 'rgba(255,255,255,.26)'); shape(q, [[w, 0], [w, h], [w - 4, h - 3.4], [w - 4, 3.4]], 'rgba(0,0,20,.28)'); shape(q, [[0, h], [4, h - 3.4], [w - 4, h - 3.4], [w, h]], 'rgba(0,0,20,.42)');
        q.fillStyle = rad(q, w * .5, h * .72, w * .5, rgba(lite(c, .55), .85), rgba(c, 0)); q.fillRect(4, 3.4, w - 8, h - 6.8); shape(q, [[w * .22, 3.4], [w * .4, 3.4], [w * .3, h - 3.4], [w * .12, h - 3.4]], 'rgba(255,255,255,.3)'); q.restore(); q.strokeStyle = rgba(lite(c, .6), .9); q.lineWidth = .5; box(q, .3, .3, w - .6, h - .6, r); q.stroke();
      }
    }, 5));
    const drawBrick = b => {
      const w = b.w - 1, h = b.h - .6, x = b.x + b.w / 2, y = b.y + b.h / 2, full = 2 + Math.floor((level - 1) / 8);
      put(brickSpr(b.k, b.color, w, h, b.k === 's' && b.hp < full ? 1 : 0), x, y);
      const sh = (time * 150 - b.x - b.y * 1.4) % 900, m = ((sh + 900) % 900) - 40; if (m > -20 && m < b.w + 10) { g.save(); rr(b.x + .5, b.y + .5, w, h, 3); g.clip(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, b.x + m - 7, 0, b.x + m + 7, 0, 'rgba(255,255,255,0)', `rgba(255,255,255,${b.gold || b.k === 's' ? .75 : .4})`, 'rgba(255,255,255,0)'); g.fillRect(b.x, b.y, b.w, b.h); g.restore(); }
      if (b.flashT > 0) { g.fillStyle = `rgba(255,255,255,${b.flashT * 3.2})`; rr(b.x + .5, b.y + .5, w, h, 3); g.fill(); halo(x, y, 26, '#ffffff', b.flashT * 2.4); }
    };
    const drawBall = (b, hot) => {
      b.tr = b.tr || []; b.tr.unshift([b.x, b.y]); if (b.tr.length > 11) b.tr.pop(); const c = slow ? '#ffb05a' : hot ? '#ff5a5a' : '#6ab8ff';
      if (!b.on) b.tr.forEach(([x, y], i) => halo(x, y, (R + 6) * (1 - i / 12), c, .5 * (1 - i / 11))); halo(b.x, b.y, 17, c, .75);
      put(memo('ball', () => sprite(16, 16, q => { oval(q, 0, 0, R + .3, R + .3, rad(q, -1.8, -2.2, 9, '#ffffff', '#dfeaff', '#7f9ae0', '#26356e')); q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = .5; q.beginPath(); q.arc(0, 0, R - .4, .3, 1.5); q.stroke(); oval(q, -1.9, -2.2, 1.5, 1.1, '#ffffff', -.7); }, 6)), b.x, b.y);
    };
    const drawPad = () => {
      const x = pad.x, w = pad.w, L = x - w / 2, c = pad.mode === 'laser' ? '#ff4a3a' : pad.mode === 'catch' ? '#4ae06a' : w > 90 ? '#6a7aff' : '#25c4f0', p = .5 + .5 * Math.sin(time * 6);
      halo(x, PAD_Y + PAD_H, w * .8, c, .5 + p * .15); g.fillStyle = 'rgba(0,0,14,.4)'; rr(L + 3, PAD_Y + 5, w, PAD_H, 6); g.fill();
      g.fillStyle = lin(g, 0, PAD_Y, 0, PAD_Y + PAD_H, '#ffffff', '#c0cce8', '#5a688e', '#2a3256'); rr(L, PAD_Y, w, PAD_H, 6); g.fill();
      g.fillStyle = lin(g, 0, PAD_Y + 2, 0, PAD_Y + PAD_H - 2, lite(c, .75), c, dark(c, .45)); rr(L + 13, PAD_Y + 2.4, w - 26, PAD_H - 4.8, 3); g.fill(); g.save(); g.clip(); g.fillStyle = `rgba(255,255,255,${.35 + p * .3})`; for (let i = 0; i < w / 9; i++) { const xx = L + 13 + ((i * 9 + time * 26) % (w - 20)); shape(g, [[xx, PAD_Y + 2], [xx + 3, PAD_Y + 2], [xx, PAD_Y + PAD_H], [xx - 3, PAD_Y + PAD_H]], `rgba(255,255,255,${.2 + p * .12})`); } g.restore();
      [L, L + w - 11].forEach((xx, i) => { g.fillStyle = lin(g, 0, PAD_Y, 0, PAD_Y + PAD_H, '#ffb0a0', '#e5413b', '#7a1414'); rr(xx, PAD_Y, 11, PAD_H, 5.5); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; rr(xx + 3, PAD_Y + 1.8, 5, 1.8, .9); g.fill(); halo(xx + 5.5, PAD_Y + PAD_H + 3, 9, '#ff8a2e', .5 + p * .4); });
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = .7; rr(L + .4, PAD_Y + .4, w - .8, PAD_H - .8, 6); g.stroke();
      if (pad.mode === 'laser') [L + 6, L + w - 6].forEach(xx => { g.fillStyle = lin(g, xx - 3, 0, xx + 3, 0, '#5a6488', '#f0f4ff', '#5a6488'); rr(xx - 2.6, PAD_Y - 7, 5.2, 9, 1.6); g.fill(); halo(xx, PAD_Y - 8, 8 + laserCd * 40, '#ff6a4a', .9); });
      if (pad.mode === 'catch') { g.strokeStyle = 'rgba(140,255,160,.85)'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 20; i++) { const xx = L + 6 + (w - 12) * i / 20, yy = PAD_Y - 1.5 + Math.sin(i * 1.7 + time * 14) * 1.7; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
    };
    const drawFoe = e => {
      const k = Math.abs(e.id || 0) % 3, c = ['#d06aff', '#4ae0ff', '#ffb84a'][k]; halo(e.x, e.y, 27, c, .65); g.save(); g.translate(e.x, e.y); const n = [6, 4, 3][k], S = 11.5, a = e.t * 1.7;
      const v = Array.from({ length: n }, (_, i) => [Math.cos(a + i / n * TAU2) * S, Math.sin(a + i / n * TAU2) * S * .62 + 2]), top = [0, -13], bot = [0, 13]; [bot, top].forEach((pt, j) => v.forEach((p, i) => { const r = v[(i + 1) % n], sh = (Math.cos(a + (i + .5) / n * TAU2 + 2.4) + 1) / 2; shape(g, [p, r, pt], rgba(mix(dark(c, .45), lite(c, .75), sh * (j ? 1 : .55)), .8), 'rgba(255,255,255,.65)', .6); })); halo(0, 0, 8, '#ffffff', .75); g.restore();
    };
    const drawCap = c => {
      const d = CAP[c.k][0]; halo(c.x, c.y, 27, d, .6); g.save(); g.translate(c.x, c.y); g.rotate(Math.sin(c.t * 4) * .12); g.fillStyle = lin(g, 0, -8, 0, 8, lite(d, .75), d, dark(d, .5)); rr(-15, -7.5, 30, 15, 7.5); g.fill(); g.save(); g.clip(); for (let i = -1; i < 2; i++) { const y = ((c.t * 16) % 15) + i * 15 - 7.5; g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-15, y, 30, 4); } g.fillStyle = 'rgba(255,255,255,.6)'; rr(-11, -6, 22, 3, 1.5); g.fill(); g.restore(); g.strokeStyle = '#ffffff'; g.lineWidth = 1; rr(-15, -7.5, 30, 15, 7.5); g.stroke(); text(c.k, 0, -6, 12, 'center', '#ffffff'); g.restore();
    };
    const drawShards = () => shards.forEach(p => { g.save(); g.globalAlpha = clamp((p.life - p.t) * 2.4, 0, 1); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.t * p.w)); shape(g, p.p, lin(g, -p.s, -p.s, p.s, p.s, lite(p.c, .7), p.c, dark(p.c, .3)), 'rgba(255,255,255,.55)', .4); g.restore(); });
    const drawFrame = () => {
      const metal = ['#8a9ae0', '#e08aa8', '#6ad8d0', '#a08af0'][THK()], y0 = WALL_T - 10, pipe = (x, y, h) => { g.fillStyle = lin(g, x, 0, x + SIDE, 0, dark(metal, .6), lite(metal, .6), metal, dark(metal, .75)); g.fillRect(x, y, SIDE, h); for (let yy = Math.ceil(y / 46) * 46; yy < y + h; yy += 46) { g.fillStyle = lin(g, x, 0, x + SIDE, 0, dark(metal, .35), '#ffffff', dark(metal, .5)); g.fillRect(x - .5, yy, SIDE + 1, 5); halo(x + SIDE / 2, yy + 22, 7, metal, .4 + .4 * Math.sin(time * 3 - yy * .03)); } };
      pipe(0, y0, H); if (exitOpen) { pipe(W - SIDE, y0, PAD_Y - 40 - y0); pipe(W - SIDE, PAD_Y + PAD_H + 20, H); const cy = PAD_Y - 14; halo(W, cy + 5, 62 + Math.sin(time * 8) * 6, '#ff4ad0', 1); for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(255,${120 + i * 28},240,${.9 - i * .14})`; g.lineWidth = 2; g.beginPath(); g.ellipse(W - 2, cy + 5, 5 + ((time * 14 + i * 5) % 24), 10 + ((time * 22 + i * 7) % 30), 0, Math.PI / 2, Math.PI * 1.5); g.stroke(); } } else pipe(W - SIDE, y0, H);
      g.fillStyle = lin(g, 0, y0, 0, WALL_T, lite(metal, .7), metal, dark(metal, .7)); g.fillRect(0, y0, W, 10); for (let x = 18; x < W; x += 36) { oval(g, x, y0 + 5, 1.5, 1.5, dark(metal, .7)); oval(g, x - .4, y0 + 4.6, .6, .6, '#ffffff'); }
      [W * .3, W * .7].forEach(x => { g.fillStyle = '#070a24'; g.fillRect(x - 17, y0, 34, 10); const o = enemies.some(e => e.y < WALL_T + 26 && Math.abs(e.x - x) < 40) ? 15 : 0; g.fillStyle = lin(g, 0, y0, 0, WALL_T, '#ffe08a', '#c88018'); g.fillRect(x - 17 - o, y0 + 1.5, 16, 7); g.fillRect(x + 1 + o, y0 + 1.5, 16, 7); if (o) halo(x, WALL_T, 26, '#ff8a4a', .8); });
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, SIDE, 0, SIDE + 14, 0, rgba(metal, .28), rgba(metal, 0)); g.fillRect(SIDE, WALL_T, 14, H); g.fillStyle = lin(g, W - SIDE - 14, 0, W - SIDE, 0, rgba(metal, 0), rgba(metal, .28)); g.fillRect(W - SIDE - 14, WALL_T, 14, H); g.fillStyle = lin(g, 0, WALL_T, 0, WALL_T + 14, rgba(metal, .28), rgba(metal, 0)); g.fillRect(SIDE, WALL_T, W - SIDE * 2, 14); g.restore();
    };
    const ambient = () => { const k = state === 'title' ? 0 : THK(); for (let i = 0; i < 22; i++) { const s = .5 + (i % 5) * .3, up = k === 3 ? 1 : -1, x = ((i * 97) % W) + Math.sin(time * .8 + i) * 12, y = ((((i * 211) + up * time * (12 + s * 20)) % H) + H) % H; if (k === 2) { g.strokeStyle = 'rgba(210,255,255,.55)'; g.lineWidth = .8; g.beginPath(); g.arc(x, y, 1.6 + s * 2.4, 0, TAU2); g.stroke(); oval(g, x - s, y - s, .8, .8, 'rgba(255,255,255,.8)'); } else halo(x, y, 2.5 + s * 3, ['#ff7ad8', '#ffd08a', '#ffffff', '#ffffff'][k], .35 + .3 * Math.sin(time * 3 + i)); } };

    let bgNow = 0, bgWas = 0, bgMix = 1, seen = 0;
    const render = () => {
      const now = performance.now() / 1000, dt = clamp(now - seen, 0, .05), k = state === 'title' ? 0 : THK(); seen = now; if (k !== bgNow) { bgWas = bgNow; bgNow = k; bgMix = 0; } bgMix = Math.min(1, bgMix + dt);
      if (bgMix < 1) g.drawImage(backdrop(bgWas).c, 0, 0, W, H); g.globalAlpha = bgMix; g.drawImage(backdrop(bgNow).c, 0, 0, W, H); g.globalAlpha = 1; ambient();
      if (state === 'title') {
        const T = H * .16; halo(W / 2, T + 60, 210, '#ff3c8a', .55); logo('BRICK', W / 2, T, 72, ['#ffffff', '#ffd0a0', '#ff5a3a', '#b01a4a'], '#ff2a6a'); logo('RUSH', W / 2, T + 72, 72, ['#ffffff', '#c0f4ff', '#3aa8ff', '#3a2ac0'], '#2a5cff');
        ['w', 'o', 'c', 'g', 'r', 'b', 'm', 'y'].forEach((c, i) => { const y = T + 180 + Math.sin(now * 3 + i * .7) * 7; halo(W / 2 + (i - 3.5) * 36, y, 24, BR[c][0], .4); put(brickSpr(c, BR[c][0], 25.65, 12.4, 0), W / 2 + (i - 3.5) * 36, y, 0, 1.25); });
        const bx = W / 2 + Math.sin(now * 1.3) * 120, by = T + 340 - Math.abs(Math.sin(now * 2.6)) * 84; const keep = [pad.x, PAD_Y]; drawBall(tBall = Object.assign(tBall, { x: bx, y: by, on: false })); pad.x = W / 2 + Math.sin(now * 1.3) * 112; PAD_Y = T + 352; drawPad(); [pad.x, PAD_Y] = keep;
        if (((performance.now() / 500) | 0) % 2 === 0) text('TOCCA PER INIZIARE', W / 2, T + 214, 17, 'center', '#ffe14a');
        if (saved() > 1) { text('TOCCA: CONTINUA DAL QUADRO ' + saved(), W / 2, T + 238, 12, 'center', '#8df084'); text('SELECT: RICOMINCIA', W / 2, T + 255, 11, 'center', '#c4d0f4'); }
        text('TRASCINA PER MUOVERE · TOCCA PER LANCIARE', W / 2, T + 392, 11, 'center', '#dfe6ff'); text('RECORD ' + hi, W / 2, T + 416, 14, 'center'); put(vignette(), 0, 0); return;
      }
      g.fillStyle = 'rgba(0,0,16,.38)'; bricks.forEach(b => { rr(b.x + 4, b.y + 5, b.w, b.h, 3); g.fill(); }); bricks.forEach(drawBrick);
      enemies.forEach(e => { if (e.id === undefined) e.id = Math.floor(e.t * 7); drawFoe(e); }); caps.forEach(drawCap);
      bolts.forEach(b => { halo(b.x, b.y + 5, 14, '#ff4a2a', .9); g.fillStyle = lin(g, 0, b.y - 4, 0, b.y + 16, '#ffffff', '#ff8a6a', 'rgba(255,60,30,0)'); rr(b.x - 1.7, b.y - 4, 3.4, 20, 1.7); g.fill(); });
      drawShards(); blasts.forEach(drawBlast); drawPad(); balls.forEach(b => drawBall(b, hits > 60)); put(vignette(), 0, 0); drawFrame();
      g.globalAlpha = 1; text('PUNTI ' + score, 12, 8, 14); text('QUADRO ' + level, W / 2, 8, 14, 'center', '#ffe99a'); text('RECORD ' + hi, 12, 28, 10, 'left', '#c4d0f4');
      for (let i = 0; i < lives - 1 && i < 6; i++) { const x = W - 34 - (i % 3) * 28, y = 12 + Math.floor(i / 3) * 12; halo(x + 12, y + 4, 15, '#25c4f0', .5); g.fillStyle = lin(g, 0, y, 0, y + 7, '#ffffff', '#25c4f0', '#0a4a70'); rr(x, y, 24, 7, 3.5); g.fill(); g.fillStyle = '#e5413b'; rr(x, y, 6, 7, 3); g.fill(); rr(x + 18, y, 6, 7, 3); g.fill(); }
      if (balls.some(b => b.on) && state === 'play' && introT <= 0) text('TOCCA PER LANCIARE', W / 2, PAD_Y - 60, 14, 'center', `rgba(255,225,74,${.75 + .25 * Math.sin(time * 6)})`);
      if (introT > 0) { const y = H * .55; g.fillStyle = lin(g, 0, 0, W, 0, 'rgba(5,6,28,0)', 'rgba(5,6,28,.85)', 'rgba(5,6,28,.85)', 'rgba(5,6,28,0)'); g.fillRect(SIDE, y - 16, W - SIDE * 2, 78); g.fillStyle = lin(g, 0, 0, W, 0, 'rgba(255,220,90,0)', '#ffe08a', 'rgba(255,220,90,0)'); g.fillRect(SIDE, y - 16, W - SIDE * 2, 1.4); g.fillRect(SIDE, y + 61, W - SIDE * 2, 1.4); fitText('QUADRO ' + level, y - 4, 30, '#ffffff', '#ffe14a', '#ff8a2e'); text(THEMES[THK()].name, W / 2, y + 36, 14, 'center', '#cfe2ff'); }
      if (msgT > 0 && introT <= 0) { g.globalAlpha = Math.min(1, msgT * 3); halo(W / 2, H * .5 + 12, 140, '#ff9a2e', .35 * Math.min(1, msgT)); g.globalAlpha = Math.min(1, msgT * 3); fitText(msg, H * .5, 26, '#ffffff', '#ffe14a', '#ff8a2e'); g.globalAlpha = 1; }
      if (state === 'pause') banner(['PAUSA', 'START']);
      if (state === 'over') banner(['GAME OVER', 'PUNTI ' + score, 'TOCCA']);
    };
    let tBall = {};

    bricks = []; resetBall();
    return {
      onPress: act, onPointer,
      onResize(w,h) { const sx=(w-SIDE*2)/(W-SIDE*2),sy=(h-PAD_BOTTOM_OFFSET-WALL_T)/(PAD_Y-WALL_T),oldBW=BW;W=w;H=h;PAD_Y=H-PAD_BOTTOM_OFFSET;BW=(W-SIDE*2)/COLS;pad.x=SIDE+(pad.x-SIDE)*sx;
        bricks.forEach(b=>{b.x=SIDE+(b.x-SIDE)/oldBW*BW;b.w=BW-1.5;});
        for(const list of [balls,caps,enemies,bolts]) for(const b of list){b.x=SIDE+(b.x-SIDE)*sx;b.y=WALL_T+(b.y-WALL_T)*sy;if('vx'in b){b.vx*=sx;b.vy*=sy;}}
        target=null;touching=false;
      },
      onHide() { if (state === 'play') state = 'pause'; touching = false; },
      update, render,
      debug: { newGame, get layouts() { return LV; }, get theme() { return theme().name; }, get state() { return state; }, get bricks() { return bricks; }, get balls() { return balls; }, get ball() { return balls[0]; }, get pad() { return pad; }, get score() { return score; }, get lives() { return lives; }, get level() { return level; }, get caps() { return caps; }, power, launch, goLevel(n) { level = n; startLevel(); }, get enemies() { return enemies; } },
    };
  },
});
