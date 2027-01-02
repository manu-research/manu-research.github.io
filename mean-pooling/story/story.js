(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const {story, evaluate} = window.PoolingExample;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fmt = value => String(value).replace('-', '−');
  const weight = ticks => fmt((ticks / 20).toFixed(2));
  const names = story.people;
  const tones = ['grandma','mia'];
  const colours = ['#9be5d4','#ffa897'];

  if (location.protocol === 'file:') {
    for (const link of $$('a[href^="../"]')) link.pathname += 'index.html';
  }

  function choose(button) {
    for (const choice of button.parentElement.children) {
      choice.setAttribute('aria-pressed', choice === button);
    }
  }

  // Neither scene is pinned for a fixed number of scroll steps.
  const nav = $('#chapters');
  const menu = $('.menu');
  // Offer a way to start at chapter one on a direct visit to the proof.
  const startLink = $('.story-start');
  startLink.hidden = location.hash !== '#proof';
  if (!startLink.hidden) {
    addEventListener('hashchange', () => { startLink.hidden = true; }, {once:true});
  }
  const chapters = $$('#chapters a').map(link => [link, $(link.hash)]);
  const painted = $('.scenery');
  const later = $('#later');
  let ticking = false;
  function scrollUpdate() {
    const y = scrollY;
    const height = innerHeight;
    const position = 1 - later.getBoundingClientRect().top / later.offsetHeight;
    painted.style.setProperty('--later', +(position >= .5));
    document.body.classList.toggle('past', y > 40);
    const total = document.documentElement.scrollHeight - height;
    $('#progress').style.transform = `scaleX(${Math.max(0,Math.min(1,y / total))})`;
    let active = chapters[0][0];
    for (const [link, section] of chapters) {
      if (section.getBoundingClientRect().top < height * .42) active = link;
    }
    if (total - y < 4) active = chapters.at(-1)[0];
    for (const [link] of chapters) {
      if (active === link) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    ticking = false;
  }
  function sync() {
    if (!ticking) requestAnimationFrame(scrollUpdate);
    ticking = true;
  }
  addEventListener('scroll',sync,{passive:true});
  addEventListener('resize',sync);
  addEventListener('load',sync);
  const close = () => menu.setAttribute('aria-expanded','false');
  document.addEventListener('toggle',sync,true);
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('focusin', e => { if (!menu.contains(e.target) && !nav.contains(e.target)) close(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      close();
      menu.focus();
    }
  });
  const feedback = [
    'It’s possible. The trick is what happens before the averaging.',
    'That’s true if each word always gets the same numbers. What if its neighbours change them?',
    'Exactly. It depends on whether a word’s numbers carry clues about its neighbours.'
  ];
  $$('.prediction button').forEach((button,i) => {
    button.addEventListener('click', () => {
      choose(button);
      $('#guess').textContent = feedback[i];
    });
  });

  // The camera looks along the fixed scarf direction with a slight tilt.
  // Project the model's unit vectors and the sphere's grid in the same basis.
  const tilt = .28;
  function project([x,y,z]) {
    const u = (x + z) / Math.SQRT2;
    const v = (x - z) / Math.SQRT2;
    return [-104*y,104*(Math.cos(tilt)*v - Math.sin(tilt)*u)];
  }
  const svg = (name,attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',name);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  };
  function gridline(curve) {
    let d = '';
    for (let i=0; i<=96; i++) {
      const point = project(curve(i*Math.PI/48));
      d += (i ? 'L':'M') + point.map(v => v.toFixed(2)).join(' ');
    }
    $('#graticule').append(svg('path',{d,stroke:'#9de4c9','stroke-width':.7,opacity:.27,fill:'none'}));
  }
  for (let k=-5; k<=5; k++) {
    const angle = Math.PI*k/12;
    const r = Math.cos(angle);
    gridline(t => [r*Math.cos(t),r*Math.sin(t),Math.sin(angle)]);
    gridline(t => [r*Math.cos(t),Math.sin(angle)*Math.cos(t),Math.sin(t)]);
  }
  // Both directions are visible. A bright ring follows the selected sentence.
  const poles = [...names,'Both'].map((label,i) => {
    const group = svg('g',{color:colours[i] || '#ffd794'});
    const side = i === 1 ? 1 : -1;
    const guide = svg('path',{class:'guide'});
    const glow = svg('circle',{r:16,fill:'currentColor',opacity:.18});
    const ring = svg('circle',{r:10,fill:'none',stroke:'currentColor'});
    const bead = svg('circle',{r:5,fill:'currentColor',stroke:'#fffce6'});
    const text = svg('text',{'text-anchor':side === 1 ? 'start':'end',y:5});
    text.textContent = label;
    group.append(guide,glow,bead,ring,text);
    $('#poles').append(group);
    return {group,side,guide,ring,text};
  });
  let subject = 0;
  let context = false;
  const words = $('#words');
  const toggle = $('#context');
  const cols = Array.from({length:5},(_,i) => {
    const box = document.createElement('div');
    const person = i === 0 || i === 2;
    const word = document.createElement(person ? 'button':'span');
    const numbers = document.createElement('div');
    numbers.className = 'vector';
    if (i === 1) box.className = 'verb';
    if (person) {
      word.addEventListener('click',swap);
      // Keep a native button for taps and keyboard activation. Dragging a name
      // onto its counterpart is an alternative gesture for the same swap.
      let start;
      word.addEventListener('pointerdown',e => {
        if (!e.isPrimary || e.button !== 0) return;
        start = e.clientX;
        word.setPointerCapture(e.pointerId);
      });
      word.addEventListener('pointermove',e => {
        if (start === undefined || !e.isPrimary) return;
        const limit = words.clientWidth * .4;
        const delta = Math.min(limit,Math.max(0,(i === 0 ? 1 : -1)*(e.clientX-start)));
        word.style.translate = `${i === 0 ? delta : -delta}px`;
      });
      word.addEventListener('lostpointercapture',() => {
        start = undefined;
        word.style.translate = '';
      });
    }
    box.append(word,numbers);
    words.append(box);
    return {word,numbers};
  });
  function swap() {
    const old = cols[0].word.offsetLeft - cols[2].word.offsetLeft;
    subject = 1-subject;
    drawSentence();
    if (!reduced.matches) {
      for (const i of [0,2]) {
        cols[i].word.parentNode.animate([{transform:`translateX(${i ? old : -old}px)`},{transform:'translateX(0)'}],
          {duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    }
  }
  function drawSentence() {
    const {rows} = evaluate(context ? 10 : 0,0);
    const row = rows[subject];
    const sentence = row.name.slice(0,-1).split(' ');
    const sign = story.sentences[subject].sign;
    const middle = context ? sign : 0;
    const vectors = [[sign,0,.6],[3,middle,.6],[-sign,0,.6],[0,0,.6],[0,0,.6]];
    const loom = $('.loom');
    loom.classList.toggle('context',context);
    loom.style.setProperty('--active',colours[subject]);
    toggle.setAttribute('aria-checked',context);
    cols.forEach(({word,numbers},i) => {
      word.textContent = sentence[i] + (i===4 ? '.' : '');
      word.className = 'word ' + (tones[names.indexOf(sentence[i])] || '');
      if (word.tagName === 'BUTTON') word.setAttribute('aria-label',sentence[i]+', swap names');
      numbers.innerHTML = vectors[i].map(value => `<span>${fmt(value)}</span>`).join('');
      numbers.setAttribute('aria-label',`${sentence[i]} vector (${vectors[i].join(', ')})`);
    });
    $('#numbers').innerHTML = `(0.6, <b>${fmt(middle/5)}</b>, 0.6)`;
    poles.forEach(({group,side,guide,ring,text},i) => {
      const [x,y] = project(rows[i%2].point);
      group.style.transform = `translate(${220+x}px,${119+y}px)`;
      group.style.opacity = (i === 2 ? !context : context) ? 1 : 0;
      ring.style.opacity = i === subject || i === 2 ? 1 : 0;
      guide.setAttribute('d',`M${side*11} 0H${side*120-x}`);
      text.setAttribute('x',side*127-x);
    });
    $('#direction').textContent = context ? 'Two directions. The ring marks the sentence above.' : 'Both sentences point in the same direction.';
    const value = middle > 0 ? '+1':'−1';
    $('#reading').textContent = row.name + (context
      ? ` “Knits” contributes ${value}. Its sign tells us who came first, even after averaging.`
      : ' Swapping the names moves two columns. The mean stays the same.');
  }
  $('#exchange').addEventListener('click',swap);
  toggle.addEventListener('click',() => {
    context = !context;
    drawSentence();
  });
  drawSentence();

  // The sliders use integer twentieths so a near miss stays a near miss.
  const alpha = $('#alpha');
  const beta = $('#beta');
  const score = $('#score');
  const clue = $('#clue');
  const hint = $('#hint');
  const alphaOut = $('#a-value');
  const betaOut = $('#b-value');
  const icons = [
    'M12 14Q15 7 27 7T43 14Q44 24 28 27L17 22Q9 20 12 14ZM14 13Q26 23 41 13M16 22 11 38 20 42 25 26M30 27 34 41 43 38 38 23M12 39 11 43M16 41 15 45M20 43 19 47M34 42 35 46M38 40 39 44M42 39 43 43',
    'M9 21H38V32Q38 42 24 42T9 32ZM38 23Q47 20 47 28T38 35M6 45H45M18 16C11 10 23 10 18 4M26 16C19 10 31 10 26 4M34 16C27 10 39 10 34 4',
    'M4 12Q13 8 26 15Q39 8 48 12V41Q36 37 26 44Q16 37 4 41ZM26 15V44M10 19Q17 18 21 21M10 25Q17 24 21 27M10 31Q17 30 21 33M32 21Q38 18 43 19M32 27Q38 24 43 25M32 33Q38 30 43 31',
    'M17 39V15L42 8V33M17 21 42 14M17 39a6.5 4.5 0 1 1-13 0 6.5 4.5 0 1 1 13 0M42 33a6.5 4.5 0 1 1-13 0 6.5 4.5 0 1 1 13 0M8 10V4M5 7H11M34 47V41M31 44H37'
  ];
  const tracks = story.scenes.map(({object},index) => {
    const track = document.createElement('div');
    const label = object.replace(/^a /,'');
    const heading = label[0].toUpperCase()+label.slice(1);
    track.className = 'track';
    track.innerHTML = `<svg aria-hidden="true" viewBox="0 0 52 52"><path d="${icons[index]}"/></svg>
      <strong>${heading}</strong><small></small>
      <div class="rail" aria-hidden="true"><span class="bead grandma"></span><span class="bead mia"></span></div>`;
    $('#tracks').append(track);
    return track;
  });
  function fill(range) {
    const fraction = (range.valueAsNumber - Number(range.min))/(Number(range.max)-Number(range.min));
    range.style.setProperty('--position',`${100*fraction}%`);
  }
  const hasCollision = (rows,i) => rows[2*i].key === rows[2*i+1].key;
  function drawPuzzle() {
    const a = alpha.valueAsNumber;
    const b = beta.valueAsNumber;
    const {rows,groups} = evaluate(a,b);
    for (const [range,out] of [[alpha,alphaOut],[beta,betaOut]]) {
      out.value = weight(range.valueAsNumber);
      range.setAttribute('aria-valuetext',out.value);
      fill(range);
    }
    tracks.forEach((track,i) => {
      const hit = hasCollision(rows,i);
      const sum = 2*a + story.scenes[i].v*b;
      track.classList.toggle('joined',hit);
      track.querySelector('small').textContent = hit ? 'Together' : 'Distinct';
      // Range of signed sums for all four verbs is −100 to 100 in ticks.
      track.querySelectorAll('.bead').forEach((bead,k) => {
        bead.style.left = (50 + (k ? -sum : sum)/2) + '%';
      });
    });
    if ($('#my-point').getAttribute('aria-pressed') === 'true') mapChoice($('#my-point'));
    const won = hasCollision(rows,0) && groups.length === 7;
    score.classList.toggle('solved',won);
    score.textContent = won ? 'You did it. Only the scarf pair shares a direction. The other six sentences are all distinct.'
      : groups.length === 4 ? 'All four pairs have merged. Try giving different verbs different weights.'
      : groups.length === 7 ? 'One pair has merged. Can you make it the scarf instead?'
      : 'All eight sentences are distinct. Bring the two scarf lights together.';
  }
  function toggleHint(show) {
    clue.hidden = !show;
    hint.setAttribute('aria-expanded',show);
    hint.textContent = show ? 'Hide hint' : 'Hint';
  }
  function preset(a,b) {
    alpha.value = a;
    beta.value = b;
    toggleHint(false);
    drawPuzzle();
  }
  for (const range of [alpha,beta]) range.addEventListener('input',drawPuzzle);
  hint.addEventListener('click',() => toggleHint(clue.hidden));
  $('#reset').addEventListener('click',() => preset(10,0));
  $('#solve').addEventListener('click',() => preset(12,-8));
  drawPuzzle();

  // 2α + vβ = 0, clipped to the square [-1,1]².
  const lines = story.scenes.map(({v,verb}) => {
    const g = svg('g',{});
    const x = 150*Math.min(1,Math.abs(v)/2);
    const y = 2*x/v;
    const path = svg('path',{d:`M${210-x} ${176-y}l${2*x} ${2*y}`});
    const label = svg('text',{x:210+x+(x===150 ? 28 : 0), y:176+y+(x===150 ? 4 : y<0 ? -10 : 19)});
    label.textContent = verb;
    g.append(path,label);
    $('#lines').append(g);
    return g;
  });
  function mapChoice(button) {
    choose(button);
    const [a,b] = button.id === 'my-point' ? [alpha.valueAsNumber,beta.valueAsNumber] : button.dataset.point.split(',').map(Number);
    const {rows,groups} = evaluate(a,b);
    $('#pin').style.transform = `translate(${210+7.5*a}px,${176-7.5*b}px)`;
    lines.forEach((line,i) => line.classList.toggle('hit',hasCollision(rows,i)));
    const hit = story.scenes.find((_,i) => hasCollision(rows,i));
    const text = groups.length === 8 ? 'All 28 pairs are distinct.'
      : groups.length === 7 ? `Only the pair with “${hit.verb}” collides. 27 of 28 pairs are distinct.`
      : 'All four lines meet. 24 of 28 pairs are distinct.';
    $('#map-result').textContent = `α = ${weight(a)}, β = ${weight(b)}. ${text}`;
    $('#weights-caption').textContent = `α = ${weight(a)}, β = ${weight(b)}`;
    $('#all-sums').innerHTML = rows.map((row,i) => {
      const {scene,sign} = story.sentences[i];
      const middle = sign * (2*a + scene.v*b) / 20;
      const badge = row.group.names.length > 1 ? '<small>Shared</small>' : '';
      return `<tr><th scope="row">${row.name}${badge}</th><td>(${fmt(scene.v)}, ${fmt(middle)}, 3)</td></tr>`;
    }).join('');
  }
  const choices = $$('.plane button');
  choices.forEach(button => button.addEventListener('click',() => mapChoice(button)));
  mapChoice(choices[0]);

  // An ideal offset summary reads max(0, i - r) in zero-based indexing.
  // The reader can keep the same test while changing the second sentence.
  const offset = $('#offset');
  const exampleButtons = $$('[data-example]');
  const tokenButtons = $$('[data-token]');
  function drawOffset() {
    const other = Number($('[data-example][aria-pressed="true"]').dataset.example);
    const token = $('[data-token][aria-pressed="true"]').dataset.token;
    const r = offset.valueAsNumber;
    fill(offset);
    $('#stride').value = r + (r === 1 ? ' place':' places');
    offset.setAttribute('aria-valuetext',$('#stride').value);
    const rows = $('#attention-rows');
    rows.replaceChildren();
    const counts = [0,other].map(index => {
      const tokens = story.inputs[index].slice(0,-1).split(' ');
      const row = document.createElement('div');
      row.className = 'sequence';
      const arcs = svg('svg',{viewBox:'0 0 500 103','aria-hidden':'true'});
      let n = 0;
      tokens.forEach((word,i) => {
        const label = document.createElement('span');
        label.textContent = word;
        label.classList.toggle('match',word === token);
        row.append(label);
        const j = Math.max(0,i-r);
        const hit = tokens[j] === token;
        if (hit) n++;
        const group = svg('g',{class:hit ? 'match':''});
        const x = 50+100*i, from = 50+100*j;
        group.append(svg('path',{d:`M${from} 0C${from} 38 ${x} 36 ${x} 81`}),
          svg('circle',{cx:x,cy:81,r:9}));
        arcs.append(group);
      });
      row.append(arcs);
      rows.append(row);
      return n;
    });
    let message;
    if (counts[0] !== counts[1]) message = 'The counts tell these sentences apart.';
    else if (other === 1 && token !== names[0]) message = 'Try counting Grandma instead.';
    else if (other !== 1 && token === names[0]) message = 'Try counting “knits” instead.';
    else message = r ? 'Try a shorter offset.' : 'Try looking back one place.';
    $('#counts').textContent = `Positions that see ${token} — ${counts[0]} in the first sentence, ${counts[1]} in the second. ${message}`;
  }
  for (const button of [...exampleButtons,...tokenButtons]) {
    button.addEventListener('click',() => { choose(button); drawOffset(); });
  }
  offset.addEventListener('input',drawOffset);
  drawOffset();

  // In the toy example, draw the (third, second) coordinates of each sum.
  // The arrows (3,t) and (3,-t) enclose a parallelogram of area 6|t|.
  const diamonds = $$('.diamond').map(plot => {
    const face = svg('path',{class:'face'});
    plot.append(svg('path',{d:'M9 78H201M105 6V150',class:'guide'}),face);
    const arrows = colours.map(colour => {
      const g = svg('g',{color:colour});
      g.append(svg('path',{d:'M0 0H-11L-8 -5L1 0L-8 5L-11 0Z',fill:'currentColor'}));
      const shaft = svg('path',{fill:'none',stroke:colour,'stroke-width':2.6});
      plot.append(shaft,g);
      return {g,shaft};
    });
    plot.append(svg('circle',{cx:9,cy:78,r:3,fill:'#fff4d5'}));
    return {plot,face,arrows};
  });
  function witness(button) {
    choose(button);
    const [a,b] = button.dataset.witness.split(',').map(Number);
    $('#witness-weights').textContent = `α = ${weight(a)}    β = ${weight(b)}`;
    const areas = diamonds.map(({plot,face,arrows},i) => {
      const t = (2*a + story.scenes[i].v*b)/20;
      const dy = 32*t;
      face.setAttribute('d',`M9 78L105 ${78-dy}L201 78L105 ${78+dy}Z`);
      arrows.forEach(({g,shaft},k) => {
        const h = k ? dy : -dy;
        shaft.setAttribute('d',`M9 78L105 ${78+h}`);
        const angle = Math.atan2(h,96)*180/Math.PI;
        g.style.transform = `translate(105px, ${78+h}px) rotate(${angle}deg)`;
        const colour = t === 0 ? '#ffd794' : colours[k];
        g.setAttribute('color',colour);
        shaft.setAttribute('stroke',colour);
      });
      const area = Number((6*Math.abs(t)).toFixed(2));
      plot.nextElementSibling.textContent = 'Area ' + area;
      plot.parentElement.classList.toggle('collapsed',area === 0);
      return area;
    });
    $('#witness-status').textContent = !areas[0] ? 'Only the cocoa arrows enclose an area. The scarf arrows coincide.'
      : !areas[1] ? 'Only the scarf arrows enclose an area. The cocoa arrows coincide.'
      : 'Both areas are positive. This one setting separates both pairs.';
  }
  const samples = $$('[data-witness]');
  samples.forEach(button => button.addEventListener('click',() => witness(button)));
  witness(samples[0]);

  // The disc is a local view of the same two-weight plane. Each strip fits
  // inside a rectangle one diameter long. Overlaps only reduce the union.
  const width = $('#width');
  const bands = story.scenes.map(({v}) => {
    const angle = Math.atan2(2,v)*180/Math.PI;
    const transform = `rotate(${angle})`;
    const strip = svg('path',{d:'M-142 0H142',transform});
    const axis = svg('path',{d:'M-141 0H141',transform});
    $('#ribbons').append(strip);
    $('#spokes').append(axis);
    return {strip,axis};
  });
  function drawCover() {
    const n = Number($('[data-lines][aria-pressed="true"]').dataset.lines);
    const fraction = [0,.005,.02,.10][width.valueAsNumber];
    const limit = Math.ceil(1000*4*n*fraction/Math.PI)/10;
    const name = n === 1 ? 'The scarf line':'All four lines';
    fill(width);
    $('#breadth').value = fraction*100 + '% of diameter';
    width.setAttribute('aria-valuetext',$('#breadth').value);
    bands.forEach(({strip,axis},i) => {
      strip.style.strokeWidth = `${fraction*282}`;
      strip.style.opacity = i<n ? .35 : 0;
      axis.style.opacity = i<n ? 1 : 0;
    });
    $('#coverage').textContent = fraction ?
      `${n===1?'The ribbon covers':'The ribbons cover'} at most ${limit}% of the disc. Try a thinner width.` :
      `${name} ${n === 1 ? 'has':'have'} zero area. The thin stroke shows where the ${n===1?'line lies':'lines lie'}.`;
  }
  $$('[data-lines]').forEach(button => button.addEventListener('click',() => { choose(button); drawCover(); }));
  width.addEventListener('input',drawCover);
  drawCover();

  // Order the sentences by subject so that the two uses of each verb
  // sit opposite one another. Count all 28 pairs by their exact keys.
  const crossing = $('#crossing');
  const points = story.sentences.map(({subject,scene},i) => {
    const slot = Math.floor(i/2) + 4*(i%2);
    const angle = Math.PI*(2*slot-7)/8;
    const x = Math.cos(angle), y = Math.sin(angle);
    const node = svg('g',{color:colours[i%2]});
    const label = svg('text',{x:144*x,y:144*y-2});
    label.textContent = subject;
    const verb = svg('text',{x:144*x,y:144*y+15,class:'action'});
    verb.textContent = scene.verb;
    node.append(svg('circle',{cx:x*108,cy:y*108,r:5}),label,verb);
    $('#vertices').append(node);
    return {x:x*108,y:y*108,node};
  });
  const edges = [];
  points.forEach((p,i) => {
    for (let j=0;j<i;j++) {
      const q = points[j];
      const segment = svg('path',{d:`M${p.x} ${p.y}L${q.x} ${q.y}`});
      $('#edges').append(segment);
      edges.push({i,j,segment});
    }
  });
  const fixedB = -8;
  const stops = story.scenes.map(({v}) => -v*fixedB/2).sort((a,b) => a-b);
  function compareAll() {
    const a = crossing.valueAsNumber;
    const {rows} = evaluate(a,fixedB);
    $('#alpha-position').value = weight(a);
    crossing.setAttribute('aria-valuetext',weight(a));
    fill(crossing);
    const collisions = [];
    edges.forEach(({i,j,segment}) => {
      const hit = rows[i].key === rows[j].key;
      segment.classList.toggle('merged',hit);
      if (hit) {
        collisions.push(i);
        $('#edges').append(segment);
      }
    });
    points.forEach(({node},i) => node.classList.toggle('merged',rows[i].group.names.length>1));
    const result = collisions.length
      ? `27 of 28 pairs are separated. The two sentences with “${story.sentences[collisions[0]].scene.verb}” share a direction.`
      : 'All 28 pairs are separated at once. Eight sentences, eight directions.';
    $('#pair-result').textContent = result;
    $('#away').disabled = !collisions.length;
  }
  $('#line-jump').addEventListener('click',() => {
    crossing.value = stops.find(x => x > crossing.valueAsNumber) ?? stops[0];
    compareAll();
  });
  $('#away').addEventListener('click',() => {
    crossing.stepUp();
    compareAll();
  });
  crossing.addEventListener('input',compareAll);
  compareAll();

  function precision(button) {
    choose(button);
    const {rows,groups} = evaluate(10,0,Number(button.dataset.bits));
    $('#triples').innerHTML = names.map((name,i) =>
      `<div>${name} first <code>(${rows[i].stored.map(fmt).join(', ')})</code></div>`).join('') +
      `<p>${hasCollision(rows,0) ? 'Both middle numbers round to zero.' : 'The middle numbers keep their signs.'}</p>` +
      `<p class="caption">${groups.length} distinct stored vectors for all eight sentences.</p>`;
  }
  const bits = $$('[data-bits]');
  bits.forEach(button => button.addEventListener('click',() => precision(button)));
  precision(bits[0]);

  // Aggregate counts from the paper, grouped by outcome. No individual text.
  const count = $('#count');
  const output = $('#estimate output');
  const key = $('#dot-key');
  const answer = $('#answer');
  const outcomes = $('#outcomes');
  const matches = 726;
  const lights = Array.from({length:1000},(_,i) => {
    const light = document.createElement('i');
    light.style.setProperty('--delay',`${Math.floor(i/40)*24}ms`);
    outcomes.append(light);
    return light;
  });
  function showCount(n) {
    lights.forEach((light,i) => light.classList.toggle('lit',i<n));
  }
  function predict() {
    fill(count);
    showCount(count.valueAsNumber);
    output.value = count.valueAsNumber.toLocaleString('en-AU');
    key.textContent = `One light per passage. Your guess is ${output.value} exact matches out of 1,000.`;
  }
  count.addEventListener('input',predict);
  function showResults(guessed) {
    showCount(matches);
    outcomes.classList.add('revealed');
    const guess = guessed ? `You guessed ${output.value}. ` : '';
    key.textContent = guess + 'The 726 mint lights are exact matches. The 274 dim lights are the other passages.';
    $('#estimate').hidden = true;
    answer.hidden = false;
    if (!guessed) return;
    answer.focus({preventScroll:true});
    const box = answer.getBoundingClientRect();
    if (box.bottom > innerHeight) answer.scrollIntoView({block:'nearest'});
    sync();
  }
  $('#reveal').addEventListener('click',() => showResults(true));
  // Direct links from the overview and homepage already give the answer.
  if (location.hash === '#results') showResults(false);
  else {
    answer.hidden = true;
    predict();
  }
  document.body.classList.add('ready');
  sync();
})();
