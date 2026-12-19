// Perspective projection of a unit sphere. The grid and the data share the
// same rotation. All eight points come from the worked example in model.js.
(() => {
  const {unit} = window.PoolingExample;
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
  // Cache the atmospheric lighting. Recompute it only after a size change.
  function backdrop(width,height,dpr,x,y,r) {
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
    return bg;
  }

  class Sphere {
    constructor(host, choose) {
      this.host=host;
      this.canvas=host.querySelector('canvas');
      this.ctx=this.canvas.getContext('2d');
      this.choose=choose;
      this.yaw=.12; this.pitch=-.17;
      this.labels=[]; this.coords=[]; this.selected='AAB';
      this.request=0;
      this.large=host.classList.contains('full-globe');
      this.setupControls();
      this.resize=new ResizeObserver(()=>this.size());
      this.resize.observe(this.canvas);
      this.size();
      document.fonts.ready.then(()=>this.draw());
    }
    size() {
      const {width:w,height:h}=this.canvas.getBoundingClientRect();
      if(!w||!h) return;
      const d=min(2.5,max(1.5,devicePixelRatio||1));
      if(w===this.w&&h===this.h&&d===this.dpr)return;
      this.w=w;this.h=h;this.dpr=d;
      this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);
      this.ctx.setTransform(d,0,0,d,0,0);
      this.x=w*.5;this.y=h*.50;
      this.radius=min(h*.413,w*.337);
      const button=this.host.querySelector('.reset-view').getBoundingClientRect();
      const box=this.canvas.getBoundingClientRect();
      this.reset={x:button.left-box.left, bottom:button.bottom-box.top};
      this.bg=backdrop(w,h,d,this.x,this.y,this.radius);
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
        for(const seg of front)if(seg)trace(c,seg,rgba([150,255,226],strong?.52:.24),strong?1.1:.7);
      };
      for(let j=0;j<12;j++){
        const a=PI*j/12;
        curve(t=>[sin(a)*cos(t),sin(t),cos(a)*cos(t)],j===0);
      }
      for(let j=-5;j<=5;j++){
        const a=PI*j/12;
        curve(t=>[cos(a)*cos(t),sin(a),cos(a)*sin(t)],j===0);
      }
      c.fillStyle='#baffed96';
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
          trace(c,pts,rgba(green,.32*(1-this.phase)),5);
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
        m.colour=m.names.length>1?amber:green;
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
          c.strokeStyle=rgba(colour,.88);
          c.beginPath();c.arc(x,y,rad+(p.active?7:4),0,tau);c.stroke();
        }
        dot(c,x,y,rad+1.6,'#08201c');
        dot(c,x,y,rad,rgba(colour,1));
        dot(c,x-.6,y-1.1,rad*.55,'#fffceb');
      }
    }
    drawLabels(marks){
      const c=this.ctx, mobile=this.w<420;
      const font=mobile?11.5:this.large?14:12;
      c.font=font+'px "Plex Mono", monospace';
      c.textAlign='center';c.textBaseline='middle';
      const sorted=[...marks].sort((a,b)=>a.x-b.x);
      const mid=Math.floor(sorted.length/2);
      for(const side of [-1,1]){
        const half=(side===-1?sorted.slice(0,mid):sorted.slice(mid)).sort((a,b)=>a.y-b.y);
        const width=font*2.76;
        const lx=this.x+side*min(this.w/2-width/2-6, this.radius+font*(mobile?1.92:2.7));
        let minY=lx+width/2+7>this.reset.x ? this.reset.bottom+7 : 9;
        for(const m of half){
          m.width=width;
          m.height=6+m.names.length*(font+3);
          m.lx=lx;
          m.ly=max(minY+m.height/2, this.y+(m.y-this.y)*1.14);
          minY=m.ly+m.height/2+7;
        }
        let maxY=this.h-10;
        for(const m of [...half].reverse()){
          m.ly=min(m.ly,maxY-m.height/2);
          maxY=m.ly-m.height/2-7;
        }
        for(const m of half) {
          const end=m.lx-side*(m.width/2+3);
          const bend=end-side*min(13,abs(end-m.x)/3);
          trace(c,[[m.x,m.y],[bend,m.ly],[end,m.ly]],rgba(m.colour,m.active?.95:.65),m.active?1.25:.85);
          const start=m.ly-(m.names.length-1)*(font+3)*.5;
          for(let i=0;i<m.names.length;i++){
            const name=m.names[i],yi=start+i*(font+3);
            c.fillStyle=name===this.selected?'#fff':rgba(m.colour,.94);
            if(name===this.selected) {
              c.strokeStyle=rgba(m.colour,.95);c.lineWidth=1.5;
              c.beginPath();c.moveTo(m.lx-font*.9,yi+font*.6);c.lineTo(m.lx+font*.9,yi+font*.6);c.stroke();
            }
            c.fillText(name,m.lx,yi);
          }
          this.labels.push(m);
        }
      }
    }
  }
  window.MeanSphere=Sphere;
})();
