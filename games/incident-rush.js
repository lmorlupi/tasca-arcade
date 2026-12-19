registerGame({
  id: 'incident-rush',
  title: 'INCIDENT RUSH',
  author: 'Tasca Arcade',
  license: 'MIT',
  color: '#2fb59a',
  blurb: 'Risolvi i ticket prima che sfondino lo SLA, disinnesca gli storm colpendo la causa radice, arricchisci la knowledge base e potenzia il servizio con self-service, automazioni e AI.',
  inputs: ['CROCE + A/B', 'KNOWLEDGE', 'TRASCINA'],
  size: [360, 640],
  bg: '#0a1a1c',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    const W = cv.width, H = cv.height;
    const AG_Y = H - 70, SLA_Y = H - 122, PORTAL_Y = 60, SPAWN_Y = 82;
    const CATS = [
      { n: 'VPN', c: '#4fd8ff' }, { n: 'EMAIL', c: '#ffb02e' }, { n: 'PASSWORD', c: '#c06bff' },
      { n: 'STAMPANTE', c: '#7dffb0' }, { n: 'RETE', c: '#ff6a8a' },
    ];
    const UPG = [
      { id: 'va', name: 'VIRTUAL AGENT', desc: 'Risolve in chat prima che nasca il ticket: +10% di deflection', max: 3 },
      { id: 'ai', name: 'AI SEARCH', desc: 'Trova e propone gli articoli giusti: più knowledge dai ticket risolti', max: 3 },
      { id: 'aiops', name: 'AIOPS CORRELATION', desc: 'Raggruppa gli alert simili: servono più ticket per scatenare uno storm', max: 2 },
      { id: 'na', name: 'NOW ASSIST', desc: 'Riassunti e risposte generate: risolvi il 20% più in fretta', max: 3 },
      { id: 'flow', name: 'WORKFLOW AUTOMATION', desc: 'Un bot risolve in automatico una corsia: più ticket, stesso personale', max: 4 },
      { id: 'ws', name: 'AGENT WORKSPACE', desc: 'Contesto unico per l’agente: +1 scudo SLA', max: 3 },
    ];
    let hi = api.store.get('hi', 0);
    let state = 'title', score = 0, sla = 5, slaMax = 5, wave = 1, time = 0, bannerT = 0, bannerTxt = '';
    let agent, bolts, inc, crates, rings, up, kb, storm, hot, spawnedN, quota, handled, spawnT, st, tot, fireT, warT, warCD, sel, choices, sumT, target, touchFire, major, minionT, botT, checkT, extra;
    const stars = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.4 + .3 }));
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const ring = (x, y, color, r1 = 40, life = .45, w = 3) => rings.push({ x, y, color, r1, life, t: 0, w });
    const stormTh = () => 4 + up.aiops;
    const deflectP = (cat) => Math.min(.8, kb[cat] * .13 + up.va * .1);
    const addPts = (n, x, y) => { score += n; if (x !== undefined) api.fx.text(x, y, '+' + n, { color: '#ffe27a', size: 13 }); if (score > hi) { hi = score; api.store.set('hi', hi); } if (score >= extra + 4000) { extra += 4000; if (sla < slaMax) { sla++; api.fx.text(W / 2, H / 2, 'SLA RIPRISTINATO', { color: '#7dffb0', size: 15 }); } } };
    const isMajorWave = () => wave % 4 === 0;

    const startWave = () => {
      inc = []; bolts = []; crates = []; major = null; storm = CATS.map(() => false); hot = Math.floor(Math.random() * CATS.length);
      st = { sp: 0, def: 0, man: 0, bot: 0, breach: 0 }; spawnedN = 0; handled = 0; spawnT = 1; minionT = 3; sumT = 0;
      quota = isMajorWave() ? 1 : 12 + wave * 4;
      bannerTxt = isMajorWave() ? 'MAJOR INCIDENT' : 'ONDATA ' + wave; bannerT = 1.8; state = 'play';
    };
    const newGame = () => {
      score = 0; slaMax = 5; sla = 5; wave = 1; time = 0; extra = 0; api.fx.clear();
      up = { va: 0, ai: 0, aiops: 0, na: 0, flow: 0, ws: 0 }; kb = [0, 0, 0, 0, 0]; tot = { sp: 0, def: 0 };
      agent = { x: W / 2, inv: 0 }; rings = []; fireT = 0; warT = 0; warCD = 0; botT = []; target = null; touchFire = false; checkT = 0;
      startWave();
    };
    const makeInc = (cat, o = {}) => {
      const pri = o.pri || (wave >= 5 && Math.random() < .12 ? 1 : wave >= 3 && Math.random() < .25 ? 2 : Math.random() < .35 ? 3 : 4);
      const hp = pri === 1 ? 3 : pri === 2 ? 2 : 1;
      return { x: 26 + Math.random() * (W - 52), y: SPAWN_Y, cat, pri, hp, max: hp, vy: 24 + wave * 2.2 + (5 - pri) * 2, ph: Math.random() * 6, ...o };
    };
    const spawnOne = (cat, counted = true) => {
      if (counted) { st.sp++; tot.sp++; spawnedN++; }
      if (counted && Math.random() < deflectP(cat)) {
        const x = 30 + Math.random() * (W - 60);
        st.def++; tot.def++; handled++; addPts(20); api.fx.text(x, PORTAL_Y + 14, 'DEFLETTO', { color: CATS[cat].c, size: 11 }); ring(x, PORTAL_Y, CATS[cat].c, 30, .35, 2); api.beep(900, .05, 'triangle', .06);
        return;
      }
      const i = makeInc(cat, counted ? {} : { minion: true }); inc.push(i);
    };
    const pickCat = () => { const w = CATS.map((_, c) => (c === hot ? 3 : 1) + (kb[c] === 0 ? .6 : 0)); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let c = 0; c < w.length; c++) { r -= w[c]; if (r <= 0) return c; } return 0; };

    const killInc = (i, byBot) => {
      if (i.dead) return; i.dead = true;
      const c = CATS[i.cat].c, pts = (5 - i.pri) * 40;
      api.fx.burst(i.x, i.y, { n: 12, color: c, speed: 140, life: .45, size: 2.5, glow: true }); ring(i.x, i.y, c, 30, .3, 2.5); api.beep(300, .07, 'square', .08);
      if (!i.minion && !i.major) { handled++; byBot ? st.bot++ : st.man++; }
      addPts(pts, i.x, i.y - 10);
      if (!i.major && Math.random() < .22 + up.ai * .12) crates.push({ x: i.x, y: i.y, cat: i.cat, t: 0 });
      if (i.root) {
        const mates = inc.filter(o => !o.dead && o !== i && o.cat === i.cat && o.storm);
        mates.forEach(o => { o.dead = true; if (!o.minion) { handled++; st.man++; } api.fx.burst(o.x, o.y, { n: 10, color: c, speed: 130, life: .4, size: 2, glow: true }); });
        addPts(mates.length * 60, i.x, i.y - 28); storm[i.cat] = false;
        kb[i.cat] = Math.min(3, kb[i.cat] + 1); api.fx.text(W / 2, H * .4, 'PROBLEM RISOLTO · KB ' + CATS[i.cat].n + ' +1', { color: '#7dffb0', size: 14 }); api.fx.shake(6, .3); api.fx.flash(c, .2, .35); api.haptic(30);
      }
    };
    const hitCheck = (b) => {
      for (const i of inc) {
        if (i.dead) continue;
        const hw = i.major ? 42 : 19, hh = i.major ? 30 : 16;
        if (Math.abs(b.x - i.x) < hw && Math.abs(b.y - i.y) < hh) {
          b.dead = true; i.hp--; api.fx.burst(b.x, b.y, { n: 4, color: '#ffffff', speed: 80, life: .2, size: 2 });
          if (i.hp <= 0) {
            if (i.major) {
              i.dead = true; addPts(1500 + wave * 150, i.x, i.y); api.fx.burst(i.x, i.y, { n: 70, color: '#ffd27a', speed: 280, life: 1, size: 4, glow: true }); ring(i.x, i.y, '#ffd27a', 180, .8, 6); api.fx.shake(12, .6); api.fx.flash('#ffffff', .3, .5);
              inc.forEach(o => { if (!o.dead) { o.dead = true; api.fx.burst(o.x, o.y, { n: 8, color: CATS[o.cat].c, speed: 100, life: .35, size: 2 }); } }); handled = quota; major = null;
              kb = kb.map(k => Math.min(3, k + 1)); api.fx.text(W / 2, H * .4, 'ROOT CAUSE: KB +1 OVUNQUE', { color: '#7dffb0', size: 13 });
            } else killInc(i, b.bot);
          } else api.beep(200, .05, 'square', .08);
          return;
        }
      }
    };

    const update = (dt) => {
      time += dt;
      stars.forEach(s => { s.y += s.s * 10 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
      if (state === 'summary') { sumT -= dt; if (sumT <= 0) { state = 'upgrade'; sel = 0; const avail = UPG.filter(u => up[u.id] < u.max); const pool = avail.slice().sort(() => Math.random() - .5); choices = pool.slice(0, 3); if (wave === 1) { const f = avail.find(u => u.id === 'flow'); if (f) choices = [f, ...pool.filter(u => u.id !== 'flow').slice(0, 2)]; } if (!choices.length) { wave++; startWave(); } } return; }
      if (state !== 'play') return;
      bannerT = Math.max(0, bannerT - dt); rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < r.life);
      warT = Math.max(0, warT - dt); warCD = Math.max(0, warCD - dt); agent.inv = Math.max(0, agent.inv - dt);
      const slow = warT > 0 ? .35 : 1;
      // agente
      const mx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      if (target) agent.x += Math.max(-300 * dt, Math.min(300 * dt, target.x - agent.x));
      agent.x += mx * 260 * dt; agent.x = Math.max(22, Math.min(W - 22, agent.x));
      fireT -= dt;
      if ((held.a || touchFire) && fireT <= 0) { bolts.push({ x: agent.x, y: AG_Y - 16 }); fireT = .26 * Math.pow(.8, up.na); api.beep(820, .035, 'square', .06); }
      if (held.b && warCD <= 0) { warT = 3; warCD = 9; ring(W / 2, H / 2, '#7ad8ff', 260, .6, 5); api.fx.flash('#7ad8ff', .2, .25); api.beep(240, .3, 'sine', .14); api.fx.text(W / 2, H * .45, 'WAR ROOM: TEMPO RALLENTATO', { color: '#9fe8ff', size: 13 }); }
      // bot di automazione
      while (botT.length < up.flow) botT.push(Math.random());
      for (let k = 0; k < up.flow; k++) {
        const bx = W * (k + 1) / (up.flow + 1); botT[k] -= dt;
        if (botT[k] <= 0 && inc.some(i => !i.dead && Math.abs(i.x - bx) < 24)) { bolts.push({ x: bx, y: AG_Y - 4, bot: true }); botT[k] = 1.5 * Math.pow(.85, up.na); }
        else if (botT[k] <= 0) botT[k] = .25;
      }
      bolts.forEach(b => b.y -= 520 * dt);
      bolts.forEach(b => { if (!b.dead) hitCheck(b); }); bolts = bolts.filter(b => !b.dead && b.y > PORTAL_Y);
      // spawn
      spawnT -= dt;
      if (spawnT <= 0 && !isMajorWave() && spawnedN < quota) {
        const cat = pickCat(), n = Math.random() < .3 ? 2 + (Math.random() < .5 ? 1 : 0) : 1;
        for (let k = 0; k < n && spawnedN < quota; k++) { spawnOne(cat); if (inc.length && !inc[inc.length - 1].dead) inc[inc.length - 1].x = Math.max(26, Math.min(W - 26, inc[inc.length - 1].x + k * 6)); }
        spawnT = Math.max(.5, 1.7 - wave * .08) * (n > 1 ? 1.5 : 1);
      }
      if (isMajorWave() && !major && spawnedN < quota) { spawnedN = quota; st.sp++; tot.sp++; const hp = 16 + wave * 2; major = { x: W / 2, y: SPAWN_Y + 20, cat: hot, pri: 1, hp, max: hp, vy: 11, ph: 0, major: true, dir: 1 }; inc.push(major); }
      if (major && !major.dead) { major.x += major.dir * 40 * slow * dt; if (major.x > W - 52) major.dir = -1; if (major.x < 52) major.dir = 1; minionT -= dt; if (minionT <= 0) { spawnOne(Math.random() < .5 ? hot : pickCat(), false); minionT = Math.max(1.1, 2.4 - wave * .05); } }
      // movimento
      inc.forEach(i => { if (i.dead) return; i.y += i.vy * (i.storm ? 1.35 : 1) * slow * dt; i.x += Math.sin(time * 1.5 + i.ph) * 8 * slow * dt; i.x = Math.max(22, Math.min(W - 22, i.x)); });
      inc.forEach(i => {
        if (i.dead) return;
        if (i.y > SLA_Y) {
          i.dead = true; if (i.major) { sla = 0; } else { sla--; if (!i.minion) { handled++; st.breach++; } }
          api.fx.shake(7, .3); api.fx.flash('#ff5a4a', .2, .35); api.haptic(40); api.beep(90, .4, 'sawtooth', .22); ring(i.x, SLA_Y, '#ff5a4a', 60, .5, 4); api.fx.text(i.x, SLA_Y - 14, 'SLA!', { color: '#ff7a7a', size: 14 });
          if (sla <= 0) { state = 'over'; api.beep(60, .8, 'sawtooth', .3); }
        }
      });
      // storm
      checkT -= dt;
      if (checkT <= 0) {
        checkT = .4;
        CATS.forEach((_, c) => {
          const m = inc.filter(i => !i.dead && i.cat === c && !i.major);
          if (!storm[c] && m.length >= stormTh()) {
            storm[c] = true; m.forEach(i => { i.storm = true; }); const r = m[Math.floor(Math.random() * m.length)]; r.root = true; r.hp += 2; r.max += 2;
            bannerTxt = 'STORM ' + CATS[c].n; bannerT = 1.4; api.beep(150, .4, 'sawtooth', .2); api.fx.flash(CATS[c].c, .15, .3); api.haptic(30);
          } else if (storm[c]) {
            if (m.length < 2) { storm[c] = false; m.forEach(i => { i.storm = false; i.root = false; }); }
            else if (!m.some(i => i.root)) { m[0].root = true; }
            else m.forEach(i => { i.storm = true; });
          }
        });
      }
      inc = inc.filter(i => !i.dead);
      // knowledge
      crates.forEach(c => { c.y += 52 * dt; c.t += dt; });
      crates = crates.filter(c => {
        if (Math.abs(c.x - agent.x) < 28 && Math.abs(c.y - AG_Y) < 26) {
          kb[c.cat] = Math.min(3, kb[c.cat] + 1); api.fx.text(c.x, c.y - 12, 'KB ' + CATS[c.cat].n + ' L' + kb[c.cat], { color: CATS[c.cat].c, size: 12 }); ring(agent.x, AG_Y, CATS[c.cat].c, 50, .45, 3); api.beep(740, .08, 'triangle', .13); setTimeout(() => api.beep(1110, .1, 'triangle', .13), 70); api.haptic(12); addPts(25);
          return false;
        }
        return c.y < H;
      });
      // fine ondata
      if (spawnedN >= quota && !inc.length && state === 'play' && (!isMajorWave() || !major || major.dead)) { state = 'summary'; sumT = 3.4; addPts(200 + wave * 40); api.beep(660, .25, 'triangle', .15); }
    };

    const drawInc = (i) => {
      const c = CATS[i.cat].c;
      if (i.major) {
        g.save(); g.translate(i.x, i.y); g.shadowColor = '#ff5a4a'; g.shadowBlur = 16; g.fillStyle = '#2a1018'; g.strokeStyle = '#ff5a4a'; g.lineWidth = 3; rr(-42, -30, 84, 60, 10); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#ff7a7a'; g.font = 'bold 13px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText('MAJOR', 0, -6); g.fillStyle = c; g.fillText(CATS[i.cat].n, 0, 12);
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(-36, 22, 72, 4); g.fillStyle = '#ff7a3c'; g.fillRect(-36, 22, 72 * i.hp / i.max, 4); g.restore(); return;
      }
      g.save(); g.translate(i.x, i.y);
      if (i.root) { g.strokeStyle = '#ffffff'; g.globalAlpha = .5 + .5 * Math.sin(time * 8); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = i.storm ? '#3a1218' : '#102a2e'; g.strokeStyle = i.storm ? '#ff5a4a' : c; g.lineWidth = 2; g.shadowColor = c; g.shadowBlur = i.storm ? 12 : 6; rr(-18, -15, 36, 30, 6); g.fill(); g.stroke(); g.shadowBlur = 0;
      g.fillStyle = c; g.font = 'bold 9px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText(CATS[i.cat].n.slice(0, 5), 0, 3);
      g.fillStyle = ['', '#ff5a4a', '#ffb02e', '#7ad8ff', '#8a93a8'][i.pri]; g.font = 'bold 9px ui-monospace, monospace'; g.fillText('P' + i.pri, 0, -5);
      for (let k = 0; k < i.max; k++) { g.fillStyle = k < i.hp ? '#ffffff' : 'rgba(255,255,255,.2)'; g.fillRect(-8 + k * 6, 8, 4, 3); }
      if (i.root) { g.fillStyle = '#fff'; g.font = 'bold 8px ui-monospace, monospace'; g.fillText('ROOT', 0, -19); }
      g.restore();
    };
    const drawAgent = (x, y, small) => {
      g.save(); g.translate(x, y); if (small) g.scale(.6, .6);
      g.fillStyle = small ? '#6fd9c4' : '#e8fff8'; g.shadowColor = '#2fb59a'; g.shadowBlur = 10;
      g.beginPath(); g.moveTo(0, -17); g.lineTo(14, 10); g.lineTo(0, 5); g.lineTo(-14, 10); g.closePath(); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#2fb59a'; g.fillRect(-4, -6, 8, 8); g.strokeStyle = '#2fb59a'; g.lineWidth = 2; g.beginPath(); g.arc(0, -4, 9, Math.PI, 0); g.stroke();
      g.restore();
    };
    const banner = (lines) => {
      g.save(); g.textAlign = 'center'; g.fillStyle = 'rgba(4,14,16,.82)'; g.fillRect(0, H / 2 - 52, W, 104);
      lines.forEach((t, k) => { g.fillStyle = k ? '#cfeee8' : '#4fe0c4'; g.font = (k ? 'bold 15px' : 'bold 28px') + ' ui-monospace, monospace'; g.fillText(t, W / 2, H / 2 - 12 + k * 28); });
      g.restore();
    };
    const wrap = (txt, x, y, maxW, lh, font, color) => { g.font = font; g.fillStyle = color; const words = txt.split(' '); let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }); g.fillText(line, x, y); return y; };
    // Layout adattivo: riepilogo e carte seguono l'altezza dello schermo.
    const upLay = () => { const top = 104, ch = Math.min(124, Math.floor((H - top - 20) / 3) - 10); return { top, ch, step: ch + 10 }; };
    const defl = () => (tot.sp ? Math.round(tot.def / tot.sp * 100) : 0);

    const render = () => {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0a1a1c'); bg.addColorStop(1, '#061012'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      stars.forEach(s => { g.fillStyle = 'rgba(160,240,225,' + (.15 + s.s * .15) + ')'; g.fillRect(s.x, s.y, s.s, s.s); });
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      if (state === 'title') {
        g.textAlign = 'center'; g.fillStyle = '#4fe0c4'; g.shadowColor = '#2fb59a'; g.shadowBlur = 16; g.font = 'bold 33px ui-monospace, monospace'; g.fillText('INCIDENT RUSH', W / 2, H * .22); g.shadowBlur = 0;
        drawAgent(W / 2, H * .31, false);
        const lines = ['Spara ai ticket prima che sfondino lo SLA.', 'Più knowledge scrivi, più ticket vengono deflessi dal self-service.', 'Gli storm si fermano colpendo la ROOT.', 'Tra un’ondata e l’altra scegli automazioni e AI.'];
        lines.forEach((t, k) => wrap(t, W / 2, H * .42 + k * 40, W - 50, 16, '13px ui-monospace, monospace', '#cfeee8'));
        g.fillStyle = '#8fb8b0'; g.font = '12px ui-monospace, monospace'; g.fillText('CROCE muove · A risolve · B war room', W / 2, H * .72);
        g.fillStyle = '#ffe27a'; g.font = 'bold 18px ui-monospace, monospace'; g.fillText('PREMI START O A', W / 2, H * .8);
        g.fillStyle = '#7aa8a0'; g.font = '14px ui-monospace, monospace'; g.fillText('RECORD ' + hi, W / 2, H * .87); return;
      }
      // portale e SLA
      g.fillStyle = 'rgba(79,224,196,.08)'; g.fillRect(0, PORTAL_Y - 8, W, 16); g.strokeStyle = 'rgba(79,224,196,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, PORTAL_Y); g.lineTo(W, PORTAL_Y); g.stroke();
      g.fillStyle = 'rgba(160,240,225,.45)'; g.font = '9px ui-monospace, monospace'; g.textAlign = 'center'; g.fillText('PORTALE SELF-SERVICE', W / 2, PORTAL_Y + 3);
      g.strokeStyle = 'rgba(255,90,74,.5)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, SLA_Y); g.lineTo(W, SLA_Y); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,120,110,.6)'; g.fillText('SLA', 18, SLA_Y - 4);
      if (warT > 0) { g.fillStyle = 'rgba(122,216,255,.07)'; g.fillRect(0, PORTAL_Y, W, SLA_Y - PORTAL_Y); }
      // legami storm
      CATS.forEach((_, c) => { const r = inc.find(i => i.root && i.cat === c && !i.dead); if (r) { g.strokeStyle = 'rgba(255,90,74,.35)'; g.lineWidth = 1; inc.forEach(i => { if (i.cat === c && i.storm && i !== r && !i.dead) { g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(i.x, i.y); g.stroke(); } }); } });
      inc.forEach(drawInc);
      crates.forEach(c => { const col = CATS[c.cat].c; g.save(); g.translate(c.x, c.y + Math.sin(c.t * 6) * 2); g.shadowColor = col; g.shadowBlur = 12; g.fillStyle = 'rgba(6,16,18,.92)'; g.strokeStyle = col; g.lineWidth = 2; g.fillRect(-10, -12, 20, 24); g.strokeRect(-10, -12, 20, 24); g.shadowBlur = 0; g.fillStyle = col; g.fillRect(-6, -8, 12, 2); g.fillRect(-6, -3, 12, 2); g.fillRect(-6, 2, 8, 2); g.restore(); });
      g.fillStyle = '#9ff7e6'; g.shadowColor = '#4fe0c4'; g.shadowBlur = 6; bolts.forEach(b => g.fillRect(b.x - 1.5, b.y - 6, 3, 12)); g.shadowBlur = 0;
      for (let k = 0; k < up.flow; k++) { const bx = W * (k + 1) / (up.flow + 1); drawAgent(bx, AG_Y + 6, true); g.strokeStyle = 'rgba(111,217,196,.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, AG_Y - 10); g.lineTo(bx, SLA_Y); g.stroke(); }
      if (!(agent.inv > 0 && Math.floor(time * 14) % 2)) drawAgent(agent.x, AG_Y, false);
      rings.forEach(r => { const k = r.t / r.life; g.strokeStyle = r.color; g.globalAlpha = 1 - k; g.lineWidth = r.w * (1 - k * .6); g.beginPath(); g.arc(r.x, r.y, 6 + r.r1 * k, 0, 7); g.stroke(); }); g.globalAlpha = 1;
      // HUD
      g.textAlign = 'left'; g.fillStyle = '#eafff9'; g.font = 'bold 14px ui-monospace, monospace'; g.fillText('PUNTI ' + score, 10, 18); g.textAlign = 'right'; g.fillText('RECORD ' + hi, W - 10, 18);
      g.textAlign = 'left'; g.font = '11px ui-monospace, monospace'; g.fillStyle = '#7dffb0'; g.fillText('DEFLECTION ' + defl() + '%', 10, 34);
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(96, 27, 60, 6); g.fillStyle = '#7dffb0'; g.fillRect(96, 27, 60 * defl() / 100, 6);
      g.fillStyle = '#8fb8b0'; g.fillText('ONDATA ' + wave + (isMajorWave() ? '' : '  ' + Math.min(handled, quota) + '/' + quota), 10, 50);
      g.textAlign = 'right'; g.fillStyle = '#ffd27a'; g.fillText('TREND: ' + CATS[hot].n, W - 10, 34);
      // knowledge per categoria
      CATS.forEach((c, k) => { const x = 10 + k * 66; g.fillStyle = c.c; g.globalAlpha = .9; g.font = '9px ui-monospace, monospace'; g.textAlign = 'left'; g.fillText(c.n.slice(0, 6), x, H - 34); g.globalAlpha = 1; for (let l = 0; l < 3; l++) { g.fillStyle = l < kb[k] ? c.c : 'rgba(255,255,255,.15)'; g.fillRect(x + l * 14, H - 30, 11, 4); } });
      g.fillStyle = '#ff7a7a'; g.font = 'bold 13px ui-monospace, monospace'; g.textAlign = 'left'; g.fillText('SLA ' + '■'.repeat(Math.max(0, sla)) + '□'.repeat(Math.max(0, slaMax - sla)), 10, H - 10);
      g.textAlign = 'right'; g.font = '11px ui-monospace, monospace'; g.fillStyle = warCD > 0 ? '#567' : '#9fe8ff'; g.fillText(warCD > 0 ? 'WAR ROOM ' + Math.ceil(warCD) + 's' : 'WAR ROOM PRONTA [B]', W - 10, H - 10); g.textAlign = 'left';
      if (bannerT > 0 && state === 'play') banner([bannerTxt]);
      if (state === 'summary') {
        const pt = 70, ph = Math.min(360, H - 100), rs = Math.min(30, Math.floor((ph - 130) / 6));
        g.fillStyle = 'rgba(4,14,16,.92)'; g.fillRect(20, pt, W - 40, ph); g.strokeStyle = '#2fb59a'; g.lineWidth = 2; g.strokeRect(20, pt, W - 40, ph);
        g.textAlign = 'center'; g.fillStyle = '#4fe0c4'; g.font = 'bold 22px ui-monospace, monospace'; g.fillText('ONDATA ' + wave + ' COMPLETATA', W / 2, pt + 38);
        const d = st.sp ? Math.round(st.def / st.sp * 100) : 0;
        [['Ticket arrivati', st.sp], ['Deflessi dal self-service', st.def + ' (' + d + '%)'], ['Risolti a mano', st.man], ['Risolti dai bot', st.bot], ['Sfondato lo SLA', st.breach], ['Articoli di knowledge', kb.reduce((a, b) => a + b, 0)]].forEach(([a, b], k) => { g.textAlign = 'left'; g.fillStyle = '#cfeee8'; g.font = '14px ui-monospace, monospace'; g.fillText(a, 40, pt + 82 + k * rs); g.textAlign = 'right'; g.fillStyle = '#ffe27a'; g.fillText(String(b), W - 40, pt + 82 + k * rs); });
        g.textAlign = 'center'; wrap('Ogni ticket deflesso è tempo libero per i casi che contano.', W / 2, pt + 82 + 6 * rs + 6, W - 80, 15, '12px ui-monospace, monospace', '#8fb8b0');
      }
      if (state === 'upgrade') {
        g.fillStyle = 'rgba(4,14,16,.94)'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = '#4fe0c4'; g.font = 'bold 22px ui-monospace, monospace'; g.fillText('SCEGLI UN POTENZIAMENTO', W / 2, 56);
        g.fillStyle = '#8fb8b0'; g.font = '12px ui-monospace, monospace'; g.fillText('SU/GIÙ per scegliere · A conferma', W / 2, 80);
        choices.forEach((u, k) => {
          const L = upLay(), y = L.top + k * L.step, on = k === sel;
          g.fillStyle = on ? 'rgba(47,181,154,.2)' : 'rgba(255,255,255,.04)'; g.strokeStyle = on ? '#4fe0c4' : 'rgba(255,255,255,.2)'; g.lineWidth = on ? 3 : 1; rr(20, y, W - 40, L.ch, 10); g.fill(); g.stroke();
          g.textAlign = 'left'; g.fillStyle = '#4fe0c4'; g.font = 'bold 16px ui-monospace, monospace'; g.fillText(u.name, 36, y + 26);
          g.fillStyle = '#ffd27a'; g.font = '11px ui-monospace, monospace'; g.fillText('LIVELLO ' + (up[u.id] + 1) + '/' + u.max, 36, y + 44);
          wrap(u.desc, 36, y + 62, W - 76, 15, '13px ui-monospace, monospace', '#cfeee8');
        });
      }
      if (state === 'pause') banner(['PAUSA', 'START per continuare']);
      if (state === 'over') banner(['SLA SFONDATO', 'PUNTI ' + score + ' · DEFLECTION ' + defl() + '%', 'START per riprovare']);
    };

    const pick = (k) => { const u = choices[k]; if (!u) return; up[u.id]++; if (u.id === 'ws') { slaMax++; sla = Math.min(slaMax, sla + 1); } api.beep(740, .1, 'triangle', .15); setTimeout(() => api.beep(1110, .14, 'triangle', .15), 80); wave++; startWave(); };

    return {
      update, render,
      onPress(k) {
        if (state === 'title' || state === 'over') { if (k === 'start' || k === 'a') newGame(); return; }
        if (state === 'upgrade') { if (k === 'up') sel = (sel + choices.length - 1) % choices.length; else if (k === 'down') sel = (sel + 1) % choices.length; else if (k === 'a' || k === 'start') pick(sel); return; }
        if (k === 'start') state = state === 'play' ? 'pause' : state === 'pause' ? 'play' : state;
      },
      onPointer(e) {
        if (state === 'title' || state === 'over') { if (e.type === 'down') newGame(); return; }
        if (state === 'upgrade') { if (e.type === 'down') { const L = upLay(), k = Math.floor((e.y - L.top) / L.step); if (k >= 0 && k < choices.length && e.y - L.top - k * L.step < L.ch) pick(k); } return; }
        if (state !== 'play') return;
        if (e.type === 'up') { target = null; touchFire = false; return; }
        target = { x: e.x }; touchFire = true;
      },
      onHide() { if (state === 'play') state = 'pause'; target = null; touchFire = false; },
    };
  },
});
