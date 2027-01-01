(() => {
  const disclosure = document.querySelector('.solar-disclosure');
  const details = document.getElementById(disclosure.getAttribute('aria-controls'));
  details.hidden = true;
  disclosure.hidden = false;
  disclosure.addEventListener('click', () => {
    details.hidden = !details.hidden;
    disclosure.setAttribute('aria-expanded', String(!details.hidden));
  });

  const figure = document.querySelector('.solar-day');
  const canvas = figure.querySelector('canvas');
  const screen = canvas.getContext('2d');
  if (!screen) return;
  const play = figure.querySelector('.play-day');
  const plot = figure.querySelector('.charge-plot');
  const choices = [...figure.querySelectorAll('[data-limit]')];
  const status = figure.querySelector('#energy-status');
  const findings = document.querySelectorAll('#control [data-finding]');
  const time = figure.querySelector('#solar-time');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, exp, PI, max, min, round, abs} = Math;
  const clamp = n => min(1, max(0, n));

  // This is a new, synthetic example of the failure mode. Neither the trained
  // policy nor the project's input series or results are part of the demo.
  // Power is in kW, stored energy in kWh. Each point is the start of a slot.
  const capacity=250, step=.5, efficiency=.95, floor=capacity*.1, ceiling=capacity*.9;
  function conditions(hour) {
    const peak=(at,width)=>exp(-(((hour-at)/width)**2));
    const sun=max(0,sin((hour-6)*PI/12));
    const solar=75*sun**2;
    const demand=145+35*peak(8,2)+60*peak(19,2);
    const price=50-20*peak(3,2.2)+45*peak(7.5,1.7)-30*peak(13,2.6)+55*peak(19,2);
    return {solar,demand,price};
  }
  const weather=Array.from({length:48},(_,i)=>conditions(i*step));
  const average=weather.reduce((sum,x)=>sum+x.price,0)/weather.length;
  function simulate(limit) {
    let stored=capacity/2;
    return Array.from({length:49},(_,i)=>{
      const charge=100*stored/capacity;
      if(i===48) return {charge,power:0,state:'End of day'};
      const {solar,demand,price}=weather[i];
      // Simplified comparison: a stuck request versus a rule that buys low
      // and discharges at peaks, using the mean of the day's price forecast.
      const gap=average-price;
      const request=limit==='lower'?-125:limit==='upper'?125:
        Math.sign(gap)*min(36,max(0,abs(gap)-6)*(gap>0 ? .91 : 1.35));
      // Positive power charges. Cap both actions before updating storage,
      // so a discharge can only meet local demand and cannot export.
      const power=request>0 ? min(request,(ceiling-stored)/(step*efficiency))
                  : -min(-request,(stored-floor)*efficiency/step,max(0,demand-solar));
      stored=max(floor,min(ceiling,stored+power*step*(power>0?efficiency:1/efficiency)));
      const state=abs(power)<1e-8?(abs(request)>1e-8?'Blocked':'Holding'):
        power>0?'Charging':'Discharging';
      return {charge,power,state};
    });
  }
  const days={rule:simulate('rule'),lower:simulate('lower'),upper:simulate('upper')};

  // Paint the architecture just once per time change. Only small flow markers
  // need an animation loop during playback.
  const scene = document.createElement('canvas');
  scene.width = canvas.width;
  scene.height = canvas.height;
  const c = scene.getContext('2d');
  const scale = canvas.width / 560;
  for (const ctx of [c,screen]) {
    ctx.scale(scale,scale);
    ctx.lineJoin='round';
    ctx.lineCap='round';
  }
  const gold='#ffcb72', mint='#83efe2';
  const gradient = (x1,y1,x2,y2,...colors) => {
    const g=c.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function draw(points,fill,outline,width=.8) {
    c.beginPath();
    points.forEach(p=>c.lineTo(...p));
    if(fill) {c.closePath();c.fillStyle=fill;c.fill();}
    if(outline) {c.strokeStyle=outline;c.lineWidth=width;c.stroke();}
  }
  const line = (points,stroke,width) => draw(points,null,stroke,width);
  function circle(x,y,r,fill,outline,width=.75) {
    c.beginPath(); c.arc(x,y,r,0,2*PI);
    if(fill) {c.fillStyle=fill;c.fill();}
    if(outline) {c.lineWidth=width;c.strokeStyle=outline;c.stroke();}
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  // Fixed seeds keep the stars, apartments and skyline still when scrubbing.
  function random(seed) {
    return () => {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
  }

  function sky(hour,light) {
    const rand=random(73);
    const isDay=hour>=6 && hour<18;
    const angle=((hour+18)%12)/12*PI;
    const x=280-119*cos(angle), y=104-77*sin(angle);
    const dusk=clamp(1-Math.min(abs(hour-6),abs(hour-18))/2.1);
    glow(262,148,275,light>.1?'#77beea55':'#314f954d');
    c.save();
    c.globalAlpha=dusk;
    glow(hour<12?90:470,154,210,'#fa7b485f');
    c.restore();
    for(let i=0;i<125;i++) {
      const sx=rand()*540+10,sy=rand()*148+3;
      c.globalAlpha=(.22+.75*rand())*(1-light*.77);
      circle(sx,sy,rand()*.83+.18,'#c1e3ff');
    }
    c.globalAlpha=1;
    c.setLineDash([2,5]); c.beginPath();
    c.ellipse(280,104,119,77,0,PI,2*PI);
    c.strokeStyle=isDay?'#ffdc8f8c':'#bddbff70';c.lineWidth=.9;c.stroke();c.setLineDash([]);
    for(let i=0;i<=12;i+=3) {
      const t=i*PI/12;
      circle(280-119*cos(t),104-77*sin(t),1.7,isDay?'#ffe2a3a0':'#b5d9f8');
    }
    if(isDay){
      glow(x,y,92,'#ffbc5470');
      glow(x,y,42,'#ffc1659e');
      circle(x,y,19,null,'#ffe6ad99');
      circle(x,y,13.3,gradient(x,y-15,x,y+14,'#fffced','#ffe6a4','#ffb84d'),'#ffdda7');
      for(let i=0;i<12;i++){
        const a=i*PI/6, r=i%3===0?26:22;
        line([[x+cos(a)*17,y+sin(a)*17],[x+cos(a)*r,y+sin(a)*r]],'#fff0b689',.85);
      }
    }else{
      glow(x,y,60,'#95ceff70');
      circle(x,y,11,'#ecf7ff');
      circle(x+5,y-3,9,'#335376');
    }
    // Two distant terraces of city lights with a soft horizon.
    for(let layer=0;layer<2;layer++) {
      const bottom=159+layer*14;
      for(let i=-5;i<560;){
        const w=9+rand()*18,h=10+rand()*50+(1-layer)*16;
        c.globalAlpha=.25+.2*layer;
        c.fillStyle=gradient(i,bottom-h,i,bottom,layer?'#152d47':'#7193b4','#17335400');
        c.fillRect(i,bottom-h,w,h);
        line([[i,bottom-h+13],[i,bottom-h],[i+w,bottom-h]],'#88bfe14f');
        for(let j=5;j<h-3;j+=5) for(let k=3;k<w-2;k+=5) if(rand()<.3) {
          c.fillStyle=rand()<.3 && light<.5?'#ffcd80ae':'#90cff455';
          c.fillRect(i+k,bottom-h+j,2,1.4);
        }
        i+=w+rand()*4;
      }
    }
    c.globalAlpha=1;
    for(let k=-11;k<=11;k++) {
      const y=195+16*k;
      for(const slope of [-.42,.42]) {
        const a=max(0,min(560,280+(132-y)/slope));
        const b=max(0,min(560,280+(292-y)/slope));
        line([[a,y+(a-280)*slope],[b,y+(b-280)*slope]],'#90cdf923',.65);
      }
    }
    return x;
  }

  // Oblique ground coordinates. All slabs, panels and walls use the same axes.
  const P=(x,y,z)=>[276+x-y,164+.42*(x+y)-z];
  const face=(x,y,z,w,d)=>[P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)];
  function block(x,y,z,w,d,h,top,left,right,edge) {
    const [a,b,f,l]=face(x,y,z+h,w,d),[,bb,ff,ll]=face(x,y,z,w,d);
    draw([l,f,ff,ll],left,edge);draw([f,b,bb,ff],right,edge);
    draw([a,b,f,l],top,edge);
  }
  function apartments(light,sunX) {
    const rand=random(43);
    const west=sunX<280;
    const left=light<.15?'#63829d':west?'#ffdfa3':'#bdd6e0';
    const right=light<.15?'#486580':west?'#7795b4':'#ffdaa0';
    const edge=light<.15?'#91aeca':'#ffeac2';
    const shade='#12223e';
    block(-10,-10,-8,138,114,8,'#365677','#142741','#101f36','#6790b6');
    block(-3,-3,0,124,100,3,'#93a8b8','#53738c','#476080','#a0bdce');
    for(let floor=0;floor<4;floor++) {
      const z=3+24*floor;
      block(0,0,z,118,94,23,'#516f8c','#233854','#192b43');
      for(const isLeft of [true,false]) {
        const wall=(u,h,out=0)=>isLeft?P(u,94+out,z+h):P(118+out,94-u,z+h);
        const panel=(a,b,low,high,out,color,stroke)=>draw([wall(a,low,out),wall(b,low,out),wall(b,high,out),wall(a,high,out)],color,stroke,.5);
        const span=isLeft?118:94, bays=isLeft?5:4;
        const lit=isLeft===west;
        const trim=isLeft?left:right;
        const glass=light<.15?'#173657':lit?'#5885a3':'#345778';
        for(let k=0;k<bays;k++) {
          const a=k*span/bays,b=(k+1)*span/bays;
          const lamp=rand()<(1-light)*.55+.08 || (floor===0 && k===1);
          const lintel=wall(a,22),sill=wall(b,0);
          const pane=lamp?gradient(...lintel,...sill,'#ffbd66','#ffebad','#c57749'):
            gradient(...lintel,...sill,glass,'#356186',shade);
          panel(a+1,b-1,1,22,0,pane);
          panel(a+1,a+4,1,22,0,lamp?'#ffd593':'#a1c2d13b');
          panel(a+1,b-1,19,22,0,'#101e3555');
          panel((a+b)/2-.55,(a+b)/2+.55,0,22,0,shade);
          if(k%2===0)panel(a+4,a+5.5,2,20,0,'#d3e5d253');
          panel(a,a+2.3,0,23,1,trim);
          if(lamp)glow(...wall((a+b)*.5,10),16,'#ffc4663a');
        }
        // Glass balcony rails, posts and slab highlights.
        if(floor) {
          panel(1,span-1,1,9,3,'#88cbeb40','#b7ddf1');
          for(let i=1;i<span;i+=5)line([wall(i,2,3),wall(i,9,3)],'#d0f0ff96',.55);
          line([wall(1,10,3),wall(span-1,10,3)],'#eef7ff',.8);
        }
        panel(span-2,span,0,23,1,trim);
      }
      block(-4,-4,z+21,126,102,3,'#adc4d7',left,right,'#b7d3e7a1');
    }
    block(-2,-2,99,122,98,4,'#829eb5',left,right,'#d1e9f4bf');
    block(1,1,103,116,92,1,'#47637d','#425972','#2b415a');
    // A pair of tilted racks, with thin busbars and individual blue cells.
    for (const y of [6,50]) {
      const pv=(a,b)=>P(6+a,y+b,112-b*.16);
      draw([pv(0,0),pv(106,0),pv(106,36),pv(0,36)],'#112b52','#ffe4a5',1.5);
      for(let i=0;i<6;i++) for(let j=0;j<2;j++) {
        const x0=i*17.65+.65, x1=x0+16.25, y0=j*18+.65, y1=y0+16.6;
        const tint=light<.1?'#304c70':i%3===0?'#518dce':'#3971a9';
        draw([pv(x0,y0),pv(x1,y0),pv(x1,y1),pv(x0,y1)],
          gradient(...pv(x0,y0),...pv(x1,y1),tint,'#112d56'),'#93ccf8',.66);
        for(let k=1;k<4;k++) {
          line([pv(x0+4*k,y0),pv(x0+4*k,y1)],'#bcdff763',.38);
          line([pv(x0,y0+4*k),pv(x1,y0+4*k)],'#bcdff763',.38);
        }
      }
      if(light>.05) {
        draw([pv(27,0),pv(51,0),pv(32,36),pv(8,36)],'#baf0ff2a');
        line([pv(0,36),pv(106,36)],edge,1.05);
      }
    }
    if(light>.4)glow(...P(west?8:110,46,108),21,'#fff3c477');
  }

  // A cylindrical cutaway at either side of the same building. The changing
  // fill is linear in charge. Fine rings mark the two operating limits.
  function battery(x,percent,amber) {
    c.save();
    c.translate(x,0);
    const color=amber?gold:mint, bright=amber?'#fff2bd':'#d9fffc';
    const fill=amber?['#d87125','#ffc162','#ae4811','#f29539']:['#057d83','#51e7cc','#056b7c','#18b9bb'];
    const lo=172, top=58, w=37;
    const level=lo-(lo-top)*percent/100;
    function oval(y,r,h,body,stroke,width=1) {
      c.beginPath();c.ellipse(0,y,r,h,0,0,2*PI);
      if(body){c.fillStyle=body;c.fill()}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
    }
    function tube(y1,y2,r,h,body,edge) {
      c.beginPath();
      c.ellipse(0,y1,r,h,0,0,PI);
      c.ellipse(0,y2,r,h,0,PI,0,true);
      c.closePath(); c.fillStyle=body;c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke()}
    }
    const steel=gradient(-w,0,w,0,'#426184','#c3e2f1','#628ab0','#2c4e70','#94b5ca');
    // Light spills onto the plinth beneath the glass.
    glow(0,153,100,color+'24');
    oval(183,59,20,'#06142a8f');
    oval(179,53,17,null,color+'69');
    tube(175,181,47,15,'#0b1b30','#769dbc');
    oval(175,47,15,'#1a3550',color+'c0');
    oval(175,42,13,'#0c192c',color+'98');
    tube(168,174,39,11,steel,'#bdd4e4');
    oval(168,39,11,'#10243c');
    tube(top,lo,w,10,gradient(-w,0,w,0,'#4f7ca5','#1b3552','#0b1b30','#203c59','#49779e'),'#a6cbdf');
    oval(lo,w,10,'#203858',color+'a0');
    tube(level,lo,w-3,9,gradient(-w,0,w,0,...fill),color);
    glow(0,level,69,color+'4c');
    oval(level,w-3,9,gradient(0,level-8,0,level+9,color,bright),bright);
    oval(level,w-7,7,null,'#ffffff8a');
    // Scale marks and an engraved bolt on the front of the casing.
    for(let n=1;n<=9;n++) {
      const y=lo-(lo-top)*n/10;
      if(n===1||n===9) {
        c.setLineDash([2,4]);
        oval(y,w,10,null,bright+'bb');
        c.setLineDash([]);
      }
      line([[w-8,y+6],[w-(n%5===0?20:14),y+8]],bright+'ae',1.15);
    }
    draw([[5,99],[-11,123],[-2,123],[-6,140],[11,114],[2,114]],bright,'#102844c7',1.1);
    // Reflections at the curved edges.
    tube(top,lo,w,10,gradient(-w,0,w,0,'#b8ddf855','#f1ffff22','#defffa04','#99deff00','#edf7ff1f'),'#dcf8ffb3');
    for(const [a,wide,alpha] of [[-30,3,.57],[-26,1,.67],[-22,6,.12],[32,1.5,.49]]){
      c.globalAlpha=alpha; c.fillStyle='#f1ffff'; c.fillRect(a,top+3,wide,lo-top+1);
    }
    c.globalAlpha=1;
    tube(52,58,38,11,steel,'#afc9e0');
    oval(52,38,11,gradient(-w,41,w,60,'#f0f8ff','#7798b8','#344d72','#9dbed3'),'#ceddeb');
    oval(52,33,9,'#1d3550',bright);
    oval(52,26,7,null,color+'c4');
    tube(43,51,14,4,steel,'#c0d6ed');
    oval(43,14,4,'#c5d8df',bright);
    glow(-24,60,11,'#fafefda8'); glow(9,level+8,17,bright+'94');
    c.restore();
  }
  function tree(x,y,size) {
    c.save();c.translate(x,y);c.scale(size,size);
    c.fillStyle='#08172983';c.beginPath();c.ellipse(3,1,12,4,0,0,2*PI);c.fill();
    line([[0,0],[0,-19]],'#9eaa9f',2);
    for(const [dx,dy,r] of [[-4,-15,7],[6,-16,7],[0,-23,8]]) {
      circle(dx,dy,r,gradient(dx-r,dy-r,dx+r,dy+r,'#87c9af','#377b76','#133e52'));
    }
    c.restore();
  }
  function route(points,power,color) {
    if(power<0)points.reverse();
    line(points,'#091629',5);
    line(points,power?color:'#7593aa88',power?1.85:1.1);
    if(!power)return;
    const legs=[];
    let distance=0;
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1], dx=points[i][0]-x,dy=points[i][1]-y;
      const len=Math.hypot(dx,dy);
      distance+=len;
      legs.push({x,y,dx,dy,len,end:distance});
      if(len>35) {
        c.save();
        c.translate(x+dx*.53,y+dy*.53);
        c.rotate(Math.atan2(dy,dx));
        draw([[-4,-4],[5,0],[-4,4]],color,'#153147',.6);
        c.restore();
      }
    }
    for(const pt of points){
      glow(...pt,10,color+'99');
      circle(...pt,2.1,'#fffbe3',color);
    }
    currents.push({legs,distance,color});
  }
  const currents=[];
  function paint(hour,policy,rule) {
    currents.length=0;
    c.clearRect(0,0,560,218);
    const light=clamp(min(hour-5.5,18.5-hour)/2);
    const sunX=sky(hour,light);

    c.save();
    c.translate(280,114);c.scale(.66,.66);c.translate(-288,-156);
    for(const [x,y,s] of [[151,175,.9],[161,190,1.3],[422,194,1],[404,189,1.2]])tree(x,y,s);
    apartments(light,sunX);
    tree(179,222,1.1);tree(161,215,.8);tree(408,219,1.1);
    c.restore();

    const hub=[288,187];
    function link(end,bend,state,color) {
      const path=[hub,bend,end];
      if(state.state==='Blocked'){
        c.setLineDash([3,5]);
        line(path,color,1.6); c.setLineDash([]);
        const [x,y]=bend;
        glow(x,y,22,color+'77');
        circle(x,y,10,'#172c43',color,1.5);
        line([[x-3,y-3],[x+3,y+3]],color,2);
        line([[x-3,y+3],[x+3,y-3]],color,2);
      } else route(path,state.power,color);
    }
    link([102,175],[185,204],policy,gold);
    link([458,175],[375,204],rule,mint);
    circle(...hub,4.2,'#112b44','#e6f8ff',1.2);
    circle(...hub,2,'#eefaff');
    battery(102,policy.charge,true);
    battery(458,rule.charge,false);
    c.globalCompositeOperation='destination-in';
    c.fillStyle=gradient(0,0,560,0,'#0000','#000','#000','#000','#000','#000','#000','#000','#000','#000','#0000');
    c.fillRect(0,0,560,218);
    const fade=c.createLinearGradient(0,0,0,218);
    for(const [at,color] of [[0,'#0000'],[.08,'#000'],[.96,'#000'],[1,'#0000']])fade.addColorStop(at,color);
    c.fillStyle=fade;
    c.fillRect(0,0,560,218);
    c.globalCompositeOperation='source-over';
  }
  function renderFlow(seconds) {
    screen.clearRect(0,0,560,218);
    screen.drawImage(scene,0,0,560,218);
    for(const {legs,distance,color} of currents){
      for(let pos=seconds*52%53;pos<distance;pos+=53) {
        const l=legs.find(seg=>seg.end>=pos);
        const t=1-(l.end-pos)/l.len;
        screen.beginPath();
        screen.arc(l.x+l.dx*t,l.y+l.dy*t,2.3,0,2*PI);
        screen.shadowBlur=13;screen.shadowColor=color;
        screen.fillStyle='#fff7de'; screen.fill();
        screen.shadowBlur=0;
      }
    }
  }

  // Each half-hour is 10 units in the plot. The scale spans the allowed
  // operating range. The range input covers the graph itself.
  const ordinate=percent=>(90-percent)*100/80;
  const curve=day=>day.map(({charge},i)=>(i?'L':'M')+i*10+' '+ordinate(charge).toFixed(2)).join(' ');
  const ruleLine=curve(days.rule);
  plot.querySelector('.rule-line').setAttribute('d',ruleLine);
  plot.querySelector('.rule-fill').setAttribute('d',ruleLine+' L480 100H0Z');

  let limit='lower',playing=false,frame,started,initial,preview=true;
  function showTime() {
    const minutes=time.valueAsNumber, i=minutes/30;
    const policy=days[limit][i], rule=days.rule[i];
    const clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    for(const [name,reading] of [['policy',policy],['rule',rule]]) {
      figure.querySelector('[data-charge="'+name+'"]').textContent=round(reading.charge)+'%';
      figure.querySelector('[data-state="'+name+'"]').textContent=reading.state;
      plot.style.setProperty('--'+name,ordinate(reading.charge)+'%');
    }
    plot.style.setProperty('--time',100*i/48+'%');
    plot.classList.toggle('shared-start',i===0);
    play.querySelector('.clock').textContent=clock;
    const action=policy.state==='Blocked' ?
      (limit==='lower'?'further discharge blocked':'further charging blocked') : policy.state;
    const description=clock+'. Learned policy '+round(policy.charge)+'%, '+action+
      '. Forecast rule '+round(rule.charge)+'%, '+rule.state+'.';
    time.setAttribute('aria-valuetext',description);
    paint(minutes/60,policy,rule);
    renderFlow(.35);
  }

  function choose(next) {
    limit=next;
    for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.limit===limit));
    for(const phrase of findings)phrase.classList.toggle('active-limit',phrase.dataset.finding===limit);
    plot.querySelector('.policy-line').setAttribute('d',curve(days[limit]));
    showTime();
  }

  function setPlaying(on) {
    playing=on;
    play.setAttribute('aria-label',on?'Pause simulated day':'Play simulated day');
    play.querySelector('path').setAttribute('d',on?'M6 5h3v14H6ZM15 5h3v14h-3Z':'M7 4 20 12 7 20Z');
    cancelAnimationFrame(frame);
    if(on) {
      // Start the opening preview at midnight so the first decision is visible.
      if(preview || time.valueAsNumber===1440) { time.value=0;showTime(); }
      preview=false;
      initial=time.valueAsNumber;
      started=performance.now();
      frame=requestAnimationFrame(tick);
    }else {
      status.textContent=time.getAttribute('aria-valuetext');
    }
  }
  function tick(now) {
    const seconds=(now-started)/1000;
    const next=min(1440,initial+30*Math.floor(seconds*2.5));
    if(time.valueAsNumber!==next) {
      time.value=next;
      showTime();
    }
    if(!reduced.matches)renderFlow(seconds);
    if(next===1440)setPlaying(false);
    else frame=requestAnimationFrame(tick);
  }
  play.addEventListener('click',()=>setPlaying(!playing));
  time.addEventListener('input',()=>{
    preview=false;
    showTime();
    if(playing)setPlaying(false);
  });
  for(const option of choices) {
    option.addEventListener('click',()=>{
      if(playing)setPlaying(false);
      choose(option.dataset.limit);
      status.textContent='The controller tries to '+document.querySelector('#control .active-limit').textContent+'. '+time.getAttribute('aria-valuetext');
    });
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing)setPlaying(false);});
  choose(limit);
  figure.hidden=false;
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting && playing)setPlaying(false);
  });
  observer.observe(figure);
})();
