(() => {
  const model=window.PoolingExample;
  const {evaluate,sentence}=model;
  const one=selector=>document.querySelector(selector);
  const many=selector=>[...document.querySelectorAll(selector)];
  const signal=10; // 10 twentieths = 1/2
  const controls=one('[data-mini]');

  // Selections are positions in the eight-sentence example. The wording
  // can change at midnight without changing the rotation or the selected pair.
  function renderVignette(index=0) {
    const {inputs,scenes,when,ending}=model.story;
    const pair=Math.floor(index/2);
    many('.vignette > span').forEach((el,i)=>el.textContent=inputs[2*pair+i]);
    one('.vignette em').textContent=when;
    const question='Can a single average tell us who '+scenes[pair].action+'?';
    const caption=one('.vignette + p');
    if(pair===0 && ending) {
      const [first,reply]=ending.map(text=>{
        const span=document.createElement('span');
        span.textContent=text;
        return span;
      });
      caption.replaceChildren(first,' ',reply);
    } else {
      caption.textContent=controls ? question : '';
    }
  }
  function contentFor(row) {
    const n=row.group.names.length;
    if(n===1)return 'This sentence has its own point.';
    if(n===2)return 'Both sentences share this point.';
    return n+' sentences share this point.';
  }
  if(controls) {
    // A directory link is canonical on Pages. Use the explicit file for a local preview.
    if(location.protocol==='file:')many('a[href="mean-pooling/"]').forEach(a=>a.href='mean-pooling/index.html');
    controls.hidden=false;
    const toggle=one('.context-switch');
    const total=one('.mini-total');
    const caption=one('.mini-status');
    let active=false, chosen=0;
    const globe=new MeanSphere(controls.querySelector('.orbit'),name=>{
      chosen=model.inputs.indexOf(name);
      render(false);
    });
    function render(animate) {
      renderVignette(chosen);
      const name=model.inputs[chosen];
      const state=evaluate(active?signal:0,0);
      toggle.setAttribute('aria-checked',String(active));
      total.textContent='8 sentences · '+state.groups.length+' directions';
      caption.textContent=active ? name+' Each sentence has its own point.' :
        'Both sentences with “'+sentence(name).scene.verb+'” share a point.';
      globe.set(state,name,animate);
    }
    toggle.addEventListener('click',()=>{active=!active;render(true);});
    document.addEventListener('editionchange',()=>render(false));
    render(false);
    return;
  }

  // On the article page the same figure supports three distinct experiments.
  const story=one('.story');
  if(!story)return;
  story.hidden=false;
  const chapterButtons=many('[data-step]');
  const strings=one('.strings');
  const advance=one('.advance');
  const heading=one('.chapter-copy h2');
  const description=one('.chapter-copy p');
  const round=one('.rounding');
  const range=one('#precision');
  let step=0, selected=0;
  const globe=new MeanSphere(one('.full-globe'),name=>select(model.inputs.indexOf(name)));
  const sceneOptions=one('.scene-options');
  function makeButton(container,choose) {
    const button=document.createElement('button');
    button.type='button';
    button.addEventListener('click',choose);
    container.append(button);
    return button;
  }
  const sceneButtons=model.story.scenes.map((_,i)=>makeButton(sceneOptions,()=>select(2*i+selected%2)));
  const buttons=model.inputs.map((_,i)=>makeButton(strings,()=>select(i)));
  function select(index) {
    selected=index;
    refresh(false);
  }
  const format=x=>x.toFixed(3).replace('-','−');
  function refresh(move=true) {
    const {inputs,scenes,people,count}=model.story;
    const current=evaluate(step===0?0:signal,0,step===2?Number(range.value):undefined);
    const chosen=current.rows[selected];
    const pair=Math.floor(selected/2);
    chapterButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===step)));
    if(step===0) {
      description.textContent='Who '+scenes[pair].action+'? Give each word a fixed vector and average all '+count+'. Swapping '+people.join(' and ')+' leaves the average unchanged. Each pair of sentences lands on a single point.';
    }
    sceneButtons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===pair)));
    buttons.forEach((btn,i)=>{
      btn.hidden=Math.floor(i/2)!==pair;
      btn.setAttribute('aria-pressed',String(i===selected));
      btn.classList.toggle('matches',i!==selected && current.rows[i].group===chosen.group);
      btn.setAttribute('aria-label',inputs[i]+' · '+(current.rows[i].group.names.length>1?'shared':'unique')+' point');
    });
    const reading=one('.reading');
    reading.textContent=contentFor(chosen);
    const components=document.createElement('span');
    components.textContent=(step===2?'Stored':'Direction')+'  ('+chosen.stored.map(format).join(', ')+')';
    reading.append(components);
    if(step===2){
      const bits=Number(range.value);
      const spacing=1/2**bits;
      one('.rounding output').textContent=bits+' · spacing '+spacing;
      range.setAttribute('aria-valuetext', bits+' fractional bit'+(bits===1?'':'s')+', grid spacing '+spacing);
      const count=current.groups.length;
      heading.textContent=count+' stored vectors.';
      description.textContent=count<8 ?
        'Rounding merges some of the eight directions. Increase precision to recover the distinctions.' :
        'All eight survive at this precision. Lower it to see which vectors merge first.';
    }
    globe.set(current,chosen.name,move);
  }
  function go(i){
    const move=i!==step;
    step=i;
    round.hidden=i!==2;
    if (i===0) {
      heading.innerHTML='Eight sentences. <br>Four directions.';
    } else if (i===1) {
      heading.innerHTML='Eight sentences. <br>Eight directions.';
      description.textContent='Let each verb carry a hint about the name just before it. The same averaging step now separates all eight sentences. Select either sentence below to trace its direction.';
    }
    advance.querySelector('span').textContent=['Add context','Try rounding','See the findings'][i];
    story.classList.toggle('final-step',i===2);
    refresh(move);
  }
  chapterButtons.forEach((button,i)=>button.addEventListener('click',()=>go(i)));
  range.addEventListener('input',()=>refresh(true));
  advance.addEventListener('click',()=>{
    if(step===2){
      const section=one('#findings');
      section.tabIndex=-1; section.focus({preventScroll:true});
      location.hash='findings';section.scrollIntoView();
    } else go(step+1);
  });

  // Two-dimensional slice of the toy family. Every grid point is evaluated
  // against all eight sequences, including the presets and pointer gestures.
  const map=one('.map-demo');
  map.hidden=false;
  const axes=[one('#alpha'),one('#beta')];
  const labels=many('.parameters output');
  const chart=one('.parameter-map');
  const focusPoint=one('.cursor');
  const presets=many('.presets button');
  // One vertex per sentence and exactly one edge per unordered pair.
  const svg=(tag,attributes,parent)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    parent.append(node);
    return node;
  };
  // Draw the portion of 2 alpha + v beta = 0 inside the unit square.
  const lines=model.story.scenes.map(({v})=>{
    const dx=218*Math.min(1,Math.abs(v)/2);
    const dy=160*2*(dx/218)/v;
    const path=svg('path',{d:'M'+(250-dx)+' '+(177-dy)+'L'+(250+dx)+' '+(177+dy)},one('.loci'));
    svg('title',{},path);
    return path;
  });
  const vertices=model.inputs.map((_,i)=>{
    const slot=i%2===0 ? i/2 : 7-Math.floor(i/2);
    const angle=(slot+.5)*Math.PI/4-Math.PI/2;
    const x=Math.cos(angle),y=Math.sin(angle);
    const node=svg('g',{},one('.pair-nodes'));
    const pos={cx:220+135*x,cy:181+135*y};
    svg('circle',{...pos,r:11,filter:'url(#flare)',opacity:.65},node);
    svg('circle',{...pos,r:6,stroke:'#082622','stroke-width':2},node);
    const title=svg('title',{},node);
    const label=svg('text',{x:220+189*x,y:181+170*y-8,'text-anchor':'middle','dominant-baseline':'middle'},node);
    const subject=svg('tspan',{},label);
    const verb=svg('tspan',{x:220+189*x,dy:18},label);
    return {node,title,subject,verb,x:pos.cx,y:pos.cy};
  });
  const edges=[];
  vertices.forEach((p,i)=>vertices.slice(i+1).forEach((q,k)=>{
    const j=i+k+1;
    const sx=(p.x+q.x)/2,sy=(p.y+q.y)/2;
    const d='M'+p.x+' '+p.y+' Q'+(sx*.46+220*.54)+' '+(sy*.46+181*.54)+' '+q.x+' '+q.y;
    edges.push({i,j,line:svg('path',{d},one('.pair-lines'))});
  }));
  function weights(a,b) {
    const results=evaluate(a,b);
    [a,b].forEach((value,i)=>{
      axes[i].value=value;
      labels[i].textContent=(value/20).toFixed(2).replace('-','−');
      axes[i].setAttribute('aria-valuetext',String(value/20));
    });
    presets.forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.a)===a&&Number(btn.dataset.b)===b)));
    focusPoint.setAttribute('transform','translate('+(250+218*a/20)+' '+(177-160*b/20)+')');
    model.story.scenes.forEach(({v},i)=>lines[i].classList.toggle('hit',2*a+v*b===0));
    const shared=results.groups.filter(g=>g.names.length>1);
    focusPoint.classList.toggle('hit',shared.length>0);
    let numCollisions=0;
    for(const {i,j,line} of edges){
      const same=results.rows[i].key===results.rows[j].key;
      line.classList.toggle('hit',same);
      if(same){numCollisions++;line.parentNode.append(line);}
    }
    vertices.forEach(({node},i)=>node.classList.toggle('hit',results.rows[i].group.names.length>1));
    one('.pair-map').classList.toggle('colliding',!!numCollisions);
    one('.map-reading strong').textContent=results.groups.length+' distinct directions';
    one('.map-reading span').textContent=(28-numCollisions)+' of 28 pairs separated';
    const caption=one('.pairs-text');
    caption.replaceChildren();
    if(shared.length){
      for(const group of shared){
        const text=document.createElement('span');
        const {scene}=sentence(group.names[0]);
        text.textContent=shared.length===1 ? 'Both sentences with “'+scene.verb+'” coincide.' : scene.label+' × 2';
        caption.append(text);
      }
    } else caption.textContent='Every pair has two different outputs.';
  }
  for(const control of axes)control.addEventListener('input',()=>weights(Number(axes[0].value),Number(axes[1].value)));
  presets.forEach(el=>el.addEventListener('click',()=>weights(Number(el.dataset.a),Number(el.dataset.b))));
  function place(e) {
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse());
    const grid=value=>Math.max(-20,Math.min(20,Math.round(value*20)));
    weights(grid((pt.x-250)/218),grid((177-pt.y)/160));
  }
  // Some browsers ignore touch-action on SVG shapes. Block scrolling only
  // for a one-finger drag that starts on the marker.
  focusPoint.addEventListener('touchstart',e=>{
    if(e.cancelable && e.touches.length===1)e.preventDefault();
  },{passive:false});

  // A tap elsewhere on the grid selects on release, after ruling out a swipe.
  let gesture;
  chart.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const mouse=e.pointerType==='mouse';
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,drag:mouse||focusPoint.contains(e.target)};
    chart.setPointerCapture(e.pointerId);
    if(mouse)place(e);
  });
  chart.addEventListener('pointermove',e=>{
    if(gesture?.id!==e.pointerId)return;
    if(gesture.drag)place(e);
    else if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8)gesture=null;
  });
  chart.addEventListener('pointerup',e=>{
    if(gesture?.id===e.pointerId)place(e);
  });
  chart.addEventListener('lostpointercapture',e=>{
    if(gesture?.id===e.pointerId)gesture=null;
  });
  function renderStory() {
    const {people,scenes,sentences,inputs,count,fraction,neutral}=model.story;
    const details={
      first:people[0], second:people[1], count, fraction, neutral, verb:scenes[0].verb,
      forward:inputs[0].slice(0,-1), reverse:inputs[1].slice(0,-1), action:scenes[0].action
    };
    renderVignette();
    story.setAttribute('aria-label','An interactive example with eight '+details.count+'-word sentences');
    many('[data-story]').forEach(el=>el.textContent=details[el.dataset.story]);
    const examples=many('.examples tbody tr');
    const conditions=many('.map-note tbody tr');
    scenes.forEach(({label,verb,v},i)=>{
      sceneButtons[i].textContent=label;
      lines[i].querySelector('title').textContent=verb;
      const value=String(v).replace('-','−');
      examples[i].cells[0].textContent=inputs[2*i];
      examples[i].cells[1].textContent=inputs[2*i+1];
      examples[i].cells[2].textContent=value;
      conditions[i].cells[0].textContent=verb+' ('+value+')';
    });
    sentences.forEach(({name,subject,scene},i)=>{
      buttons[i].textContent=name;
      vertices[i].title.textContent=name;
      vertices[i].subject.textContent=subject;
      vertices[i].verb.textContent=scene.verb;
    });
    go(step);
    weights(Number(axes[0].value),Number(axes[1].value));
  }
  function revealDetails() {
    const panel=document.getElementById(location.hash.slice(1))?.closest('.worked-example details');
    if(!panel||panel.open)return;
    panel.open=true;
    panel.scrollIntoView({block:'start',behavior:'instant'});
  }
  // Open before scrolling, including when the current fragment is already #pairs.
  one('a[href="#pairs"]').addEventListener('click',()=>{one('#pairs').open=true;});
  window.addEventListener('hashchange',revealDetails);
  document.addEventListener('editionchange',renderStory);
  renderStory();
  revealDetails();
})();
