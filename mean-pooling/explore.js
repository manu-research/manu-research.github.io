(() => {
  const {inputs,evaluate}=window.PoolingExample;
  const one=selector=>document.querySelector(selector);
  const many=selector=>[...document.querySelectorAll(selector)];
  const signal=10; // 10 twentieths = 1/2
  const controls=one('[data-mini]');

  function contentFor(row) {
    const other=row.group.names.filter(n=>n!==row.name);
    return row.name+(other.length ? ' shares a point with '+list(other)+'.' : ' has a unique point.');
  }
  function list(names) {
    return names.length<2 ? names[0] : names.slice(0,-1).join(', ')+' and '+names.at(-1);
  }
  if(controls) {
    // A directory link is canonical on Pages. Use the explicit file for a local preview.
    if(location.protocol==='file:')many('a[href="mean-pooling/"]').forEach(a=>a.href='mean-pooling/index.html');
    controls.hidden=false;
    const toggle=one('.context-switch');
    const total=one('.mini-total');
    const caption=one('.mini-status');
    let active=false, chosen='AAB';
    const globe=new MeanSphere(controls.querySelector('.orbit'),name=>{
      chosen=name;
      render(false);
    });
    function render(animate) {
      const state=evaluate(active?signal:0,0);
      toggle.setAttribute('aria-checked',String(active));
      total.textContent='8 sequences · '+state.groups.length+' directions';
      caption.textContent='Illustration · '+contentFor(state.rows[inputs.indexOf(chosen)]);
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
  let step=0, selected='AAB', current;
  const globe=new MeanSphere(one('.full-globe'),select);
  for(const name of inputs) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=name;
    button.addEventListener('click',()=>select(name));
    strings.append(button);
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
    for(const btn of strings.children) {
      const name=btn.textContent;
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
      heading.innerHTML='Eight sequences. <br>Four directions.';
      description.textContent=copyOne;
    } else if (i===1) {
      heading.innerHTML='Eight sequences. <br>Eight directions.';
      description.textContent='Let each token carry a signal from its predecessor. Now the same averaging step gives every sequence a distinct direction. Try AAB and ABA.';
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
  const lines=many('.loci path');
  const presets=many('.presets button');
  // One vertex per string and exactly one edge per unordered pair.
  const svg=(tag,attributes,parent)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
    parent.append(node);
    return node;
  };
  const vertices=inputs.map((name,i)=>{
    const angle=(i+.5)*Math.PI/4-Math.PI/2;
    const x=Math.cos(angle),y=Math.sin(angle);
    const node=svg('g',{},one('.pair-nodes'));
    const pos={cx:220+135*x,cy:181+135*y};
    svg('circle',{...pos,r:11,filter:'url(#flare)',opacity:.65},node);
    svg('circle',{...pos,r:6,stroke:'#082622','stroke-width':2},node);
    svg('text',{x:220+178*x,y:181+169*y,'text-anchor':'middle','dominant-baseline':'middle'},node).textContent=name;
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
    [a,a+3*b,2*a+3*b].forEach((v,i)=>lines[i].classList.toggle('hit',v===0));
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
        text.textContent=group.names.join(' = ');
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
