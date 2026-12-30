registerGame({
  id: 'galaxy-strike',
  title: 'GALAXY STRIKE',
  color: '#3d5fe0',
  blurb: "Muovi la nave con le frecce e spara con FUOCO: libera quella catturata per il doppio fuoco.",
  inputs: ['◀ ▶', 'FUOCO', 'VIBRAZIONE'],
  size: [360, 640],
  bg: '#070b18',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    const W = cv.width, H = cv.height;
    const SHIP_Y = H - 62;
    const DX = 27, DY = 27, TOP = 78;
    const TAU = Math.PI * 2, HP = Math.PI / 2;
    const ENEMY_FLIGHT_SPEED = 0.79, ENEMY_SHOT_SPEED = 0.85;
    const STARTING_RESERVE = 3;
    const PAL = ['#070b18', '#1f2744', '#5a6aa0', '#eef1ff'];

    const COLOR = [['#f5d31c'], ['#e5413b'], ['#4cc24a', '#a655b8'], ['#f7b84b'], ['#63d68d'], ['#a5b5ff'], ['#64d7ee'], ['#f58ba3'], ['#68a8ff'], ['#ff7a6e']];
    const MAXHP = [1, 1, 2, 1, 1, 1, 1, 1, 1, 1];
    const ATT = new Set(['dive', 'escort', 'beamIn', 'beam', 'back', 'mutant']);

    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, reserve = STARTING_RESERVE, stage = 1, time = 0, nextExtra = 20000;
    let ship, shots, enemies, ebullets, texts, rescue, capt;
    let phase = 'intro', phaseT = 0, et = 0, attackT = 1, challenge = false, chHits = 0, chTotal = 0;
    let deadT = 0, finalDeath = false, trigger = false, cd = 0, flashMsg = '', flashT = 0, beamSnd = 0, resultLines = [];
    let fired = 0, hitsTotal = 0, sway = 0, breath = 0;
    let mutationT = 3.5, mutations = 0, groups = [], blasts = [];
    const SPECIAL = ['SCORPIONI', 'RAZZE', 'GALBOSS'];
    const mutationType = () => 3 + Math.floor((stage - 4) / 4) % 3;
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.8 + .4 }));

    const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
    const vDive = () => Math.min(340, 210 + stage * 8);
    const maxAtt = () => Math.min(2 + (stage >> 1), 7);
    // I bordi lasciano un po' di respiro: gli attacchi mirano alla corsia interna.
    const attackX = () => Math.max(46, Math.min(W - 46, ship.x));
    const bz = (x0, y0, cx, cy, x1, y1, u) => {
      const m = 1 - u;
      return [m * m * x0 + 2 * m * u * cx + u * u * x1, m * m * y0 + 2 * m * u * cy + u * u * y1,
        2 * m * (cx - x0) + 2 * u * (x1 - cx), 2 * m * (cy - y0) + 2 * u * (y1 - cy)];
    };

    // Suoni (solo oscillatori, originali)
    const arp = (notes, step, type, vol) => notes.forEach((f, i) => setTimeout(() => api.beep(f, step * 1.4, type || 'square', vol || 0.04), i * step * 1000));
    const sfx = {
      shot: () => api.beep(1000, 0.03, 'square', 0.02),
      hit: () => api.beep(320, 0.05, 'square', 0.04),
      boom: () => { api.beep(190, 0.14, 'sawtooth', 0.05); setTimeout(() => api.beep(110, 0.2, 'sawtooth', 0.04), 60); },
      ship: () => { api.beep(120, 0.5, 'sawtooth', 0.06); setTimeout(() => api.beep(70, 0.5, 'sawtooth', 0.05), 120); },
    };

    const flash = s => { flashMsg = s; flashT = 1.6; };
    const addText = (x, y, s) => texts.push({ x, y, s: String(s), t: 0.9 });
    const boom = (x, y, color, n = 10) => {
      api.fx.burst(x, y, { n, color, speed: 180, life: 0.8, size: 2.2, drag: 0, glow: true });
      if (blasts.length > 24) blasts.shift();
      blasts.push({ x, y, c: color, r: n < 6 ? 9 : 8 + n * 1.25, t: 0, life: n < 6 ? .18 : .3 + n * .012, a: Math.random() * TAU });
    };
    const addScore = n => {
      score += n;
      while (score >= nextExtra) {
        reserve = Math.min(reserve + 1, 6); nextExtra = nextExtra === 20000 ? 70000 : nextExtra + 70000;
        flash('NAVE EXTRA'); arp([523, 659, 784, 1047], 0.09, 'triangle', 0.05);
      }
    };

    // Formazione: 10 colonne, 5 righe (4 boss, 16 farfalle, 20 api).
    const slotOf = e => {
      const br = 1 + 0.09 * breath;
      return { x: W / 2 + sway + (e.col - 4.5) * DX * br, y: TOP + e.row * DY * (1 + 0.04 * breath) };
    };
    const mk = (type, col, row, gi, i) => ({ type, col, row, gi, m: i, hp: MAXHP[type], state: 'wait', x: 0, y: -40, th: HP, v: 250, delay: 0.15 + gi * 2.5 + i * 0.13, sc: [], si: 0, st: 0 });

    // Dal quadro 5 la formazione cambia forma: diamante, ali, scacchiera, poi il ciclo si ripete.
    const FORMS = ['', 'DIAMANTE', 'ALI', 'SCACCHIERA', 'FRECCIA', 'ANELLO', 'COLONNE', ''];
    const formVariant = () => (stage < 5 ? 0 : [1, 2, 3, 4, 5, 6, 7][(stage - 5) % 7]);
    const variantCells = v => {
      const out = [], row = (r, type, cols) => cols.forEach(c => out.push([type, c, r]));
      const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
      row(0, 2, [3, 4, 5, 6]);
      if (v === 1) { row(1, 1, rng(2, 7)); row(2, 1, rng(1, 8)); row(3, 0, rng(2, 7)); row(4, 0, rng(3, 6)); }
      else if (v === 2) { row(1, 1, [1, 2, 7, 8]); row(2, 1, [0, 1, 2, 7, 8, 9]); row(3, 0, [0, 1, 2, 7, 8, 9]); row(4, 0, [0, 1, 8, 9]); row(2, 0, [4, 5]); row(3, 0, [4, 5]); row(4, 0, [4, 5]); }
      else if (v === 4) { row(1, 1, [4, 5]); row(2, 1, rng(3, 6)); row(3, 1, [2, 3, 6, 7]); row(3, 0, [4, 5]); row(4, 0, [1, 2, 7, 8]); row(5, 0, [0, 1, 8, 9]); }
      else if (v === 5) { row(1, 1, [2, 3, 6, 7]); row(2, 1, [1, 8]); row(3, 0, [1, 8]); row(4, 0, [2, 3, 6, 7]); row(5, 0, rng(3, 6)); row(2, 0, [4, 5]); row(3, 0, [4, 5]); }
      else if (v === 6) { for (let r = 1; r <= 4; r++) row(r, r <= 2 ? 1 : 0, [0, 1, 3, 6, 8, 9]); row(5, 0, [3, 6]); }
      else { for (let r = 1; r <= 5; r++) row(r, r <= 2 ? 1 : 0, rng(0, 9).filter(c => (c + r) % 2 === 0)); }
      return out;
    };
    const buildFormation = () => {
      const v = formVariant();
      if (v) {
        variantCells(v).forEach(([type, col, row], i) => {
          const gi = row <= 1 ? 0 : row === 2 ? 1 : row === 3 ? (col < 5 ? 2 : 3) : (col < 5 ? 3 : 4);
          enemies.push(mk(type, col, row, gi, i % 8));
        });
        return;
      }
      const G = [[], [], [], [], []];
      const put = (gi, type, col, row) => G[gi].push([type, col, row]);
      [3, 4, 5, 6].forEach(c => { put(0, 2, c, 0); put(0, 1, c, 1); });
      for (let c = 1; c <= 8; c++) put(1, 1, c, 2);
      [1, 2, 7, 8].forEach(c => put(2, 1, c, 1)); [3, 4, 5, 6].forEach(c => put(2, 0, c, 3));
      [0, 1, 2, 7, 8, 9].forEach(c => put(3, 0, c, 3)); [4, 5].forEach(c => put(3, 0, c, 4));
      [0, 1, 2, 3, 6, 7, 8, 9].forEach(c => put(4, 0, c, 4));
      G.forEach((arr, gi) => arr.forEach((m, i) => enemies.push(mk(m[0], m[1], m[2], gi, i))));
    };

    // Quadro bonus: 5 gruppi da 8 che attraversano lo schermo senza sparare.
    const CH = [
      t => ({ x: W / 2 + W * 0.36 * Math.sin(1.7 * t), y: -20 + 150 * t }),
      t => ({ x: W / 2 - W * 0.36 * Math.sin(1.7 * t), y: -20 + 150 * t }),
      t => ({ x: -20 + 170 * t, y: H * 0.30 + H * 0.17 * Math.sin(1.9 * t) }),
      t => ({ x: W + 20 - 170 * t, y: H * 0.30 + H * 0.17 * Math.sin(1.9 * t) }),
      t => ({ x: W / 2 + W * 0.30 * Math.sin(2.6 * t), y: -20 + 110 * t + H * 0.10 * (1 - Math.cos(2.6 * t)) }),
    ];
    const CH_LOOP = [
      t => ({ x: -20 + 150 * t, y: H * 0.16 + H * 0.34 * Math.sin(Math.min(Math.PI, t * 1.05)) }),
      t => ({ x: W + 20 - 150 * t, y: H * 0.16 + H * 0.34 * Math.sin(Math.min(Math.PI, t * 1.05)) }),
      t => ({ x: W * 0.28 + 55 * Math.sin(3 * t), y: -20 + 135 * t }),
      t => ({ x: W * 0.72 - 55 * Math.sin(3 * t), y: -20 + 135 * t }),
      t => ({ x: W / 2 + W * 0.22 * Math.asin(Math.sin(2.4 * t)), y: -20 + 120 * t }),
    ];
    const CH_SPIRAL = [
      t => ({ x: -20 + 120 * t + 45 * Math.sin(4 * t), y: H * 0.22 + 45 * Math.cos(4 * t) + 22 * t }),
      t => ({ x: W + 20 - 120 * t - 45 * Math.sin(4 * t), y: H * 0.22 + 45 * Math.cos(4 * t) + 22 * t }),
      t => ({ x: W / 2 + (30 + 40 * t) * Math.sin(2.5 * t), y: -20 + 105 * t }),
      t => ({ x: W / 2 - (30 + 40 * t) * Math.sin(2.5 * t), y: -20 + 105 * t }),
      t => ({ x: W / 2 + W * 0.36 * Math.cos(1.4 * t), y: -20 + 140 * t }),
    ];
    // Ogni coreografia e' costruita a coppie speculari: m riflette un percorso sull'altro lato.
    const m = f => t => { const p = f(t); return { x: W - p.x, y: p.y }; };
    const pair = (a, b, c) => [a, m(a), b, m(b), c];
    const CH_U = pair(
      t => ({ x: W * 0.14 + W * 0.36 * (1 - Math.cos(Math.min(Math.PI, t * 1.2))), y: t < 2.6 ? -20 + H * 0.52 * Math.sin(Math.min(Math.PI / 2, t * 0.9)) : H * 0.52 - 20 - 190 * (t - 2.6) }),
      t => ({ x: -20 + 140 * t, y: H * 0.46 - 70 * t + 60 * Math.sin(2.2 * t) }),
      t => ({ x: W / 2 + W * 0.18 * Math.sin(3.4 * t), y: -20 + 130 * t }));
    const CH_CROSS = pair(
      t => ({ x: -20 + 160 * t, y: 60 + 150 * t * (t < 1.4 ? 1 : 1.4 / t) + 40 * Math.sin(2 * t) }),
      t => ({ x: -20 + 130 * t, y: H * 0.55 - 100 * t + 30 * Math.sin(5 * t) }),
      t => ({ x: W / 2 + W * 0.34 * Math.sin(2 * t) * Math.cos(0.7 * t), y: -20 + 100 * t }));
    const CH_EIGHT = pair(
      t => ({ x: W * 0.3 + W * 0.2 * Math.sin(2.6 * t), y: t < 4.2 ? -20 + 190 * Math.min(1, t) + 60 * Math.sin(5.2 * t) * Math.min(1, t) : 170 - 200 * (t - 4.2) }),
      t => ({ x: -20 + 105 * t + 55 * Math.sin(3.6 * t), y: H * 0.34 + 55 * (1 - Math.cos(3.6 * t)) }),
      t => ({ x: W / 2 + 90 * Math.sin(3 * t), y: -20 + 90 * t + 40 * Math.sin(6 * t) }));
    const CH_STAIR = pair(
      t => ({ x: -20 + 190 * (Math.floor(t) * 0.5 + Math.min(0.5, t - Math.floor(t))), y: 70 + 150 * (Math.floor(t) * 0.5 + Math.max(0, t - Math.floor(t) - 0.5)) }),
      t => ({ x: W * 0.12 + W * 0.3 * Math.abs(Math.sin(1.5 * t)), y: -20 + 120 * t }),
      t => ({ x: W / 2 + W * 0.3 * Math.sin(1.1 * t), y: -20 + 150 * t - 50 * Math.abs(Math.sin(3.2 * t)) }));
    const CH_DROP = pair(
      t => ({ x: W * 0.1 + 34 * t, y: -20 + H * 0.66 * Math.sin(Math.min(Math.PI, t * 1.15)) - Math.max(0, t - 2.73) * 200 }),
      t => ({ x: W * 0.34 + 45 * Math.sin(7 * t) * Math.min(1, t), y: -20 + 125 * t }),
      t => ({ x: W / 2 + 26 * t * Math.sin(4 * t), y: -20 + 115 * t }));
    const CH_SETS = [CH, CH_LOOP, CH_SPIRAL, CH_U, CH_CROSS, CH_EIGHT, CH_STAIR, CH_DROP];
    const chSet = () => Math.floor((stage - 3) / 4) % CH_SETS.length;
    const chPaths = () => CH_SETS[chSet()];
    let chGroup = [];
    const buildChallenge = () => {
      const cycle = Math.floor((stage - 3) / 4) % 8;
      const special = [0, 6, 7, 3, 4, 5, 2, 8][cycle];
      const types = cycle === 0 ? [0, 1, 0, 1, 0] : [special, special, special, special, special];
      for (let gi = 0; gi < 5; gi++) for (let i = 0; i < 8; i++) {
        const e = mk(types[gi], 0, 0, gi, i); e.hp = 1; e.delay = 0.2 + gi * 2.6 + i * 0.2; e.t = 0; enemies.push(e);
      }
      chTotal = 40; chGroup = [0, 0, 0, 0, 0];
    };

    const spawnStage = () => {
      enemies = []; ebullets = []; shots = []; rescue = null; capt = null;
      challenge = stage % 4 === 3; chHits = 0; chTotal = 0; resultLines = [];
      mutationT = 3.5; mutations = 0; groups = [];
      phase = 'intro'; phaseT = 2.2; et = 0;
      if (challenge) buildChallenge(); else buildFormation();
      arp([523, 659, 784, 1047], 0.1, 'square', 0.03);
    };
    const respawn = () => { deadT = 0; ship.x = W / 2; ship.inv = 2.4; ship.dual = false; ship.shield = true; };
    const saved = () => api.store.get('stage', 1);
    const newGame = (from = 1) => {
      score = 0; reserve = STARTING_RESERVE; stage = from; nextExtra = 20000; fired = 0; hitsTotal = 0;
      api.fx.clear(); texts = []; blasts = []; deadT = 0; finalDeath = false; cd = 0; trigger = false; capt = null; rescue = null;
      ship = { x: W / 2, inv: 0, dual: false, shield: true };
      spawnStage(); state = 'play';
    };
    const endGame = () => {
      state = 'over';
      if (score > hi) { hi = score; api.store.set('hi', hi); }
    };

    const hitShip = hx => {
      if (ship.inv > 0 || deadT > 0 || capt) return;
      if (ship.dual) {
        ship.dual = false; ship.inv = 1.4;
        boom(hx > ship.x ? ship.x + 13 : ship.x - 13, SHIP_Y, '#eef1ff', 16); api.haptic(40); sfx.ship(); api.fx.shake(4, 0.25);
        ebullets = []; return;
      }
      if (ship.shield) {
        ship.shield = false; ship.inv = 1.6;
        ebullets = [];
        boom(ship.x, SHIP_Y, '#6ad0ff', 12); api.haptic(18); sfx.hit();
        flash('SCUDO ESAURITO');
        return;
      }
      boom(ship.x, SHIP_Y, '#eef1ff', 22); api.haptic(50); sfx.ship(); ebullets = [];
      api.fx.shake(7, 0.45); api.fx.flash('#e5413b', 0.25, 0.4);
      if (reserve > 0) { reserve--; finalDeath = false; } else finalDeath = true;
      deadT = 1.6;
    };

    const aimShot = e => {
      if (ebullets.length >= 3 + Math.min(4, stage)) return;
      const dx = attackX() - e.x, dy = SHIP_Y - e.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(230, 140 + stage * 6);
      ebullets.push({ x: e.x, y: e.y + 8, vx: dx / d * sp * ENEMY_SHOT_SPEED, vy: Math.max(60, dy / d * sp) * ENEMY_SHOT_SPEED });
    };

    // --- movimenti dei nemici ---
    const turtle = (e, dt) => {
      let left = dt;
      while (left > 1e-9 && e.si < e.sc.length) {
        const st = e.sc[e.si], take = Math.min(left, st[0] - e.st);
        e.th += st[1] * take; e.x += Math.cos(e.th) * e.v * take; e.y += Math.sin(e.th) * e.v * take;
        e.st += take; left -= take;
        if (e.st >= st[0] - 1e-9) { e.si++; e.st = 0; }
      }
      return left;
    };
    const startEntry = e => {
      // Sei modi di entrare, a rotazione: classico, scambiato (lati/alto), doppia scia incrociata,
      // risalita dal basso, fila unica al centro e ventaglio dagli angoli.
      const gi = e.gi, style = (stage - 1) % 6;
      const s = (style === 2 ? e.m : gi) % 2 === 0 ? -1 : 1;
      const side = style === 0 ? gi === 2 || gi === 3 : style === 1 ? gi !== 2 && gi !== 3 : gi % 2 === 1;
      e.entryShot = Math.random() < Math.min(0.3, Math.max(0, stage - 3) * 0.06);
      e.v = Math.min(330, 250 + stage * 4);
      if (style === 3 && (gi === 2 || gi === 3)) {
        const u = gi === 2 ? -1 : 1;
        e.x = u < 0 ? -18 : W + 18; e.y = H * 0.66; e.th = u < 0 ? -0.15 : Math.PI + 0.15;
        e.sc = [[0.5, 0], [0.55, u * 2.4], [TAU / 5.5, u * 5.5]];
      } else if (style === 4) {
        const u = e.m % 2 ? 1 : -1;
        e.x = W / 2 + u * 10; e.y = -18; e.th = HP;
        e.sc = [[0.6, 0], [0.55, -u * 2.9], [TAU / 6, -u * 6]];
      } else if (style === 5) {
        const u = gi % 2 ? 1 : -1;
        e.x = u < 0 ? -18 : W + 18; e.y = -18; e.th = u < 0 ? 0.9 : Math.PI - 0.9;
        e.sc = [[0.6 + (e.m % 2) * 0.12, 0], [0.7, u * 2.6], [TAU / 6, -u * 6]];
      } else if (side) {
        e.x = s < 0 ? -18 : W + 18; e.y = H * 0.30; e.th = s < 0 ? 0.35 : Math.PI - 0.35;
        e.sc = [[0.55, 0], [0.6, s * 3.2], [TAU / 5.5, -s * 5.5]];
      } else {
        e.x = W / 2 + s * (gi === 4 ? W * 0.12 : W * 0.30); e.y = -18; e.th = HP;
        e.sc = [[0.7, 0], [0.87, s * 3.6], [TAU / 5.5, -s * 5.5]];
      }
      e.si = 0; e.st = 0; e.state = 'enter';
    };
    const startHome = e => {
      const s = slotOf(e), d = Math.hypot(s.x - e.x, s.y - e.y) || 1;
      e.h = { x0: e.x, y0: e.y, cx: e.x + Math.cos(e.th) * d * 0.45, cy: e.y + Math.sin(e.th) * d * 0.45, t: 0, T: Math.max(0.45, d * 1.15 / (e.v || 250)) };
      e.state = 'home';
    };
    const launchDive = e => {
      const k = e.x < W / 2 ? 1 : -1;
      e.v = vDive(); e.th = HP; e.si = 0; e.st = 0; e.shotsLeft = stage < 2 ? 1 : stage < 5 ? 2 : 3; e.fireT = 0.35 + Math.random() * 0.3;
      e.sc = e.type === 0 ? [[0.30, k * 5.2], [0.55, -k * 5.2]]
        : e.type === 1 ? [[0.25, k * 5], [TAU / 6, -k * 6], [0.2, 0]]
        : [[0.6, k * 1.1]];
      // Picchiate nuove nei quadri alti: zig-zag, arco largo e dardo veloce.
      const roll = Math.random();
      if (stage >= 6 && e.type === 0 && roll < 0.35) e.sc = [[0.2, k * 4], [0.25, -k * 7], [0.25, k * 7], [0.3, -k * 4]];
      else if (stage >= 9 && e.type === 1 && roll < 0.4) e.sc = [[0.35, k * 4], [0.7, -k * 2.2]];
      else if (stage >= 8 && e.type <= 1 && roll > 0.75) { e.v = Math.min(380, e.v * 1.3); e.sc = [[0.15, k * 1.5]]; }
      e.state = 'dive'; api.beep(700, 0.06, 'triangle', 0.025);
    };
    const startBossDive = (e, form) => {
      launchDive(e);
      if (e.holding) return;
      const gs = form.filter(o => o.type === 1 && o.state === 'form').sort((a, b) => Math.abs(a.col - e.col) - Math.abs(b.col - e.col)).slice(0, Math.random() < 0.5 ? 2 : 1);
      gs.forEach((o, i) => { o.state = 'escort'; o.lead = e; o.ox = i ? 22 : -22; o.oy = 14; o.shotsLeft = 1; o.fireT = 0.6; });
    };
    const startBeam = e => {
      const tx = Math.max(46, Math.min(W - 46, ship.x)), ty = Math.max(SHIP_Y - 190, TOP + 5 * DY + 30);
      e.state = 'beamIn'; e.v = 250;
      e.b = { x0: e.x, y0: e.y, x1: tx, y1: ty, cx: e.x - (e.x < W / 2 ? 1 : -1) * 90, cy: e.y + (ty - e.y) * 0.45, t: 0, T: 1.2 };
    };
    const beamHalf = d => 9 + d * 0.15;
    const beginCapture = e => {
      capt = { boss: e, t: 0, x0: ship.x };
      api.haptic(40); arp([880, 740, 620, 520, 440, 370], 0.1, 'triangle', 0.05);
    };
    const finishCapture = () => {
      const b = capt.boss; capt = null;
      b.holding = true; flash('NAVE CATTURATA');
      if (reserve > 0) { reserve--; finalDeath = false; } else finalDeath = true;
      deadT = 1.4;
      b.v = 250; b.th = HP; startHome(b);
    };

    const pickAttack = form => {
      const e = form[(Math.random() * form.length) | 0];
      if (e.type === 2) {
        const canBeam = !e.holding && !ship.dual && deadT <= 0 && !capt && !rescue && !finalDeath
          && !enemies.some(b => b.holding || b.state === 'beamIn' || b.state === 'beam');
        if (canBeam && Math.random() < 0.55) startBeam(e); else startBossDive(e, form);
      } else {
        launchDive(e);
        if (stage >= 3 && Math.random() < 0.5) {
          const nb = form.find(o => o !== e && o.state === 'form' && o.type === e.type && o.row === e.row && Math.abs(o.col - e.col) === 1);
          if (nb) launchDive(nb);
        }
      }
    };

    const startMutation = e => {
      if (!e || e.dead || e.state !== 'form' || e.type > 1 || stage < 4 || challenge) return false;
      e.state = 'morph'; e.morphT = 0; mutations++; flash(SPECIAL[mutationType() - 3]);
      api.beep(460, .15, 'triangle', .025); return true;
    };
    const splitMutation = e => {
      const group = { type: mutationType(), base: { type: e.type, col: e.col, row: e.row, gi: e.gi }, x: e.x, y: e.y, killed: 0, resolved: false, members: [] };
      e.dead = true; groups.push(group);
      for (let i = 0; i < 3; i++) {
        const n = mk(group.type, e.col, e.row, e.gi, i);
        Object.assign(n, { state: 'mutant', x: e.x, y: e.y, th: HP, t: -i * .18, group, member: i, shotsLeft: 0 });
        group.members.push(n); enemies.push(n);
      }
      boom(e.x, e.y, COLOR[group.type][0], 8);
    };
    const resolveGroups = () => {
      for (const group of groups) if (!group.resolved && group.members.every(e => e.dead)) {
        group.resolved = true;
        if (group.killed < 3) {
          const b = group.base, e = mk(b.type, b.col, b.row, b.gi, 0);
          e.state = 'back'; e.x = slotOf(e).x; e.y = -24; e.v = vDive(); enemies.push(e);
        }
      }
    };

    const kill = e => {
      if (e.dead) return;
      e.dead = true;
      const diving = ATT.has(e.state);
      let pts;
      if (challenge) pts = 100;
      else if (e.group) pts = 160;
      else if (e.type === 9) pts = diving ? 1000 : 500;
      else if (e.type === 0) pts = diving ? 100 : 50;
      else if (e.type === 1) pts = diving ? 160 : 80;
      else if (!diving) pts = 150;
      else { const n = enemies.filter(o => o.lead === e && !o.dead && o.state === 'escort').length; pts = n === 2 ? 1600 : n === 1 ? 800 : 400; }
      if (e.holding && e.state !== 'form') pts = 1000;
      addScore(pts); addText(e.x, e.y - 12, pts);
      boom(e.x, e.y, COLOR[e.type][0], 14); api.haptic(14); sfx.boom();
      if (pts >= 800) api.fx.shake(3, 0.2);
      if (challenge) {
        chHits++;
        // Squadriglia intera abbattuta: premio a parte.
        if (++chGroup[e.gi] === 8) { addScore(1000); addText(e.x, e.y - 30, '+1000'); flash('SQUADRIGLIA! +1000'); arp([659, 784, 1047], .065, 'triangle', .025); }
      }
      if (e.group && ++e.group.killed === 3) {
        const bonus = (e.group.type - 2) * 1000;
        addScore(bonus); addText(e.x, e.y - 37, '+' + bonus); flash('TERZETTO! +' + bonus);
        arp([659, 784, 1047], .065, 'triangle', .025);
      }
      if (e.holding) {
        if (e.state === 'form' || e.state === 'enter') {
          // Come nell'originale: la nave non liberata passa al nemico e attacca.
          const n = mk(9, e.col, e.row, e.gi, 0);
          Object.assign(n, { state: 'dive', x: e.x, y: e.y - 24, th: HP, v: vDive(), shotsLeft: 2, fireT: .8 });
          enemies.push(n); flash('NAVE NEMICA!');
        }
        else { rescue = { x: e.x, y: e.y - 24, t: 0 }; arp([392, 523, 659], 0.08, 'triangle', 0.05); }
      }
      if (capt && capt.boss === e) { capt = null; ship.inv = 2; }
    };

    // --- aggiornamento ---
    const updateShip = dt => {
      if (capt) { capt.t += dt; if (capt.t >= 1.7) finishCapture(); }
      else if (deadT > 0) {
        deadT -= dt;
        if (deadT <= 0) { if (finalDeath) { endGame(); return; } respawn(); }
      }
      if (capt || deadT > 0) { trigger = false; return; }
      const mv = (held.right ? 1 : 0) - (held.left ? 1 : 0), mg = ship.dual ? 32 : 18;
      ship.x += mv * 260 * dt;
      ship.x = Math.max(mg, Math.min(W - mg, ship.x));
      const armed = phase === 'enter' || phase === 'fight';
      if (!armed) trigger = false;
      // Fuoco solo a comando: un colpo per ogni pressione.
      if (armed && trigger && cd <= 0 && shots.length < (ship.dual ? 4 : 2)) {
        trigger = false;
        if (ship.dual) { shots.push({ x: ship.x - 13, y: SHIP_Y - 12 }, { x: ship.x + 13, y: SHIP_Y - 12 }); fired += 2; }
        else { shots.push({ x: ship.x, y: SHIP_Y - 12 }); fired++; }
        cd = 0.18; sfx.shot();
      }
    };

    const updatePhase = dt => {
      if (phase === 'intro') {
        phaseT -= dt;
        if (phaseT <= 0) phase = 'enter';
      } else if (phase === 'enter') {
        et += dt;
        for (const e of enemies) if (e.state === 'wait') {
          e.delay -= dt;
          if (e.delay <= 0) { if (challenge) { e.state = 'ch'; e.t = 0; } else startEntry(e); }
        }
        if (challenge) {
          if (!enemies.length) {
            phase = 'result'; phaseT = 4;
            const perfect = chHits >= chTotal;
            resultLines = ['COLPITI ' + chHits, perfect ? 'PERFETTO! +10000' : 'BONUS ' + chHits * 100];
            if (perfect) { addScore(10000); arp([523, 659, 784, 1047, 784, 1047], 0.1, 'triangle', 0.05); }
          }
        } else if (enemies.every(e => e.state === 'form')) { phase = 'fight'; attackT = 1.0; }
      } else if (phase === 'fight') {
        if (stage >= 4 && mutations === 0) {
          mutationT -= dt;
          if (mutationT <= 0) {
            const candidate = enemies.find(e => e.type === 0 && e.state === 'form') || enemies.find(e => e.type === 1 && e.state === 'form');
            if (candidate) startMutation(candidate);
          }
        }
        attackT -= dt;
        if (attackT <= 0 && deadT <= 0 && !capt) {
          const att = enemies.filter(e => ATT.has(e.state)).length, form = enemies.filter(e => e.state === 'form');
          if (form.length && att < maxAtt()) pickAttack(form);
          attackT = Math.max(0.35, 1.9 - stage * 0.1) * (0.6 + Math.random() * 0.8) * (enemies.length <= 4 ? 0.4 : 1);
        }
        if (!enemies.length && !capt) { phase = 'clear'; phaseT = 1.6; }
      } else if (phase === 'clear' || phase === 'result') {
        phaseT -= dt;
        if (phaseT <= 0) { stage++; if (stage > saved()) api.store.set('stage', stage); spawnStage(); }
      }
    };

    const steer = (e, dt) => {
      const ph = Math.atan2(SHIP_Y - e.y, attackX() - e.x), lim = (1.2 + stage * 0.06) * dt;
      e.th += Math.max(-lim, Math.min(lim, angDiff(ph, e.th)));
    };
    const enemyFire = (e, dt) => {
      e.fireT -= dt;
      if (e.shotsLeft > 0 && e.fireT <= 0 && e.y > 50 && e.y < SHIP_Y - 120 && deadT <= 0 && !capt) { aimShot(e); e.shotsLeft--; e.fireT = 0.45; }
    };

    const updateEnemies = dt => {
      const flightDt = dt * ENEMY_FLIGHT_SPEED;
      const flightTime = time * ENEMY_FLIGHT_SPEED;
      sway = Math.sin(flightTime * 0.8) * 16; breath = 0.5 + 0.5 * Math.sin(flightTime * 1.25);
      const cs = 1 + stage * 0.02;
      for (const e of enemies) {
        if (e.dead || e.state === 'wait') continue;
        if (e.state === 'ch') {
          e.t += flightDt * cs;
          const P = chPaths()[e.gi], p = P(e.t), q = P(e.t + 0.03);
          e.x = p.x; e.y = p.y; e.th = Math.atan2(q.y - p.y, q.x - p.x);
          if (e.t > 0.6 && (e.y > H + 30 || e.y < -60 || e.x < -50 || e.x > W + 50)) e.dead = true;
          continue;
        }
        if (e.state === 'morph') {
          const s = slotOf(e); e.x = s.x; e.y = s.y; e.morphT += dt;
          if (e.morphT >= .9) splitMutation(e);
          continue;
        }
        if (e.state === 'mutant') {
          e.t += flightDt; const t = Math.max(0, e.t), b = e.group, k = b.x < W / 2 ? 1 : -1, speed = Math.min(245, 138 + stage * 3);
          const path = u => {
            if (e.type === 3) return [b.x + k * (Math.sin(u * 2) * 58 + u * 15), b.y + u * speed * .78];
            if (e.type === 4) return [b.x + (e.member - 1) * (14 + 34 * Math.sin(Math.min(1, u) * HP)) + Math.sin(u * 2.7) * 42, b.y + u * speed * .8];
            return [b.x + Math.sin(u * 3.8 + e.member * .4) * 72, b.y + u * speed * .9];
          };
          const p = path(t), q = path(t + .025); e.x = p[0]; e.y = p[1]; e.th = Math.atan2(q[1] - p[1], q[0] - p[0]);
          if (e.y > H + 38 || e.x < -70 || e.x > W + 70) e.dead = true;
        }
        else if (e.state === 'enter') {
          turtle(e, flightDt);
          if (e.entryShot && e.y > 60 && e.y < SHIP_Y - 160 && deadT <= 0 && !capt) { aimShot(e); e.entryShot = false; }
          if (e.si >= e.sc.length) startHome(e);
        } else if (e.state === 'home') {
          const h = e.h, s = slotOf(e);
          h.t += flightDt; const u = Math.min(1, h.t / h.T), m = 1 - u;
          e.x = m * m * h.x0 + 2 * m * u * h.cx + u * u * s.x; e.y = m * m * h.y0 + 2 * m * u * h.cy + u * u * s.y;
          let th = Math.atan2(2 * m * (h.cy - h.y0) + 2 * u * (s.y - h.cy), 2 * m * (h.cx - h.x0) + 2 * u * (s.x - h.cx));
          if (u > 0.82) th = HP + angDiff(th, HP) * (1 - (u - 0.82) / 0.18);
          e.th = th;
          if (u >= 1) { e.state = 'form'; e.th = HP; }
        } else if (e.state === 'form') {
          const s = slotOf(e); e.x = s.x; e.y = s.y; e.th = HP;
        } else if (e.state === 'dive') {
          const left = turtle(e, flightDt);
          if (e.si >= e.sc.length) {
            if (e.y < SHIP_Y - 180 && e.y > -10) steer(e, flightDt);
            e.x += Math.cos(e.th) * e.v * left; e.y += Math.sin(e.th) * e.v * left;
          }
          enemyFire(e, flightDt);
          if (e.y > H + 30 || e.y < -80 || Math.abs(e.x - W / 2) > W / 2 + 80) { e.state = 'back'; e.x = slotOf(e).x; e.y = -24; e.th = HP; }
        } else if (e.state === 'escort') {
          const L = e.lead;
          if (!L || L.dead) { e.state = 'dive'; e.v = vDive(); e.sc = []; e.si = 0; e.st = 0; }
          else if (L.state === 'back' || L.state === 'form') { e.state = 'back'; e.x = slotOf(e).x; e.y = -24; e.th = HP; }
          else {
            const fx = Math.cos(L.th), fy = Math.sin(L.th);
            e.x = L.x - fx * e.oy - fy * e.ox; e.y = L.y - fy * e.oy + fx * e.ox; e.th = L.th;
            enemyFire(e, flightDt);
          }
        } else if (e.state === 'beamIn') {
          const b = e.b; b.t += flightDt;
          const u = Math.min(1, b.t / b.T), uu = 1 - (1 - u) * (1 - u);
          const p = bz(b.x0, b.y0, b.cx, b.cy, b.x1, b.y1, uu);
          e.x = p[0]; e.y = p[1];
          let th = Math.atan2(p[3], p[2]);
          if (u > 0.7) th = HP + angDiff(th, HP) * (1 - (u - 0.7) / 0.3);
          e.th = th;
          if (u >= 1) { e.state = 'beam'; e.beamT = 0; e.th = HP; }
        } else if (e.state === 'beam') {
          e.beamT += dt; beamSnd -= dt;
          if (beamSnd <= 0) { api.beep(((e.beamT * 12) | 0) % 2 ? 520 : 660, 0.07, 'square', 0.018); beamSnd = 0.06; }
          if (!capt && deadT <= 0 && e.beamT > 0.35 && Math.abs(ship.x - e.x) < beamHalf(SHIP_Y - e.y - 14) - 6) beginCapture(e);
          if (!capt && e.beamT > 2.6) {
            e.state = 'dive'; e.v = vDive(); e.th = HP; e.sc = []; e.si = 0; e.st = 0; e.shotsLeft = 1; e.fireT = 0.4;
          }
        } else if (e.state === 'back') {
          const s = slotOf(e);
          e.x += (s.x - e.x) * Math.min(1, flightDt * 4); e.y += (e.v || 250) * flightDt * 0.9; e.th = HP;
          if (e.y >= s.y) { e.y = s.y; e.state = 'form'; }
        }
        // contatto con la nave
        if (!e.dead && ATT.has(e.state) && deadT <= 0 && !capt && ship.inv <= 0 && Math.abs(e.y - SHIP_Y) < 18 && Math.abs(e.x - ship.x) < (ship.dual ? 28 : 18)) {
          boom(e.x, e.y, COLOR[e.type][0], 12); e.dead = true; hitShip(e.x);
        }
      }
      enemies = enemies.filter(e => !e.dead);
    };

    const updateShots = dt => {
      for (const s of shots) {
        s.y -= 600 * dt;
        for (const e of enemies) {
          if (e.dead || e.state === 'wait') continue;
          if (Math.abs(s.x - e.x) < 15 && Math.abs(s.y - e.y) < 14) {
            s.dead = true; hitsTotal++; e.hp--;
            if (e.hp <= 0) kill(e); else { api.haptic(6); sfx.hit(); boom(e.x, e.y, '#eef1ff', 4); }
            break;
          }
        }
      }
      shots = shots.filter(s => !s.dead && s.y > -10);
      enemies = enemies.filter(e => !e.dead);
    };
    const updateBullets = dt => {
      for (const b of ebullets) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (deadT <= 0 && !capt && ship.inv <= 0 && Math.abs(b.y - SHIP_Y) < 12 && Math.abs(b.x - ship.x) < (ship.dual ? 25 : 13)) { b.dead = true; hitShip(b.x); }
      }
      ebullets = ebullets.filter(b => !b.dead && b.y < H + 10 && b.x > -10 && b.x < W + 10);
    };
    const updateRescue = dt => {
      if (!rescue) return;
      rescue.t += dt;
      rescue.y = Math.min(SHIP_Y, rescue.y + 150 * dt);
      rescue.x += (ship.x + 13 - rescue.x) * Math.min(1, dt * 3);
      if (rescue.y >= SHIP_Y - 1 && deadT <= 0 && !capt) {
        rescue = null; ship.dual = true; flash('DOPPIA NAVE'); api.haptic(30);
        arp([523, 659, 784, 1047], 0.08, 'triangle', 0.05);
      }
    };

    const update = dt => {
      time += dt; flashT = Math.max(0, flashT - dt);
      blasts.forEach(b => { b.t += dt; }); blasts = blasts.filter(b => b.t < b.life);
      const drift = state === 'play' && phase === 'intro' ? 420 : 40;
      stars.forEach(s => { s.y += s.s * drift * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
      texts.forEach(t => { t.y -= 22 * dt; t.t -= dt; });
      texts = texts.filter(t => t.t > 0);
      if (state !== 'play') return;
      cd = Math.max(0, cd - dt); ship.inv = Math.max(0, ship.inv - dt);
      updateShip(dt); if (state !== 'play') return;
      updatePhase(dt);
      updateEnemies(dt);
      updateShots(dt);
      resolveGroups();
      updateBullets(dt);
      updateRescue(dt);
    };

    // Lo schermo serve solo per iniziare: la nave si guida con i tasti.
    const onPointer = e => { if (e.type === 'down' && (state === 'title' || state === 'over')) newGame(saved()); };
    const act = k => {
      if (k === 'start') {
        if (state === 'title' || state === 'over') newGame(saved());
        else if (state === 'play') state = 'pause';
        else if (state === 'pause') state = 'play';
      } else if (k === 'a' || k === 'b') {
        if (state === 'title') newGame(saved());
        else if (state === 'play') trigger = true;
      } else if (k === 'select') { if (state === 'title') api.store.set('stage', 1); newGame(1); }
    };

    // --- Grafica (v166) ---
    // Alieni, navi e sfondi sono disegnati una volta sola ad alta definizione su tele fuori schermo, poi copiati.
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const lite = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, '#03051a', k), rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;
    const store = {}, memo = (k, f) => store[k] || (store[k] = f());
    const sprite = (w, h, draw, ss = 5, ox = w / 2, oy = h / 2) => {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * ss); c.height = Math.ceil(h * ss);
      const q = c.getContext('2d'); q.scale(ss, ss); q.translate(ox, oy); draw(q); return { c, w, h, ox, oy };
    };
    const put = (s, x, y, rot = 0, k = 1, a = 1) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (k !== 1) g.scale(k, k); if (a < 1) g.globalAlpha = Math.max(0, a); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore(); };
    const lin = (q, x0, y0, x1, y1, ...st) => { const r = q.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => r.addColorStop(i / (st.length - 1), c)); return r; };
    const rad = (q, x, y, r, ...st) => { const k = q.createRadialGradient(x, y, 0, x, y, r); st.forEach((c, i) => k.addColorStop(i / (st.length - 1), c)); return k; };
    const poly = (q, pts, fill, stroke, lw = .5) => { q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); if (fill) { q.fillStyle = fill; q.fill(); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(); } };
    const curve = (q, d, fill, stroke, lw = .5) => { const p = new Path2D(d); if (fill) { q.fillStyle = fill; q.fill(p); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(p); } };
    const oval = (q, x, y, rx, ry, fill, rot = 0) => { q.fillStyle = fill; q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, TAU); q.fill(); };
    const both = (q, f) => [1, -1].forEach(s => { q.save(); q.scale(s, 1); f(s); q.restore(); });
    const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
    const glow = c => memo('glow' + c, () => sprite(64, 64, q => { const r = q.createRadialGradient(0, 0, 0, 0, 0, 32); [[0, 1], [.25, .55], [.6, .14], [1, 0]].forEach(([p, a]) => r.addColorStop(p, rgba(c, a))); q.fillStyle = r; q.fillRect(-32, -32, 64, 64); }, 2));
    const halo = (x, y, r, c, a = 1) => { if (a <= 0 || r <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(glow(c).c, x - r, y - r, r * 2, r * 2); g.restore(); };

    // Gli alieni guardano in basso, verso la nave. f = battito d'ali da -1 a 1.
    const eye = (q, x, y, r, c) => { oval(q, x, y, r * 1.25, r * 1.25, '#07030f'); oval(q, x, y, r, r, rad(q, x - r * .3, y - r * .3, r * 1.3, '#ffffff', lite(c, .35), c, dark(c, .5))); oval(q, x - r * .35, y - r * .4, r * .3, r * .3, '#ffffff'); };
    const gauze = (q, x, y, rx, ry, rot, c) => { q.save(); q.translate(x, y); q.rotate(rot); oval(q, rx, 0, rx, ry, lin(q, 0, 0, rx * 2, 0, rgba(lite(c, .7), .9), rgba(c, .6), rgba(lite(c, .5), .3))); q.strokeStyle = 'rgba(255,255,255,.85)'; q.lineWidth = .45; q.beginPath(); q.ellipse(rx, 0, rx, ry, 0, 0, TAU); [-.5, 0, .5].forEach(k => { q.moveTo(0, 0); q.quadraticCurveTo(rx, k * ry, rx * 1.85, k * ry * 1.1); }); q.stroke(); q.restore(); };
    const ART = [
      // Ape
      (q, f, c) => {
        both(q, () => { gauze(q, 2, -1, 6.8, 2.9, -.42 + f * .42, '#8fdcff'); gauze(q, 2, 1, 5, 2.2, .3 + f * .34, '#8fdcff'); });
        poly(q, [[-1, -11], [1, -11], [0, -15]], '#ffe9b0'); oval(q, 0, -6, 5, 6.6, lin(q, -5, 0, 5, 0, dark(c, .45), lite(c, .3), c, dark(c, .5)));
        q.save(); q.beginPath(); q.ellipse(0, -6, 5, 6.6, 0, 0, TAU); q.clip(); [-10.6, -7.2, -3.8].forEach(y => { q.strokeStyle = '#24120a'; q.lineWidth = 1.7; q.beginPath(); q.moveTo(-6, y); q.quadraticCurveTo(0, y + 1.8, 6, y); q.stroke(); }); oval(q, -1.8, -7, 1, 5, 'rgba(255,255,255,.4)'); q.restore();
        oval(q, 0, 1.6, 4.9, 4.5, rad(q, -1, 0, 6.5, '#fff3b8', '#e8a21c', '#6b3a08')); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; q.strokeStyle = '#ffdf80'; q.lineWidth = .4; q.beginPath(); q.moveTo(Math.cos(a) * 4, 1.6 + Math.sin(a) * 3.6); q.lineTo(Math.cos(a) * 5.7, 1.6 + Math.sin(a) * 5.2); q.stroke(); }
        both(q, () => { q.strokeStyle = '#2a1608'; q.lineWidth = .8; q.beginPath(); q.moveTo(1.4, 10); q.quadraticCurveTo(3, 14, 6, 13.4); q.stroke(); oval(q, 6, 13.4, 1, 1, '#ffd23f'); }); oval(q, 0, 7.8, 4.2, 3.6, lin(q, 0, 4, 0, 11, '#7a4a10', '#2a1408')); both(q, () => eye(q, 2.6, 8.2, 2.1, '#ff5a2e'));
      },
      // Farfalla
      (q, f, c) => {
        const k = .82 + f * .18;
        both(q, () => { q.save(); q.scale(k, 1);
          curve(q, 'M1 -1C6 -9 13 -13 14.5 -8C15 -3 9 1 1 1Z', lin(q, 1, 0, 14, -9, lite(c, .35), c, '#8c1260'), '#ffd0dc'); curve(q, 'M1 0C8 0 15.5 2 15 8C14 13.5 6 11 1 3Z', lin(q, 1, 1, 14, 9, '#ffc36a', c, '#a3104c'), '#ffe2c0');
          curve(q, 'M3 -2C7 -7 11 -9 12 -7C12 -4 8 -1 3 -1Z', 'rgba(255,214,120,.5)'); [[11.4, -7.4, 1.4], [12.4, 7.4, 1.6], [8.4, 5, 1.2]].forEach(([x, y, r]) => { oval(q, x, y, r * 1.5, r * 1.5, '#3a0634'); oval(q, x, y, r, r, '#8ff4ff'); oval(q, x - .3, y - .3, r * .4, r * .4, '#ffffff'); });
          q.strokeStyle = 'rgba(80,0,40,.55)'; q.lineWidth = .45; q.beginPath(); [[12, -9], [13.6, -5], [14, 5], [11, 10]].forEach(([x, y]) => { q.moveTo(1, 0); q.quadraticCurveTo(x * .5, y * .3, x, y); }); q.stroke(); q.restore(); });
        oval(q, 0, -1, 2.3, 9, lin(q, -2, 0, 2, 0, '#2a0828', '#d06aa8', '#2a0828')); for (let y = -8; y < 4; y += 2.2) { q.fillStyle = 'rgba(20,0,20,.5)'; q.fillRect(-2, y, 4, .6); } oval(q, 0, 7.6, 3, 2.8, '#4a1040'); both(q, () => { eye(q, 1.8, 8.2, 1.5, '#ffe14a'); q.strokeStyle = '#ffb0c8'; q.lineWidth = .6; q.beginPath(); q.moveTo(1, 9.6); q.bezierCurveTo(2, 13, 5, 15, 7, 12.4); q.stroke(); oval(q, 7, 12.4, .8, .8, '#ffffff'); });
      },
      // Comandante: scarabeo corazzato
      (q, f, c) => {
        both(q, () => { gauze(q, 4, -4, 6, 2.6, -.75 + f * .3, c); q.strokeStyle = dark(c, .35); q.lineWidth = 1.5; [[-3, 15, -8], [2, 15.5, 3]].forEach(([y, x, yy]) => { q.beginPath(); q.moveTo(6, y); q.lineTo(12, y - 2); q.lineTo(x, yy + f); q.stroke(); });
          curve(q, 'M0 -14C8 -14 12.5 -8 12 0C11.5 5 7 7 0 7Z', lin(q, 0, -12, 12, 4, lite(c, .55), c, dark(c, .55)), lite(c, .5)); curve(q, 'M2 -11C7 -11 9.6 -7 9.4 -2L6 -1C6 -6 4 -8 2 -8Z', 'rgba(255,255,255,.3)');
          curve(q, 'M8 -9L15 -12L12 -4Z', lin(q, 8, -9, 15, -12, '#ffe08a', '#c8741a'), '#fff0c0', .4); curve(q, 'M3 10C9 11 9.5 16.5 5 18C7 14.6 5 13 2 13Z', lin(q, 2, 10, 7, 18, '#fff0b0', '#d88a1c'), '#7a3c08', .4); });
        q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = .8; q.beginPath(); q.moveTo(0, -14); q.lineTo(0, 6); q.stroke();
        poly(q, [[0, -8], [3, -4], [0, 1], [-3, -4]], rad(q, -.6, -5, 5, '#ffffff', '#ffe14a', '#ff7a1e'), '#fff6c8'); oval(q, 0, 8.4, 6.4, 4.6, lin(q, 0, 4, 0, 13, lite(c, .3), dark(c, .35), dark(c, .7))); q.strokeStyle = lite(c, .55); q.lineWidth = .5; q.beginPath(); q.ellipse(0, 8.4, 6.4, 4.6, 0, Math.PI, TAU); q.stroke();
        both(q, () => { poly(q, [[1, 9.6], [5.4, 6.8], [5, 10.4], [2, 11]], '#12020a'); oval(q, 3.6, 9, 1.5, 1, '#ff4a2a', -.5); oval(q, 3.4, 8.8, .5, .4, '#fff4c0'); });
      },
      // Scorpione
      (q, f, c) => {
        both(q, () => { q.strokeStyle = dark(c, .3); q.lineWidth = 1.1; [-3, 0, 3].forEach((y, i) => { q.beginPath(); q.moveTo(3, y); q.lineTo(9, y - 3 + f * (i % 2 ? 1 : -1)); q.lineTo(12, y + 1); q.stroke(); }); q.lineWidth = 2.2; q.strokeStyle = c; q.beginPath(); q.moveTo(3, 6); q.quadraticCurveTo(10, 5, 9.5, 10); q.stroke(); curve(q, `M7 9C5 14 ${7 + f} 17 9 17L9.4 13L12 16.6C15 14 13.6 9 10.6 8Z`, lin(q, 7, 9, 13, 17, lite(c, .5), c, dark(c, .45)), '#ffe9c0'); });
        for (let i = 0; i < 6; i++) { const a = i / 5, x = Math.sin(a * 2.6) * 4.4 * (1 + f * .2), y = -5 - i * 2; oval(q, x, y, 2.7 - a * 1.1, 1.9, lin(q, x, y - 2, x, y + 2, lite(c, .4), dark(c, .4))); }
        oval(q, 1.8, -16, 2.2, 2.2, rad(q, 1.4, -16.4, 3, '#ffffff', '#ff6a3a', '#8c1020')); for (let i = 0; i < 4; i++) oval(q, 0, 5 - i * 3, 5 - i * .5, 2.7, lin(q, 0, 2 - i * 3, 0, 8 - i * 3, lite(c, .55), c, dark(c, .6))); both(q, () => eye(q, 2, 6.6, 1.2, '#ff3a3a'));
      },
      // Razza
      (q, f, c) => {
        q.strokeStyle = lin(q, 0, -4, 0, -18, c, '#c8ffe4'); q.lineWidth = 1.4; q.beginPath(); q.moveTo(0, -5); q.bezierCurveTo(3 * f, -10, -4 * f, -14, 2 * f, -18); q.stroke();
        both(q, () => { curve(q, `M0 -8C6 -6 12 ${-5 + f * 3} 17 ${1 + f * 4}C12 3 7 9 3 11L0 9Z`, lin(q, 0, -4, 16, 2, lite(c, .35), c, dark(c, .6)), '#d8ffe8', .6); curve(q, 'M2 9C4 14 3 16 1.6 17C2 14 1 12 1 10Z', lite(c, .3)); [[5, -1, 1.2], [8, 1, .9], [10.8, 0, .7], [5.6, 3.4, .8]].forEach(([x, y, r]) => oval(q, x, y + f, r, r, '#eaffb0')); });
        oval(q, 0, 0, 3.6, 8.4, lin(q, -3, 0, 3, 0, dark(c, .4), lite(c, .5), dark(c, .4))); both(q, () => eye(q, 3, 7, 1.3, '#ffb02e'));
      },
      // Galboss: sovrano con corona
      (q, f, c) => {
        both(q, () => { curve(q, `M2 -4C9 -12 ${15 + f} -10 16 -1C16 7 11 11 9 14C9 8 6 5 2 4Z`, lin(q, 2, -4, 16, 6, '#c86aff', '#5a2ab8', '#1a0a4a'), '#e6c8ff', .6); curve(q, 'M4 -2C9 -8 13 -6 13 0C12 5 10 6 9 9C8 5 6 3 4 2Z', rgba(c, .5)); });
        poly(q, [[-6, -7], [-7.6, -14.6], [-3, -10.4], [0, -17], [3, -10.4], [7.6, -14.6], [6, -7]], lin(q, 0, -17, 0, -7, '#fffbd0', '#ffc93a', '#b86a10'), '#fff6c0'); [-7.6, 0, 7.6].forEach(x => oval(q, x, x ? -14.6 : -17, 1.1, 1.1, '#ff4a7a'));
        curve(q, 'M-7 -7C-9 2 -6 10 0 14C6 10 9 2 7 -7Z', lin(q, -7, -6, 7, 10, lite(c, .6), c, dark(c, .55)), '#ffffff', .6); curve(q, 'M-4 -5L4 -5L2.4 -1L-2.4 -1Z', '#ffc93a'); both(q, () => { poly(q, [[1, 4], [6, 1], [5, 5.4]], '#160226'); oval(q, 3.8, 3.6, 1.4, .9, '#ff3a6a', -.5); }); poly(q, [[-2.6, 8], [2.6, 8], [0, 12]], '#22083e'); poly(q, [[-1.6, 8], [-.4, 8], [-1, 10]], '#ffffff'); poly(q, [[1.6, 8], [.4, 8], [1, 10]], '#ffffff');
      },
      // Libellula
      (q, f, c) => {
        both(q, () => { gauze(q, 1, 2, 8, 2, -.22 + f * .36, c); gauze(q, 1, -1, 7.4, 1.9, -.62 - f * .32, c); });
        for (let i = 0; i < 7; i++) oval(q, 0, -3 - i * 2.1, 1.9 - i * .1, 1.5, lin(q, -2, 0, 2, 0, dark(c, .5), i % 2 ? '#ffffff' : c, dark(c, .5))); oval(q, 0, 2.4, 3.2, 4.6, lin(q, -3, 0, 3, 0, dark(c, .4), lite(c, .5), dark(c, .4))); both(q, () => eye(q, 2.3, 8, 2.5, '#ff4a9a'));
      },
      // Zanzara
      (q, f, c) => {
        both(q, () => { gauze(q, 1, -1, 7.4, 2.3, -.55 + f * .5, '#ffd0e0'); q.strokeStyle = dark(c, .25); q.lineWidth = .7; [[-6, 13, -13], [0, 15, -1], [4, 13, 9]].forEach(([y, x, yy]) => { q.beginPath(); q.moveTo(1, 1); q.lineTo(8, y + f); q.lineTo(x, yy); q.stroke(); }); });
        oval(q, 0, -7, 2.9, 6.4, rad(q, -1, -8, 7, '#ffd0d8', '#ff2a5a', '#5a0420')); oval(q, 0, 1.6, 3.3, 3.6, lin(q, 0, -2, 0, 5, lite(c, .5), dark(c, .4))); q.strokeStyle = '#fff0f4'; q.lineWidth = .8; q.beginPath(); q.moveTo(0, 8); q.lineTo(0, 17); q.stroke(); oval(q, 0, 6.6, 2.4, 2.2, dark(c, .3)); both(q, () => eye(q, 1.9, 7, 1.4, '#8fff5a'));
      },
      // Astronave blu
      (q, f, c) => {
        both(q, () => { curve(q, 'M2 -8L14 -13L15.6 -4L8 4L3 8Z', lin(q, 2, -8, 15, 0, lite(c, .6), c, dark(c, .6)), '#e0f0ff'); curve(q, 'M8 -8L13 -11L14 -5L9 0Z', 'rgba(20,30,90,.55)'); q.fillStyle = '#ffd23f'; q.fillRect(14.4, -9, 1.3, 13); oval(q, 15, 4.4, 1.1, 1.6, '#ff5a2e'); oval(q, 5, -10.4, 1.9, 2.4 + f * .8, rad(q, 5, -11, 3, '#ffffff', '#5af0ff', 'rgba(40,120,255,0)')); });
        curve(q, 'M0 16C5 9 5.4 -2 3.4 -10L-3.4 -10C-5.4 -2 -5 9 0 16Z', lin(q, -5, 0, 5, 0, dark(c, .45), '#f2f8ff', dark(c, .3)), '#ffffff'); oval(q, 0, 5, 2.4, 4.6, lin(q, 0, 0, 0, 10, '#ffb0f0', '#c02aa0', '#3a0848')); oval(q, -.8, 3.6, .6, 1.7, 'rgba(255,255,255,.85)'); q.strokeStyle = 'rgba(10,20,70,.6)'; q.lineWidth = .5; q.beginPath(); q.moveTo(-3.8, -4); q.lineTo(3.8, -4); q.stroke();
      },
    ];
    const FR = 8, alien = (type, i, col) => memo('a' + type + i + col, () => sprite(42, 42, q => { q.shadowColor = 'rgba(0,0,10,.9)'; q.shadowBlur = 5; ART[type](q, Math.sin(i / FR * TAU), col); }));
    const frame = p => ((Math.floor(p * FR) % FR) + FR) % FR;

    // La nave: scafo bianco, ali a freccia, cannoni e abitacolo di vetro.
    const shipSpr = (c, a) => memo('ship' + c + a, () => sprite(40, 40, q => {
      const cold = mix(c, '#3a4c8c', .55);
      both(q, () => {
        poly(q, [[2, -5], [15.6, 6.4], [16, 11], [9, 8.6], [3, 10]], lin(q, 2, -4, 16, 8, lite(c, .5), cold, dark(cold, .45)), 'rgba(255,255,255,.55)', .4); poly(q, [[8, .2], [15.6, 6.8], [15.8, 9], [8, 4]], lin(q, 8, 0, 16, 9, lite(a, .35), a, dark(a, .35))); q.strokeStyle = 'rgba(10,16,50,.5)'; q.lineWidth = .4; q.beginPath(); q.moveTo(5.6, -1.6); q.lineTo(6.6, 8.6); q.moveTo(11.6, 3.4); q.lineTo(12, 9); q.stroke();
        q.fillStyle = lin(q, 0, -8, 0, 8, '#ffffff', '#3c4a80'); q.fillRect(13.2, -5, 1.5, 12); oval(q, 13.95, -5, .8, 1.3, '#8ff6ff'); poly(q, [[2, 5], [6, 6], [5.4, 12], [2.6, 12]], lin(q, 0, 5, 0, 12, '#93a2d8', '#222c58')); q.fillStyle = '#ffd27a'; q.fillRect(2.7, 11.3, 2.6, .9);
      });
      curve(q, 'M0 -17C4.6 -8 5 0 4.4 8L2.4 12L-2.4 12L-4.4 8C-5 0 -4.6 -8 0 -17Z', lin(q, -5, 0, 5, 0, cold, lite(c, .7), '#ffffff', lite(c, .2), dark(cold, .15)), 'rgba(255,255,255,.7)', .4); curve(q, 'M0 -17C1.6 -14 2.2 -12.4 2.6 -11L-2.6 -11C-2.2 -12.4 -1.6 -14 0 -17Z', a);
      oval(q, 0, -4.4, 2.4, 5.2, lin(q, 0, -10, 0, 1, '#eaffff', '#35c0ff', '#0a2f78')); oval(q, -.8, -6.6, .7, 2, 'rgba(255,255,255,.9)', .15); q.strokeStyle = 'rgba(20,30,80,.5)'; q.lineWidth = .4; q.beginPath(); q.moveTo(-4.4, 3); q.lineTo(4.4, 3); q.moveTo(-4.3, 7); q.lineTo(4.3, 7); q.stroke(); poly(q, [[0, 3.8], [1.6, 6.4], [-1.6, 6.4]], a);
    }, 6));
    const drawShip = (x, y, s = 1, c1 = '#e8eeff', c2 = '#e5413b') => {
      const t = performance.now() / 1000, l = 11 + Math.sin(t * 53) * 2.4 + Math.sin(t * 31) * 1.6, S = shipSpr(c1, c2); g.save(); g.translate(x, y); g.scale(s, s); g.save(); g.globalCompositeOperation = 'lighter';
      [-4, 4].forEach(ex => [['#2a7aff', 3, 1.2, .55], ['#5af0ff', 2, .85, .8], ['#ffffff', 1, .5, 1]].forEach(([c, w, m, a]) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(ex - w, 11.5); g.quadraticCurveTo(ex - w * .5, 11.5 + l * m * .6, ex, 11.5 + l * m); g.quadraticCurveTo(ex + w * .5, 11.5 + l * m * .6, ex + w, 11.5); g.fill(); })); g.restore(); g.drawImage(S.c, -S.ox, -S.oy, S.w, S.h); g.restore();
    };

    // Cinque settori di spazio profondo, uno per quadro a rotazione.
    const SECT = [
      { sky: ['#02040f', '#0a1238', '#160a34'], neb: ['#3a5aff', '#8a3cff', '#20b8ff'], kind: 'spiral', star: '#bcd4ff' },
      { sky: ['#050310', '#220a38', '#3a0c2a'], neb: ['#ff3c8a', '#8a30ff', '#ff8a4a'], kind: 'ringed', star: '#ffd0e8' },
      { sky: ['#010a0c', '#04303a', '#0a1c3c'], neb: ['#18e0b8', '#2a7aff', '#7affc0'], kind: 'rocks', star: '#c0fff0' },
      { sky: ['#090204', '#381008', '#4a1c0a'], neb: ['#ff5a1e', '#ffb03a', '#d02048'], kind: 'hole', star: '#ffe0b8' },
      { sky: ['#030414', '#0c1e52', '#2a1058'], neb: ['#58a8ff', '#d05aff', '#5affe8'], kind: 'ice', star: '#e4ecff' },
    ];
    const planet = (q, x, y, r, a, b, c, rnd) => {
      oval(q, x, y, r * 2, r * 2, rad(q, x, y, r * 2, rgba(b, .5), rgba(b, .16), rgba(b, 0))); q.save(); q.beginPath(); q.arc(x, y, r, 0, TAU); q.clip(); q.fillStyle = lin(q, x - r * .3, y - r, x + r * .3, y + r, a, b, c, b, a); q.fillRect(x - r, y - r, r * 2, r * 2);
      for (let i = 0; i < 26; i++) { q.fillStyle = rgba([a, c, '#ffffff'][i % 3], .07 + rnd() * .15); q.beginPath(); q.ellipse(x + (rnd() - .5) * r * 1.4, y - r + rnd() * r * 2, r * (.3 + rnd()), r * (.015 + rnd() * .055), .2, 0, TAU); q.fill(); }
      const s = q.createRadialGradient(x - r * .5, y - r * .5, r * .3, x - r * .15, y - r * .15, r * 1.3); s.addColorStop(0, 'rgba(255,255,255,.12)'); s.addColorStop(.45, 'rgba(0,0,12,.18)'); s.addColorStop(1, 'rgba(0,0,12,.94)'); q.fillStyle = s; q.fillRect(x - r, y - r, r * 2, r * 2); q.restore(); q.strokeStyle = rgba(a, .7); q.lineWidth = 1.2; q.beginPath(); q.arc(x, y, r - .5, Math.PI * .85, Math.PI * 1.7); q.stroke();
    };
    const sector = k => memo('sec' + k, () => sprite(W, H, q => {
      const S = SECT[k], rnd = seeded(211 + k * 53); q.fillStyle = lin(q, 0, 0, W * .4, H, ...S.sky); q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'lighter';
      const p0 = rnd() * 6; for (let i = 0; i < 60; i++) { const t = i / 60, x = W * (.5 + .52 * Math.sin(t * 3.4 + p0)) + (rnd() - .5) * 110, y = H * t + (rnd() - .5) * 90, r = 28 + rnd() * 92, c = S.neb[i % 3]; oval(q, x, y, r, r * (.5 + rnd() * .5), rad(q, x, y, r, rgba(c, .15), rgba(c, .05), rgba(c, 0)), rnd() * 3); }
      for (let i = 0; i < 420; i++) { const m = Math.pow(rnd(), 6) * 1.3 + .22, x = rnd() * W, y = rnd() * H; oval(q, x, y, m, m, rgba([S.star, '#ffffff', S.neb[i % 3]][i % 3], .3 + rnd() * .6)); if (m > 1) { q.fillStyle = rgba(S.star, .45); q.fillRect(x - 6, y - .25, 12, .5); q.fillRect(x - .25, y - 6, .5, 12); oval(q, x, y, 7, 7, rad(q, x, y, 7, rgba(S.star, .5), rgba(S.star, 0))); } }
      const px = W * [.74, .24, .5, .76, .2][k], py = H * [.66, .62, .5, .6, .7][k];
      if (S.kind === 'spiral') { q.save(); q.translate(px, py); q.rotate(-.5); q.scale(1, .46); oval(q, 0, 0, 120, 120, rad(q, 0, 0, 120, 'rgba(120,150,255,.35)', 'rgba(90,60,220,.12)', 'rgba(0,0,0,0)')); for (let i = 0; i < 1500; i++) { const d = Math.pow(rnd(), .7) * 108, a = d * .062 + (i % 2) * Math.PI + (rnd() - .5) * (.95 - d * .004), m = .25 + rnd() * .85; oval(q, Math.cos(a) * d, Math.sin(a) * d, m, m * 1.6, rgba(d < 26 ? '#ffe6b8' : i % 5 ? '#9ab8ff' : '#ff9ae0', .25 + rnd() * .5)); } oval(q, 0, 0, 34, 34, rad(q, 0, 0, 34, 'rgba(255,248,225,1)', 'rgba(255,205,140,.5)', 'rgba(255,170,110,0)')); q.restore(); }
      q.globalCompositeOperation = 'source-over';
      if (S.kind === 'ringed') { const ring = front => { q.save(); q.translate(px, py); q.rotate(-.38); q.scale(1, .25); for (let i = 0; i < 24; i++) { q.strokeStyle = rgba(i % 5 === 4 ? '#5a2a50' : i % 2 ? '#ffd8b0' : '#e08ab8', .3 + rnd() * .35); q.lineWidth = 1.7; q.beginPath(); q.arc(0, 0, 84 + i * 2.1, front ? 0 : Math.PI, front ? Math.PI : TAU); q.stroke(); } q.restore(); }; ring(false); planet(q, px, py, 58, '#ffd0a0', '#d85a7a', '#5a1c5a', rnd); ring(true); planet(q, W * .84, H * .3, 11, '#ffffff', '#b08ac0', '#40204a', rnd); }
      if (S.kind === 'ice') { planet(q, px, py, 78, '#d8fbff', '#4a90e0', '#142a78', rnd); planet(q, W * .78, H * .44, 17, '#ffe8ff', '#b070d8', '#3a1a60', rnd); planet(q, W * .88, H * .56, 7, '#ffffff', '#90b0d0', '#304060', rnd); }
      if (S.kind === 'hole') { q.save(); q.translate(px, py); q.rotate(.32); q.globalCompositeOperation = 'lighter'; oval(q, 0, 0, 130, 60, rad(q, 0, 0, 130, 'rgba(255,150,50,.5)', 'rgba(255,70,20,.14)', 'rgba(0,0,0,0)')); const disc = (a0, a1) => { q.save(); q.scale(1, .27); for (let i = 0; i < 46; i++) { q.strokeStyle = rgba(i < 12 ? '#fff2c8' : i < 28 ? '#ffae3a' : '#e0401a', .5 - i * .008); q.lineWidth = 1.8; q.beginPath(); q.arc(0, 0, 38 + i * 1.5, a0 + rnd() * .1, a1 - rnd() * .1); q.stroke(); } q.restore(); }; disc(Math.PI, TAU); q.globalCompositeOperation = 'source-over'; oval(q, 0, 0, 30, 30, '#000000'); q.globalCompositeOperation = 'lighter'; q.strokeStyle = '#ffe2a0'; q.lineWidth = 2; q.beginPath(); q.arc(0, 0, 31, 0, TAU); q.stroke(); q.strokeStyle = 'rgba(255,150,60,.5)'; q.lineWidth = 5; q.beginPath(); q.arc(0, 0, 34, 0, TAU); q.stroke(); disc(0, Math.PI); q.restore(); }
      if (S.kind === 'rocks') for (let i = 0; i < 70; i++) { const t = rnd(), x = W * t * 1.1 - 15, y = H * (.8 - .42 * t) + (rnd() - .5) * 110, r = 1.2 + Math.pow(rnd(), 4) * 20, n = 9, a0 = rnd() * 6; poly(q, Array.from({ length: n }, (_, j) => { const a = a0 + j / n * TAU, m = r * (.74 + rnd() * .36); return [x + Math.cos(a) * m, y + Math.sin(a) * m * .8]; }), lin(q, x - r, y - r, x + r, y + r, '#8fd0c0', '#2e5c62', '#07181e'), 'rgba(190,255,235,.28)', .5); if (r > 7) for (let j = 0; j < 4; j++) oval(q, x + (rnd() - .5) * r, y + (rnd() - .5) * r * .8, r * .16, r * .12, 'rgba(0,14,20,.45)'); }
      q.fillStyle = 'rgba(2,3,14,.36)'; q.fillRect(0, 0, W, H);
    }, 2, 0, 0));
    const vignette = () => memo('vig', () => sprite(W, H, q => { const r = q.createRadialGradient(W / 2, H * .5, H * .3, W / 2, H * .5, H * .68); r.addColorStop(0, 'rgba(0,0,10,0)'); r.addColorStop(1, 'rgba(0,0,10,.62)'); q.fillStyle = r; q.fillRect(0, 0, W, H); q.fillStyle = lin(q, 0, 0, 0, 44, 'rgba(0,2,16,.85)', 'rgba(0,2,16,0)'); q.fillRect(0, 0, W, 44); q.fillStyle = lin(q, 0, H - 40, 0, H, 'rgba(0,2,16,0)', 'rgba(0,2,16,.8)'); q.fillRect(0, H - 40, W, 40); }, 1, 0, 0));
    const boltSpr = () => memo('bolt', () => sprite(16, 44, q => { oval(q, 0, 2, 4.4, 18, lin(q, 0, -14, 0, 20, 'rgba(80,210,255,.85)', 'rgba(40,120,255,.3)', 'rgba(40,90,255,0)')); oval(q, 0, -3, 1.8, 10, lin(q, 0, -12, 0, 8, '#ffffff', '#bff4ff', 'rgba(120,220,255,0)')); }));
    const orbSpr = () => memo('orb', () => sprite(24, 24, q => { oval(q, 0, 0, 11, 11, rad(q, 0, 0, 11, 'rgba(255,200,40,.9)', 'rgba(255,110,20,.3)', 'rgba(255,80,20,0)')); oval(q, 0, 0, 4.4, 4.4, rad(q, -1, -1, 5.2, '#ffffff', '#fff0a0', '#ff8a1e')); }));

    let secNow = 0, secWas = 0, secMix = 1, seen = 0, bank = 0, lastX = W / 2;
    const drawBlast = b => {
      const k = b.t / b.life, o = 1 - k, R = b.r; halo(b.x, b.y, R * (1.5 + k * 1.3), b.c, o * .95); if (k < .35) halo(b.x, b.y, R * (1.15 - k), '#ffffff', 1 - k / .35);
      for (let i = 0; i < 7; i++) { const a = b.a + i / 7 * TAU, d = R * (.25 + 1.05 * Math.sqrt(k)) * (.7 + (i % 3) * .2); halo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, R * (.62 - k * .35), i % 2 ? '#ff8a2e' : b.c, o); }
      g.save(); g.globalCompositeOperation = 'lighter'; const c = lite(b.c, .5), e = 1 - (1 - k) * (1 - k); [[4, .22], [1.5, .95]].forEach(([w, a]) => { g.strokeStyle = c; g.globalAlpha = a * o; g.lineWidth = w; g.beginPath(); g.arc(b.x, b.y, R * (.3 + 1.5 * e), 0, TAU); g.stroke(); });
      g.globalAlpha = o; g.lineCap = 'round'; g.lineWidth = 1.6 * o + .3; g.beginPath(); for (let i = 0; i < 11; i++) { const a = b.a + i * .571, d = R * (.4 + 1.5 * k), l = R * .55 * o; g.moveTo(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d); g.lineTo(b.x + Math.cos(a) * (d + l), b.y + Math.sin(a) * (d + l)); } g.stroke(); g.restore();
      // Schegge di corazza che ruotano
      for (let i = 0; i < 6; i++) { const a = b.a * 2 + i * 1.047, d = R * 1.9 * e * (.6 + (i % 3) * .25); g.save(); g.globalAlpha = o; g.translate(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d + 26 * k * k); g.rotate(b.a + k * 9 * (i % 2 ? 1 : -1)); poly(g, [[-R * .11, R * .07], [R * .12, 0], [-R * .06, -R * .09]], i % 2 ? lite(b.c, .3) : dark(b.c, .25)); g.restore(); }
    };

    // --- disegno ---
    const FONT = 'ui-monospace, Menlo, Consolas, monospace';
    const text = (s, x, y, size, align, c) => {
      g.font = `bold ${size}px ${FONT}`; g.textAlign = align || 'left'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.lineWidth = Math.max(2.2, size * .19); g.strokeStyle = 'rgba(2,3,18,.88)'; g.strokeText(s, x, y); g.fillStyle = c || PAL[3]; g.fillText(s, x, y);
    };
    const shiny = (s, y, size, ...cols) => { g.font = `bold ${size}px ${FONT}`; const w = g.measureText(s).width; if (w > W - 24) size *= (W - 24) / w; text(s, W / 2, y, size, 'center', lin(g, 0, y, 0, y + size * .9, ...cols)); };
    const ribbon = (y, h, c) => { g.fillStyle = lin(g, 0, 0, W, 0, 'rgba(3,5,26,.05)', 'rgba(3,5,26,.82)', 'rgba(3,5,26,.82)', 'rgba(3,5,26,.05)'); g.fillRect(0, y, W, h); g.fillStyle = lin(g, 0, 0, W, 0, rgba(c, 0), lite(c, .3), rgba(c, 0)); g.fillRect(0, y, W, 1.3); g.fillRect(0, y + h - 1.3, W, 1.3); };
    const banner = rows => {
      const h = rows.length * 26 + 20, w = 270, x = (W - w) / 2, y = (H - h) / 2; halo(W / 2, H / 2, 190, '#3d6bff', .4);
      g.fillStyle = lin(g, 0, y, 0, y + h, 'rgba(20,32,92,.95)', 'rgba(5,8,34,.96)'); g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - 12); g.lineTo(x + w - 12, y + h); g.lineTo(x, y + h); g.lineTo(x, y + 12); g.closePath(); g.fill(); g.strokeStyle = '#6ad0ff'; g.lineWidth = 1.6; g.stroke();
      rows.forEach((t, i) => text(t, W / 2, y + 14 + i * 26, 18, 'center', i ? '#eef1ff' : '#ffd84a'));
    };
    const drawEnemy = e => {
      const col = COLOR[e.type][e.hp < MAXHP[e.type] ? 1 : 0], fast = ATT.has(e.state) || e.state === 'ch' || e.state === 'enter';
      halo(e.x, e.y, fast ? 25 : 20, col, fast ? .55 : .32);
      if (fast && e.type !== 9) for (let i = 1; i < 4; i++) halo(e.x - Math.cos(e.th) * i * 7, e.y - Math.sin(e.th) * i * 7, 13 - i * 2.4, col, .34 - i * .08);
      g.save(); g.translate(e.x, e.y); g.rotate(e.th - HP);
      if (e.type === 9) { g.rotate(Math.PI); drawShip(0, 0, 0.9, '#ff7a6e', '#ffd0cb'); g.restore(); return; }
      const s = alien(e.type, frame(time * (e.type === 6 || e.type === 7 ? 4 : fast ? 3 : 1.6) + e.col * .13 + e.m * .07), col), puff = e.state === 'morph' ? 1 + Math.abs(Math.sin(e.morphT * 18)) * .28 : 1; g.scale(puff, puff); g.drawImage(s.c, -s.ox * 1.04, -s.oy * 1.04, s.w * 1.04, s.h * 1.04);
      if (e.holding) { drawShip(0, -26, 0.7, '#ff7a6e', '#ffd0cb'); } g.restore();
      if (e.state === 'morph') halo(e.x, e.y, 30 + Math.sin(e.morphT * 24) * 9, '#ffffff', .5 + e.morphT * .4);
    };
    const drawBeam = e => {
      const by = e.y + 14, L = SHIP_Y + 38 - by, a = Math.min(1, e.beamT / 0.4) * (e.beamT > 2.3 ? Math.max(0, (2.6 - e.beamT) / 0.3) : 1); if (L <= 0 || a <= 0) return;
      g.save(); g.globalCompositeOperation = 'lighter';
      [[1.12, .3], [.8, .3], [.42, .42]].forEach(([m, o]) => { g.globalAlpha = a * o; g.fillStyle = lin(g, 0, by, 0, by + L, '#dffaff', 'rgba(60,170,255,.8)', 'rgba(70,90,255,.12)'); g.beginPath(); g.moveTo(e.x - 9 * m, by); g.lineTo(e.x + 9 * m, by); g.lineTo(e.x + beamHalf(L) * m, by + L); g.lineTo(e.x - beamHalf(L) * m, by + L); g.closePath(); g.fill(); });
      for (let i = 0; i < 10; i++) { const d = ((time * 170 + i * L / 10) % L), w = beamHalf(d), o = 1 - d / L * .6; [[5, .2], [1.6, .9]].forEach(([lw, q]) => { g.globalAlpha = a * o * q; g.strokeStyle = i % 2 ? '#d8fbff' : '#5ab4ff'; g.lineWidth = lw; g.beginPath(); g.ellipse(e.x, by + d, w, 4 + w * .14, 0, 0, TAU); g.stroke(); }); }
      g.restore(); for (let i = 0; i < 18; i++) { const u = 1 - ((time * .7 + i * .137) % 1), d = u * L, w = beamHalf(d); halo(e.x + Math.sin(time * 6 + i * 2.4) * w * .85, by + d, 3.6, i % 3 ? '#8fe8ff' : '#ffffff', a); } halo(e.x, by, 26, '#8fe8ff', a); halo(e.x, by + L - 10, beamHalf(L) * 1.3, '#3a8cff', a * .6);
    };
    const drawBadge = (kind, x, y) => {
      g.save(); g.translate(x, y);
      if (kind === 1 || kind === 5) { const c = kind === 1 ? '#4aa3ff' : '#ffd23f', w = kind === 1 ? 9 : 11; g.fillStyle = lin(g, -1, 0, 1, 0, '#ffffff', '#8a98c8'); g.fillRect(-1, -15, 1.8, 15); poly(g, [[1, -14.6], [w, -11], [1, -6]], lin(g, 1, -14, w, -8, lite(c, .5), c, dark(c, .3)), lite(c, .6)); if (kind === 5) poly(g, [[1, -7.4], [w, -4.4], [1, -1]], lin(g, 1, -7, w, -2, lite(c, .4), dark(c, .3)), lite(c, .6)); }
      else { const c = kind === 10 ? '#e5413b' : '#4cc24a'; poly(g, [[-6.6, -15], [6.6, -15], [6.6, -5], [0, 1], [-6.6, -5]], lin(g, -6, -15, 6, 0, lite(c, .5), c, dark(c, .4)), '#fff0b8', 1); if (kind === 10) poly(g, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i / 10 * TAU - HP, r = i % 2 ? 1.7 : 4; return [Math.cos(a) * r, -8.4 + Math.sin(a) * r]; }), '#ffffff'); else { g.strokeStyle = '#ffffff'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-4, -11); g.lineTo(0, -8); g.lineTo(4, -11); g.moveTo(-4, -7); g.lineTo(0, -4); g.lineTo(4, -7); g.stroke(); } }
      g.restore();
    };
    const drawSpace = dt => {
      const k = state === 'title' ? 0 : (stage - 1) % SECT.length; if (k !== secNow) { secWas = secNow; secNow = k; secMix = 0; } secMix = Math.min(1, secMix + dt * .9);
      const big = 1.05 + .02 * Math.sin(time * .13), dx = Math.sin(time * .07) * 5, draw = i => g.drawImage(sector(i).c, W / 2 - W / 2 * big + dx, H / 2 - H / 2 * big, W * big, H * big);
      if (secMix < 1) draw(secWas); g.globalAlpha = secMix; draw(secNow); g.globalAlpha = 1;
      const warp = state === 'play' && phase === 'intro' ? Math.sin(clamp(1 - phaseT / 2.2, 0, 1) * Math.PI) : 0, c = SECT[secNow].star;
      stars.forEach((s, i) => { const len = s.s * (s.s > 1.5 ? 2.2 : 1) + warp * s.s * 34; g.fillStyle = rgba(i % 4 ? '#ffffff' : c, clamp(.2 + s.s * .3 + warp * .2 + .15 * Math.sin(time * 4 + i), .1, 1)); g.fillRect(s.x, s.y - len, s.s * .75, len); if (s.s > 1.9) halo(s.x, s.y, 6, c, .55); });
      if (warp) halo(W / 2, H * .2, 240 * warp, SECT[secNow].neb[0], warp * .5);
    };

    const render = () => {
      const now = performance.now() / 1000, dt = clamp(now - seen, 0, .05); seen = now; drawSpace(dt);

      if (state === 'title') {
        halo(W / 2, 150, 200, '#3d5fe0', .75); g.save(); g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round'; g.font = `900 58px ${FONT}`;
        [['GALAXY', 84, ['#ffffff', '#9fe4ff', '#3d7bff', '#2a2ec0'], '#2a5cff'], ['STRIKE', 142, ['#ffffff', '#ffe99a', '#ff9a2e', '#e5413b'], '#ff4a2a']].forEach(([s, y, cs, edge]) => { g.strokeStyle = '#04051c'; g.lineWidth = 14; g.strokeText(s, W / 2, y + 4); g.strokeStyle = edge; g.lineWidth = 6; g.strokeText(s, W / 2, y); g.fillStyle = lin(g, 0, y, 0, y + 52, ...cs); g.fillText(s, W / 2, y); const sw = (now * .32 % 1) * (W + 200) - 100; g.fillStyle = lin(g, sw - 36, 0, sw + 36, 0, 'rgba(255,255,255,0)', 'rgba(255,255,255,.9)', 'rgba(255,255,255,0)'); g.fillText(s, W / 2, y); }); g.restore();
        [[0, '50 / 100'], [1, '80 / 160'], [2, '150 / 400+']].forEach(([t, s], i) => { const y = 238 + i * 42; halo(W / 2 - 72, y, 32, COLOR[t][0], .55); put(alien(t, frame(now * 1.8 + i * .3), COLOR[t][0]), W / 2 - 72, y + Math.sin(now * 2 + i) * 2, 0, 1.15); text(s, W / 2 - 34, y - 8, 16); });
        for (let i = 0; i < 6; i++) { const a = now * .7 + i * 1.047, x = W / 2 + Math.cos(a) * 152, y = 425 + Math.sin(a) * 46, t = 3 + i; if (Math.sin(a) < 0) put(alien(t, frame(now * 2.6), COLOR[t][0]), x, y, 0, .8, .9); }
        halo(W / 2, 428, 74, '#3a9cff', .6); drawShip(W / 2, 424, 2);
        for (let i = 0; i < 6; i++) { const a = now * .7 + i * 1.047, x = W / 2 + Math.cos(a) * 152, y = 425 + Math.sin(a) * 46, t = 3 + i; if (Math.sin(a) >= 0) put(alien(t, frame(now * 2.6), COLOR[t][0]), x, y, 0, 1); }
        if (((performance.now() / 500) | 0) % 2 === 0) text('TOCCA PER INIZIARE', W / 2, 354, 17, 'center', '#ffe14a');
        text('FRECCE E FUOCO IN BASSO', W / 2, 498, 12, 'center', '#c4d0f4'); text('RECORD ' + hi, W / 2, 520, 14, 'center');
        if (saved() > 1) { text('TOCCA: CONTINUA DAL QUADRO ' + saved(), W / 2, 545, 12, 'center', '#8df084'); text('SELECT: RICOMINCIA', W / 2, 564, 11, 'center', '#c4d0f4'); }
        put(vignette(), 0, 0); return;
      }

      enemies.forEach(e => { if (e.state === 'beam') drawBeam(e); });
      enemies.forEach(e => { if (e.state !== 'wait') drawEnemy(e); });
      g.save(); g.globalCompositeOperation = 'lighter'; const bolt = boltSpr(); shots.forEach(s => g.drawImage(bolt.c, s.x - 8, s.y - 10, 16, 44)); g.restore();
      ebullets.forEach(b => { const l = Math.hypot(b.vx, b.vy) || 1; for (let i = 1; i < 5; i++) halo(b.x - b.vx / l * i * 4.5, b.y - b.vy / l * i * 4.5, 8 - i * 1.3, '#ff8a1e', .55 - i * .1); put(orbSpr(), b.x, b.y, 0, 1 + .14 * Math.sin(time * 20 + b.x)); });
      if (rescue) { halo(rescue.x, rescue.y, 40, '#7dffb0', .8); g.save(); g.translate(rescue.x, rescue.y); g.rotate(rescue.t * 8); drawShip(0, 0, 1); g.restore(); }
      bank += (clamp((ship.x - lastX) * .13, -1, 1) - bank) * .2; lastX = ship.x;
      if (capt) {
        const u = Math.min(1, capt.t / 1.6), q = u * u, b = capt.boss, cx = capt.x0 + (b.x - capt.x0) * q, cy = SHIP_Y + (b.y + 16 - SHIP_Y) * q; halo(cx, cy, 44, '#8fe8ff', .9);
        g.save(); g.translate(cx, cy); g.rotate(capt.t * 9); g.scale(1 - 0.35 * q, 1 - 0.35 * q); drawShip(0, 0, 1); g.restore();
      } else if (deadT <= 0) {
        halo(ship.x, SHIP_Y + 12, ship.dual ? 46 : 32, '#3a9cff', .5);
        g.save(); if (ship.inv > 0 && ((ship.inv * 10) | 0) % 2 === 0) g.globalAlpha = .3; g.translate(ship.x, SHIP_Y); g.rotate(bank * .16); g.scale(1 - Math.abs(bank) * .16, 1); if (ship.dual) { drawShip(-13, 0); drawShip(13, 0); } else drawShip(0, 0); g.restore();
        if (ship.shield) {
          const rx = ship.dual ? 35 : 23, ry = 23 + Math.sin(time * 5) * .6; halo(ship.x, SHIP_Y, rx * 1.7, '#2a9cff', .38); g.save(); g.translate(ship.x, SHIP_Y); g.scale(rx / 23, 1); g.fillStyle = rad(g, 0, 0, ry, 'rgba(90,200,255,0)', 'rgba(90,200,255,.05)', 'rgba(130,225,255,.42)'); g.beginPath(); g.arc(0, 0, ry, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(190,242,255,.85)'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, ry, 0, TAU); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = 'round'; [0, Math.PI].forEach(o => { g.beginPath(); g.arc(0, 0, ry, time * 2.2 + o, time * 2.2 + o + .7); g.stroke(); }); g.restore();
        }
      }
      if (cd > .11 && deadT <= 0) [ship.dual ? -13 : 0, ship.dual ? 13 : 0].forEach(o => { halo(ship.x + o, SHIP_Y - 18, 15, '#5ad8ff', 1); halo(ship.x + o, SHIP_Y - 18, 7, '#ffffff', 1); });
      blasts.forEach(drawBlast);
      texts.forEach(t => { g.globalAlpha = Math.min(1, t.t * 2.4); text(t.s, t.x, t.y, 13, 'center', '#ffe14a'); g.globalAlpha = 1; });
      put(vignette(), 0, 0);

      text('1UP', 10, 6, 11, 'left', '#ff6a5e'); text(String(score).padStart(5, '0'), 10, 18, 15);
      text('RECORD', W / 2, 6, 11, 'center', '#ff6a5e'); text(String(Math.max(hi, score)).padStart(5, '0'), W / 2, 18, 15, 'center', '#ffe99a');
      const life = shipSpr('#e8eeff', '#e5413b'); for (let i = 0; i < reserve; i++) g.drawImage(life.c, 6 + i * 22, H - 28, 24, 24);
      const bd = []; let n = stage;
      [20, 10, 5, 1].forEach(v => { while (n >= v) { bd.push(v); n -= v; } });
      bd.slice(0, 7).forEach((v, i) => drawBadge(v, W - 14 - i * 15, H - 8));

      if (state === 'play' && phase === 'intro') {
        ribbon(H * .44 - 14, 80, challenge ? '#ffb02e' : '#3a8cff');
        shiny(challenge ? 'QUADRO BONUS' : 'QUADRO ' + stage, H * 0.44 - 4, 28, '#ffffff', challenge ? '#ffe27a' : '#9fe4ff', challenge ? '#ff8a2e' : '#3d8bff');
        if (!challenge && FORMS[formVariant()]) text(FORMS[formVariant()], W / 2, H * 0.44 + 27, 12, 'center', '#c4d0f4');
        text(challenge ? 'ABBATTILI TUTTI!' : 'PRONTO', W / 2, H * 0.44 + 42, 16, 'center');
      }
      if (state === 'play' && phase === 'result') {
        ribbon(H * .38 - 16, 124, '#ffb02e'); shiny('QUADRO BONUS', H * 0.38, 22, '#ffffff', '#9fe4ff', '#3d8bff');
        resultLines.forEach((l, i) => text(l, W / 2, H * 0.38 + 40 + i * 30, 20, 'center', i ? '#ffe14a' : '#eef1ff'));
      }
      if (flashT > 0) { g.globalAlpha = Math.min(1, flashT * 3); halo(W / 2, H * .56 + 10, 150, '#ff9a2e', .3 * Math.min(1, flashT)); g.globalAlpha = Math.min(1, flashT * 3); shiny(flashMsg, H * 0.56, 22, '#ffffff', '#ffe14a', '#ff8a2e'); g.globalAlpha = 1; }
      if (state === 'pause') banner(['PAUSA', 'START']);
      if (state === 'over') {
        const acc = fired ? Math.round(hitsTotal / fired * 100) : 0;
        banner(['GAME OVER', 'PUNTI ' + score, 'SPARI ' + fired, 'COLPITI ' + hitsTotal + ' (' + acc + '%)', 'TOCCA']);
      }
    };

    texts = []; enemies = []; shots = []; ebullets = []; ship = { x: W / 2, inv: 0, dual: false };
    return {
      onPress: act,
      onPointer,
      onHide() { if (state === 'play') state = 'pause'; },
      update,
      render,
      debug: {
        newGame, spawnStage, attack(e) { pickAttack([e]); }, startMutation, kill,
        goStage(n) { stage = n; spawnStage(); phase = 'enter'; },
        get state() { return state; }, get enemies() { return enemies; }, get ship() { return ship; },
        get score() { return score; }, get stage() { return stage; }, get phase() { return phase; },
        get capt() { return capt; }, get rescue() { return rescue; }, get reserve() { return reserve; },
        get challenge() { return challenge; }, get chHits() { return chHits; }, get chSet() { return chSet(); },
        get shots() { return shots; },
        get enemyShots() { return ebullets; },
        get groups() { return groups; }, get types() { return ['Ape','Farfalla','Boss','Scorpione','Razza','Galboss','Libellula','Zanzara','Astronave blu','Nave perduta']; },
      },
    };
  },
});
