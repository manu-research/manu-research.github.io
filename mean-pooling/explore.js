(() => {
  const {inputs,evaluate,scenes,sentence}=window.PoolingExample;
  const one=selector=>document.querySelector(selector);
  const many=selector=>[...document.querySelectorAll(selector)];
  const signal=10; // 10 twentieths = 1/2
  const controls=one('[data-mini]');

  const actions = ['knitted the scarf', 'made the hot chocolate', 'read the story', 'sang the carol'];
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
    const displayPair = many('.vignette > span');
    let active=false, chosen=inputs[0];
    const globe=new MeanSphere(controls.querySelector('.orbit'),name=>{
      chosen=name;
      const index=scenes.indexOf(sentence(name).scene);
      displayPair.forEach((el,i)=>el.textContent=inputs[2*index+i]);
      one('.feature .vignette+p').textContent='Can a single average tell us who '+actions[index]+'?';
      render(false);
    });
    function render(animate) {
      const state=evaluate(active?signal:0,0);
      toggle.setAttribute('aria-checked',String(active));
      total.textContent='8 sentences · '+state.groups.length+' directions';
      caption.textContent=active ? chosen+' Each sentence has its own point.' :
        'Both '+sentence(chosen).scene.label.toLowerCase()+' sentences share a point.';
      globe.set(state,chosen,animate);
    }
    toggle.addEventListener('click',()=>{active=!active;render(true);});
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
  const copyOne=description.textContent;
  let step=0, selected=inputs[0], current;
  const globe=new MeanSphere(one('.full-globe'),select);
  const sceneOptions=one('.scene-options');
  const buttons=new Map();
  for(const scene of scenes) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=scene.label;
    button.addEventListener('click',()=>{
      const subject=sentence(selected).subject;
      select(inputs.find(n=>sentence(n).scene===scene && sentence(n).subject===subject));
    });
    sceneOptions.append(button);
  }
  for(const name of inputs) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.addEventListener('click',()=>select(name));
    strings.append(button);
    buttons.set(name,button);
  }
  function select(name) {
    selected=name;
    refresh(false);
  }
  const format=x=>x.toFixed(3).replace('-','−');
  function refresh(move=true) {
    current=evaluate(step===0?0:signal,0,step===2?Number(range.value):undefined);
    const chosen=current.rows[inputs.indexOf(selected)];
    chapterButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===step)));
    const pair=sentence(selected).scene;
    if(step===0)description.textContent=copyOne.replace(actions[0],actions[scenes.indexOf(pair)]);
    scenes.forEach((scene,i)=>sceneOptions.children[i].setAttribute('aria-pressed',String(pair===scene)));
    for(const [name,btn] of buttons) {
      btn.hidden=sentence(name).scene!==pair;
      btn.setAttribute('aria-pressed',String(name===selected));
      btn.classList.toggle('matches',name!==selected && chosen.group.names.includes(name));
      btn.setAttribute('aria-label',name+' · '+(current.rows[inputs.indexOf(name)].group.names.length>1?'shared':'unique')+' point');
    }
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
    globe.set(current,selected,move);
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
    advance.querySelector('span').textContent=['Add context','Try rounding','See the theorem'][i];
    story.classList.toggle('final-step',i===2);
    refresh(move);
  }
  chapterButtons.forEach((button,i)=>button.addEventListener('click',()=>go(i)));
  range.addEventListener('input',()=>refresh(true));
  advance.addEventListener('click',()=>{
    if(step===2){
      const section=one('#theorem');
      section.tabIndex=-1; section.focus({preventScroll:true});
      location.hash='theorem';section.scrollIntoView();
    } else go(step+1);
  });
  go(0);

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
  const lines=scenes.map(({v,verb})=>{
    const dx=218*Math.min(1,Math.abs(v)/2);
    const dy=160*2*(dx/218)/v;
    const path=svg('path',{d:'M'+(250-dx)+' '+(177-dy)+'L'+(250+dx)+' '+(177+dy)},one('.loci'));
    svg('title',{},path).textContent=verb;
    return path;
  });
  const vertices=inputs.map((name,i)=>{
    const {scene,subject}=sentence(name);
    const slot=i%2===0 ? i/2 : 7-Math.floor(i/2);
    const angle=(slot+.5)*Math.PI/4-Math.PI/2;
    const x=Math.cos(angle),y=Math.sin(angle);
    const node=svg('g',{},one('.pair-nodes'));
    const pos={cx:220+135*x,cy:181+135*y};
    svg('circle',{...pos,r:11,filter:'url(#flare)',opacity:.65},node);
    svg('circle',{...pos,r:6,stroke:'#082622','stroke-width':2},node);
    svg('title',{},node).textContent=name;
    const label=svg('text',{x:220+189*x,y:181+170*y-8,'text-anchor':'middle','dominant-baseline':'middle'},node);
    label.textContent=subject;
    svg('tspan',{x:220+189*x,dy:18},label).textContent=scene.verb;
    return {node,x:pos.cx,y:pos.cy};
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
    scenes.forEach(({v},i)=>lines[i].classList.toggle('hit',2*a+v*b===0));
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
        text.textContent=shared.length===1 ? 'Both '+sentence(group.names[0]).scene.label.toLowerCase()+' sentences coincide.' : sentence(group.names[0]).scene.label+' × 2';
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
  chart.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    chart.setPointerCapture(e.pointerId); place(e);
  });
  chart.addEventListener('pointermove',e=>{if(chart.hasPointerCapture(e.pointerId))place(e);});
  weights(signal,0);
})();
