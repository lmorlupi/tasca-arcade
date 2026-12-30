registerGame({
  id: '500run',
  title: '500 RUN',
  color: '#2a9d6f',
  blurb: "Corri sulle strade italiane, supera le auto e arriva in tempo.",
  inputs: ['CROCE + A/B', 'A TURBO', 'B FRENO'],
  size: [360, 640],
  bg: '#1a1840',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    let W = cv.width, H = cv.height, CY = Math.round(H * 0.40), HALF = W / 2;
    const TOPH = 44;
    const SEGL = 200, RUMBLE = 3, ROADW = 1700, CAMH = 2000, CAMD = 1.664, DRAW = 140, LANES = 3;
    const MAXS = 12000, ACCEL = MAXS / 5, BRAKE = -MAXS, DECEL = -MAXS / 5, OFFDECEL = -MAXS / 2, OFFLIMIT = MAXS / 4, CENTRI = 0.3;
    const PLAYERZ = CAMH * CAMD, S_LEN = 1100, NST = 5;
    const TAU = Math.PI * 2;

    const STAGES = [
      { name: 'NAPOLI', sky: ['#4a56d8', '#9a8fe0', '#e6dcf4'], g1: '#5a9a44', g2: '#4f8a3a', sea: ['#2f7fe0', '#3b8cf0'], road: ['#6a6486', '#625c7e'], wall: true },
      { name: 'ROMA', sky: ['#f07a52', '#f6b08a', '#fbe0b8'], g1: '#8a9a48', g2: '#7e8e40', sea: null, road: ['#706a78', '#66606e'], wall: true },
      { name: 'FIRENZE', sky: ['#5b9be0', '#a8d0f0', '#f4ecc8'], g1: '#7aa84a', g2: '#6e9c40', sea: null, road: ['#6e6a80', '#646078'], wall: true },
      { name: 'VENEZIA', sky: ['#7aa8e8', '#c0d8f4', '#fbe8d8'], g1: '#6aa07a', g2: '#5e946e', sea: ['#58b0c8', '#68c0d8'], road: ['#78768c', '#6e6c84'], wall: false },
      { name: 'SICILIA', sky: ['#f0a040', '#f8c878', '#fff0c8'], g1: '#c8a85a', g2: '#bc9c50', sea: ['#1f6fd0', '#2a7ee0'], road: ['#7a6e6a', '#706460'], wall: true },
    ];
    // dopo ogni tappa si sceglie a sinistra o a destra la tappa successiva
    const CHOICES = [[1, 2], [2, 3], [3, 4], [4, 0], [0, 1]];

    // Radio di bordo: tre brani originali a 8 bit (melodia + basso)
    const RADIO = [
      { name: 'SOLE', bpm: 132, mel: [0, 4, 7, 12, 7, 4, 7, 9, 5, 9, 12, 17, 12, 9, 12, 14, 7, 11, 14, 19, 14, 11, 14, 16, 4, 7, 12, 16, 12, 7, 4, 7], bass: [0, 0, 5, 5, 7, 7, 4, 4] },
      { name: 'MARE', bpm: 116, mel: [9, 12, 16, 12, 9, 12, 16, 19, 7, 11, 14, 11, 7, 11, 14, 17, 5, 9, 12, 9, 5, 9, 12, 16, 4, 8, 11, 8, 4, 8, 11, 14], bass: [-3, -3, -5, -5, -7, -7, -8, -8] },
      { name: 'NOTTE', bpm: 142, mel: [2, -1, 9, 2, -1, 9, 7, -1, 5, -1, 12, 5, -1, 12, 9, -1, 7, -1, 14, 7, -1, 14, 12, -1, 9, 12, 14, 12, 9, 7, 5, 2], bass: [2, 2, 2, 2, 5, 5, 7, 7] },
    ];
    let radio = api.store.get('radio', 0), musicT = 0, musicStep = 0;
    const hz = semi => 261.63 * Math.pow(2, semi / 12);
    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, time = 60, position = 0, speed = 0, playerX = 0, steer = 0, lap = 0, stageIdx = 0, tm = 0, flashMsg = '', flashT = 0;
    let vx = 0, turbo = 0, turboCd = 0, steerT = null, brakeBtn = null, turboBtn = null, smoke = [], skid = 0, braking = false, curMod = 0, choice = 0, stageCount = 1, segments = [], cars = [], trackLength = 0, touch = null, countdown = 0, shake = 0, skyOff = 0, engT = 0, overtakes = 0, lastStage = 0, passedGuard = 0;

    // ---- pista ----
    const lastY = () => (segments.length ? segments[segments.length - 1].p2.world.y : 0);
    const easeIn = (a, b, p) => a + (b - a) * p * p, easeOut = (a, b, p) => a + (b - a) * (1 - (1 - p) * (1 - p)), easeInOut = (a, b, p) => a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5);
    const addSegment = (curve, y) => {
      const n = segments.length;
      segments.push({ index: n, stage: Math.floor(n / S_LEN) % NST, p1: { world: { y: lastY(), z: n * SEGL }, camera: {}, screen: {} }, p2: { world: { y, z: (n + 1) * SEGL }, camera: {}, screen: {} }, curve, sprites: [], cars: [], light: Math.floor(n / RUMBLE) % 2 === 0 });
    };
    const addRoad = (enter, hold, leave, curve, y) => {
      const startY = lastY(), endY = startY + (y || 0) * SEGL, total = enter + hold + leave;
      for (let n = 0; n < enter; n++) addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
      for (let n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
      for (let n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
    };
    const straight = n => addRoad(n, n, n, 0, 0), hill = (n, h) => addRoad(n, n, n, 0, h), curve = (n, c, h) => addRoad(n, n, n, c, h);
    const sCurves = () => { addRoad(30, 30, 30, -2, 0); addRoad(30, 30, 30, 4, 12); addRoad(30, 30, 30, -3, -10); addRoad(30, 30, 30, 2, 8); addRoad(30, 30, 30, -4, -6); };
    const buildTrack = () => {
      segments = [];
      const plans = [
        () => { hill(25, 18); curve(40, 3, 10); sCurves(); hill(30, 26); curve(40, -4, -14); curve(45, 5, 12); },
        () => { curve(50, 2, 6); hill(40, 14); curve(50, -3, -8); sCurves(); curve(40, 3, 8); hill(30, -10); },
        () => { hill(35, 30); curve(40, -4, 14); curve(40, 5, -12); sCurves(); curve(50, -5, 10); hill(30, -20); },
        () => { curve(45, 3, 4); sCurves(); curve(50, -4, 6); hill(30, 12); curve(40, 4, -6); },
        () => { hill(30, 24); curve(45, -5, 16); curve(40, 4, -14); sCurves(); curve(40, -3, 10); hill(30, -16); },
      ];
      for (let st = 0; st < NST; st++) {
        addRoad(0, 40, 0, 0, 0); plans[st]();
        while (segments.length < (st + 1) * S_LEN - 100) addRoad(30, 40, 30, 0, 0);
        addRoad(30, 30, 30, 0, -lastY() / SEGL);
        while (segments.length < (st + 1) * S_LEN) addSegment(0, 0);
      }
      trackLength = segments.length * SEGL;
      // scenario
      const rnd = (() => { let s = 4242; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
      segments.forEach(seg => {
        const n = seg.index, st = seg.stage, local = n % S_LEN;
        const side = () => (rnd() < 0.5 ? -1 : 1);
        if (n % 41 === 0) seg.sprites.push({ k: 'sign', off: 1.28 });
        if (n % 29 === 0) seg.sprites.push({ k: 'lamp', off: -1.22 });
        if (st === 0) { if (n % 7 === 0) seg.sprites.push({ k: 'pine', off: 1.7 + rnd() * 1.6 }); if (n % 5 === 0) seg.sprites.push({ k: 'cypress', off: 2.1 + rnd() * 1.5 }); if (n % 11 === 0) seg.sprites.push({ k: 'bush', off: 1.34 }); if (n % 13 === 0) seg.sprites.push({ k: 'house', off: -(3.4 + rnd() * 2) }); }
        else if (st === 1) { if (n % 7 === 0) seg.sprites.push({ k: 'pine', off: side() * (1.8 + rnd() * 1.6) }); if (n % 9 === 0) seg.sprites.push({ k: 'bush', off: -1.4 }); if (n % 17 === 0) seg.sprites.push({ k: 'house', off: side() * (2.6 + rnd() * 1.2) }); if (local === 330 || local === 760) seg.sprites.push({ k: 'colosseum', off: 4.6 }); }
        else if (st === 2) { if (n % 6 === 0) seg.sprites.push({ k: 'cypress', off: -1.5 }); if (n % 6 === 3) seg.sprites.push({ k: 'cypress', off: 1.5 }); if (n % 19 === 0) seg.sprites.push({ k: 'house', off: side() * (3 + rnd() * 1.5) }); if (n % 8 === 0) seg.sprites.push({ k: 'cypress', off: side() * (2.4 + rnd() * 2) }); if (local === 500) seg.sprites.push({ k: 'tower', off: 3.6 }); }
        else if (st === 3) { if (n % 8 === 0) seg.sprites.push({ k: 'house', off: 2.4 + rnd() * 1.6 }); if (n % 14 === 0) seg.sprites.push({ k: 'house', off: -(3 + rnd() * 1.4) }); if (n % 10 === 0) seg.sprites.push({ k: 'bush', off: 1.4 }); if (n % 12 === 0) seg.sprites.push({ k: 'pine', off: 3 + rnd() * 1.5 }); }
        else { if (n % 6 === 0) seg.sprites.push({ k: 'palm', off: side() * (1.7 + rnd() * 1.3) }); if (n % 9 === 0) seg.sprites.push({ k: 'bush', off: 1.34 }); if (n % 15 === 0) seg.sprites.push({ k: 'house', off: 3 + rnd() * 1.6 }); if (local === 300 || local === 820) seg.sprites.push({ k: 'temple', off: 3.9 }); }
      });
      // traffico
      cars = [];
      const palette = ['#d8392f', '#2f6fd8', '#e8b020', '#2fa05a', '#8a4ac8', '#e87a2a'];
      for (let i = 0; i < 110; i++) {
        const offset = (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.7), z = Math.floor(Math.random() * segments.length) * SEGL, sp = MAXS / 5 + Math.random() * MAXS / 2.2;
        const kindR = Math.random(), car = { offset, z, speed: sp, color: palette[(Math.random() * palette.length) | 0], kind: kindR < 0.2 ? 'van' : kindR < 0.45 ? 'sport' : 'hatch', w: 0.4, passed: false };
        segments[Math.floor(z / SEGL) % segments.length].cars.push(car); cars.push(car);
      }
    };
    const findSeg = z => segments[Math.floor(z / SEGL) % segments.length];
    const incr = (v, inc, max) => { let r = v + inc; while (r >= max) r -= max; while (r < 0) r += max; return r; };
    const overlap = (x1, w1, x2, w2, pc) => { const h = (pc || 1) / 2, a1 = x1 - w1 * h, a2 = x1 + w1 * h, b1 = x2 - w2 * h, b2 = x2 + w2 * h; return !(a2 < b1 || a1 > b2); };

    const arp = (notes, step, type, vol) => notes.forEach((f, i) => setTimeout(() => api.beep(f, step * 1.4, type || 'triangle', vol || 0.04), i * step * 1000));
    const flash = s => { flashMsg = s; flashT = 2; };
    const newGame = () => {
      score = 0; time = 68; position = 0; speed = 0; playerX = 0; lap = 0; stageIdx = 0; lastStage = 0; curMod = 0; choice = 0; stageCount = 1; shake = 0; skyOff = 0; overtakes = 0;
      if (!segments.length) buildTrack();
      cars.forEach(c => { c.passed = false; });
      countdown = 3.4; state = 'play'; flash('STAGE 1 · ' + STAGES[0].name + ' · LA PROSSIMA TAPPA LA SCEGLI TU');
    };
    const endGame = () => { state = 'over'; if (score > hi) { hi = score; api.store.set('hi', hi); } };

    // ---- aggiornamento ----
    const update = dt => {
      tm += dt; flashT = Math.max(0, flashT - dt); shake = Math.max(0, shake - dt);
      if (state === 'title' || (state === 'play' && countdown <= 0 && time > 0)) {
        const r = RADIO[radio], stepT = 60 / r.bpm / 2; musicT += dt;
        while (musicT >= stepT) { musicT -= stepT; const m = r.mel[musicStep % r.mel.length]; if (m >= 0) api.beep(hz(m), stepT * 0.9, 'square', 0.014); if (musicStep % 4 === 0) api.beep(hz(r.bass[((musicStep / 4) | 0) % r.bass.length] - 12), stepT * 3, 'triangle', 0.03); musicStep++; }
      }
      if (state !== 'play') return;
      if (!segments.length) buildTrack();
      if (countdown > 0) { const c0 = Math.ceil(countdown); countdown -= dt; if (Math.ceil(countdown) !== c0) api.beep(countdown > 0 ? 440 : 880, 0.15, 'square', 0.04); return; }
      time -= dt;
      const playerSeg = findSeg(position + PLAYERZ), speedPct = speed / MAXS, dx = dt * 2 * speedPct;
      position = incr(position, dt * speed, trackLength);
      const key = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      let tgt = key;
      if (steerT) { const d = steerT.x - steerT.ox; const m = Math.max(0, Math.abs(d) - 4) / 56; tgt = Math.sign(d) * Math.min(1, Math.pow(m, 1.15)); }
      steer += (tgt - steer) * Math.min(1, dt * 12);
      braking = !!(held.b || brakeBtn !== null);
      turboCd = Math.max(0, turboCd - dt);
      if ((held.a || turboBtn !== null) && turbo <= 0 && turboCd <= 0 && speed > MAXS * 0.3) { turbo = 2.2; turboCd = 8; shake = 0.25; api.haptic(30); arp([392, 523, 784], 0.05, 'sawtooth', 0.04); }
      turbo = Math.max(0, turbo - dt);
      const maxNow = turbo > 0 ? MAXS * 1.28 : MAXS;
      // sterzo con inerzia laterale: piu' preciso a bassa velocita', scivola in curva
      const vT = steer * (1.5 + 1.5 * speedPct) * (0.35 + 0.65 * Math.min(1, speed / (MAXS * 0.25)));
      vx += (vT - vx) * Math.min(1, dt * 8);
      playerX += vx * dt; playerX -= dx * speedPct * playerSeg.curve * 0.3;
      skid = Math.max(0, Math.abs(playerSeg.curve) * speedPct * speedPct * (1 - Math.min(1, Math.abs(steer) * 0.0)) - 1.7) * (Math.abs(steer) > 0.2 ? 1 : 0.4);
      if (braking) speed += BRAKE * dt; else if (time > 0) speed += (turbo > 0 ? ACCEL * 2.2 : ACCEL) * dt;
      if ((playerX < -1 || playerX > 1) && speed > OFFLIMIT) speed += OFFDECEL * dt;
      playerX = Math.max(-2.2, Math.min(2.2, playerX)); speed = Math.max(0, Math.min(maxNow, speed));
      if (speed > MAXS && turbo <= 0) speed = Math.max(MAXS, speed - MAXS * dt * 0.5);
      // particelle: fumo derapata/freno, polvere fuori strada, fiamma turbo
      if ((skid > 0.15 || (braking && speed > MAXS * 0.35)) && Math.random() < dt * 40) for (const sd of [-1, 1]) smoke.push({ x: W / 2 + sd * W * 0.12, y: H * 0.93, vx: sd * (10 + Math.random() * 20), vy: -20 - Math.random() * 30, t: 0.6, c: 'rgba(235,235,245,' });
      if ((playerX < -1 || playerX > 1) && speed > OFFLIMIT * 0.4 && Math.random() < dt * 45) smoke.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.93, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 30, t: 0.5, c: 'rgba(190,160,110,' });
      smoke.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; }); smoke = smoke.filter(p => p.t > 0);
      if (skid > 0.2) { engT -= 0; if (Math.random() < dt * 8) api.beep(520 + Math.random() * 120, 0.12, 'sawtooth', 0.012); }
      // collisioni con le auto
      for (const car of playerSeg.cars) if (speed > car.speed && overlap(playerX, 0.42, car.offset, car.w, stageCount <= 2 ? 0.72 : 0.8)) {
        speed = car.speed * (car.speed / Math.max(1, speed)); position = incr(car.z, -PLAYERZ, trackLength); shake = 0.4; api.haptic(40); api.beep(110, 0.25, 'sawtooth', 0.06); break;
      }
      // traffico
      for (const car of cars) {
        const old = findSeg(car.z); car.z = incr(car.z, dt * car.speed, trackLength);
        let d = 0;
        for (let i = 1; i < 20 && d === 0; i++) {
          const s = segments[(old.index + i) % segments.length];
          if (s === playerSeg && car.speed > speed && overlap(playerX, 0.42, car.offset, car.w, 1.2)) { const dir = playerX > 0.5 ? -1 : playerX < -0.5 ? 1 : (car.offset > playerX ? 1 : -1); d = dir / i * (car.speed - speed) / MAXS; break; }
          for (const o of s.cars) if (o !== car && car.speed > o.speed && overlap(car.offset, car.w, o.offset, o.w, 1.2)) { const dir = o.offset > 0.5 ? -1 : o.offset < -0.5 ? 1 : (car.offset > o.offset ? 1 : -1); d = dir / i * (car.speed - o.speed) / MAXS; break; }
        }
        if (d === 0) d = car.offset < -0.9 ? 0.1 : car.offset > 0.9 ? -0.1 : 0;
        car.offset = Math.max(-0.95, Math.min(0.95, car.offset + d * dt * 60));
        const ns = findSeg(car.z); if (ns !== old) { old.cars.splice(old.cars.indexOf(car), 1); ns.cars.push(car); }
        // sorpasso
        let rel = car.z - (position + PLAYERZ); if (rel > trackLength / 2) rel -= trackLength; if (rel < -trackLength / 2) rel += trackLength;
        if (!car.passed && rel < -SEGL && rel > -SEGL * 6) { car.passed = true; score += 50; overtakes++; } else if (rel > SEGL * 20) car.passed = false;
      }
      score += Math.floor(speed * dt / 40);
      skyOff += playerSeg.curve * speedPct * dt * 0.06; skyOff = Math.max(-1, Math.min(1, skyOff * (1 - dt * 0.2)));
      // tappe: all'ultimo tratto si sceglie a sinistra o a destra la prossima
      const si = Math.floor(playerSeg.index / S_LEN) % NST, inMod = playerSeg.index - si * S_LEN;
      if (inMod > S_LEN - 230) { choice = playerX < 0 ? 0 : 1; }
      if (si !== curMod) {
        const ch = CHOICES[curMod][choice]; curMod = si; stageCount++; const nat = si;
        if (ch !== nat) position = incr(position, (ch - nat) * S_LEN * SEGL, trackLength);
        stageIdx = ch; curMod = ch; choice = 0;
        const bonus = 42; time += bonus; score += 1000; arp([523, 659, 784, 1047], 0.09, 'triangle', 0.05); api.haptic(25);
        flash('PUNTO DI CONTROLLO +' + bonus + 's · ' + STAGES[ch].name);
      } else stageIdx = si;
      // motore
      engT -= dt; if (engT <= 0 && speed > 0) { api.beep(70 + speedPct * 160, 0.07, 'sawtooth', 0.012); engT = 0.09; }
      if (time <= 0) { time = 0; speed = Math.max(0, speed - MAXS * dt * 0.6); if (speed <= 0) { arp([392, 330, 262], 0.15, 'triangle', 0.05); endGame(); } }
    };

    const BTN = () => [{ k: 'brake', x: 44, y: H - 112, r: 32, label: 'FRENO', c: '#e5413b' }, { k: 'turbo', x: W - 44, y: H - 112, r: 32, label: 'TURBO', c: '#ffb020' }];
    const onPointer = e => {
      if (e.type === 'down') {
        if (state === 'title') { const by = H * 0.14 + 136; for (let i = 0; i < 3; i++) { const bx = W / 2 - 120 + i * 82; if (e.x > bx && e.x < bx + 76 && e.y > by && e.y < by + 30) { radio = i; musicStep = 0; musicT = 0; api.store.set('radio', i); return; } } }
        if (state === 'play' && e.y < TOPH && e.x > 150 && e.x < 260) { radio = (radio + 1) % 3; musicStep = 0; musicT = 0; api.store.set('radio', radio); flash('RADIO ' + RADIO[radio].name); return; }
        if (state === 'title' || state === 'over') { newGame(); return; }
        if (state === 'pause') { state = 'play'; return; }
        const hit = BTN().find(b => Math.hypot(e.x - b.x, e.y - b.y) < b.r + 12);
        if (hit) { if (hit.k === 'brake') brakeBtn = e.id; else turboBtn = e.id; return; }
        if (!steerT) steerT = { id: e.id, ox: e.x, x: e.x };
      } else if (e.type === 'move') {
        if (steerT && e.id === steerT.id) { steerT.x = e.x; const d = e.x - steerT.ox; if (Math.abs(d) > 70) steerT.ox = e.x - Math.sign(d) * 70; }
      } else if (e.type === 'up') {
        if (steerT && e.id === steerT.id) steerT = null; if (brakeBtn === e.id) brakeBtn = null; if (turboBtn === e.id) turboBtn = null;
      }
    };
    const act = k => {
      if (k === 'start') { if (state === 'title' || state === 'over') newGame(); else if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play'; }
      else if (k === 'select') { if (state !== 'title') newGame(); }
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
    const poly = (x1, y1, x2, y2, x3, y3, x4, y4, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4); g.closePath(); g.fill(); };
    const project = (p, camX, camY, camZ) => {
      p.camera.x = (p.world.x || 0) - camX; p.camera.y = p.world.y - camY; p.camera.z = p.world.z - camZ;
      p.screen.scale = CAMD / p.camera.z;
      p.screen.x = W / 2 + p.screen.scale * p.camera.x * HALF;
      p.screen.y = Math.round(CY - p.screen.scale * p.camera.y * HALF);
      p.screen.w = p.screen.scale * ROADW * HALF;
    };
    // Luce e colori di ogni tappa: mattino sul golfo, tramonto romano, mezzogiorno toscano, alba in laguna, sera siciliana.
    const LOOK = [
      { sky: ['#1f4fc4', '#5a96f0', '#ffd9b8'], haze: '#f4d8cc', sun: [.2, .5, '#fff4c8', '#ffd08a'], g1: '#5fae3e', g2: '#539f36', soil: '#b89a6a', sea: ['#1470d8', '#1f86e8'], road: ['#5c5a6a', '#575564'], cloud: ['#ffffff', '#c4cdee'] },
      { sky: ['#5a2c78', '#f0705a', '#ffd28a'], haze: '#ffc48a', sun: [.6, .24, '#fff0b8', '#ff9a4a'], g1: '#93983a', g2: '#858c34', soil: '#b88a56', sea: null, road: ['#645a60', '#5e545a'], cloud: ['#ffd2a8', '#b8607c'] },
      { sky: ['#1a72d8', '#6ab8f4', '#eaf6e0'], haze: '#dcecd8', sun: [.82, .8, '#ffffff', '#fff2c0'], g1: '#80bc3a', g2: '#72ae32', soil: '#c8aa70', sea: null, road: ['#626270', '#5c5c6a'], cloud: ['#ffffff', '#bcd0ea'] },
      { sky: ['#4a62b8', '#e8a0b8', '#ffe8c8'], haze: '#fbd8d0', sun: [.3, .22, '#fff6d8', '#ffb0a0'], g1: '#62a878', g2: '#579c6d', soil: '#c0a888', sea: ['#3aa0b8', '#48b0c4'], road: ['#686678', '#626072'], cloud: ['#ffe8e0', '#b090b8'] },
      { sky: ['#a83a4a', '#ff9a3a', '#ffe89a'], haze: '#ffd890', sun: [.74, .3, '#ffffe0', '#ffb02e'], g1: '#d0ac4a', g2: '#c4a042', soil: '#d8b070', sea: ['#0c5cc0', '#186cd0'], road: ['#6a5c58', '#645652'], cloud: ['#ffe2b0', '#d8785a'] },
    ];
    const look = () => LOOK[state === 'title' ? 0 : stageIdx];
    const fog = (c, st, l) => memo('f' + c + st + '_' + l, () => mix(c, LOOK[st].haze, l / 20 * .8));

    // --- Panorami: colline velate, monumenti e paesi, dipinti una volta per tappa ---
    const PX = 80;
    const pano = i => memo('pano' + i + W + 'x' + H, () => { const PH = CY - TOPH + 4; return sprite(W + PX * 2, PH, q => {
      const L = LOOK[i], rnd = seeded(91 + i * 43), X0 = -PX, X1 = W + PX, veil = (c, k) => mix(c, L.haze, k);
      const hills = (h, f, p, c0, c1, rough = 0) => { const pts = [[X0, 4]]; for (let x = X0; x <= X1; x += 4) pts.push([x, -h * (.45 + .32 * Math.sin(x * f + p) + .2 * Math.sin(x * f * 2.3 + p * 2)) - rough * rnd()]); pts.push([X1, 4]); shape(q, pts, lin(q, 0, -h, 0, 0, c0, c1)); };
      const hut = (x, y, w, h, wall, roof) => { q.fillStyle = lin(q, x, 0, x + w, 0, lite(wall, .25), dark(wall, .22)); q.fillRect(x, y - h, w, h); shape(q, [[x - 1, y - h], [x + w * .5, y - h - w * .24], [x + w + 1, y - h]], roof); q.fillStyle = 'rgba(50,40,70,.6)'; for (let yy = y - h + 2; yy < y - 2; yy += 4) for (let xx = x + 1.6; xx < x + w - 1.6; xx += 3.4) q.fillRect(xx, yy, 1.2, 1.9); };
      const town = (x0, x1, y, n, walls, k = 1, slope = 0) => { for (let j = 0; j < n; j++) { const t = rnd(), x = x0 + (x1 - x0) * t, row = j / n, w = (6 + rnd() * 6) * k; hut(x, y - (1 - row) * 20 * k - slope * Math.sin(t * Math.PI), w, (5 + rnd() * 8) * k, walls[(rnd() * walls.length) | 0], veil('#c4502e', .12 + rnd() * .15)); } };
      const trees = (n, y, c) => { for (let j = 0; j < n; j++) { const x = X0 + rnd() * (X1 - X0), h = 7 + rnd() * 9; if (rnd() < .5) oval(q, x, y - h / 2, 1.7, h / 2, c); else { q.fillStyle = dark(c, .3); q.fillRect(x - .4, y - h * .7, .8, h * .7); oval(q, x, y - h * .75, h * .46, h * .2, c); } } };
      const arches = (x, y, n, dx, w, h, c = 'rgba(70,35,30,.6)') => { q.fillStyle = c; for (let j = 0; j < n; j++) { q.beginPath(); q.ellipse(x + j * dx, y - h * .6, w, w * 1.1, 0, Math.PI, 0); q.rect(x + j * dx - w, y - h * .6, w * 2, h * .6); q.fill(); } };
      if (i === 0 || i === 4) { // vulcano
        const vx = W * (i ? .42 : .55), top = i ? 112 : 104, pts = [[-250, 0], [-150, -22], [-92, -50], [-48, -82], [-24, -top], [-8, -top + 9], [10, -top + 7], [24, -top + 2], [50, -78], [96, -46], [164, -18], [270, 0]].map(([x, y]) => [vx + x, y]), c = i ? '#7a4a68' : '#5a5aa8';
        shape(q, pts, lin(q, 0, -top, 0, 0, veil(c, .06), veil(c, .3), veil(c, .72))); q.save(); q.clip(); for (let j = 0; j < 60; j++) { const a = (j / 60 - .5) * 2.5, x = vx + Math.sin(a) * 18; q.strokeStyle = j % 2 ? 'rgba(20,10,60,.17)' : rgba(L.sun[3], .26); q.lineWidth = 1 + rnd() * 4; q.beginPath(); q.moveTo(x, -top); q.quadraticCurveTo(vx + a * 58, -58, vx + a * 215, 4); q.stroke(); } if (i) { shape(q, [[-30, -96], [-24, -114], [30, -114], [40, -90], [30, -84], [22, -94], [10, -80], [0, -92], [-12, -78], [-20, -90]].map(([x, y]) => [vx + x, y]), 'rgba(255,250,240,.92)'); oval(q, vx + 2, -top + 6, 15, 4, '#ff7a2e'); } q.restore();
        hills(38, .013, i + 1, veil(i ? '#8a7a3a' : '#4a9a4a', .32), veil(i ? '#a89048' : '#5aa850', .5)); if (i) { hills(27, .021, 3, veil('#b09a4a', .1), veil('#c8a850', .2)); town(X0 + 10, W * .42, 0, 70, ['#fff0d0', '#ffd8a0', '#f4c088'], 1, 14); } else { town(X0, W * .5, 0, 95, ['#fff0d8', '#ffc8a0', '#f8e0a8', '#f0a890'], 1, 13); q.fillStyle = lin(q, 0, -20, 0, 0, veil('#b89a78', .1), veil('#8a7058', .1)); q.fillRect(W * .74, -13, 42, 13); q.fillRect(W * .74 + 6, -20, 14, 8); q.fillRect(W * .74 + 27, -17, 10, 6); arches(W * .74 + 5, 0, 5, 8, 1.7, 7); }
        trees(26, 0, veil(i ? '#5a7a3a' : '#2a7040', .1));
      } else if (i === 1) {
        hills(44, .011, 1, veil('#9a5a78', .35), veil('#c08078', .5)); hills(30, .017, 4, veil('#8a5a5a', .2), veil('#b07a5a', .35)); town(X0, X1, 0, 80, ['#f4c890', '#e8a878', '#f8dcb0'], .9); trees(20, -4, veil('#5a6a3a', .15));
        const cx = W * .24, s = lin(q, cx - 46, 0, cx + 46, 0, '#fff0d0', '#e0b088', '#a86a60'); q.fillStyle = s; q.fillRect(cx - 50, -26, 100, 26); arches(cx - 44, 0, 12, 8, 2, 15); q.fillStyle = s; q.fillRect(cx - 27, -44, 54, 19); for (let j = 0; j < 10; j++) { q.fillStyle = j % 2 ? '#c8907a' : '#fff4dc'; q.fillRect(cx - 26 + j * 5.4, -42, 2, 15); } q.fillStyle = lin(q, cx - 25, 0, cx + 25, 0, '#dfeaf0', '#9ab0b8', '#5a6a80'); q.beginPath(); q.ellipse(cx, -43, 25, 33, 0, Math.PI, 0); q.fill(); q.strokeStyle = 'rgba(60,70,95,.5)'; q.lineWidth = .7; for (let j = -3; j <= 3; j++) { q.beginPath(); q.moveTo(cx, -76); q.quadraticCurveTo(cx + j * 8.4, -66, cx + j * 7.8, -43); q.stroke(); } q.fillStyle = '#fff0d0'; q.fillRect(cx - 4, -84, 8, 9); oval(q, cx, -86, 2.6, 2.6, '#ffd060'); q.fillRect(cx - .6, -95, 1.2, 8); q.fillRect(cx - 2.6, -92.6, 5.2, 1.1);
        const kx = W * .8, cw = lin(q, kx - 60, 0, kx + 60, 0, '#ffe8b8', '#e0a870', '#9a5a48'); shape(q, [[-60, 0], [-60, -42], [-20, -47], [16, -46], [22, -31], [60, -27], [60, 0]].map(([x, y]) => [kx + x, y]), cw); for (let r = 0; r < 3; r++) { q.fillStyle = 'rgba(255,245,210,.6)'; q.fillRect(kx - 60, -14 - r * 13, r < 2 ? 120 : 78, 1.2); arches(kx - 54, -r * 13 - 1, r < 2 ? 13 : 8, 9, 2.4, 11); }
      } else if (i === 2) {
        hills(74, .009, 2, veil('#4a80a8', .4), veil('#80b0a0', .6)); hills(48, .014, 5, veil('#4a9a48', .3), veil('#80b850', .45)); for (let j = 0; j < 9; j++) { const x = X0 + rnd() * (X1 - X0); q.strokeStyle = 'rgba(40,90,30,.3)'; q.lineWidth = 1; for (let k = 0; k < 7; k++) { q.beginPath(); q.moveTo(x + k * 4, -9); q.lineTo(x + k * 5 + 6, -24); q.stroke(); } } town(W * .08, W * .98, 0, 95, ['#fff0cc', '#ffdca0', '#f4c890'], .95); trees(34, -4, veil('#1c6038', .14));
        const dx = W * .54; q.fillStyle = lin(q, dx - 60, 0, dx + 40, 0, '#ffffff', '#e8dcc8', '#b0a08c'); q.fillRect(dx - 66, -32, 70, 32); q.fillRect(dx - 29, -46, 58, 46); q.fillStyle = '#5a8a70'; for (let j = 0; j < 9; j++) q.fillRect(dx - 64 + j * 7.5, -29, 3.6, 24); shape(q, [[dx - 70, -32], [dx - 30, -42], [dx - 26, -32]], '#c4502e'); arches(dx - 20, -6, 5, 10, 2.4, 20, 'rgba(60,70,80,.55)');
        q.fillStyle = lin(q, dx - 30, 0, dx + 30, 0, '#ff9a5a', '#d8502c', '#8a2a24'); q.beginPath(); q.moveTo(dx - 30, -46); q.bezierCurveTo(dx - 30, -78, dx - 10, -94, dx, -96); q.bezierCurveTo(dx + 10, -94, dx + 30, -78, dx + 30, -46); q.fill(); q.strokeStyle = '#fff4e0'; q.lineWidth = 1.5; [-22, -8, 8, 22].forEach(o => { q.beginPath(); q.moveTo(dx + o * .12, -95); q.quadraticCurveTo(dx + o * 1.02, -78, dx + o * 1.32, -46); q.stroke(); }); q.fillStyle = '#fff8ea'; q.fillRect(dx - 4.5, -108, 9, 13); shape(q, [[dx - 5, -108], [dx, -119], [dx + 5, -108]], '#d8c8a8'); oval(q, dx, -120, 1.8, 1.8, '#ffd84a');
        const t = dx + 46; q.fillStyle = lin(q, t, 0, t + 16, 0, '#ffffff', '#ead8c4', '#a89484'); q.fillRect(t, -96, 16, 96); for (let k = 0; k < 5; k++) { q.fillStyle = k % 2 ? '#5a8a70' : '#d08a7a'; q.fillRect(t, -96 + k * 19, 16, 1.8); q.fillStyle = 'rgba(60,50,60,.62)'; q.fillRect(t + 3, -90 + k * 19, 3.4, 11); q.fillRect(t + 9.4, -90 + k * 19, 3.4, 11); } q.fillStyle = '#c86a48'; q.fillRect(t - 1.6, -99, 19.2, 3.6);
        const pv = W * .2; q.fillStyle = lin(q, pv - 20, 0, pv + 20, 0, '#e8b878', '#a87848'); q.fillRect(pv - 21, -36, 42, 36); for (let k = 0; k < 7; k++) q.fillRect(pv - 21 + k * 6.4, -40, 3.6, 5); q.fillRect(pv - 4, -76, 8, 42); q.fillRect(pv - 6, -82, 12, 7); arches(pv - 14, -10, 4, 9.4, 1.9, 13);
      } else {
        hills(26, .01, 2, veil('#7a88b8', .5), veil('#a8a8c0', .7)); town(X0, X1, -1, 110, ['#ffd8b0', '#f0a088', '#ffc8a8', '#e8887a', '#fff0d8'], 1.05);
        const vx = W * .52; q.fillStyle = lin(q, vx - 8, 0, vx + 8, 0, '#f08a64', '#c4543c', '#8a3430'); q.fillRect(vx - 7.5, -84, 15, 84); for (let k = -5; k < 6; k += 3.6) { q.fillStyle = 'rgba(90,30,30,.35)'; q.fillRect(vx + k, -82, 1, 80); } q.fillStyle = '#fff4dc'; q.fillRect(vx - 9.5, -97, 19, 13); arches(vx - 6, -85, 4, 4, 1.3, 9); q.fillStyle = '#c4543c'; q.fillRect(vx - 7, -104, 14, 7); shape(q, [[vx - 8, -104], [vx, -128], [vx + 8, -104]], lin(q, vx - 8, 0, vx + 8, 0, '#a8e0c0', '#4a9080')); oval(q, vx, -129, 2, 2, '#ffd84a');
        const dg = vx + 16; q.fillStyle = lin(q, 0, -36, 0, 0, '#ffeedd', '#f4c4b0'); q.fillRect(dg, -36, 104, 36); for (let a = 0; a < 26; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) { q.fillStyle = 'rgba(220,130,120,.4)'; q.fillRect(dg + a * 4, -35 + b * 4, 2, 2); } arches(dg + 4, 0, 13, 8, 2.8, 10, 'rgba(100,60,80,.62)'); arches(dg + 4, -10, 13, 8, 2, 8, 'rgba(100,60,80,.55)'); for (let a = 0; a < 21; a++) shape(q, [[dg + a * 5, -36], [dg + 2 + a * 5, -40], [dg + 4 + a * 5, -36]], '#fff8ec');
        const bs = vx - 84; q.fillStyle = lin(q, 0, -26, 0, 0, '#fff4e0', '#e8c0a0'); q.fillRect(bs - 14, -24, 84, 24); arches(bs - 5, 0, 5, 16, 5.4, 17, 'rgba(120,70,60,.55)'); [0, 18, 38, 56].forEach((o, j) => { const r = j === 1 || j === 2 ? 13 : 9; q.fillStyle = lin(q, bs + o - r, 0, bs + o + r, 0, '#f4faff', '#a8bcd0', '#6a7a98'); q.beginPath(); q.ellipse(bs + o, -23, r, r * 1.15, 0, Math.PI, 0); q.fill(); oval(q, bs + o, -24 - r * 1.2, 1.5, 2, '#ffd84a'); });
        const sx = W * .02; q.fillStyle = '#fff4e4'; q.fillRect(sx - 20, -28, 52, 28); q.fillStyle = lin(q, sx - 18, 0, sx + 30, 0, '#ffffff', '#b8c4d4', '#7a86a0'); q.beginPath(); q.ellipse(sx + 6, -27, 20, 27, 0, Math.PI, 0); q.fill(); q.fillRect(sx + 3, -62, 6, 10); arches(sx - 14, 0, 6, 8, 2.4, 16, 'rgba(120,80,80,.5)');
        for (let j = 0; j < 22; j++) { const x = X0 + rnd() * (X1 - X0); q.strokeStyle = j % 2 ? '#a8405a' : '#fff0e0'; q.lineWidth = 1; q.beginPath(); q.moveTo(x, 2); q.lineTo(x, -9 - rnd() * 4); q.stroke(); }
      }
      q.fillStyle = lin(q, 0, -30, 0, 3, rgba(L.haze, 0), rgba(L.haze, .6)); q.fillRect(X0, -30, X1 - X0, 34);
    }, 3, PX, PH - 4); });
    const cloudSpr = (i, v) => memo('cl' + i + v, () => sprite(170, 74, q => { const [a, b] = LOOK[i].cloud, r = seeded(17 + v * 31); for (let L = 0; L < 3; L++) for (let n = 0; n < 26; n++) { const u = r() * 2 - 1, x = u * 58, h = (1 - u * u) * 24, y = 14 - r() * h - L * 4, s = 7 + r() * 11 * (1 - Math.abs(u) * .6), c = [b, mix(b, a, .6), a][L]; oval(q, x - L * 2, y, s * 1.25, s * .86, rad(q, x - L * 2 - s * .3, y - s * .3, s * 1.3, rgba(c, .8), rgba(c, .42), rgba(c, 0))); } }, 3));
    const puffSpr = c => memo('puff' + c, () => sprite(40, 40, q => oval(q, 0, 0, 20, 20, rad(q, 0, 0, 20, rgba(c, .85), rgba(c, .4), rgba(c, 0))), 2));
    const drawSky = tt => {
      const i = state === 'title' ? 0 : stageIdx, L = LOOK[i], sh = skyOff * -60, s = g.createLinearGradient(0, TOPH, 0, CY + 2); [0, .55, 1].forEach((p, k) => s.addColorStop(p, L.sky[k])); g.fillStyle = s; g.fillRect(0, 0, W, CY + 4);
      const sx = W * L.sun[0] + sh * .3, sy = CY - (CY - TOPH) * L.sun[1]; halo(sx, sy, 150, L.sun[3], .42); halo(sx, sy, 62, L.sun[3], .7); oval(g, sx, sy, 15, 15, rad(g, sx, sy, 15, '#ffffff', L.sun[2], rgba(L.sun[2], .85)));
      g.save(); g.globalCompositeOperation = 'lighter'; g.translate(sx, sy); g.rotate(tt * .03); for (let k = 0; k < 12; k++) { g.rotate(TAU / 12); g.fillStyle = rad(g, 0, 0, 210, rgba(L.sun[3], .13), rgba(L.sun[3], 0)); g.beginPath(); g.moveTo(0, 0); g.lineTo(210, -15); g.lineTo(210, 15); g.fill(); } g.restore();
      for (let k = 0; k < 6; k++) { const z = .5 + (k % 3) * .28, x = (((k * 113 + tt * (3 + k) + sh * (.3 + z * .4)) % (W + 220)) + W + 220) % (W + 220) - 110; put(cloudSpr(i, k % 3), x, TOPH + 26 + (k * 37) % ((CY - TOPH) * .5), 0, z, .92); }
      const P = pano(i); if (i === 0 || i === 4) { const vx = W * (i ? .42 : .55) + sh; for (let k = 0; k < 11; k++) { const u = (k / 11 + tt * .035) % 1; put(puffSpr(i ? '#fff0e0' : '#f4f0fa'), vx + 2 + u * 62 + Math.sin(tt + k * 2) * 4 * u, CY - 106 - u * 74, 0, .25 + u * .95, Math.min(1, u * 8) * (1 - u) * .8); } }
      g.drawImage(P.c, sh - P.ox, CY - P.oy, P.w, P.h); if (i === 4) halo(W * .42 + sh + 2, CY - 106, 18 + Math.sin(tt * 3) * 3, '#ff6a1e', .9);
      if (i !== 1 && i !== 2) { g.fillStyle = lin(g, 0, CY - 5, 0, CY + 3, rgba(lite(L.sea[1], .35), 0), lite(L.sea[1], .3)); g.fillRect(0, CY - 5, W, 8); for (let k = 0; k < 3; k++) { const x = (((k * 151 + tt * 5 + sh) % (W + 60)) + W + 60) % (W + 60) - 30; if (i === 3) { g.strokeStyle = '#1a1220'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 13, CY - 5); g.quadraticCurveTo(x, CY + 1, x + 14, CY - 7); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 7, CY - 2); g.lineTo(x + 6, CY - 11); g.stroke(); oval(g, x + 6, CY - 12, 1.2, 1.2, '#ffd0a0'); } else { shape(g, [[x, CY - 15], [x, CY - 3], [x - 7, CY - 3]], '#ffffff'); shape(g, [[x + 1, CY - 13], [x + 1, CY - 3], [x + 6, CY - 3]], '#ffd0b0'); shape(g, [[x - 8, CY - 2], [x + 8, CY - 2], [x + 5, CY + 1], [x - 5, CY + 1]], '#a83a2e'); } } }
    };

    // --- Oggetti ai bordi: altezza 100 unità, base a zero; poi scalati dalla prospettiva ---
    const leaves = (q, cx, cy, rx, ry, n, cols, s, r) => cols.forEach((c, L) => { for (let i = 0; i < n * [1, .9, .6, .35][L]; i++) { const a = r() * TAU, m = Math.sqrt(r()) * (1 - L * .13), x = cx + Math.cos(a) * rx * m - L * rx * .06, y = cy + Math.sin(a) * ry * m - L * ry * .17, k = s * (.6 + r() * .7); oval(q, x, y, k, k * .62, c, r() * 3); } });
    const OBJ = {
      pine: [118, (q, v) => { const r = seeded(7 + v * 13), t = lin(q, -4, 0, 4, 0, '#b8794a', '#7a4628', '#3c2114'); shape(q, [[-3.6, 0], [-2.2, -58], [2.2, -58], [4, 0]], t); q.strokeStyle = '#6a3c22'; q.lineCap = 'round'; [[-26, -72], [-12, -78], [13, -79], [27, -73]].forEach(([x, y]) => { q.lineWidth = 2.4; q.beginPath(); q.moveTo(0, -54); q.quadraticCurveTo(x * .4, -62, x, y); q.stroke(); }); for (let i = 0; i < 26; i++) { q.strokeStyle = 'rgba(40,18,8,.45)'; q.lineWidth = .6; const y = -r() * 56; q.beginPath(); q.moveTo(-3 + r() * 3, y); q.lineTo(r() * 3, y - 3); q.stroke(); } [[-27, -78, 25, 9], [26, -78, 26, 9], [0, -83, 38, 13]].forEach(([x, y, a, b]) => leaves(q, x, y, a, b, 90, ['#17442a', '#2a6e36', '#4c9a40', '#8cc858'], 4, r)); }],
      cypress: [30, (q, v) => { const r = seeded(9 + v * 17); q.fillStyle = '#4a2e1c'; q.fillRect(-1.6, -8, 3.2, 8); ['#0c3020', '#17502e', '#2a7440', '#5aa24e'].forEach((c, L) => { for (let i = 0; i < [190, 150, 100, 50][L]; i++) { const t = r(), w = 11 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .86 + .12)), .75) * (1 - t * .35), x = (r() * 2 - 1) * w * (1 - L * .16) - L * 1.1, y = -5 - t * 91; oval(q, x, y, 1.2, 3 + r() * 2.4, c, x * .025); } }); }],
      bush: [220, (q, v) => { const r = seeded(4 + v * 11); leaves(q, 0, -36, 88, 34, 120, ['#1c5030', '#2f7a3a', '#56a444', '#94cc5c'], 11, r); const c = [['#ff4a9a', '#ffb0dc'], ['#ff6a4a', '#ffd0a0'], ['#c05aff', '#f0c8ff']][v % 3]; for (let i = 0; i < 74; i++) { const a = r() * TAU, m = Math.sqrt(r()), x = Math.cos(a) * 82 * m, y = -40 + Math.sin(a) * 30 * m; for (let k = 0; k < 4; k++) oval(q, x + Math.cos(k * 1.57) * 2.8, y + Math.sin(k * 1.57) * 2.8, 2.8, 2.8, c[k & 1]); oval(q, x, y, 1.4, 1.4, '#fff4a0'); } }],
      house: [186, (q, v) => {
        const r = seeded(23 + v * 7), wall = ['#ffe2b4', '#ffc49a', '#fff0dc'][v % 3], sh = ['#2f7a5a', '#3a6aa8', '#a84a3a'][v % 3]; q.fillStyle = lin(q, -70, 0, 70, 0, lite(wall, .3), wall, dark(wall, .28)); q.fillRect(-70, -72, 140, 72); for (let i = 0; i < 80; i++) { q.fillStyle = r() < .5 ? 'rgba(255,255,255,.14)' : 'rgba(150,90,40,.09)'; q.fillRect(-70 + r() * 130, -72 + r() * 68, 3 + r() * 12, 1 + r() * 3); } q.fillStyle = lin(q, 0, -14, 0, 0, 'rgba(110,80,60,.18)', 'rgba(80,55,45,.6)'); q.fillRect(-70, -13, 140, 13);
        shape(q, [[-84, -70], [-56, -106], [56, -106], [84, -70]], lin(q, 0, -106, 0, -70, '#f08a50', '#c4502e', '#8a3020')); q.save(); q.clip(); for (let y = -105; y < -69; y += 4.6) for (let x = -88; x < 90; x += 6) { q.strokeStyle = 'rgba(90,20,10,.42)'; q.lineWidth = .8; q.beginPath(); q.arc(x + (((y + 105) / 4.6) % 2 ? 3 : 0), y, 3, 0, Math.PI); q.stroke(); q.fillStyle = 'rgba(255,210,150,.17)'; q.fillRect(x - 1, y, 2, 2.6); } q.restore(); q.fillStyle = 'rgba(50,20,20,.34)'; q.fillRect(-70, -70, 140, 5); q.fillStyle = lin(q, 28, 0, 42, 0, '#ffe0c0', '#b07a5a'); q.fillRect(28, -118, 13, 22); q.fillStyle = '#a84430'; q.fillRect(26, -120, 17, 3.6);
        [[-52, -58], [-10, -58], [32, -58], [32, -26]].forEach(([x, y]) => { q.fillStyle = '#fff6e6'; q.fillRect(x - 1.6, y - 1.6, 21, 23); q.fillStyle = lin(q, x, y, x + 18, y + 20, '#bfe4ff', '#4a78a8', '#1f3458'); q.fillRect(x, y, 18, 20); q.fillStyle = '#fff6e6'; q.fillRect(x + 8.3, y, 1.4, 20); q.fillRect(x, y + 9, 18, 1.2); [-9, 19].forEach(o => { q.fillStyle = sh; q.fillRect(x + o, y - 1, 8, 22); q.fillStyle = 'rgba(0,0,0,.28)'; for (let k = 1; k < 8; k++) q.fillRect(x + o + 1, y + k * 2.7 - 1, 6, .9); }); q.fillStyle = '#8a4a2c'; q.fillRect(x - 2, y + 20, 22, 4); for (let k = 0; k < 9; k++) { oval(q, x + k * 2.5 - .6, y + 19 - (k % 2) * 1.5, 1.9, 1.9, k % 3 ? '#ff4a6a' : '#5aaa44'); } });
        q.fillStyle = '#6a3a22'; q.beginPath(); q.roundRect(-46, -36, 19, 36, [9, 9, 0, 0]); q.fill(); q.strokeStyle = '#fff0d8'; q.lineWidth = 2; q.stroke(); oval(q, -31, -17, 1.1, 1.1, '#ffd060'); shape(q, [[-6, -28], [22, -28], [26, -19], [-10, -19]], '#fff6e6'); for (let k = 0; k < 4; k++) shape(q, [[-6 + k * 7, -28], [-2.5 + k * 7, -28], [-5.4 + k * 9, -19], [-10 + k * 9, -19]], sh); q.fillStyle = 'rgba(60,40,40,.5)'; q.fillRect(-6, -19, 28, 19);
      }],
      sign: [116, q => { ['#5a6478', '#a8b2c8'].forEach((c, i) => { q.fillStyle = c; [-40, 36].forEach(x => q.fillRect(x + i, -72, 4 - i * 2.4, 72)); }); q.fillStyle = lin(q, 0, -100, 0, -48, '#3ac070', '#12793c'); q.beginPath(); q.roundRect(-54, -100, 108, 52, 6); q.fill(); q.strokeStyle = '#ffffff'; q.lineWidth = 2; q.beginPath(); q.roundRect(-51, -97, 102, 46, 4.6); q.stroke(); q.fillStyle = '#ffffff'; q.font = `900 22px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('500', -20, -80); q.font = `bold 13px ${FONT}`; q.fillText('RUN', -20, -62); shape(q, [[27, -60], [27, -78], [20, -78], [31, -91], [42, -78], [35, -78], [35, -60]], '#ffffff'); shape(q, [[-54, -94], [-20, -100], [6, -100], [-54, -74]], 'rgba(255,255,255,.17)'); }],
      lamp: [60, q => { q.fillStyle = lin(q, -2, 0, 2, 0, '#8a94b0', '#2c3248'); q.fillRect(-1.3, -94, 2.6, 94); q.fillRect(-3, -8, 6, 8); q.fillRect(-2, -62, 4, 2); q.strokeStyle = '#4a5470'; q.lineWidth = 1.8; q.beginPath(); q.moveTo(0, -92); q.quadraticCurveTo(5, -100, 20, -96); q.stroke(); shape(q, [[15, -97], [26, -97], [28, -92], [13, -92]], '#3a4460'); oval(q, 20.5, -91.6, 11, 7, rad(q, 20.5, -91.6, 11, 'rgba(255,240,170,.95)', 'rgba(255,220,120,.25)', 'rgba(255,220,120,0)')); oval(q, 20.5, -91.8, 6, 1.7, '#fffbe0'); }],
      tower: [70, q => { q.rotate(.075); const w = 17; for (let f = 0; f < 8; f++) { const y = -f * 12, ww = f === 7 ? 12 : w; q.fillStyle = lin(q, -ww, 0, ww, 0, '#ffffff', '#f4e6cc', '#a8947c'); q.fillRect(-ww, y - 12, ww * 2, 12); q.fillStyle = 'rgba(96,72,64,.62)'; for (let c = 0; c < 7; c++) { const x = Math.sin((c - 3) / 3.6 * 1.45) * ww * .92; q.beginPath(); q.ellipse(x, y - 7, 1.7 * Math.cos((c - 3) * .32), 2.7, 0, Math.PI, 0); q.rect(x - 1.7 * Math.cos((c - 3) * .32), y - 7, 3.4 * Math.cos((c - 3) * .32), 6); q.fill(); } q.fillStyle = '#fffaf0'; q.fillRect(-ww - 1.4, y - 12.6, ww * 2 + 2.8, 1.7); } }],
      palm: [106, (q, v) => { const r = seeded(6 + v * 5); q.lineCap = 'round'; for (let i = 0; i < 28; i++) { const t = i / 28, x = Math.sin(t * 1.7) * 6, y = -t * 78; oval(q, x, y, 3.8 - t * 1.4, 2.3, lin(q, x - 3, 0, x + 3, 0, '#c8965a', '#7a4c28', '#44281a')); } const cx = 6, cy = -79; for (let L = 0; L < 3; L++) for (let i = 0; i < 11; i++) { const a = -Math.PI * 1.16 + (i + r() * .5) * Math.PI * 1.32 / 10, l = 34 + r() * 13, ex = cx + Math.cos(a) * l, ey = cy + Math.sin(a) * l * .62 + 13, mx = cx + Math.cos(a) * l * .55, my = cy + Math.sin(a) * l * .8 - 6; for (let k = 2; k < 15; k++) { const t = k / 15, x = (1 - t) * (1 - t) * cx + 2 * t * (1 - t) * mx + t * t * ex, y = (1 - t) * (1 - t) * cy + 2 * t * (1 - t) * my + t * t * ey, s = 9 * Math.sin(t * 2.7 + .35); q.strokeStyle = ['#17502c', '#2f8040', '#74b850'][L]; q.lineWidth = 1.25; q.beginPath(); q.moveTo(x - 1.4, y + s); q.quadraticCurveTo(x, y + s * .3, x, y); q.lineTo(x + 2.4, y + s * .85); q.stroke(); } } for (let i = 0; i < 6; i++) oval(q, cx - 5 + i * 2, cy + 3 + (i % 2) * 2.4, 2, 2, '#e08a2c'); }],
      temple: [300, q => { const st = x => lin(q, x - 8, 0, x + 8, 0, '#fff4cc', '#e8bc78', '#8a5c38'); q.fillStyle = lin(q, 0, -14, 0, 0, '#ffe8b8', '#a87848'); q.fillRect(-140, -6, 280, 6); q.fillRect(-134, -11, 268, 5); for (let i = 0; i < 5; i++) { q.fillStyle = '#7a4c34'; q.fillRect(-104 + i * 48, -76, 13, 65); } for (let i = 0; i < 6; i++) { const x = -119 + i * 47.6; q.fillStyle = st(x); shape(q, [[x - 8.6, -11], [x - 6.8, -72], [x + 6.8, -72], [x + 8.6, -11]], st(x)); q.fillStyle = 'rgba(110,64,34,.26)'; [-4.6, -1.4, 1.8, 5].forEach(o => q.fillRect(x + o, -72, .9, 61)); q.fillStyle = '#ffedc0'; q.fillRect(x - 10.4, -77, 20.8, 5); } q.fillStyle = lin(q, 0, -90, 0, -77, '#ffe8b8', '#c8925a'); q.fillRect(-134, -90, 268, 13); q.fillStyle = 'rgba(110,64,34,.5)'; for (let x = -126; x < 130; x += 12) q.fillRect(x, -87, 5, 8); shape(q, [[-140, -90], [0, -114], [140, -90]], lin(q, -140, 0, 140, 0, '#fff0c8', '#d8a468', '#a06a44')); shape(q, [[-104, -92.6], [0, -109], [104, -92.6]], '#a87048'); }],
      colosseum: [270, q => { const w = 120, pts = [[-w, 0], [-w, -94], [-30, -100], [30, -98], [44, -72], [70, -66], [80, -48], [w, -44], [w, 0]]; shape(q, pts, lin(q, -w, 0, w, 0, '#fff0cc', '#e8b880', '#8a5440')); q.save(); q.clip(); const r = seeded(33); for (let i = 0; i < 220; i++) { q.fillStyle = r() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(120,60,30,.12)'; q.fillRect(-w + r() * 240, -100 + r() * 100, 3 + r() * 9, 1.6); } for (let f = 0; f < 4; f++) { const y = -f * 24; q.fillStyle = '#fff4d8'; q.fillRect(-w, y - 24, w * 2, 2); for (let c = 0; c < 17; c++) { const k = (c - 8) / 8.6, x = Math.sin(k * 1.35) * w, m = Math.max(.32, Math.cos(k * 1.3)); if (f === 3) { q.fillStyle = 'rgba(70,34,24,.7)'; q.fillRect(x - 2.4 * m, y - 15, 4.8 * m, 6); continue; } q.fillStyle = lin(q, 0, y - 19, 0, y, '#4a2420', '#8a4c34'); q.beginPath(); q.ellipse(x, y - 11, 5 * m, 6.4, 0, Math.PI, 0); q.rect(x - 5 * m, y - 11, 10 * m, 11); q.fill(); q.fillStyle = 'rgba(255,240,200,.65)'; q.fillRect(x + 6 * m, y - 22, 1.6 * m, 22); } } q.restore(); q.strokeStyle = 'rgba(255,250,220,.75)'; q.lineWidth = 1; q.beginPath(); pts.slice(1, 8).forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.stroke(); }],
    };
    const TALL = { pine: 5200, cypress: 5200, tower: 6000, palm: 5200, temple: 3200, sign: 1500, lamp: 2400, bush: 700, house: 1900, colosseum: 5200 };
    const obj = (k, v) => memo('o' + k + v, () => sprite(OBJ[k][0], 124, q => OBJ[k][1](q, v), k === 'bush' ? 3 : 5, OBJ[k][0] / 2, 121));
    const tuft = v => memo('tuft' + v, () => sprite(40, 26, q => { const r = seeded(3 + v), c = [['#2f7a30', '#7ac04a'], ['#5a7a2a', '#c4c850'], ['#8a7a2c', '#f0d070']][v % 3]; q.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = (r() - .5) * 26; q.strokeStyle = mix(c[0], c[1], r()); q.lineWidth = 1.2; q.beginPath(); q.moveTo(x, 0); q.quadraticCurveTo(x * 1.1, -8, x * 1.5 + (r() - .5) * 5, -9 - r() * 12); q.stroke(); } if (v < 6) for (let i = 0; i < 5; i++) oval(q, (r() - .5) * 30, -8 - r() * 13, 1.7, 1.7, ['#ff4a4a', '#ffffff', '#ffe04a'][v % 3 === i % 3 ? 0 : 1 + i % 2]); }, 3, 20, 25));
    const drawSprite = (k, sx, sy, sc, clip, idx, a) => {
      const h = TALL[k] * sc * HALF; if (h < 2) return; const s = obj(k, idx % 3), m = h / 100; if (sx + s.w * m < 0 || sx - s.w * m > W) return;
      g.save(); g.beginPath(); g.rect(0, TOPH, W, Math.max(0, clip - TOPH)); g.clip(); if (a < 1) g.globalAlpha = a;
      if (h > 14 && k !== 'lamp') oval(g, sx + h * .1, sy, Math.min(s.w * m * .42, h * .5), h * .028, 'rgba(10,8,40,.34)'); g.translate(sx, sy); g.scale(m, m); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore();
    };

    // --- Auto viste da dietro. kind: 'c500' (la nostra cinquecento), 'hatch', 'van', 'sport' ---
    const carSpr = (color, kind, bin, brake) => memo('car' + color + kind + bin + brake, () => sprite(170, 140, q => {
      const me = kind === 'c500', van = kind === 'van', sport = kind === 'sport', c = me ? '#f6ecc8' : color, l = bin * 1.5, bw = sport ? 56 : 51, path = d => new Path2D(d);
      oval(q, 0, 0, 72, 9, rad(q, 0, 0, 72, 'rgba(4,4,20,.75)', 'rgba(4,4,20,.5)', 'rgba(4,4,20,0)'));
      [-1, 1].forEach(s => { const x = s * (sport ? 47 : 43) + l * .3; q.fillStyle = lin(q, x - 9, 0, x + 9, 0, '#08080e', '#34343f', '#08080e'); q.beginPath(); q.roundRect(x - 9, -24, 18, 25, 5); q.fill(); q.fillStyle = 'rgba(0,0,0,.7)'; [-4.4, 0, 4.4].forEach(o => q.fillRect(x + o - .6, -23, 1.2, 23)); });
      q.fillStyle = '#0c0c16'; q.fillRect(-38, -17, 76, 9); q.save(); q.translate(l * .5, 0); const paint = (y0, y1) => lin(q, 0, y0, 0, y1, lite(c, .55), lite(c, .14), c, dark(c, .22), dark(c, .55));
      if (van) {
        q.fillStyle = paint(-104, -12); q.beginPath(); q.roundRect(-bw, -104, bw * 2, 91, [15, 15, 9, 9]); q.fill(); q.fillStyle = lin(q, -bw, 0, bw, 0, 'rgba(255,255,255,.4)', 'rgba(255,255,255,0)', 'rgba(0,0,20,.3)'); q.fill(); [-44, 3].forEach(x => { q.fillStyle = lin(q, 0, -94, 0, -62, '#d8f0ff', '#5a86b4', '#17223e'); q.beginPath(); q.roundRect(x, -94, 41, 32, 6); q.fill(); q.strokeStyle = '#14182a'; q.lineWidth = 1.6; q.stroke(); shape(q, [[x + 7, -64], [x + 20, -92], [x + 27, -92], [x + 14, -64]], 'rgba(255,255,255,.36)'); }); q.fillStyle = 'rgba(0,0,20,.5)'; q.fillRect(-.7, -100, 1.4, 80); q.fillStyle = '#dfe6f4'; q.fillRect(-7, -55, 4, 11); q.fillRect(3, -55, 4, 11); q.fillStyle = 'rgba(255,255,255,.3)'; q.fillRect(-bw, -58, bw * 2, 1.3);
        q.fillStyle = '#8a96b0'; [-34, 32].forEach(x => q.fillRect(x, -109, 2.4, 6)); q.fillRect(-42, -110, 84, 2); [['#c88a4a', -34, 30, 12], ['#4a8a9a', 0, 26, 9]].forEach(([k, x, w, h]) => { q.fillStyle = lin(q, 0, -110 - h, 0, -110, lite(k, .4), dark(k, .3)); q.beginPath(); q.roundRect(x, -110 - h, w, h, 2); q.fill(); });
      } else {
        const cab = sport ? path('M-43 -46Q-33 -70 -21 -72L21 -72Q33 -70 43 -46Z') : path('M-42 -48Q-40 -84 -22 -89L22 -89Q40 -84 42 -48Z'), win = sport ? path('M-35 -48Q-27 -65 -18 -67L18 -67Q27 -65 35 -48Z') : path('M-33 -52Q-31 -79 -18 -83L18 -83Q31 -79 33 -52Z');
        q.save(); q.translate(l * .55, 0); q.fillStyle = paint(sport ? -74 : -91, -44); q.fill(cab); q.strokeStyle = 'rgba(255,255,255,.5)'; q.lineWidth = .8; q.stroke(cab); q.fillStyle = lin(q, 0, sport ? -68 : -84, 0, -48, '#e4f6ff', '#86b4dc', '#2c4468', '#0e1428'); q.fill(win); q.save(); q.clip(win);
        [-14, 14].forEach((x, i) => { q.fillStyle = '#10121f'; q.beginPath(); q.roundRect(x - 8, -62, 16, 18, 5); q.fill(); oval(q, x, -65 + (sport ? 6 : 0), 5, 6, me && i ? '#5a2c1a' : '#171424'); if (me && i) shape(q, [[x - 6, -61], [x + 6, -61], [x + 9, -48], [x - 9, -48]], '#5a2c1a'); }); shape(q, [[-28, -48], [-10, -86], [-1, -86], [-19, -48]], 'rgba(255,255,255,.36)'); shape(q, [[-12, -48], [6, -86], [9, -86], [-9, -48]], 'rgba(255,255,255,.22)'); q.restore(); q.strokeStyle = me ? '#ffffff' : '#10121e'; q.lineWidth = me ? 1.6 : 1.8; q.stroke(win);
        if (me) { q.fillStyle = lin(q, 0, -92, 0, -86, '#c83a2e', '#7a1a1a'); q.beginPath(); q.roundRect(-19, -91.4, 38, 5.6, 2.6); q.fill(); q.strokeStyle = '#d8deea'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(-29, -93); q.lineTo(29, -93); q.moveTo(-24, -93); q.lineTo(-26, -86); q.moveTo(24, -93); q.lineTo(26, -86); q.stroke(); [['#b06a34', -25, 27, 15], ['#2f8a94', 4, 20, 11]].forEach(([k, x, w, h]) => { q.fillStyle = lin(q, 0, -94 - h, 0, -94, lite(k, .45), k, dark(k, .4)); q.beginPath(); q.roundRect(x, -94 - h, w, h, 2.6); q.fill(); q.fillStyle = '#ffe0a0'; q.fillRect(x + 5, -94 - h, 2, h); q.fillRect(x + w - 7, -94 - h, 2, h); q.fillStyle = '#3a2214'; q.fillRect(x + w / 2 - 3, -95.6 - h, 6, 1.8); }); } q.restore();
        const body = sport ? path(`M-${bw} -18Q-${bw + 3} -42 -${bw - 7} -50L${bw - 7} -50Q${bw + 3} -42 ${bw} -18Q${bw} -11 ${bw - 8} -11L-${bw - 8} -11Q-${bw} -11 -${bw} -18Z`) : path(`M-${bw} -20Q-${bw + 3} -46 -${bw - 9} -53L${bw - 9} -53Q${bw + 3} -46 ${bw} -20Q${bw} -12 ${bw - 9} -12L-${bw - 9} -12Q-${bw} -12 -${bw} -20Z`);
        q.fillStyle = paint(-54, -11); q.fill(body); q.save(); q.clip(body); [-1, 1].forEach(s => oval(q, s * 45, -38, 17, 19, rad(q, s * 45 - 4, -46, 19, 'rgba(255,255,255,.55)', 'rgba(255,255,255,.1)', 'rgba(255,255,255,0)'))); q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(-44, -51.6, 88, 1.8); q.fillStyle = lin(q, 0, -24, 0, -11, 'rgba(0,0,20,0)', 'rgba(0,0,20,.42)'); q.fillRect(-60, -24, 120, 14); q.restore();
        if (me) { q.strokeStyle = 'rgba(100,80,40,.6)'; q.lineWidth = 1; q.beginPath(); q.roundRect(-31, -50, 62, 26, 7); q.stroke(); for (let k = 0; k < 5; k++) { q.fillStyle = '#4a4030'; q.beginPath(); q.roundRect(-24, -47.6 + k * 2.5, 48, 1.4, .7); q.fill(); q.fillStyle = 'rgba(255,255,255,.75)'; q.fillRect(-24, -46.2 + k * 2.5, 48, .5); } ['#1f9a50', '#ffffff', '#d8302a'].forEach((k, j) => { q.fillStyle = k; q.fillRect(33 + j * 2, -51.4, 2, 7); }); }
        else if (sport) { q.fillStyle = lin(q, 0, -64, 0, -56, lite(c, .5), dark(c, .35)); q.beginPath(); q.roundRect(-53, -63, 106, 5.6, 2.6); q.fill(); q.fillStyle = '#14141e'; q.fillRect(-36, -58, 4, 9); q.fillRect(32, -58, 4, 9); q.fillStyle = '#12121c'; q.beginPath(); q.roundRect(-34, -21, 68, 10, 3); q.fill(); q.fillStyle = 'rgba(255,255,255,.2)'; for (let k = -28; k < 30; k += 8) q.fillRect(k, -20, 1.4, 8); }
        else { q.strokeStyle = 'rgba(0,0,20,.35)'; q.lineWidth = 1; q.beginPath(); q.roundRect(-33, -49, 66, 27, 5); q.stroke(); oval(q, 0, -45, 3, 3, '#e8eefa'); }
      }
      // Fanali, paraurti, targa, scarichi
      const ly = van ? -52 : sport ? -43 : -45, lh = van ? 26 : sport ? 9 : 21, lw = sport ? 22 : 11, lx = sport ? 37 : 42; [-1, 1].forEach(s => { const x = s * lx; if (brake) oval(q, x, ly + lh / 2, 27, 25, rad(q, x, ly + lh / 2, 27, 'rgba(255,70,50,.95)', 'rgba(255,30,20,.36)', 'rgba(255,30,20,0)')); q.fillStyle = lin(q, 0, ly, 0, ly + lh, '#ffffff', '#8a94ac'); q.beginPath(); q.roundRect(x - lw / 2 - 1.4, ly - 1.4, lw + 2.8, lh + 2.8, 5); q.fill(); q.fillStyle = brake ? lin(q, 0, ly, 0, ly + lh, '#ffe0d0', '#ff3a2a', '#ff1a1a') : lin(q, 0, ly, 0, ly + lh, '#ff7a5a', '#c8141c', '#6a0410'); q.beginPath(); q.roundRect(x - lw / 2, ly, lw, lh, 4); q.fill(); if (!sport) { q.fillStyle = '#ffb03a'; q.beginPath(); q.roundRect(x - lw / 2 + 1, ly + 1, lw - 2, lh * .28, 2.4); q.fill(); } q.fillStyle = 'rgba(255,255,255,.75)'; q.fillRect(x - lw / 2 + 1.6, ly + 2, 1.6, lh - 5); });
      if (!sport) { q.fillStyle = lin(q, 0, -23, 0, -13, '#ffffff', '#c8d0e0', '#5c667e', '#aab4c8'); q.beginPath(); q.roundRect(-bw - 1, -23, bw * 2 + 2, 9.6, 4.6); q.fill(); if (me) [-30, 30].forEach(x => { q.fillStyle = lin(q, x - 4, 0, x + 4, 0, '#ffffff', '#7a849c'); q.beginPath(); q.roundRect(x - 3.6, -27, 7.2, 16, 3.4); q.fill(); }); }
      const py = me ? -36 : van ? -37 : -36; q.fillStyle = '#fbfbf6'; q.beginPath(); q.roundRect(-16, py, 32, 12, 2); q.fill(); q.strokeStyle = '#2a2e40'; q.lineWidth = .8; q.stroke(); q.fillStyle = '#1f4fb0'; q.fillRect(-15.6, py + .4, 4, 11.2); q.fillStyle = '#14141c'; q.font = `bold 9.5px ${FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(me ? '500' : String(parseInt(color.slice(1), 16) % 900 + 100), 2, py + 6.4);
      (sport ? [-26, -17, 17, 26] : me ? [22, 30] : [30]).forEach(x => { oval(q, x, -10.4, 4.2, 3.4, '#c8d0de'); oval(q, x, -10.4, 2.9, 2.2, '#0a0a12'); }); q.restore();
    }, 4, 85, 128));
    const drawCarRear = (x, y, w, color, kind, tilt, fx = {}) => {
      const s = carSpr(color, kind, Math.round(clamp(tilt || 0, -1.2, 1.2) * 5), fx.brake ? 1 : 0), k = w / 100, l = (tilt || 0) * 3; g.save(); g.translate(x, y); g.scale(k, k); g.rotate((tilt || 0) * .018); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h);
      if (fx.brake) [-42, 42].forEach(o => halo(o + l, -35, 34, '#ff2a1a', .7));
      if (fx.flame) { g.globalCompositeOperation = 'lighter'; [22, 30].forEach((o, i) => { const f = 24 + Math.sin(tm * 70 + i * 2) * 7 + Math.sin(tm * 43) * 4; [['#2a6aff', 6, 1.15, .6], ['#ff8a2a', 4.4, .9, .9], ['#ffffff', 2.2, .5, 1]].forEach(([c, r, m, a]) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(o + l - r, -11); g.quadraticCurveTo(o + l - r * .4, -11 + f * m * .6, o + l + Math.sin(tm * 50) * 2, -11 + f * m); g.quadraticCurveTo(o + l + r * .4, -11 + f * m * .6, o + l + r, -11); g.fill(); }); }); g.globalAlpha = 1; halo(26 + l, -2, 40, '#ff8a2a', .9); } g.restore();
    };

    const renderSegment = (seg, n) => {
      const a = seg.p1.screen, b = seg.p2.screen, x1 = a.x, y1 = a.y + 1, w1 = a.w, x2 = b.x, y2 = b.y, w2 = b.w, st = seg.stage, S = STAGES[st], L = LOOK[st], l = seg.light, f = Math.min(20, Math.round(20 * Math.pow(n / DRAW, 1.35))), F = c => fog(c, st, f), id = seg.index, h = y1 - y2;
      g.fillStyle = F(l ? L.g1 : L.g2); g.fillRect(0, y2, W, h - 1);
      const band = (o1, o2, c) => poly(x1 + w1 * o1, y1, x1 + w1 * o2, y1, x2 + w2 * o2, y2, x2 + w2 * o1, y2, c);
      { const c = F(l ? L.soil : dark(L.soil, .07)); band(-1.36, -1.1, c); band(1.1, 1.36, c); }
      if (S.sea) {
        const e1 = x1 - w1 * 1.24, e2 = x2 - w2 * 1.24; poly(-2, y1, -2, y2, e2, y2, e1, y1, F(id % 8 < 4 ? L.sea[0] : L.sea[1]));
        if (h > 1.4) { const ph = tm * 1.4 + id * .7; g.fillStyle = rgba(L.sun[2], .3 + .25 * Math.sin(ph * 2)); for (let k = 0; k < 3; k++) { const u = ((id * 37 + k * 53) % 100) / 100, w = w1 * (.05 + .1 * (.5 + .5 * Math.sin(ph + k * 2))); g.fillRect(e1 - w1 * (.15 + u * 3.4), y1 - h * (.3 + .2 * k), w, Math.max(.6, h * .16)); } const fo = w1 * (.05 + .03 * Math.sin(ph * 1.5)); poly(e1 - fo, y1, e1, y1, e2, y2, e2 - fo * w2 / w1, y2, 'rgba(255,255,255,.72)'); }
        const r1 = w1 * .17, r2 = w2 * .17, p1 = x1 - w1 * 1.15, p2 = x2 - w2 * 1.15; poly(p1, y1 - r1 * .42, p1, y1 - r1, p2, y2 - r2, p2, y2 - r2 * .42, F('#c4ccde')); poly(p1, y1 - r1 * .64, p1, y1 - r1 * .78, p2, y2 - r2 * .78, p2, y2 - r2 * .64, F('#7c88a8')); poly(p1, y1 - r1, p1 - w1 * .035, y1 - r1 * 1.03, p2 - w2 * .035, y2 - r2 * 1.03, p2, y2 - r2, '#ffffff'); if (id % 3 === 0) { g.fillStyle = F('#5a6480'); g.fillRect(p1 - w1 * .03, y1 - r1, Math.max(.7, w1 * .035), r1); } if (id % 6 === 0 && w1 > 30) halo(p1, y1 - r1 * .72, w1 * .06, '#ff5a3a', .9);
      }
      if (S.wall) {
        const a1 = x1 + w1 * 1.2, a2 = x2 + w2 * 1.2, t1 = w1 * .27, t2 = w2 * .27, tone = F(['#d8b484', '#c8a274', '#e0c096', '#bc9468'][(id * 7) % 4]); poly(a1, y1, a1, y1 - t1, a2, y2 - t2, a2, y2, tone);
        if (n < 40) { const j = .3 + (id % 3) * .16; poly(a1, y1 - t1 * j, a1, y1 - t1 * (j + .05), a2, y2 - t2 * (j + .05), a2, y2 - t2 * j, 'rgba(80,48,28,.42)'); g.strokeStyle = 'rgba(80,48,28,.38)'; g.lineWidth = Math.max(.5, w1 * .008); g.beginPath(); g.moveTo(a1, y1); g.lineTo(a1, y1 - t1 * j); g.stroke(); } poly(a1, y1 - t1, x1 + w1 * 1.4, y1 - t1, x2 + w2 * 1.4, y2 - t2, a2, y2 - t2, F('#fff0cc')); poly(a1 - w1 * .06, y1, a1, y1, a2, y2, a2 - w2 * .06, y2, 'rgba(30,14,30,.28)');
      }
      const kerb = F(l ? '#ffffff' : '#d8262e'); band(-1.16, -1, kerb); band(1, 1.16, kerb); if (n < 36) { band(-1.02, -1, 'rgba(0,0,20,.3)'); band(1.12, 1.16, 'rgba(0,0,20,.22)'); band(-1.16, -1.13, 'rgba(255,255,255,.5)'); }
      band(-1, 1, F(l ? L.road[0] : L.road[1]));
      if (n < 44) for (let o = -.67; o < 1; o += .67) { band(o - .2, o - .1, 'rgba(8,8,28,.13)'); band(o + .1, o + .2, 'rgba(8,8,28,.13)'); }
      if (n < 34 && h > 1) for (let k = 0; k < 7; k++) { const u = ((id * 73 + k * 131) % 197) / 98.5 - 1; g.fillStyle = k % 2 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,16,.2)'; g.fillRect(x1 + w1 * u * .96, y1 - h * ((id * 17 + k * 29) % 90) / 100, Math.max(1, w1 * .012), Math.max(.8, w1 * .006)); }
      const line = F('#fffbe8'); band(-.96, -.925, line); band(.925, .96, line); if (id % 6 < 3) { band(-.35, -.317, line); band(.317, .35, line); } if (id % 6 === 4 && w1 > 26) [-.333, .333].forEach(o => halo(x1 + w1 * o, y1, w1 * .035, '#ffd060', .8));
    };

    const dial = () => {
      const x = 42, y = H - 40, R = 33, v = clamp(speed / MAXS, 0, 1.3), a0 = Math.PI * .78, sp = Math.PI * 1.44; halo(x, y, 52, turbo > 0 ? '#ff7a2a' : '#3a8cff', .5); oval(g, x, y, R + 3, R + 3, lin(g, 0, y - R, 0, y + R, '#ffffff', '#7a88a8', '#2a3048')); oval(g, x, y, R, R, rad(g, x, y - 8, R * 1.3, '#26305c', '#0c1030', '#05061a')); g.lineCap = 'butt';
      for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + sp * t, big = i % 4 === 0; g.strokeStyle = t <= v / 1.3 ? (t < .5 ? '#5af0a0' : t < .77 ? '#ffe04a' : '#ff4a3a') : 'rgba(255,255,255,.28)'; g.lineWidth = big ? 2.4 : 1.5; g.beginPath(); g.moveTo(x + Math.cos(a) * (R - 3), y + Math.sin(a) * (R - 3)); g.lineTo(x + Math.cos(a) * (R - (big ? 9 : 7)), y + Math.sin(a) * (R - (big ? 9 : 7))); g.stroke(); }
      const a = a0 + sp * v / 1.3 + (speed ? Math.sin(tm * 40) * .012 : 0); g.save(); g.translate(x, y); g.rotate(a); shape(g, [[-6, -1.8], [R - 8, 0], [-6, 1.8]], '#ff3a2a'); g.restore(); oval(g, x, y, 4, 4, '#dfe6f4'); text(String(Math.round(speed / MAXS * 180)), x, y + 8, 15, 'center', turbo > 0 ? '#ff9a4a' : '#ffffff'); text('km/h', x, y + 23, 7, 'center', '#a8b8e0');
    };
    const chip = (x, y, w, h, on, c = '#ffe14a') => { g.fillStyle = on ? lin(g, 0, y, 0, y + h, lite(c, .6), c, dark(c, .15)) : lin(g, 0, y, 0, y + h, 'rgba(40,50,110,.85)', 'rgba(8,10,40,.88)'); g.beginPath(); g.roundRect(x, y, w, h, 7); g.fill(); g.strokeStyle = on ? '#ffffff' : 'rgba(150,180,255,.6)'; g.lineWidth = 1.2; g.stroke(); };

    const render = () => {
      const L = look(); g.fillStyle = '#12123a'; g.fillRect(0, 0, W, H);
      g.save(); if (shake > 0) g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
      drawSky(tm); g.fillStyle = L.g1; g.fillRect(0, CY + 2, W, H - CY);
      if (!segments.length) { if (state === 'title') buildTrack(); else { g.restore(); return; } }
      const base = findSeg(position), bPct = (position % SEGL) / SEGL, pSeg = findSeg(position + PLAYERZ), pPct = ((position + PLAYERZ) % SEGL) / SEGL;
      const playerY = pSeg.p1.world.y + (pSeg.p2.world.y - pSeg.p1.world.y) * pPct;
      let maxy = H, x = 0, dx = -(base.curve * bPct);
      for (let n = 0; n < DRAW; n++) {
        const seg = segments[(base.index + n) % segments.length], looped = seg.index < base.index; seg.clip = maxy;
        project(seg.p1, playerX * ROADW - x, playerY + CAMH, position - (looped ? trackLength : 0));
        project(seg.p2, playerX * ROADW - x - dx, playerY + CAMH, position - (looped ? trackLength : 0));
        x += dx; dx += seg.curve;
        if (seg.p1.camera.z <= CAMD || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
        renderSegment(seg, n); maxy = seg.p2.screen.y;
      }
      // Velo d'aria calda sull'orizzonte, dietro ad alberi e auto
      g.fillStyle = lin(g, 0, CY - 14, 0, CY + 46, rgba(L.haze, 0), rgba(L.haze, .5), rgba(L.haze, 0)); g.fillRect(0, CY - 14, W, 60);
      for (let n = DRAW - 1; n > 0; n--) {
        const seg = segments[(base.index + n) % segments.length], fade = clamp((DRAW - n) / 22, 0, 1), P = seg.p1.screen;
        if (n < 46 && P.w > 20 && P.y <= seg.clip + 2) { const sea = STAGES[seg.stage].sea, dry = seg.stage === 1 ? 1 : seg.stage === 4 ? 2 : 0; for (let k = 0; k < 2; k++) { const u = ((seg.index * 61 + k * 47) % 100) / 100, sd = sea || (seg.index + k) % 2 ? 1 : -1, tx = P.x + P.w * sd * (1.55 + u * 2.4); if (tx > -30 && tx < W + 30) put(tuft(dry + 3 * ((seg.index + k) % 4)), tx, P.y, 0, P.w * .0052); } }
        for (const sp of seg.sprites) drawSprite(sp.k, P.x + P.scale * sp.off * ROADW * HALF, P.y, P.scale, seg.clip, seg.index, fade);
        for (const car of seg.cars) {
          const pc = (car.z % SEGL) / SEGL, b = seg.p2.screen, sc = P.scale + (b.scale - P.scale) * pc, cx = P.x + (b.x - P.x) * pc + sc * car.offset * ROADW * HALF, cy = P.y + (b.y - P.y) * pc, wpx = sc * ROADW * 0.62 * HALF; if (wpx < 2) continue;
          g.save(); g.beginPath(); g.rect(0, TOPH, W, Math.max(0, seg.clip - TOPH)); g.clip(); if (fade < 1) g.globalAlpha = fade; drawCarRear(cx, cy, wpx, car.color, car.kind, 0, { brake: car.speed < speed * 0.8 }); g.restore();
        }
      }
      if (state !== 'title') {
        const bounce = Math.sin(tm * 30) * (speed / MAXS) * 1.2 + (playerX < -1 || playerX > 1 ? Math.sin(tm * 60) * 2 : 0);
        drawCarRear(W / 2 + vx * 6, H * 0.915 + bounce, W * 0.4, '#efe6c8', 'c500', steer * 0.9 + vx * 0.2, { brake: braking, flame: turbo > 0 });
      }
      smoke.forEach(p => put(puffSpr(p.c[5] === '1' ? '#c8a468' : '#f0f0f8'), p.x, p.y, 0, .4 + (.6 - p.t) * 2.4, clamp(p.t * 1.5, 0, .8)));
      // Luce del sole nell'obiettivo
      { const sx = W * L.sun[0] - skyOff * 18, sy = CY - (CY - TOPH) * L.sun[1]; halo(sx, sy, 110, L.sun[3], .16); [[.45, 13, .22], [.8, 26, .13], [1.15, 9, .26], [1.5, 38, .1]].forEach(([t, r, a], i) => halo(sx + (W / 2 - sx) * t * 1.3, sy + (H * .5 - sy) * t, r, ['#ffd08a', '#8affd0', '#ff8ac0', '#8ab8ff'][i], a)); }
      if (state === 'play' && speed > MAXS * 0.55) { const k2 = (speed / MAXS - 0.5) * (turbo > 0 ? 3 : 1); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const an = i * 2.399, t2 = (tm * (1.6 + (i % 4) * .3) + i * .37) % 1, r0 = 80 + t2 * W * .9, r1 = r0 + 16 + 60 * t2, cx = W / 2, cy = CY + 20; g.strokeStyle = turbo > 0 ? '#ffc880' : '#ffffff'; g.globalAlpha = clamp(.3 * k2 * t2, 0, .6); g.lineWidth = .8 + t2 * 1.6; g.beginPath(); g.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); g.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); g.stroke(); } g.restore(); }
      { const v = g.createRadialGradient(W / 2, H * .55, H * .36, W / 2, H * .55, H * .8); v.addColorStop(0, 'rgba(10,8,30,0)'); v.addColorStop(1, turbo > 0 ? `rgba(190,60,10,${.42 + .1 * Math.sin(tm * 30)})` : 'rgba(10,8,30,.4)'); g.fillStyle = v; g.fillRect(0, TOPH, W, H - TOPH); }
      g.restore();
      // Cruscotto
      g.fillStyle = lin(g, 0, 0, 0, TOPH, '#2a2a78', '#14123e', '#0a0826'); g.fillRect(0, 0, W, TOPH); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, W, TOPH * .4); g.fillStyle = lin(g, 0, 0, W, 0, '#1f9a50', '#1f9a50', '#ffffff', '#ffffff', '#d8302a', '#d8302a'); g.fillRect(0, TOPH - 2, W, 2);
      text('SCORE', 8, 4, 9, 'left', '#8ad8ff'); text(String(score).padStart(7, '0'), 8, 16, 14);
      text('TIME', 118, 3, 9, 'center', '#8ad8ff'); chip(97, 14, 42, 23, false); if (time < 10 && state === 'play') halo(118, 25, 34, '#ff2a2a', .6 + .4 * Math.sin(tm * 10)); text(String(Math.ceil(time)), 118, 17, 18, 'center', time < 10 ? '#ff6a5a' : '#ffe14a');
      text('500', 160, 6, 20, 'left', '#ffffff'); text('RUN', 198, 6, 20, 'left', '#ff7aa8'); g.fillStyle = 'rgba(255,255,255,.65)'; text('♪ ' + RADIO[radio].name, 160, 28, 9, 'left', '#c4d0ff');
      text('STAGE ' + stageCount, W - 8, 4, 10, 'right', '#8ad8ff'); text(STAGES[stageIdx].name, W - 8, 15, 11, 'right', '#ffffff');
      const prog = (position % trackLength) / trackLength; g.fillStyle = 'rgba(4,4,24,.85)'; g.beginPath(); g.roundRect(W - 100, 30, 92, 7, 3.5); g.fill(); g.fillStyle = lin(g, W - 100, 0, W - 8, 0, '#3af0a0', '#ffe04a', '#ff4a3a'); g.beginPath(); g.roundRect(W - 99, 31, Math.max(5, 90 * prog), 5, 2.5); g.fill(); oval(g, W - 99 + 90 * prog, 33.5, 3.6, 3.6, '#ffffff');
      if (state !== 'title') {
        dial();
        if (state === 'play') {
          for (const b of BTN()) { const on = (b.k === 'brake' && braking) || (b.k === 'turbo' && turbo > 0), rdy = b.k !== 'turbo' || turboCd <= 0; if (on || (rdy && b.k === 'turbo')) halo(b.x, b.y, b.r * 1.7, b.c, on ? .9 : .3 + .15 * Math.sin(tm * 5)); oval(g, b.x, b.y, b.r, b.r, on ? rad(g, b.x, b.y - 8, b.r * 1.2, lite(b.c, .6), b.c, dark(b.c, .3)) : rad(g, b.x, b.y - 10, b.r * 1.3, 'rgba(60,70,130,.72)', 'rgba(8,10,40,.72)')); g.strokeStyle = b.c; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(b.x, b.y - b.r * .5, b.r * .66, b.r * .3, 0, 0, TAU); g.fill();
            if (b.k === 'turbo') { g.strokeStyle = rdy ? '#fff2a8' : 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, b.r - 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.min(1, turboCd / 8))); g.stroke(); } text(b.label, b.x, b.y - 5, 10, 'center', '#ffffff'); }
          if (steerT) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(steerT.ox, H * 0.78, 34, 0, TAU); g.stroke(); const kx = clamp(steerT.x, steerT.ox - 40, steerT.ox + 40); halo(kx, H * .78, 30, '#ffe14a', .5); oval(g, kx, H * .78, 15, 15, rad(g, kx - 4, H * .78 - 5, 20, '#ffffff', '#ffe14a', '#c88a10')); }
          else if (speed < MAXS * 0.6) text('TIENI IL DITO E TRASCINA PER STERZARE', W / 2, H * 0.61, 10, 'center', '#ffffff');
        }
        if (countdown > 0) { const u = countdown > .4 ? (countdown - .4) % 1 : 1, s = countdown > .4 ? String(Math.ceil(countdown - .4)) : 'VIA!'; halo(W / 2, H * .34, 100, '#ff8a2a', .6); g.save(); g.translate(W / 2, H * .34); const z = 1 + u * .5; g.scale(z, z); text(s, 0, -28, 54, 'center', lin(g, 0, -28, 0, 26, '#ffffff', '#ffe14a', '#ff7a2a')); g.restore(); }
        if (flashT > 0) { g.globalAlpha = Math.min(1, flashT * 2); g.fillStyle = lin(g, 0, 0, W, 0, 'rgba(8,10,40,0)', 'rgba(8,10,40,.78)', 'rgba(8,10,40,.78)', 'rgba(8,10,40,0)'); g.fillRect(0, H * .22 - 8, W, 32); fitText(flashMsg, H * .22, 15, '#ffe99a'); g.globalAlpha = 1; }
        { const pSegF = findSeg(position + PLAYERZ), inM = pSegF.index - (Math.floor(pSegF.index / S_LEN) % NST) * S_LEN, cm = Math.floor(pSegF.index / S_LEN) % NST;
          if (inM > S_LEN - 330 && state === 'play') { const ch = CHOICES[cm]; for (let i = 0; i < 2; i++) { const bx = i ? W - 122 : 10, on = choice === i; if (on) halo(bx + 56, TOPH + 22, 70, '#ffe14a', .5); chip(bx, TOPH + 8, 112, 28, on); text((i ? STAGES[ch[i]].name + ' >' : '< ' + STAGES[ch[i]].name), bx + 56, TOPH + 16, 12, 'center', '#ffffff'); } } }
        if (time < 10 && time > 0 && state === 'play') text('TEMPO!', W / 2, H * 0.12 + 30, 16, 'center', '#ff6a5a');
      }
      if (state === 'title') {
        const T = H * .14; drawCarRear(W / 2, H * .9 + Math.sin(tm * 14) * .6, W * .5, '#efe6c8', 'c500', Math.sin(tm * .8) * .3, {});
        logo('500', W / 2 - 62, T - 6, 60, ['#ffffff', '#fff0b0', '#ffb02e', '#e0502a'], '#c8281e'); logo('RUN', W / 2 + 62, T - 6, 60, ['#ffffff', '#ffd0e4', '#ff5a9a', '#a81a6a'], '#7a1458'); ['#1f9a50', '#ffffff', '#d8302a'].forEach((c, i) => { g.fillStyle = lin(g, 0, T + 62, 0, T + 68, lite(c, .4), c); g.fillRect(W / 2 - 126 + i * 84, T + 62, 84, 6); });
        if (((performance.now() / 500) | 0) % 2 === 0) text('TOCCA PER INIZIARE', W / 2, T + 82, 17, 'center', '#ffe14a');
        text('RECORD ' + hi, W / 2, T + 111, 13, 'center');
        for (let i = 0; i < 3; i++) { const bx = W / 2 - 120 + i * 82, by = T + 136, on = radio === i; if (on) halo(bx + 38, by + 15, 56, '#ffe14a', .5); chip(bx, by, 76, 30, on); text('RADIO', bx + 38, by + 4, 8, 'center', on ? '#ffffff' : '#8ad8ff'); text(RADIO[i].name, bx + 38, by + 15, 11, 'center', '#ffffff'); }
        text('SCEGLI LA RADIO · TOCCA FUORI PER PARTIRE', W / 2, T + 176, 10, 'center', '#ffffff');
      }
      if (state === 'pause') banner(['PAUSA', 'START']);
      if (state === 'over') banner(['TEMPO SCADUTO', 'PUNTI ' + score, 'SORPASSI ' + overtakes, 'TOCCA']);
    };

    buildTrack();
    return {
      onPress: act, onPointer,
      onResize(w,h) { W=w;H=h;CY=Math.round(H*.4);HALF=W/2;steerT=brakeBtn=turboBtn=null; },
      onHide() { if (state === 'play') state = 'pause'; steerT = brakeBtn = turboBtn = null; },
      update, render,
      debug: { newGame, get state() { return state; }, get speed() { return speed; }, get position() { return position; }, get time() { return time; }, set time(v) { time = v; }, set position(v) { position = v; }, get score() { return score; }, get stage() { return stageIdx; }, get playerX() { return playerX; }, get cars() { return cars; }, get segs() { return segments.length; } },
    };
  },
});
