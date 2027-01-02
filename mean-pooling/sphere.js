// Perspective projection of a unit sphere. The grid and the data share the
// same rotation. All eight points come from the worked example in model.js.
(() => {
  const {unit,sentence,inputs} = window.PoolingExample;
  const {PI, sin, cos, sqrt, min, max, hypot, abs} = Math;
  const tau = 2*PI;
  const clamp = (n,lo,hi) => max(lo,min(hi,n));
  const green = [99,251,208], amber = [255,181,82];
  const rgba = (rgb,opacity) => 'rgba('+rgb.join(',')+','+opacity+')';
  const mix = (a,b,t) => a.map((v,k)=>v+(b[k]-v)*t);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function dot(c,x,y,r,colour) {
    c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=colour; c.fill();
  }
  function halo(c,x,y,r,colour,strength) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba(colour,strength));
    g.addColorStop(.24,rgba(colour,strength*.45));
    g.addColorStop(1,rgba(colour,0));
    dot(c,x,y,r,g);
  }
  function trace(c,points,colour,width=1) {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    c.strokeStyle=colour; c.lineWidth=width; c.stroke();
  }
  // Highlights and the metal crown are fixed to the glass. Only the geometry
  // inside the ornament follows the viewer's rotation.
  function gild(c,x,y,r,random) {
    const gold=[255,207,122];
    c.save();
    c.translate(x,y);
    c.scale(r/160,r/160);
    const metal=c.createLinearGradient(-24,0,24,0);
    for (const [stop,colour] of [[0,'#92602b'],[.1,'#ffca6c'],[.23,'#fff6cf'],[.4,'#f5bb5e'],[.58,'#99531f'],[.8,'#e7a450'],[.94,'#ffeeb7'],[1,'#a7662f']])metal.addColorStop(stop,colour);
    c.save();
    c.beginPath();c.arc(0,0,159,0,tau);c.clip();
    // Soft rectangular reflections, stretched around the curved glass.
    c.rotate(-.69);
    const glint=c.createLinearGradient(0,-159,0,-84);
    glint.addColorStop(0,'#fff9dbb0');glint.addColorStop(.23,'#fff9db51');glint.addColorStop(1,'#cffaf600');
    for(const offset of [-1.6,-.94,.52]){
      c.save();
      c.rotate(offset*.26);
      c.beginPath();
      c.ellipse(0,-124,offset===-1.6?4:10,31,0,0,tau);
      c.fillStyle=glint;c.fill();
      c.restore();
    }
    c.restore();
    halo(c,0,-157,61,gold,.24);
    const rim=c.createLinearGradient(-110,-120,80,150);
    rim.addColorStop(0,'#fff6d8');rim.addColorStop(.35,'#e8b15c');
    rim.addColorStop(.56,'#ae8b595c');rim.addColorStop(.84,'#d4b581');rim.addColorStop(1,'#fff9cd');
    c.beginPath();c.arc(0,0,160,0,tau);c.strokeStyle=rim;c.lineWidth=1.2;c.stroke();
    c.beginPath();c.arc(0,0,156,0,tau);c.strokeStyle='#ffcd773e';c.lineWidth=1;c.stroke();
    // The suspension thread, loop, fluted brass and scalloped edge.
    trace(c,[[0,-y*160/r],[0,-189]],'#ffdfa1',1.35);
    c.beginPath();c.arc(0,-182,7,0,tau);c.lineWidth=2.7;c.strokeStyle='#e6ac58';c.stroke();
    c.beginPath();c.arc(0,-182,7,3,5.7);c.lineWidth=1.1;c.strokeStyle='#fff1bd';c.stroke();
    c.fillStyle=metal;
    c.beginPath();c.moveTo(-24,-156);c.lineTo(-20,-175);c.lineTo(20,-175);c.lineTo(24,-156);
    for(let j=24;j>-24;j-=8)c.quadraticCurveTo(j-4,-162,j-8,-156);
    c.fill();
    for(let i=-18;i<=18;i+=4) {
      trace(c,[[i,-171],[i*1.09,-161]],'#5c361ba8',1.2);
      trace(c,[[i+1,-171],[i*1.09+1,-161]],'#ffe395bf',1);
    }
    c.fillRect(-21,-176,42,4);c.fillRect(-24,-162,48,2);
    trace(c,[[-20,-176],[20,-176]],'#fff2b9',1);
    trace(c,[[-23,-162],[23,-162]],'#fff0c9',.8);
    // Distant lights are concentrated near the rim, clear of the data.
    for(let i=0;i<110;i++) {
      const t=random()*tau, d=166+random()*82;
      const dx=cos(t)*d,dy=sin(t)*d;
      if(abs(dx)>220 || abs(dy)>175 || (abs(dx)<36 && dy<0))continue;
      halo(c,dx,dy,3+random()*10,gold,.09+random()*.25);
      dot(c,dx,dy,random()*1.35+.24,rgba(gold,.2+random()*.68));
    }
    for(const [px,py,k] of [[-135,-116,6],[115,-141,4],[-111,125,4],[148,95,7],[-16,-173,4],[52,145,2.5]]) {
      halo(c,px,py,k*3,gold,.58);
      c.save();c.translate(px,py);c.scale(k*.72,k);
      c.fillStyle='#fff6d2';c.beginPath();c.moveTo(0,-1);
      for(let j=0;j<4;j++){c.quadraticCurveTo(0,0,1,0);c.rotate(PI/2);}
      c.fill();c.restore();
    }
    c.restore();
  }

  // Cache the atmospheric lighting. Recompute it only after a size change.
  function backdrop(width,height,dpr,x,y,r,holiday) {
    const bg=document.createElement('canvas');
    bg.width=Math.round(width*dpr); bg.height=Math.round(height*dpr);
    const c=bg.getContext('2d');
    c.scale(dpr,dpr);
    let seed=1571;
    function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    halo(c,x-r*.4,y-r*.42,r*1.83,[10,170,150],.25);
    halo(c,x+r*.64,y+r*.62,r*1.28,[26,125,166],.25);
    const fog=c.createRadialGradient(x,y,r*.9,x,y,r*1.235);
    fog.addColorStop(0,'#5df7d100'); fog.addColorStop(.30,'#50f7da38'); fog.addColorStop(.50,'#50f7da0d'); fog.addColorStop(1,'#50f7da00');
    dot(c,x,y,r*1.24,fog);
    // Sparse particles around the rim, denser along the diagonal.
    for(let i=0;i<2150;i++) {
      const t=rand()*tau, a=rand(), b=rand();
      const radius=1+.78*a*a;
      const dx=cos(t)*radius, dy=sin(t)*radius;
      const bias=Math.exp(-2*abs(dy+.48*dx));
      const alpha=(1-a)*(.16+.72*bias)*rand();
      const px=x+dx*r, py=y+dy*r;
      if(b>.987) halo(c,px,py,4,green,alpha*.82);
      dot(c,px,py,.19+b*b*.85,rgba(green,alpha));
    }
    const glass=c.createRadialGradient(x-r*.55,y-r*.74,r*.04,x,y,r*1.01);
    glass.addColorStop(0,'#237769'); glass.addColorStop(.35,'#11483f'); glass.addColorStop(.78,'#06302e'); glass.addColorStop(1,'#0b232a');
    dot(c,x,y,r,glass);
    if(holiday) {
      const tint=c.createLinearGradient(x-r,y-r,x+r,y+r);
      tint.addColorStop(0,'#7b71464a'); tint.addColorStop(.43,'#003d3582'); tint.addColorStop(1,'#081937c7');
      dot(c,x,y,r,tint);
    }
    const edge=c.createRadialGradient(x,y,r*.40,x,y,r);
    edge.addColorStop(0,'#0c272a00'); edge.addColorStop(.78,'#1dbfaf05'); edge.addColorStop(.94,'#62f1cd2b'); edge.addColorStop(.985,'#90ffe574'); edge.addColorStop(1,'#bcfff2c2');
    dot(c,x,y,r,edge);
    // Fine surface grain on the projected globe.
    for (let i=0;i<8800;i++){
      const t=rand()*tau,h=rand(),s=sqrt(1-h*h);
      const light=clamp(.25-.34*sin(t)-.22*cos(t),0,1);
      dot(c,x+r*cos(t)*s,y+r*sin(t)*s,.18+.44*rand(),rgba([165,255,233],.04+rand()*.32*light));
    }
    const rim=c.createLinearGradient(x-.7*r,y-r,x+.7*r,y+r);
    rim.addColorStop(0,'#e2fff9');rim.addColorStop(.35,'#4eae9e');rim.addColorStop(.65,'#197069');rim.addColorStop(1,'#abfaff');
    c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=1.25;c.strokeStyle=rim;c.stroke();
    // Fade the edges of the light spill without cropping labels or data.
    c.globalCompositeOperation='destination-in';
    for(const [dx,dy] of [[width,0],[0,height]]) {
      const fade=c.createLinearGradient(0,0,dx,dy);
      for(const [stop,alpha] of [[0,0],[.08,1],[.92,1],[1,0]])fade.addColorStop(stop,'rgba(0,0,0,'+alpha+')');
      c.fillStyle=fade;c.fillRect(0,0,width,height);
    }
    c.globalCompositeOperation='source-over';
    if (holiday) gild(c,x,y,r,rand);
    return bg;
  }

  class Sphere {
    constructor(host, choose) {
      this.host=host;
      this.canvas=host.querySelector('canvas');
      this.ctx=this.canvas.getContext('2d');
      this.choose=choose;
      this.yaw=.12; this.pitch=-.17;
      this.labels=[]; this.coords=[]; this.selected=inputs[0];
      this.request=0;
      this.large=host.classList.contains('full-globe');
      this.setupControls();
      this.resize=new ResizeObserver(()=>this.size());
      this.resize.observe(this.canvas);
      document.addEventListener('editionchange',()=>this.size());
      this.size();
      document.fonts.ready.then(()=>this.draw());
    }
    size() {
      const {width:w,height:h}=this.canvas.getBoundingClientRect();
      const d=min(2.5,max(1.5,devicePixelRatio||1));
      const holiday=document.documentElement.hasAttribute('data-christmas');
      if(w===this.w&&h===this.h&&d===this.dpr&&this.holiday===holiday)return;
      // A browser resize can briefly leave less room than the two label margins.
      const radius=min(h*(holiday?.398:.413),w*.333,w*.5-51);
      if(radius<=0)return;
      this.holiday=holiday;
      this.w=w;this.h=h;this.dpr=d;
      this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
      this.ctx.setTransform(d,0,0,d,0,0);
      this.x=w*.5;this.y=h*(holiday?.52:.5);
      this.radius=radius;
      const button=this.host.querySelector('.reset-view').getBoundingClientRect();
      const box=this.canvas.getBoundingClientRect();
      this.reset={x:button.left-box.left, bottom:button.bottom-box.top};
      this.bg=backdrop(w,h,d,this.x,this.y,this.radius,holiday);
      this.draw();
    }
    setupControls() {
      const canvas=this.canvas;
      const restore=()=>{this.yaw=.12;this.pitch=-.17;this.draw();};
      this.host.querySelector('.reset-view').addEventListener('click',restore);
      let drag;
      canvas.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary)return;
        drag={x:e.clientX,y:e.clientY,a:this.yaw,b:this.pitch,turned:false};
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove',e=>{
        if(!drag||!e.isPrimary)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.turned&&hypot(dx,dy)<4)return;
        drag.turned=true;
        this.yaw=drag.a+dx*.009;
        this.pitch=clamp(drag.b+dy*.009,-1.5,1.5);
        this.draw();
      });
      canvas.addEventListener('pointerup',e=>{
        if(drag&&!drag.turned) {
          const box=canvas.getBoundingClientRect();
          const x=e.clientX-box.left, y=e.clientY-box.top;
          const mark=this.labels.find(m=>abs(m.lx-x)<m.width/2+8&&abs(m.ly-y)<m.height/2+6)
            || this.labels.find(m=>hypot(m.x-x,m.y-y)<16);
          if(mark) this.choose(mark.names[(mark.names.indexOf(this.selected)+1)%mark.names.length]);
        }
        drag=null;
      });
      canvas.addEventListener('lostpointercapture',()=>{drag=null;});
      canvas.addEventListener('keydown',e=>{
        if(e.key==='Home')restore();
        else if(e.key==='ArrowRight')this.yaw+=.18;
        else if(e.key==='ArrowLeft')this.yaw-=.18;
        else if(e.key==='ArrowUp')this.pitch=max(-1.5,this.pitch-.16);
        else if(e.key==='ArrowDown')this.pitch=min(1.5,this.pitch+.16);
        else return;
        e.preventDefault();this.draw();
      });
    }
    set(state,name,animate=true) {
      cancelAnimationFrame(this.request);
      this.state=state;
      this.selected=name;
      const from=this.coords, to=state.rows.map(item=>item.point);
      const finish=()=>{this.coords=to;this.moving=false;this.paths=null;this.draw();};
      if(!from.length||reduced.matches||!animate)return finish();
      const start=performance.now();
      this.moving=true;
      this.paths=to.map((v,i)=>Array.from({length:36},(_,j)=>unit(mix(from[i],v,j/35))));
      const frame=now=>{
        const t=clamp((now-start)/870,0,1);
        if(t===1)return finish();
        const eased=t*t*(3-2*t);
        this.phase=eased;
        this.coords=to.map((v,i)=>unit(mix(from[i],v,eased)));
        this.draw();
        this.request=requestAnimationFrame(frame);
      };
      this.request=requestAnimationFrame(frame);
    }
    draw(){
      if(!this.bg||!this.state)return;
      const c=this.ctx,r=this.radius,X=this.x,Y=this.y;
      c.clearRect(0,0,this.w,this.h);
      c.drawImage(this.bg,0,0,this.w,this.h);
      const ca=cos(this.yaw),sa=sin(this.yaw),cb=cos(this.pitch),sb=sin(this.pitch);
      const cc=cos(.38),sc=sin(.38),eye=4.8;
      const project=([x,y,z])=>{
        const u=x*ca+z*sa,q=z*ca-x*sa,v=y*cb-q*sb,d=y*sb+q*cb;
        const scale=r*sqrt(eye*eye-1)/(eye-d);
        return [X+scale*(u*cc-v*sc),Y-scale*(v*cc+u*sc),d];
      };
      // Great circles and parallels. Show the back of the mesh through the glass.
      const mesh=this.holiday ? [255,214,137] : [150,255,226];
      const curve=(point,strong)=>{
        const front=[],back=[];
        for(let i=0;i<=144;i++) {
          const p=project(point(i*tau/144));
          const [on,off]=p[2] > 1/eye?[front,back]:[back,front];
          if(on.length===0||!on.at(-1))on.push([]);
          on.at(-1).push(p);
          if(off.at(-1))off.push(null);
        }
        for(const seg of back)if(seg)trace(c,seg,rgba(green,strong?.17:.08),.65);
        for(const seg of front)if(seg)trace(c,seg,rgba(mesh,strong?.57:.28),strong?1.1:.7);
      };
      for(let j=0;j<12;j++){
        const a=PI*j/12;
        curve(t=>[sin(a)*cos(t),sin(t),cos(a)*cos(t)],j===0);
      }
      for(let j=-5;j<=5;j++){
        const a=PI*j/12;
        curve(t=>[cos(a)*cos(t),sin(a),cos(a)*sin(t)],j===0);
      }
      c.fillStyle=this.holiday?'#ffe7ad94':'#baffed96';
      c.beginPath();
      for(let j=-12;j<=12;j++) {
        const a=PI*j/26;
        for(let k=0;k<72;k++) {
          const t=k*tau/72;
          const [x,y,z]=project([cos(a)*cos(t),sin(a),cos(a)*sin(t)]);
          if(z<.18)continue;
          c.moveTo(x+.67,y);c.arc(x,y,.67,0,tau);
        }
      }
      c.fill();
      if(this.paths) {
        // The trail connects intermediate directions only during a transition.
        for (const path of this.paths) {
          const pts=path.slice(0,1+Math.ceil(35*this.phase)).map(project);
          trace(c,pts,rgba(mesh,.32*(1-this.phase)),5);
          trace(c,pts,rgba([206,255,243],.95*(1-this.phase)),1.3);
        }
      }
      // The data layer. Keep coincident strings together even when the user rotates the sphere.
      let marks=[];
      for(let i=0;i<this.coords.length;i++){
        const v=this.coords[i],row=this.state.rows[i];
        const previous=marks.find(p=>p.v.every((a,j)=>abs(a-v[j])<1e-8));
        if(previous) {previous.names.push(row.name);continue;}
        const [x,y,z]=project(v);
        marks.push({x,y,z,v,names:[row.name]});
      }
      for(const m of marks){
        m.active=m.names.includes(this.selected);
        m.colour=m.names.length>1?(this.holiday?[255,209,125]:amber):green;
        const a=m.active?.84:.44;
        c.setLineDash([3,4]);
        trace(c,[[X,Y],[m.x,m.y]],rgba(m.colour,a),1);
        c.setLineDash([]);
      }
      dot(c,X,Y,2,'#ecfffa');
      this.labels=[];
      if(!this.moving) this.drawLabels(marks);
      for(const p of marks.sort((a,b)=>a.z-b.z)){
        const k=p.active?1.18:1,rad=(p.names.length>1?6:4.7)*k;
        const {x,y,colour}=p;
        halo(c,x,y,rad*5.4,colour,.58);
        if(p.active||p.names.length>1) {
          c.lineWidth=1;
          c.strokeStyle=this.holiday&&p.active?'#ffda8e':rgba(colour,.88);
          c.beginPath();c.arc(x,y,rad+(p.active?7:4),0,tau);c.stroke();
        }
        dot(c,x,y,rad+1.6,'#08201c');
        dot(c,x,y,rad,rgba(colour,1));
        dot(c,x-.6,y-1.1,rad*.55,'#fffceb');
      }
    }
    drawLabels(marks){
      const c=this.ctx, mobile=this.w<420;
      const font=this.w<310?10.6:mobile?11.5:this.large?14:13;
      c.textAlign='center';c.textBaseline='middle';
      const sorted=[...marks].sort((a,b)=>a.x-b.x);
      const mid=Math.floor(sorted.length/2);
      for(const side of [-1,1]){
        const half=(side===-1?sorted.slice(0,mid):sorted.slice(mid)).sort((a,b)=>a.y-b.y);
        const width=font*4.85;
        const lx=this.x+side*min(this.w/2-width/2-4,this.radius+width*.83);
        let minY=(side===1 || this.holiday) && this.x+abs(lx-this.x)+width/2+7>this.reset.x ? this.reset.bottom+6 : 8;
        for(const m of half) {
          const first=sentence(m.names[0]);
          const verbs=[...new Set(m.names.map(n=>sentence(n).scene.label))];
          m.lines=m.names.length===1 ? [first.subject,first.scene.verb] : [...verbs,'× '+m.names.length];
          m.width=width;
          m.height=m.lines.length*(font+2)+4;
          m.lx=lx;
          m.ly=max(minY+m.height/2,this.y+(m.y-this.y)*1.24);
          minY=m.ly+m.height/2+6;
        }
        let maxY=this.h-7;
        for(const m of [...half].reverse()){
          m.ly=min(m.ly,maxY-m.height/2);
          maxY=m.ly-m.height/2-6;
        }
        for(const m of half) {
          const end=m.lx-side*(m.width/2+1);
          const colour=this.holiday ? [255,218,142] : m.colour;
          const bend=end-side*min(15,abs(end-m.x)/3);
          c.save();
          c.beginPath();
          c.moveTo(m.x,m.y);
          c.bezierCurveTo(m.x+(end-m.x)*.42,m.y,bend,m.ly,end,m.ly);
          c.strokeStyle=rgba(colour,m.active?1:.68);
          c.lineWidth=m.active?1.4:.85;
          if(this.holiday && m.active) {c.shadowColor='#ffd789';c.shadowBlur=6;}
          c.stroke();
          dot(c,end,m.ly,m.active?1.9:1.25,rgba(colour,.9));
          c.restore();
          const start=m.ly-(m.lines.length-1)*(font+2)*.5;
          for(let i=0;i<m.lines.length;i++){
            c.font=(i===0?'560 ':'430 ')+(i===0 ? font : font-.5)+'px "DM Sans", sans-serif';
            c.fillStyle=m.active&&i===0?'#fffcec':rgba(m.colour,i===0?1:.93);
            c.fillText(m.lines[i],m.lx,start+i*(font+2),width);
          }
          this.labels.push(m);
        }
      }
    }
  }
  window.MeanSphere=Sphere;
})();
