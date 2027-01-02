registerGame({
  id: 'air-hockey', title: 'AIR HOCKEY', license: 'MIT',
  color: '#16d9ff', bg: '#051122', inputs: ['SWIPE'],
  blurb: 'Scorri il dito per colpire il disco con la mazza azzurra. Vince chi segna 7 gol.',
  size: [400, 780], flexH: true, flexMin: 1.4, fillHeight: true,
  create(api) {
    const { g, cv } = api;
    const blue = '#28e6ff', red = '#ff4269', gold = '#ffce47';
    const W = 400, X = W / 2, rail = 10, goal = 82, R = 32, r = 15;
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    let mouseActive = false;
    let H, scale, table, time = 0, pointer = null, phase = 'ready', delay = 0;
    let mine = 0, theirs = 0, scored, paused = false, idle = 0, pinned = 0;
    const me = {}, cpu = {}, puck = {}, target = {}, trail = [], sparks = [];
    function faceoff() {
      Object.assign(me, { x: X, y: H * .845 });
      Object.assign(cpu, { x: X, y: H * .155 });
      if (pointer===null && !mouseActive) Object.assign(target, me);
      Object.assign(puck, { x: X, y: H * .64, vx: 0, vy: 0 });
      trail.length = sparks.length = idle = pinned = 0;
    }
    function resize(w,h) {
      scale = w / W;
      const previous = H;
      H = h / scale;
      if (!previous || phase === 'ready') faceoff();
      else {
        for (const p of [me,cpu,puck,target]) p.y *= H / previous;
        trail.length = 0;
      }
      table = makeTable();
    }

    function goalFor(player) {
      scored = player;
      if (player) mine++; else theirs++;
      phase = Math.max(mine,theirs) === 7 ? 'over' : 'goal';
      delay = phase === 'over' ? .6 : 1;
      if (phase==='over') { pointer = null; mouseActive = false; }
      api.haptic(32);
      api.beep(player ? 880 : 175, .23, 'sine', .15);
      spray(puck.x, player ? rail : H-rail, player ? blue : red, 36);
    }
    function spray(x,y,color,n) {
      for (let i=0; i<n; i++) {
        const a = Math.random()*Math.PI*2, v = 60+Math.random()*240;
        sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color,life:.27});
      }
    }
    function move(p,x,y,speed,dt) {
      const dx=x-p.x, dy=y-p.y, k=Math.min(1,speed*dt/(Math.hypot(dx,dy)||1));
      p.vx=dx*k/dt; p.vy=dy*k/dt;
      p.x+=dx*k; p.y+=dy*k;
    }
    function hit(p) {
      const dx=puck.x-p.x, dy=puck.y-p.y, d=Math.hypot(dx,dy);
      if (d>=R+r) return;
      const nx=dx/(d||1), ny=d ? dy/d : (p===me ? -1 : 1);
      puck.x=p.x+nx*(R+r); puck.y=p.y+ny*(R+r);
      const approach=(p.vx-puck.vx)*nx+(p.vy-puck.vy)*ny;
      if (approach<=0) return;
      // Mantieni una via d'uscita quando il disco è stretto contro una sponda.
      if ((puck.x<rail+r || puck.x>W-rail-r) && Math.abs(ny)<.42) {
        puck.vy=(p===me ? -1 : 1)*440;
        puck.vx=0;
        return;
      }
      if ((puck.y<rail+r || puck.y>H-rail-r) && Math.abs(puck.x-X)>=goal-r*.6 && Math.abs(nx)<.42) {
        puck.vx=(puck.x<X ? 1 : -1)*440;
        puck.vy=0;
        return;
      }
      const impulse=Math.max(approach*1.94, approach+230);
      puck.vx+=impulse*nx; puck.vy+=impulse*ny;
      const limit=(p===me ? 1120 : 780)/Math.hypot(puck.vx,puck.vy);
      if (limit<1) { puck.vx*=limit; puck.vy*=limit; }
      if (approach>55) {
        spray(p.x+nx*R,p.y+ny*R,p===me ? blue : red,9);
        if (p===me) api.haptic(11);
        api.beep(p===me ? 650 : 430,.055,'triangle',.17);
      }
    }
    // Se due vincoli continuano a sovrapporsi, cerca la prima uscita libera
    // lungo la circonferenza della mazza, senza attraversare una sponda.
    function releasePuck(dt) {
      const b=puck, edge=rail+r, gap=R+r;
      const distance=p=>Math.hypot(b.x-p.x,b.y-p.y);
      const near=distance(me)<distance(cpu) ? me : cpu;
      pinned=distance(near)<gap-.01 ? pinned+dt : 0;
      if (pinned<.075) return;
      const angle=Math.atan2(b.y-near.y,b.x-near.x);
      for (let i=1;i<=36;i++) {
        for (const sign of [-1,1]) {
          const a=angle+sign*i*Math.PI/36;
          const x=near.x+(gap+1)*Math.cos(a), y=near.y+(gap+1)*Math.sin(a);
          if (x<edge || x>W-edge || y<edge || y>H-edge) continue;
          const other=near===me ? cpu : me;
          if (Math.hypot(x-other.x,y-other.y)<gap) continue;
          const speed=380/Math.hypot(x-b.x,y-b.y);
          b.vx=(x-b.x)*speed; b.vy=(y-b.y)*speed;
          b.x=x; b.y=y; pinned=0;
          return;
        }
      }
    }
    function step(dt) {
      const b=puck, edge=rail+r, bound=rail+R;
      move(me,target.x,target.y,2700,dt);
      // Il portiere esce per recuperare il disco e rientra quando il tiro si allontana.
      const chase=b.y<H*.5 && b.vy>-190;
      const aim=chase ? b.x+13*Math.sin(time*3) : X+(b.x-X)*.57+18*Math.sin(time*4);
      move(cpu,clamp(aim,bound,W-bound),chase ? clamp(b.y-10,bound,H/2-R) : H*.135,
        (chase ? 310 : 235)+Math.max(-55,Math.min(65,(mine-theirs)*18)),dt);
      const drag=Math.exp(-.115*dt);
      b.vx*=drag; b.vy*=drag;
      b.x+=b.vx*dt; b.y+=b.vy*dt;
      hit(me); hit(cpu);
      if (b.x<edge || b.x>W-edge) {
        b.vx=(b.x<edge ? 1 : -1)*Math.abs(b.vx);
        b.x=clamp(b.x,edge,W-edge);
        if (Math.abs(b.vx)>80) api.beep(310,.028,'sine',.065);
      }
      if (b.y<edge || b.y>H-edge) {
        if (Math.abs(b.x-X)<goal-r*.6) {
          if (b.y<=rail || b.y>=H-rail) goalFor(b.y<=rail);
        } else {
          b.vy=(b.y<edge ? 1 : -1)*Math.abs(b.vy);
          b.y=clamp(b.y,edge,H-edge);
        }
      }
      if (phase==='play') releasePuck(dt);
      // Sblocca i rimbalzi quasi paralleli alla linea di metà campo.
      idle=(b.vx || b.vy) && Math.abs(b.vy)<32 ? idle+dt : 0;
      if (idle>1.3) { b.vy=b.y<H/2 ? 185 : -185; idle=0; }
    }
    function update(dt) {
      if (paused) return;
      time+=dt;
      for (let i=sparks.length-1;i>=0;i--) {
        const s=sparks[i]; s.x+=s.vx*dt; s.y+=s.vy*dt;
        if ((s.life-=dt)<=0) sparks.splice(i,1);
      }
      if (phase==='ready') return;
      if (phase!=='play') {
        delay-=dt;
        if (phase==='goal' && delay<=0) {
          faceoff(); phase='play'; puck.y=H/2;
          puck.vx=(Math.random()-.5)*230; puck.vy=scored ? -295 : 295;
        }
        return;
      }
      trail.unshift({x:puck.x,y:puck.y});
      if (trail.length>9) trail.pop();
      // Passi brevi anche durante uno swipe che attraversa tutto il disco in un frame.
      const n=Math.ceil(dt*360);
      for (let i=0;i<n && phase==='play';i++) step(dt/n);
    }
    function onPointer(e) {
      const mouse=e.pointerType==='mouse';
      const x=e.x/scale, y=e.y/scale;
      // Il mouse segue il cursore senza trascinamento. Un tocco attivo ha la precedenza.
      if (mouse && pointer!==null) return;
      if (mouse && e.type==='move') {
        if (phase==='over' || paused) return;
        if (phase==='ready') {
          if (y<H/2 || x<0 || x>W) return;
          phase='play';
        }
      } else if (e.type==='down' && pointer===null) {
        if (phase==='over' && delay>0) return;
        if (phase==='over') { mine=theirs=0; faceoff(); }
        paused=false; if (!mouse) pointer=e.id;
        if (phase!=='goal') phase='play';
      } else if (mouse || pointer!==e.id) return;
      if (e.type==='up') { pointer=null; if (e.cancelled) Object.assign(target,me); return; }
      mouseActive=mouse;
      target.x=clamp(x,rail+R,W-rail-R);
      target.y=clamp(mouse ? y : y-clamp((H-y)*.48,0,45),H/2+R,H-rail-R);
    }

    function circle(c,x,y,size,fill,stroke,width=1) {
      c.beginPath(); c.arc(x,y,size,0,Math.PI*2);
      if (fill) { c.fillStyle=fill; c.fill(); }
      if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
    }
    function gradient(c,x,y,radius,colors) {
      const f=c.createRadialGradient(x,y,0,x,y,radius);
      colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));
      return f;
    }
    function makeTable() {
      const canvas=document.createElement('canvas');
      const k=Math.min(3,Math.max(2,window.devicePixelRatio||1));
      canvas.width=W*k; canvas.height=Math.round(H*k);
      const c=canvas.getContext('2d'); c.scale(k,k);
      const f=c.createLinearGradient(0,0,0,H);
      ['#420f2a','#211731','#0d1930','#092645','#003955'].forEach((v,i)=>f.addColorStop(i/4,v));
      c.fillStyle=f; c.fillRect(0,0,W,H);
      for(let y=16;y<H-12;y+=8) for(let x=16;x<W-12;x+=8) {
        circle(c,x,y,1,'#93cdff22'); circle(c,x,y-.5,.85,'#020a18b0');
      }
      const mid=H/2;
      c.fillStyle='#87bfff52'; c.fillRect(rail,mid-1,W-rail*2,2);
      circle(c,X,mid,62,'#101d35','#87bfff66',2);
      circle(c,X,mid,55,null,'#87bfff44');
      circle(c,X,mid,7,'#87bfff77');
      for(const color of [red,blue]) {
        c.save();
        if(color===blue) { c.translate(W,H); c.rotate(Math.PI); }
        circle(c,X,0,107,color+'0b',color+'77',2);
        circle(c,X,0,98,null,color+'44');
        c.fillStyle=gradient(c,X,0,162,[color+'55',color+'00']); c.fillRect(0,0,W,162);
        for(const x of [65,W-65]) {
          circle(c,x,mid*.60,22,null,color+'55',1.5);
          circle(c,x,mid*.60,4,color+'88');
        }
        for(const flip of [false,true]) {
          c.save(); if(flip) { c.translate(W,0); c.scale(-1,1); }
          c.strokeStyle='#040916'; c.lineWidth=14;
          c.beginPath(); c.moveTo(5,mid); c.lineTo(5,24); c.arcTo(5,5,24,5,19); c.lineTo(X-goal,5); c.stroke();
          c.shadowBlur=10*k; c.shadowColor=color; c.strokeStyle=color; c.lineWidth=4; c.stroke();
          c.strokeStyle='#fff9'; c.lineWidth=1; c.stroke();
          for(let y=40;y<mid-10;y+=27) {
            c.fillStyle=color; c.fillRect(10,y,2,12);
          }
          c.restore();
        }
        c.fillStyle='#030717'; c.fillRect(X-goal,0,goal*2,10);
        c.shadowBlur=8*k; c.shadowColor=color;
        c.fillStyle=color; c.fillRect(X-goal,9,goal*2,3);
        for(const x of [X-goal,X+goal]) circle(c,x,7,5,'white',color,2);
        c.restore();
      }
      return canvas;
    }
    function piece(p,color,dark) {
      const {x,y}=p, disc=color===gold, size=disc?r:R;
      circle(g,x,y+4,size+2,'#010315aa');
      circle(g,x,y,size*1.8,gradient(g,x,y,size*1.8,[color+'88',color+'00']));
      circle(g,x,y,size,gradient(g,x,y,size,[dark,dark,color]),'#fff9',1.3);
      if (disc) {
        circle(g,x,y-1,12,gradient(g,x-4,y-6,19,['#fff','#fff6b8',gold]));
        circle(g,x,y-1,8,null,'#cd720090',1.5);
      } else {
        circle(g,x,y,26,null,dark,2);
        circle(g,x,y+2,21,'#03081f99');
        circle(g,x,y-2,20,gradient(g,x-7,y-14,35,['#fff',color,dark]),color,1.4);
        circle(g,x,y-4,14,null,'#ffffff70',1.2);
      }
    }
    function label(str,x,y,size,color) {
      g.save(); g.translate(x,y);
      g.textAlign='center'; g.textBaseline='middle';
      g.font='900 '+size+'px system-ui, sans-serif'; g.fillStyle=color;
      g.fillText(str,0,0); g.restore();
    }
    function render() {
      g.save(); g.scale(scale,scale);
      g.drawImage(table,0,0,W,H);
      const mid=H/2;
      label(theirs,48,mid-35,40,red);
      label(mine,48,mid+35,40,blue);
      if (phase==='play' || phase==='ready') {
        trail.forEach((p,i)=>circle(g,p.x,p.y,r-i*1.4,'rgba(255,186,37,'+(.24-i*.025)+')'));
        piece(puck,gold,'#a74b00');
      }
      piece(cpu,red,'#770a34'); piece(me,blue,'#00428b');
      for (const s of sparks) {
        g.globalAlpha=s.life/.27; circle(g,s.x,s.y,2,s.color);
      }
      g.globalAlpha=1;
      if (phase!=='play' || paused) {
        circle(g,X,mid,53,'#101d35');
      }
      if (phase==='ready' || paused) {
        label(paused?'PAUSA':'AIR HOCKEY',X,mid-11,22,'#fff');
        label(paused?'Tocca per riprendere':'Scorri per colpire',X,mid+15,14,blue);
      } else if (phase!=='play') {
        label(phase==='over' ? (scored?'HAI VINTO':'HAI PERSO') : 'GOL!',X,mid-10,28,scored?blue:red);
        label(phase==='over'?'Tocca per rigiocare':mine+'  –  '+theirs,X,mid+19,16,'white');
      }
      g.restore();
    }
    resize(cv.width,cv.height);
    return {update,render,onPointer,onResize:resize,onHide() {
      pointer=null; mouseActive=false; paused=phase==='play'; Object.assign(target,me);
    }};
  }
});
