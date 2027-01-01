// A synthetic day for the homepage diagram. This is a simple self-consumption
// rule, independent of both the trained controller and any pilot measurements.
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
  const time = figure.querySelector('#solar-time');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, exp, PI, max, min, round, abs} = Math;
  const clamp = n => min(1, max(0, n));

  // One entry per 15-minute slot, plus the midnight boundary. For this
  // illustration assume lossless storage and show power at the start of a slot.
  function makeDay() {
    const capacity = 160, reserve = 16, limit = 28; // kWh, kWh, kW
    const slots = [];
    let energy = reserve;
    for (let minutes = 0; minutes <= 1440; minutes += 15) {
      const hour = minutes/60;
      const peak = (at,width) => exp(-(((hour-at)/width)**2));
      const solar = round(60 * max(0, sin((hour-6)*PI/12)) ** 1.6);
      const load = round(12 + 13*peak(7.5,1.6) + 6*peak(13,3.5) + 24*peak(19,2.1));
      const surplus = solar - load;
      const battery = surplus > 0 ? min(surplus,limit,(capacity-energy)*4)
                                  : max(surplus,-limit,(reserve-energy)*4);
      const grid = battery - surplus; // positive for imports
      slots.push({hour,solar,load,battery,grid,charge:round(100*energy/capacity)});
      energy += battery/4;
    }
    return slots;
  }
  const day = makeDay();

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
  const gold='#ffcb72', mint='#83efe2', blue='#91cdff';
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
    const x=280-231*cos(angle), y=134-107*sin(angle);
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
    c.ellipse(280,134,231,107,0,PI,2*PI);
    c.strokeStyle=isDay?'#ffdc8f8c':'#bddbff70';c.lineWidth=.9;c.stroke();c.setLineDash([]);
    for(let i=0;i<=12;i+=3) {
      const t=i*PI/12;
      circle(280-231*cos(t),134-107*sin(t),1.7,isDay?'#ffe2a3a0':'#b5d9f8');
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
      const bottom=170+layer*14;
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

  function battery(charge) {
    c.save();
    c.translate(88,214);
    const slab=(w,y,h,top,a,b)=>{
      const d=w*.42;
      draw([[-w,y],[0,y+d],[0,y+d+h],[-w,y+h]],a,'#96c9db');
      draw([[0,y+d],[w,y],[w,y+h],[0,y+d+h]],b,'#76a4c7');
      draw([[-w,y],[0,y-d],[w,y],[0,y+d]],top,'#cfe3f3');
    };
    slab(39,-5,6,'#3c5775','#203954','#152d47');
    slab(32,-65,59,'#d6e6e1','#a9c2cc','#517394');
    slab(33,-68,4,'#e6f0f2','#aec9da','#9ab8d0');
    line([[-26,-67],[-8,-74],[12,-66],[0,-61],[-26,-67]],'#8eabbd');
    c.save();c.transform(1,.42,0,1,-31,-62);
    c.fillStyle='#122943';c.fillRect(4,4,22,46);
    c.strokeStyle='#eefcff';c.lineWidth=1.25;c.strokeRect(4,4,22,46);
    c.fillStyle='#ccfff4';c.fillRect(11,1,8,2);
    for(let i=0;i<10;i++){
      c.fillStyle=i<round(charge/10)?mint:'#30546d';
      c.fillRect(7,44-4.15*i,16,2.85);
    }
    c.restore();
    c.save();c.transform(1,-.42,0,1,0,-48);
    draw([[19,7],[8,28],[15,28],[12,42],[24,20],[17,20]],'#ffe9b5');
    for(let i=0;i<3;i++)line([[9,49+2*i],[24,49+2*i]],'#263d5c',1);
    c.restore();
    c.restore();
  }
  function gridTower() {
    c.save(); c.translate(472,216);
    draw([[-37,0],[0,-15],[37,0],[0,15]],'#344e6d','#769dc2');
    draw([[-37,0],[0,15],[37,0],[37,5],[0,20],[-37,5]],'#122541','#617d9a');
    for(const h of [65,90,113]) {
      for(const side of [-1,1]) {
        const x=side*(h===65?34:29);
        c.beginPath(); c.moveTo(x,-h+6);
        c.quadraticCurveTo(x+47,-h+42,x+111,-h+5);
        c.strokeStyle='#91acc5ae'; c.lineWidth=.75; c.stroke();
      }
    }
    const steel='#91b7d7';
    const levels=[[0,25],[-27,15],[-55,11],[-77,9],[-99,7],[-125,4],[-132,0]];
    for(let i=1;i<levels.length;i++){
      const [y,a]=levels[i-1],[v,b]=levels[i];
      line([[-a,y],[b,v],[-b,v],[a,y]],steel,.95);
      for(const side of [-1,1])line([[side*a,y],[side*b,v]],side===-1?'#e6f1f1':steel,1.7);
    }
    for(const h of [65,90,113])for(const side of [-1,1]){
      const x=side*(h===65?34:29);
      line([[side*6,-h-11],[x,-h],[side*8,-h]],'#d9eefc',1.2);
      line([[side*16,-h],[side*21,-h-4]],steel);
      line([[x,-h],[x,-h+7]],blue,1.3);
      for(let i=1;i<=3;i++)line([[x-1.7,-h+2*i],[x+1.7,-h+2*i]],'#a1bfd3');
    }
    glow(0,-132,8,'#ff8254df');circle(0,-132,1.55,'#ffd7aa');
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
  function paint(slot) {
    currents.length=0;
    c.clearRect(0,0,560,292);
    const light=clamp(min(slot.hour-5.5,18.5-slot.hour)/2);
    const sunX=sky(slot.hour,light);
    for(const [x,y,s] of [[148,176,.78],[162,184,1.1],[417,194,.9],[404,189,1.24]])tree(x,y,s);
    apartments(light,sunX);
    tree(185,216,.9);tree(167,211,.7);tree(404,221,.87);
    battery(slot.charge);
    gridTower();
    const hub=[300,257];
    route([[300,142],hub],slot.solar,gold);
    route([hub,[241,282],[100,223]],slot.battery,slot.battery>0?gold:mint);
    route([[466,229],[356,275],hub],slot.grid,slot.grid>0?blue:gold);
    circle(...hub,5.2,'#152b41','#ffedc1',1.25);
    circle(...hub,2.4,'#ffde98');

    // Feather the skyline and ground into the surrounding midnight blue.
    c.globalCompositeOperation='destination-in';
    c.fillStyle=gradient(0,0,560,0,'#0000','#000','#000','#000','#000','#000','#000','#000','#000','#000','#0000');
    c.fillRect(0,0,560,292);
    const fade=c.createLinearGradient(0,0,0,292);
    for(const [at,color] of [[0,'#0000'],[.1,'#000'],[.9,'#000'],[1,'#0000']])fade.addColorStop(at,color);
    c.fillStyle=fade;
    c.fillRect(0,0,560,292);
    c.globalCompositeOperation='source-over';
  }
  function renderFlow(seconds) {
    screen.clearRect(0,0,560,292);
    screen.drawImage(scene,0,0,560,292);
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

  function showTime() {
    const minutes=time.valueAsNumber;
    const state=day[minutes/15];
    const {solar,load,grid,battery,charge}=state;
    const clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    const gridText=grid>0?'From grid':grid<0?'To grid':'Grid';
    const operation=battery>0?'Charging at '+battery+' kW':battery<0?'Discharging at '+(-battery)+' kW':
      charge===100?'Battery full':charge===10?'Holding reserve':'Battery idle';
    for(const [key,value] of Object.entries({solar,load,grid:abs(grid),charge})){
      figure.querySelector('[data-meter='+key+']').textContent=value+(key==='charge'?'%':' kW');
    }
    figure.querySelector('[data-grid]').textContent=gridText;
    figure.querySelector('.clock').textContent=clock;
    figure.querySelector('.flow-summary').textContent=operation;
    const status=clock+'. Solar '+solar+' kW. Demand '+load+' kW. Battery '+charge+'%. '+operation+'. '+gridText+' '+abs(grid)+' kW.';
    figure.querySelector('#energy-status').textContent=status;
    time.setAttribute('aria-valuetext',status);
    time.style.setProperty('--elapsed',(100*minutes/1440)+'%');
    paint(state);
    renderFlow(.35);
  }

  let playing=false,frame,started,initial;
  function setPlaying(on) {
    playing=on;
    play.setAttribute('aria-label',on?'Pause simulated day':'Play simulated day');
    play.querySelector('path').setAttribute('d',on?'M6 5h3v14H6ZM15 5h3v14h-3Z':'M7 4 20 12 7 20Z');
    cancelAnimationFrame(frame);
    if(on) {
      initial=time.valueAsNumber===1440?0:time.valueAsNumber;
      started=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    const seconds=(now-started)/1000;
    // Play one complete day starting at the selected time. The battery starts
    // and ends the day at its reserve, so there is no jump at midnight.
    const elapsed=min(1440,15*Math.floor(seconds*4));
    const next=initial+elapsed>1440 ? initial+elapsed-1440 : initial+elapsed;
    if(time.valueAsNumber!==next) {
      time.value=next;
      showTime();
    }
    if(!reduced.matches)renderFlow(seconds);
    if(elapsed>=1440)setPlaying(false);
    else frame=requestAnimationFrame(tick);
  }
  play.addEventListener('click',()=>setPlaying(!playing));
  time.addEventListener('input',()=>{if(playing)setPlaying(false); showTime();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);});
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting && playing)setPlaying(false);
  });
  showTime();
  figure.hidden=false;
  observer.observe(figure);
})();
