// An illustrative surface sampled in 3D, independent of any model or dataset.
// Redraw only when the view changes. No autoplay or background animation.
(() => {
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reset = document.querySelector('.spin');
  const {sin, cos, PI} = Math;
  const fullTurn = 2*PI;
  const points = [];
  const w = canvas.width, h = canvas.height;
  const start = [.52, .4];
  let [pitch,yaw] = start;
  let pending = 0, drag;

  for (let i=0; i<92; i++) {
    const v = i * fullTurn/92;
    for (let j=0; j<265; j++) {
      const u = j * fullTurn/265;
      const bend = cos(2*u + .5);
      const tube = .5 + .18*bend;
      const radius = 1 + .15*bend + tube*cos(v);
      const x = radius*cos(u), y = radius*sin(u);
      const z = tube*sin(v) + .68*sin(2*u+.7) + .14*cos(3*u);
      const tone = (1 + .54*sin(2*u-.8) + .43*cos(v+.5))/2;
      points.push({x,y,z,tone});
    }
  }

  function render() {
    pending = 0;
    const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
    const ax=cos(pitch), bx=sin(pitch), ay=cos(yaw), by=sin(yaw);
    const ac=cos(-.21), bc=sin(-.21);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
    for (const p of points) {
      const x = p.x*ay - p.y*by, side = p.y*ay + p.x*by;
      const y = side*ax-p.z*bx;
      p.depth = p.z*ax+side*bx;
      const zoom = 1/(1-.108*p.depth);
      p.px = (x*ac-y*bc)*zoom;
      p.py = (y*ac+x*bc)*zoom;
      x0=Math.min(x0,p.px); x1=Math.max(x1,p.px);
      y0=Math.min(y0,p.py); y1=Math.max(y1,p.py);
      z0=Math.min(z0,p.depth); z1=Math.max(z1,p.depth);
    }
    const scale = Math.min(.98*w/(x1-x0), .98*h/(y1-y0));
    ctx.clearRect(0,0,w,h);
    // Batch points with similar depth and hue when rotating.
    const bands = Array.from({length:120}, () => new Path2D());
    for (const p of points) {
      const depth = (p.depth-z0)/(z1-z0);
      const band = bands[Math.floor(11.99*depth)*10 + Math.floor(10*p.tone)];
      const x = w/2 + (p.px - (x1+x0)/2)*scale;
      const y = h/2 + (p.py - (y1+y0)/2)*scale;
      const radius = .95 + 1.55*depth;
      band.moveTo(x+radius,y);
      band.arc(x,y,radius,0,fullTurn);
    }
    bands.forEach((path,i) => {
      const deep = Math.floor(i/10)/11, shade = (i%10)/9;
      ctx.fillStyle = dark ?
        'rgba('+(48+92*shade)+','+(131+102*shade)+','+(106+92*shade)+','+(.21+.78*deep)+')' :
        'rgba('+(1+5*shade)+','+(52+106*shade)+','+(44+80*shade)+','+(.18+.82*deep)+')';
      ctx.fill(path);
    });
  }
  function change(a,b) {
    pitch = a; yaw = b;
    const changed = a !== start[0] || b !== start[1];
    reset.querySelector('span').textContent = changed ? 'Reset view' : 'Drag to rotate';
    reset.querySelector('use').setAttribute('href',changed ? '#reset' : '#rotate');
    reset.setAttribute('aria-label',changed ? 'Reset view of the illustration' : 'Drag to rotate or press to turn the illustration');
    if (!pending) pending = requestAnimationFrame(render);
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,pitch,yaw};
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    change(drag.pitch+(e.clientY-drag.y)*.009, drag.yaw+(e.clientX-drag.x)*.009);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', e => {
    const moves = {ArrowUp:[-.15,0],ArrowDown:[.15,0],ArrowLeft:[0,-.15],ArrowRight:[0,.15]};
    if (e.key === 'Home') change(...start);
    else if (moves[e.key]) change(pitch+moves[e.key][0], yaw+moves[e.key][1]);
    else return;
    e.preventDefault();
  });
  reset.addEventListener('click', () => {
    if (pitch === start[0] && yaw === start[1]) change(pitch+.55,yaw+.85);
    else change(...start);
  });
  document.addEventListener('themechange',render);
  render();
  reset.setAttribute('aria-label','Drag to rotate or press to turn the illustration');
  canvas.hidden = reset.hidden = false;
})();
