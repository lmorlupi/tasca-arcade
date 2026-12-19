registerGame({
  id: 'abisso',
  title: 'ABISSO',
  author: 'Tasca Arcade',
  license: 'MIT',
  color: '#1f9bd6',
  blurb: 'Comanda un sottomarino: affonda le navi in superficie con i siluri, schiva le cariche di profondità e risali per respirare. A siluro, B impulso sonar.',
  inputs: ['CROCE + A/B', 'OSSIGENO', 'TRASCINA'],
  size: [360, 640],
  bg: '#04101e',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    const W = cv.width, H = cv.height, SEA = 104, BOT = H - 40;
    const TYPES = {
      pat: { w: 46, hp: 1, sp: 78, drop: 2.3, n: 1, pts: 100, col: '#d8dde8', cab: '#7a8aa8' },
      car: { w: 78, hp: 2, sp: 42, drop: 2.6, n: 2, pts: 250, col: '#c97a4a', cab: '#8a4a2a' },
      cac: { w: 58, hp: 1, sp: 125, drop: 1.9, n: 3, pts: 200, col: '#9ab0c8', cab: '#4a6a8a' },
    };
    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, hull = 3, wave = 1, time = 0, extra = 0, bannerT = 0, bannerTxt = '';
    let sub, torps, ships, charges, mines, crates, rings, bubbles, boss, sunk, quota, spawnT, mineT, o2, sonar, fireT, pw, current, curT, target = null, o2hurt = 0, clearT = 0;
    const fish = Array.from({ length: 12 }, () => ({ x: Math.random() * W, y: 200 + Math.random() * (H - 280), s: 8 + Math.random() * 8, v: 14 + Math.random() * 18, ph: Math.random() * 6 }));
    const motes = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: SEA + Math.random() * (H - SEA), s: Math.random() * 1.5 + .4 }));
    const isBoss = () => wave % 3 === 0;
    const ring = (x, y, color, r1, life = .5, w = 3) => rings.push({ x, y, color, r1, life, t: 0, w });
    const addPts = (n, x, y) => { score += n; if (x !== undefined) api.fx.text(x, y, '+' + n, { color: '#ffe27a', size: 14 }); if (score > hi) { hi = score; api.store.set('hi', hi); } if (score >= extra + 3000) { extra += 3000; if (hull < 5) { hull++; api.fx.text(W / 2, H / 2, 'SCAFO RIPARATO', { color: '#7dffb0', size: 16 }); api.beep(880, .25, 'triangle', .16); } } };

    const spawnWave = () => {
      ships = []; charges = []; mines = []; torps = []; crates = crates || []; boss = null; sunk = 0; spawnT = 1; mineT = 4; clearT = 0;
      quota = isBoss() ? 1 : 4 + wave * 2;
      if (isBoss()) { const hp = 14 + Math.floor(wave / 3) * 4; boss = { x: W / 2, hp, max: hp, dir: 1, dropT: 1.5, sumT: 6, w: 120 }; }
      bannerTxt = isBoss() ? 'LA CORAZZATA' : 'MISSIONE ' + wave; bannerT = 1.7;
    };
    const newGame = () => {
      score = 0; hull = 3; wave = 1; time = 0; extra = 0; api.fx.clear();
      sub = { x: W / 2, y: 340, inv: 1.5 }; o2 = 100; sonar = 0; fireT = 0; pw = { tri: 0 }; rings = []; bubbles = []; crates = []; current = 0; curT = 6; target = null; o2hurt = 0;
      state = 'play'; spawnWave();
    };
    const hurt = (why) => {
      if (sub.inv > 0) return;
      hull--; sub.inv = 1.8; pw.tri = 0; api.fx.shake(9, .4); api.fx.flash('#ff5a4a', .25, .45); api.haptic(50); api.beep(90, .45, 'sawtooth', .28);
      api.fx.burst(sub.x, sub.y, { n: 24, color: '#ffb02e', speed: 200, life: .7, size: 3, glow: true }); ring(sub.x, sub.y, '#ffb02e', 60, .5, 4);
      if (hull <= 0) { state = 'over'; api.beep(60, .8, 'sawtooth', .3); }
    };
    const addShip = (type) => {
      const t = TYPES[type], dir = Math.random() < .5 ? 1 : -1;
      ships.push({ type, x: dir > 0 ? -t.w : W + t.w, dir, hp: t.hp, dropT: 0.6 + Math.random() * t.drop, speed: t.sp * (1 + wave * 0.03) });
    };
    const dropCharge = (x) => charges.push({ x, y: SEA + 4, vy: 55 + wave * 3, det: 190 + Math.random() * (BOT - 260), t: 0 });
    const explode = (c) => {
      api.fx.burst(c.x, c.y, { n: 16, color: '#8fd8ff', speed: 150, life: .55, size: 3, glow: true }); ring(c.x, c.y, '#8fd8ff', 46, .4, 3); api.beep(120, .18, 'sawtooth', .12);
      if (Math.hypot(c.x - sub.x, c.y - sub.y) < 40) hurt();
    };

    const update = (dt) => {
      time += dt;
      fish.forEach(f => { f.x += f.v * dt; if (f.x > W + 20) { f.x = -20; f.y = 200 + Math.random() * (H - 280); } });
      motes.forEach(m => { m.y -= m.s * 8 * dt; if (m.y < SEA) { m.y = H; m.x = Math.random() * W; } });
      if (state !== 'play') return;
      bannerT = Math.max(0, bannerT - dt);
      rings && rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < r.life);
      bubbles.forEach(b => { b.y -= 40 * dt; b.x += Math.sin(time * 4 + b.ph) * 8 * dt; b.t += dt; }); bubbles = bubbles.filter(b => b.y > SEA && b.t < 1.5);
      pw.tri = Math.max(0, pw.tri - dt); sonar = Math.max(0, sonar - dt); sub.inv = Math.max(0, sub.inv - dt);

      // corrente
      curT -= dt; if (curT <= 0) { current = [0, -45, 45, 0][Math.floor(Math.random() * 4)]; curT = 6 + Math.random() * 4; }
      // sottomarino
      const mx = (held.right ? 1 : 0) - (held.left ? 1 : 0), my = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (target) { sub.x += Math.max(-220 * dt, Math.min(220 * dt, target.x - sub.x)); sub.y += Math.max(-220 * dt, Math.min(220 * dt, target.y - sub.y)); }
      sub.x += (mx * 170 + current) * dt; sub.y += my * 140 * dt;
      sub.x = Math.max(28, Math.min(W - 28, sub.x)); sub.y = Math.max(SEA + 20, Math.min(BOT, sub.y));
      if (Math.random() < dt * 6) bubbles.push({ x: sub.x - 20 * Math.sign(mx || 1), y: sub.y - 4, ph: Math.random() * 6, t: 0 });
      // ossigeno
      if (sub.y < SEA + 52) o2 = Math.min(100, o2 + 45 * dt); else o2 = Math.max(0, o2 - 1.5 * dt * (1 + wave * 0.04));
      if (o2 <= 0) { o2hurt += dt; if (o2hurt >= 3) { o2hurt = 0; hurt(); api.fx.text(sub.x, sub.y - 20, 'OSSIGENO!', { color: '#ff7a7a', size: 13 }); } } else o2hurt = 0;
      // siluri
      fireT -= dt;
      if (held.a && fireT <= 0 && torps.length < (pw.tri > 0 ? 9 : 3)) {
        const angs = pw.tri > 0 ? [-.14, 0, .14] : [0];
        angs.forEach(a => torps.push({ x: sub.x, y: sub.y - 12, vx: Math.sin(a) * 340, vy: -Math.cos(a) * 340 }));
        fireT = .36; api.beep(260, .08, 'triangle', .1);
      }
      torps.forEach(t => { t.x += t.vx * dt; t.y += t.vy * dt; if (Math.random() < .5) bubbles.push({ x: t.x, y: t.y + 8, ph: Math.random() * 6, t: .9 }); });
      // sonar
      if (held.b && sonar <= 0) {
        sonar = 4; ring(sub.x, sub.y, '#9fe8ff', 110, .6, 4); api.beep(700, .25, 'sine', .14); api.haptic(15);
        charges = charges.filter(c => { if (Math.hypot(c.x - sub.x, c.y - sub.y) < 110) { addPts(5, c.x, c.y); api.fx.burst(c.x, c.y, { n: 6, color: '#9fe8ff', speed: 90, life: .3, size: 2 }); return false; } return true; });
        mines = mines.filter(m => { if (Math.hypot(m.x - sub.x, m.y - sub.y) < 110) { addPts(10, m.x, m.y); api.fx.burst(m.x, m.y, { n: 10, color: '#ff9a5a', speed: 120, life: .4, size: 2.5 }); return false; } return true; });
      }
      // navi
      const wantShips = !isBoss() ? sunk + ships.length < quota : false;
      spawnT -= dt;
      if (spawnT <= 0 && wantShips && ships.length < 2 + Math.min(3, Math.floor(wave / 2))) {
        const r = Math.random(); addShip(wave >= 4 && r < .3 ? 'cac' : wave >= 2 && r < .55 ? 'car' : 'pat'); spawnT = Math.max(.8, 2.4 - wave * .1);
      }
      ships.forEach(s => {
        const t = TYPES[s.type]; s.x += s.dir * s.speed * dt;
        s.dropT -= dt;
        if (s.dropT <= 0 && s.x > 10 && s.x < W - 10) { for (let i = 0; i < t.n; i++) setTimeout(() => state === 'play' && dropCharge(s.x + (i - (t.n - 1) / 2) * 14 * 0 + 0), i * 220); s.dropT = t.drop * (0.8 + Math.random() * .5); api.beep(180, .05, 'square', .06); }
        if ((s.dir > 0 && s.x > W + t.w) || (s.dir < 0 && s.x < -t.w)) s.gone = true;
      });
      if (ships.some(s => s.gone)) { ships = ships.filter(s => !s.gone); }
      // corazzata
      if (boss) {
        boss.x += boss.dir * 38 * dt; if (boss.x > W - 70) boss.dir = -1; if (boss.x < 70) boss.dir = 1;
        boss.dropT -= dt;
        if (boss.dropT <= 0) { for (let i = -1; i <= 1; i++) setTimeout(() => state === 'play' && boss && dropCharge(boss.x + i * 38), (i + 1) * 160); boss.dropT = Math.max(1.1, 2.3 - wave * .05); }
        boss.sumT -= dt; if (boss.sumT <= 0 && ships.length < 2) { addShip('pat'); boss.sumT = 7; }
      }
      // cariche
      charges.forEach(c => { c.y += c.vy * dt; c.t += dt; });
      charges = charges.filter(c => {
        if (c.y >= c.det || Math.hypot(c.x - sub.x, c.y - sub.y) < 14) { explode(c); return false; }
        return true;
      });
      // mine alla deriva
      mineT -= dt; if (mineT <= 0 && wave >= 2) { mines.push({ x: 30 + Math.random() * (W - 60), y: H + 10, ph: Math.random() * 6 }); mineT = Math.max(3, 8 - wave * .4); }
      mines.forEach(m => { m.y -= 22 * dt; m.x += Math.sin(time + m.ph) * 10 * dt; });
      mines = mines.filter(m => {
        if (m.y < SEA + 10) return false;
        if (Math.hypot(m.x - sub.x, m.y - sub.y) < 20) { api.fx.burst(m.x, m.y, { n: 18, color: '#ff9a5a', speed: 170, life: .6, size: 3, glow: true }); hurt(); return false; }
        return true;
      });
      // siluri contro bersagli
      torps.forEach(t => {
        if (t.dead) return;
        if (t.y < SEA + 6) {
          if (boss && Math.abs(t.x - boss.x) < boss.w / 2) {
            t.dead = true; boss.hp--; api.fx.burst(t.x, SEA, { n: 12, color: '#ffb02e', speed: 150, life: .5, size: 3, glow: true }); api.fx.shake(3, .12); api.beep(100, .12, 'sawtooth', .16);
            if (boss.hp <= 0) { addPts(2000 + wave * 200, boss.x, SEA - 30); api.fx.burst(boss.x, SEA - 10, { n: 80, color: '#ffd27a', speed: 300, life: 1, size: 4, glow: true }); ring(boss.x, SEA, '#ffd27a', 200, .9, 6); api.fx.shake(14, .7); api.fx.flash('#ffffff', .3, .6); crates.push({ x: boss.x - 24, y: SEA, type: 'T', t: 0 }, { x: boss.x + 24, y: SEA, type: 'O', t: 0 }); boss = null; sunk = quota; charges = []; }
            return;
          }
          for (const s of ships) {
            const w = TYPES[s.type].w;
            if (!s.dead && Math.abs(t.x - s.x) < w / 2 + 3) {
              t.dead = true; s.hp--;
              if (s.hp <= 0) {
                s.dead = true; sunk++; addPts(TYPES[s.type].pts, s.x, SEA - 20); api.fx.burst(s.x, SEA - 8, { n: 26, color: '#ffb02e', speed: 190, life: .7, size: 3, glow: true }); ring(s.x, SEA, '#ffb02e', 80, .6, 4); api.fx.shake(5, .25); api.beep(110, .3, 'sawtooth', .16);
                if (Math.random() < .22) crates.push({ x: s.x, y: SEA, type: Math.random() < .55 ? 'T' : 'O', t: 0 });
              } else { api.fx.burst(t.x, SEA, { n: 8, color: '#ffe9a8', speed: 110, life: .4, size: 2.5 }); api.beep(200, .1, 'square', .12); }
              break;
            }
          }
          if (!t.dead) t.dead = true;
        } else if (t.x < -10 || t.x > W + 10) t.dead = true;
        else { for (const m of mines) if (!m.dead && Math.hypot(t.x - m.x, t.y - m.y) < 13) { m.dead = true; t.dead = true; addPts(20, m.x, m.y); api.fx.burst(m.x, m.y, { n: 14, color: '#ff9a5a', speed: 140, life: .5, size: 2.5, glow: true }); api.beep(140, .12, 'sawtooth', .12); } }
      });
      torps = torps.filter(t => !t.dead); mines = mines.filter(m => !m.dead); ships = ships.filter(s => !s.dead);
      // casse
      crates.forEach(c => { c.y += 36 * dt; c.t += dt; });
      crates = crates.filter(c => {
        if (Math.hypot(c.x - sub.x, c.y - sub.y) < 24) {
          if (c.type === 'T') { pw.tri = 16; api.fx.text(c.x, c.y - 10, 'TRIPLO', { color: '#ffd27a', size: 13 }); } else { o2 = 100; api.fx.text(c.x, c.y - 10, 'OSSIGENO', { color: '#7ad8ff', size: 13 }); }
          ring(sub.x, sub.y, '#ffd27a', 55, .5, 3); api.beep(740, .08, 'triangle', .14); api.haptic(15); return false;
        }
        return c.y < H;
      });
      // fine missione
      if (sunk >= quota && !boss && state === 'play') {
        if (clearT === 0) { clearT = 1.8; addPts(300 + wave * 50, W / 2, H / 2 - 40); api.beep(660, .2, 'triangle', .15); }
      }
      if (clearT > 0) { clearT -= dt; if (clearT <= 0) { clearT = 0; wave++; spawnWave(); } }
    };

    const drawShip = (x, t, dir, hp) => {
      g.save(); g.translate(x, SEA - 2); g.scale(dir, 1);
      const w = t.w;
      g.fillStyle = t.col; g.beginPath(); g.moveTo(-w / 2, -8); g.lineTo(w / 2 + 6, -8); g.lineTo(w / 2 - 4, 4); g.lineTo(-w / 2 + 4, 4); g.closePath(); g.fill();
      g.fillStyle = t.cab; g.fillRect(-w / 6, -20, w / 3, 12); g.fillRect(-2, -30, 4, 10);
      g.fillStyle = '#ffd27a'; g.fillRect(-w / 6 + 3, -17, 4, 3); g.fillRect(-w / 6 + 11, -17, 4, 3);
      g.restore();
    };
    const drawSub = () => {
      if (sub.inv > 0 && Math.floor(time * 14) % 2) return;
      g.save(); g.translate(sub.x, sub.y);
      g.fillStyle = '#e8c23a'; g.shadowColor = '#e8c23a'; g.shadowBlur = 8;
      g.beginPath(); g.ellipse(0, 0, 24, 9, 0, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#c9a02a'; g.fillRect(-6, -17, 12, 9); g.fillRect(-1, -22, 2, 6); g.fillRect(-1, -22, 6, 2);
      g.fillStyle = '#7ad8ff'; [-12, -3, 6].forEach(x => { g.beginPath(); g.arc(x + 4, 0, 2.4, 0, 7); g.fill(); });
      g.fillStyle = '#c9a02a'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-32, -8); g.lineTo(-32, 8); g.closePath(); g.fill();
      g.restore();
    };
    const banner = (lines) => {
      g.save(); g.textAlign = 'center'; g.fillStyle = 'rgba(2,10,22,.75)'; g.fillRect(0, H / 2 - 52, W, 104);
      lines.forEach((t, i) => { g.fillStyle = i ? '#cfe6ff' : '#5fd0ff'; g.font = (i ? 'bold 16px' : 'bold 30px') + ' ui-monospace, monospace'; g.fillText(t, W / 2, H / 2 - 12 + i * 28); });
      g.restore();
    };

    const render = () => {
      // cielo e mare
      const sk = g.createLinearGradient(0, 0, 0, SEA); sk.addColorStop(0, '#18305a'); sk.addColorStop(1, '#f0a070'); g.fillStyle = sk; g.fillRect(0, 0, W, SEA);
      const sea = g.createLinearGradient(0, SEA, 0, H); sea.addColorStop(0, '#1a6a9a'); sea.addColorStop(.35, '#0c3a66'); sea.addColorStop(1, '#030d1c'); g.fillStyle = sea; g.fillRect(0, SEA, W, H - SEA);
      g.fillStyle = '#ffe2b0'; g.beginPath(); g.arc(W * .8, SEA - 22, 16, 0, 7); g.fill();
      // raggi di luce
      for (let i = 0; i < 4; i++) { const x = ((i * 97 + time * 8) % (W + 80)) - 40; g.fillStyle = 'rgba(160,220,255,.05)'; g.beginPath(); g.moveTo(x, SEA); g.lineTo(x + 40, SEA); g.lineTo(x + 120, H); g.lineTo(x + 50, H); g.fill(); }
      motes.forEach(m => { g.fillStyle = 'rgba(190,230,255,.25)'; g.fillRect(m.x, m.y, m.s, m.s); });
      fish.forEach(f => { g.fillStyle = 'rgba(120,190,230,.35)'; g.beginPath(); g.ellipse(f.x, f.y + Math.sin(time * 3 + f.ph) * 3, f.s, f.s * .4, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(f.x - f.s, f.y); g.lineTo(f.x - f.s - 5, f.y - 4); g.lineTo(f.x - f.s - 5, f.y + 4); g.fill(); });
      // fondale
      g.fillStyle = '#05121f'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, BOT + 14 + Math.sin(x * .05) * 6); g.lineTo(W, H); g.fill();
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      if (state === 'title') {
        g.textAlign = 'center'; g.fillStyle = '#5fd0ff'; g.shadowColor = '#5fd0ff'; g.shadowBlur = 18; g.font = 'bold 50px ui-monospace, monospace'; g.fillText('ABISSO', W / 2, H * .3); g.shadowBlur = 0;
        sub = { x: W / 2, y: H * .42, inv: 0 }; drawSub();
        g.fillStyle = '#cfe6ff'; g.font = '15px ui-monospace, monospace';
        ['CROCE: naviga', 'A: siluro   B: sonar', 'Risali a respirare ogni tanto'].forEach((t, i) => g.fillText(t, W / 2, H * .56 + i * 24));
        g.fillStyle = '#ffe27a'; g.font = 'bold 18px ui-monospace, monospace'; g.fillText('PREMI START O A', W / 2, H * .78);
        g.fillStyle = '#7aa0c8'; g.font = '14px ui-monospace, monospace'; g.fillText('RECORD ' + hi, W / 2, H * .85); return;
      }
      // onde
      g.strokeStyle = 'rgba(200,235,255,.55)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, SEA + Math.sin(x * .08 + time * 2) * 2); g.stroke();
      // corrente
      if (current) { g.strokeStyle = 'rgba(180,230,255,.18)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const y = 200 + i * 62, x = ((time * current * 1.5 + i * 70) % (W + 60) + W + 60) % (W + 60) - 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sign(current) * 30, y); g.stroke(); } }
      ships.forEach(s => drawShip(s.x, TYPES[s.type], s.dir, s.hp));
      if (boss) {
        g.save(); g.translate(boss.x, SEA - 2); g.fillStyle = '#6a7690'; g.beginPath(); g.moveTo(-60, -12); g.lineTo(66, -12); g.lineTo(52, 6); g.lineTo(-52, 6); g.closePath(); g.fill();
        g.fillStyle = '#4a5670'; g.fillRect(-30, -28, 60, 16); g.fillRect(-12, -44, 24, 16); g.fillRect(-2, -58, 4, 14); g.fillStyle = '#ffd27a'; for (let i = 0; i < 5; i++) g.fillRect(-26 + i * 12, -24, 6, 4);
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-30, -66, 60, 5); g.fillStyle = '#ff7a3c'; g.fillRect(-30, -66, 60 * boss.hp / boss.max, 5); g.restore();
      }
      mines.forEach(m => { g.save(); g.translate(m.x, m.y); g.fillStyle = '#3a4050'; g.strokeStyle = '#8a93a8'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); g.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); g.stroke(); } g.fillStyle = '#ff5a4a'; g.globalAlpha = .5 + .5 * Math.sin(time * 6 + m.ph); g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); g.restore(); });
      charges.forEach(c => { g.fillStyle = '#2a3042'; g.strokeStyle = '#9ab'; g.lineWidth = 1.5; g.fillRect(c.x - 5, c.y - 6, 10, 12); g.strokeRect(c.x - 5, c.y - 6, 10, 12); g.fillStyle = Math.floor(c.t * 6) % 2 ? '#ff5a4a' : '#552'; g.fillRect(c.x - 2, c.y - 9, 4, 3); });
      g.fillStyle = '#ffe9a8'; g.shadowColor = '#ffb02e'; g.shadowBlur = 8; torps.forEach(t => { g.save(); g.translate(t.x, t.y); g.rotate(Math.atan2(t.vx, -t.vy)); g.fillRect(-2, -8, 4, 16); g.restore(); }); g.shadowBlur = 0;
      bubbles.forEach(b => { g.strokeStyle = 'rgba(200,240,255,' + Math.max(0, .6 - b.t * .4) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, 2 + b.t, 0, 7); g.stroke(); });
      crates.forEach(c => { const col = c.type === 'T' ? '#ffd27a' : '#7ad8ff'; g.save(); g.translate(c.x, c.y + Math.sin(c.t * 5) * 2); g.shadowColor = col; g.shadowBlur = 14; g.fillStyle = 'rgba(8,18,34,.9)'; g.strokeStyle = col; g.lineWidth = 2; g.fillRect(-11, -11, 22, 22); g.strokeRect(-11, -11, 22, 22); g.shadowBlur = 0; g.fillStyle = col; g.font = 'bold 13px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(c.type === 'T' ? '3' : 'O2', 0, 5); g.restore(); });
      drawSub();
      rings.forEach(r => { const k = r.t / r.life; g.strokeStyle = r.color; g.globalAlpha = 1 - k; g.lineWidth = r.w * (1 - k * .6); g.beginPath(); g.arc(r.x, r.y, 6 + r.r1 * k, 0, 7); g.stroke(); }); g.globalAlpha = 1;
      // HUD
      g.textAlign = 'left'; g.fillStyle = '#eef6ff'; g.font = 'bold 15px ui-monospace, monospace'; g.fillText('PUNTI ' + score, 10, 20); g.textAlign = 'right'; g.fillText('RECORD ' + hi, W - 10, 20);
      g.textAlign = 'left'; g.fillStyle = '#ff7a7a'; g.fillText('♥'.repeat(Math.max(0, hull)), 10, H - 10);
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(W - 110, H - 20, 100, 8); g.fillStyle = o2 < 25 ? '#ff5a4a' : '#7ad8ff'; g.fillRect(W - 110, H - 20, o2, 8);
      g.fillStyle = '#9ab'; g.font = '11px ui-monospace, monospace'; g.textAlign = 'right'; g.fillText('O2', W - 114, H - 12);
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(W - 110, H - 32, 100, 5); g.fillStyle = sonar > 0 ? '#567' : '#9fe8ff'; g.fillRect(W - 110, H - 32, 100 * (1 - sonar / 4), 5); g.fillText('SONAR', W - 114, H - 28);
      g.textAlign = 'left'; g.fillStyle = '#ffe27a'; g.font = '11px ui-monospace, monospace'; if (!boss) g.fillText('AFFONDATE ' + Math.min(sunk, quota) + '/' + quota, 10, 36); if (pw.tri > 0) g.fillText('TRIPLO ' + Math.ceil(pw.tri) + 's', 10, 50);
      if (bannerT > 0 && state === 'play') banner([bannerTxt]);
      if (state === 'pause') banner(['PAUSA', 'START per continuare']);
      if (state === 'over') banner(['SCAFO PERDUTO', 'PUNTI ' + score, 'START per riprovare']);
    };

    return {
      update, render,
      onPress(k) {
        if (k === 'start' || k === 'a') {
          if (state === 'title' || state === 'over') newGame();
          else if (k === 'start') state = state === 'play' ? 'pause' : 'play';
        }
      },
      onPointer(e) {
        if (state === 'title' || state === 'over') { if (e.type === 'down') newGame(); return; }
        if (e.type === 'up') { target = null; return; }
        target = { x: e.x, y: Math.max(SEA + 20, Math.min(BOT, e.y - 40)) };
      },
      onHide() { if (state === 'play') state = 'pause'; target = null; },
    };
  },
});
