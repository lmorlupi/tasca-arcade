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
      score = 0; lives = 3; wave = 1; time = 0; extra = 0; api.fx.clear(); pups = []; rings = []; sparks = []; pw = { dbl: 0, ext: 0 };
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
      api.fx.burst(ship.x, ship.y, { n: 36, color: '#ffd27a', speed: 230, life: .8, size: 3, glow: true }); ring(ship.x, ship.y, '#ffd27a', 90, .6, 4); pw.dbl = 0;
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
      rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < r.life);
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
        if (b.egg) { b.x = Math.max(34, Math.min(W - 34, b.hx + Math.sin(b.age * 1.1 + b.ph) * 26)); b.hatch -= dt; if (b.hatch <= 0) { b.egg = false; b.age = 0; ring(b.x, b.y, b.col, 36, .4, 3); api.beep(420, .15, 'triangle', .1); } return; }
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
            api.fx.burst(b.x, b.y, { n: 14, color: b.col, speed: 140, life: .5, size: 2.5, glow: true }); ring(b.x, b.y, b.col, 32, .35, 2.5); if (!b.away) dropPup(b.x, b.y); api.beep(240, .1, 'square', .1); api.haptic(10);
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
            api.fx.burst(b.x, b.y, { n: b.egg ? 10 : 24, color: b.col, speed: 170, life: .6, size: 3, glow: true }); ring(b.x, b.y, b.col, 44, .45, 3); if (!b.egg) dropPup(b.x, b.y); api.beep(200, .14, 'square', .12); api.haptic(14);
          } else {
            const side = dx < 0 ? 'wl' : 'wr'; if (b[side] > 0) continue;
            s.dead = true; b[side] = 3.5; addPts(30, s.x, b.y); api.fx.burst(s.x, s.y, { n: 8, color: b.col, speed: 110, life: .4, size: 2.5 }); api.beep(330, .06, 'square', .08);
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
            if (t.hp <= 0) addPts(10); api.beep(150, .05, 'square', .08); break;
          }
        }
        if (s.dead) continue;
        if (Math.hypot(s.x - boss.x, s.y - boss.y) < 24) {
          s.dead = true; boss.hp--; api.fx.burst(boss.x, boss.y + 14, { n: 12, color: '#ff7a3c', speed: 170, life: .5, size: 3, glow: true }); api.beep(110, .12, 'sawtooth', .15); api.fx.shake(3, .12);
          if (boss.hp <= 0) {
            addPts(1500 + diff() * 500, boss.x, boss.y); api.fx.burst(boss.x, boss.y, { n: 90, color: '#ffd27a', speed: 320, life: 1.1, size: 4, glow: true });
            api.fx.shake(14, .7); api.fx.flash('#ffffff', .4, .7); ring(boss.x, boss.y, '#ffd27a', 220, .9, 6); ring(boss.x, boss.y, '#ff7a3c', 140, .7, 4); pups.push({ x: boss.x - 20, y: boss.y, type: 'D', t: 0 }, { x: boss.x + 20, y: boss.y, type: 'S', t: 0 }); api.haptic(80); boss = null; birds = []; ebul = [];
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
          if (ship.sh && dd < 30) { b.dead = true; addPts(60, b.x, b.y); api.fx.burst(b.x, b.y, { n: 10, color: '#7ad8ff', speed: 160, life: .4, size: 2.5, glow: true }); }
          else if (dd < 18) { b.dead = true; api.fx.burst(b.x, b.y, { n: 10, color: b.col, speed: 140, life: .4, size: 2.5 }); killShip(); }
        });
        birds = birds.filter(b => !b.dead);
        bigs.forEach(b => {
          const dd = Math.hypot(b.x - ship.x, b.y - ship.y);
          if (ship.sh && dd < 34) { b.dead = true; addPts(120, b.x, b.y); api.fx.burst(b.x, b.y, { n: 14, color: '#7ad8ff', speed: 160, life: .4, size: 2.5, glow: true }); }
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

    const drawBird = (b) => {
      const flap = Math.sin(time * 14 + b.ph) * 0.9, s = 1;
      g.save(); g.translate(b.x, b.y);
      g.fillStyle = b.col; g.shadowColor = b.col; g.shadowBlur = 8;
      // ali
      g.beginPath(); g.moveTo(-3, 0); g.lineTo(-16, -5 + flap * 9); g.lineTo(-11, 5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(3, 0); g.lineTo(16, -5 + flap * 9); g.lineTo(11, 5); g.closePath(); g.fill();
      // corpo
      g.fillStyle = '#fff3d6'; g.beginPath(); g.ellipse(0, 0, 5 * s, 8 * s, 0, 0, 7); g.fill();
      g.shadowBlur = 0; g.fillStyle = '#1a0e24'; g.fillRect(-3, -4, 2, 2); g.fillRect(1, -4, 2, 2);
      g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(-2, -1); g.lineTo(2, -1); g.lineTo(0, 3); g.fill();
      g.restore();
    };

    const drawBig = (b) => {
      g.save(); g.translate(b.x, b.y); g.shadowColor = b.col; g.shadowBlur = 10;
      if (b.egg) {
        g.rotate(Math.sin(time * 9 + b.ph) * (b.hatch < 1 ? 0.3 : 0.05));
        g.fillStyle = '#fff3d6'; g.beginPath(); g.ellipse(0, 0, 11, 15, 0, 0, 7); g.fill();
        g.shadowBlur = 0; g.fillStyle = b.col; [[-4, -5], [5, 1], [-2, 7]].forEach(([x, y]) => g.fillRect(x, y, 3, 3));
      } else {
        const flap = Math.sin(time * (b.hawk ? 12 : 8) + b.ph) * 7;
        g.fillStyle = b.col;
        [[-1, b.wl], [1, b.wr]].forEach(([s, gone]) => {
          const grown = gone > 1.2 ? 0 : 1 - gone / 1.2;
          if (grown <= 0) return;
          g.save(); g.scale(0.25 + 0.75 * grown, 1); g.beginPath(); g.moveTo(s * 6, -4); g.lineTo(s * 33, -10 + flap); g.lineTo(s * 26, 2 + flap * .5); g.lineTo(s * 20, -1 + flap * .4); g.lineTo(s * 15, 7); g.lineTo(s * 6, 5); g.closePath(); g.fill(); g.restore();
        });
        g.fillStyle = '#3a1f4a'; g.beginPath(); g.ellipse(0, 0, 8, 12, 0, 0, 7); g.fill();
        g.shadowBlur = 0; g.fillStyle = '#ffe27a'; g.fillRect(-4, -6, 3, 3); g.fillRect(1, -6, 3, 3);
        g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(-3, -1); g.lineTo(3, -1); g.lineTo(0, 6); g.fill();
      }
      g.restore();
    };

    const drawShip = () => {
      if (deadT > 0) return;
      if (ship.inv > 0 && Math.floor(time * 14) % 2) return;
      g.save(); g.translate(ship.x, ship.y);
      g.fillStyle = '#e8ecff'; g.shadowColor = '#7ad8ff'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(0, -17); g.lineTo(6, -2); g.lineTo(16, 10); g.lineTo(6, 7); g.lineTo(0, 12); g.lineTo(-6, 7); g.lineTo(-16, 10); g.lineTo(-6, -2); g.closePath(); g.fill();
      g.shadowBlur = 0; g.fillStyle = '#ff7a3c'; g.fillRect(-2, -8, 4, 8);
      g.fillStyle = 'rgba(255,200,90,' + (0.6 + Math.random() * 0.4) + ')'; g.beginPath(); g.moveTo(-3, 11); g.lineTo(3, 11); g.lineTo(0, 19 + Math.random() * 5); g.fill();
      if (ship.sh) { g.strokeStyle = 'rgba(122,216,255,.9)'; g.lineWidth = 2.5; g.shadowColor = '#7ad8ff'; g.shadowBlur = 14; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke(); g.fillStyle = 'rgba(122,216,255,.12)'; g.fill(); }
      g.restore();
    };

    const drawBoss = () => {
      const tx0 = boss.x - 72, ty0 = boss.y + 34;
      g.save();
      g.fillStyle = '#2a2145'; g.strokeStyle = '#7a6bb8'; g.lineWidth = 2; g.shadowColor = '#7a6bb8'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(boss.x - 92, boss.y + 22); g.lineTo(boss.x - 36, boss.y - 22); g.lineTo(boss.x + 36, boss.y - 22); g.lineTo(boss.x + 92, boss.y + 22); g.lineTo(boss.x + 72, boss.y + 34); g.lineTo(boss.x - 72, boss.y + 34); g.closePath(); g.fill(); g.stroke();
      g.shadowBlur = 0;
      boss.tiles.forEach(t => { if (t.hp <= 0) return; g.fillStyle = t.hp > 1 ? '#a7b0da' : '#6b76a8'; g.fillRect(tx0 + t.c * 16 + 1, ty0 + t.r * 12 + 1, 14, 10); });
      const off = (time * 60) % 16, n = boss.belt.length, turn = Math.floor(time * 60 / 16) % n;
      for (let i = 0; i < n; i++) { if (!boss.belt[(i - turn + n) % n]) continue; g.fillStyle = i % 2 ? '#c06bff' : '#8b4fd0'; g.fillRect(boss.x - 112 + off + i * 16 + 1, boss.y + 74, 14, 12); }
      const pulse = 0.6 + 0.4 * Math.sin(time * 6), hpf = boss.hp / boss.max;
      g.fillStyle = `rgba(255,${Math.round(90 + 120 * hpf)},60,${pulse})`; g.shadowColor = '#ff5a2a'; g.shadowBlur = 18;
      g.beginPath(); g.arc(boss.x, boss.y, 17, 0, 7); g.fill();
      g.shadowBlur = 0; g.fillStyle = '#fff'; g.beginPath(); g.arc(boss.x, boss.y, 6, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(boss.x - 30, boss.y - 38, 60, 5); g.fillStyle = '#ff7a3c'; g.fillRect(boss.x - 30, boss.y - 38, 60 * hpf, 5);
      g.restore();
    };

    const banner = (lines) => {
      g.save(); g.textAlign = 'center'; g.fillStyle = 'rgba(10,5,20,.7)'; g.fillRect(0, H / 2 - 52, W, 104);
      lines.forEach((t, i) => { g.fillStyle = i ? '#cfd5ff' : '#ffb02e'; g.font = (i ? 'bold 16px' : 'bold 30px') + ' ui-monospace, monospace'; g.fillText(t, W / 2, H / 2 - 12 + i * 28); });
      g.restore();
    };

    const render = () => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a0614'); gr.addColorStop(.7, '#241038'); gr.addColorStop(1, '#6a2a3a');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 3; i++) {
        const nx = W * (0.2 + 0.3 * i) + Math.sin(time * 0.15 + i * 2) * 40, ny = ((time * 14 + i * 230) % (H + 240)) - 120;
        const ng = g.createRadialGradient(nx, ny, 0, nx, ny, 150); ng.addColorStop(0, ['rgba(255,90,74,.10)', 'rgba(122,216,255,.08)', 'rgba(192,107,255,.10)'][i]); ng.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = ng; g.fillRect(nx - 150, ny - 150, 300, 300);
      }
      stars.forEach(s => { g.fillStyle = 'rgba(255,240,220,' + (0.25 + s.s * 0.3) + ')'; g.fillRect(s.x, s.y, s.s, s.s * (s.s > 1.4 ? 3 : 1)); });
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      if (state === 'title') {
        g.textAlign = 'center';
        g.fillStyle = '#ff7a3c'; g.shadowColor = '#ff7a3c'; g.shadowBlur = 18; g.font = 'bold 54px ui-monospace, monospace'; g.fillText('STORMO', W / 2, H * 0.3); g.shadowBlur = 0;
        birds = [{ x: W / 2 - 60, y: H * 0.4, ph: 0, col: '#ff5a4a' }, { x: W / 2, y: H * 0.4 + 14, ph: 1, col: '#ffb02e' }, { x: W / 2 + 60, y: H * 0.4, ph: 2, col: '#4fd8ff' }];
        birds.forEach(drawBird); birds = [];
        g.fillStyle = '#cfd5ff'; g.font = '15px ui-monospace, monospace';
        ['Trascina il dito: muovi', 'Fuoco automatico', 'Secondo dito: scudo a tempo'].forEach((t, i) => g.fillText(t, W / 2, H * 0.55 + i * 24));
        g.fillStyle = '#ffe27a'; g.font = 'bold 18px ui-monospace, monospace'; if (Math.floor(time * 2) % 2 === 0 || true) g.fillText('TOCCA PER GIOCARE', W / 2, H * 0.78);
        g.fillStyle = '#8a93b8'; g.font = '14px ui-monospace, monospace'; g.fillText('RECORD ' + hi, W / 2, H * 0.85);
        return;
      }
      birds.forEach(b => { if (b.st === 'enter' && b.t < 0) return; drawBird(b); });
      bigs.forEach(drawBig);
      if (boss) drawBoss();
      g.fillStyle = '#ffe9a8'; g.shadowColor = '#ffb02e'; g.shadowBlur = 6; shots.forEach(s => g.fillRect(s.x - 1.5, s.y - 7, 3, 14));
      g.fillStyle = '#ff6a8a'; g.shadowColor = '#ff2a5a'; g.shadowBlur = 8; ebul.forEach(b => { g.beginPath(); g.arc(b.x, b.y, 4, 0, 7); g.fill(); });
      g.shadowBlur = 0;
      sparks.forEach(p => { g.globalAlpha = Math.max(0, 1 - p.t / p.life); g.fillStyle = p.c; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }); g.globalAlpha = 1;
      pups.forEach(u => {
        const c = u.type === 'D' ? '#ffd27a' : '#7ad8ff', bob = Math.sin(u.t * 6) * 2;
        g.save(); g.translate(u.x, u.y + bob); g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = 'rgba(20,10,30,.85)'; g.strokeStyle = c; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0; g.fillStyle = c; g.font = 'bold 13px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(u.type === 'D' ? '2' : 'S', 0, 5); g.restore();
      });
      rings.forEach(r => { const k = r.t / r.life; g.strokeStyle = r.color; g.globalAlpha = 1 - k; g.lineWidth = r.w * (1 - k * 0.6); g.shadowColor = r.color; g.shadowBlur = 8; g.beginPath(); g.arc(r.x, r.y, 6 + r.r1 * k, 0, 7); g.stroke(); });
      g.globalAlpha = 1; g.shadowBlur = 0;
      if (muzzle > 0 && deadT <= 0) { g.fillStyle = 'rgba(255,240,180,.8)'; g.beginPath(); g.arc(ship.x, ship.y - 18, 7, 0, 7); g.fill(); }
      drawShip();
      // potenziamenti attivi
      [['dbl', '#ffd27a', 'x2', 18], ['ext', '#7ad8ff', 'S+', 15]].forEach(([k, c, t, max], i) => { if (pw[k] > 0) { const y = 34 + i * 14; g.fillStyle = c; g.font = 'bold 11px ui-monospace, monospace'; g.textAlign = 'left'; g.fillText(t, 10, y + 8); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(30, y, 60, 6); g.fillStyle = c; g.fillRect(30, y, 60 * pw[k] / max, 6); } });
      g.textAlign = 'left';
      // HUD
      g.fillStyle = '#eef1ff'; g.font = 'bold 15px ui-monospace, monospace'; g.fillText('PUNTI ' + score, 10, 20);
      g.textAlign = 'right'; g.fillText('RECORD ' + hi, W - 10, 20);
      g.textAlign = 'left'; g.fillStyle = '#ffb02e'; g.fillText('♥'.repeat(Math.max(0, lives)), 10, H - 10);
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(W - 110, H - 20, 100, 8);
      g.fillStyle = ship.shCd > 0 ? '#5a6aa0' : '#7ad8ff'; g.fillRect(W - 110, H - 20, 100 * (1 - Math.min(1, ship.shCd / SHIELD_WAIT)), 8);
      g.fillStyle = '#8a93b8'; g.font = '11px ui-monospace, monospace'; g.textAlign = 'right'; g.fillText('SCUDO', W - 114, H - 12);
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
