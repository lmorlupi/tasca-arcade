/* Incident Rush (Autonomous IT): original game by Luca Morlupi (MIT) for Tasca Arcade. Fictional scenario, generic capabilities; game numbers are illustrative. */
registerGame({

  keys: { KeyA: 'a', KeyB: 'b', KeyN: 'next', PageDown: 'next', PageUp: 'b', Enter: 'next' },
  id: 'incident-rush',
  title: 'INCIDENT RUSH',
  author: 'Luca Morlupi',
  license: 'MIT',
  color: '#2fb59a',
  blurb: 'Clear the desk: drive incidents and outages to zero across Insight, Automation and Autonomy, then face the Major Outage. Includes the Two Mondays demo.',
  inputs: ['ARROWS + A/B', 'TOUCH'],
  size: [360, 640],
  bg: '#0a1a1c',
  flexH: true,
  flexMin: 1.15,
  create(api) {
    const { cv, g, held } = api;
    { const ft = g.fillText; g.fillText = function (t, x, y, mw) {
        try { const tr = this.getTransform(); if (!tr.b && !tr.c && tr.a > 0) { const cw = this.canvas.width, w = this.measureText(String(t)).width * tr.a, sx = tr.a * x + tr.e, al = this.textAlign;
          const l = al === 'center' ? sx - w / 2 : (al === 'right' || al === 'end') ? sx - w : sx;
          if (sx >= 0 && sx <= cw && w < cw - 8) { if (l < 3) x += (3 - l) / tr.a; else if (l + w > cw - 3) x -= (l + w - cw + 3) / tr.a; } } } catch (e) {}
        return mw === undefined ? ft.call(this, t, x, y) : ft.call(this, t, x, y, mw); }; }

    const CW = cv.width, LW = CW >= 860 ? Math.round(Math.min(220, CW * .2)) : 0, DW = CW >= 760 ? Math.round(LW ? Math.min(250, CW * .26) : Math.min(300, CW * .3)) : 0, W = CW - DW - LW, H = cv.height;

    const FX = { text: (x, y, t, o) => api.fx.text(x + LW, y, t, o), burst: (x, y, o) => api.fx.burst(x + LW, y, o), flash: (...a) => api.fx.flash(...a), shake: (...a) => api.fx.shake(...a), clear: (...a) => api.fx.clear(...a) };
    const WIDE = W > 460;
    const PX = WIDE ? Math.round((W - 440) / 2) : 20, PW = W - 2 * PX;
    const DOCK = WIDE ? 74 : 46, DOCK_Y = H - DOCK, AG_Y = DOCK_Y - 28, SLA_Y = AG_Y - 54, PORTAL_Y = 60, SPAWN_Y = 82, SPEC_Y = AG_Y;
    const GLOW = .32;
    const MONO = ' system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    const CATS = [
      { n: 'VPN', c: '#4fd8ff', warn: 'VPN DROPPING' }, { n: 'EMAIL', c: '#ffb02e', warn: 'MAIL APP CRASHING' },
      { n: 'PASSWORD', c: '#c06bff', warn: 'ACCOUNT LOCKOUTS' }, { n: 'PRINTER', c: '#7dffb0', warn: 'PRINT SPOOLER FAILING' },
      { n: 'NETWORK', c: '#ff6a8a', warn: 'POOR WI-FI' },
    ];

    const REQ_N = ['ACCESS', 'MAILBOX', 'ACCOUNT', 'TONER', 'GUEST WIFI'];
    const CH = { mail: { g: '✉', n: 'EMAIL', c: '#ffd9a0' }, phone: { g: '☎', n: 'PHONE', c: '#ff9a8a' }, walk: { g: '⇢', n: 'WALK-UP', c: '#ffe27a' }, portal: { g: '▣', n: 'PORTAL', c: '#7ad8ff' }, chat: { g: '❝', n: 'CHAT', c: '#9ff7e6' } };

    const SVC = [{ n: 'EMAIL', cat: 1, chg: 'MAIL PATCH' }, { n: 'VPN', cat: 0, chg: 'VPN UPDATE' }, { n: 'NETWORK', cat: 4, chg: 'SWITCH FW' }];
    const svcAt = (x) => Math.max(0, Math.min(SVC.length - 1, Math.floor(x / W * SVC.length)));
    const svcX = (k) => W * (k + .5) / SVC.length;
    const ACTS = [null, { name: 'INSIGHT', c: '#4fe0c4' }, { name: 'AUTOMATION', c: '#7ad8ff' }, { name: 'AUTONOMY', c: '#c69bff' }];
    const UPG = [
      { id: 'kb', need: 'ai', act: 1, max: 3, name: 'AI SEARCH', desc: 'Finds the right answer in the knowledge base.', gain: 'Value: more tickets solved with answers you already have.' },
      { id: 'assist', need: 'ai', act: 1, max: 3, name: 'AVA FOR AGENTS', desc: 'Summaries and drafted replies for every ticket.', gain: 'Value: each ticket takes you less time.' },
      { id: 'ws', act: 1, max: 3, name: 'AGENT WORKSPACE', desc: 'One view instead of 3 consoles: incidents, alerts, services and SLA timers together.', gain: 'Value: no swivel chair, the next best ticket is highlighted, +1 SLA shield.' },
      { id: 'otto', need: 'ai', act: 2, max: 3, name: 'AVA SELF-SERVICE', desc: 'People ask, Ava gets it done.', gain: 'Value: every knowledge level stops more tickets.' },
      { id: 'ew', need: 'ai', act: 2, max: 3, name: 'EMPLOYEE HUB', desc: 'A single place for every employee request.', gain: 'Value: more requests fulfilled before they become tickets.' },
      { id: 'flow', need: 'flow', act: 2, max: 4, name: 'WORKFLOW AUTOMATION', desc: 'A flow guards a lane on its own.', gain: 'Value: more tickets handled by the same team.' },
      { id: 'aiops', need: 'flow', act: 2, max: 2, name: 'AIOPS', desc: 'Correlates related alerts into one.', gain: 'Value: fewer alerts reach you, storms start later.' },
      { id: 'spec', need: 'spec', act: 3, max: 3, name: 'L1 AI TEAMMATE', desc: 'Your AI teammate gets more experience.', gain: 'Value: faster, and from level 3 it closes P2s alone.' },
      { id: 'dex', need: 'dex', act: 3, max: 3, name: 'DEX', desc: 'Sees PC issues earlier and adds device context.', gain: 'Value: problems found before users notice them.' },
    ];

    const XLS = [{ n: 'REQUESTS.xlsx', by: 'portal', to: 'SERVICE CATALOG' }, { n: 'ASSETS.xlsx', by: 'itam', to: 'HAM · SAM' }, { n: 'CONTRACTS.xlsx', by: 'itam', to: 'CONTRACT MGMT' }];
    const AGENTS = [
      { id: 'itsm', on: () => F.ai, n: 'ITSM AI AGENT', c: '#9ff7e6' }, { id: 'itom', on: () => F.flow, n: 'ITOM AI AGENT', c: '#ffb0a0' }, { id: 'dex', on: () => F.dex, n: 'DEX AI AGENT', c: '#7ad8ff' }];

    const shownCaps = () => arsenal().concat(AGENTS.filter(a => a.on()).map(a => ({ id: 'ag_' + a.id, ic: '✦', sh: a.n.replace(' AI AGENT', ' AGENT'), c: a.c })));
    const EXT = [{ n: 'ERP', d: 'PURCHASE DATA' }, { n: 'HR SYSTEM', d: 'NEW HIRE DATA' }, { n: 'EXTERNAL AI AGENT', d: 'ANSWER TO CHECK', ai: true }];
    const ARC = [
      { id: 'hist', name: 'ANALYSE INCIDENT HISTORY', desc: 'Finds the pattern behind repeat incidents: the open tickets of that pattern are linked to one Problem and closed.' },
      { id: 'kb', name: 'ANALYSE THE KNOWLEDGE BASE', desc: 'Finds the gaps and drafts articles for the two weakest topics, ready for review.' },
      { id: 'cat', name: 'ANALYSE THE SERVICE CATALOG', desc: 'Turns the trending request into a catalog item, so more of those requests are fulfilled without a ticket.' },
    ];
    const ARC_C = '#ff8fd0', BA_C = '#b6f36a', CUST = 'PLANT ACCESS';
    const BUILD_STEPS = ['Table and form: plant access request', 'Flow: approval by the site manager', 'Catalog item in the employee hub', 'Task for security: issue the badge'];
    const KITS = {
      none: { kb: 0 },
      act2: { kb: 1, ws: 1 },
      act3: { kb: 2, otto: 1, ew: 1, flow: 1, aiops: 1, assist: 1, ws: 1 },
      finale: { kb: 2, otto: 2, ew: 1, flow: 2, aiops: 1, assist: 1, spec: 2, dex: 2 },
      monday: { kb: 2, otto: 2, ew: 1, flow: 2, aiops: 1, assist: 1, spec: 2, dex: 2 },
    };
    const MENU = [
      { t: 'TELL THE STORY', s: 'From crisis to autonomous · it plays itself and waits for you' },
      { t: 'TWO MONDAYS', s: 'Today, then with the platform · 4 min' },
      { t: 'ACT 1 · INSIGHT', s: 'Manual start, then knowledge, self-service, CMDB' },
      { t: 'ACT 2 · AUTOMATION', s: 'Ava, workflows, AIOps and asset management' },
      { t: 'ACT 3 · AUTONOMY', s: 'AI teammate, DEX, Ace and the AI app builder' },
      { t: 'FINALE · OUTAGE', s: 'Prevent to drop the shield' },
    ];
    const RANKS = [[0, 'L1 AGENT'], [2, 'PROBLEM SOLVER'], [4, 'AUTOMATION LEAD'], [5, 'ZERO HERO'], [7, 'IT LEGEND']];
    const rankOf = (z) => RANKS.filter(r => z >= r[0]).pop()[1];

    const UNLOCK = { kb: 2, portal: 3, cmdb: 4, ai: 5, flow: 6, itam: 7, spec: 8, dex: 9, spm: 10, arc: 11, build: 12 };
    const WPN = [
      { id: 'war', at: 1, c: '#9fe8ff', ic: '☎', name: 'WAR ROOM', sh: 'WAR ROOM', cd: 9, what: 'Every ticket is fixed by hand: more work needs more people.' },
      { id: 'kb', at: UNLOCK.kb, c: '#4fe0c4', ic: '▤', name: 'KNOWLEDGE', sh: 'KNOWLEDGE', cd: 8, what: 'One article solves every ticket on the same topic.' },
      { id: 'portal', at: UNLOCK.portal, c: '#7dffb0', ic: '▣', name: 'SELF-SERVICE PORTAL', sh: 'PORTAL', cd: 12, what: 'New tickets are resolved at the portal, before they reach the desk.' },
      { id: 'cmdb', at: UNLOCK.cmdb, c: '#ffd27a', ic: '⌬', name: 'CMDB · IMPACT ANALYSIS', sh: 'CMDB', cd: 9, what: 'Finds risky changes, alerts, expiring certificates and the root cause of a storm.' },
      { id: 'otto', at: UNLOCK.ai, c: '#9ff7e6', ic: '❝', name: 'AVA ASSISTANT', sh: 'AVA', cd: 9, what: 'Answers follow-ups and resolves simple requests in a conversation.' },
      { id: 'flow', at: UNLOCK.flow, c: '#6fd9c4', ic: '⟳', name: 'WORKFLOW · AIOPS', sh: 'WORKFLOW', cd: 11, what: 'A workflow resolves routine tickets on its own.' },
      { id: 'itam', at: UNLOCK.itam, c: '#cfd8e8', ic: '▥', name: 'ASSET MANAGEMENT', sh: 'HAM · SAM', cd: 9, what: 'Every laptop is tracked and every unused licence is reclaimed.' },
      { id: 'spec', at: UNLOCK.spec, c: '#c69bff', ic: 'AI', name: 'AI TEAMMATE', sh: 'AI TEAMMATE', cd: 10, what: 'An AI teammate works the queue next to you, and learns.' },
      { id: 'dex', at: UNLOCK.dex, c: '#ffb070', ic: '⌁', name: 'DEX', sh: 'DEX', cd: 9, what: 'Flags PC issues early and adds device context to incidents.' },
      { id: 'spm', at: UNLOCK.spm, c: '#b8a0ff', ic: '◆', name: 'STRATEGIC PORTFOLIO', sh: 'SPM', cd: 10, what: 'Stops projects that are not aligned to the strategy.' },
    ];
    const TEACH = {
      kb: 'Five tickets about the same topic', portal: 'A rush of new tickets is on its way', cmdb: 'A risky change, an alert and a storm', otto: 'Follow-ups and simple requests pile up',
      flow: 'Routine tickets keep falling in one lane', itam: 'Laptops and licences drifting away', spec: 'Too many tickets for one person', dex: 'PCs about to fail', spm: 'Projects not yet aligned to the strategy',
    };
    const WMAP = { kb: 'kb', portal: 'portal', cmdb: 'cmdb', ai: 'otto', flow: 'flow', itam: 'itam', spec: 'spec', dex: 'dex', spm: 'spm' };
    const featsAt = (w) => { const f = {}; Object.keys(UNLOCK).forEach(k => { f[k] = w >= UNLOCK[k]; }); return f; };
    let F = featsAt(1);
    const MONDAY_T = 45;
    const mkRng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

    let hi = api.store.get('hi', 0);

    let ebc = false, swNext = null;
    let tell = false, state = 'title', menuSel = 1, mode = 'story', stopAct = 0, score = 0, sla = 6, slaMax = 6, wave = 1, time = 0;
    let bannerT = 0, bannerTxt = '', bannerC = '#4fe0c4';
    let agent, bolts, ents, crates, rings, beams, up, kb, storm, hot, spawnedN, quota, handled, spawnT, alertT, sigT, st, tot, fireT, bT, bCD, sel, choices, sumT, target, touchFire, boss, minionT, preT, botT, checkT, extra, spec, combo, comboT, card, cardT = 0, zeroDays, won;
    let hist = [], teach = null, rushT = 0, wSel = 'war', wCd = {}, capN = {}, capFx = {}, capLast = {}, portalT = 0, flowBot = null, wAutoT = 0, sRnd = mkRng(1), lRnd = mkRng(2), monday = 0, mondayT = 0, mondays = [], idleT = 0, auto = false;
    let okrPage = false, sowT = 0, sowI = null, agT = 3, extT = 9, audT = 16, knownT = [0, 0, 0, 0, 0], xlsT = 5, xlsSaid = {}, gen = [0, 0, 0, 0, 0], kbFx = 0, catFx = 0, otFx = 0, catalog = [0, 0, 0, 0, 0], arcT = 1e9, arcTok = null, arcSel = 0, arcSeen = false, arcUsed = 0;
    let built = false, buildT = 1e9, buildTok = null, custT = 1e9, fuT = 3, chgT = 5, svcDown = [0, 0, 0], assetT = 4, dmdT = 7, certT = 6;
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.4 + .3 }));
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const ring = (x, y, color, r1 = 40, life = .45, w = 3) => rings.push({ x, y, color, r1, life, t: 0, w });
    const actOf = (w) => (w <= 4 ? 1 : w <= 7 ? 2 : 3);
    const isBoss = (w = wave) => mode !== 'monday' && (w === 13 || (w > 13 && (w - 13) % 4 === 0));
    const act = () => (mode === 'monday' ? (monday === 2 ? 3 : 0) : actOf(wave));
    const alertsOn = () => mode === 'monday' || wave >= UNLOCK.cmdb;
    const asOn = () => mode === 'monday' || wave >= UNLOCK.kb;
    const dmdOn = () => false;
    const certOn = () => mode === 'monday' || wave >= UNLOCK.cmdb;
    const chgOn = () => mode === 'monday' || wave >= UNLOCK.portal;
    const sigsOn = () => mode === 'monday' || wave >= UNLOCK.spec;
    const stormTh = () => 4 + up.aiops;
    const onCall = () => ents.some(e => !e.dead && e.kind === 'inc' && e.ch === 'phone');

    const CAT_Y = Math.round(SPAWN_Y + (SLA_Y - SPAWN_Y) * .1), KB_Y = Math.round(SPAWN_Y + (SLA_Y - SPAWN_Y) * .28);
    const catOpt = () => (mode === 'monday' ? (monday === 2 ? 3 : 0) : F.portal ? Math.min(3, wave - UNLOCK.portal) : 0);
    const catS = (cat) => !F.portal ? .04 : Math.min(.85, (.18 + catalog[cat] * .15 + catOpt() * .07 + up.ew * .08) * (.6 + .6 * portalUse()));
    const kbOpt = () => (mode === 'monday' ? (monday === 2 ? 3 : 0) : F.kb ? Math.min(3, wave - UNLOCK.kb) : 0);
    let kbArt = [0, 0, 0, 0, 0];
    const kbS = (cat) => (F.kb || mode === 'monday') ? Math.min(.85, .02 + kbArt[cat] * .085 + up.kb * .04) : 0;

    const OT_Y = Math.round(SPAWN_Y + (SLA_Y - SPAWN_Y) * .47);
    const aiOpt = () => (mode === 'monday' ? (monday === 2 ? 3 : 0) : F.ai ? Math.min(3, wave - UNLOCK.ai) : 0);
    const otS = (cat) => !F.ai ? 0 : Math.min(.6, .1 + aiOpt() * .05 + up.otto * .08 + up.kb * .05 + up.ew * .03 + (F.kb ? kb[cat] : 0) * .03 + gen[cat] * .03);
    const okrSide = () => !DW && WIDE && W - (PX + PW) > 200;
    const avg = (f) => CATS.reduce((a, _, c) => a + f(c), 0) / CATS.length;

    const portalUse = () => Math.min(1, (F.portal ? .2 : .05) + avg(c => F.kb ? kb[c] : 0) / 3 * .2 + avg(c => gen[c]) / 3 * .1 + avg(c => catalog[c]) / 2 * .15 + (F.cmdb ? .1 : 0) + (F.ai ? .15 : 0) + up.ew * .05);

    const knownCat = (c) => F.cmdb && (knownT[c] > 0 || storm[c] || SVC.some((v, k) => v.cat === c && svcDown[k] > 0));
    const kiS = () => Math.min(.85, .45 + up.aiops * .1 + (F.ai ? .15 : 0));

    const NT = WIDE ? 26 : 14, TW = W / NT;
    const BARS = {
      cat: { id: 'cat', y: CAT_Y, sp: 14, c: '#7ad8ff', name: 'SERVICE CATALOG + PORTAL', S: (c) => catS(c), on: () => true, crack: new Array(NT).fill(0) },
      ot: { id: 'ot', y: OT_Y, sp: -22, c: '#9ff7e6', name: 'AVA + AI SEARCH · SELF-HEAL', S: (c) => otS(c), on: () => F.ai, crack: new Array(NT).fill(0) },
      kb: { id: 'kb', y: KB_Y, sp: 9, c: '#7dffb0', name: 'KNOWLEDGE SHIELD', S: (c) => kbS(c), on: () => true, crack: new Array(NT).fill(0) },
    };
    const fill = (b) => Math.min(1, avg(b.S) * 1.25);
    const solidK = (b, k) => ((k * .618034 + .11) % 1) < fill(b) && b.crack[k] <= 0;
    const tileK = (b, x) => { const o = ((x - time * b.sp) % W + W) % W; return Math.min(NT - 1, Math.floor(o / TW)); };

    let ghosts = [], arts = [];

    let beats = {}, beatQ = [], beatCur = null, beatLog = [];

    const MOM = [
      { at: 0, clk: '08:30', t: 'THE QUEUE OPENS', w1: 'Emails, calls and walk-ups: every ticket lands on your people.', w2: 'Portal, knowledge and Ava take the first wave before it reaches the desk.' },
      { at: 9, clk: '10:00', t: 'VPN IS DOWN', w1: 'Many people, many tickets. Nobody sees it is one problem.', w2: 'One problem, not a pile of tickets.',
        b1: 'VPN is down: every user opens a ticket, and your people work the same problem again and again.', b2: 'VPN is down: the alerts become one problem and users see the known issue on the portal. One fix, not a pile of tickets.',
        sp: ['6 VPN TICKETS', 'AIOPS: ONE PROBLEM', 'KNOWN ISSUE: USERS TOLD'], tg: () => ents.find(e => !e.dead && e.kind === 'inc' && e.cat === 0),
        go: () => { for (let k = 0; k < 6; k++) spawnTicket(0, true); } },
      { at: 18, clk: '11:30', t: 'A RISKY CHANGE', w1: 'A change approved by email. Nobody knows what it touches.', w2: 'The CMDB shows what the change touches before it goes live.',
        b1: 'A change approved by email takes down a service nobody knew depended on it.', b2: 'CMDB impact analysis flags the risky change: it is stopped before it takes the service down.',
        sp: ['RISKY CHANGE', 'CMDB: WHAT IT TOUCHES', 'STOPPED BEFORE GO-LIVE'], tg: () => ents.find(e => !e.dead && e.kind === 'chg' && e.risky),
        go: () => ents.push({ kind: 'chg', x: W / 2, y: SPAWN_Y + 40, vy: 24, risky: true, svc: 1, hp: 2, max: 2 }) },
      { at: 27, clk: '14:00', t: 'THE AUDIT ARRIVES', w1: 'A licence audit: weeks of spreadsheets to prove what you own.', w2: 'HAM and SAM already hold the evidence.',
        b1: 'The licence audit arrives: your people stop to rebuild in spreadsheets what you own and who uses it.', b2: 'The licence audit closes in minutes: HAM and SAM already hold the evidence.',
        sp: ['LICENCE AUDIT', 'HAM + SAM: THE EVIDENCE', 'CLOSED IN MINUTES'], tg: () => ents.find(e => !e.dead && e.kind === 'aud'),
        go: () => { if (!ents.some(o => !o.dead && o.kind === 'aud')) ents.push(F.itam ? { kind: 'aud', ready: true, x: W / 2, y: SPAWN_Y + 20, vy: 16, hp: 1, max: 1 } : { kind: 'aud', x: W / 2, y: SPAWN_Y + 20, vy: 11, hp: 7, max: 7 }); } },
      { at: 36, clk: '16:00', t: 'A NEW HIRE TOMORROW', w1: 'Laptop, accounts, access: chased by email, team by team.', w2: 'One catalog request: the workflow does the rest.',
        b1: 'A new hire starts tomorrow: laptop, accounts and access are chased by email, team by team.', b2: 'A new hire starts tomorrow: one catalog request, and the workflow orders the laptop, creates the accounts and grants the access.',
        sp: ['NEW HIRE TOMORROW', 'ONE CATALOG REQUEST', 'LAPTOP + ACCESS READY'], tg: () => ents.find(e => !e.dead && e.hire),
        go: () => { for (let k = 0; k < 4; k++) { const e = spawnTicket(k % 2 ? 2 : 1, true); if (e) { e.typ = 'REQ'; e.pri = 4; e.hire = true; } } } },
    ];
    let momI = 0, momCur = null, spot = null, tray = { n: 0, fx: 0 }, flyers = [], agSeen = {};
    const AG_SP = { itsm: ['NEW TICKET', 'AI SETS PRIORITY + GROUP', 'ANALYST READS THE SUMMARY'], itom: ['ALERT', 'AI FINDS THE ROOT CAUSE', 'NO WAR ROOM'], dex: ['PC ISSUE', 'AI DIAGNOSES THE DEVICE', 'FIX STARTS WITH THE FACTS'] };
    const agX = (id) => W * (id === 'itsm' ? .2 : id === 'itom' ? .5 : .8), agBY = () => PORTAL_Y + 16;
    const agSpot = (a, t) => { if (mode !== 'monday' || monday !== 2 || agSeen[a.id] || spot) return; agSeen[a.id] = 1; spot = { m: { clk: '✦', t: a.n, sp: AG_SP[a.id] }, e: t, x: t.x, y: t.y, t: 0, dur: 3.4 }; };
    const momTick = () => {
      while (momI < MOM.length && MONDAY_T - mondayT >= MOM[momI].at) {
        const m = MOM[momI++]; momCur = m; if (m.go) m.go();
        const c = monday === 2 ? '#7dffb0' : '#ff9a7a'; banner(m.clk + ' · ' + m.t, c, 2.2); api.beep(monday === 2 ? 660 : 220, .12, 'triangle', .08);
        if (monday === 2 && m.sp) { const e = m.tg && m.tg(); spot = { m, e, x: e ? e.x : W / 2, y: e ? e.y : H / 2, t: 0, dur: 3.4 }; }
        const txt = monday === 2 ? m.b2 : m.b1; if (txt && ebc) { beatQ.push({ txt, c, t: 0 }); beatLog.push({ txt, c, m: monday, t: time, clk: m.clk }); }
      }
    };
    const beat = (k, txt, c) => { if ((mode === 'monday' && !ebc) || beats[k]) return; beats[k] = 1; beatQ.push({ txt, c: c || '#9ff7e6', t: 0 }); beatLog.push({ txt, c: c || '#9ff7e6', m: monday, t: time }); };

    const artUp = (x, cat, lbl, c, dy) => arts.push({ x, y: AG_Y - 14 + (dy || 0), cat, c: c || '#7dffb0', lbl: lbl || 'AI KB ARTICLE', t: 0 });
    const fly = (e, lbl) => { if (mode !== 'monday' || monday !== 2) return; flyers.push({ x: e.x, y: e.y, lbl, t: 0 }); };
    const ghost = (b, e, lbl) => { fly(e, lbl); if (mode === 'monday' && monday === 2) { b.pop = .6; return; } ghosts.push({ x: e.x, y: b.y, c: b.c, ic: e.typ === 'REQ' ? 'REQ' : e.ch0 === 'phone' ? '☎' : e.ch0 === 'mail' ? '✉' : e.ch0 === 'walk' ? '⚑' : 'INC', lbl, t: 0 }); b.pop = .6; };

    const mailCut = (b) => b.id === 'cat' ? (!F.portal ? 0 : mode === 'monday' ? (monday === 2 ? .9 : 0) : Math.min(.9, .35 + (wave - UNLOCK.portal) * .15 + up.ew * .05))
      : b.id === 'ot' ? (F.ai ? Math.min(.95, .5 + aiOpt() * .15) : 0) : 0;
    const barrier = (b, e) => {
      count(b.id + 'R');
      if (e.ch0 === 'mail' && lRnd() < mailCut(b)) return true;
      const k = tileK(b, e.x); if (!solidK(b, k)) return false;
      if (lRnd() < Math.min(1, b.S(e.cat) / Math.max(.01, fill(b)))) return true;
      b.crack[k] = 2.5; return false;
    };
    const mult = () => 1 + Math.min(4, Math.floor(combo / 6));
    const say = (x, y, t, color, size = 11) => FX.text(x, y, t, { color, size });
    const addPts = (n, x, y) => {
      score += n; if (x !== undefined) say(x, y, '+' + n, '#ffe27a', 13);
      if (mode !== 'monday' && score > hi) { hi = score; api.store.set('hi', hi); }
      if (mode !== 'monday' && score >= extra + 5000) { extra += 5000; if (sla < slaMax) { sla++; say(W / 2, H / 2, 'SLA RESTORED', '#7dffb0', 15); } }
    };
    const banner = (t, c = '#4fe0c4', d = 1.6) => { bannerTxt = t; bannerC = c; bannerT = d; };
    const chime = () => { api.beep(740, .1, 'triangle', .14); setTimeout(() => api.beep(1110, .14, 'triangle', .14), 80); };
    const BASE = { sp: 106, def: 0, bot: 0, prev: 1, breach: 83.5, ph: 70.5, out: 8.5, chg: 7, chgFail: 2, lost: 0, waste: 1, hwOk: 3.5, licOk: 2.5, mis: .5, dmd: 5, gap: .5, cert: 5.5 };
    const blank = () => ({ mlS: 0, sow: 0, agI: 0, agO: 0, agD: 0, extH: 0, extO: 0, extA: 0, arcO: 0, ttm: 0, audH: 0, audF: 0, audR: 0, audS: 0, xlsH: 0, xlsO: 0, xlsR: 0, miK: 0, aiP: 0, kiB: 0, catB: 0, otB: 0, kbB: 0, catR: 0, otR: 0, kbR: 0, gen: 0, sp: 0, def: 0, man: 0, bot: 0, appr: 0, prev: 0, heal: 0, breach: 0, out: 0, req: 0, ph: 0, ml: 0, walk: 0, chat: 0, fu: 0, fuAv: 0, chg: 0, chgOk: 0, dn: 0, hwOk: 0, lost: 0, licOk: 0, waste: 0, dmd: 0, mis: 0, rej: 0, delay: 0, chgFail: 0, fric: 0, cert: 0, certOk: 0, gap: 0 });
    const count = (k, n = 1) => { st[k] += n; tot[k] += n; };

    const inc = (o) => ({ kind: 'inc', cat: 0, pri: 3, hp: 2, max: 2, typ: 'INC', ch: 'mail', fu: 0, ...o });
    const CARD = {
      w1: { kicker: 'WAVE 1 · WHERE MANY START', title: 'MANUAL MONDAY', c: '#ff9a7a', line: 'Most work is still manual. Most tickets land on you.', tiles: [[{ e: inc({ ch: 'mail', cat: 1 }) }, 'Email: one more hit'], [{ e: inc({ ch: 'phone', cat: 0, pri: 2 }) }, 'Call: slows you'], [{ e: inc({ ch: 'walk', cat: 3, pri: 4, hp: 1, max: 1 }) }, 'Walk-up: faster'], [{ e: { kind: 'fu' } }, 'Follow-up: heavier'], [{ e: inc({ cat: 2, storm: true }) }, 'Storm: piles up']], gain: 'Today: most tickets need a person.' },
      w2: { kicker: 'WAVE 2 · NEW', title: 'KNOWLEDGE', c: ACTS[1].c, line: 'Solved once, reused many times.', tiles: [[{ d: 'text', t: '▮▮ ▮▮', c: '#7dffb0' }, 'Knowledge shield'], [{ d: 'crate' }, 'Catch: more blocks'], [{ d: 'kb' }, 'Faster per topic'], [{ e: { kind: 'hw' } }, 'Shoot: log the laptop'], [{ e: { kind: 'lic' } }, 'Catch: reclaim licence']], gain: 'Value: the same answer never costs twice.' },
      w3: { kicker: 'WAVE 3 · NEW', title: 'SELF-SERVICE', c: ACTS[1].c, line: 'People help themselves, before a ticket exists.', tiles: [[{ d: 'text', t: '▮▮ ▮▮', c: '#7ad8ff' }, 'Catalog barrier: no calls'], [{ d: 'portal' }, 'Resolved at the portal'], [{ e: inc({ typ: 'REQ', ch: 'portal', cat: 1, pri: 4, hp: 1, max: 1 }) }, 'Requests via portal'], [{ e: { kind: 'chg', svc: 1, risky: true, hp: 2, max: 2 } }, 'Unknown change: review']], gain: 'Value: fewer tickets ever reach the desk.' },
      w4: { kicker: 'WAVE 4 · NEW', title: 'CMDB, PROBLEM, CHANGE', c: ACTS[1].c, line: 'Know what is connected to what.', tiles: [[{ d: 'text', t: '⚠ KNOWN', c: '#ffd27a' }, 'Users told: we are on it'], [{ e: inc({ cat: 2, storm: true, root: true }) }, 'Hit the root cause'], [{ e: { kind: 'chg', svc: 1, risky: true, hp: 2, max: 2 } }, 'High impact: review'], [{ e: { kind: 'chg', svc: 0, risky: false, hp: 1, max: 1 } }, 'Low risk: let it go'], [{ e: { kind: 'alert' } }, 'Alert: stop it'], [{ e: { kind: 'cert', svc: 2, t: 3, life: 8 } }, 'Certificate: renew']], gain: 'Value: fix the cause once, no outages from changes.' },
      w5: { kicker: 'WAVE 5 · NEW', title: 'AI: AVA ASSISTANT', c: ACTS[2].c, line: 'Ask in plain words, get help right away.', tiles: [[{ d: 'text', t: '▮▮ ▮▮', c: '#9ff7e6' }, 'Ava self-heal barrier'], [{ d: 'text', t: 'ITSM AGENT', c: '#9ff7e6' }, 'Triage and routing'], [{ d: 'text', t: 'GEN AI', c: '#7dffb0' }, 'Your fixes write articles'], [{ e: inc({ ch: 'chat', cat: 0 }) }, 'Calls become chats'], [{ d: 'text', t: 'AVA ✓', c: '#9ff7e6' }, 'Status shared'], [{ d: 'search' }, 'Faster replies'], [{ e: { kind: 'dmd', good: true } }, 'Demands: approve?']], gain: 'Value: faster answers, fewer calls and follow-ups.' },
      w6: { kicker: 'WAVE 6 · NEW', title: 'AUTOMATION', c: ACTS[2].c, line: 'Routine steps run on their own.', tiles: [[{ d: 'drone' }, 'A workflow guards a lane'], [{ d: 'text', t: 'ITOM AGENT', c: '#ffb0a0' }, 'Investigates alerts'], [{ d: 'text', t: 'DATA FABRIC', c: '#c6b8ff' }, 'Data live, no copy'], [{ d: 'text', t: 'LIVE ✓', c: '#ffb86b' }, 'Low-risk change: automated'], [{ d: 'text', t: 'PREDICTED', c: '#ffb0a0' }, 'AIOps: fixed before impact'], [{ d: 'text', t: 'CORRELATED', c: '#ffb0a0' }, 'AIOps: fewer alerts'], [{ d: 'text', t: 'RENEWED ✓', c: '#b8e0ff' }, 'Certificates renewed']], gain: 'Value: more work handled by the same team.' },
      spec: { kicker: '', title: 'L1 AI TEAMMATE', c: ACTS[3].c, line: 'An AI teammate takes routine L1 work.', tiles: [[{ d: 'spec' }, 'Second operator'], [{ d: 'text', t: 'A2A', c: '#c6b8ff' }, 'Orchestrates external AI'], [{ e: inc({ cat: 0, pri: 1, ready: true }) }, 'Green: shoot to approve'], [{ d: 'key', t: 'B' }, 'Coach it'], [{ e: inc({ cat: 4, pri: 3, ch: 'phone' }), s: .9 }, 'Watch out: surprise tickets']], gain: 'Value: people focus on work that needs judgment.' },
      dex: { kicker: '', title: 'DEX', c: ACTS[3].c, line: 'See PC issues before users call.', tiles: [[{ e: { kind: 'sig', cat: 4, t: 1, life: 4.5 } }, 'Flag it in time'], [{ d: 'text', t: 'DEX AGENT', c: '#7ad8ff' }, 'Adds device diagnosis'], [{ e: inc({ cat: 4, pri: 2, dex: true }) }, 'Richer device context']], gain: 'Value: problems found before users notice them.' },
      boss: { kicker: 'FINALE', title: 'MAJOR OUTAGE', c: '#ff6a5a', line: 'Prevent to drop its shield.', tiles: [[{ e: { kind: 'pre' } }, 'Catch the signals'], [{ e: { kind: 'boss', hp: 10, max: 10, shield: 4, smax: 6 }, s: .55 }, 'Then hit the core']], gain: 'Value: prevention beats firefighting.' },
      p1: { kicker: 'WHAT YOU JUST SAW', title: 'INSIGHT', c: ACTS[1].c, line: 'Fix the cause once, instead of the symptom a hundred times.', how: 'Problem management links similar incidents to one cause, and the fix becomes knowledge.' },
      p2: { kicker: 'WHAT YOU JUST SAW', title: 'AUTOMATION', c: ACTS[2].c, line: 'Self-service that resolves requests too: more volume, same team.', how: 'Ava, workflows and AIOps take routine work off the desk.' },
      p3: { kicker: 'WHAT YOU JUST SAW', title: 'AUTONOMY', c: ACTS[3].c, line: 'AI takes the routine, people keep the work that needs judgment.', how: 'AI teammates take routine work; people approve what needs judgment.' },
      arc: { kicker: '', jolly: true, title: 'ACE · PERSONAL AI AGENT', c: ARC_C, line: 'A personal AI agent: hand it a task.', tiles: [[{ d: 'arc' }, 'Catch the jolly'], [{ d: 'text', t: 'HISTORY', c: ARC_C }, 'Close repeat incidents'], [{ d: 'text', t: 'KNOWLEDGE', c: ARC_C }, 'Fill the gaps'], [{ d: 'text', t: 'CATALOG', c: ARC_C }, 'New catalog item']], gain: 'Value: one assignment, work done across systems.' },
      build: { kicker: '', jolly: true, title: 'BUILD AGENT', c: BA_C, line: 'Describe the app you need: AI builds it, within your rules.', tiles: [[{ e: { kind: 'cust', hp: 3, max: 3 } }, 'A need only you have'], [{ d: 'build' }, 'Catch the jolly'], [{ d: 'text', t: 'DEPLOY ›', c: BA_C }, 'Review and deploy']], gain: 'Value: the app you need, built and governed.' },
      itam: { kicker: '', title: 'ASSET MANAGEMENT', c: ACTS[2].c, line: 'Know every laptop and every licence.', tiles: [[{ d: 'text', t: 'HAM ✓', c: '#cfd8e8' }, 'Laptops tracked'], [{ d: 'text', t: 'SAM ✓', c: '#d8c0ff' }, 'Licences reclaimed']], gain: 'Value: no lost laptops, no unused licences paid for.' },
      spm: { kicker: '', title: 'STRATEGIC PORTFOLIO MGMT', c: ACTS[3].c, line: 'Fund what matters, deliver on time.', tiles: [[{ e: { kind: 'dmd', good: true } }, 'Aligned: let it go'], [{ e: { kind: 'dmd', good: false } }, 'Not aligned: reject']], gain: 'Value: money goes to the work that matters.' },
      e0: { kicker: '', title: 'YOUR MONDAY', c: '#ffd27a', line: 'Every request, every call, every outage lands on your people. Let us live one Monday morning together: first as it is today, then with the platform.' },
      e1: { kicker: 'MONDAY 8:00 · TODAY', title: 'YOUR TURN', c: '#ff9a7a', line: 'Take the controls with ← →: you are the service desk. Scattered tools, manual work, no AI. Keep the tickets above the red line. 45 seconds.' },
      m1: { kicker: 'TWO MONDAYS · 1 OF 2', title: 'TODAY', c: '#ff9a7a', line: 'Monday, 8:00. The team, the tickets, the alerts. Poor knowledge, little automation, AI not in use yet. 45 seconds.' },
      m2: { kicker: 'TWO MONDAYS · 2 OF 2', title: 'WITH AUTONOMOUS IT', c: '#7dffb0', line: 'Same Monday, same arrivals, same team. Now with knowledge, self-service, the CMDB, Ava, workflows, AIOps, the L1 AI teammate, DEX, Ace and the AI app builder.' },
    };
    const showCard = (c, next) => { card = { ...c, next }; cardT = 0; state = 'card'; };

    const applyKit = (k) => { catalog = CATS.map(() => 0); arcTok = null; built = false; buildTok = null; Object.keys(up).forEach(key => { up[key] = 0; }); const kit = KITS[k]; Object.keys(kit).forEach(key => { if (key !== 'kb') up[key] = kit[key]; }); kb = CATS.map(() => kit.kb || 0); kbArt = CATS.map(() => k === 'monday' ? 8 : k === 'finale' ? 8 : k === 'act3' ? 6 : k === 'act2' ? 3 : 0); gen = CATS.map(() => k === 'monday' ? 2 : k === 'act3' ? 1 : 0); slaMax = 6 + up.ws; sla = slaMax; spec = up.spec ? { x: W / 2, cd: 1, xp: 0, boost: 0 } : null; };
    const resetRun = () => {
      score = 0; time = 0; extra = 0; zeroDays = 0; won = false; FX.clear();
      up = { kb: 0, assist: 0, ws: 0, otto: 0, ew: 0, flow: 0, aiops: 0, spec: 0, dex: 0 }; kb = CATS.map(() => 0); slaMax = 6; sla = 6;
      hist = []; tot = blank(); st = blank(); ents = []; bolts = []; crates = []; beams = []; boss = null; storm = CATS.map(() => false); hot = 0; quota = 1; handled = 0; arcSeen = false; arcUsed = 0; built = false;
      wCd = {}; capN = {}; capFx = {}; capLast = {}; wSel = 'war'; portalT = 0; flowBot = null; agent = { x: W / 2, inv: 0 }; rings = []; ghosts = []; arts = []; beats = {}; beatQ = []; beatCur = null; beatLog = []; fireT = 0; bT = 0; bCD = 0; botT = []; target = null; touchFire = false; checkT = 0; spec = null; combo = 0; comboT = 0; idleT = 0; auto = false;
      sRnd = mkRng(20261219 + Math.floor(Math.random() * 1e6)); lRnd = mkRng(7 + Math.floor(Math.random() * 1e6));
    };
    const startWave = () => {
      ents = []; bolts = []; crates = []; beams = []; boss = null; storm = CATS.map(() => false); hot = Math.floor(sRnd() * CATS.length);
      st = blank(); spawnedN = 0; handled = 0; spawnT = 1.2; alertT = 3; sigT = 2.5; minionT = 3; preT = 1.5; sumT = 0; bT = 0;
      chgT = 5; svcDown = SVC.map(() => 0); audT = 16; agT = 3; extT = 9; xlsT = 5; xlsSaid = {}; knownT = CATS.map(() => 0); assetT = 4; dmdT = 7; certT = 6;
      arcTok = null; arcT = mode === 'monday' ? (monday === 2 ? 12 : 1e9) : (wave >= UNLOCK.arc && !isBoss() ? 5 + Math.random() * 6 : 1e9);
      buildTok = null; buildT = built ? 1e9 : mode === 'monday' ? (monday === 2 ? 22 : 1e9) : (wave >= UNLOCK.build && !isBoss() ? 9 + Math.random() * 5 : 1e9);
      custT = mode === 'monday' || (wave >= UNLOCK.build && !isBoss()) ? 4 : 1e9;
      quota = mode === 'monday' ? 1e9 : isBoss() ? 1 : 12 + wave; rushT = mode !== 'monday' && !isBoss() ? 35 : 0;
      F = mode === 'monday' ? featsAt(monday === 2 ? 99 : 0) : featsAt(isBoss() ? 99 : wave);
      if (F.ai) { up.assist = Math.max(up.assist, 1); up.otto = Math.max(up.otto, 1); }
      if (F.flow) { up.flow = Math.max(up.flow, 1); up.aiops = Math.max(up.aiops, 1); }
      if (F.spec) up.spec = Math.max(up.spec, 1);
      if (F.dex) up.dex = Math.max(up.dex, 1);
      if (F.arc) arcSeen = true;
      if (up.spec && !spec) spec = { x: W / 2, cd: 1, xp: 0, boost: 0 };
      teach = null; capN = {}; capLast = {};
      if (mode !== 'monday' && !isBoss()) { const nk = Object.keys(UNLOCK).find(k => UNLOCK[k] === wave), wid = nk && WMAP[nk]; if (wid && TEACH[wid]) { teach = { id: wid, ph: 'wait', t: 0 }; wSel = wid; { const nw = WPN.find(x => x.id === wid); if (nw) { FX.flash(nw.c, .22, .5); api.beep(660, .12, 'triangle', .07); setTimeout(() => api.beep(990, .14, 'triangle', .07), 140); beat('cap' + wid, 'NEW CAPABILITY · ' + nw.name + ': ' + nw.what, nw.c); } } wCd[wid] = 0; if (wid === 'spec' && !spec) spec = { x: W / 2, cd: 1, xp: 0, boost: 0 }; teachSetup(wid); } }
      if (mode === 'monday') banner(monday === 1 ? 'MONDAY · TODAY' : 'MONDAY · WITH AUTONOMOUS IT', monday === 1 ? '#ff9a7a' : '#7dffb0', 1.6);
      else banner(isBoss() ? 'MAJOR OUTAGE' : ACTS[act()].name + ' · WAVE ' + wave, isBoss() ? '#ff6a5a' : ACTS[act()].c, 1.8);
      state = 'play';
    };
    const enterWave = () => {
      if (isBoss()) showCard(CARD.boss, startWave);
      else {
        const f = Object.keys(UNLOCK).find(k => UNLOCK[k] === wave);
        const c = wave === 1 ? CARD.w1 : f ? (CARD[f] || CARD['w' + wave]) : null;
        const nw = WPN.find(x => x.id === (wave === 1 ? 'war' : WMAP[f])); if (nw) wSel = nw.id;
      if (c) showCard(wave === 1 ? { ...c, feats: featsAt(1), weapon: nw } : { ...c, feats: featsAt(wave), weapon: nw, kicker: 'WAVE ' + wave + ' · NEW' + (c.jolly ? ' · JOLLY' : '') }, startWave); else startWave();
      }
    };
    const begin = (item, kiosk) => {
      resetRun(); tell = !kiosk;
      ebc = item === 1;
      if (item === 1) { mode = 'monday'; showCard(CARD.e0, () => startMonday(1)); return; }
      mode = item === 0 ? 'story' : 'act'; stopAct = item === 0 ? 0 : item - 1;
      const plan = [[1, 'none'], [1, 'none'], [5, 'act2'], [8, 'act3'], [13, 'finale']][Math.max(0, item - 1)];
      wave = item === 0 ? 1 : plan[0]; applyKit(item === 0 ? 'none' : plan[1]);
      enterWave();
    };

    let mondaySeed = 1;
    const startMonday = (n) => {
      monday = n; if (n === 1) mondaySeed = 99 + Math.floor(Math.random() * 1e6);
      sRnd = mkRng(mondaySeed); lRnd = mkRng(mondaySeed + 17);
      wave = 4; applyKit(n === 1 ? 'none' : 'monday'); slaMax = 99; sla = 99; agent.x = W / 2; combo = 0; arcSeen = true;
      tot = blank(); mondayT = MONDAY_T; momI = 0; momCur = null; spot = null; tray = { n: 0, fx: 0 }; flyers = []; agSeen = {};
      if (ebc && n === 2) { const a = mondays[0] || blank(); showCard({ kicker: 'WHAT YOU JUST LIVED', title: 'THIS IS TODAY', c: '#ff9a7a', line: (a.sp - a.def) + ' tickets landed on your people, ' + a.breach + ' SLA missed, ' + a.ph + ' phone calls. Same Monday, same arrivals, same team: now watch what changes.' }, () => { F = featsAt(99); state = 'switch'; cardT = 0; swNext = startWave; swFx = {}; }); return; }
      showCard(n === 1 ? (ebc ? CARD.e1 : CARD.m1) : CARD.m2, startWave);
    };
    const makeInc = (cat, o = {}) => {
      const r = sRnd(), pri = o.pri || (wave >= 4 && r < .1 ? 1 : wave >= 2 && r < .32 ? 2 : r < .62 ? 3 : 4);
      const rt = sRnd(), rc = sRnd();
      const typ = rt < .4 && pri >= 3 ? 'REQ' : 'INC';
      let ch = rc < .45 ? 'mail' : rc < .8 ? 'phone' : 'walk';
      const ch0 = ch;
      if (F.portal && typ === 'REQ') ch = 'portal';
      if (F.ai && ch === 'phone') ch = 'chat';

      const hp = Math.min(3, Math.max(1, (pri === 1 ? 3 : pri === 2 ? 2 : 1) - (up.dex && pri <= 2 ? 1 : 0) - (F.kb && kb[cat] >= 2 && pri <= 2 ? 1 : 0)) + (ch === 'mail' ? 1 : 0));
      return { kind: 'inc', typ, ch, dex: up.dex > 0, x: 26 + sRnd() * (W - 52), y: SPAWN_Y, cat, pri, hp, max: hp, vy: (18 + wave * 2.5 + (5 - pri) * 2) * (ch === 'walk' ? 1.35 : 1), ph: sRnd() * 6, fu: 0, ch0, ...o };
    };
    const spawnTicket = (cat, extraT = false, at) => {
      count('sp'); if (!extraT) spawnedN++;
      const i = at ? { kind: 'inc', x: Math.max(24, Math.min(W - 24, at.x + (lRnd() - .5) * 60)), y: at.y, cat, pri: 3 + Math.floor(lRnd() * 2), hp: 1, max: 1, vy: 22 + wave * 2.5, ph: lRnd() * 6, extra: true, typ: 'INC', ch: F.ai ? 'chat' : 'phone', fu: 0 } : makeInc(cat, extraT ? { extra: true } : {});
      { const busy = (x) => ents.some(o => !o.dead && o !== i && o.kind !== 'boss' && Math.abs(o.x - x) < 54 && Math.abs(o.y - i.y) < 40);
        if (busy(i.x)) { for (let d = 58; d < W; d += 58) { if (i.x + d < W - 24 && !busy(i.x + d)) { i.x += d; break; } if (i.x - d > 24 && !busy(i.x - d)) { i.x -= d; break; } } } }
      if (!extraT && i.typ === 'INC' && knownCat(cat) && lRnd() < kiS()) {
        count('def'); count('kiB'); handled++; addPts(20);
        beat('ki', 'Known issue: users are told before they open a ticket. Nothing reaches the desk.', '#ffd27a');
        say(i.x, PORTAL_Y + 16, 'KNOWN ISSUE · USER NOTIFIED', '#ffd27a'); ring(i.x, PORTAL_Y, '#ffd27a', 30, .35, 2); api.beep(700, .05, 'triangle', .05);
        return null;
      }
      const viaDesk = i.typ === 'REQ' || i.ch0 === 'phone' || i.ch0 === 'mail' || i.ch0 === 'walk';
      if (!extraT && ((viaDesk && barrier(BARS.cat, i)) || portalT > 0)) {
        if (portalT > 0) capN.portal = (capN.portal || 0) + 1;
        if (!viaDesk) count('catR');
        ghost(BARS.cat, i, i.typ === 'REQ' ? 'ORDERED IN CATALOG' : 'SOLVED ON PORTAL');
        count('def'); count('catB'); handled++; addPts(20); catFx = .5;
        if (i.typ === 'REQ') beat('req', 'Requests go through the catalog: approval and fulfilment run as a flow, not as emails.', '#7ad8ff');
        else if (i.ch0 === 'mail') beat('mailC', 'Emails become portal requests: the form asks the right questions, no more back and forth.', '#7ad8ff');
        else if (i.ch0 === 'phone') beat('phC', 'Fewer calls: users find the answer on the portal before they pick up the phone.', '#7ad8ff');
        say(i.x, CAT_Y + 16, i.typ === 'REQ' ? 'CATALOG ✓ ORDERED' : i.ch0 === 'phone' ? 'NO CALL · PORTAL ✓' : i.ch0 === 'mail' ? 'NO EMAIL · PORTAL ✓' : 'NO QUEUE · PORTAL ✓', '#7ad8ff');
        ring(i.x, CAT_Y, '#7ad8ff', 30, .35, 2); api.beep(900, .05, 'triangle', .06);
        return null;
      }
      ents.push(i);
      if (i.typ === 'REQ') count('req');
      const ck = { mail: 'ml', phone: 'ph', walk: 'walk', chat: 'chat' }[i.ch]; if (ck) count(ck);
      if (!F.portal) { if (i.ch === 'phone') beat('t_ph', 'A phone call: your agent stops everything to listen, then types the ticket by hand.', '#ff9a8a'); else if (i.ch === 'mail') beat('t_ml', 'An email with half the details: one more round trip before anyone can start.', '#ffd9a0'); else if (i.ch === 'walk') beat('t_wk', 'A walk-up jumps the queue: the tickets already waiting wait longer.', '#ffe27a'); }
      return i;
    };
    const pickCat = () => { const w = CATS.map((_, c) => (c === hot ? 3 : 1)); let r = sRnd() * w.reduce((a, b) => a + b, 0); for (let c = 0; c < w.length; c++) { r -= w[c]; if (r <= 0) return c; } return 0; };

    const capLab = (w) => (w.sh.indexOf(w.ic + ' ') === 0 ? w.sh : w.ic + ' ' + w.sh);
    const arsenal = () => WPN.filter(w => w.id !== 'war' && w.id !== 'spm' && (mode === 'monday' ? (monday === 2 ? 99 : 1) : isBoss() ? 99 : wave) >= w.at && (w.id !== 'spec' || spec));

    const agHit = (a, t) => { capN['ag_' + a.id] = (capN['ag_' + a.id] || 0) + 1; capFx['ag_' + a.id] = 1.2; beams.push({ x: t.x, y: t.y, t: 0, c: a.c, ax: mode === 'monday' ? agX(a.id) : t.x, ay: mode === 'monday' ? agBY() + 9 : PORTAL_Y + 10 }); agSpot(a, t); };
    const zap = (e, w) => { beams.push({ x: e.x, y: e.y, t: 0, c: w.c, ax: e.x, ay: PORTAL_Y + 10 }); say(e.x, e.y - 18, capLab(w), w.c, 9); };
    const useful = (id) => {
      const live = (k) => ents.filter(e => !e.dead && e.kind === k), inc = live('inc');
      if (id === 'kb') return Math.max(0, ...CATS.map((_, c) => inc.filter(e => e.cat === c).length)) >= 2;
      if (id === 'portal') return inc.length >= 4 && portalT <= 0;
      if (id === 'cmdb') return live('chg').some(e => e.risky) || live('alert').length > 0 || live('cert').length > 0 || inc.some(e => e.root);
      if (id === 'otto') return live('fu').length > 0 || inc.some(e => e.pri === 4 || e.typ === 'REQ');
      if (id === 'flow') return !flowBot && inc.length >= 3;
      if (id === 'itam') return live('hw').length > 0 || live('lic').length > 0;
      if (id === 'spec') return !!spec && inc.length >= 4 && !(spec.boost > 0);
      if (id === 'dex') return live('sig').length > 0;
      if (id === 'spm') return live('dmd').some(e => !e.good);
      return false;
    };

    const TEACH_T = () => tell ? 4.2 : 3;
    const fireW = (id) => {
      const w = WPN.find(x => x.id === id); if (!w || (wCd[id] || 0) > 0) return; wCd[id] = w.cd; capLast[id] = time; capFx[id] = 1.4; const before = ents.filter(e => !e.dead).length;
      const live = (k) => ents.filter(e => !e.dead && e.kind === k && (k !== 'inc' || e.y > deskY() || e.teach));
      api.beep(520, .12, 'sine', .07); setTimeout(() => api.beep(880, .1, 'triangle', .05), 80);
      if (id === 'war') bT = 3;
      if (id === 'kb') {
        const n = CATS.map((_, c) => live('inc').filter(e => e.cat === c).length), cat = n.indexOf(Math.max(...n));
        live('inc').filter(e => e.cat === cat).forEach(e => { zap(e, w); kill(e, 'cap'); });
        kb[cat] = Math.min(3, kb[cat] + 1); artUp(agent.x, cat); say(W / 2, H * .45, 'ONE ARTICLE · EVERY ' + CATS[cat].n + ' TICKET SOLVED', w.c, 13);
      }
      if (id === 'portal') { portalT = 6; say(W / 2, PORTAL_Y + 30, 'PORTAL: NEW TICKETS RESOLVED HERE, NOT AT THE DESK', w.c, 12); }
      if (id === 'cmdb') live('chg').filter(e => e.risky).concat(live('alert'), live('cert'), live('inc').filter(e => e.root)).forEach(e => { zap(e, w); kill(e, 'cap'); });
      if (id === 'otto') {
        live('fu').forEach(e => { zap(e, w); kill(e, 'cap'); }); live('inc').filter(e => e.pri === 4 || e.typ === 'REQ').forEach(e => { zap(e, w); kill(e, 'cap'); });
        live('inc').forEach(e => { if (e.ch === 'phone') e.ch = 'chat'; });
      }
      if (id === 'flow') { flowBot = { x: agent.x < W / 2 ? W * .75 : W * .25, t: 10, cd: 0 }; say(flowBot.x, AG_Y - 40, '⟳ WORKFLOW ON DUTY', w.c, 11); }
      if (id === 'itam') { live('hw').forEach(e => { zap(e, w); kill(e, 'cap'); }); live('lic').forEach(e => { e.dead = true; count('licOk'); zap(e, w); }); }
      if (id === 'spec' && spec) { spec.xp += 3; spec.boost = 6; ring(spec.x, SPEC_Y, '#c69bff', 80, .6, 4); say(spec.x, SPEC_Y - 26, 'AI TEAMMATE · OVERDRIVE', '#e0ccff', 11); }
      if (id === 'dex') { up.dex = Math.max(1, up.dex); live('sig').forEach(e => { zap(e, w); kill(e, 'cap'); }); live('inc').forEach(e => { e.dex = true; e.hp = Math.max(1, e.hp - 1); }); }
      if (id === 'spm') { if (live('dmd').some(e => !e.good)) beat('spm', 'SPM scores every demand against the strategy: the unaligned project stops before it takes budget and people.', '#e8c27a'); live('dmd').filter(e => !e.good).forEach(e => { zap(e, w); kill(e, 'cap'); }); }
      setTimeout(() => { const done = Math.max(0, before - ents.filter(e => !e.dead).length); if (id !== 'portal' && id !== 'flow' && id !== 'spec') capN[id] = (capN[id] || 0) + done;
        if (teach && teach.id === id && teach.ph === 'wait') { teach.ph = 'done'; teach.t = 3; teach.n = id === 'portal' ? 6 : id === 'flow' ? 5 : id === 'spec' ? 6 : done; } }, 60);
    };

    const teachSetup = (id) => {
      const mid = W / 2, inc = (cat, x, y, o) => { const t = spawnTicket(cat, true, { x, y }); if (t) Object.assign(t, { x, y }, o || {}); return t; };
      if (id === 'kb') for (let k = 0; k < 5; k++) inc(hot, mid - 160 + k * 80, SPAWN_Y + 60 + (k % 2) * 40);
      if (id === 'portal') for (let k = 0; k < 6; k++) inc(k % CATS.length, 60 + k * (W - 120) / 5, SPAWN_Y + 10);
      if (id === 'cmdb') { ents.push({ kind: 'chg', x: mid - 160, y: SPAWN_Y + 80, vy: 24, risky: true, svc: 1, hp: 2, max: 2 }); ents.push({ kind: 'alert', x: mid, y: SPAWN_Y + 60, vy: 60, hp: 1, max: 1 }); for (let k = 0; k < 4; k++) inc(2, mid + 90 + k * 40, SPAWN_Y + 70 + k * 18, { storm: true, root: k === 0 }); storm[2] = true; }
      if (id === 'otto') { const ts = [0, 1, 2].map(k => inc(k, mid - 150 + k * 150, SPAWN_Y + 110, { pri: 4, ch: 'phone' })); ts.forEach(t => t && ents.push({ kind: 'fu', x: t.x + 30, y: t.y - 60, to: t, hp: 1, max: 1 })); }
      if (id === 'flow') for (let k = 0; k < 5; k++) inc(3, agent.x, SPAWN_Y + 20 + k * 34);
      if (id === 'itam') { ents.push({ kind: 'hw', x: 60, y: H * .45, vx: 50, hp: 1, max: 1 }); ents.push({ kind: 'hw', x: 140, y: H * .55, vx: 50, hp: 1, max: 1 }); ents.push({ kind: 'lic', x: mid + 100, y: SPAWN_Y + 60, vy: 44, hp: 1, max: 1 }); ents.push({ kind: 'lic', x: mid + 200, y: SPAWN_Y + 100, vy: 44, hp: 1, max: 1 }); }
      if (id === 'spec') for (let k = 0; k < 6; k++) inc(k % CATS.length, 60 + k * (W - 120) / 5, SPAWN_Y + 60 + (k % 3) * 30);
      if (id === 'dex') for (let k = 0; k < 3; k++) ents.push({ kind: 'sig', x: mid - 160 + k * 160, y: H * .42, cat: 4, t: 0, life: 99, hp: 1, max: 1 });
      if (id === 'spm') for (let k = 0; k < 3; k++) ents.push({ kind: 'dmd', good: false, x: mid - 160 + k * 160, y: SPAWN_Y + 70, vy: 21, hp: 1, max: 1 });
    };
    const deskState = () => {
      const back = ents.filter(e => !e.dead && (e.kind === 'inc' || e.kind === 'cust')).length, low = sla <= Math.max(1, slaMax - 4);
      if (back >= 9 || low || st.breach >= 4) return ['CRITICAL', '#ff5a4a'];
      if (back >= 6 || st.breach >= 2) return ['STRAINED', '#ffb547'];
      if (F.spec && back <= 3 && st.breach === 0) return ['AUTONOMOUS', '#7ad8ff'];
      return ['UNDER CONTROL', '#7dffb0'];
    };
    const kill = (e, src) => {
      if (e.dead) return; e.dead = true;
      if (src !== 'me') fly(e, e.kind === 'alert' ? 'ALERT AUTO-FIXED' : e.kind === 'sig' ? 'FLAGGED EARLY' : e.kind === 'chg' ? (e.risky ? 'CHANGE STOPPED' : 'CHANGE CHECKED') : e.kind === 'dmd' ? 'DEMAND STOPPED' : e.kind === 'aud' ? 'AUDIT CLOSED' : e.kind === 'hw' ? 'ASSET TRACKED' : e.kind === 'cert' ? 'CERT RENEWED' : e.kind === 'fu' ? 'STATUS SHOWN' : e.kind === 'inc' ? (e.root ? 'ROOT CAUSE FIXED' : src === 'ai' ? 'AI TEAMMATE FIXED' : 'RESOLVED BY AI') : 'DONE');
      if (e.kind === 'alert') {
        count('prev'); addPts(120, e.x, e.y - 10); say(e.x, e.y + 14, 'ALERT FIXED', '#ff9a8a');
        FX.burst(e.x, e.y, { n: 12, color: '#ff6a5a', speed: 150, life: .4, size: 2.5, glow: true }); api.beep(500, .07, 'square', .08); return;
      }
      if (e.kind === 'sig') {
        count('prev'); addPts(150, e.x, e.y - 10); say(e.x, e.y + 16, 'FLAGGED EARLY', CATS[e.cat].c);
        ring(e.x, e.y, CATS[e.cat].c, 36, .4, 3); FX.burst(e.x, e.y, { n: 10, color: CATS[e.cat].c, speed: 120, life: .4, size: 2, glow: true }); api.beep(1000, .06, 'triangle', .1); return;
      }
      if (e.kind === 'pre') {
        count('prev'); addPts(100, e.x, e.y - 10); ring(e.x, e.y, '#ffd27a', 30, .35, 2); api.beep(980, .05, 'triangle', .08);
        if (boss && !boss.dead) { boss.shield = Math.max(0, boss.shield - 1); if (boss.shield === 0) { banner('SHIELD DOWN! HIT THE CORE', '#ffd27a', 1.4); FX.flash('#ffd27a', .2, .3); api.haptic(30); } }
        return;
      }
      if (e.kind === 'cert') { count('certOk'); addPts(140, e.x, e.y - 10); say(e.x, e.y + 18, 'RENEWED BY HAND', '#b8e0ff', 9); api.beep(820, .05, 'triangle', .07); return; }
      if (e.kind === 'ext') { count('extH'); addPts(60, e.x, e.y - 10); say(e.x, e.y + 20, 'SWIVEL CHAIR · COPIED BY HAND FROM ' + EXT[e.xi].n, '#c6b8ff', 9); api.beep(560, .05, 'triangle', .06); return; }
      if (e.kind === 'aud') { count(e.ready ? 'audR' : 'audH'); addPts(e.ready ? 120 : 200, e.x, e.y - 10); say(e.x, e.y + 22, e.ready ? 'AUDIT CLOSED IN MINUTES · EVIDENCE FROM HAM · SAM' : 'AUDIT CLOSED BY HAND · WEEKS OF SPREADSHEETS', '#d8c0ff', 9); api.beep(600, .06, 'triangle', .07); return; }
      if (e.kind === 'xls') { count('xlsH'); addPts(40, e.x, e.y - 10); say(e.x, e.y + 16, 'UPDATED BY HAND · ' + XLS[e.xi].n, '#9fe8a8', 9); api.beep(640, .05, 'triangle', .06); return; }
      if (e.kind === 'hw') { count('hwOk'); addPts(80, e.x, e.y - 10); say(e.x, e.y + 16, 'LOGGED · IN STOCK', '#cfd8e8', 9); api.beep(700, .05, 'triangle', .07); return; }
      if (e.kind === 'dmd') {
        if (!e.good) { count('rej'); if (F.spm) beat('spm', 'SPM scores every demand against the strategy: the unaligned project stops before it takes budget and people.', '#e8c27a'); addPts(120, e.x, e.y - 10); say(e.x, e.y + 16, 'REJECTED · BUDGET KEPT', '#7dffb0', 10); }
        else { say(e.x, e.y + 16, F.spm ? 'REJECTED AN ALIGNED IDEA' : 'REJECTED', '#ffd27a', 9); }
        api.beep(600, .05, 'triangle', .07); return;
      }
      if (e.kind === 'chg') {
        if (e.risky) { count('prev'); addPts(180, e.x, e.y - 10); say(e.x, e.y + 16, 'REVIEWED · OUTAGE AVOIDED', '#7dffb0', 10); ring(e.x, e.y, '#7dffb0', 34, .4, 3); }
        else { count('fric'); addPts(30, e.x, e.y - 10); say(e.x, e.y + 16, F.cmdb ? 'LOW RISK: FRICTION, LET IT GO' : 'REVIEWED', '#cfe8ff', 9); }
        api.beep(760, .06, 'triangle', .08); return;
      }
      if (e.kind === 'fu') { addPts(30, e.x, e.y - 8); say(e.x, e.y + 12, 'REPLIED', '#ffd9a0', 9); api.beep(1050, .04, 'triangle', .06); return; }
      if (e.kind === 'cust') {
        count(src === 'me' ? 'man' : 'bot'); addPts(220, e.x, e.y - 10); FX.burst(e.x, e.y, { n: 14, color: BA_C, speed: 140, life: .45, size: 2.5, glow: true }); api.beep(420, .08, 'square', .08); return;
      }
      const c = CATS[e.cat].c, approved = src === 'me' && e.ready;
      if (src === 'me') { combo++; comboT = 2.2; }
      const pts = (5 - e.pri) * 40 * (src === 'me' ? mult() : 1) + (approved ? 150 : 0);
      FX.burst(e.x, e.y, { n: 12, color: approved ? '#7dffb0' : c, speed: 140, life: .45, size: 2.5, glow: true }); ring(e.x, e.y, approved ? '#7dffb0' : c, 30, .3, 2.5); api.beep(approved ? 880 : 300, .07, approved ? 'triangle' : 'square', .08);
      if (!e.extra) handled++;
      if (approved) { count('appr'); count('bot'); say(e.x, e.y + 18, 'APPROVED', '#7dffb0', 12); }
      else count(src === 'me' ? 'man' : 'bot');
      if (src === 'me' && up.ws && e.kind === 'inc') {
        const sim = ents.filter(o => !o.dead && o !== e && o.kind === 'inc' && o.cat === e.cat).length;
        sowI = { cat: e.cat, pri: e.pri, typ: e.typ, sim, kb: F.kb && kb[e.cat] >= 1, ai: F.ai }; sowT = 2.6; count('sow'); if (F.ai) beat('ia', 'AI Assist in the workspace: summary, similar incidents and resolution notes are ready. Less time analysing every ticket.', '#4fe0c4');
      }
      if (F.kb && e.kind === 'inc' && e.typ === 'INC' && kbArt[e.cat] < 10 && lRnd() < (up.ws ? .6 : .4)) {
        gen[e.cat] = Math.min(3, gen[e.cat] + .34); count('gen'); artUp(e.x, e.cat, 'AI KB GENERATION');
        if (Math.abs(gen[e.cat] - Math.round(gen[e.cat])) < .05) say(e.x, e.y + 30, 'NOW ASSIST: ARTICLE DRAFTED · KB SHIELD +', '#7dffb0', 9);
      }
      if (e.kind === 'inc' && e.pri === 1 && !e.extra) {
        const kids = ents.filter(o => !o.dead && o !== e && o.kind === 'inc' && o.cat === e.cat && o.typ === 'INC');
        if (F.cmdb && kids.length) {
          kids.forEach(o => { o.dead = true; if (!o.extra) handled++; count('bot'); count('miK'); FX.burst(o.x, o.y, { n: 8, color: '#ffd27a', speed: 110, life: .4, size: 2, glow: true }); g.strokeStyle = '#ffd27a'; });
          addPts(60 * kids.length); banner('MAJOR INCIDENT RESOLVED · ' + kids.length + ' RELATED ' + (kids.length > 1 ? 'TICKETS' : 'TICKET') + ' CLOSED', '#ffd27a', 1.3); ring(e.x, e.y, '#ffd27a', 90, .6, 3);
        } else if (!F.cmdb && kids.length) say(e.x, e.y + 30, 'RELATED TICKETS? FIND THEM BY HAND', '#ffb0a0', 9);
      }
      if (src === 'ai' && spec) { beat('spec', 'The L1 AI teammate works the queue next to your people, and learns from every fix.', '#c69bff'); spec.xp++; if (spec.xp % 10 === 0) say(spec.x, SPEC_Y - 22, 'AI TEAMMATE: LEARNING', '#d8b8ff', 11); }
      addPts(pts, e.x, e.y - 10);

      if (e.root) {
        const mates = ents.filter(o => !o.dead && o !== e && o.kind === 'inc' && o.cat === e.cat && o.storm);
        mates.forEach(o => { o.dead = true; if (!o.extra) handled++; count(src === 'me' ? 'man' : 'bot'); FX.burst(o.x, o.y, { n: 10, color: c, speed: 130, life: .4, size: 2, glow: true }); });
        addPts(mates.length * 60, e.x, e.y - 28); storm[e.cat] = false;
        kb[e.cat] = Math.min(3, kb[e.cat] + 1); artUp(e.x, e.cat, 'PROBLEM → KB'); say(W / 2, H * .4, 'PROBLEM CLOSED · KB ' + CATS[e.cat].n + ' +1', '#7dffb0', 14);
        FX.shake(6, .3); FX.flash(c, .2, .35); api.haptic(30);
      }
    };
    const arcPick = (k) => {
      const a = ARC[k]; if (!a) return; arcUsed++;
      if (a.id === 'hist') {
        const live = ents.filter(e => !e.dead && e.kind === 'inc');
        const n = CATS.map((_, c) => live.filter(e => e.cat === c).length);
        const c = n.indexOf(Math.max(...n)) >= 0 && Math.max(...n) > 0 ? n.indexOf(Math.max(...n)) : hot;
        const mates = live.filter(e => e.cat === c);
        mates.forEach(o => { o.dead = true; if (!o.extra) handled++; count('bot'); FX.burst(o.x, o.y, { n: 10, color: ARC_C, speed: 130, life: .45, size: 2, glow: true }); });
        storm[c] = false; kb[c] = Math.min(3, kb[c] + 1); gen[c] = Math.min(3, gen[c] + 1); addPts(80 * mates.length + 100);
        say(W / 2, H * .42, 'ACE: PROBLEM OPENED · ' + mates.length + ' ' + CATS[c].n + ' LINKED', ARC_C, 13);
      } else if (a.id === 'kb') {
        const order = CATS.map((_, c) => c).filter(c => kbArt[c] < 10).sort((x, y) => kbArt[x] - kbArt[y]).slice(0, 2);

        order.forEach((c, j) => { kb[c] = Math.min(3, kb[c] + 1); gen[c] = Math.min(3, gen[c] + 1); for (let q = 0; q < 3; q++) artUp(W * (.2 + .15 * q + .3 * j), c, 'ACE · KB GAP FILLED', ARC_C, 40 * q); }); addPts(150);
        say(W / 2, H * .42, order.length ? 'ACE: KB DRAFTS · ' + order.map(c => CATS[c].n).join(' + ') : 'ACE: KNOWLEDGE ALREADY COMPLETE', ARC_C, 13);
      } else {
        const c = hot; catalog[c] = Math.min(2, catalog[c] + 1); addPts(150);
        say(W / 2, H * .42, 'ACE: NEW CATALOG ITEM · ' + CATS[c].n, ARC_C, 13);
      }
      say(W / 2, H * .42 + 22, 'OPTIMISATION LIVE IN MINUTES · BARRIERS STRONGER · TOWARDS OPERATIONAL EXCELLENCE', ARC_C, 10); count('arcO');
      FX.flash(ARC_C, .2, .35); ring(W / 2, H * .45, ARC_C, 220, .7, 5); chime(); api.haptic(25);
      state = 'play';
    };
    const deploy = () => {
      built = true; let n = 0;
      ents.forEach(o => { if (!o.dead && o.kind === 'cust') { o.dead = true; n++; count('bot'); FX.burst(o.x, o.y, { n: 12, color: BA_C, speed: 130, life: .45, size: 2, glow: true }); } });
      addPts(300 + 100 * n); say(W / 2, H * .42, 'APP DEPLOYED · ' + CUST + (n ? ' · ' + n + ' RESOLVED' : ''), BA_C, 13);
      FX.flash(BA_C, .2, .35); ring(W / 2, H * .45, BA_C, 220, .7, 5); chime(); api.haptic(25); state = 'play';
    };
    const bossDie = () => {
      boss.dead = true; addPts(3000 + wave * 200, boss.x, boss.y);
      FX.burst(boss.x, boss.y, { n: 80, color: '#ffd27a', speed: 300, life: 1.1, size: 4, glow: true }); ring(boss.x, boss.y, '#ffd27a', 200, .9, 6); FX.shake(14, .7); FX.flash('#ffffff', .35, .6); api.haptic(60);
      ents.forEach(o => { if (!o.dead) { o.dead = true; FX.burst(o.x, o.y, { n: 8, color: '#ffd27a', speed: 100, life: .35, size: 2 }); } });
      handled = quota; kb = kb.map(k => Math.min(3, k + 1));
      say(W / 2, H * .4, 'ROOT CAUSE FOUND IN THE SERVICE GRAPH', '#7dffb0', 12);
    };
    const enriched = (e) => e.kind === 'inc' && up.dex > 0;
    const HB = { xls: [34, 14], aud: [48, 20], ext: [44, 16], cert: [16, 15], hw: [18, 12], lic: [0, 0], dmd: [25, 16], chg: [24, 16], fu: [9, 8], cust: [25, 16], inc: [22, 16], alert: [13, 13], sig: [15, 13], pre: [11, 11], boss: [46, 34] };
    const deskY = () => (F.ai ? OT_Y : KB_Y) + 12;
    const hitCheck = (b) => {
      for (const e of ents) {
        if (e.dead || (e.kind === 'inc' && e.y < deskY() && !e.teach) || e.kind === 'lic' || (e.kind === 'sig' && !up.dex) || (['cust', 'chg', 'hw', 'dmd', 'cert'].includes(e.kind) && b.src !== 'me') || (e.kind === 'fu' && b.src !== 'me' && b.src !== 'ai')) continue;
        const [hw, hh] = HB[e.kind];
        if (Math.abs(b.x - e.x) < hw && Math.abs(b.y - e.y) < hh) {
          b.dead = true; FX.burst(b.x, b.y, { n: 4, color: '#ffffff', speed: 80, life: .2, size: 2 });
          if (e.kind === 'boss') {
            if (e.shield > 0) { api.beep(160, .04, 'square', .05); say(b.x, b.y - 6, 'SHIELD', '#ffd27a', 9); return; }
            e.hp--; api.beep(220, .05, 'square', .08); if (e.hp <= 0) bossDie(); return;
          }

          if (b.src === 'ai' && e.kind === 'inc' && e.pri < (up.spec >= 3 ? 2 : 3)) { if (!e.ready) { e.ready = true; say(e.x, e.y - 22, 'FIX READY', '#7dffb0', 10); api.beep(1200, .05, 'sine', .07); } return; }
          if (b.src === 'me' && e.ready) { kill(e, 'me'); return; }
          e.hp--; if (b.src === 'me' && up.ws && e.kind === 'inc' && F.kb && kb[e.cat] >= 1 && e.hp > 0 && !e.kbHint) { e.kbHint = true; e.hp--; say(e.x, e.y - 22, 'SOW: KB ARTICLE SUGGESTED', '#4fe0c4', 9); }
          if (e.hp <= 0) kill(e, b.src); else api.beep(200, .05, 'square', .08);
          return;
        }
      }
    };
    const takeDown = (k, why) => {
      const sv = SVC[k], restore = F.flow ? 4 : F.cmdb ? 6 : 12;
      svcDown[k] = Math.max(svcDown[k], restore);
      say(svcX(k), SLA_Y - 34, sv.n + ' DOWN' + (why ? ' · ' + why : ''), '#ff5a4a', 13);
      const made = [];
      for (let j = 0; j < 3; j++) { const t = spawnTicket(sv.cat, true, { x: svcX(k), y: SPAWN_Y }); if (t) made.push(t); }
      if (F.ai) { count('fuAv', 3); say(W / 2, PORTAL_Y + 26, 'AVA: OUTAGE NOTICE SENT TO USERS', '#9ff7e6', 11); }
      else made.forEach(t => ents.push({ kind: 'fu', x: Math.max(16, Math.min(W - 16, t.x + (Math.random() - .5) * 140)), y: SPAWN_Y + 6, to: t, hp: 1, max: 1 }));
    };
    const miss = (e, outage) => {
      e.dead = true; sla--; combo = 0;
      if (outage) { count('out'); say(e.x, SLA_Y - 14, 'OUTAGE!', '#ff5a4a', 15); FX.flash('#ff3a2a', .3, .45); FX.shake(10, .4); if (e.kind === 'alert' || e.kind === 'chg' || e.kind === 'cert') takeDown(e.svc !== undefined ? e.svc : svcAt(e.x), e.kind === 'chg' ? 'CAUSED BY A CHANGE' : e.kind === 'cert' ? 'CERTIFICATE EXPIRED' : ''); }
      else { if (!F.portal) beat('sla', 'SLA missed: this is the manual Monday many teams still live today.', '#ff9a7a'); count('breach'); say(e.x, SLA_Y - 14, 'SLA!', '#ff7a7a', 14); FX.flash('#ff5a4a', .2, .35); FX.shake(7, .3); }
      api.haptic(40); api.beep(90, .4, 'sawtooth', .22); ring(e.x, SLA_Y, '#ff5a4a', 60, .5, 4);
      if (wave <= 3 && mode !== 'monday') sla = Math.max(1, sla);
      if (sla <= 0 && mode !== 'monday') { state = 'over'; cardT = 0; api.beep(60, .8, 'sawtooth', .3); }
    };
    const endWave = () => {
      if (mode !== 'monday') hist.push({ ...st, w: wave, hand: st.man, plat: st.def + st.bot + st.appr + st.prev, miss: st.breach + st.out });
      if (mode === 'monday') {
        mondays[monday - 1] = { ...st };
        if (monday === 1) startMonday(2); else { state = 'compare'; cardT = 0; chime(); }
        return;
      }
      state = 'summary'; sumT = 3.4; okrPage = false; addPts(200 + wave * 40);
      const zero = st.breach === 0 && st.out === 0;
      if (zero) { zeroDays++; addPts(400 * act()); FX.flash('#7dffb0', .25, .4); setTimeout(chime, 200); }
      api.beep(660, .25, 'triangle', .15);
    };
    const afterSummary = () => {
      const lastOfAct = (wave === 4 || wave === 7 || wave === 12);
      if (lastOfAct) { showCard(CARD['p' + actOf(wave)], () => (mode === 'act' && stopAct === actOf(wave) ? (state = 'title') : openUpgrade())); return; }
      if (isBoss() && !won) { won = true; state = 'victory'; cardT = 0; return; }
      openUpgrade();
    };
    const openUpgrade = () => {
      const avail = UPG.filter(u => (!u.need || featsAt(wave + 1)[u.need] || F[u.need]) && up[u.id] < u.max);
      const nu = avail.find(u => !up[u.id]) || avail.sort((a, b) => up[a.id] - up[b.id])[0];
      choices = nu ? [nu] : []; sel = 0; state = 'upgrade'; cardT = 0;
      if (!choices.length) { wave++; enterWave(); }
    };

    const autoPilot = () => {
      const pool = ents.filter(e => !e.dead && e.kind !== 'boss' && (e.kind !== 'inc' || e.y > deskY() - 40) && e.kind !== 'lic' && (e.kind !== 'sig' || up.dex) && !(e.kind === 'dmd' && (e.good ? F.spm : !F.spm)) && !(e.kind === 'chg' && F.cmdb && !e.risky));
      const ct = ents.find(e => !e.dead && e.kind === 'cert' && e.t > e.life * .4); if (ct) return { x: ct.x, fire: true };
      const lic = ents.find(e => !e.dead && e.kind === 'lic' && e.y > H * .55); if (lic) return { x: lic.x, fire: false };
      const ready = pool.filter(e => e.ready);
      if (arcTok && arcTok.y > H * .4) return { x: arcTok.x, fire: true };
      if (buildTok && buildTok.y > H * .4) return { x: buildTok.x, fire: true };
      const tg = (ready.length ? ready : pool).sort((a, b) => b.y - a.y)[0];
      return { x: tg ? tg.x : W / 2, fire: !!tg };
    };

    const update = (dt) => {
      if (spot) { spot.t += dt; if (spot.e && !spot.e.dead) { spot.x = spot.e.x; spot.y = spot.e.y; } if (spot.t >= spot.dur) spot = null; else dt *= .06; }
      flyers.forEach(q => { q.t += dt / (spot ? .06 : 1); if (!q.done && q.t >= 1.05) { q.done = true; tray.n++; tray.fx = .45; } }); flyers = flyers.filter(q => q.t < 1.1); tray.fx = Math.max(0, tray.fx - dt / (spot ? .06 : 1));
      time += dt;

      if (state !== 'play') idleT += dt;
      const selfP = idleT > 4;
      stars.forEach(s => { s.y += s.s * 10 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
      if (state === 'arc') { cardT += dt; if ((mode === 'monday' || (selfP && !tell)) && cardT > 3.5) arcPick(2); return; }
      if (state === 'build') { cardT += dt; if ((mode === 'monday' || (selfP && !tell)) && cardT > 4.5) deploy(); return; }
      if (state === 'switch') { cardT += dt; if (cardT > SW_T()) { const n = swNext; swNext = null; if (n) n(); } return; }
      if (state === 'card' || state === 'over' || state === 'victory' || state === 'compare' || state === 'close' || state === 'title' || state === 'upgrade') { cardT += dt; if (state === 'upgrade' && !tell && idleT > 2.5 && cardT > 2.5) pick(0);
        else if (state === 'card' && !tell && idleT > 6 && cardT > 6) advance();
        else if ((state === 'over' || state === 'victory' || state === 'compare' || state === 'close') && !tell && idleT > 14 && cardT > 14) advance();
        else if (state === 'title' && idleT > 12 && cardT > 12) { menuSel = 1; begin(1, true); }
        return; }
      if (state === 'summary') { if ((idleT > 2.5 && !tell) || mode === 'monday') { sumT -= dt; if (sumT <= 0) afterSummary(); } return; }
      if (state !== 'play') return;
      if (!beatCur && beatQ.length) beatCur = beatQ.shift(); if (beatCur && (beatCur.t += dt) > (beatQ.length ? 4 : 6)) beatCur = null;
      bannerT = Math.max(0, bannerT - dt); rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < r.life); ghosts.forEach(q => q.t += dt); ghosts = ghosts.filter(q => q.t < 1.1);
      arts.forEach(a => { a.t += dt; a.y -= 260 * dt; if (!a.hit && a.y <= KB_Y) { a.hit = true; beat(a.c === ARC_C ? 'arcKb' : 'kbA', a.c === ARC_C ? 'Ace found the knowledge gaps and filled them: the weakest topics get covered first.' : 'AI drafts the article from the ticket the desk just solved: the shield is built from below.', a.c === ARC_C ? ARC_C : '#7dffb0'); kbArt[a.cat] = Math.min(10, kbArt[a.cat] + 1); kbFx = .6; BARS.kb.pop = .6; ring(a.x, KB_Y, '#7dffb0', 40, .45, 3); say(a.x, KB_Y + 16, '+ ' + a.lbl + ' · SHIELD STRONGER', '#7dffb0', 9); api.beep(980, .05, 'triangle', .05); } }); arts = arts.filter(a => !a.hit); Object.values(BARS).forEach(b => { b.pop = Math.max(0, (b.pop || 0) - dt); });
      beams.forEach(b => b.t += dt); beams = beams.filter(b => b.t < .5);
      bT = Math.max(0, bT - dt); bCD = Math.max(0, bCD - dt); agent.inv = Math.max(0, agent.inv - dt);
      comboT -= dt; if (comboT <= 0) combo = 0;
      if (teach) { teach.t += dt; if (teach.ph === 'done' && (teach.t -= 2 * dt) <= 0) teach = null; if (teach && teach.ph === 'wait' && teach.t > TEACH_T()) fireW(teach.id); }
      const slow = teach && teach.ph === 'wait' ? 0 : bT > 0 && !F.spec ? .35 : 1;

      const touching = held.left || held.right || held.a || held.b || target || touchFire;
      idleT = touching ? 0 : idleT + dt; auto = idleT > (tell ? .8 : 2.5);
      const ap = auto ? autoPilot() : null;
      const mx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      if (target) agent.x += Math.max(-300 * dt, Math.min(300 * dt, target.x - agent.x));
      if (ap) agent.x += Math.max(-240 * dt, Math.min(240 * dt, ap.x - agent.x));
      agent.x += mx * 260 * dt; agent.x = Math.max(22, Math.min(W - 22, agent.x));
      fireT -= dt;
      if ((held.a || touchFire || (ap && ap.fire) || true ) && fireT <= 0) { bolts.push({ x: agent.x, y: AG_Y - 16, src: 'me' }); fireT = .26 * Math.pow(.8, up.assist) * (up.ws ? 1 : 1.2) * (onCall() ? 1.45 : 1) * (ents.some(o => !o.dead && o.kind === 'aud' && !o.ready) ? 1.25 : 1); api.beep(820, .035, 'square', .06); }
      Object.keys(wCd).forEach(k => { wCd[k] = Math.max(0, wCd[k] - dt); }); portalT = Math.max(0, portalT - dt); Object.values(BARS).forEach(b => { for (let k = 0; k < NT; k++) b.crack[k] = Math.max(0, b.crack[k] - dt); }); knownT = knownT.map(t => Math.max(0, t - dt)); sowT = Math.max(0, sowT - dt); kbFx = Math.max(0, kbFx - dt); otFx = Math.max(0, otFx - dt); catFx = Math.max(0, catFx - dt);
      Object.keys(capFx).forEach(k => { capFx[k] = Math.max(0, capFx[k] - dt); });
      if (!teach) { wAutoT -= dt; if (wAutoT <= 0) { wAutoT = .8; const r = arsenal().filter(w => !(wCd[w.id] > 0) && useful(w.id)).sort((x, y) => (capLast[x.id] ?? -1) - (capLast[y.id] ?? -1)); if (r.length) fireW(r[0].id); } }
      if (flowBot) { flowBot.t -= dt; flowBot.cd -= dt; if (flowBot.cd <= 0 && ents.some(e => !e.dead && (e.kind === 'inc' || e.kind === 'alert') && Math.abs(e.x - flowBot.x) < 26)) { bolts.push({ x: flowBot.x, y: AG_Y - 4, src: 'bot' }); capN.flow = (capN.flow || 0) + 1; flowBot.cd = .45; } if (flowBot.t <= 0) flowBot = null; }
      if (false) {
        if (F.spec && spec) { bT = 5; bCD = 8; spec.xp += 3; spec.boost = 5; ring(spec.x, SPEC_Y, '#c69bff', 80, .6, 4); api.beep(520, .2, 'sine', .12); say(spec.x, SPEC_Y - 26, 'FEEDBACK: THE SPECIALIST IMPROVES', '#e0ccff', 11); }
        else { bT = 3; bCD = 9; ring(W / 2, H / 2, '#7ad8ff', 260, .6, 5); FX.flash('#7ad8ff', .2, .25); api.beep(240, .3, 'sine', .14); say(W / 2, H * .45, 'WAR ROOM: TIME SLOWED', '#9fe8ff', 13); }
      }

      while (botT.length < up.flow) botT.push(Math.random());
      for (let k = 0; k < up.flow; k++) {
        const bx = W * (k + 1) / (up.flow + 1); botT[k] -= dt;
        if (botT[k] <= 0 && ents.some(e => !e.dead && (e.kind === 'inc' || e.kind === 'alert') && Math.abs(e.x - bx) < 24)) { bolts.push({ x: bx, y: AG_Y - 4, src: 'bot' }); botT[k] = 1.5 * Math.pow(.85, up.assist); }
        else if (botT[k] <= 0) botT[k] = .25;
      }

      if (spec && up.spec > 0) {
        spec.boost = Math.max(0, spec.boost - dt);
        const solo = up.spec >= 3 ? 2 : 3;

        const far = e => Math.abs(e.x - agent.x) > 70;
        const live = ents.filter(e => !e.dead && (e.kind === 'inc' || e.kind === 'fu') && e.y < SLA_Y - 6 && (e.kind !== 'inc' || e.y > deskY() - 30) && far(e));
        const tg = live.filter(e => e.kind === 'fu' || e.pri >= solo).sort((a, b) => b.y - a.y)[0] || live.filter(e => !e.ready).sort((a, b) => b.y - a.y)[0];
        const home = agent.x < W / 2 ? W * .75 : W * .25;
        const tx = tg ? tg.x : home, sp = (170 + 40 * up.spec) * (spec.boost ? 1.6 : 1);
        spec.x += Math.max(-sp * dt, Math.min(sp * dt, tx - spec.x));
        if (Math.abs(spec.x - agent.x) < 34) spec.x += (spec.x < agent.x ? -1 : 1) * 120 * dt;
        spec.x = Math.max(22, Math.min(W - 22, spec.x));
        spec.cd -= dt;
        if (tg && Math.abs(tg.x - spec.x) < 14 && spec.cd <= 0) { bolts.push({ x: spec.x, y: AG_Y - 16, src: 'ai', ai: true }); spec.cd = 1.05 * Math.pow(.8, up.spec - 1) * Math.max(.6, 1 - spec.xp * .015) * (spec.boost ? .6 : 1); api.beep(1300, .03, 'sine', .05); }
      }
      bolts.forEach(b => b.y -= 520 * dt);
      bolts.forEach(b => { if (!b.dead) hitCheck(b); }); bolts = bolts.filter(b => !b.dead && b.y > PORTAL_Y);

      { const C = ents.filter(e => !e.dead && (e.kind === 'inc' || e.kind === 'chg' || e.kind === 'dmd' || e.kind === 'cust' || e.kind === 'alert' || e.kind === 'cert' || e.kind === 'sig'));
        for (let a = 0; a < C.length; a++) for (let b = a + 1; b < C.length; b++) { const p = C[a], q = C[b], dx = q.x - p.x, dy = q.y - p.y;
          if (Math.abs(dx) < 62 && Math.abs(dy) < 40) { const push = (62 - Math.abs(dx)) * 4 * dt * (dx >= 0 ? 1 : -1); p.x = Math.max(28, Math.min(W - 28, p.x - push)); q.x = Math.max(28, Math.min(W - 28, q.x + push)); } } }

      if (rushT > 0 && !teach) rushT -= dt;
      const open = teach ? false : mode === 'monday' ? mondayT > 0 : mode !== 'monday' && !isBoss() ? rushT > 0 : spawnedN < quota;
      spawnT -= dt;
      if (spawnT <= 0 && !isBoss() && open) {
        const cat = pickCat(), n = sRnd() < .3 ? 2 + (sRnd() < .5 ? 1 : 0) : 1;
        for (let k = 0; k < n && spawnedN < quota; k++) spawnTicket(cat);
        spawnT = (mode === 'monday' ? 1.25 : .85) * (n > 1 ? 1.5 : 1);
      }
      if (!isBoss() && open) {

        agT -= dt;
        if (agT <= 0) {
          agT = Math.max(.9, 1.6 - (up.spec || 0) * .2);
          const live = ents.filter(o => !o.dead && o.y > SPAWN_Y + 10 && o.y < SLA_Y - 20 && (o.kind !== 'inc' || o.y > deskY()));
          AGENTS.forEach(a => {
            if (!a.on()) return;
            if (a.id === 'itsm') { const t = live.find(o => o.kind === 'inc' && !o.triaged); if (t) { t.triaged = true; count('agI'); agHit(a, t); beat('agI', 'The ITSM AI agent triages and routes the ticket, AI Assist summarises it: the analyst starts from the summary, not from the raw ticket.', a.c); if (t.hp > 1) { t.hp--; say(t.x, t.y - 22, 'ITSM AI AGENT: TRIAGED · ROUTED · SUMMARY READY', a.c, 9); } else { say(t.x, t.y - 22, 'ITSM AI AGENT: RESOLVED END TO END', a.c, 9); kill(t, 'cap'); } ring(t.x, t.y, a.c, 26, .35, 2); } }
            if (a.id === 'itom') { const t = live.find(o => o.kind === 'alert'); if (t) { t.dead = true; fly(t, 'ROOT CAUSE FOUND'); count('agO'); count('prev'); agHit(a, t); beat('agO', 'The ITOM AI agent investigates the alert and attaches the root cause: no war room needed.', a.c); say(t.x, t.y - 16, 'ITOM AI AGENT: ALERT INVESTIGATED · ROOT CAUSE ATTACHED', a.c, 9); ring(t.x, t.y, a.c, 30, .4, 2); } }
            if (a.id === 'dex') { const t = live.find(o => o.kind === 'inc' && !o.dexA && (o.cat === 0 || o.cat === 3 || o.cat === 4)); if (t) { t.dexA = true; t.dex = true; t.hp = Math.max(1, t.hp - 1); count('agD'); agHit(a, t); beat('agD', 'DEX flags the PC issue early and adds device context to the incident: troubleshooting starts with the facts.', a.c); say(t.x, t.y - 22, 'DEX AI AGENT: DEVICE DIAGNOSIS ADDED', a.c, 9); } }
          });
        }

        extT -= dt;
        if (extT <= 0) {
          extT = 11 * (.7 + sRnd() * .6); const xi = Math.floor(sRnd() * EXT.length), x = 60 + sRnd() * (W - 120), x0 = EXT[xi];
          if (x0.ai ? F.spec : F.flow) { count('extA'); say(x, PORTAL_Y + 78, x0.ai ? 'A2A: EXTERNAL AI AGENT ORCHESTRATED · ANSWER CHECKED BY YOUR AGENT' : 'WORKFLOW DATA FABRIC: ' + x0.n + ' ' + x0.d + ' LIVE · NO COPY', '#c6b8ff', 10); ring(x, PORTAL_Y + 70, '#c6b8ff', 34, .45, 2); }
          else ents.push({ kind: 'ext', xi, x, y: SPAWN_Y, vy: 20 + wave, hp: 3, max: 3 });
        }
        xlsT -= dt;
        if (xlsT <= 0) {
          xlsT = 8 * (.7 + sRnd() * .6); const xi = Math.floor(sRnd() * XLS.length), x = 40 + sRnd() * (W - 80);
          if (F[XLS[xi].by]) { if (!xlsSaid[xi]) { xlsSaid[xi] = true; count('xlsR'); say(W / 2, PORTAL_Y + 46, XLS[xi].n + ' RETIRED → ' + XLS[xi].to, '#9fe8a8', 12); } }
          else ents.push({ kind: 'xls', xi, x, y: SPAWN_Y, vy: 24 + wave, hp: 2, max: 2 });
        }
      }
      if (!isBoss() && open) {
        audT -= dt;
        if (audT <= 0) {
          audT = 18 * (.8 + sRnd() * .4);
          if (!ents.some(o => !o.dead && o.kind === 'aud')) ents.push(F.itam ? { kind: 'aud', ready: true, x: 80 + sRnd() * (W - 160), y: SPAWN_Y + 20, vy: 16, hp: 1, max: 1 } : { kind: 'aud', x: 80 + sRnd() * (W - 160), y: SPAWN_Y + 20, vy: 11, hp: 7, max: 7 });
        }
      }
      if (asOn() && !isBoss() && open) {
        assetT -= dt;
        if (assetT <= 0) {
          assetT = 6.5 * (.7 + sRnd() * .6);
          const hw = sRnd() < .5, y = SPAWN_Y + 70 + sRnd() * (SLA_Y - SPAWN_Y - 190), lx = 30 + sRnd() * (W - 60);
          if (hw) { if (F.itam) { count('hwOk'); say(40, y, 'HAM: LAPTOP BACK IN STOCK', '#cfd8e8', 9); } else ents.push({ kind: 'hw', x: -20, y: AG_Y - 30, vx: 50 + wave * 2, hp: 1, max: 1 }); }
          else { if (F.itam) { count('licOk'); say(lx, PORTAL_Y + 26, sRnd() < .5 ? 'SAM: UNUSED LICENCE RECLAIMED' : 'SAM: LICENCE REALLOCATED TO A NEW HIRE', '#d8c0ff', 9); } else ents.push({ kind: 'lic', x: lx, y: SPAWN_Y, vy: 44, hp: 1, max: 1 }); }
        }
      }
      if (dmdOn() && !isBoss() && open) {
        dmdT -= dt;
        if (dmdT <= 0) { dmdT = 8 * (.7 + sRnd() * .6); const good = sRnd() < .5, x = 40 + sRnd() * (W - 80); count('dmd'); ents.push({ kind: 'dmd', good, x, y: SPAWN_Y, vy: 21 + wave, hp: 1, max: 1 }); }
      }
      if (certOn() && !isBoss() && open) {
        certT -= dt;
        if (certT <= 0) {
          certT = 9 * (.7 + sRnd() * .6); const k = Math.floor(sRnd() * SVC.length), x = svcX(k) + (sRnd() - .5) * W / SVC.length * .5, y = SPAWN_Y + 40 + sRnd() * 90; count('cert');
          if (F.flow) { count('certOk'); say(x, y, 'WORKFLOW: CERTIFICATE RENEWED · EVIDENCE SAVED', '#b8e0ff', 9); }
          else ents.push({ kind: 'cert', svc: k, x, y, t: 0, life: 8, hp: 2, max: 2 });
        }
      }
      if (chgOn() && !isBoss() && open) {
        chgT -= dt;
        if (chgT <= 0) {
          chgT = 6.5 * (.7 + sRnd() * .6);
          const k = Math.floor(sRnd() * SVC.length), risky = sRnd() < .45, x = svcX(k) + (sRnd() - .5) * W / SVC.length * .5;
          const hp = !F.cmdb ? 2 : risky ? (F.ai ? 1 : 2) : 1;
          count('chg');
          if (F.flow && !risky) { count('chgOk'); count('ttm'); say(x, PORTAL_Y + 46, 'AUTOMATED CHANGE · ' + SVC[k].chg + ' LIVE IN MINUTES', '#ffb86b', 10); ring(x, PORTAL_Y + 36, '#ffb86b', 30, .4, 2); }
          else ents.push({ kind: 'chg', x, y: SPAWN_Y, vy: 24 + wave, risky, svc: k, hp, max: hp });
        }
      }
      for (let k = 0; k < SVC.length; k++) if (svcDown[k] > 0) { svcDown[k] = Math.max(0, svcDown[k] - dt); count('dn', dt); if (!svcDown[k]) say(svcX(k), SLA_Y - 30, SVC[k].n + ' RESTORED', '#7dffb0', 11); }
      if (alertsOn() && !isBoss() && open) {
        alertT -= dt;
        if (alertT <= 0) {
          alertT = Math.max(2.5, 5.8 - (wave - 4) * .35) * (.7 + sRnd() * .6);
          const x = 30 + sRnd() * (W - 60);

          if (F.flow && lRnd() < .15 + up.aiops * .2) { const sv = SVC[Math.floor(lRnd() * SVC.length)]; count('prev'); count('aiP'); knownT[sv.cat] = 5; beat('aiops', 'AIOps sees the alert and the CMDB knows what it touches: the outage is fixed before anyone calls.', '#ffd27a');
            say(x, PORTAL_Y + 30, 'AIOPS: ANOMALY ON ' + sv.n + ' · FIXED BEFORE IMPACT', '#ffb0a0', 10); ring(x, PORTAL_Y + 20, '#ffb0a0', 40, .5, 2.5); }
          else if (lRnd() < up.aiops * .25) { count('prev'); say(x, PORTAL_Y + 14, 'CORRELATED', '#ffb0a0'); ring(x, PORTAL_Y, '#ff6a5a', 28, .35, 2); }
          else ents.push({ kind: 'alert', x, y: SPAWN_Y, vy: 60 + wave * 3, hp: 1, max: 1 });
        }
      }
      if (sigsOn() && !isBoss() && open) {
        sigT -= dt;
        if (sigT <= 0) {
          sigT = 4.5 * (.7 + sRnd() * .6);
          ents.push({ kind: 'sig', x: 34 + sRnd() * (W - 68), y: SPAWN_Y + 50 + sRnd() * (SPEC_Y - SPAWN_Y - 120), cat: pickCat(), t: 0, life: 4.5 + 1.2 * Math.max(0, up.dex - 1), hp: 1, max: 1 });
          if (up.dex) { const sg = ents[ents.length - 1]; say(sg.x, sg.y - 20, 'DEX: ' + CATS[sg.cat].warn, '#cfe8ff', 9); }
        }
      }
      if (mode === 'monday') { mondayT -= dt; momTick(); }

      if (open && !arcTok && arcT < 1e8) { arcT -= dt; if (arcT <= 0) { arcT = 1e9; arcTok = { x: 40 + Math.random() * (W - 80), y: SPAWN_Y, t: 0 }; banner('ACE JOLLY: CATCH IT', ARC_C, 1.2); api.beep(1320, .08, 'triangle', .1); } }
      if (open && !isBoss()) {
        fuT -= dt;
        if (fuT <= 0) {
          fuT = (F.portal ? 4.5 : 2.6) * (.7 + Math.random() * .6);
          const open2 = ents.filter(e => !e.dead && e.kind === 'inc' && e.y < SLA_Y - 70);
          const t = open2[Math.floor(Math.random() * open2.length)];
          if (t) {
            const r = Math.random();
            if (F.ai && r < .8) { count('fuAv'); say(t.x, t.y - 22, 'AVA: STATUS SHARED', '#9ff7e6', 9); }
            else if (F.portal && r < .5) { count('fuAv'); say(t.x, t.y - 22, 'STATUS SEEN IN THE PORTAL', '#7ad8ff', 9); }
            else ents.push({ kind: 'fu', x: Math.max(16, Math.min(W - 16, t.x + (Math.random() - .5) * 120)), y: SPAWN_Y, to: t, hp: 1, max: 1 });
          }
        }
      }
      if (open && custT < 1e8) {
        custT -= dt;
        if (custT <= 0) {
          custT = 5.5 * (.7 + sRnd() * .6); const x = 40 + sRnd() * (W - 80); count('sp');
          if (built) { count('bot'); say(x, PORTAL_Y + 14, CUST + ' APP ✓', BA_C); ring(x, PORTAL_Y, BA_C, 28, .35, 2); }
          else ents.push({ kind: 'cust', x, y: SPAWN_Y, vy: 16 + wave * 1.5, hp: 3, max: 3 });
        }
      }
      if (open && !built && !buildTok && buildT < 1e8) { buildT -= dt; if (buildT <= 0) { buildT = 1e9; buildTok = { x: 40 + Math.random() * (W - 80), y: SPAWN_Y, t: 0 }; banner('BUILD AGENT JOLLY: CATCH IT', BA_C, 1.2); api.beep(1180, .08, 'triangle', .1); } }
      if (buildTok) {
        buildTok.y += 46 * dt; buildTok.t += dt;
        if (Math.abs(buildTok.x - agent.x) < 30 && Math.abs(buildTok.y - AG_Y) < 28) { buildTok = null; state = 'build'; cardT = 0; FX.flash(BA_C, .15, .3); return; }
        if (buildTok.y > H - 20) buildTok = null;
      }
      if (arcTok) {
        arcTok.y += 46 * dt; arcTok.t += dt;
        if (Math.abs(arcTok.x - agent.x) < 30 && Math.abs(arcTok.y - AG_Y) < 28) {
          arcTok = null; arcSel = 0; FX.flash(ARC_C, .15, .3);
          const go = () => { state = 'arc'; cardT = 0; };
          if (!arcSeen) { arcSeen = true; showCard(CARD.arc, go); } else go();
          return;
        }
        if (arcTok.y > H - 20) arcTok = null;
      }
      if (isBoss() && !boss && open) {
        spawnedN = quota; count('sp');
        const hp = 16 + wave; boss = { kind: 'boss', x: W / 2, y: SPAWN_Y + 34, hp, max: hp, shield: 6, smax: 6, dir: 1 }; ents.push(boss);
      }
      if (boss && !boss.dead) {
        boss.x += boss.dir * 38 * slow * dt; if (boss.x > W - 56) boss.dir = -1; if (boss.x < 56) boss.dir = 1;
        preT -= dt * slow; if (preT <= 0) { preT = Math.max(1.1, 1.8 - (wave - 7) * .05); ents.push({ kind: 'pre', x: boss.x + (Math.random() - .5) * 60, y: boss.y + 30, vy: 32 + wave, ph: Math.random() * 6, hp: 1, max: 1 }); }
        minionT -= dt * slow; if (minionT <= 0) { minionT = Math.max(1.5, 3 - (wave - 7) * .05); spawnTicket(Math.random() < .5 ? hot : pickCat(), true, { x: boss.x, y: boss.y + 30 }); }
      }

      ents.forEach(e => {
        if (e.dead) return;
        if (e.kind === 'inc' && !e.otChk && e.y >= OT_Y && e.typ === 'INC' && !e.extra && !e.teach && F.ai) {
          e.otChk = true;
          if (barrier(BARS.ot, e)) {
            e.dead = true; handled++; count('def'); count('otB'); if (e.ch0 === 'mail') count('mlS'); ghost(BARS.ot, e, e.cat === 1 || e.cat === 2 ? 'SELF-HEALED' : 'ANSWERED'); addPts(30); otFx = .5;
            if (e.ch0 === 'mail') beat('mailO', 'Ava answers the email from knowledge: the desk never sees it.', '#9ff7e6'); else beat('ot', 'Ava + AI Search answer first, and known fixes run on their own: the barrier is AI.', '#9ff7e6');
            say(e.x, OT_Y - 14, (e.ch0 === 'mail' ? 'AVA ✓ EMAIL ANSWERED · ' : e.cat === 1 || e.cat === 2 ? 'AVA ✓ SELF-HEALED · ' : 'AVA + AI SEARCH ✓ · ') + CATS[e.cat].n, '#9ff7e6', 10);
            ring(e.x, OT_Y, '#9ff7e6', 34, .4, 2.5); FX.burst(e.x, OT_Y, { n: 10, color: '#9ff7e6', speed: 120, life: .4, size: 2, glow: true }); api.beep(820, .05, 'triangle', .06);
            return;
          }
        }
        if (e.kind === 'inc' && !e.kbChk && e.y >= KB_Y && e.typ === 'INC' && !e.extra && !e.teach) {
          e.kbChk = true;
          if (barrier(BARS.kb, e)) {
            e.dead = true; handled++; count('def'); count('kbB'); if (e.ch0 === 'mail') count('mlS'); ghost(BARS.kb, e, 'ARTICLE'); addPts(30); kbFx = .5;
            beat('kbS', 'Yesterday\'s solved ticket is today\'s article: it solves this one before anyone works it.', '#7dffb0');
            say(e.x, KB_Y - 14, 'KB ✓ ' + CATS[e.cat].n + ' · SOLVED WITH ARTICLE', '#7dffb0', 10);
            ring(e.x, KB_Y, '#7dffb0', 34, .4, 2.5); FX.burst(e.x, KB_Y, { n: 10, color: '#7dffb0', speed: 120, life: .4, size: 2, glow: true }); api.beep(760, .05, 'triangle', .06);
            return;
          }
          if (BARS.kb.crack[tileK(BARS.kb, e.x)] > 2.4) say(e.x, KB_Y + 14, 'NO ARTICLE · ' + CATS[e.cat].n, 'rgba(255,170,150,.9)', 9); e.y += 1;
        }
        if (e.kind === 'inc') { e.y += e.vy * (e.storm ? 1.35 : 1) * slow * dt; e.x += Math.sin(time * 1.5 + e.ph) * 8 * slow * dt; e.x = Math.max(22, Math.min(W - 22, e.x)); if (e.y > SLA_Y) miss(e, false); }
        else if (e.kind === 'alert') { e.y += e.vy * slow * dt; if (e.y > SLA_Y) miss(e, true); }
        else if (e.kind === 'cert') { e.t += dt * slow; if (e.t >= e.life) { count('gap'); miss(e, true); } }
        else if (e.kind === 'ext') { e.y += e.vy * slow * dt; if (e.y > SLA_Y) { e.dead = true; count('extO'); combo = 0; say(e.x, SLA_Y - 14, 'DATA NOT SYNCED · ' + EXT[e.xi].n, '#ff9a8a', 10); } }
        else if (e.kind === 'aud') { e.y += e.vy * slow * dt; count('audS', dt); if (e.y > SLA_Y) { e.dead = true; count('audF'); combo = 0; say(e.x, SLA_Y - 14, 'AUDIT FINDING · LICENCES NOT COMPLIANT', '#ff9a8a', 11); api.beep(140, .2, 'sawtooth', .08); } }
        else if (e.kind === 'xls') { e.y += e.vy * slow * dt; if (e.y > SLA_Y) { e.dead = true; count('xlsO'); combo = 0; say(e.x, SLA_Y - 14, 'OUT OF DATE · ' + XLS[e.xi].n, '#ff9a8a', 10); } }
        else if (e.kind === 'hw') { e.x += e.vx * slow * dt; if (e.x > W + 20) { e.dead = true; count('lost'); say(W - 60, e.y, 'LAPTOP LOST', '#ff9a8a', 11); api.beep(120, .2, 'sawtooth', .1); } }
        else if (e.kind === 'lic') {
          e.y += e.vy * slow * dt;
          if (Math.abs(e.x - agent.x) < 26 && Math.abs(e.y - AG_Y) < 22) { e.dead = true; count('licOk'); addPts(60, e.x, e.y - 10); say(e.x, e.y - 22, 'LICENCE RECLAIMED', '#d8c0ff', 10); api.beep(990, .06, 'triangle', .08); }
          else if (e.y > DOCK_Y - 6) { e.dead = true; count('waste'); say(e.x, DOCK_Y - 24, 'LICENCE WASTED', '#ff9a8a', 10); }
        }
        else if (e.kind === 'dmd') {
          e.y += e.vy * slow * dt;
          if (e.y > SLA_Y) {
            e.dead = true;
            if (e.good) { addPts(120); say(e.x, SLA_Y - 14, 'APPROVED · ON STRATEGY', '#7dffb0', 10); }
            else { count('mis'); count('delay', 3); if (!F.spm) beat('t_mis', 'A new project approved with no value case: budget and people go to work outside the strategy.', '#e8c27a'); say(e.x, SLA_Y - 14, 'NOT ALIGNED: PROJECT +3 DAYS, BUDGET SPENT', '#ffb07a', 10); api.beep(130, .2, 'sawtooth', .1); }
          }
        }
        else if (e.kind === 'chg') {
          e.y += e.vy * slow * dt;
          if (e.y > SLA_Y) {
            if (e.risky) { count('chgFail'); miss(e, true); }
            else { e.dead = true; count('chgOk'); say(e.x, SLA_Y - 14, 'STANDARD CHANGE ✓', '#7dffb0', 10); }
          }
        }
        else if (e.kind === 'cust') { e.y += e.vy * slow * dt; if (e.y > SLA_Y) miss(e, false); }
        else if (e.kind === 'fu') {
          const t = e.to; if (!t || t.dead) { e.dead = true; return; }
          const dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy) || 1, v = 150 * slow * dt;
          if (d < 12) { e.dead = true; t.hp = Math.min(t.hp + 1, 5); t.max = Math.max(t.max, t.hp); t.fu++; t.vy *= 1.06; count('fu'); if (!F.portal) beat('t_fu', 'A follow-up email: "any news?". The same ticket now costs twice.', '#ffd9a0'); say(t.x + 26, t.y - 16, '✉?', '#ffd9a0', 9); api.beep(330, .05, 'square', .05); }
          else { e.x += dx / d * v; e.y += dy / d * v; }
        }
        else if (e.kind === 'pre') { e.y += e.vy * slow * dt; e.x += Math.sin(time * 2 + e.ph) * 20 * slow * dt; if (e.y > SLA_Y) { miss(e, true); if (boss && !boss.dead) boss.shield = Math.min(boss.smax, boss.shield + 1); } }
        else if (e.kind === 'sig') {
          e.t += dt * slow;
          if (e.t >= e.life) {
            e.dead = true; api.beep(140, .2, 'sawtooth', .12);
            if (up.dex) { say(e.x, e.y - 16, '3 TICKETS INCOMING', '#ff9a8a'); for (let k = 0; k < 3; k++) spawnTicket(e.cat, true, { x: e.x, y: e.y }); }
            else for (let k = 0; k < 3; k++) spawnTicket(e.cat, true, { x: 40 + lRnd() * (W - 80), y: SPAWN_Y });
          }
        }
      });
      if (state !== 'play') return;

      checkT -= dt;
      if (checkT <= 0) {
        checkT = .4;
        CATS.forEach((_, c) => {
          const m = ents.filter(e => !e.dead && e.kind === 'inc' && e.typ !== 'REQ' && e.cat === c);
          if (!storm[c] && m.length >= stormTh()) {
            storm[c] = true; m.forEach(e => { e.storm = true; }); const r = m[Math.floor(lRnd() * m.length)]; if (F.cmdb) { r.root = true; r.hp += 2; r.max += 2; }
            banner(F.cmdb ? 'STORM ' + CATS[c].n + ' · HIT THE ROOT' : 'STORM ' + CATS[c].n, '#ff6a5a', 1.4); api.beep(150, .4, 'sawtooth', .2); FX.flash(CATS[c].c, .15, .3); api.haptic(30);
          } else if (storm[c]) {
            if (m.length < 2) { storm[c] = false; m.forEach(e => { e.storm = false; e.root = false; }); }
            else if (F.cmdb && !m.some(e => e.root)) m[0].root = true;
            else m.forEach(e => { e.storm = true; });
          }
        });
      }
      ents = ents.filter(e => !e.dead);

      crates.forEach(c => { c.y += 52 * dt; c.t += dt; });
      crates = crates.filter(c => {
        if (Math.abs(c.x - agent.x) < 28 && Math.abs(c.y - AG_Y) < 26) {
          kb[c.cat] = Math.min(3, kb[c.cat] + 1); artUp(agent.x, c.cat); say(c.x, c.y - 12, 'KB ' + CATS[c.cat].n + ' L' + kb[c.cat], CATS[c.cat].c, 12); ring(agent.x, AG_Y, CATS[c.cat].c, 50, .45, 3); chime(); api.haptic(12); addPts(25);
          return false;
        }
        return c.y < H;
      });
      if (!teach && !open && (rushT <= 0 || isBoss() || mode === 'monday') && !ents.length && (!boss || boss.dead)) endWave();
    };

    const drawEnt = (e) => {
      if (e.kind === 'boss') {
        g.save(); g.translate(e.x, e.y);
        const pulse = .5 + .5 * Math.sin(time * 4);
        for (let k = 0; k < e.smax; k++) { const a0 = -Math.PI / 2 + k * Math.PI * 2 / e.smax + time * .6; g.strokeStyle = k < e.shield ? '#ffd27a' : 'rgba(255,210,122,.12)'; g.lineWidth = 4; g.shadowColor = '#ffd27a'; g.shadowBlur = (k < e.shield ? 10 : 0) * GLOW; g.beginPath(); g.arc(0, 0, 44, a0 + .08, a0 + Math.PI * 2 / e.smax - .08); g.stroke(); }
        g.shadowColor = '#ff5a4a'; g.shadowBlur = (14 + pulse * 8) * GLOW; g.fillStyle = '#2a1018'; g.strokeStyle = '#ff5a4a'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#ff7a7a'; g.font = 'bold 11px' + MONO; g.textAlign = 'center'; g.fillText('MAJOR', 0, -3); g.fillText('OUTAGE', 0, 10);
        g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(-36, 52, 72, 4); g.fillStyle = '#ff7a3c'; g.fillRect(-36, 52, 72 * e.hp / e.max, 4); g.restore(); return;
      }
      if (e.kind === 'alert') {
        g.save(); g.translate(e.x, e.y); g.shadowColor = '#ff3a2a'; g.shadowBlur = (12) * GLOW; g.fillStyle = '#3a0e0e'; g.strokeStyle = '#ff5a4a'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, -13); g.lineTo(13, 10); g.lineTo(-13, 10); g.closePath(); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#ffb0a0'; g.font = 'bold 12px' + MONO; g.textAlign = 'center'; g.fillText('!', 0, 7);
        if (F.cmdb || mode === 'monday') { g.font = 'bold 7px' + MONO; g.fillText(SVC[svcAt(e.x)].n, 0, 20); }
        g.restore(); return;
      }
      if (e.kind === 'pre') {
        g.save(); g.translate(e.x, e.y); g.rotate(time * 3); g.shadowColor = '#ffd27a'; g.shadowBlur = (10) * GLOW; g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.strokeRect(-7, -7, 14, 14); g.shadowBlur = 0; g.fillStyle = '#ffd27a'; g.fillRect(-2, -2, 4, 4); g.restore(); return;
      }
      if (e.kind === 'sig') {
        if (!up.dex) return;
        const c = CATS[e.cat].c, left = 1 - e.t / e.life;
        g.save(); g.translate(e.x, e.y + Math.sin(time * 4 + e.x) * 1.5);
        g.strokeStyle = left < .35 ? '#ff5a4a' : c; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.stroke();
        g.fillStyle = '#0c1a22'; g.strokeStyle = c; g.lineWidth = 1.5; g.fillRect(-9, -7, 18, 11); g.strokeRect(-9, -7, 18, 11); g.fillRect(-12, 5, 24, 3);
        g.fillStyle = c; g.font = 'bold 7px' + MONO; g.textAlign = 'center'; g.fillText(CATS[e.cat].n.slice(0, 4), 0, 1); g.restore(); return;
      }
      if (e.kind === 'cert') {
        const left = 1 - e.t / e.life, bc = left < .35 ? '#ff5a4a' : '#b8e0ff';
        g.save(); g.translate(e.x, e.y);
        g.strokeStyle = bc; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.stroke();
        g.fillStyle = '#10203a'; g.strokeStyle = bc; g.lineWidth = 1.5; rr(-9, -4, 18, 13, 3); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -4, 6, Math.PI, 0); g.stroke();
        g.fillStyle = bc; g.font = 'bold 6.5px' + MONO; g.textAlign = 'center'; g.fillText('TLS', 0, 5); g.font = 'bold 7px' + MONO; g.fillText('CERT · ' + SVC[e.svc].n, 0, 28);
        g.restore(); return;
      }
      if (e.kind === 'ext') {
        const x0 = EXT[e.xi]; g.save(); g.translate(e.x, e.y); g.fillStyle = '#1e1a3a'; g.strokeStyle = '#c6b8ff'; g.lineWidth = 1.5; g.setLineDash([4, 3]); rr(-40, -12, 80, 24, 4); g.fill(); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#c6b8ff'; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText((x0.ai ? '✦ ' : '⛁ ') + x0.n, 0, -1); g.font = '7px' + MONO; g.fillStyle = '#ffd27a'; g.fillText(x0.ai ? 'NOT ORCHESTRATED' : 'SILO · COPY BY HAND', 0, 8); g.restore(); return;
      }
      if (e.kind === 'aud') {
        g.save(); g.translate(e.x, e.y); g.fillStyle = '#2a1840'; g.strokeStyle = '#d8c0ff'; g.lineWidth = 2; rr(-44, -16, 88, 32, 5); g.fill(); g.stroke();
        g.fillStyle = '#d8c0ff'; g.font = 'bold 10px' + MONO; g.textAlign = 'center'; g.fillText('LICENCE AUDIT', 0, -2); g.font = '7px' + MONO; g.fillStyle = '#ffd27a'; g.fillText(e.ready ? 'EVIDENCE READY · 1 HIT' : 'BY HAND · SLOWS YOU', 0, 8);
        for (let k = 0; k < e.max; k++) { g.fillStyle = k < e.hp ? '#d8c0ff' : 'rgba(216,192,255,.2)'; g.fillRect(-40 + k * 11.5, 12, 9, 2); } g.restore(); return;
      }
      if (e.kind === 'xls') {
        g.save(); g.translate(e.x, e.y); g.fillStyle = '#123a22'; g.strokeStyle = '#3fc46a'; g.lineWidth = 1.5; rr(-30, -10, 60, 20, 3); g.fill(); g.stroke();
        g.fillStyle = '#3fc46a'; rr(-28, -8, 14, 16, 2); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 10px' + MONO; g.textAlign = 'center'; g.fillText('X', -21, 4);
        g.fillStyle = '#d8ffe0'; g.font = 'bold 7px' + MONO; g.textAlign = 'left'; g.fillText(XLS[e.xi].n.replace('.xlsx', ''), -11, 0); g.fillStyle = '#9fe8a8'; g.fillText('.xlsx · BY HAND', -11, 7); g.restore(); return;
      }
      if (e.kind === 'hw') {
        g.save(); g.translate(e.x, e.y); g.fillStyle = '#2a3242'; g.strokeStyle = '#cfd8e8'; g.lineWidth = 1.5; rr(-14, -10, 28, 16, 3); g.fill(); g.stroke(); g.fillRect(-18, 6, 36, 3);
        g.fillStyle = '#cfd8e8'; g.font = 'bold 7px' + MONO; g.textAlign = 'center'; g.fillText('LAPTOP', 0, 0); g.fillStyle = '#ffd27a'; g.fillText('UNTRACKED', 0, -14); g.restore(); return;
      }
      if (e.kind === 'lic') {
        g.save(); g.translate(e.x, e.y + Math.sin(time * 5 + e.x) * 2); g.shadowColor = '#c69bff'; g.shadowBlur = (10) * GLOW; g.fillStyle = '#2a1840'; g.strokeStyle = '#d8c0ff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#e8d8ff'; g.font = 'bold 7px' + MONO; g.textAlign = 'center'; g.fillText('LIC', 0, 2.5); g.fillStyle = '#d8c0ff'; g.font = '7px' + MONO; g.fillText('UNUSED', 0, 19); g.restore(); return;
      }
      if (e.kind === 'dmd') {
        const bc = !F.spm ? '#e8c27a' : e.good ? '#7dffb0' : '#ff7a5a';
        g.save(); g.translate(e.x, e.y); g.fillStyle = '#2a2414'; g.strokeStyle = bc; g.lineWidth = 1.5; g.shadowColor = bc; g.shadowBlur = (6) * GLOW; rr(-32, -15, 64, 30, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#e8c27a'; rr(-27, -11, 20, 9, 4.5); g.fill(); g.fillStyle = '#0b1418'; g.font = 'bold 6.5px' + MONO; g.textAlign = 'center'; g.fillText('DMD', -17, -4.5);
        g.fillStyle = '#fff4dc'; g.font = 'bold 7.5px' + MONO; g.fillText('NEW PROJECT', 0, 7);
        g.fillStyle = bc; rr(-36, -28, 72, 10, 5); g.fill(); g.fillStyle = '#0b1418'; g.font = 'bold 6.5px' + MONO; g.fillText(!F.spm ? 'VALUE UNKNOWN' : e.good ? 'ALIGNED' : 'NOT ALIGNED', 0, -20.5);
        g.restore(); return;
      }
      if (e.kind === 'chg') {
        const known = F.cmdb, bad = known && e.risky, bc = !known ? '#9fb0c8' : bad ? '#ff5a4a' : '#7dffb0';
        g.save(); g.translate(e.x, e.y);
        g.fillStyle = '#16223a'; g.strokeStyle = bc; g.lineWidth = bad ? 2 : 1.2; g.shadowColor = bc; g.shadowBlur = (bad ? 12 : 4) * GLOW; rr(-25, -15, 50, 30, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#7ab0ff'; rr(-20, -11, 20, 9, 4.5); g.fill(); g.fillStyle = '#0b1418'; g.font = 'bold 6.5px' + MONO; g.textAlign = 'center'; g.fillText('CHG', -10, -4.5);
        g.fillStyle = '#eef3ff'; g.font = 'bold 7.5px' + MONO; g.fillText(SVC[e.svc].chg, 0, 6);
        g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(-20, 10, 40, 2); g.fillStyle = bc; g.fillRect(-20, 10, 40 * e.hp / e.max, 2);
        g.fillStyle = bc; rr(-34, -28, 68, 10, 5); g.fill(); g.fillStyle = '#0b1418'; g.font = 'bold 6.5px' + MONO;
        g.fillText(!known ? 'IMPACT UNKNOWN' : bad ? 'IMPACT: ' + SVC[e.svc].n + (F.ai ? ' · RISK HIGH' : '') : 'LOW RISK', 0, -20.5);
        g.restore(); return;
      }
      if (e.kind === 'fu') {
        g.save(); g.translate(e.x, e.y); g.fillStyle = '#3a2a14'; g.strokeStyle = '#ffd9a0'; g.lineWidth = 1.5; g.fillRect(-8, -5.5, 16, 11); g.strokeRect(-8, -5.5, 16, 11);
        g.beginPath(); g.moveTo(-8, -5.5); g.lineTo(0, 1); g.lineTo(8, -5.5); g.stroke(); g.restore(); return;
      }
      if (e.kind === 'cust') {
        g.save(); g.translate(e.x, e.y);
        g.fillStyle = '#26301a'; g.strokeStyle = BA_C; g.lineWidth = 2; g.shadowColor = BA_C; g.shadowBlur = (10) * GLOW; rr(-25, -15, 50, 30, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = BA_C; rr(-20, -11, 30, 9, 4.5); g.fill(); g.fillStyle = '#18200e'; g.font = 'bold 6.5px' + MONO; g.textAlign = 'center'; g.fillText('CUSTOM', -5, -4.5);
        g.fillStyle = '#f2ffe0'; g.font = 'bold 7.5px' + MONO; g.fillText(CUST, 0, 6);
        g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(-20, 10, 40, 2); g.fillStyle = BA_C; g.fillRect(-20, 10, 40 * e.hp / e.max, 2);
        g.restore(); return;
      }
      const c = CATS[e.cat].c;
      g.save(); g.translate(e.x, e.y);
      if (e.root) { g.strokeStyle = '#ffffff'; g.globalAlpha = .5 + .5 * Math.sin(time * 8); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (e.ready) { g.strokeStyle = '#7dffb0'; g.globalAlpha = .55 + .45 * Math.sin(time * 6); g.lineWidth = 3; rr(-22, -19, 44, 38, 8); g.stroke(); g.globalAlpha = 1; }

      const pc = ['', '#ff5a4a', '#ffb02e', '#7ad8ff', '#8a93a8'][e.pri];
      const isReq = e.typ === 'REQ', chn = CH[e.ch] || CH.mail;
      const cg = g.createLinearGradient(0, -15, 0, 15); cg.addColorStop(0, e.storm ? '#3c1820' : isReq ? '#262a44' : '#1f2c3d'); cg.addColorStop(1, e.storm ? '#2a0f16' : isReq ? '#1b1e33' : '#172231');
      g.fillStyle = cg; g.strokeStyle = e.storm ? '#ff5a4a' : 'rgba(255,255,255,.16)'; g.lineWidth = e.storm ? 2 : 1; g.shadowColor = e.storm ? 'rgba(255,90,74,.6)' : 'rgba(0,0,0,.55)'; g.shadowBlur = e.storm ? 6 : 8; rr(-22, -15, 44, 30, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
      g.fillStyle = c; rr(-22, -15, 3.5, 30, 2); g.fill();
      g.fillStyle = pc; rr(-16, -11, 14, 9, 4.5); g.fill(); g.fillStyle = '#0b1418'; g.font = 'bold 7px' + MONO; g.textAlign = 'center'; g.fillText('P' + e.pri, -9, -4.5);
      g.fillStyle = isReq ? '#c9b8ff' : '#ffb0a0'; g.font = 'bold 6.5px' + MONO; g.textAlign = 'left'; g.fillText(isReq ? 'REQ' : 'INC', 0, -4.5);
      g.fillStyle = chn.c; g.font = 'bold 9px' + MONO; g.textAlign = 'center'; g.fillText(chn.g, 15, -3.5);
      g.fillStyle = '#eef6f5'; g.font = 'bold 7.5px' + MONO; g.textAlign = 'left'; g.fillText((isReq ? REQ_N[e.cat] : CATS[e.cat].n).slice(0, 10), -16, 6); g.textAlign = 'center';
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(-16, 10, 34, 2); g.fillStyle = c; g.fillRect(-16, 10, 34 * e.hp / e.max, 2);
      if (e.fu) { g.fillStyle = '#ffd9a0'; g.font = 'bold 7px' + MONO; g.fillText('✉' + e.fu, -26, 14); }
      if (e.root) { g.fillStyle = '#ffffff'; rr(-20, -28, 40, 10, 5); g.fill(); g.fillStyle = '#c42a2a'; g.font = 'bold 7px' + MONO; g.fillText('ROOT CAUSE', 0, -20.5); }
      if (e.ready) { g.fillStyle = '#7dffb0'; rr(-19, 18, 38, 11, 5.5); g.fill(); g.fillStyle = '#0b2418'; g.font = 'bold 7.5px' + MONO; g.fillText('Approve', 0, 26); }
      if (e.dex) { g.fillStyle = '#cfe8ff'; g.fillRect(14, -19, 12, 7); g.fillStyle = '#0a1a1c'; g.font = 'bold 6px' + MONO; g.fillText('DEX', 20, -13.5); }
      g.restore();
    };
    const drawAgent = (x, y, small) => {
      g.save(); g.translate(x, y); if (small) g.scale(.6, .6);
      const av = g.createLinearGradient(0, -16, 0, 14); av.addColorStop(0, small ? '#5fcfb9' : '#6ff0d6'); av.addColorStop(1, small ? '#1f8a76' : '#24a88e');
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.fillStyle = av; g.beginPath(); g.arc(0, -1, 15, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#f4fffc'; g.beginPath(); g.arc(0, -5, 5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-9, 10); g.quadraticCurveTo(0, -2, 9, 10); g.closePath(); g.fill();
      g.strokeStyle = '#0d2b27'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -5, 7.5, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.fillStyle = '#0d2b27'; rr(-9, -6, 3, 5, 1.5); g.fill(); rr(6, -6, 3, 5, 1.5); g.fill();
      g.restore();
    };
    const drawTok = (k, x, y, t) => {
      const c = k === 'arc' ? ARC_C : BA_C;
      g.save(); g.translate(x, y + Math.sin(t * 5) * 3); g.rotate(Math.sin(t * 2) * .15);
      g.shadowColor = c; g.shadowBlur = (18 + 6 * Math.sin(t * 8)) * GLOW; g.fillStyle = k === 'arc' ? '#2a1030' : '#1e2a10'; g.strokeStyle = c; g.lineWidth = 2.5; rr(-15, -19, 30, 38, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
      g.fillStyle = c; g.font = 'bold 15px' + MONO; g.textAlign = 'center'; g.fillText(k === 'arc' ? 'A' : '</>', 0, k === 'arc' ? 2 : 3);
      g.font = 'bold 7px' + MONO; g.fillText(k === 'arc' ? 'ACE' : 'BUILD', 0, 13); g.fillText('★', -9, -11); g.fillText('★', 9, -11); g.restore();
    };
    const drawCrate = (x, y, col) => { g.save(); g.translate(x, y); g.shadowColor = col; g.shadowBlur = (12) * GLOW; g.fillStyle = 'rgba(6,16,18,.92)'; g.strokeStyle = col; g.lineWidth = 2; g.fillRect(-10, -12, 20, 24); g.strokeRect(-10, -12, 20, 24); g.shadowBlur = 0; g.fillStyle = col; g.fillRect(-6, -8, 12, 2); g.fillRect(-6, -3, 12, 2); g.fillRect(-6, 2, 8, 2); g.restore(); };
    const drawSpecShip = (x, y) => {
      g.save(); g.translate(x, y); g.fillStyle = '#e6d6ff'; g.shadowColor = '#b88cff'; g.shadowBlur = (12) * GLOW;
      g.beginPath(); g.moveTo(0, -17); g.lineTo(14, 10); g.lineTo(0, 5); g.lineTo(-14, 10); g.closePath(); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#8a5cff'; g.fillRect(-4, -6, 8, 8); g.fillStyle = '#ffffff'; g.font = 'bold 6px' + MONO; g.textAlign = 'center'; g.fillText('AI', 0, 1); g.restore();
    };

    const drawTile = (t, cx, cy, feats) => {
      const sF = F, sDex = up.dex; F = feats; up.dex = Math.max(1, up.dex);
      g.save(); g.translate(cx, cy); const sc = (WIDE ? 1.5 : 1.25) * (t.s || 1); g.scale(sc, sc);
      if (t.e) drawEnt({ ...t.e, x: 0, y: 0 });
      else if (t.d === 'crate') drawCrate(0, 0, CATS[0].c);
      else if (t.d === 'kb') { [0, 1, 2].forEach(k => { g.fillStyle = k < 2 ? CATS[1].c : 'rgba(255,255,255,.2)'; g.fillRect(-22 + k * 15, -2, 12, 5); }); g.fillStyle = CATS[1].c; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText('EMAIL L2', 0, -8); }
      else if (t.d === 'portal') { g.fillStyle = 'rgba(79,224,196,.15)'; g.fillRect(-34, -8, 68, 16); g.strokeStyle = '#4fe0c4'; g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.stroke(); g.fillStyle = '#7dffb0'; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText('DEFLECTED ✓', 0, -12); }
      else if (t.d === 'spec') drawSpecShip(0, 0);
      else if (t.d === 'drone') { drawAgent(0, 4, true); g.strokeStyle = 'rgba(111,217,196,.5)'; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -22); g.stroke(); }
      else if (t.d === 'arc' || t.d === 'build') drawTok(t.d, 0, 0, time);
      else if (t.d === 'search') { g.fillStyle = 'rgba(255,255,255,.1)'; rr(-34, -8, 68, 16, 8); g.fill(); g.fillStyle = '#cfe0e0'; g.font = '7px' + MONO; g.textAlign = 'left'; g.fillText('⌕ Ask Ava…', -28, 3); }
      else if (t.d === 'key') { g.fillStyle = '#2d6b62'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = 'bold 13px' + MONO; g.textAlign = 'center'; g.fillText(t.t, 0, 5); }
      else if (t.d === 'text') { g.fillStyle = t.c; g.shadowColor = t.c; g.shadowBlur = (10) * GLOW; g.font = 'bold 11px' + MONO; g.textAlign = 'center'; g.fillText(t.t, 0, 4); g.shadowBlur = 0; }
      g.restore(); F = sF; up.dex = sDex;
    };
    const drawSpec = () => {
      g.save(); g.translate(spec.x, AG_Y);
      if (spec.boost) { g.strokeStyle = 'rgba(198,155,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -2, 22 + 3 * Math.sin(time * 10), 0, 7); g.stroke(); }
      g.fillStyle = '#e6d6ff'; g.shadowColor = '#b88cff'; g.shadowBlur = (12 + 4 * Math.sin(time * 5)) * GLOW;
      g.beginPath(); g.moveTo(0, -17); g.lineTo(14, 10); g.lineTo(0, 5); g.lineTo(-14, 10); g.closePath(); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#8a5cff'; g.fillRect(-4, -6, 8, 8); g.fillStyle = '#ffffff'; g.font = 'bold 6px' + MONO; g.textAlign = 'center'; g.fillText('AI', 0, 1);
      g.fillStyle = '#d8b8ff'; g.font = 'bold 7px' + MONO; g.fillText('AI TEAMMATE', 0, 22);
      for (let k = 0; k < up.spec; k++) { g.fillStyle = '#c69bff'; g.fillRect(-8 + k * 6, 26, 4, 3); }
      g.restore();
    };
    const lines = (txt, maxW, font) => { g.font = font; const out = []; let line = ''; txt.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); return out; };
    const wrap = (txt, x, y, maxW, lh, font, color) => { g.font = font; g.fillStyle = color; const words = txt.split(' '); let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }); g.fillText(line, x, y); return y + lh; };
    const upLay = () => { const top = 104, ch = Math.min(118, Math.floor((H - top - 20) / 3) - 10); return { top, ch, step: ch + 10 }; };
    const menuLay = () => { const top = Math.max(H * .36, 196), bh = WIDE ? 58 : 52, gap = 10, cy = top + 2 * (bh + gap) + 26, cw = (PW - 3 * 8) / 4, chh = WIDE ? 50 : 56;
      return { top, bh, gap, cy, cw, chh, step: bh + gap, box: (k) => k < 2 ? [PX, top + k * (bh + gap), PW, bh] : [PX + (k - 2) * (cw + 8), cy, cw, chh] }; };
    const menuHit = (x, y) => { const L = menuLay(); const [bx, by, bw, bh] = L.box(0); return x >= bx && x <= bx + bw && y >= by && y <= by + bh ? 1 : -1; };
    const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
    const defl = () => pct(tot.def, tot.sp);
    const fitS = (t, mw) => { if (g.measureText(t).width <= mw) return t; while (t.length > 3 && g.measureText(t + '…').width > mw) t = t.slice(0, -1); return t + '…'; };
    const prompt = (txt, y) => { if (cardT > .6) { g.textAlign = 'center'; g.fillStyle = '#ffe27a'; g.globalAlpha = .6 + .4 * Math.sin(time * 4); g.font = 'bold 14px' + MONO; g.fillText(txt, W / 2, y); g.globalAlpha = 1; } };
    const shade = () => { g.fillStyle = 'rgba(4,12,16,.95)'; g.fillRect(0, 0, W, H); };
    const centerBanner = (lines, c = '#4fe0c4') => {
      g.save(); g.textAlign = 'center'; g.fillStyle = 'rgba(4,14,16,.82)'; g.fillRect(0, H / 2 - 52, W, 104);
      lines.forEach((t, k) => { g.fillStyle = k ? '#cfeee8' : c; g.font = (k ? 'bold 15px' : 'bold 26px') + MONO; g.fillText(t, W / 2, H / 2 - 10 + k * 28); });
      g.restore();
    };
    const drawCard = (o) => {
      shade(); g.textAlign = 'center'; let y = o.tiles ? H * .13 : H * .2;
      g.fillStyle = '#8fb8b0'; g.font = 'bold 12px' + MONO; g.fillText(o.kicker, W / 2, y); y += 38;
      g.fillStyle = o.c; g.shadowColor = o.c; g.shadowBlur = (14) * GLOW; g.font = 'bold ' + (o.title.length > 12 ? 24 : 30) + 'px' + MONO; g.fillText(o.title, W / 2, y); g.shadowBlur = 0; y += 34;
      g.strokeStyle = o.c; g.globalAlpha = .4; g.beginPath(); g.moveTo(W / 2 - 120, y - 14); g.lineTo(W / 2 + 120, y - 14); g.stroke(); g.globalAlpha = 1;
      y = wrap(o.line, W / 2, y + 6, Math.min(W - 40, 520), 20, 'bold 15px' + MONO, '#dff5f0') + 14;
      if (o.weapon) {
        const sz = WIDE ? 26 : 20, gp = WIDE ? 26 : 8, tw = WPN.length * (sz + gp) - gp; let jx = W / 2 - tw / 2; const jy = 14;
        g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 2; g.beginPath(); g.moveTo(jx + sz / 2, jy + sz / 2); g.lineTo(jx + tw - sz / 2, jy + sz / 2); g.stroke();
        WPN.forEach((w, k) => { const got = WPN.indexOf(o.weapon) >= k, cur = w === o.weapon;
          g.globalAlpha = got ? 1 : .3; g.fillStyle = cur ? w.c : 'rgba(8,20,24,.95)'; g.strokeStyle = got ? w.c : '#567'; g.lineWidth = cur ? 3 : 1.5; rr(jx, jy, sz, sz, 7); g.fill(); g.stroke();
          g.fillStyle = cur ? '#0b1418' : got ? w.c : '#8aa'; g.font = 'bold ' + (w.ic.length > 1 ? 9 : 13) + 'px' + MONO; g.textAlign = 'center'; g.fillText(w.ic, jx + sz / 2, jy + sz / 2 + 5); g.globalAlpha = 1; jx += sz + gp; });
        g.fillStyle = '#8fb8b0'; g.font = 'bold 9px' + MONO; g.textAlign = 'left'; g.fillText('MANUAL', W / 2 - tw / 2, jy + sz + 13); g.textAlign = 'right'; g.fillText('AUTONOMOUS', W / 2 + tw / 2, jy + sz + 13); g.textAlign = 'center';
        const w = o.weapon, ww = Math.min(W - 40, 620), wx = W / 2 - ww / 2;
        g.fillStyle = 'rgba(255,255,255,.06)'; g.strokeStyle = w.c; g.lineWidth = 2; g.shadowColor = w.c; g.shadowBlur = (14) * GLOW; rr(wx, y - 6, ww, 46, 14); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = w.c; rr(wx + 8, y + 1, 32, 32, 9); g.fill(); g.fillStyle = '#0b1418'; g.font = 'bold ' + (w.ic.length > 1 ? 12 : 18) + 'px' + MONO; g.textAlign = 'center'; g.fillText(w.ic, wx + 24, y + 23);
        g.textAlign = 'left'; g.fillStyle = w.c; g.font = 'bold 13px' + MONO; g.fillText((o.title === 'MANUAL MONDAY' ? 'TODAY · ' : 'NEW CAPABILITY · ') + w.name, wx + 50, y + 13);
        g.fillStyle = '#dff5f0'; g.font = '12px' + MONO; g.fillText(w.what, wx + 50, y + 31); y += 54;
      }
      if (o.tiles) {
        const n = o.tiles.length, cols = WIDE ? Math.min(n, 5) : Math.min(n, 3), gap = 10;
        const tw = Math.min(150, (Math.min(W - 40, WIDE ? 820 : PW) - (cols - 1) * gap) / cols), rws = Math.ceil(n / cols), th = Math.max(70, Math.min(WIDE ? 120 : 104, (H - y - (o.gain ? 92 : 56) - (rws - 1) * gap) / rws));
        o.tiles.forEach(([t, cap], k) => {
          const r = Math.floor(k / cols), cIn = k % cols, inRow = Math.min(cols, n - r * cols);
          const x0 = W / 2 - (inRow * tw + (inRow - 1) * gap) / 2 + cIn * (tw + gap), y0 = y + r * (th + gap);
          g.fillStyle = 'rgba(255,255,255,.05)'; g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; rr(x0, y0, tw, th, 14); g.fill(); g.stroke();
          drawTile(t, x0 + tw / 2, y0 + th * .4, o.feats || featsAt(99));
          const ls = lines(cap, tw - 14, 'bold 11px' + MONO); g.textAlign = 'center'; g.fillStyle = '#e8f4f2'; g.font = 'bold 11px' + MONO;
          ls.slice(0, 2).forEach((l, j) => g.fillText(l, x0 + tw / 2, y0 + th - 22 + j * 13 - (ls.length > 1 ? 6 : 0)));
        });
        if (o.gain) {
          const rows = Math.ceil(n / cols), gy = y + rows * (th + gap) + 6, bad = o.gain.indexOf('Today') === 0, gc = bad ? '#ff9a7a' : '#7dffb0', gw = Math.min(W - 40, 560);
          g.fillStyle = bad ? 'rgba(255,154,122,.12)' : 'rgba(125,255,176,.12)'; g.strokeStyle = gc; g.globalAlpha = .9; g.lineWidth = 1; rr(W / 2 - gw / 2, gy, gw, 30, 15); g.fill(); g.stroke(); g.globalAlpha = 1;
          g.fillStyle = gc; g.font = 'bold 13px' + MONO; g.textAlign = 'center'; g.fillText((bad ? '▼ ' : '▲ ') + o.gain, W / 2, gy + 20);
        }
      }
      else if (o.how) {
        const f = '13px' + MONO, ls = lines(o.how, PW - 44, f), bh = 34 + ls.length * 17;
        g.fillStyle = 'rgba(255,255,255,.05)'; g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; rr(PX + 4, y - 10, PW - 8, bh, 14); g.fill(); g.stroke();
        g.fillStyle = o.c; g.fillRect(PX + 4, y + 2, 3, bh - 24);
        g.textAlign = 'left'; g.fillStyle = o.c; g.font = 'bold 10px' + MONO; g.fillText('HOW IT WORKS', PX + 20, y + 8);
        g.fillStyle = '#e4f2f0'; g.font = f; ls.forEach((l, k) => g.fillText(l, PX + 20, y + 28 + k * 17)); g.textAlign = 'center';
      }
      prompt(tell ? 'SPACE  ·  CONTINUE WHEN YOU ARE READY' : 'SPACE TO CONTINUE', H - 22);
    };
    const footnote = (y) => { g.textAlign = 'center'; g.fillStyle = '#5f7f79'; g.font = '9px' + MONO; g.fillText('Game results are illustrative: they count only what happened in this game.', W / 2, y); g.fillText('Zeros are aspirational guides, not guarantees.', W / 2, y + 11); };

    const SIX = (T, all) => [
      ['CONTROL', 'ASSET ISSUES', T.lost + T.waste, all || asOn()],
      ['DEPLOY', 'FRICTION CHANGE', T.chgFail + T.fric, all || chgOn()], ['RUN', 'SERVICE OUTAGES', T.out, all || chgOn()],
      ['SUPPORT', 'TOUCH SUPPORT', T.man, true], ['GOVERN', 'COMPLIANCE GAPS', T.gap, all || certOn()],
    ];
    const zeros = (y, rh, T, all) => {
      g.textAlign = 'center'; g.fillStyle = '#4fe0c4'; g.font = 'bold 16px' + MONO; g.fillText('PICK YOUR ZERO', W / 2, y); y += rh + 2;
      SIX(T, all).forEach(([ph, n, v, on]) => {
        const c = !on ? '#55706b' : v === 0 ? '#7dffb0' : '#ffd27a';
        g.textAlign = 'left'; g.fillStyle = c; g.font = 'bold 9px' + MONO; g.fillText(ph, PX + 14, y);
        g.font = 'bold 11px' + MONO; g.fillText('ZERO ' + n, PX + 74, y);
        g.textAlign = 'right'; g.font = 'bold 12px' + MONO; g.fillText(on ? String(v) : '—', PX + PW - 10, y);
        y += rh - 2;
      });
      return y;
    };
    const drawScorecard = (title, c, foot) => {
      shade(); g.textAlign = 'center';
      g.fillStyle = c; g.shadowColor = c; g.shadowBlur = (14) * GLOW; g.font = 'bold 26px' + MONO; g.fillText(title, W / 2, H * .09); g.shadowBlur = 0;
      g.fillStyle = 'rgba(255,226,122,.08)'; rr(W / 2 - 130, H * .09 + 12, 260, 28, 6); g.fill();
      g.fillStyle = '#ffe27a'; g.font = 'bold 13px' + MONO; g.fillText('GAME SCORE ' + score + '  ·  ' + rankOf(zeroDays), W / 2, H * .09 + 31);
      let y = H * .09 + 66; const rh = Math.max(14, Math.min(22, (H - 60 - y - 30) / 14));
      g.fillStyle = '#8fb8b0'; g.font = 'bold 11px' + MONO; g.fillText('WHAT HAPPENED ON YOUR SERVICE DESK', W / 2, y); y += rh;
      [['Tickets avoided', tot.def + tot.prev], ['Resolved by AI and automation', tot.bot], ['  of which approved by you', tot.appr], ['Resolved by the team', tot.man], ['SLA misses', tot.breach], ['Outages', tot.out]]
        .forEach(([a, b], k) => { g.textAlign = 'left'; g.fillStyle = '#cfeee8'; g.font = '11px' + MONO; g.fillText(a, PX + 6, y); g.textAlign = 'right'; g.fillStyle = k >= 4 ? (b ? '#ff7a7a' : '#7dffb0') : '#ffe27a'; g.font = 'bold 13px' + MONO; g.fillText(String(b), PX + PW - 6, y); y += rh; });
      y = zeros(y + 10, rh, tot, false);
      footnote(H - 50); prompt(foot, H - 16);
    };

    const SW = [['▣', 'PORTAL', '#7ad8ff', 'self-service + catalog'], ['▤', 'KNOWLEDGE', '#7dffb0', '+ AI Search'], ['❝', 'AVA', '#9ff7e6', 'answers and acts'], ['✦', 'AI AGENTS', '#4fe0c4', 'triage + AI Assist'], ['⟳', 'WORKFLOWS', '#ffd27a', '+ AIOps'], ['◉', 'CMDB', '#ffb02e', 'shared service data'], ['◈', 'AI TEAMMATE', '#c69bff', 'L1, learns every fix'], ['◎', 'DEX', '#cfe8ff', 'early device signals']];
    const SW_T = () => .9 + SW.length * .45 + 2.6;
    let swFx = {};
    const drawSwitch = () => {
      g.fillStyle = 'rgba(4,12,16,.72)'; g.fillRect(0, 0, W, H); g.textAlign = 'center';
      const t = cardT, n = Math.min(SW.length, Math.max(0, Math.floor((t - .9) / .45) + 1));
      g.fillStyle = '#7dffb0'; g.shadowColor = '#7dffb0'; g.shadowBlur = (20) * GLOW; g.font = 'bold ' + (WIDE ? 30 : 20) + 'px' + MONO; g.fillText('NOW · WITH THE PLATFORM', W / 2, H * .17); g.shadowBlur = 0;
      g.fillStyle = '#cfeee8'; g.font = '13px' + MONO; g.fillText('Same Monday. Same arrivals. Same team.', W / 2, H * .17 + 26);
      const cols = W >= 560 ? 3 : 2, cw = Math.min(250, (W - 60) / cols - 10), ch = (Math.ceil(SW.length / cols) > 4 && H < 600) ? 38 : 46, gx = W / 2 - (cols * cw + (cols - 1) * 10) / 2, gy = H * .3;
      SW.slice(0, n).forEach(([ic, nm, c, sub], k) => { if (!swFx[k]) { swFx[k] = 1; FX.flash(c, .12, .25); api.beep(440 + k * 70, .09, 'triangle', .07); } const x = gx + (k % cols) * (cw + 10), y = gy + Math.floor(k / cols) * (ch + 10), a = Math.min(1, (t - .9 - k * .45) * 4);
        g.globalAlpha = a; g.fillStyle = 'rgba(8,22,26,.95)'; g.strokeStyle = c; g.lineWidth = 2; g.shadowColor = c; g.shadowBlur = (14) * GLOW; rr(x, y, cw, ch, 12); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = c; g.font = 'bold 18px' + MONO; g.textAlign = 'left'; g.fillText(ic, x + 12, y + 30); g.font = 'bold ' + (WIDE ? 13 : 11) + 'px' + MONO; g.fillText(fitS(nm, cw - 46), x + 38, y + 21); g.fillStyle = '#cfe0dc'; g.font = '10px' + MONO; g.fillText(fitS(sub, cw - 46), x + 38, y + 36); g.globalAlpha = 1; g.textAlign = 'center'; });

      const by = gy + Math.ceil(SW.length / cols) * (ch + 10) + 18, pr = Math.min(1, Math.max(0, (t - .9) / (SW.length * .45)));
      g.fillStyle = 'rgba(255,255,255,.08)'; rr(gx, by, cols * cw + (cols - 1) * 10, 10, 5); g.fill();
      const gr = g.createLinearGradient(gx, 0, gx + cols * cw, 0); SW.forEach(([, , c], k) => gr.addColorStop(k / (SW.length - 1), c)); g.fillStyle = gr; rr(gx, by, Math.max(10, (cols * cw + (cols - 1) * 10) * pr), 10, 5); g.fill();
      if (t > .9 + SW.length * .45) {
        if (!swFx.end) { swFx.end = 1; FX.flash('#ffffff', .25, .5); FX.shake(5, .3); chime(); }
        const a = Math.min(1, (t - .9 - SW.length * .45) * 2); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.shadowColor = '#7dffb0'; g.shadowBlur = (24) * GLOW; g.font = 'bold ' + (W >= 640 ? 21 : WIDE ? 15 : 12) + 'px' + MONO;
        g.fillText(fitS('LESS TOIL · FEWER OUTAGES · AI AT WORK', W - 30), W / 2, by + 56); g.shadowBlur = 0; g.fillStyle = '#ffe27a'; g.font = 'bold ' + (W >= 640 ? 13 : 11) + 'px' + MONO; g.fillText(fitS('Not eight tools. One platform that works for your people.', W - 20), W / 2, by + 84); g.globalAlpha = 1;
      }
    };

    const drawStory = () => {
      const pw = Math.min(340, Math.round(W * .36)), px = 12, py = OT_Y + 18, ph = SLA_Y - 10 - py; if (ph < 110) return;
      const m2 = monday === 2, c = m2 ? '#7dffb0' : '#ff9a7a', a = mondays[0] || blank();
      g.save(); g.fillStyle = 'rgba(5,14,18,.86)'; g.strokeStyle = c; g.globalAlpha = 1; g.lineWidth = 1; rr(px, py, pw, ph, 12); g.fill(); g.globalAlpha = .45; g.stroke(); g.globalAlpha = 1;
      g.textAlign = 'left'; g.fillStyle = c; g.font = 'bold 11px' + MONO; g.fillText('THE STORY · ' + (m2 ? '2/2 · WITH THE PLATFORM' : '1/2 · TODAY'), px + 12, py + 18);

      const mine = beatLog.filter(b => b.m === monday).slice(-4).reverse();
      let y = py + 26;
      if (!mine.length) { y = wrap(m2 ? 'Watch the platform stop the work before it reaches your people.' : 'Watch every ticket land on your people.', px + 12, py + 34, pw - 24, 13, 'bold 10px' + MONO, '#ffe27a'); g.textAlign = 'left'; }
      const nLines = (txt, mw, font) => { g.font = font; let n = 1, line = ''; txt.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > mw && line) { n++; line = w; } else line = t; }); return n; };
      let full = false;
      mine.forEach((b, k) => { if (full) return; const nw = k === 0 && time - b.t < 6, fnt = (k === 0 ? 'bold ' : '') + '10px' + MONO;
        if (y + nLines(b.txt, pw - 36, fnt) * 13 + 4 > py + ph - 34) { full = true; return; }
        g.globalAlpha = k === 0 ? 1 : Math.max(.3, .7 - k * .15);
        g.fillStyle = b.c; g.font = 'bold 10px' + MONO; g.fillText(m2 ? '✓' : '•', px + 12, y + 12);
        y = wrap(b.txt, px + 24, y + 12, pw - 36, 13, fnt, nw || k === 0 ? '#ffffff' : '#cfe0dc') + 4; g.textAlign = 'left'; g.globalAlpha = 1; });

      const onPeople = Math.max(0, st.sp - st.def), kept = st.def + st.prev;
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(px + 10, py + ph - 31, pw - 20, 1);
      g.font = 'bold 11px' + MONO; g.fillStyle = m2 ? '#7dffb0' : '#ffb59a';
      g.fillText(fitS(m2 ? 'KEPT OFF THE DESK  ' + kept : 'ON YOUR PEOPLE  ' + onPeople, pw - 24), px + 12, py + ph - 18);
      g.fillStyle = m2 ? '#cfeee8' : '#ffd0c0'; g.font = '10px' + MONO;
      g.fillText(fitS(m2 ? 'On your people ' + onPeople + (a.sp ? '  ·  today it was ' + Math.max(0, a.sp - a.def) : '') : 'SLA missed ' + st.breach + '  ·  calls ' + st.ph, pw - 24), px + 12, py + ph - 6);
      g.restore();
    };

    const drawLeft = () => {
      const x0 = 0, w = LW, pad = 12, tw = w - 2 * pad; g.save();
      g.fillStyle = '#0d141f'; g.fillRect(x0, 0, w, H); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; g.beginPath(); g.moveTo(w - .5, 0); g.lineTo(w - .5, H); g.stroke();
      const m2 = mode === 'monday' && monday === 2, inMon = mode === 'monday', cd = CARD['w' + wave];
      const c = inMon ? (m2 ? '#7dffb0' : '#ff9a7a') : isBoss() ? '#ff6a5a' : ACTS[act()] ? ACTS[act()].c : '#4fe0c4';
      g.textAlign = 'left'; g.fillStyle = '#8fb8b0'; g.font = 'bold 11px' + MONO; g.fillText(inMon && (state === 'play' || state === 'summary') ? (m2 ? 'THE STORY · 2/2 WITH THE PLATFORM' : 'THE STORY · 1/2 TODAY') : 'THE STORY', pad, 26);
      let y = 50, title, watch;
      if (state === 'title') { title = 'INCIDENT RUSH'; watch = 'Your Monday today, the switch, the same Monday with the platform.'; }
      else if (state === 'switch') { title = 'THE SWITCH'; watch = 'One platform, shared service data, AI everywhere. Every capability plugs into the same line.'; }
      else if (state === 'compare' || state === 'close') { title = 'THE SAME MONDAY, WON'; watch = 'Same arrivals, same team. The difference is the platform.'; }
      else if (inMon && momCur && state === 'play') { title = momCur.clk + ' · ' + momCur.t; watch = m2 ? momCur.w2 : momCur.w1;
        const dx = tw / (MOM.length - 1), ty = y - 8; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(pad, ty); g.lineTo(pad + tw, ty); g.stroke();
        MOM.forEach((m, k) => { const on = MOM.indexOf(momCur) >= k; g.fillStyle = on ? c : '#2a3a4a'; g.beginPath(); g.arc(pad + k * dx, ty, m === momCur ? 5 : 3.5, 0, Math.PI * 2); g.fill(); });
        y += 10; }
      else if (inMon) { title = m2 ? '2/2 · WITH THE PLATFORM' : '1/2 · TODAY'; watch = m2 ? 'Watch the platform stop the work before it reaches your people.' : 'Watch every ticket land on your people.'; }
      else if (isBoss()) { title = 'FINALE · MAJOR OUTAGE'; watch = 'Prevention beats firefighting: catch the signals to drop its shield.'; }
      else { title = 'CHAPTER ' + wave + (cd ? ' · ' + cd.title : ''); watch = cd ? cd.line : ''; }
      g.fillStyle = c; g.shadowColor = c; g.shadowBlur = (10) * GLOW; y = wrap(title, pad, y, tw, 19, 'bold 15px' + MONO, c); g.shadowBlur = 0; g.textAlign = 'left';
      if (watch) { y = wrap(watch, pad, y + 2, tw, 14, 'bold 11px' + MONO, '#ffe27a'); g.textAlign = 'left'; }
      y += 10; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(pad, y, tw, 1); y += 14;

      const foot = (state === 'play' || state === 'summary') ? 64 : 20;
      const mine = beatLog.filter(b => b.m === monday).slice(-8).reverse();
      const nLines = (txt, mw, font) => { g.font = font; let n = 1, line = ''; txt.split(' ').forEach(wd => { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > mw && line) { n++; line = wd; } else line = t; }); return n; };
      let full = false;
      mine.forEach((b, k) => { if (full) return; const fnt = (k === 0 ? 'bold ' : '') + '11px' + MONO;
        if (y + nLines(b.txt, tw - 14, fnt) * 14 + 8 > H - foot) { full = true; return; }
        g.globalAlpha = k === 0 ? 1 : Math.max(.8, .92 - k * .03);
        g.fillStyle = b.c; g.font = 'bold 11px' + MONO; g.textAlign = 'left'; g.fillText(b.clk ? '◷' : m2 || (!inMon && F.portal) ? '✓' : '•', pad, y + 11);
        y = wrap(b.txt, pad + 14, y + 11, tw - 14, 14, fnt, k === 0 ? '#ffffff' : '#dbe9e6') + 8; g.textAlign = 'left'; g.globalAlpha = 1; });
      if (!mine.length && state === 'play') { g.fillStyle = '#8fb8b0'; g.font = '12px' + MONO; g.fillText('The first tickets are arriving…', pad, y + 13); }
      if (state === 'play' || state === 'summary') {
        const a = mondays[0] || blank(), onPeople = Math.max(0, st.sp - st.def), kept = st.def + st.prev, good = inMon ? m2 : F.portal;
        g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(pad, H - 62, tw, 1);
        g.fillStyle = good ? '#7dffb0' : '#ffb59a'; g.font = 'bold 9px' + MONO; g.fillText(m2 ? '✓ DONE BY THE PLATFORM' : good ? 'KEPT OFF THE DESK' : 'ON YOUR PEOPLE', pad, H - 46); g.font = 'bold ' + Math.round(22 + tray.fx * 14) + 'px' + MONO; g.fillText(String(m2 ? tray.n : good ? kept : onPeople), pad, H - 24);
        g.fillStyle = good ? '#cfeee8' : '#ffd0c0'; g.font = '10px' + MONO;
        g.fillText(fitS(good ? 'on your people ' + onPeople + (m2 && a.sp ? ' · today ' + Math.max(0, a.sp - a.def) : '') : 'SLA missed ' + st.breach + ' · calls ' + st.ph, tw), pad, H - 9);
      }
      g.restore();
    };
    const drawClose = () => {
      shade(); const a = mondays[0] || blank(), b = mondays[1] || blank(); g.textAlign = 'center';
      g.fillStyle = '#8fb8b0'; g.font = 'bold 12px' + MONO; g.fillText('WHAT THIS MEANS FOR YOU', W / 2, H * .09);
      g.fillStyle = '#7dffb0'; g.shadowColor = '#7dffb0'; g.shadowBlur = (16) * GLOW; g.font = 'bold ' + (WIDE ? 26 : 18) + 'px' + MONO; g.fillText('THE SAME MONDAY, WON', W / 2, H * .09 + 34); g.shadowBlur = 0;
      const dA = Math.max(0, a.sp - a.def), dB = Math.max(0, b.sp - b.def), pc = dA > 0 ? Math.round((1 - dB / dA) * 100) : 0;
      const nums = [[pc > 0 ? '−' + pc + '%' : String(dB), 'tickets that reach your people', dA + ' → ' + dB, '#7dffb0'],
        [String(b.def + b.prev + b.bot), 'resolved by AI or avoided', 'today: ' + (a.def + a.prev + a.bot), '#4fe0c4'],
        [a.breach + ' → ' + b.breach, 'SLA missed', b.breach === 0 ? 'zero, same team' : 'fewer, same team', '#ffd27a']];
      const nw = Math.min(250, (W - 60) / 3), nx0 = W / 2 - nw * 1.5, ny = H * .25;
      nums.forEach(([big, lab, sub, c], k) => { const x = nx0 + k * nw + nw / 2, ap = Math.min(1, Math.max(0, (cardT - .2 - k * .35) * 3)); g.globalAlpha = ap;
        g.fillStyle = c; g.shadowColor = c; g.shadowBlur = (18) * GLOW; g.font = 'bold ' + (WIDE ? 40 : 26) + 'px' + MONO; g.fillText(big, x, ny + 40); g.shadowBlur = 0;
        g.fillStyle = '#dff5f0'; g.font = 'bold 12px' + MONO; wrap(lab, x, ny + 66, nw - 20, 15, 'bold 12px' + MONO, '#dff5f0'); g.fillStyle = '#8fb8b0'; g.font = '11px' + MONO; g.fillText(sub, x, ny + 104); g.globalAlpha = 1; });
      let y = ny + 150; const ap2 = Math.min(1, Math.max(0, (cardT - 1.4) * 2)); g.globalAlpha = ap2;
      const NARROW = W < 640; g.fillStyle = '#ffffff'; g.font = 'bold ' + (NARROW ? 14 : WIDE ? 20 : 14) + 'px' + MONO; g.fillText(fitS('LESS TOIL · FEWER OUTAGES · AI AT WORK', W - 16), W / 2, y); y += 34;
      [['Your people', 'work on what needs judgment, not on tickets that AI can close.'], ['Your employees', 'get answers in seconds, on the portal or in a conversation.'], ['Your services', 'stay up: problems are found and fixed before anyone calls.']].forEach(([h, t2]) => {
        const fs = NARROW ? 11 : 13; g.textAlign = 'center'; g.font = 'bold ' + fs + 'px' + MONO; const hw = g.measureText(h + '  ').width; g.font = fs + 'px' + MONO; const tw = Math.min(W - 24 - hw, g.measureText(t2).width), x0 = W / 2 - (hw + tw) / 2;
        g.textAlign = 'left'; g.fillStyle = '#7dffb0'; g.font = 'bold ' + fs + 'px' + MONO; g.fillText(h, x0, y); g.fillStyle = '#dff5f0'; g.font = fs + 'px' + MONO; g.fillText(fitS(t2, W - 24 - hw), x0 + hw, y); y += NARROW ? 19 : 22; });
      g.globalAlpha = 1; const ap3 = Math.min(1, Math.max(0, (cardT - 2.2) * 2)); g.globalAlpha = ap3; y += 12;
      const bw = Math.min(W - 40, 640); g.fillStyle = 'rgba(255,226,122,.1)'; g.strokeStyle = '#ffe27a'; g.lineWidth = 2; rr(W / 2 - bw / 2, y, bw, 56, 14); g.fill(); g.stroke();
      g.textAlign = 'center'; g.fillStyle = '#ffe27a'; g.font = 'bold 12px' + MONO; g.fillText('NEXT STEP', W / 2, y + 20); g.fillStyle = '#ffffff'; g.font = 'bold ' + (W >= 640 ? 15 : 12) + 'px' + MONO; g.fillText(fitS('Let us choose your first Monday: one service, your data, a value plan.', bw - 20), W / 2, y + 42); g.globalAlpha = 1;
      footnote(H - 50); prompt('SPACE FOR THE MENU', H - 16);
    };
    const drawCompare = () => {
      shade(); const a = mondays[0] || blank(), b = mondays[1] || blank();
      g.textAlign = 'center'; g.fillStyle = '#7dffb0'; g.font = 'bold 22px' + MONO; g.fillText('TWO MONDAYS', W / 2, H * .08);
      g.fillStyle = '#cfeee8'; g.font = '12px' + MONO; g.fillText('Same arrivals. Same team. 45 seconds each.', W / 2, H * .08 + 22);
      let y = H * .08 + 58; const rh = Math.max(13, Math.min(22, (H - 70 - y) / 21));
      const cA = PX + PW * .68, cB = PX + PW - 6;
      g.font = 'bold 11px' + MONO; g.textAlign = 'right'; g.fillStyle = '#ff9a7a'; g.fillText('TODAY', cA, y); g.fillStyle = '#7dffb0'; g.fillText('WITH', cB, y); y += rh;
      const rows = [
        ['Tickets that reached the desk', a.sp - a.def, b.sp - b.def, -1], ['Avoided before a ticket', a.def + a.prev, b.def + b.prev, 1],
        ['Phone calls to the desk', a.ph, b.ph, -1], ['Follow-up emails on open tickets', a.fu, b.fu, -1],
        ['Resolved by AI and automation', a.bot, b.bot, 1], ['Resolved by hand', a.man, b.man, -1], ['SLA misses', a.breach, b.breach, -1], ['Outages', a.out, b.out, -1], ['Service downtime (s)', Math.round(a.dn), Math.round(b.dn), -1],
        ['Laptops lost + licences wasted', a.lost + a.waste, b.lost + b.waste, -1],
      ];
      rows.forEach(([n, va, vb, good]) => {
        g.textAlign = 'left'; g.fillStyle = '#cfeee8'; g.font = '11px' + MONO; g.fillText(n, PX + 4, y);
        g.textAlign = 'right'; g.font = 'bold 14px' + MONO; g.fillStyle = '#ffb59a'; g.fillText(String(va), cA, y);
        g.fillStyle = (vb - va) * good > 0 ? '#7dffb0' : vb === va ? '#cfeee8' : '#ffd27a'; g.fillText(String(vb), cB, y); y += rh;
      });
      y += 4; g.textAlign = 'center'; g.fillStyle = '#ffe27a'; g.font = 'bold 13px' + MONO;
      const less = (a.sp - a.def) - (b.sp - b.def);
      g.fillText(less > 0 ? less + ' fewer tickets reached the service desk' : 'Play it again: the difference grows with knowledge', W / 2, y); y += rh + 8;
      y = zeros(y, rh, b, true);
      footnote(H - 50); prompt(ebc ? 'SPACE  ·  WHAT THIS MEANS FOR YOU' : 'SPACE FOR THE MENU', H - 16);
    };
    const drawTitle = () => {
      g.textAlign = 'center'; g.fillStyle = '#4fe0c4'; g.shadowColor = '#2fb59a'; g.shadowBlur = (16) * GLOW; g.font = 'bold 30px' + MONO; g.fillText('INCIDENT RUSH', W / 2, H * .1 + 10); g.shadowBlur = 0;
      g.fillStyle = '#ffe27a'; g.font = 'bold 14px' + MONO; g.fillText('CLEAR THE DESK', W / 2, H * .1 + 34);
      drawAgent(W / 2, H * .1 + 72, false);
      g.fillStyle = '#7dffb0'; g.font = 'bold 13px' + MONO; g.fillText('0 INCIDENTS  ·  0 OUTAGES', W / 2, H * .1 + 112);
      const L = menuLay();

      [MENU[1]].forEach((m) => { const k = 1;
        const [bx, by, bw, bh] = L.box(0), on = k === menuSel, big = k < 2, c = k === 0 ? '#4fe0c4' : k === 1 ? '#ffd27a' : k === 5 ? '#ff6a5a' : ACTS[k - 1].c;
        g.fillStyle = on ? 'rgba(47,181,154,.2)' : 'rgba(255,255,255,.04)'; g.strokeStyle = on ? c : 'rgba(255,255,255,.16)'; g.lineWidth = on ? 2.5 : 1; rr(bx, by, bw, bh, 12); g.fill(); g.stroke();
        if (big) { g.textAlign = 'left'; g.fillStyle = on ? c : '#e8f4f2'; g.font = 'bold ' + (WIDE ? 17 : 14) + 'px' + MONO; g.fillText((k === 0 ? '▶  ' : '⇄  ') + m.t, bx + 16, by + 24); g.fillStyle = '#9fb8b2'; g.font = '11px' + MONO; g.fillText(m.s, bx + 16, by + 43); }
        else { g.textAlign = 'center'; const [t1, t2] = m.t.split(' · '); g.fillStyle = on ? c : '#cfeee8'; g.font = 'bold ' + (WIDE ? 11 : 9) + 'px' + MONO; g.fillText(t1, bx + bw / 2, by + 20); g.fillStyle = on ? c : '#9fb8b2'; g.fillText(t2 || '', bx + bw / 2, by + 36); }
      });
      g.textAlign = 'left'; g.fillStyle = '#8fb8b0'; g.font = 'bold 10px' + MONO;
      g.textAlign = 'center'; g.fillStyle = '#cfe0e0'; g.font = '12px' + MONO;
      g.fillText(W < 560 ? 'Today · the switch · the same Monday, won' : 'Your Monday today · the switch to one platform · the same Monday with the platform', W / 2, L.box(0)[1] + L.box(0)[3] + 30);
      g.fillStyle = '#8fb8b0'; g.font = '11px' + MONO; g.fillText(W < 560 ? 'TAP = next  ·  DRAG = move the agent' : 'SPACE start   ·   presenter: SPACE or clicker = next   ·   ← → take the controls', W / 2, H - 30); g.fillStyle = '#ffd27a'; g.font = 'bold 10px' + MONO; g.fillText(idleT > 4 ? 'NOBODY PLAYING · THE STORY STARTS BY ITSELF IN ' + Math.max(0, Math.ceil(12 - Math.max(idleT, cardT))) + ' s' : 'Leave it and it plays by itself · touch to take over', W / 2, H - 46);
      g.fillStyle = '#7aa8a0'; g.font = '12px' + MONO; g.fillText('RECORD ' + hi, W / 2, H - 12);
    };

    const ottoTip = () => {
      const live = ents.filter(e => !e.dead);
      const r = live.find(e => e.root); if (r) return 'start with the ' + CATS[r.cat].n + ' root cause';
      const sc = CATS.findIndex((_, c) => storm[c]); if (sc >= 0) return CATS[sc].n + ' storm: clear it ticket by ticket';
      if (live.some(e => e.ready)) return 'a fix is ready for your approval';
      const dk = svcDown.findIndex(v => v > 0); if (dk >= 0) return SVC[dk].n + ' is down: its users are calling';
      if (F.cmdb && live.some(e => e.kind === 'chg' && e.risky)) return 'review the high-impact change';
      if (!F.cmdb && live.some(e => e.kind === 'chg')) return 'change impact unknown: review it';
      if (live.some(e => e.kind === 'cert')) return 'renew the certificate before it expires';
      if (live.some(e => e.kind === 'hw' && e.x > W * .6)) return 'log the laptop before it is lost';
      if (live.some(e => e.kind === 'lic' && e.y > H * .5)) return 'catch the unused licence';
      if (F.spm && live.some(e => e.kind === 'dmd' && !e.good)) return 'reject the demand that does not fit';
      if (onCall()) return 'close the phone call first';
      if (arcTok) return 'catch the Ace jolly';
      if (buildTok) return 'catch the the AI app builder jolly';
      if (!built && live.some(e => e.kind === 'cust')) return 'custom request: no app covers it yet';
      if (up.dex && live.some(e => e.kind === 'sig')) return 'DEX flagged a PC issue';
      if (live.some(e => e.kind === 'alert')) return 'an alert is heading for an outage';
      return 'trending: ' + CATS[hot].n;
    };
    const renderField = () => {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#111a27'); bg.addColorStop(1, '#0a1019'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      { const hl = g.createRadialGradient(W * .5, H * .35, 10, W * .5, H * .35, Math.max(W, H) * .7); hl.addColorStop(0, 'rgba(79,224,196,.06)'); hl.addColorStop(1, 'rgba(79,224,196,0)'); g.fillStyle = hl; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.045)'; for (let gx = 12; gx < W; gx += 24) for (let gy = 12; gy < H; gy += 24) g.fillRect(gx, gy, 1, 1); }
      const okrDraw = (x0, y0, ow, hist, live) => {
        const KR = [
          { z: 'SUPPORT', n: 'Resolved without an agent', up: true, v: h => h.def + h.bot + h.prev, of: h => h.sp + h.prev, ex: h => h.sp },
          { z: 'SUPPORT', n: 'SLA misses', v: h => h.breach, ex: h => h.sp },
          { z: 'SUPPORT', n: 'Phone calls to the desk', v: h => h.ph, ex: h => h.sp },
          { z: 'RUN', n: 'Outages', v: h => h.out, ex: h => h.chg + h.out },
          { z: 'DEPLOY', n: 'Changes that failed', v: h => h.chgFail, ex: h => h.chg },
          { z: 'CONTROL', n: 'Assets lost or wasted', v: h => h.lost + h.waste, ex: h => h.hwOk + h.lost + h.licOk + h.waste },
          { z: 'GOVERN', n: 'Compliance gaps', v: h => h.gap, ex: h => h.cert }];
        const ZC = { PLAN: '#b8a0ff', CONTROL: '#7ad0ff', DEPLOY: '#ffb86b', RUN: '#ff8a8a', SUPPORT: '#7dffb0', GOVERN: '#e0d27a' };
        const fitT = (t, mw) => { if (g.measureText(t).width <= mw) return t; while (t.length > 3 && g.measureText(t + '…').width > mw) t = t.slice(0, -1); return t + '…'; };
        const A = shownCaps(), capR = Math.max(1, Math.ceil(A.length / 2)), rh = 29, top = 106, oh = Math.min(H - 2 * y0, top + KR.length * rh + 22 + capR * 13 + 52 + 52);
        g.fillStyle = 'rgba(12,22,30,.95)'; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; rr(x0, y0, ow, oh, 14); g.fill(); g.stroke();
        g.textAlign = 'left'; g.fillStyle = '#ffd27a'; g.font = 'bold 11px' + MONO; g.fillText('IT OKR DASHBOARD', x0 + 12, y0 + 19);
        g.textAlign = 'right'; g.fillStyle = '#cfe0e0'; g.font = 'bold 9px' + MONO;
        g.fillText(mode === 'monday' ? 'MONDAY ' + monday + '/2' : 'WAVE ' + wave + (live && rushT > 0 ? ' · ' + Math.ceil(rushT) + 's' : ''), x0 + ow - 12, y0 + 19); g.textAlign = 'left';
        g.fillStyle = '#8fb8b0'; g.font = '9px' + MONO; g.fillText(mode === 'monday' ? 'Before = today · Now = with Autonomous IT' : (hist[0].w === 1 && wave === 1 ? 'Before = wave 1, manual' : 'Before = manual day, same volume') + ' · Now = ' + (live ? 'live' : 'this wave'), x0 + 12, y0 + 32);
        const SC = { ACHIEVED: '#7dffb0', 'ON TRACK': '#4fe0c4', IMPROVING: '#ffd27a', 'OFF TRACK': '#ff6a5a' };
        const cur = hist[hist.length - 1], rows = KR.map(k => {
          const act = hist.filter(h => k.ex(h) > 0); if (!act.length || k.ex(cur) < 3) return { k, none: true, low: act.length > 0 && k.ex(cur) > 0 };
          const chap = mode !== 'monday' && (hist[0].w !== 1 || wave > 1) && k.ex(BASE) > 0, val = h => k.up ? Math.min(1, k.v(h) / Math.max(1, k.of(h))) : k.v(h), cv = val(cur);

          const b0 = chap ? null : act[0], bv = chap ? (k.up ? val(BASE) : Math.round(k.v(BASE) / k.ex(BASE) * k.ex(cur))) : val(b0);
          const tag = k.up ? (cv >= .6 ? 'ACHIEVED' : cv >= .35 ? 'ON TRACK' : cv > bv ? 'IMPROVING' : 'OFF TRACK') : (cv === 0 ? 'ACHIEVED' : cv <= bv * .5 ? 'ON TRACK' : cv < bv ? 'IMPROVING' : 'OFF TRACK');
          const fmt = h => h === null ? (k.up ? Math.round(bv * 100) + '%' : String(bv)) : k.up ? Math.round(val(h) * 100) + '%' : String(k.v(h));

          const pc = k.up ? (Math.round((cv - bv) * 100) >= 0 ? '+' : '') + Math.round((cv - bv) * 100) + ' pts' : bv > 0 ? (cv <= bv ? '−' : '+') + Math.round(Math.abs(bv - cv) / bv * 100) + '%' : cv > 0 ? '+' + cv : '0';
          const good = k.up ? cv > bv : cv < bv || (bv === 0 && cv === 0);
          return { k, b0, bv, cv, tag, fmt, pc, good, one: act.length === 1 && !chap };
        });

        { const you = cur.man || 0, sn = (cur.def || 0) + (cur.bot || 0) + (cur.appr || 0) + (cur.prev || 0), t2 = Math.max(1, you + sn), bx = x0 + 12, bw = ow - 24, by = y0 + 48;
          g.fillStyle = '#cfe0e0'; g.font = 'bold 8px' + MONO; g.fillText('WHO DID THE WORK', bx, by - 4);
          g.fillStyle = 'rgba(255,255,255,.07)'; rr(bx, by, bw, 10, 5); g.fill(); g.fillStyle = '#ff9a7a'; g.fillRect(bx, by, bw * you / t2, 10); g.fillStyle = '#7dffb0'; g.fillRect(bx + bw * you / t2, by, bw * sn / t2, 10);
          g.font = 'bold 9px' + MONO; g.fillStyle = '#ff9a7a'; g.fillText('YOU ' + you, bx, by + 22); g.textAlign = 'right'; g.fillStyle = '#7dffb0'; g.fillText('PLATFORM ' + sn, bx + bw, by + 22); g.textAlign = 'left'; }

        { const m = rows.filter(r => !r.none), sx = x0 + 12, sw = ow - 24, sy = y0 + 80; let xx = sx;
          ['ACHIEVED', 'ON TRACK', 'IMPROVING', 'OFF TRACK'].forEach(t => { const n = m.filter(r => r.tag === t).length; if (!n) return; const w = sw * n / Math.max(1, m.length);
            g.fillStyle = SC[t]; rr(xx, sy, w - 2, 13, 4); g.fill(); g.fillStyle = '#06201c'; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText(w > 70 ? n + ' ' + t : String(n), xx + w / 2, sy + 10); xx += w; });
          if (!m.length) { g.fillStyle = '#6f8a86'; g.font = '9px' + MONO; g.textAlign = 'left'; g.fillText('No key result measured yet', sx, sy + 10); } g.textAlign = 'left'; }
        let best = null;
        rows.forEach((r, i) => {
          const k = r.k, y = y0 + top + i * rh;
          g.fillStyle = ZC[k.z]; g.fillRect(x0 + 8, y - 9, 3, 28);
          g.fillStyle = '#e6f4f1'; g.font = 'bold 10px' + MONO; g.fillText(fitT(k.n, ow - 92), x0 + 16, y);
          if (r.none) { g.fillStyle = '#6f8a86'; g.font = '8px' + MONO; g.fillText(k.z + (r.low ? ' · measuring, too few cases yet' : ' · arrives later in the story'), x0 + 16, y + 13); return; }
          const col = SC[r.tag], bx = x0 + 52, bw = ow - 52 - 92, mx = k.up ? 1 : Math.max(1, r.bv, r.cv);
          const bar = (yy, v, c, lab, txt) => { g.fillStyle = 'rgba(255,255,255,.07)'; rr(bx, yy, bw, 5, 2); g.fill(); g.fillStyle = c; rr(bx, yy, Math.max(3, bw * v / mx), 5, 2); g.fill();
            g.fillStyle = '#8fa8a4'; g.font = '7px' + MONO; g.fillText(lab, x0 + 16, yy + 5); g.fillStyle = c; g.font = 'bold 8px' + MONO; g.fillText(txt, bx + bw + 5, yy + 5); };
          bar(y + 5, r.bv, 'rgba(255,138,122,.75)', 'BEFORE', r.fmt(r.b0)); bar(y + 14, r.cv, col, 'NOW', r.fmt(cur));
          g.textAlign = 'right'; g.fillStyle = r.one ? '#8fa8a4' : r.good ? '#7dffb0' : r.pc === '0' ? '#8fa8a4' : '#ff8a7a'; g.font = 'bold 12px' + MONO; g.fillText(r.one ? '—' : r.pc, x0 + ow - 10, y + 1); g.fillStyle = col; g.font = 'bold 8px' + MONO; g.fillText(r.tag, x0 + ow - 10, y + 19); g.textAlign = 'left';
          const gain = k.up ? r.cv - r.bv : (r.bv - r.cv) / Math.max(1, r.bv);
          if (!r.one && gain > 0 && (!best || gain > best.g)) best = { g: gain, k, a: r.fmt(r.b0), c: r.fmt(cur), pc: r.pc };
        });

        let cy = y0 + top + KR.length * rh - 4;
        g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x0 + 10, cy - 8); g.lineTo(x0 + ow - 10, cy - 8); g.stroke();
        g.fillStyle = '#ffd27a'; g.font = 'bold 9px' + MONO; g.fillText('BARRIERS · KEPT OFF THE DESK', x0 + 12, cy + 4);
        [['cat', '▤ CATALOG + PORTAL'], ['ot', '❝ AVA SELF-HEAL'], ['kb', '▮ KNOWLEDGE']].forEach(([id, nm], k) => {
          const cur0 = hist[hist.length - 1] || st, b = BARS[id], yy = cy + 17 + k * 12, sv = cur0[id + 'B'] || 0, rv = cur0[id + 'R'] || 0, bx = x0 + 120, bw = ow - 120 - 52;
          const on = b.on(); g.fillStyle = on ? b.c : '#6f8a86'; g.font = '8px' + MONO; g.fillText(nm, x0 + 12, yy);
          g.fillStyle = 'rgba(255,255,255,.07)'; rr(bx, yy - 6, bw, 6, 2); g.fill();
          if (rv) { g.fillStyle = b.c; rr(bx, yy - 6, Math.max(2, bw * sv / rv), 6, 2); g.fill(); }
          g.textAlign = 'right'; g.fillStyle = on ? '#e6f4f1' : '#6f8a86'; g.font = 'bold 8px' + MONO; g.fillText(on ? sv + '/' + rv : 'later', x0 + ow - 10, yy); g.textAlign = 'left'; });
        cy += 52;
        g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x0 + 10, cy - 8); g.lineTo(x0 + ow - 10, cy - 8); g.stroke();
        g.fillStyle = '#ffd27a'; g.font = 'bold 9px' + MONO; g.fillText(mode === 'monday' ? 'CAPABILITIES AT WORK · THIS MONDAY' : 'CAPABILITIES AT WORK · THIS WAVE', x0 + 12, cy + 4);
        if (!A.length) { g.fillStyle = '#ff9a7a'; g.font = '9px' + MONO; g.fillText('None yet: every ticket by hand', x0 + 12, cy + 18); }
        A.forEach((w, k) => { const cx = x0 + 12 + (k % 2) * (ow - 24) / 2, yy = cy + 18 + Math.floor(k / 2) * 13, f = capFx[w.id] || 0;
          g.fillStyle = w.c; g.globalAlpha = f > 0 ? 1 : .85; g.font = (f > 0 ? 'bold ' : '') + '9px' + MONO; g.fillText(fitT(capLab(w), (ow - 24) / 2 - 30), cx, yy);
          g.textAlign = 'right'; g.font = 'bold 9px' + MONO; g.fillText(String(capN[w.id] || 0), cx + (ow - 24) / 2 - 8, yy); g.textAlign = 'left'; g.globalAlpha = 1; });
        const oy = cy + 18 + capR * 13 + 6;
        if (F.ai) { g.fillStyle = '#9fe8ff'; g.font = 'bold 9px' + MONO; g.fillText('❝ ASK AVA: which OKR improved most?', x0 + 12, oy);
          g.fillStyle = '#e6f4f1'; g.font = '9px' + MONO; g.fillText(fitT(best ? best.k.n + ': ' + best.a + ' → ' + best.c + ' (' + best.pc + ')' : 'Not enough waves yet to compare.', ow - 24), x0 + 12, oy + 13); }
        else { g.fillStyle = '#6f8a86'; g.font = '9px' + MONO; g.fillText(fitT('❝ Ask Ava about your OKRs · arrives in wave ' + UNLOCK.ai, ow - 24), x0 + 12, oy); }
        g.fillStyle = '#6f8a86'; g.font = '8px' + MONO; g.fillText(fitT('% = change vs Before, counted in this game · illustrative', ow - 24), x0 + 12, oy + 27);
      };
      if (DW) {
        g.fillStyle = '#0d141f'; g.fillRect(W, 0, DW, H); g.strokeStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(W + .5, 0); g.lineTo(W + .5, H); g.stroke();
        const list = mode === 'monday' ? mondays.map(m => ({ ...m, w: 0 })).concat(state === 'play' ? [{ ...st, w: 0 }] : []) : hist.concat(state === 'play' || !hist.length ? [{ ...st, w: wave }] : []);
        if (state === 'title' || !list.length) { g.fillStyle = '#ffd27a'; g.font = 'bold 11px' + MONO; g.textAlign = 'left'; g.fillText('IT OKR DASHBOARD', W + 20, 30); g.fillStyle = '#8fb8b0'; g.font = '9px' + MONO; g.fillText('Starts with your first wave.', W + 20, 46); g.fillText('Every key result: before → now.', W + 20, 60); }
        else okrDraw(W + 8, 8, DW - 16, list, state === 'play');
      }
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      if (state === 'title') { drawTitle(); return; }

      g.fillStyle = 'rgba(79,224,196,.08)'; g.fillRect(0, PORTAL_Y - 8, W, 16); g.strokeStyle = 'rgba(79,224,196,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, PORTAL_Y); g.lineTo(W, PORTAL_Y); g.stroke();
      g.fillStyle = 'rgba(160,240,225,.5)'; g.font = '9px' + MONO; g.textAlign = 'center';
      { const pu = Math.max(0, Math.min(5, Math.round(portalUse() * 5) || 0));
        g.fillText((!F.portal ? 'EMAIL · PHONE · WALK-UPS · BASIC PORTAL' : up.ew ? 'EMPLOYEE HUB · AVA ASSISTANT' : up.otto ? 'PORTAL · AVA ASSISTANT' : 'SELF-SERVICE PORTAL') + '   ·   PORTAL USE ' + '▮'.repeat(pu) + '▯'.repeat(5 - pu), W / 2, PORTAL_Y + 3); }
      { let bx = W - 8; g.textAlign = 'right'; g.font = 'bold 9px' + MONO;
        CATS.forEach((c, k) => { if (!knownCat(k)) return; const t = '⚠ KNOWN ISSUE: ' + c.n + ' · WE ARE ON IT'; const tw = g.measureText(t).width + 14;
          g.globalAlpha = .75 + .25 * Math.sin(time * 6); g.fillStyle = 'rgba(60,45,10,.9)'; rr(bx - tw, PORTAL_Y + 18, tw, 15, 7); g.fill(); g.strokeStyle = '#ffd27a'; g.lineWidth = 1; g.stroke();
          g.fillStyle = '#ffd27a'; g.fillText(t, bx - 7, PORTAL_Y + 29); g.globalAlpha = 1; bx -= tw + 6; }); g.textAlign = 'center'; }
      if (state === 'play' || state === 'card' || state === 'summary' || state === 'upgrade' || state === 'switch') Object.entries(BARS).forEach(([id, b]) => {
        if (!b.on()) return;
        const fx = id === 'kb' ? kbFx : id === 'ot' ? otFx : catFx, f = fill(b);
        for (let k = 0; k < NT; k++) {
          const x = ((k * TW + time * b.sp) % W + W) % W;
          const draw = (xx) => {
            if (solidK(b, k)) { g.globalAlpha = .45 + .4 * f + fx; g.fillStyle = b.c; g.shadowColor = b.c; g.shadowBlur = (6 + 8 * f) * GLOW; rr(xx + 2, b.y - 3, TW - 4, 6, 3); g.fill(); g.shadowBlur = 0; }
            else if (b.crack[k] > 0) { g.globalAlpha = .5 * b.crack[k] / 2.5; g.strokeStyle = '#ff8a7a'; g.setLineDash([3, 3]); g.lineWidth = 1; rr(xx + 2, b.y - 3, TW - 4, 6, 3); g.stroke(); g.setLineDash([]); }
            else { g.globalAlpha = .12; g.fillStyle = b.c; g.fillRect(xx + 4, b.y - .5, TW - 8, 1); }
          };
          draw(x); if (x + TW > W) draw(x - W);
        }
        g.globalAlpha = 1; g.textAlign = 'left'; g.font = 'bold 9px' + MONO; g.fillStyle = b.c;
        const pips = Math.max(0, Math.min(5, Math.round(f * 5) || 0)); { const lt = b.name + '  ' + '▮'.repeat(pips) + '▯'.repeat(5 - pips); g.fillStyle = 'rgba(6,18,22,.82)'; rr(4, b.y - 17, g.measureText(lt).width + 8, 13, 3); g.fill(); g.fillStyle = b.c; } g.fillText(b.name + '  ' + '▮'.repeat(pips) + '▯'.repeat(5 - pips), 8, b.y - 7);

        const sv = st[id + 'B'], rv = st[id + 'R'], pp = b.pop || 0;
        g.textAlign = 'right'; g.font = 'bold ' + Math.round(10 + pp * 6) + 'px' + MONO; g.fillStyle = sv ? b.c : 'rgba(255,170,150,.8)';
        { const t1 = sv ? '✓ ' + sv + ' KEPT OFF THE DESK' : 'NOTHING STOPPED YET', w1 = g.measureText(t1).width; const c1 = g.fillStyle; g.fillStyle = 'rgba(6,18,22,.88)'; rr(W - 14 - w1, b.y - 19 - pp * 3, w1 + 10, 15 + pp * 4, 3); g.fill(); g.fillStyle = c1;
          if (pp > 0) { g.shadowColor = b.c; g.shadowBlur = (10) * GLOW; }
          g.fillText(t1, W - 8, b.y - 7); g.shadowBlur = 0; }
        if (rv) { const t2 = sv + ' of ' + rv + ' that reached it'; g.font = '8px' + MONO; const w2 = g.measureText(t2).width; g.fillStyle = 'rgba(6,18,22,.88)'; rr(W - 12 - w2, b.y + 5, w2 + 8, 11, 3); g.fill(); g.fillStyle = 'rgba(230,244,241,.75)'; g.fillText(t2, W - 8, b.y + 13); }
        g.textAlign = 'left';
      });
      g.strokeStyle = 'rgba(255,90,74,.5)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(0, SLA_Y); g.lineTo(W, SLA_Y); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,120,110,.6)'; g.fillText('SLA', 18, SLA_Y - 4);
      if (bT > 0 && !F.spec) { g.fillStyle = 'rgba(122,216,255,.07)'; g.fillRect(0, PORTAL_Y, W, SLA_Y - PORTAL_Y); }
      CATS.forEach((_, c) => { const r = ents.find(e => e.root && e.cat === c && !e.dead); if (r) { g.strokeStyle = 'rgba(255,90,74,.35)'; g.lineWidth = 1; ents.forEach(e => { if (e.kind === 'inc' && e.cat === c && e.storm && e !== r && !e.dead) { g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(e.x, e.y); g.stroke(); } }); } });
      if (chgOn() || alertsOn()) SVC.forEach((sv, k) => {
        const x = svcX(k), dn = svcDown[k] > 0; g.font = 'bold 8px' + MONO; const w = Math.max(86, g.measureText(sv.n + (dn ? ' DOWN ' + Math.ceil(svcDown[k]) + 's' : ' · UP')).width + 22); g.globalAlpha = dn ? .75 + .25 * Math.sin(time * 8) : .85;
        g.fillStyle = dn ? 'rgba(255,90,74,.25)' : 'rgba(125,255,176,.08)'; g.strokeStyle = dn ? '#ff5a4a' : 'rgba(125,255,176,.35)'; g.lineWidth = 1; rr(x - w / 2, SLA_Y + 6, w, 14, 7); g.fill(); g.stroke();
        g.fillStyle = dn ? '#ffb0a0' : '#9ff7c8'; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText(sv.n + (dn ? ' DOWN ' + Math.ceil(svcDown[k]) + 's' : ' · UP'), x, SLA_Y + 16); g.globalAlpha = 1;
      });
      if (up.dex) { g.fillStyle = 'rgba(207,232,255,.55)'; g.font = 'bold 9px' + MONO; g.textAlign = 'right'; g.fillText('DEX ◉', W - 8, SLA_Y - 4); }
      ents.forEach(drawEnt);
      if (state !== 'title' && (!LW && (mode !== 'monday' || (ebc && beatCur))) && !teach && ((tell && CARD['w' + wave] && mode !== 'monday') || beatCur)) { const cd0 = mode === 'monday' ? { title: monday === 1 ? 'TODAY' : 'WITH THE PLATFORM', c: '#ffd27a', line: '' } : CARD['w' + wave] || { title: 'STORY', c: '#9ff7e6', line: '' }, cd = beatCur ? { title: cd0.title, c: beatCur.c, line: beatCur.txt } : cd0, t1 = (mode === 'monday' ? cd.title : CARD['w' + wave] ? 'CHAPTER ' + wave + ' · ' + cd.title : 'STORY') + (beatCur ? ' ·' : ''), t2 = cd.line; if (beatCur) g.globalAlpha = Math.min(1, beatCur.t * 4);

        const sowOn = sowT > 0 && sowI && state === 'play', avail = sowOn ? W - 236 - 28 : W - 16;
        g.font = 'bold 11px' + MONO; const w1 = g.measureText(t1).width; g.font = '11px' + MONO; const w2 = g.measureText('  ' + t2).width;
        if (w1 + w2 + 28 <= avail) {
          const cw2 = w1 + w2 + 28, cx2 = sowOn ? 8 : W / 2 - cw2 / 2, cy2 = W < 560 ? H - 26 : SLA_Y - 30;
          g.fillStyle = 'rgba(6,14,20,.78)'; rr(cx2, cy2, cw2, 22, 11); g.fill(); g.strokeStyle = cd.c; g.globalAlpha = .5; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
          g.textAlign = 'left'; g.fillStyle = cd.c; g.font = 'bold 11px' + MONO; g.fillText(t1, cx2 + 14, cy2 + 15); g.fillStyle = '#dff5f0'; g.font = '11px' + MONO; g.fillText('  ' + t2, cx2 + 14 + w1, cy2 + 15);
        } else {
          const words = t2.split(' '), lines = ['']; g.font = '11px' + MONO;
          words.forEach(wd => { const tr = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + wd : wd; if (g.measureText(tr).width > avail - 28 && lines[lines.length - 1] && lines.length < 2) lines.push(wd); else lines[lines.length - 1] = tr; });
          lines[lines.length - 1] = fitS(lines[lines.length - 1], avail - 28);
          const lw = Math.max(w1, ...lines.map(l => g.measureText(l).width)), cw2 = Math.min(avail, lw + 28), chh = 20 + 14 * lines.length, cx2 = sowOn ? 8 : W / 2 - cw2 / 2, cy2 = W < 560 ? H - chh - 4 : SLA_Y - 8 - chh;
          g.fillStyle = 'rgba(6,14,20,.82)'; rr(cx2, cy2, cw2, chh, 11); g.fill(); g.strokeStyle = cd.c; g.globalAlpha = .5; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
          g.textAlign = 'left'; g.fillStyle = cd.c; g.font = 'bold 11px' + MONO; g.fillText(fitS(t1, cw2 - 28), cx2 + 14, cy2 + 15); g.fillStyle = '#dff5f0'; g.font = '11px' + MONO; lines.forEach((l, j) => g.fillText(l, cx2 + 14, cy2 + 29 + 14 * j));
        }
        g.globalAlpha = 1; }
      if (sowT > 0 && sowI && state === 'play' && !teach) {
        const pw = 236, px = W - pw - 10, py = SLA_Y - 168, a = Math.min(1, sowT * 2);
        g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(10,24,30,.95)'; g.strokeStyle = '#4fe0c4'; g.lineWidth = 1.5; rr(px, py, pw, 154, 8); g.fill(); g.stroke();
        g.fillStyle = '#4fe0c4'; rr(px, py, pw, 18, 8); g.fill(); g.fillRect(px, py + 9, pw, 9);
        g.fillStyle = '#06201c'; g.font = 'bold 9px' + MONO; g.textAlign = 'left'; g.fillText(fitS((sowI.ai ? 'AI AGENTS + AI ASSIST · ' : 'WORKSPACE · ') + (sowI.typ === 'REQ' ? 'REQ' : 'INC') + ' P' + sowI.pri + ' ' + CATS[sowI.cat].n, pw - 14), px + 8, py + 13);
        const rows = [
          [sowI.ai ? '✓' : '○', sowI.ai ? 'AI agent triage: category, priority, group set' : 'Triage: read and routed by hand', sowI.ai],
          [sowI.ai ? '✓' : '○', sowI.ai ? 'AI Assist: summary ready, no reading' : 'Summary: arrives with AI (wave ' + UNLOCK.ai + ')', sowI.ai],
          [sowI.kb ? '✓' : '·', sowI.kb ? 'Knowledge: article suggested, one click' : 'Knowledge: no article yet for this topic', sowI.kb],
          [sowI.sim ? '✓' : '·', 'Similar incidents: ' + sowI.sim + ' open on ' + CATS[sowI.cat].n, sowI.sim > 0],
          [sowI.ai ? '✓' : '○', sowI.ai ? 'Resolution notes drafted for you' : 'Resolution notes: typed by hand', sowI.ai],
          [sowI.ai ? '✓' : '○', sowI.ai ? 'Knowledge article generated from the fix' : 'New article: written by hand, if ever', sowI.ai]];
        g.fillStyle = sowI.ai ? '#ffe27a' : '#ff9a7a'; g.font = 'bold 9px' + MONO; g.fillText(sowI.ai ? '⏱ ANALYSIS TIME CUT · START FROM THE FIX' : '⏱ MOST OF THE TIME GOES INTO READING', px + 10, py + 145);
        rows.forEach(([ic, t, ok], k) => { g.fillStyle = ok ? '#7dffb0' : '#8fa8a4'; g.font = 'bold 9px' + MONO; g.fillText(ic, px + 10, py + 34 + k * 18); g.font = '9px' + MONO; g.fillStyle = ok ? '#e6f4f1' : '#8fa8a4'; g.fillText(t, px + 24, py + 34 + k * 18); });
        g.restore();
      }
      if (up.ws && state === 'play') {
        const live = ents.filter(e => !e.dead && e.kind === 'inc' && e.y > SPAWN_Y);
        live.forEach(e => { if (e.pri <= 2) { const t = Math.max(0, (SLA_Y - e.y) / Math.max(1, e.vy)); g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillStyle = t < 5 ? '#ff7a7a' : '#cfeee8'; g.fillText('SLA ' + Math.ceil(t) + 's', e.x, e.y + 26); } });
        const nx = live.sort((a, b) => (b.y / SLA_Y + (5 - b.pri) * .12) - (a.y / SLA_Y + (5 - a.pri) * .12))[0];
        if (nx) { const p = 4 + 2 * Math.sin(time * 8), w = 30 + p, h = 22 + p; g.strokeStyle = '#4fe0c4'; g.lineWidth = 2;
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { g.beginPath(); g.moveTo(nx.x + sx * w, nx.y + sy * (h - 7)); g.lineTo(nx.x + sx * w, nx.y + sy * h); g.lineTo(nx.x + sx * (w - 8), nx.y + sy * h); g.stroke(); });
          g.font = 'bold 8px' + MONO; g.fillStyle = '#4fe0c4'; g.textAlign = 'center'; g.fillText(F.ai ? 'AI · NEXT BEST' : 'NEXT BEST', nx.x, nx.y - h - 3); }
      }
      crates.forEach(c => drawCrate(c.x, c.y + Math.sin(c.t * 6) * 2, CATS[c.cat].c));
      if (false) crates.forEach(c => { const col = CATS[c.cat].c; g.save(); g.translate(c.x, c.y + Math.sin(c.t * 6) * 2); g.shadowColor = col; g.shadowBlur = (12) * GLOW; g.fillStyle = 'rgba(6,16,18,.92)'; g.strokeStyle = col; g.lineWidth = 2; g.fillRect(-10, -12, 20, 24); g.strokeRect(-10, -12, 20, 24); g.shadowBlur = 0; g.fillStyle = col; g.fillRect(-6, -8, 12, 2); g.fillRect(-6, -3, 12, 2); g.fillRect(-6, 2, 8, 2); g.restore(); });
      bolts.forEach(b => { g.fillStyle = b.ai ? '#d8b8ff' : '#9ff7e6'; g.shadowColor = b.ai ? '#b88cff' : '#4fe0c4'; g.shadowBlur = (6) * GLOW; g.fillRect(b.x - 1.5, b.y - 6, 3, 12); }); g.shadowBlur = 0;
      for (let k = 0; k < up.flow; k++) { const bx = W * (k + 1) / (up.flow + 1); drawAgent(bx, AG_Y + 6, true); g.strokeStyle = 'rgba(111,217,196,.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, AG_Y - 10); g.lineTo(bx, SLA_Y); g.stroke(); }
      if (spec && up.spec > 0) drawSpec();
      if (buildTok) drawTok('build', buildTok.x, buildTok.y, buildTok.t);
      if (arcTok) { drawTok('arc', arcTok.x, arcTok.y, arcTok.t); g.fillStyle = ARC_C; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText('CATCH · ACE TASK', arcTok.x, arcTok.y + 32); }
      if (false) {
        g.save(); g.translate(buildTok.x, buildTok.y + Math.sin(buildTok.t * 5) * 3); g.rotate(Math.sin(buildTok.t * 2) * .15);
        g.shadowColor = BA_C; g.shadowBlur = (18 + 6 * Math.sin(buildTok.t * 8)) * GLOW; g.fillStyle = '#1e2a10'; g.strokeStyle = BA_C; g.lineWidth = 2.5; rr(-15, -19, 30, 38, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = BA_C; g.font = 'bold 15px' + MONO; g.textAlign = 'center'; g.fillText('</>', 0, 3); g.font = 'bold 6.5px' + MONO; g.fillText('BUILD', 0, 13); g.fillText('★', -9, -11); g.fillText('★', 9, -11);
        g.restore();
      }
      if (false) {
        g.save(); g.translate(arcTok.x, arcTok.y + Math.sin(arcTok.t * 5) * 3); g.rotate(Math.sin(arcTok.t * 2) * .15);
        g.shadowColor = ARC_C; g.shadowBlur = (18 + 6 * Math.sin(arcTok.t * 8)) * GLOW; g.fillStyle = '#2a1030'; g.strokeStyle = ARC_C; g.lineWidth = 2.5; rr(-15, -19, 30, 38, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = ARC_C; g.font = 'bold 15px' + MONO; g.textAlign = 'center'; g.fillText('A', 0, 2); g.font = 'bold 7px' + MONO; g.fillText('ACE', 0, 13); g.fillText('★', -9, -11); g.fillText('★', 9, -11);
        g.restore();
      }
      if (!(agent.inv > 0 && Math.floor(time * 14) % 2)) drawAgent(agent.x, AG_Y, false);
      if (onCall()) { g.textAlign = 'center'; g.fillStyle = '#ff9a8a'; g.font = 'bold 10px' + MONO; g.globalAlpha = .7 + .3 * Math.sin(time * 6); g.fillText('☎ ON A CALL · SLOWER', agent.x, AG_Y + 22); g.globalAlpha = 1; }
      else if (combo >= 6) { g.textAlign = 'center'; g.fillStyle = '#ffe27a'; g.font = 'bold 12px' + MONO; g.fillText('COMBO x' + mult(), agent.x, AG_Y + 22); }
      arts.forEach(a => { g.globalAlpha = .35; g.strokeStyle = a.c; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y + 8); g.lineTo(a.x, Math.min(AG_Y, a.y + 46)); g.stroke();
        g.globalAlpha = 1; g.fillStyle = 'rgba(8,24,28,.92)'; g.strokeStyle = '#7dffb0'; g.lineWidth = 1.5; rr(a.x - 9, a.y - 11, 18, 22, 3); g.fill(); g.stroke();
        g.fillStyle = '#7dffb0'; for (let l = 0; l < 3; l++) g.fillRect(a.x - 5, a.y - 5 + l * 5, l === 2 ? 6 : 10, 2);
        g.fillStyle = a.c; g.font = 'bold 9px' + MONO; g.textAlign = 'center'; g.fillText('↑ KB', a.x, a.y - 15); });
      ghosts.forEach(q => { const k = q.t / 1.1, yy = q.y - 6 - k * 34, a = 1 - k;
        g.globalAlpha = a; g.fillStyle = 'rgba(8,24,28,.9)'; g.strokeStyle = q.c; g.lineWidth = 1.5; rr(q.x - 17, yy - 9, 34, 16, 4); g.fill(); g.stroke();
        g.fillStyle = q.c; g.textAlign = 'center'; g.font = 'bold 9px' + MONO; g.fillText(q.ic + ' ✓', q.x, yy + 3);
        g.font = 'bold 8px' + MONO; g.fillText(q.lbl, q.x, yy - 13); g.textAlign = 'left'; g.globalAlpha = 1; });
      rings.forEach(r => { const k = r.t / r.life; g.strokeStyle = r.color; g.globalAlpha = 1 - k; g.lineWidth = r.w * (1 - k * .6); g.beginPath(); g.arc(r.x, r.y, 6 + r.r1 * k, 0, 7); g.stroke(); }); g.globalAlpha = 1;

      g.fillStyle = 'rgba(14,26,34,.88)'; g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; rr(4, 3, W - 8, 52, 12); g.fill(); g.stroke();
      if (WIDE && F.ai && W >= 640) { const sw = 200; g.fillStyle = 'rgba(255,255,255,.06)'; rr(W / 2 - sw / 2, 7, sw, 16, 8); g.fill(); g.fillStyle = '#9fb8b4'; g.font = '10px' + MONO; g.textAlign = 'left'; g.fillText('⌕  Ask Ava anything or search', W / 2 - sw / 2 + 10, 18.5); }
      g.textAlign = 'left'; g.fillStyle = '#eafff9'; g.font = 'bold 14px' + MONO;
      if (mode === 'monday') { g.fillText(monday === 1 ? 'TODAY · MOSTLY MANUAL' : 'WITH AUTONOMOUS IT', 10, 17); g.textAlign = 'right'; g.fillText((momCur ? momCur.clk + '  ·  ' : '') + Math.max(0, Math.ceil(mondayT)) + 's', W - 10, 17); }
      else { g.fillText('SCORE ' + score, 10, 17); g.textAlign = 'right'; g.fillText('RECORD ' + hi, W - 10, 17); }
      const chip = (x, label, v) => { g.textAlign = 'left'; g.font = 'bold ' + (WIDE ? 10 : 8) + 'px' + MONO; const ok = v === 0; g.fillStyle = ok ? 'rgba(125,255,176,.12)' : 'rgba(255,90,74,.16)'; const w = g.measureText(label + ' ' + v).width + 10; rr(x, 23, w, 15, 4); g.fill(); g.fillStyle = ok ? '#7dffb0' : '#ff7a7a'; g.fillText(label + ' ' + v, x + 5, 34); return x + w + 4; };
      let cx = 10; SIX(st, mode === 'monday').forEach(([ph, , v, on]) => { if (on) cx = chip(cx, ph, v); });
      if (WIDE) { g.textAlign = 'right'; g.font = '10px' + MONO; g.fillStyle = '#7dffb0'; g.fillText('SELF-SERVICE ' + st.def + ' of ' + st.sp, W - 10, 34); }
      const label = mode === 'monday' ? 'TWO MONDAYS · ' + monday + '/2' : (isBoss() ? 'MAJOR OUTAGE' : ACTS[act()].name) + ' · WAVE ' + wave + (isBoss() ? '' : mode !== 'monday' ? '  ' + Math.max(0, Math.ceil(rushT)) + 's' : '  ' + Math.min(handled, quota) + '/' + quota);
      g.textAlign = 'left'; g.fillStyle = mode === 'monday' ? (monday === 1 ? '#ff9a7a' : '#7dffb0') : ACTS[act()].c; g.font = 'bold 10px' + MONO; g.fillText(label, 10, 50);
      if (state === 'play') { const [ds, dc] = deskState(), lx = 10 + g.measureText(label).width + 12; g.font = 'bold 10px' + MONO; const tw2 = g.measureText('DESK: ' + ds).width + 16;
        g.fillStyle = dc; g.globalAlpha = ds === 'CRITICAL' ? .75 + .25 * Math.sin(time * 9) : 1; rr(lx, 40, tw2, 14, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#0b1418'; g.fillText('DESK: ' + ds, lx + 8, 51); }
      g.textAlign = 'right'; g.fillStyle = auto ? '#ffd27a' : '#bfe9ff'; if (W >= 560) g.fillText(auto ? 'AUTOPILOT · any key to play' : (F.ai ? 'AVA: ' : 'TIP: ') + ottoTip(), W - 10, 50);
      g.fillStyle = 'rgba(4,12,16,.92)'; g.fillRect(0, DOCK_Y, W, DOCK); g.strokeStyle = 'rgba(79,224,196,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, DOCK_Y + .5); g.lineTo(W, DOCK_Y + .5); g.stroke();

      if (WIDE) {
      g.font = 'bold 8px' + MONO; g.textAlign = 'left'; g.fillStyle = up.ws ? '#4fe0c4' : '#ff9a7a'; g.fillText(up.ws ? (F.ai ? 'WORKSPACE · AI AGENTS TRIAGE · AI ASSIST SUMMARISES' : 'AGENT WORKSPACE · ONE VIEW') : '3 CONSOLES · SWIVEL CHAIR · SLOWER', 12, DOCK_Y + 8);
      if (!F.kb) { g.fillStyle = 'rgba(255,170,150,.75)'; g.font = '9px' + MONO; g.textAlign = 'left'; g.fillText('POOR KNOWLEDGE · FEW ARTICLES', 12, DOCK_Y + 20); }
      else CATS.forEach((c, k) => { const x = 10 + k * 66; g.fillStyle = c.c; g.globalAlpha = .9; g.font = 'bold 8px' + MONO; g.textAlign = 'left'; g.fillText(c.n, x, DOCK_Y + 19); g.globalAlpha = 1; for (let l = 0; l < 3; l++) { g.fillStyle = l < kb[k] ? c.c : 'rgba(255,255,255,.15)'; g.fillRect(x + l * 14, DOCK_Y + 23, 11, 4); } if (catalog[k]) { g.fillStyle = ARC_C; g.font = 'bold 8px' + MONO; g.fillText('◆'.repeat(catalog[k]), x + 44, DOCK_Y + 28); } });
      g.fillStyle = '#ff7a7a'; g.font = 'bold 13px' + MONO; g.textAlign = 'left';
      if (mode !== 'monday') { g.textAlign = 'right'; g.font = 'bold 11px' + MONO; g.fillStyle = '#ff7a7a'; g.fillText('SLA ' + '■'.repeat(Math.max(0, sla)) + '□'.repeat(Math.max(0, slaMax - sla)), W - 10, DOCK_Y + 12); g.textAlign = 'left'; }
      { const A = shownCaps(); let x = 10, y = DOCK_Y + 32; g.textAlign = 'left'; g.font = 'bold 9px' + MONO;
        if (!A.length) { g.fillStyle = 'rgba(255,170,150,.85)'; g.fillText('CAPABILITIES ON DUTY: NONE YET · EVERY TICKET BY HAND', x, y + 12); }
        else { g.fillStyle = '#8fb8b0'; g.fillText('ON DUTY', x, y + 12); const x1 = x + g.measureText('ON DUTY').width + 8; x = x1;
          A.forEach(w => { const t = capLab(w) + (capN[w.id] ? ' · ' + capN[w.id] : ''), tw = g.measureText(t).width + 14, f = capFx[w.id] || 0;
            if (x + tw > W - 8) { x = x1; y += 20; }
            g.fillStyle = f > 0 ? w.c : 'rgba(8,20,24,.9)'; g.strokeStyle = w.c; g.lineWidth = 1.2; if (f > 0) { g.shadowColor = w.c; g.shadowBlur = (16 * f) * GLOW; }
            rr(x, y, tw, 17, 8); g.fill(); g.stroke(); g.shadowBlur = 0; g.fillStyle = f > 0 ? '#06201c' : w.c; g.fillText(t, x + 7, y + 12); x += tw + 5; }); } }
      }
      beams.forEach(b => { if (!b.c) return; g.save(); g.globalAlpha = Math.max(0, 1 - b.t / .5); g.strokeStyle = b.c; g.lineWidth = 4; g.shadowColor = b.c; g.shadowBlur = (16) * GLOW; g.beginPath(); g.moveTo(b.ax, b.ay != null ? b.ay : AG_Y - 14); g.lineTo(b.x, b.y); g.stroke(); g.restore(); });
      if (flowBot) { g.save(); g.globalAlpha = Math.min(1, flowBot.t); drawAgent(flowBot.x, AG_Y + 4, true); g.restore(); }
      if (portalT > 0) { g.fillStyle = 'rgba(125,255,176,' + (.15 + .1 * Math.sin(time * 12)) + ')'; g.fillRect(0, PORTAL_Y - 4, W, 10); }
      g.textAlign = 'right'; g.font = '11px' + MONO; const coach = F.spec && spec;
      if (false) g.fillStyle = bCD > 0 ? '#567' : coach ? '#d8b8ff' : '#9fe8ff';
      g.textAlign = 'left';
      if (bannerT > 0 && state === 'play' && !teach) centerBanner([bannerTxt], bannerC);
      if (teach && state === 'play') {
        const w = WPN.find(x => x.id === teach.id), bw = Math.min(W - 40, 620), bx = W / 2 - bw / 2, by = H * .5, bh = teach.ph === 'wait' ? 104 : 74, pu = .5 + .5 * Math.sin(time * 6);
        g.fillStyle = 'rgba(4,12,16,.92)'; g.strokeStyle = w.c; g.lineWidth = teach.ph === 'wait' ? 3 : 2; g.shadowColor = w.c; g.shadowBlur = (teach.ph === 'wait' ? 18 + 18 * pu : 18) * GLOW; rr(bx, by, bw, bh, 16); g.fill(); g.stroke(); g.shadowBlur = 0; g.textAlign = 'center';
        if (teach.ph === 'wait') {

          g.font = 'bold 12px' + MONO; const kt = '★  NEW CAPABILITY  ★', kw = g.measureText(kt).width + 30; g.fillStyle = w.c; rr(W / 2 - kw / 2, by - 13, kw, 24, 12); g.fill(); g.fillStyle = '#061418'; g.fillText(kt, W / 2, by + 4);
          g.fillStyle = '#ffb0a0'; g.font = 'bold 12px' + MONO; g.fillText(fitS('THE PROBLEM: ' + TEACH[teach.id].toUpperCase(), bw - 30), W / 2, by + 32);
          const pr = Math.min(1, teach.t / TEACH_T()); g.fillStyle = w.c; g.font = 'bold ' + (WIDE ? 22 : 15) + 'px' + MONO; g.fillText(fitS(w.name.indexOf(w.ic + ' ') === 0 ? w.name : w.ic + '  ' + w.name, bw - 30), W / 2, by + 60);
          g.fillStyle = '#dff5f0'; g.font = '11px' + MONO; g.fillText(fitS(w.what, bw - 40), W / 2, by + 80);
          g.fillStyle = 'rgba(255,255,255,.12)'; rr(bx + 24, by + 90, bw - 48, 6, 3); g.fill(); g.fillStyle = w.c; rr(bx + 24, by + 90, Math.max(6, (bw - 48) * pr), 6, 3); g.fill();
        } else {
          g.fillStyle = '#7dffb0'; g.font = 'bold ' + (WIDE ? 22 : 16) + 'px' + MONO; g.fillText(capLab(w) + ': ' + teach.n + (teach.n === 1 ? ' ITEM' : ' ITEMS') + ' HANDLED · SAME TEAM', W / 2, by + 32);
          g.fillStyle = '#dff5f0'; g.font = '12px' + MONO; g.fillText(w.what + ' From now on it works on its own.', W / 2, by + 56);
        }
      }
      if (state === 'summary' && WIDE && hist.length && PX > 200) {
        const cw = PX - 40, cx = 20, ch = 220, cy = 90, n = hist.length, bw = Math.min(22, (cw - 10) / n - 4), mx = Math.max(1, ...hist.map(h => h.hand + h.plat));
        g.fillStyle = 'rgba(12,22,30,.92)'; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; rr(cx - 8, cy - 34, cw + 16, ch + 70, 14); g.fill(); g.stroke();
        g.textAlign = 'left'; g.fillStyle = '#ffd27a'; g.font = 'bold 11px' + MONO; g.fillText('YOUR JOURNEY, WAVE BY WAVE', cx, cy - 16);
        hist.forEach((h, k) => { const x = cx + 6 + k * (bw + 4), hh = h.hand / mx * ch, hp = h.plat / mx * ch, base = cy + ch;
          g.fillStyle = '#ff9a7a'; g.fillRect(x, base - hh, bw, hh); g.fillStyle = '#7dffb0'; g.fillRect(x, base - hh - hp, bw, hp);
          if (h.miss) { g.fillStyle = '#ff5a4a'; g.font = 'bold 8px' + MONO; g.textAlign = 'center'; g.fillText('!' + h.miss, x + bw / 2, base - hh - hp - 4); }
          g.fillStyle = '#8fb8b0'; g.font = '8px' + MONO; g.textAlign = 'center'; g.fillText(h.w, x + bw / 2, base + 11); });
        g.textAlign = 'left'; g.font = 'bold 10px' + MONO; g.fillStyle = '#ff9a7a'; g.fillRect(cx, cy + ch + 20, 9, 9); g.fillText('by hand', cx + 14, cy + ch + 28);
        g.fillStyle = '#7dffb0'; g.fillRect(cx + 80, cy + ch + 20, 9, 9); g.fillText('by the platform', cx + 94, cy + ch + 28);
        g.fillStyle = '#ff5a4a'; g.fillText('!n missed', cx, cy + ch + 2 + 26 + 0 * 0 + 14);
      }

if (state === 'summary' && hist.length && mode !== 'monday' && (okrSide() || okrPage)) {
        const side = okrSide(); okrDraw(side ? PX + PW + 12 : PX, side ? 56 : 66, side ? W - 12 - (PX + PW + 12) : PW, hist, false);
      }
      if (state === 'summary' && !(okrPage && !okrSide() && !DW)) {
        const pt = 66, ph = Math.min(H - 80, 440), rs = Math.min(20, Math.floor((ph - 132) / 24));
        g.fillStyle = 'rgba(12,22,30,.96)'; g.strokeStyle = ACTS[act()].c; g.lineWidth = 2; rr(PX, pt, PW, ph, 16); g.fill(); g.stroke();
        const zero = st.breach === 0 && st.out === 0;
        g.textAlign = 'center'; g.fillStyle = zero ? '#7dffb0' : '#4fe0c4'; g.shadowColor = g.fillStyle; g.shadowBlur = (zero ? 18 : 0) * GLOW; g.font = 'bold ' + (zero ? 30 : 20) + 'px' + MONO;
        g.fillText(zero ? 'ZERO!' : 'WAVE ' + wave + ' CLEARED', W / 2, pt + 38); g.shadowBlur = 0;
        if (hist.length > 1 && mode !== 'monday') { const h0 = hist[0], h1 = hist[hist.length - 1]; g.fillStyle = '#ffd27a'; g.font = 'bold 11px' + MONO;
          g.fillText('SAME MONDAY, WAVE 1 → NOW  ·  the platform handled ' + h0.plat + ' → ' + h1.plat + '  ·  you ' + h0.hand + ' → ' + h1.hand + '  ·  missed ' + h0.miss + ' → ' + h1.miss, W / 2, pt + 78); }
        if (zero) { g.fillStyle = '#cfeee8'; g.font = '11px' + MONO; g.fillText('No SLA missed, no outage', W / 2, pt + 56); }
        [['Same team (1 person): work handled', String(st.sp - st.breach)], ['Tickets and requests raised', st.sp], ['Resolved by self-service', st.def + ' of ' + st.sp], ['Stopped: known issue · catalog · Ava · KB', st.kiB + ' · ' + st.catB + ' · ' + st.otB + ' · ' + st.kbB], ['Related closed by major incident · AIOps fixes', st.miK + ' · ' + st.aiP], ['Changes automated (faster time to market)', st.ttm], ['AI agents: ITSM triage · ITOM alerts · DEX diagnosis', st.agI + ' · ' + st.agO + ' · ' + st.agD], ['Systems & external AI: by hand · not synced · orchestrated', st.extH + ' · ' + st.extO + ' · ' + st.extA], ['Licence audits: by hand · findings · ready', st.audH + ' · ' + st.audF + ' · ' + st.audR + (st.audS ? '  (' + Math.round(st.audS) + 's open)' : '')], ['Excel trackers: by hand · out of date · retired', st.xlsH + ' · ' + st.xlsO + ' · ' + st.xlsR], ['Phone calls · emails · walk-ups', st.ph + ' · ' + st.ml + ' · ' + st.walk], ['Follow-up emails (avoided)', st.fu + ' (' + st.fuAv + ')'], ['Prevented (DEX flags, alerts)', st.prev], ['Resolved by AI and flows', st.bot], ['Resolved by the team', st.man], ['Changes (low risk passed)', st.chg + ' (' + st.chgOk + ')'], ['Laptops lost · licences wasted', st.lost + ' · ' + st.waste], ['Demands not aligned approved', st.mis + (st.delay ? ' (+' + st.delay + ' days)' : '')], ['SLA misses', st.breach], ['Outages', st.out], ['Service downtime', Math.round(st.dn) + 's']]
          .forEach(([a, b], k) => { g.textAlign = 'left'; g.fillStyle = '#cfeee8'; g.font = (rs < 16 ? 10 : 12) + 'px' + MONO; g.fillText(a, PX + 16, pt + 104 + k * rs); g.textAlign = 'right'; g.fillStyle = /SLA miss|Outages|downtime|lost|not aligned|Changes that failed|gaps/i.test(a) ? (b && b !== '0s' && b !== '0 · 0' ? '#ff7a7a' : '#7dffb0') : '#ffe27a'; if (false) g.fillStyle = k >= 7 ? (b ? '#ff7a7a' : '#7dffb0') : '#ffe27a'; g.fillText(String(b), PX + PW - 16, pt + 104 + k * rs); });
        g.textAlign = 'center'; g.fillStyle = '#7f9f99'; g.font = '10px' + MONO; g.fillText(mode === 'monday' || auto ? 'Self-service = resolved before it became a ticket.' : okrSide() || DW ? 'A: continue' : 'A: see the OKR dashboard', W / 2, pt + ph - 14);
      }
      if (state === 'upgrade') {
        const u = choices[0]; if (u) {
          shade(); const ac = ACTS[u.act].c, pop = Math.min(1, cardT * 3), cy = H * .42;
          g.textAlign = 'center'; g.fillStyle = '#ffd27a'; g.font = 'bold 13px' + MONO; g.fillText(up[u.id] ? 'POWER UP · LEVEL ' + (up[u.id] + 1) : 'NOW ACTIVE', W / 2, H * .16);
          g.save(); g.translate(W / 2, cy); g.scale(pop, pop);
          for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + time; g.strokeStyle = ac; g.globalAlpha = .25; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * 46, Math.sin(a) * 46); g.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); g.stroke(); }
          g.globalAlpha = 1; g.shadowColor = ac; g.shadowBlur = (24) * GLOW; g.fillStyle = 'rgba(8,20,24,.95)'; g.strokeStyle = ac; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
          g.fillStyle = ac; g.font = 'bold 26px' + MONO; g.fillText(({ kb: '⌕', assist: '✎', ws: '▦', otto: '❝', ew: '⌂', flow: '⟳', aiops: '≋', spec: 'AI', dex: '⌁' })[u.id] || '★', 0, 9); g.restore();
          g.fillStyle = ac; g.font = 'bold ' + (WIDE ? 24 : 18) + 'px' + MONO; g.fillText(u.name, W / 2, cy + 74);
          wrap(u.desc, W / 2, cy + 100, Math.min(W - 40, 480), 18, '14px' + MONO, '#dff5f0');
          const gw = Math.min(W - 40, 520); g.fillStyle = 'rgba(125,255,176,.12)'; g.strokeStyle = 'rgba(125,255,176,.5)'; g.lineWidth = 1; rr(W / 2 - gw / 2, cy + 120, gw, 30, 15); g.fill(); g.stroke();
          g.fillStyle = '#7dffb0'; g.font = 'bold 13px' + MONO; g.fillText('▲ ' + u.gain, W / 2, cy + 140);
          if (cardT > .6) prompt('SPACE TO CONTINUE', H - 40);
        }
      }
      if (state === 'arc') {
        shade(); g.textAlign = 'left';
        g.fillStyle = 'rgba(255,143,208,.1)'; g.strokeStyle = 'rgba(255,143,208,.45)'; g.lineWidth = 1; rr(PX, 26, PW, 56, 14); g.fill(); g.stroke();
        g.fillStyle = ARC_C; g.beginPath(); g.arc(PX + 22, 54, 11, 0, 7); g.fill(); g.fillStyle = '#2a1030'; g.font = 'bold 12px' + MONO; g.textAlign = 'center'; g.fillText('A', PX + 22, 58);
        g.textAlign = 'left'; g.fillStyle = ARC_C; g.font = 'bold 13px' + MONO; g.fillText('Ace · personal AI agent', PX + 42, 48);
        g.fillStyle = '#e8dce6'; g.font = '12px' + MONO; g.fillText('What should I work on? Give me an assignment.', PX + 42, 66);
        ARC.forEach((u, k) => {
          const L = upLay(), y = L.top + k * L.step, on = k === arcSel;
          g.fillStyle = on ? 'rgba(255,143,208,.16)' : 'rgba(255,255,255,.04)'; g.strokeStyle = on ? ARC_C : 'rgba(255,255,255,.18)'; g.lineWidth = on ? 3 : 1; rr(PX, y, PW, L.ch, 14); g.fill(); g.stroke();
          g.textAlign = 'left'; g.fillStyle = ARC_C; g.font = 'bold 14px' + MONO; g.fillText(u.name, PX + 16, y + 26);
          wrap(u.desc, PX + 16, y + 48, PW - 36, 15, '13px' + MONO, '#ecdfe8');
          if (on) { g.fillStyle = ARC_C; rr(PX + PW - 70, y + L.ch - 30, 56, 20, 10); g.fill(); g.fillStyle = '#2a1030'; g.font = 'bold 11px' + MONO; g.textAlign = 'center'; g.fillText('Run ›', PX + PW - 42, y + L.ch - 16); }
        });
        if (mode === 'monday') { g.textAlign = 'center'; g.fillStyle = '#ffd27a'; g.font = '11px' + MONO; g.fillText('Autopilot picks the catalog in a moment', W / 2, H - 16); }
      }
      if (state === 'build') {
        shade(); g.textAlign = 'left';
        g.fillStyle = 'rgba(182,243,106,.1)'; g.strokeStyle = 'rgba(182,243,106,.45)'; g.lineWidth = 1; rr(PX, 26, PW, 50, 14); g.fill(); g.stroke();
        g.fillStyle = BA_C; g.font = 'bold 13px' + MONO; g.fillText('</>  the AI app builder', PX + 14, 46);
        g.fillStyle = '#e6f2d8'; g.font = '12px' + MONO; g.fillText('Describe what you need, I will build it.', PX + 14, 64);
        const f = '13px' + MONO, ask = 'Build an app for plant access requests: a form, an approval by the site manager, and a task for security to issue the badge.';
        const ls = lines(ask, PW - 60, f), bh = 18 + ls.length * 17;
        g.fillStyle = 'rgba(255,255,255,.08)'; rr(PX + 30, 90, PW - 30, bh, 14); g.fill(); g.fillStyle = '#ffffff'; g.font = f; ls.forEach((l, k) => g.fillText(l, PX + 44, 108 + k * 17));
        let y = 90 + bh + 26; g.fillStyle = BA_C; g.font = 'bold 11px' + MONO; g.fillText('BUILDING…', PX + 14, y); y += 22;
        BUILD_STEPS.forEach((t, k) => { const on = cardT > .5 + k * .45; g.fillStyle = on ? BA_C : 'rgba(255,255,255,.25)'; g.font = (on ? 'bold ' : '') + '13px' + MONO; g.fillText((on ? '✓  ' : '…  ') + t, PX + 14, y); y += 22; });
        const ready = cardT > .5 + BUILD_STEPS.length * .45;
        if (ready) { g.fillStyle = BA_C; rr(W / 2 - 90, y + 6, 180, 30, 15); g.fill(); g.fillStyle = '#18200e'; g.font = 'bold 13px' + MONO; g.textAlign = 'center'; g.fillText('Review and deploy ›', W / 2, y + 26); }
        g.textAlign = 'center'; g.fillStyle = '#a9c79a'; g.font = '11px' + MONO; g.fillText('Built on the platform, governed by your enterprise policies.', W / 2, y + 56);
        if (mode === 'monday') { g.fillStyle = '#ffd27a'; g.fillText('Autopilot deploys it in a moment', W / 2, H - 16); }
      }
      if (state === 'card') drawCard(card);
      if (state === 'pause') { if (tell) { g.fillStyle = 'rgba(8,16,22,.85)'; rr(W / 2 - 150, 64, 300, 40, 12); g.fill(); g.textAlign = 'center'; g.fillStyle = '#ffd27a'; g.font = 'bold 13px' + MONO; g.fillText('❚❚ HOLD · TELL THE STORY', W / 2, 82); g.fillStyle = '#8fb8b0'; g.font = '10px' + MONO; g.fillText('B to resume · → next', W / 2, 97); } else centerBanner(['PAUSED', 'START to resume']); }
      if (state === 'over') drawScorecard('OUT OF SLA', '#ff7a7a', 'SPACE FOR THE MENU');
      if (state === 'victory') drawScorecard('ZERO HERO', '#7dffb0', 'SPACE FOR ENDLESS MODE');
      if (state === 'compare') drawCompare();
      if (state === 'switch') drawSwitch();
      if (state === 'close') drawClose();
    };

    const trayXY = () => LW ? { x: -LW + 50, y: H - 30 } : { x: W - 64, y: SLA_Y - 18 };
    const drawFly = () => {
      if (mode !== 'monday' || monday !== 2 || (state !== 'play' && state !== 'summary')) return;
      const T = trayXY();
      ents.forEach(e => { if (e.dead || e.kind !== 'inc' || !(e.triaged || e.dexA)) return; const lb = e.triaged ? 'AI ✓ TRIAGED · SUMMARY' : 'AI ✓ DEVICE DIAGNOSIS', w = lb.length * 5.2 + 12; g.fillStyle = 'rgba(13,58,46,.95)'; g.strokeStyle = '#9ff7e6'; g.lineWidth = 1; rr(e.x - w / 2, e.y + 17, w, 13, 6.5); g.fill(); g.stroke(); g.fillStyle = '#dffff6'; g.textAlign = 'center'; g.font = 'bold 7.5px' + MONO; g.fillText(lb, e.x, e.y + 26.5); });
      AGENTS.forEach(a => { if (!a.on()) return; const x = agX(a.id), y = agBY(), fx = capFx['ag_' + a.id] || 0, nm = W < 560 ? a.n.replace(' AI AGENT', ' AGENT') : a.n, w = nm.length * 6.4 + 30;
        g.save(); g.fillStyle = 'rgba(10,30,34,.95)'; g.strokeStyle = a.c; g.lineWidth = 1.5 + fx * 1.5; g.shadowColor = a.c; g.shadowBlur = fx * 14; rr(x - w / 2, y, w, 18, 9); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = a.c; g.textAlign = 'center'; g.font = 'bold 9px' + MONO; g.fillText('✦ ' + nm + (capN['ag_' + a.id] ? ' · ' + capN['ag_' + a.id] : ''), x, y + 12.5); g.restore(); });
      if (!LW) { g.save(); g.globalAlpha = .95; g.fillStyle = '#0d2a22'; g.strokeStyle = '#7dffb0'; g.lineWidth = 1.5 + tray.fx * 3; rr(T.x - 58, T.y - 13, 116, 26, 13); g.fill(); g.stroke(); g.fillStyle = '#7dffb0'; g.textAlign = 'center'; g.font = 'bold 9px' + MONO; g.fillText('✓ DONE BY PLATFORM ' + tray.n, T.x, T.y + 3); g.restore(); }
      flyers.forEach(q => { const hold = .35, k = q.t < hold ? 0 : Math.min(1, (q.t - hold) / (1.05 - hold)), e2 = k * k * (3 - 2 * k), x = q.x + (T.x - q.x) * e2, y = q.y + (T.y - q.y) * e2 - Math.sin(e2 * Math.PI) * 40, sc = 1 - e2 * .55, w = Math.max(64, q.lbl.length * 6.2 + 22);
        g.save(); g.translate(x, y); g.scale(sc, sc); g.globalAlpha = q.t < .12 ? q.t / .12 : 1; g.fillStyle = '#0f3a2c'; g.strokeStyle = '#7dffb0'; g.lineWidth = 2; g.shadowColor = 'rgba(125,255,176,.55)'; g.shadowBlur = 10; rr(-w / 2, -11, w, 22, 6); g.fill(); g.stroke(); g.shadowBlur = 0;
        g.fillStyle = '#eafff3'; g.textAlign = 'center'; g.font = 'bold 9.5px' + MONO; g.fillText('✓ ' + q.lbl, 0, 3.5); g.restore(); });
    };
    const drawSpot = () => {
      if (!spot || state !== 'play') return; const m = spot.m, t = spot.t, a = Math.min(1, t / .25, (spot.dur - t) / .3);
      g.save(); g.globalAlpha = a * .72; g.fillStyle = '#03080d'; g.beginPath(); g.rect(0, 0, W, H); g.arc(spot.x, spot.y, 58, 0, Math.PI * 2, true); g.fill('evenodd'); g.globalAlpha = a;
      g.strokeStyle = '#7dffb0'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.beginPath(); g.arc(spot.x, spot.y, 58 + Math.sin(t * 6) * 3, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      const n = Math.min(3, Math.floor(t / .7) + 1), V = W < 560;
      const cw = V ? W - 60 : Math.min(190, (W - 60) / 3 - 14), sh = V ? 28 : 36, bw = V ? cw : 3 * cw + 2 * 28, bh = V ? 3 * sh + 2 * 14 : sh, bx = W / 2 - bw / 2, by = spot.y > H * .5 ? 96 : SLA_Y - 40 - bh;
      g.fillStyle = 'rgba(8,20,24,.96)'; g.strokeStyle = 'rgba(125,255,176,.6)'; g.lineWidth = 1.5; rr(bx - 14, by - 26, bw + 28, bh + 42, 12); g.fill(); g.stroke();
      g.fillStyle = '#7dffb0'; g.textAlign = 'center'; g.font = 'bold ' + (V ? 9 : 10) + 'px' + MONO; g.fillText(fitS(m.clk === '✦' ? '✦ ' + m.t + ' · WHAT IT DOES FOR YOUR PEOPLE' : m.clk + ' · ' + m.t + ' · WHAT THE PLATFORM DOES', bw + 20), W / 2, by - 9);
      m.sp.slice(0, n).forEach((s2, k) => { const x = V ? bx : bx + k * (cw + 28), y = V ? by + 2 + k * (sh + 14) : by + 2, last = k === 2; g.fillStyle = last ? '#7dffb0' : k === 0 ? '#3a1d22' : '#14323a'; g.strokeStyle = k === 0 ? '#ff8a7a' : '#7dffb0'; g.lineWidth = 1.5; rr(x, y, cw, sh, 8); g.fill(); g.stroke();
        g.fillStyle = last ? '#06221a' : '#ffffff'; g.font = 'bold ' + (cw < 150 ? 8.5 : 10) + 'px' + MONO; g.fillText(fitS(s2, cw - 10), x + cw / 2, y + sh / 2 + 3.5);
        if (k < 2 && n > k + 1) { g.fillStyle = '#7dffb0'; g.font = 'bold ' + (V ? 12 : 16) + 'px' + MONO; if (V) g.fillText('↓', W / 2, y + sh + 11); else g.fillText('→', x + cw + 14, y + 24); } });
      g.restore(); g.textAlign = 'left';
    };
    const render = () => { g.save(); g.translate(LW, 0); renderField(); drawSpot(); drawFly(); g.restore(); if (LW) { drawLeft(); g.save(); g.translate(LW, 0); g.beginPath(); g.rect(-LW, 0, LW, H); g.clip(); drawFly(); g.restore(); } };
    const pick = (k) => { const u = choices[k]; if (!u) return; up[u.id]++; if (u.id === 'ws') { slaMax++; sla = Math.min(slaMax, sla + 1); } if (u.id === 'spec' && !spec) spec = { x: W / 2, cd: 1, xp: 0, boost: 0 }; chime(); wave++; enterWave(); };
    const advance = () => {
      if (state === 'card' && cardT > .6) { const n = card.next; card = null; n(); return true; }
      if (state === 'victory' && cardT > .8) { if (mode === 'act') state = 'title'; else openUpgrade(); return true; }
      if (state === 'switch' && cardT > 1) { state = 'play'; const n = swNext; swNext = null; if (n) n(); return true; }
      if (state === 'compare' && ebc && cardT > .8) { state = 'close'; cardT = 0; chime(); return true; }
      if ((state === 'over' || state === 'compare' || state === 'close') && cardT > .8) { state = 'title'; cardT = 0; return true; }
      return false;
    };

    return {
      update, render,
      get debug() { return { ebc, beatLog: beatLog.map(b => b.m + ':' + b.txt.slice(0, 30)), tell, teach: teach ? teach.id + ':' + teach.ph : '', beat: beatCur ? beatCur.txt : '', beatsSeen: Object.keys(beats), nEnts: ents ? ents.length : 0, entsY: ents ? ents.map(e => e.kind + ':' + Math.round(e.y) + (e.dead ? 'd' : '') + (e.ready ? 'r' : '')) : [], deskY: deskY(), rushT, state, mode, wave, monday, mondayT, score, up: { ...up }, tot: { ...tot }, st: { ...st }, mondays: mondays.slice(), W, H, begin, auto, catalog: catalog.slice(), kb: kb ? kb.slice() : [], F: { ...F }, onCall: !!(ents && onCall()), built, buildTok: buildTok ? { x: buildTok.x, y: buildTok.y } : null, arcUsed, arcTok: arcTok ? { x: arcTok.x, y: arcTok.y } : null, ax: agent ? agent.x : 0, arcPick, tray: tray.n, spot: spot ? spot.m.clk : "" }; },
      onPress(k) {
        idleT = 0;
        if (state === 'summary') {
          if (k === 'a' || k === 'start' || k === 'next') { if (!DW && !okrSide() && !okrPage && hist.length && mode !== 'monday') okrPage = true; else afterSummary(); }
          else if ((k === 'left' || k === 'right') && !okrSide()) okrPage = !okrPage;
          return;
        }
        if (state === 'title') {
          menuSel = 1;
          if ((k === 'a' || k === 'start' || k === 'next') && cardT > .3) begin(1);
          return;
        }
        if (state === 'card' || state === 'victory' || state === 'over' || state === 'compare' || state === 'close' || state === 'switch') { if (k === 'a' || k === 'start' || k === 'next') advance(); return; }
        if (state === 'build') { if ((k === 'a' || k === 'start' || k === 'next') && cardT > .5 + BUILD_STEPS.length * .45) deploy(); return; }
        if (state === 'arc') { if (k === 'up') arcSel = (arcSel + ARC.length - 1) % ARC.length; else if (k === 'down') arcSel = (arcSel + 1) % ARC.length; else if ((k === 'a' || k === 'start' || k === 'next') && cardT > .4) arcPick(arcSel); return; }
        if (state === 'upgrade') { if ((k === 'a' || k === 'start' || k === 'next') && cardT > .6) pick(0); return; }
        if (tell && state === 'play' && teach && teach.ph === 'wait' && (k === 'a' || k === 'next')) { fireW(teach.id); return; }
        if (tell && (k === 'b') && (state === 'play' || state === 'pause')) { state = state === 'play' ? 'pause' : 'play'; return; }
        if (tell && k === 'next' && state === 'play' && !teach && !isBoss()) { rushT = 0; ents.forEach(e => { e.dead = true; }); return; }
        if (k === 'start') state = state === 'play' ? 'pause' : state === 'pause' ? 'play' : state;
      },
      onPointer(e) {
        if (LW) e = { ...e, x: e.x - LW };
        idleT = 0;
        if (state === 'title') { if (e.type === 'down') { const k = menuHit(e.x, e.y); if (k >= 0) { if (k === menuSel) begin(k); else menuSel = k; } } return; }
        if (state === 'card' || state === 'victory' || state === 'over' || state === 'compare' || state === 'close' || state === 'switch') { if (e.type === 'down') advance(); return; }
        if (state === 'build') { if (e.type === 'down' && cardT > .5 + BUILD_STEPS.length * .45) deploy(); return; }
        if (state === 'arc') { if (e.type === 'down' && cardT > .4) { const L = upLay(), k = Math.floor((e.y - L.top) / L.step); if (k >= 0 && k < ARC.length && e.y - L.top - k * L.step < L.ch) arcPick(k); } return; }
        if (state === 'upgrade') { if (e.type === 'down' && cardT > .6) pick(0); return; }
        if (state !== 'play') return;
        if (tell && teach && teach.ph === 'wait' && e.type === 'down') { fireW(teach.id); return; }
        if (e.type === 'up') { target = null; touchFire = false; return; }
        target = { x: e.x }; touchFire = true;
      },
      onHide() { if (state === 'play') state = 'pause'; target = null; touchFire = false; },
    };
  },
});
