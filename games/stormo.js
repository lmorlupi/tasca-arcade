registerGame({
  id: 'stormo',
  title: 'STORMO',
  author: 'Tasca Arcade',
  license: 'MIT',
  color: '#ff7a3c',
  blurb: 'Trascina la nave, il fuoco è automatico: cinque quadri tra stormi, uova, condor e l\'astronave madre. Un secondo dito fa scattare lo scudo.',
  inputs: ['TRASCINA', 'FUOCO AUTO', 'SCUDO A TEMPO'],
  size: [360, 640],
  bg: '#140a1e',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    const W = cv.width, H = cv.height;
    // La nave si muove solo in orizzontale; sotto resta spazio per il dito.
    const SHIP_Y = H - Math.round(Math.max(48, Math.min(120, H * 0.15)));
    const SHIELD_TIME = 1.2, SHIELD_WAIT = 5;

    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, lives = 3, wave = 1, time = 0;
    let ship, shots, ebul, birds, boss, shootT, diveT, stageT, deadT, bannerT, bannerTxt, fireT, extra;
    let bigs = [], finger = null;
    let target = null, pups = [], rings = [], sparks = [], pw = { dbl: 0, ext: 0 }, trailT = 0, muzzle = 0;
    const stars = Array.from({ length: 80 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.8 + .3 }));
    const ring = (x, y, color, r1 = 40, life = .45, w = 3) => rings.push({ x, y, color, r1, life, t: 0, w });
    const dropPup = (x, y) => { if (Math.random() < 0.14) pups.push({ x, y, type: Math.random() < 0.55 ? 'D' : 'S', t: 0 }); };

    const kind = () => (wave - 1) % 5;           // 0 stormo, 1 cuneo, 2 uova e condor, 3 uova e falchi, 4 astronave madre
    const diff = () => Math.floor((wave - 1) / 5);

    const spawnWave = () => {
      birds = []; bigs = []; boss = null; ebul = []; shots = [];
      const k = kind(), d = diff();
      if (k === 0 || k === 1) {
        // 16 uccelli: a ranghi sfalsati nel primo quadro, a cuneo nel secondo.
        const rows = k === 0 ? [[2], [4], [6], [4]] : [[2], [2], [2], [2], [2], [2], [2], [2]];
        let i = 0;
        rows.forEach(([n], r) => {
          for (let c = 0; c < n; c++, i++) {
            const hx = k === 0 ? W / 2 + (c - (n - 1) / 2) * 52 : W / 2 + (c ? 1 : -1) * (18 + r * 19);
            const hy = k === 0 ? 76 + r * 38 : 72 + r * 24;
            birds.push({ hx, hy, x: -30, y: -30, st: 'enter', t: -i * 0.09, hp: 1, ph: Math.random() * 6, amp: 50, col: k ? (r % 2 ? '#4fd8ff' : '#c06bff') : (r % 2 ? '#ffb02e' : '#ff5a4a') });
          }
        });
      } else if (k === 2 || k === 3) {
        const hawk = k === 3, n = (hawk ? 6 : 5) + Math.min(d, 2);
        for (let i = 0; i < n; i++) {
          const hx = 55 + (i % 3) * 125 + (Math.floor(i / 3) % 2 ? 30 : -10), hy = 80 + Math.floor(i / 3) * 62;
          bigs.push({ hawk, hx, hy, x: hx, y: hy, egg: true, hatch: 1.6 + i * 0.7 + Math.random(), age: 0, wl: 0, wr: 0, ph: i * 1.3, col: hawk ? '#7ad8ff' : '#ff8a3c' });
        }
      } else {
        // Un solo colpo sul pilota basta, ma prima va aperto un varco in cintura e scafo.
        boss = { x: W / 2, y: 70, hp: 1, max: 1, dir: 1, fireT: 1.6, rot: 0, age: 0, tiles: [], belt: Array(14).fill(true) };
        for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) boss.tiles.push({ c, r, hp: 1 + (r < Math.min(d, 2) ? 1 : 0) });
        for (let i = 0; i < 8; i++) birds.push({ hx: W / 2 + (i - 3.5) * 40, hy: H * 0.45 + (i % 2) * 20, x: -30, y: -30, st: 'enter', t: -1 - i * 0.12, hp: 1, ph: i, amp: 50, col: '#ff5a4a' });
      }
      shootT = 1.5; diveT = 3; stageT = 0;
      bannerTxt = ['STORMO', 'CUNEO', 'NIDO DEI CONDOR', 'FALCHI DI GHIACCIO', 'ASTRONAVE MADRE'][k] + (k < 4 ? ' · ' + wave : ''); bannerT = 1.6;
    };

    const newGame = () => {
      score = 0; lives = 3; wave = 1; time = 0; extra = 0; api.fx.clear(); pups = []; rings = []; sparks = []; blasts = []; plumes = []; pw = { dbl: 0, ext: 0 };
      ship = { x: W / 2, y: SHIP_Y, sh: false, shT: 0, shCd: 0, inv: 1.5 };
      fireT = 0; deadT = 0; target = null; finger = null; state = 'play'; spawnWave();
    };

    const homePos = (b) => {
      if (b.ring !== undefined) {
        const a = b.a0 + time * (b.ring ? -0.55 : 0.8);
        return [W / 2 + Math.cos(a) * b.rad, 175 + Math.sin(a) * b.rad * 0.72];
      }
      return [b.hx + Math.sin(time * 0.9) * 22, b.hy + Math.sin(time * 1.7 + b.hx * 0.05) * 3];
    };

    const addPts = (n, x, y) => { score += n; if (x !== undefined) api.fx.text(x, y, '+' + n, { color: '#ffe27a', size: 14 }); if (score > hi) { hi = score; api.store.set('hi', hi); } if (score >= extra + 5000) { extra += 5000; if (lives < 5) { lives++; api.beep(880, .25, 'square', .2); api.fx.text(W / 2, H / 2, 'VITA EXTRA', { color: '#7dffb0', size: 18 }); } } };

    const raiseShield = () => {
      if (state !== 'play' || deadT > 0 || ship.shT > 0 || ship.shCd > 0) return;
      ship.shT = SHIELD_TIME; ship.shCd = pw.ext > 0 ? SHIELD_WAIT * 0.5 : SHIELD_WAIT; api.beep(620, .12, 'triangle', .12); api.haptic(12);
    };

    const killShip = () => {
      if (deadT > 0 || ship.inv > 0) return;
      api.fx.burst(ship.x, ship.y, { n: 36, color: '#ffd27a', speed: 230, life: .8, size: 3, glow: true }); ring(ship.x, ship.y, '#ffd27a', 90, .6, 4); blast(ship.x, ship.y, '#5ab8ff', 52); blast(ship.x, ship.y, '#ff7a2e', 38); pw.dbl = 0;
      api.fx.shake(10, .4); api.fx.flash('#ffffff', .25, .5); api.haptic(60); api.beep(90, .5, 'sawtooth', .3);
      lives--; deadT = 1.4; ship.sh = false; ship.shT = 0;
    };

    const ebFire = (x, y, tx, ty, sp) => {
      const dx = tx - x, dy = Math.max(30, ty - y), l = Math.hypot(dx, dy) || 1;
      ebul.push({ x, y, vx: dx / l * sp, vy: dy / l * sp });
      api.beep(300, .05, 'square', .06);
    };

    const nextWave = () => { wave++; ship.inv = 1.2; spawnWave(); };

    const update = (dt) => {
      time += dt;
      stars.forEach(s => { s.y += s.s * 28 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
      if (state !== 'play') return;
      if (bannerT > 0) bannerT -= dt;
      pw.dbl = Math.max(0, pw.dbl - dt); pw.ext = Math.max(0, pw.ext - dt); muzzle = Math.max(0, muzzle - dt);
      stepGfx(dt); rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < r.life);
      sparks.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.t += dt; }); sparks = sparks.filter(p => p.t < p.life);
      pups.forEach(u => { u.y += 90 * dt; u.t += dt; });
      pups = pups.filter(u => {
        if (deadT <= 0 && Math.hypot(u.x - ship.x, u.y - ship.y) < 24) {
          if (u.type === 'D') { pw.dbl = 18; api.fx.text(u.x, u.y - 10, 'FUOCO DOPPIO', { color: '#ffd27a', size: 13 }); }
          else { pw.ext = 15; ship.shCd = 0; api.fx.text(u.x, u.y - 10, 'SCUDO PLUS', { color: '#7ad8ff', size: 13 }); }
          ring(ship.x, ship.y, u.type === 'D' ? '#ffd27a' : '#7ad8ff', 60, .5, 3); api.beep(740, .08, 'triangle', .14); setTimeout(() => api.beep(1110, .12, 'triangle', .14), 70); api.haptic(15);
          return false;
        }
        return u.y < H + 20;
      });

      // Nave
      if (deadT > 0) {
        deadT -= dt;
        if (deadT <= 0) { if (lives <= 0) { state = 'over'; return; } ship.x = W / 2; ship.shCd = 0; ship.inv = 2.2; ebul = []; }
      } else {
        const mx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
        if (held.b) raiseShield();
        ship.sh = ship.shT > 0;
        if (ship.sh) ship.shT -= dt;
        else {
          ship.shCd = Math.max(0, ship.shCd - dt);
          if (target) ship.x += Math.max(-900 * dt, Math.min(900 * dt, target.x - ship.x));
          ship.x += mx * 250 * dt;
        }
        ship.x = Math.max(18, Math.min(W - 18, ship.x));
        if (ship.inv > 0) ship.inv -= dt;
        // Sparo
        fireT -= dt;
        const maxShots = (kind() === 1 ? 4 : 1) * (pw.dbl > 0 ? 2 : 1);
        if (!ship.sh && bannerT <= 0.6 && fireT <= 0 && shots.length < maxShots) {
          if (pw.dbl > 0) { shots.push({ x: ship.x - 8, y: ship.y - 14 }, { x: ship.x + 8, y: ship.y - 14 }); api.beep(1000, .03, 'square', .03); }
          else { shots.push({ x: ship.x, y: ship.y - 16 }); api.beep(880, .03, 'square', .03); }
          fireT = 0.17; muzzle = 0.06;
          for (let i = 0; i < 2; i++) sparks.push({ x: ship.x, y: ship.y - 16, vx: (Math.random() - .5) * 90, vy: -60 - Math.random() * 60, life: .18, t: 0, c: '#ffe9a8' });
        }
        trailT -= dt;
        if (trailT <= 0) { trailT = 0.025; sparks.push({ x: ship.x + (Math.random() - .5) * 5, y: ship.y + 12, vx: (Math.random() - .5) * 30, vy: 90 + Math.random() * 60, life: .35, t: 0, c: Math.random() < .5 ? '#ffb02e' : '#ff5a2a' }); }
      }

      shots.forEach(s => s.y -= 700 * dt); shots = shots.filter(s => s.y > -10);

      // Uccelli
      const d = diff();
      birds.forEach(b => {
        const [px, py] = homePos(b);
        if (b.st === 'enter') {
          b.t += dt; if (b.t < 0) { b.x = px; b.y = -40; return; }
          const k = Math.min(1, b.t / 1.1), e = 1 - (1 - k) * (1 - k);
          b.x = px + Math.sin(k * Math.PI * 2 + b.ph) * (1 - e) * 90; b.y = -30 + (py + 30) * e;
          if (k >= 1) b.st = 'form';
        } else if (b.st === 'form') { b.x = px; b.y = py; }
        else if (b.st === 'dive') {
          b.t += dt; b.y += (150 + wave * 6 + d * 12) * dt; b.sx += (ship.x - b.sx) * 0.35 * dt;
          b.x = b.sx + Math.sin(b.t * 3 + b.ph) * b.amp;
          if (b.y > H + 20) { b.st = 'ret'; b.y = -20; b.x = px; }
        } else if (b.st === 'ret') {
          const dx = px - b.x, dy = py - b.y, l = Math.hypot(dx, dy);
          if (l < 6) b.st = 'form'; else { b.x += dx / l * 190 * dt; b.y += dy / l * 190 * dt; }
        }
      });
      const diving = birds.filter(b => b.st === 'dive').length;
      diveT -= dt;
      if (diveT <= 0 && birds.length && diving < 1 + Math.min(3, d + Math.floor(wave / 3))) {
        const f = birds.filter(b => b.st === 'form');
        if (f.length) { const b = f[Math.floor(Math.random() * f.length)]; b.st = 'dive'; b.t = 0; b.sx = b.x; b.amp = 40 + Math.random() * 40; api.beep(520, .12, 'triangle', .08); }
        diveT = Math.max(.7, 2.6 - wave * 0.1);
      }
      shootT -= dt;
      if (shootT <= 0 && birds.length && deadT <= 0) {
        const b = birds[Math.floor(Math.random() * birds.length)];
        if (b.st !== 'enter' && b.y > 0) ebFire(b.x, b.y + 10, ship.x + (Math.random() - .5) * 60, ship.y, 150 + wave * 5 + d * 12);
        shootT = Math.max(.45, 1.5 - wave * 0.05);
      }

      // Condor e falchi
      bigs.forEach(b => {
        b.age += dt; b.wl = Math.max(0, b.wl - dt); b.wr = Math.max(0, b.wr - dt);
        if (b.egg) { b.x = Math.max(34, Math.min(W - 34, b.hx + Math.sin(b.age * 1.1 + b.ph) * 26)); b.hatch -= dt; if (b.hatch <= 0) { b.egg = false; b.age = 0; ring(b.x, b.y, b.col, 36, .4, 3); blast(b.x, b.y, '#fff3d6', 22, 4); api.beep(420, .15, 'triangle', .1); } return; }
        const sp = (b.hawk ? 1.25 : 0.9) + d * 0.1, swoop = Math.pow(Math.max(0, Math.sin(b.age * sp * 0.9 + b.ph)), 3);
        const px = Math.max(34, Math.min(W - 34, b.hx + Math.sin(b.age * sp + b.ph) * (b.hawk ? 90 : 60))), py = b.hy + swoop * (H * 0.82 - b.hy) * Math.min(1, b.age / 4);
        const dx = px - b.x, dy = py - b.y, l = Math.hypot(dx, dy), step = 240 * dt;
        if (l <= step) { b.x = px; b.y = py; } else { b.x += dx / l * step; b.y += dy / l * step; }
        if (deadT <= 0 && b.y > 0 && b.y < H * 0.55 && Math.random() < dt * (b.hawk ? 0.3 : 0.2)) ebFire(b.x, b.y + 10, ship.x, ship.y, 160 + d * 14);
      });

      // Boss
      if (boss) {
        boss.age += dt; boss.y = 70 + Math.min(boss.age * 4, Math.max(0, SHIP_Y - 230));
        boss.x = W / 2 + Math.sin(time * 0.55) * (W / 2 - 100); boss.rot += dt;
        boss.fireT -= dt;
        if (boss.fireT <= 0 && deadT <= 0) {
          const n = 3 + Math.min(d, 2);
          for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.28; ebul.push({ x: boss.x + (i - (n - 1) / 2) * 22, y: boss.y + 28, vx: Math.sin(a) * 190, vy: Math.cos(a) * 190 }); }
          api.beep(210, .1, 'sawtooth', .1); boss.fireT = Math.max(.8, 1.7 - d * 0.2);
          if (boss.hp < boss.max / 2 && Math.random() < .6) { birds.push({ hx: 0, hy: 0, x: boss.x, y: boss.y + 20, st: 'dive', t: 0, sx: boss.x, amp: 60, hp: 1, ph: Math.random() * 6, col: '#ff5a4a', grid: true, away: true }); }
        }
      }
      // birds spawned by the boss never return to formation
      birds.forEach(b => { if (b.away && b.st === 'ret') b.dead = true; });
      birds = birds.filter(b => !b.dead);

      // Colpi del giocatore
      for (const s of shots) {
        if (s.dead) continue;
        for (const b of birds) {
          if (b.st === 'enter' && b.t < 0) continue;
          if (Math.abs(s.x - b.x) < 15 && Math.abs(s.y - b.y) < 13) {
            s.dead = true; b.dead = true;
            addPts(b.st === 'dive' ? 80 : 30, b.x, b.y);
            api.fx.burst(b.x, b.y, { n: 14, color: b.col, speed: 140, life: .5, size: 2.5, glow: true }); ring(b.x, b.y, b.col, 32, .35, 2.5); blast(b.x, b.y, b.col, 22, 7); if (!b.away) dropPup(b.x, b.y); api.beep(240, .1, 'square', .1); api.haptic(10);
            break;
          }
        }
        if (s.dead) continue;
        for (const b of bigs) {
          if (b.dead) continue;
          const dx = s.x - b.x, dy = s.y - b.y;
          if (Math.abs(dy) > (b.egg ? 16 : 13) || Math.abs(dx) > (b.egg ? 13 : 32)) continue;
          if (b.egg || Math.abs(dx) <= 9) {
            s.dead = true; b.dead = true; addPts(b.egg ? 50 : 250, b.x, b.y);
            api.fx.burst(b.x, b.y, { n: b.egg ? 10 : 24, color: b.col, speed: 170, life: .6, size: 3, glow: true }); ring(b.x, b.y, b.col, 44, .45, 3); blast(b.x, b.y, b.col, b.egg ? 24 : 38, b.egg ? 3 : 16); if (!b.egg) dropPup(b.x, b.y); api.beep(200, .14, 'square', .12); api.haptic(14);
          } else {
            const side = dx < 0 ? 'wl' : 'wr'; if (b[side] > 0) continue;
            s.dead = true; b[side] = 3.5; addPts(30, s.x, b.y); api.fx.burst(s.x, s.y, { n: 8, color: b.col, speed: 110, life: .4, size: 2.5 }); blast(s.x, s.y, b.col, 16, 9); api.beep(330, .06, 'square', .08);
          }
          break;
        }
        if (s.dead || !boss) continue;
        // cintura rotante
        if (s.y > boss.y + 72 && s.y < boss.y + 88) {
          const off = s.x - (boss.x - 112) - (time * 60) % 16, i = Math.floor(off / 16), n = boss.belt.length;
          if (i >= 0 && i < n) {
            const j = (i - Math.floor(time * 60 / 16) % n + n) % n;
            if (boss.belt[j]) { s.dead = true; boss.belt[j] = false; addPts(10); api.fx.burst(s.x, boss.y + 80, { n: 6, color: '#c06bff', speed: 90, life: .35, size: 2 }); api.beep(170, .05, 'square', .08); }
          }
        }
        if (s.dead) continue;
        // tessere
        const tx0 = boss.x - 72, ty0 = boss.y + 34;
        for (const t of boss.tiles) {
          if (t.hp <= 0) continue;
          const x = tx0 + t.c * 16, y = ty0 + t.r * 12;
          if (s.x > x && s.x < x + 16 && s.y > y && s.y < y + 12) {
            s.dead = true; t.hp--; api.fx.burst(x + 8, y + 6, { n: 6, color: '#8a93b8', speed: 90, life: .35, size: 2 });
            if (t.hp <= 0) { addPts(10); blast(x + 8, y + 6, '#a9b6f0', 13); } api.beep(150, .05, 'square', .08); break;
          }
        }
        if (s.dead) continue;
        if (Math.hypot(s.x - boss.x, s.y - boss.y) < 24) {
          s.dead = true; boss.hp--; api.fx.burst(boss.x, boss.y + 14, { n: 12, color: '#ff7a3c', speed: 170, life: .5, size: 3, glow: true }); api.beep(110, .12, 'sawtooth', .15); api.fx.shake(3, .12);
          if (boss.hp <= 0) {
            addPts(1500 + diff() * 500, boss.x, boss.y); api.fx.burst(boss.x, boss.y, { n: 90, color: '#ffd27a', speed: 320, life: 1.1, size: 4, glow: true });
            api.fx.shake(14, .7); api.fx.flash('#ffffff', .4, .7); ring(boss.x, boss.y, '#ffd27a', 220, .9, 6); ring(boss.x, boss.y, '#ff7a3c', 140, .7, 4); blast(boss.x, boss.y, '#ffd27a', 130, 24); [[-70, 14], [66, 20], [-34, 40], [40, 46]].forEach(([ox, oy], i) => blast(boss.x + ox, boss.y + oy, i % 2 ? '#c06bff' : '#ff7a3c', 62, 6)); pups.push({ x: boss.x - 20, y: boss.y, type: 'D', t: 0 }, { x: boss.x + 20, y: boss.y, type: 'S', t: 0 }); api.haptic(80); boss = null; birds = []; ebul = [];
          }
        }
        if (!boss) break;
      }
      shots = shots.filter(s => !s.dead); birds = birds.filter(b => !b.dead); bigs = bigs.filter(b => !b.dead);

      // Proiettili nemici e contatti con la nave
      ebul.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; });
      ebul = ebul.filter(b => b.y < H + 10 && b.x > -10 && b.x < W + 10 && b.y > -20);
      if (deadT <= 0) {
        ebul = ebul.filter(b => {
          const dd = Math.hypot(b.x - ship.x, b.y - ship.y);
          if (ship.sh && dd < 26) { api.fx.burst(b.x, b.y, { n: 4, color: '#7ad8ff', speed: 80, life: .25, size: 2 }); ring(ship.x, ship.y, '#7ad8ff', 34, .25, 2); return false; }
          if (dd < 9) { killShip(); return false; }
          return true;
        });
        birds.forEach(b => {
          if (b.dead || b.st === 'enter') return;
          const dd = Math.hypot(b.x - ship.x, b.y - ship.y);
          if (ship.sh && dd < 30) { b.dead = true; addPts(60, b.x, b.y); blast(b.x, b.y, '#7ad8ff', 24, 6); api.fx.burst(b.x, b.y, { n: 10, color: '#7ad8ff', speed: 160, life: .4, size: 2.5, glow: true }); }
          else if (dd < 18) { b.dead = true; api.fx.burst(b.x, b.y, { n: 10, color: b.col, speed: 140, life: .4, size: 2.5 }); killShip(); }
        });
        birds = birds.filter(b => !b.dead);
        bigs.forEach(b => {
          const dd = Math.hypot(b.x - ship.x, b.y - ship.y);
          if (ship.sh && dd < 34) { b.dead = true; addPts(120, b.x, b.y); blast(b.x, b.y, '#7ad8ff', 38, 14); api.fx.burst(b.x, b.y, { n: 14, color: '#7ad8ff', speed: 160, life: .4, size: 2.5, glow: true }); }
          else if (dd < 22) { b.dead = true; api.fx.burst(b.x, b.y, { n: 14, color: b.col, speed: 140, life: .4, size: 2.5 }); killShip(); }
        });
        bigs = bigs.filter(b => !b.dead);
      }

      // Fine quadro
      if (!birds.length && !bigs.length && !boss && deadT <= 0 && bannerT <= 0) {
        if (stageT === 0) { stageT = 1.4; addPts(200 + wave * 25, W / 2, H / 2 - 40); api.beep(660, .2, 'triangle', .15); }
      }
      if (stageT > 0) { stageT -= dt; if (stageT <= 0) { stageT = 0; nextWave(); } }
    };

    // --- Grafica (v166) ---
    // Tutto è disegnato una volta sola ad alta definizione su tele fuori schermo, poi copiato:
    // più dettaglio e meno lavoro per fotogramma di ombre e sfumature ricalcolate ogni volta.
    const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, '#0a0414', k), rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;
    const store = {}, memo = (k, f) => store[k] || (store[k] = f());
    const sprite = (w, h, draw, ss = 4, ox = w / 2, oy = h / 2) => {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * ss); c.height = Math.ceil(h * ss);
      const q = c.getContext('2d'); q.scale(ss, ss); q.translate(ox, oy); draw(q); return { c, w, h, ox, oy };
    };
    const put = (s, x, y, rot = 0, sx = 1, sy = sx, a = 1) => {
      g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); if (a < 1) g.globalAlpha = Math.max(0, a);
      g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
    };
    const glow = c => memo('glow' + c, () => sprite(64, 64, q => {
      const r = q.createRadialGradient(0, 0, 0, 0, 0, 32); r.addColorStop(0, rgba(c, 1)); r.addColorStop(.25, rgba(c, .55)); r.addColorStop(.6, rgba(c, .14)); r.addColorStop(1, rgba(c, 0));
      q.fillStyle = r; q.fillRect(-32, -32, 64, 64);
    }, 2));
    const halo = (x, y, r, c, a = 1) => {
      if (a <= 0 || r <= 0) return;
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(glow(c).c, x - r, y - r, r * 2, r * 2); g.restore();
    };
    const lin = (q, x0, y0, x1, y1, ...st) => { const r = q.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => r.addColorStop(i / (st.length - 1), c)); return r; };
    const rad = (q, x, y, r, ...st) => { const k = q.createRadialGradient(x, y, 0, x, y, r); st.forEach((c, i) => k.addColorStop(i / (st.length - 1), c)); return k; };
    const poly = (q, pts, fill, stroke, lw = 1) => { q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); if (fill) { q.fillStyle = fill; q.fill(); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(); } };
    const oval = (q, x, y, rx, ry, fill, rot = 0) => { q.fillStyle = fill; q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, TAU); q.fill(); };
    const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

    // Una penna: foglia affusolata con sfumatura e rachide.
    const feather = (q, x, y, a, len, w, c0, c1, tip) => {
      q.save(); q.translate(x, y); q.rotate(a);
      q.fillStyle = lin(q, 0, 0, len, 0, c0, c1, tip || c1);
      q.beginPath(); q.moveTo(0, -w * .35); q.quadraticCurveTo(len * .55, -w, len, 0); q.quadraticCurveTo(len * .5, w * .9, 0, w * .35); q.closePath(); q.fill();
      q.strokeStyle = 'rgba(20,5,25,.35)'; q.lineWidth = .35; q.beginPath(); q.moveTo(len * .1, 0); q.lineTo(len * .92, 0); q.stroke(); q.restore();
    };
    // Ala destra: remiganti lunghe, copritrici chiare, bordo d'attacco acceso. f = battito da -1 (su) a 1 (giù).
    const wing = (q, reach, col, f, n, sharp) => {
      const up = f * .62, w = reach * (sharp ? .1 : .135);
      for (let i = n - 1; i >= 0; i--) { const k = i / (n - 1); feather(q, k * -reach * .02, k * 1.2, up - .1 + k * 1.02, reach * (1 - k * .5), w, dark(col, .35), col, sharp ? '#f2fdff' : lite(col, .22)); }
      for (let i = n - 2; i >= 0; i--) { const k = i / (n - 2); feather(q, 0, 0, up - .06 + k * .85, reach * (.6 - k * .24), w * .95, dark(col, .1), lite(col, .12), lite(col, .42)); }
      q.save(); q.rotate(up - .14); q.strokeStyle = lin(q, 0, 0, reach, 0, lite(col, .2), lite(col, .85)); q.lineWidth = reach * .045; q.lineCap = 'round'; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(reach * .5, -reach * .12, reach * .93, 0); q.stroke(); q.restore();
    };
    const FR = 10, frame = p => ((Math.floor(p / TAU * FR) % FR) + FR) % FR;
    const birdSpr = (col, i) => memo('bird' + col + i, () => sprite(46, 42, q => {
      const f = Math.sin(i / FR * TAU); q.shadowColor = 'rgba(8,0,18,.9)'; q.shadowBlur = 5;
      for (let k = -1; k <= 1; k++) feather(q, k * 1.2, -5, -Math.PI / 2 + k * .38, 11 - Math.abs(k) * 1.5, 2.1, dark(col, .5), col, lite(col, .5));
      [1, -1].forEach(s => { q.save(); q.scale(s, 1); q.translate(2.6, -2); wing(q, 17.5, col, f, 6); q.restore(); });
      oval(q, 0, 0, 5.1, 8.4, lin(q, -5, 0, 5, 0, dark(col, .45), lite(col, .35), dark(col, .3)));
      oval(q, 0, 2.6, 3.3, 5, rad(q, -1, 1, 6, '#fffaf0', '#ffe2b0', mix(col, '#ffd9a0', .5)));
      for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) { q.strokeStyle = rgba(dark(col, .4), .5); q.lineWidth = .4; q.beginPath(); q.arc(c * 1.7 + (r % 2) * .8, r * 1.8 - .4, .9, .2, Math.PI - .2); q.stroke(); }
      oval(q, 0, 7.4, 4.1, 3.7, rad(q, -1.2, 6, 5.5, lite(col, .6), col, dark(col, .4)));
      [-1, 0, 1].forEach(k => feather(q, k * .8, 5, -Math.PI / 2 + k * .5, 4.6, 1, dark(col, .3), lite(col, .4)));
      poly(q, [[-1.9, 8.8], [1.9, 8.8], [0, 14]], lin(q, 0, 9, 0, 14, '#ffe08a', '#e07a10')); poly(q, [[0, 9], [1.7, 9], [0, 13.4]], 'rgba(120,40,0,.35)');
      [-1, 1].forEach(s => { oval(q, s * 2, 7.6, 1.35, 1.1, '#1a0612', s * .5); oval(q, s * 1.9, 7.7, .8, .65, '#fff27a'); oval(q, s * 1.7, 7.5, .3, .3, '#ffffff'); });
    }, 5));

    // Condor e falchi: ali separate dal corpo, perché possono saltare e ricrescere.
    const bigWing = (hawk, col, i) => memo('bw' + col + i, () => sprite(48, 60, q => wing(q, 35, col, Math.sin(i / FR * TAU) * .62, hawk ? 8 : 9, hawk), 4, 6, 28));
    const bigBody = (hawk, col) => memo('bb' + col, () => sprite(44, 56, q => {
      const base = hawk ? '#1d3f78' : '#4a1c46';
      for (let k = -2; k <= 2; k++) feather(q, k * 1.8, -8, -Math.PI / 2 + k * .27, 17 - Math.abs(k) * 2, 3, dark(base, .4), base, lite(col, .3));
      oval(q, 0, 0, 8.4, 13, lin(q, -9, 0, 9, 0, dark(base, .55), lite(base, .28), dark(base, .5)));
      for (let r = 0; r < 5; r++) for (let c = -2; c <= 2; c++) { q.strokeStyle = rgba(lite(col, .2), .42); q.lineWidth = .6; q.beginPath(); q.arc(c * 2.8 + (r % 2) * 1.4 - .7, r * 2.8 - 7, 1.5, .15, Math.PI - .15); q.stroke(); }
      if (hawk) { poly(q, [[-6, 3], [0, 9], [6, 3], [3.4, -4], [-3.4, -4]], lin(q, 0, -4, 0, 9, 'rgba(230,252,255,.95)', 'rgba(110,205,255,.55)'), '#e9fdff', .5); q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = .5; q.beginPath(); q.moveTo(0, -4); q.lineTo(0, 9); q.moveTo(-6, 3); q.lineTo(3.4, -4); q.moveTo(6, 3); q.lineTo(-3.4, -4); q.stroke(); }
      else for (let k = -4; k <= 4; k++) feather(q, k * 1.3, 4, Math.PI / 2 - k * .33, 6.6, 1.5, '#ffffff', '#ffe7c4', col);
      oval(q, 0, 11, 6, 5.6, rad(q, -2, 9, 9, lite(base, .5), base, dark(base, .5)));
      (hawk ? [-2, -1, 0, 1, 2] : [-1, 0, 1]).forEach(k => feather(q, k * 1.4, 7, -Math.PI / 2 + k * .42, hawk ? 11 - Math.abs(k) * 2 : 9, 1.5, col, lite(col, .4), '#ffffff'));
      poly(q, [[-3, 13.6], [3, 13.6], [1.6, 19], [0, 22.5], [-1.2, 18]], lin(q, 0, 13, 0, 22, '#fff0a8', '#ff9d1e', '#a83c08')); q.strokeStyle = 'rgba(80,20,0,.6)'; q.lineWidth = .5; q.beginPath(); q.moveTo(-2, 16); q.lineTo(2, 16); q.stroke();
      [-1, 1].forEach(s => { poly(q, [[s * 1, 11.8], [s * 5.2, 8.6], [s * 4.6, 12.6]], '#12030f'); oval(q, s * 3.2, 11.2, 1.3, 1, hawk ? '#a9fbff' : '#ffe14a', -s * .5); oval(q, s * 3, 11, .5, .5, '#ffffff'); });
    }));
    const eggSpr = (hawk, col) => memo('egg' + col, () => sprite(34, 42, q => {
      oval(q, 0, 0, 11.6, 15.6, rad(q, -4, -6, 22, '#ffffff', hawk ? '#d8f4ff' : '#ffeccb', hawk ? '#6fb2dc' : '#c98a52', dark(col, .6)));
      q.save(); q.beginPath(); q.ellipse(0, 0, 11.6, 15.6, 0, 0, TAU); q.clip(); const r = seeded(77);
      for (let i = 0; i < 22; i++) oval(q, r() * 22 - 11, r() * 30 - 15, .6 + r() * 1.9, .5 + r() * 1.5, rgba(dark(col, .15), .35 + r() * .35), r() * 3);
      q.restore(); oval(q, -4.4, -7.4, 2.4, 4, 'rgba(255,255,255,.75)', .5); q.strokeStyle = 'rgba(255,255,255,.35)'; q.lineWidth = .8; q.beginPath(); q.ellipse(0, 0, 11, 15, 0, .4, 2.2); q.stroke();
    }));

    const shipSpr = () => memo('ship', () => sprite(48, 48, q => {
      const hull = lin(q, -16, 0, 16, 0, '#6f83bd', '#f4f8ff', '#ffffff', '#c3cdec', '#5f70a6');
      [-1, 1].forEach(s => {
        poly(q, [[s * 4, -5], [s * 18, 8], [s * 18.5, 13], [s * 8, 9.5], [s * 4, 10]], lin(q, s * 4, 0, s * 18, 6, '#eef3ff', '#8fa2d8', '#3e4f86'), 'rgba(255,255,255,.45)', .4);
        poly(q, [[s * 9, 1.4], [s * 18, 9.4], [s * 18.3, 11.6], [s * 9, 5.4]], lin(q, s * 9, 0, s * 18, 10, '#ffb14a', '#ff4a26')); q.strokeStyle = 'rgba(20,30,70,.55)'; q.lineWidth = .4; q.beginPath(); q.moveTo(s * 6, -2); q.lineTo(s * 7, 9); q.moveTo(s * 13, 4.4); q.lineTo(s * 13.4, 10); q.stroke();
        q.fillStyle = lin(q, 0, -8, 0, 8, '#dfe8ff', '#4b5b90'); q.fillRect(s * 15.4 - .9, -4, 1.8, 13); oval(q, s * 15.4, -4, .9, 1.4, '#7df0ff');
        poly(q, [[s * 2.4, 6], [s * 7, 7], [s * 6.2, 14], [s * 3, 14]], lin(q, 0, 6, 0, 14, '#8391c2', '#28325c')); q.fillStyle = '#ffcf70'; q.fillRect(s * 4.6 - 1.5, 13.2, 3, 1);
      });
      q.fillStyle = hull; q.beginPath(); q.moveTo(0, -20); q.quadraticCurveTo(5.6, -8, 5.2, 8); q.lineTo(3, 13); q.lineTo(-3, 13); q.lineTo(-5.2, 8); q.quadraticCurveTo(-5.6, -8, 0, -20); q.fill(); q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = .4; q.stroke();
      poly(q, [[-1.2, -17], [1.2, -17], [2, -12.4], [-2, -12.4]], '#ff5a30');
      oval(q, 0, -4.6, 2.9, 6, lin(q, 0, -11, 0, 2, '#d8fdff', '#33b9f0', '#0c3a78')); oval(q, -1, -7, .8, 2.4, 'rgba(255,255,255,.85)', .15);
      q.strokeStyle = 'rgba(30,40,90,.5)'; q.lineWidth = .4; q.beginPath(); q.moveTo(-4.6, 3.4); q.lineTo(4.6, 3.4); q.moveTo(-4.9, 8); q.lineTo(4.9, 8); q.moveTo(0, 3.4); q.lineTo(0, 12); q.stroke(); oval(q, 0, 5.8, 1, 1, '#ff7a3c');
    }, 6));
    const boltSpr = c => memo('bolt' + c, () => sprite(16, 46, q => { q.fillStyle = lin(q, 0, -14, 0, 22, rgba(c, .75), rgba(c, .25), rgba(c, 0)); q.beginPath(); q.ellipse(0, 2, 4.6, 19, 0, 0, TAU); q.fill(); q.fillStyle = lin(q, 0, -10, 0, 12, '#ffffff', lite(c, .6), rgba(c, 0)); q.beginPath(); q.ellipse(0, -2, 1.9, 11, 0, 0, TAU); q.fill(); }));
    const orbSpr = () => memo('orb', () => sprite(24, 24, q => { oval(q, 0, 0, 11, 11, rad(q, 0, 0, 11, 'rgba(255,60,120,.9)', 'rgba(255,30,90,.32)', 'rgba(255,30,90,0)')); oval(q, 0, 0, 4.7, 4.7, rad(q, -1, -1, 5.5, '#ffffff', '#ffd0dc', '#ff2a68')); }));

    // Nave madre: scafo a piastre, oblò, reattori alle estremità.
    const hullSpr = () => memo('hull', () => sprite(240, 100, q => {
      const r = seeded(9);
      [-1, 1].forEach(s => { poly(q, [[s * 60, 6], [s * 106, 18], [s * 112, 27], [s * 98, 33], [s * 66, 30]], lin(q, 0, 6, 0, 33, '#6a4fa8', '#2c1f52', '#150c2c'), '#a68cf0', .7); poly(q, [[s * 40, -20], [s * 58, -32], [s * 62, -30], [s * 56, -8]], lin(q, 0, -32, 0, -8, '#b48cff', '#3a2468'), '#d0b8ff', .5); });
      const top = [[-92, 22], [-60, -5], [-36, -22], [36, -22], [60, -5], [92, 22]];
      poly(q, [...top, [72, 34], [-72, 34]], lin(q, 0, -24, 0, 34, '#8f78d8', '#4a3888', '#251a48', '#120a26'), '#b9a4ff', 1);
      q.save(); q.beginPath(); [...top, [72, 34], [-72, 34]].forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.clip();
      for (let i = 0; i < 46; i++) { const x = r() * 184 - 92, y = r() * 54 - 22, w = 6 + r() * 20; q.fillStyle = r() < .5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.17)'; q.fillRect(x, y, w, 3 + r() * 6); }
      q.strokeStyle = 'rgba(12,4,30,.6)'; q.lineWidth = .7; [-9, 4, 18].forEach(y => { q.beginPath(); q.moveTo(-95, y); q.lineTo(95, y); q.stroke(); }); for (let x = -84; x <= 84; x += 14) { q.beginPath(); q.moveTo(x * .55, -22); q.lineTo(x, 34); q.stroke(); }
      q.fillStyle = 'rgba(255,255,255,.22)'; q.fillRect(-36, -22, 72, 1.6); q.restore();
      q.fillStyle = lin(q, 0, 22, 0, 34, '#3a2a68', '#0d0620'); q.fillRect(-72, 28, 144, 6); for (let x = -68; x <= 68; x += 8) { q.fillStyle = '#6f5cae'; q.fillRect(x - 1, 29.5, 2, 2); }
      oval(q, 0, 0, 27, 24, rad(q, 0, 0, 27, '#0c0418', '#1c0f38', '#8068d0')); q.strokeStyle = '#cbb8ff'; q.lineWidth = 1.2; q.beginPath(); q.ellipse(0, 0, 25, 22, 0, 0, TAU); q.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; oval(q, Math.cos(a) * 25, Math.sin(a) * 22, 1.1, 1.1, '#efe6ff'); }
    }));
    const tileSpr = hp => memo('tile' + hp, () => sprite(16, 12, q => { const a = hp > 1 ? '#d6defc' : '#8f9cd0', b = hp > 1 ? '#7f8dc4' : '#465288'; q.fillStyle = lin(q, 0, -5, 0, 5, a, b, dark(b, .4)); q.fillRect(-7.4, -5.4, 14.8, 10.8); q.fillStyle = 'rgba(255,255,255,.55)'; q.fillRect(-7.4, -5.4, 14.8, .9); q.fillStyle = 'rgba(5,2,20,.5)'; q.fillRect(-7.4, 4.4, 14.8, 1); q.fillRect(6.5, -5.4, .9, 10.8); [[-5.6, -3.2], [5, -3.2], [-5.6, 3], [5, 3]].forEach(([x, y]) => oval(q, x, y, .7, .7, 'rgba(10,5,30,.65)')); if (hp > 1) { q.fillStyle = '#ffb02e'; q.fillRect(-3, -1, 6, 1.6); } }, 6));
    const cellSpr = k => memo('cell' + k, () => sprite(16, 16, q => { const c = k ? '#c06bff' : '#ff5aa8'; q.fillStyle = rad(q, 0, 0, 11, '#ffffff', lite(c, .4), c, dark(c, .5)); q.beginPath(); q.moveTo(-4.4, -6); q.lineTo(4.4, -6); q.lineTo(7.2, 0); q.lineTo(4.4, 6); q.lineTo(-4.4, 6); q.lineTo(-7.2, 0); q.closePath(); q.fill(); q.strokeStyle = lite(c, .7); q.lineWidth = .7; q.stroke(); }, 6));

    // Cinque cieli, uno per tipo di quadro: tramonto, tempesta, vulcano, aurora di ghiaccio, orbita ostile.
    const SKY = [
      { sky: ['#070314', '#2a0f45', '#8c2f55', '#ff9a4e'], neb: ['#ff5a7a', '#7a3cff', '#ffb060'], sun: [262, .30, 58, '#ffe0a0', '#ff7a4a', '#7a1f4a'], land: ['#a84052', '#5a1f42', '#1c0a24'], rim: '#ffb878', peak: 1, fly: '#ffb35a' },
      { sky: ['#020617', '#0c2350', '#1f5f8e', '#6fd0d8'], neb: ['#2f8cff', '#7a5cff', '#36e0d8'], sun: [84, .24, 44, '#e8fbff', '#58a8e8', '#142a66'], land: ['#3d86a4', '#1b4470', '#07142e'], rim: '#a8f4ff', peak: .7, fly: '#9fe8ff' },
      { sky: ['#0a0308', '#35101a', '#a03416', '#ffb03c'], neb: ['#ff5a1e', '#c0203a', '#ffa030'], sun: [80, .33, 36, '#fff0c0', '#ff9a30', '#8c1c10'], land: ['#8c3018', '#45121a', '#14060c'], rim: '#ff8a30', peak: 1.5, fly: '#ff7a28', lava: 1 },
      { sky: ['#010615', '#08244a', '#1f6a94', '#c4f2ff'], neb: ['#30e8b0', '#3a8cff', '#9a70ff'], sun: [276, .22, 40, '#ffffff', '#a8d8f4', '#3a5a98'], land: ['#9cd4ea', '#3f7eaa', '#0f2c50'], rim: '#f4ffff', peak: 1.35, fly: '#ffffff', ice: 1 },
      { sky: ['#040108', '#220628', '#5e0e40', '#e0385a'], neb: ['#ff2a6a', '#8a30ff', '#ff6a3a'], sun: [66, .52, 82, '#ffb0a0', '#b02a58', '#2a0830'], land: ['#7a1c48', '#380c34', '#0e0414'], rim: '#ff6a90', peak: 1.1, fly: '#ff5a86', spires: 1 },
    ];
    const ball = (q, x, y, r, c0, c1, c2, rnd) => {
      oval(q, x, y, r * 2.5, r * 2.5, rad(q, x, y, r * 2.5, rgba(c1, .5), rgba(c1, .18), rgba(c1, 0))); q.save(); q.beginPath(); q.arc(x, y, r, 0, TAU); q.clip();
      q.fillStyle = lin(q, x - r, y - r, x + r, y + r, c0, c1, c2); q.fillRect(x - r, y - r, r * 2, r * 2);
      for (let i = 0; i < 12; i++) { q.fillStyle = rgba(i % 2 ? c0 : c2, .1 + rnd() * .14); q.beginPath(); q.ellipse(x + (rnd() - .5) * r, y - r + rnd() * r * 2, r * 1.3, r * (.03 + rnd() * .09), -.25, 0, TAU); q.fill(); }
      for (let i = 0; i < 9; i++) { const a = rnd() * TAU, d = rnd() * r * .85, k = r * (.05 + rnd() * .12); oval(q, x + Math.cos(a) * d, y + Math.sin(a) * d, k, k * .8, rgba(c2, .3)); oval(q, x + Math.cos(a) * d + k * .2, y + Math.sin(a) * d + k * .25, k * .8, k * .6, rgba(c0, .16)); }
      q.fillStyle = q.createRadialGradient(x - r * .45, y - r * .5, r * .35, x - r * .1, y - r * .1, r * 1.35); q.fillStyle.addColorStop(0, 'rgba(0,0,0,0)'); q.fillStyle.addColorStop(.62, 'rgba(4,0,14,.2)'); q.fillStyle.addColorStop(1, 'rgba(4,0,14,.88)'); q.fillRect(x - r, y - r, r * 2, r * 2); q.restore();
      q.strokeStyle = rgba(c0, .65); q.lineWidth = 1.2; q.beginPath(); q.arc(x, y, r - .4, Math.PI * .85, Math.PI * 1.75); q.stroke();
    };
    const backdrop = k => memo('sky' + k, () => sprite(W, H, q => {
      const S = SKY[k], rnd = seeded(101 + k * 37), hz = H - 64;
      const s = q.createLinearGradient(0, 0, 0, H); [0, .42, .78, 1].forEach((p, i) => s.addColorStop(p, S.sky[i])); q.fillStyle = s; q.fillRect(0, 0, W, H);
      q.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 34; i++) { const t = i / 34, x = W * (.05 + .9 * t) + (rnd() - .5) * 90, y = H * (.66 - .5 * t) + (rnd() - .5) * 130, r = 40 + rnd() * 85, c = S.neb[i % 3]; oval(q, x, y, r, r * .72, rad(q, x, y, r, rgba(c, .085), rgba(c, .03), rgba(c, 0)), rnd()); }
      for (let i = 0; i < 230; i++) { const x = rnd() * W, y = Math.pow(rnd(), 1.25) * H * .82, m = Math.pow(rnd(), 5) * 1.35 + .3; oval(q, x, y, m, m, `rgba(${rnd() < .25 ? '255,200,170' : rnd() < .4 ? '170,205,255' : '255,255,255'},${.25 + rnd() * .6})`); if (m > 1.15) { q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(x - 5, y - .25, 10, .5); q.fillRect(x - .25, y - 5, .5, 10); } }
      q.globalCompositeOperation = 'source-over';
      const [sx, sy, sr, a, b, c] = S.sun; ball(q, sx, H * sy, sr, a, b, c, rnd);
      q.fillStyle = 'rgba(5,1,16,.4)'; q.fillRect(0, 0, W, H);
      oval(q, W / 2, H + 10, W * .95, 190, rad(q, W / 2, H + 10, 190, rgba(S.sky[3], .6), rgba(S.sky[3], .2), rgba(S.sky[3], 0)));
      S.land.forEach((col, L) => {
        const base = hz + L * 20, amp = (62 - L * 15) * S.peak, pts = []; let x = -20;
        while (x < W + 30) { pts.push([x, base - amp * (.15 + rnd() * .3)]); x += 12 + rnd() * 20; pts.push([x, base - amp * (.5 + rnd() * .62)]); x += 12 + rnd() * 20; }
        poly(q, [...pts, [W + 40, H], [-20, H]], lin(q, 0, base - amp, 0, H, col, dark(col, .35), dark(col, .6)));
        pts.forEach(([px, py], i) => { if (i % 2 === 0 || i + 1 >= pts.length) return; const [nx, ny] = pts[i + 1], [lx, ly] = pts[i - 1]; poly(q, [[px, py], [nx, ny], [px + (nx - px) * .25, ny + 18]], 'rgba(0,0,0,.24)'); if (S.ice || L < 2) poly(q, [[px, py], [px + (lx - px) * .42, py + (ly - py) * .42], [px + 1, py + (ny - py) * .34], [px + (nx - px) * .36, py + (ny - py) * .36]], rgba(S.rim, S.ice ? .8 : .3)); });
        q.strokeStyle = rgba(S.rim, .6 - L * .16); q.lineWidth = .9; q.beginPath(); pts.forEach(([px, py], i) => (i ? q.lineTo(px, py) : q.moveTo(px, py))); q.stroke();
        if (S.lava && L) for (let i = 1; i < pts.length; i += 4) { const [px, py] = pts[i]; q.strokeStyle = '#ffb02e'; q.lineWidth = 1.5; q.shadowColor = '#ff5a10'; q.shadowBlur = 14; q.beginPath(); q.moveTo(px, py); q.lineTo(px + 3, py + 13); q.lineTo(px - 3, py + 25); q.lineTo(px + 5, py + 44); q.stroke(); q.shadowBlur = 0; }
        if (S.spires && L) for (let i = 0; i < 7; i++) { const px = rnd() * W, h = 24 + rnd() * 44, py = base - 4; poly(q, [[px - 4, py + 20], [px - 1.4, py - h], [px + 1.4, py - h], [px + 4, py + 20]], dark(col, .25), rgba(S.rim, .4), .5); oval(q, px, py - h, 4, 4, rad(q, px, py - h, 4, '#ffffff', '#ff4a70', 'rgba(255,40,90,0)')); }
        q.fillStyle = lin(q, 0, base - 26, 0, base + 24, rgba(S.sky[3], 0), rgba(S.sky[3], .22 - L * .06), rgba(S.sky[3], 0)); q.fillRect(0, base - 26, W, 50);
      });
      q.drawImage(vignette().c, 0, 0, W, H); // dentro lo sfondo: uno strato in meno a ogni fotogramma
    }, 2, 0, 0));
    const vignette = () => memo('vig', () => sprite(W, H, q => { const r = q.createRadialGradient(W / 2, H * .5, H * .3, W / 2, H * .5, H * .68); r.addColorStop(0, 'rgba(4,0,12,0)'); r.addColorStop(1, 'rgba(4,0,12,.58)'); q.fillStyle = r; q.fillRect(0, 0, W, H); const t = q.createLinearGradient(0, 0, 0, 44); t.addColorStop(0, 'rgba(6,2,18,.8)'); t.addColorStop(1, 'rgba(6,2,18,0)'); q.fillStyle = t; q.fillRect(0, 0, W, 44); }, 1, 0, 0));
    const cloudSpr = k => memo('cloud' + k, () => sprite(260, 120, q => { const r = seeded(31 + k * 5), c = SKY[k].neb; for (let i = 0; i < 26; i++) { const x = (r() - .5) * 180, y = (r() - .5) * 46, d = 20 + r() * 36; oval(q, x, y, d, d * .55, rad(q, x, y, d, rgba(c[i % 3], .11), rgba(c[i % 3], .04), rgba(c[i % 3], 0))); } }, 1));

    let skyNow = 0, skyWas = 0, skyMix = 1, seen = 0, blasts = [], plumes = [], bank = 0, lastX = W / 2;
    const motes = Array.from({ length: 26 }, (_, i) => ({ x: (i * 97) % W, y: (i * 211) % H, s: .5 + (i % 5) * .3, p: i }));
    // Esplosione a strati (lampo, fuoco, onda d'urto) con piume che cadono.
    const blast = (x, y, c, r = 26, n = 0) => {
      if (blasts.length > 24) blasts.shift(); blasts.push({ x, y, c, r, t: 0, life: .34 + r * .006, a: Math.random() * TAU });
      for (let i = 0; i < n && plumes.length < 90; i++) { const a = Math.random() * TAU, v = 40 + Math.random() * 110; plumes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: a, w: (Math.random() - .5) * 9, t: 0, life: .9 + Math.random() * .8, c, k: .6 + Math.random() * .7 }); }
    };
    const plumeSpr = c => memo('plume' + c, () => sprite(14, 8, q => feather(q, -6, 0, 0, 12, 2.4, dark(c, .2), lite(c, .3), lite(c, .75))));
    const stepGfx = dt => {
      blasts.forEach(b => b.t += dt); blasts = blasts.filter(b => b.t < b.life);
      plumes.forEach(p => { p.t += dt; const k = Math.exp(-2.4 * dt); p.vx *= k; p.vy = p.vy * k + 70 * dt; p.x += (p.vx + Math.sin(p.t * 7 + p.r) * 16) * dt; p.y += p.vy * dt; p.w *= k; }); plumes = plumes.filter(p => p.t < p.life);
    };

    const drawBird = (b, big = 1) => {
      const vx = b.rx === undefined ? 0 : b.x - b.rx; b.rx = b.x; b.tilt = (b.tilt || 0) + (clamp(-vx * .22, -.6, .6) - (b.tilt || 0)) * .16;
      halo(b.x, b.y, 25 * big, b.col, b.st === 'dive' ? .62 : .34);
      if (b.st === 'dive') for (let i = 1; i < 4; i++) put(birdSpr(b.col, frame(time * 20 + b.ph)), b.x + vx * -i * 3, b.y - i * 7, b.tilt, big, big, .22 - i * .05);
      put(birdSpr(b.col, frame(time * (b.st === 'dive' ? 20 : 11) + b.ph)), b.x, b.y, b.tilt, big * 1.16);
    };
    const drawBig = (b, big = 1) => {
      if (b.egg) {
        const near = clamp(1.6 - b.hatch, 0, 1.6) / 1.6, rot = Math.sin(time * (9 + near * 14) + b.ph) * (.05 + near * .22);
        halo(b.x, b.y, 28 + near * 16, b.col, .3 + near * .6); put(eggSpr(b.hawk, b.col), b.x, b.y, rot);
        if (near > .15) { g.save(); g.translate(b.x, b.y); g.rotate(rot); g.lineCap = 'round'; [['#ffffff', 1], [b.col, 2.6]].reverse().forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = near; g.beginPath(); g.moveTo(-10 * near, -1); g.lineTo(-5, 3); g.lineTo(-1, -3); g.lineTo(3, 3); g.lineTo(10 * near, -2); if (near > .5) { g.moveTo(-1, -3); g.lineTo(1, -11 * near); g.moveTo(3, 3); g.lineTo(1, 11 * near); } g.stroke(); }); g.restore(); }
        return;
      }
      const vx = b.rx === undefined ? 0 : b.x - b.rx; b.rx = b.x; b.tilt = (b.tilt || 0) + (clamp(-vx * .12, -.4, .4) - (b.tilt || 0)) * .12;
      const f = frame(time * (b.hawk ? 12 : 8) + b.ph); halo(b.x, b.y, 48 * big, b.col, .4);
      g.save(); g.translate(b.x, b.y); g.rotate(b.tilt); g.scale(big, big);
      [[-1, b.wl], [1, b.wr]].forEach(([s, gone]) => {
        const grown = gone > 1.2 ? 0 : 1 - gone / 1.2, stump = gone > 0;
        if (grown > 0) { const w = bigWing(b.hawk, b.col, f); g.save(); g.translate(s * 4, -3); g.scale(s * (.25 + .75 * grown), .4 + .6 * grown); g.drawImage(w.c, -w.ox, -w.oy, w.w, w.h); g.restore(); }
        if (stump) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + .4 * Math.sin(time * 22); g.drawImage(glow('#ffb02e').c, s * 8 - 8, -11, 16, 16); g.restore(); }
      });
      const s = bigBody(b.hawk, b.col); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
    };

    const flame = (x, y, k) => { const l = (13 + Math.sin(time * 61) * 3 + Math.sin(time * 37) * 2) * k; g.save(); g.globalCompositeOperation = 'lighter'; [['#ff4a1e', 3.4, 1.25, .55], ['#ffb02e', 2.3, .9, .8], ['#ffffff', 1.1, .5, 1]].forEach(([c, w, m, a]) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(x - w * k, y); g.quadraticCurveTo(x - w * .6 * k, y + l * m * .6, x, y + l * m); g.quadraticCurveTo(x + w * .6 * k, y + l * m * .6, x + w * k, y); g.fill(); }); g.restore(); };
    const drawShip = () => {
      bank += (clamp((ship.x - lastX) * .16, -1, 1) - bank) * .2; lastX = ship.x;
      if (deadT > 0) return;
      const blink = ship.inv > 0 && Math.floor(time * 14) % 2;
      halo(ship.x, ship.y + 14, 30, '#ff7a2e', .5); halo(ship.x, ship.y, 34, '#5ab8ff', .3);
      g.save(); g.translate(ship.x, ship.y); g.rotate(bank * .2); g.scale(1 - Math.abs(bank) * .18, 1); if (blink) g.globalAlpha = .35;
      flame(-4.6, 13, 1); flame(4.6, 13, 1); const s = shipSpr(); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
      if (ship.sh) {
        const k = clamp(ship.shT / SHIELD_TIME, 0, 1), R = 27 + Math.sin(time * 24) * .8; halo(ship.x, ship.y, 46, '#4ac8ff', .75);
        g.save(); g.translate(ship.x, ship.y); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fillStyle = rad(g, 0, 0, R, 'rgba(120,220,255,0)', 'rgba(90,200,255,.12)', 'rgba(150,235,255,.5)'); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(190,245,255,.42)'; g.lineWidth = .8; g.beginPath();
        for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { const cx = xx * 10.4 + (yy % 2 ? 5.2 : 0), cy = yy * 9 + (time * 16) % 18 - 9; for (let i = 0; i < 4; i++) { const a = i / 6 * TAU + Math.PI / 6, m = i ? 'lineTo' : 'moveTo'; g[m](cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); } } g.stroke(); g.restore();
        g.strokeStyle = '#d8f8ff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); g.restore();
      }
    };

    const drawBoss = () => {
      const x = boss.x, y = boss.y, tx0 = x - 72, ty0 = y + 34, pulse = .5 + .5 * Math.sin(time * 6);
      halo(x, y + 6, 150, '#8a4aff', .42); [-1, 1].forEach(s => { halo(x + s * 104, y + 27, 26 + pulse * 6, '#ff4a8a', .8); halo(x + s * 50, y - 29, 12, '#d8a0ff', .7); });
      put(hullSpr(), x, y);
      for (let i = 0; i < 13; i++) { const a = i - 6; if (Math.abs(a) < 2.4) continue; const on = Math.sin(time * 5 + i * 1.7) > -.3; g.fillStyle = on ? '#ffe9a0' : '#5a4688'; g.fillRect(x + a * 12 - 2, y + 11, 4, 2.6); if (on) halo(x + a * 12, y + 12, 6, '#ffc860', .55); }
      // Cabina di vetro con il pilota
      g.save(); g.beginPath(); g.ellipse(x, y, 22, 19.5, 0, 0, TAU); g.fillStyle = rad(g, x, y + 4, 24, '#ffdf80', '#ff6a2e', '#5a1020'); g.fill(); g.clip(); halo(x, y + 4, 30, '#ffb040', .5 + pulse * .5);
      const s = bigBody(false, '#ff5a4a'); g.drawImage(s.c, x - 17, y - 24 + Math.sin(time * 3), 34, 43); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, 18, 15.5, 0, Math.PI * 1.08, Math.PI * 1.45); g.stroke(); g.strokeStyle = rgba('#ff8a4a', .5 + pulse * .5); g.beginPath(); g.ellipse(x, y, 22, 19.5, 0, 0, TAU); g.stroke();
      boss.tiles.forEach(t => { const cx = tx0 + t.c * 16 + 8, cy = ty0 + t.r * 12 + 6; if (t.hp > 0) put(tileSpr(t.hp), cx, cy); else if ((t.c + t.r) % 2) halo(cx, cy, 8, '#ff6a2e', .25 + .2 * Math.sin(time * 9 + t.c * 2)); });
      const off = (time * 60) % 16, n = boss.belt.length, turn = Math.floor(time * 60 / 16) % n;
      g.fillStyle = 'rgba(20,8,44,.85)'; g.fillRect(x - 114, y + 78, 244, 4); g.fillStyle = 'rgba(190,140,255,.5)'; g.fillRect(x - 114, y + 78, 244, .8);
      for (let i = 0; i < n; i++) { if (!boss.belt[(i - turn + n) % n]) continue; const cx = x - 112 + off + i * 16 + 8; halo(cx, y + 80, 13, i % 2 ? '#c06bff' : '#ff5aa8', .5); put(cellSpr(i % 2), cx, y + 80); }
    };

    const drawBlast = b => {
      const k = b.t / b.life, o = 1 - k, R = b.r;
      halo(b.x, b.y, R * (1.5 + k * 1.2), b.c, o * .9); if (k < .35) halo(b.x, b.y, R * (1.1 - k), '#ffffff', 1 - k / .35);
      for (let i = 0; i < 7; i++) { const a = b.a + i / 7 * TAU, d = R * (.25 + 1.05 * Math.sqrt(k)) * (.7 + (i % 3) * .2); halo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, R * (.62 - k * .35), i % 2 ? '#ff9a2e' : b.c, o); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = lite(b.c, .55); g.lineCap = 'round'; g.globalAlpha = o; g.lineWidth = 1.6 * o + .3; g.beginPath(); for (let i = 0; i < 10; i++) { const a = b.a + i * .628 + .2, d = R * (.5 + 1.5 * k), l = R * .55 * o; g.moveTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); g.lineTo(b.x + Math.cos(a) * (d + l), b.y + Math.sin(a) * (d + l)); } g.stroke(); g.restore();
    };
    const FONT = 'ui-monospace, Menlo, Consolas, monospace';
    const label = (s, x, y, size, c, align = 'left', edge = 'rgba(8,2,20,.85)') => { g.font = `bold ${size}px ${FONT}`; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = Math.max(2.4, size * .2); g.strokeStyle = edge; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
    const banner = (lines) => {
      const h = 58 + (lines.length - 1) * 28, y = H / 2 - h / 2; g.save();
      g.fillStyle = lin(g, 0, 0, W, 0, 'rgba(10,4,26,.1)', 'rgba(10,4,26,.88)', 'rgba(10,4,26,.88)', 'rgba(10,4,26,.1)'); g.fillRect(0, y, W, h);
      g.fillStyle = lin(g, 0, 0, W, 0, 'rgba(255,176,46,0)', '#ffd27a', 'rgba(255,176,46,0)'); g.fillRect(0, y, W, 1.4); g.fillRect(0, y + h - 1.4, W, 1.4);
      lines.forEach((t, i) => { let z = i ? 16 : 30; g.font = `bold ${z}px ${FONT}`; const w = g.measureText(t).width; if (w > W - 30) z *= (W - 30) / w; label(t, W / 2, y + 39 + i * 28, z, i ? '#dfe5ff' : lin(g, 0, y + 14, 0, y + 42, '#fff6cf', '#ffb02e', '#ff6a2e'), 'center'); }); g.restore();
    };
    const drawSky = dt => {
      const k = state === 'title' ? 0 : kind(); if (k !== skyNow) { skyWas = skyNow; skyNow = k; skyMix = 0; } skyMix = Math.min(1, skyMix + dt * 1.1);
      if (skyMix < 1) g.drawImage(backdrop(skyWas).c, 0, 0, W, H);
      if (skyMix < 1) g.globalAlpha = skyMix; g.drawImage(backdrop(skyNow).c, 0, 0, W, H); g.globalAlpha = 1;
      if (SKY[skyNow].ice) { g.save(); g.globalCompositeOperation = 'lighter'; [['#30f0b0', .17, 0], ['#5a8cff', .24, 2], ['#b070ff', .31, 4]].forEach(([c, hh, p]) => { for (let x = 0; x < W; x += 7) { const yy = H * hh + Math.sin(x * .017 + time * .5 + p) * 26 + Math.sin(x * .041 - time * .8 + p) * 9, hgt = 62 + Math.sin(x * .05 + time + p) * 22; g.globalAlpha = .1 + .07 * Math.sin(x * .09 + time * 1.4 + p); g.drawImage(glow(c).c, x - 8, yy - hgt, 18, hgt * 1.5); } }); g.restore(); }
      for (let i = 0; i < 2; i++) put(cloudSpr(skyNow), W * (.2 + .5 * i) + Math.sin(time * .15 + i * 2) * 40, ((time * (12 + i * 5) + i * 260) % (H + 260)) - 130, 0, 1.4 + i * .3);
      stars.forEach(s => { g.fillStyle = `rgba(255,244,228,${.16 + s.s * .24})`; g.fillRect(s.x, s.y, s.s * .7, s.s * (s.s > 1.3 ? 4.5 : 1)); });
      const up = SKY[skyNow].ice ? 1 : -1; motes.forEach(m => { const y = (((m.y + up * time * (16 + m.s * 24)) % H) + H) % H, a = .35 + .35 * Math.sin(time * 3 + m.p); halo(m.x + Math.sin(time * .8 + m.p) * 14, y, 2.5 + m.s * 3, SKY[skyNow].fly, a * clamp(y / H * 1.5, .15, 1)); });
    };

    const render = () => {
      const now = performance.now() / 1000, dt = clamp(now - seen, 0, .05); seen = now;
      drawSky(dt); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      if (state === 'title') {
        const cy = H * .285; halo(W / 2, cy, 190, '#ff7a3c', .5);
        for (let i = 0; i < 9; i++) { const u = ((time * .06 + i / 9) % 1), b = { x: -30 + u * (W + 60), y: H * (.42 + .05 * (i % 3)) + Math.sin(time * 1.4 + i) * 9, ph: i, col: ['#ff5a4a', '#ffb02e', '#4fd8ff', '#c06bff'][i % 4] }; put(birdSpr(b.col, frame(time * 11 + i)), b.x, b.y, -.18, .8, .8, .95); }
        drawBig({ x: W / 2, y: cy - 62 + Math.sin(time * 1.6) * 5, ph: 0, col: '#ff8a3c', wl: 0, wr: 0, hawk: false }, 2.5);
        g.save(); g.textAlign = 'center'; g.font = `900 62px ${FONT}`; g.lineJoin = 'round'; const ty = cy + 38;
        g.strokeStyle = '#1a0420'; g.lineWidth = 14; g.strokeText('STORMO', W / 2, ty + 4); g.strokeStyle = '#ff4a2a'; g.lineWidth = 7; g.strokeText('STORMO', W / 2, ty); g.fillStyle = lin(g, 0, ty - 46, 0, ty + 4, '#ffffff', '#ffe27a', '#ff9a2e', '#d83a1e'); g.fillText('STORMO', W / 2, ty);
        const sw = (time * .35 % 1) * (W + 160) - 80; g.fillStyle = lin(g, sw - 40, 0, sw + 40, 0, 'rgba(255,255,255,0)', 'rgba(255,255,255,.85)', 'rgba(255,255,255,0)'); g.fillText('STORMO', W / 2, ty); g.restore();
        ['Trascina il dito: muovi', 'Fuoco automatico', 'Secondo dito: scudo a tempo'].forEach((t, i) => label(t, W / 2, H * .585 + i * 23, 14, '#e6eaff', 'center'));
        const s = shipSpr(), sy = H * .885; halo(W / 2, sy, 60, '#5ab8ff', .4); g.save(); g.translate(W / 2, sy + Math.sin(time * 2) * 3); g.scale(1.5, 1.5); flame(-4.6, 13, 1); flame(4.6, 13, 1); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
        g.globalAlpha = .84 + .16 * Math.sin(performance.now() / 180); label('TOCCA PER GIOCARE', W / 2, H * .755, 19, '#ffe27a', 'center'); g.globalAlpha = 1; label('RECORD ' + hi, W / 2, H * .8, 13, '#c3cbf0', 'center');
        return;
      }
      plumes.forEach(p => put(plumeSpr(p.c), p.x, p.y, p.r + p.t * p.w, p.k, p.k, Math.min(1, (p.life - p.t) * 2)));
      if (boss) drawBoss();
      bigs.forEach(b => drawBig(b)); birds.forEach(b => { if (b.st === 'enter' && b.t < 0) return; drawBird(b); });
      g.save(); g.globalCompositeOperation = 'lighter'; const bolt = boltSpr(pw.dbl > 0 ? '#ffd040' : '#ff8a2e'); shots.forEach(s => g.drawImage(bolt.c, s.x - 8, s.y - 17, 16, 46)); sparks.forEach(p => { const k = 1 - p.t / p.life; g.globalAlpha = Math.max(0, k); g.drawImage(glow(p.c).c, p.x - 5 * k - 2, p.y - 5 * k - 2, 10 * k + 4, 10 * k + 4); }); g.restore();
      ebul.forEach(b => { const l = Math.hypot(b.vx, b.vy) || 1; for (let i = 1; i < 5; i++) halo(b.x - b.vx / l * i * 4.5, b.y - b.vy / l * i * 4.5, 8 - i * 1.3, '#ff3a78', .55 - i * .1); put(orbSpr(), b.x, b.y, 0, 1 + .12 * Math.sin(time * 18 + b.x)); });
      pups.forEach(u => {
        const c = u.type === 'D' ? '#ffd27a' : '#7ad8ff', y = u.y + Math.sin(u.t * 6) * 2; halo(u.x, y, 28 + Math.sin(u.t * 8) * 4, c, .7); g.save(); g.translate(u.x, y);
        g.save(); g.rotate(u.t * 2.2); poly(g, [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i / 6 * TAU) * 14, Math.sin(i / 6 * TAU) * 14]), 'rgba(16,6,34,.88)', c, 2); g.restore();
        oval(g, 0, 0, 9, 9, rad(g, -3, -3, 13, '#ffffff', c, dark(c, .55))); g.restore(); label(u.type === 'D' ? '2' : 'S', u.x, y + 4.6, 13, '#1a0830', 'center', 'rgba(255,255,255,.55)');
      });
      blasts.forEach(drawBlast);
      g.save(); g.globalCompositeOperation = 'lighter'; rings.forEach(r => { const k = r.t / r.life, R = 6 + r.r1 * (1 - (1 - k) * (1 - k)); [[r.w * 3.2, .22], [r.w, .95]].forEach(([w, a]) => { g.strokeStyle = r.color; g.globalAlpha = a * (1 - k); g.lineWidth = w * (1 - k * .6); g.beginPath(); g.arc(r.x, r.y, R, 0, TAU); g.stroke(); }); }); g.restore();
      drawShip(); if (muzzle > 0 && deadT <= 0) { halo(ship.x, ship.y - 21, 17, '#ffd27a', 1); halo(ship.x, ship.y - 21, 8, '#ffffff', 1); }
      const bar = (x, y, w, h, k, c) => { g.fillStyle = 'rgba(8,3,24,.75)'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 3); g.strokeStyle = rgba(c, .55); g.lineWidth = .8; g.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); g.fillStyle = lin(g, 0, y, 0, y + h, lite(c, .6), c, dark(c, .4)); g.fillRect(x, y, w * clamp(k, 0, 1), h); g.fillStyle = 'rgba(8,3,24,.5)'; for (let i = 1; i < 10; i++) g.fillRect(x + w * i / 10, y, .8, h); };
      [['dbl', '#ffd27a', 'x2', 18], ['ext', '#7ad8ff', 'S+', 15]].forEach(([k, c, t, max], i) => { if (pw[k] > 0) { const y = 32 + i * 15; label(t, 10, y + 8, 11, c); bar(32, y + 1, 60, 6, pw[k] / max, c); } });
      label('PUNTI ' + score, 10, 20, 15, '#ffffff'); label('RECORD ' + hi, W - 10, 20, 15, '#ffe27a', 'right');
      const s = shipSpr(); for (let i = 0; i < lives; i++) g.drawImage(s.c, 8 + i * 24, H - 30, 24, 24);
      const ready = ship.shCd <= 0; bar(W - 110, H - 20, 100, 8, 1 - Math.min(1, ship.shCd / SHIELD_WAIT), ready ? '#5ad0ff' : '#6a78b0'); if (ready) halo(W - 60, H - 16, 58, '#3aa8ff', .16 + .08 * Math.sin(time * 5)); label('SCUDO', W - 116, H - 12, 11, ready ? '#bfeeff' : '#9aa4cc', 'right');
      g.textAlign = 'left';
      if (bannerT > 0 && state === 'play') banner([bannerTxt]);
      if (state === 'pause') banner(['PAUSA', 'START per continuare']);
      if (state === 'over') banner(['GAME OVER', 'PUNTI ' + score, 'Tocca per riprovare']);
    };

    return {
      update,
      render,
      debug: {
        goWave(n) { wave = n; spawnWave(); }, get wave() { return wave; }, get state() { return state; }, get ship() { return ship; },
        get birds() { return birds; }, get bigs() { return bigs; }, get boss() { return boss; }, get shots() { return shots; },
      },
      onPress(k) {
        if (k === 'b') raiseShield();
        if (k === 'start' || k === 'a') {
          if (state === 'title' || state === 'over') newGame();
          else if (k === 'start') state = state === 'play' ? 'pause' : 'play';
        }
      },
      onPointer(e) {
        if (state === 'title' || state === 'over') { if (e.type !== 'down') return; newGame(); }
        if (e.type === 'up') {
          if (e.id === finger) { finger = null; target = null; }
          return;
        }
        if (e.type === 'down') { if (finger === null) finger = e.id; else if (e.id !== finger) raiseShield(); }
        if (e.id === finger) target = { x: e.x };
      },
      onHide() { if (state === 'play') state = 'pause'; target = null; finger = null; },
    };
  },
});
