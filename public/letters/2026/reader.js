'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const library = [...$('#leaves').content.children], total = library.length;
  const stage = $('#stage'), book = $('#book'), toc = $('#index'), back = $('#back'), next = $('#next'), large = $('#large');
  const chapters = [...document.querySelectorAll('[data-goto]')];
  const two = n => (n+'').padStart(2,'0');
  // Keep links sent before the extra leaves in this edition.
  const earlier=['cover','opening','method','costs','example','pension','insurance','team','news','resources','story','contact'];
  const fromURL=()=>{
    const hash=location.hash==='#pay'?'comparison':location.hash.slice(1);
    const key=/^p-\d+$/.test(hash)?earlier[Number(hash.slice(2))-1]:hash;
    if(/^page-\d+$/.test(hash))return Math.max(0,Math.min(total-1,Number(hash.slice(5))-1));
    return Math.max(0,library.findIndex(a=>a.dataset.chapter===key));
  };
  let selected=fromURL(), page=selected, count=1, w=1, h=1, zoom=false, busy=false, frame=0, down=null, rafResize=0;
  let ignoreClick=0, timer;
  // Keep the logical page numbers and deep links independent of the screen layout.
  // Two full-width leaves preserve the editorial pairs (5+6, 9+10, 23+24, etc.).
  const fullWidth = i => ['cover','lens'].includes(library[i]?.dataset.chapter);
  const starts = [], spans = [];
  for (let i=0; i<total;) {
    const size = fullWidth(i) || i+1===total || fullWidth(i+1) ? 1 : 2;
    spans[i]=size;
    for (let j=0;j<size;j++) starts[i+j]=i;
    i+=size;
  }
  const firstOf = i => count===2 ? starts[i] : i;
  const visibleCount = i => count===2 ? spans[i] : 1;
  const panorama = i => count===2 && visibleCount(i)===1;
  const wideCover = $('#wide-cover').href;
  // Decode the nearby plates ahead of the next turn on mobile.
  const artCache=new Map();
  function warm(index){
    for(const chapter of library.slice(index,index+count+2)){
      for(const img of chapter.querySelectorAll('img')){
        const src=count===2 && chapter.dataset.chapter==='cover' ? wideCover : img.src;
        if(artCache.has(src))continue;
        const copy=new Image();
        copy.src=src;
        artCache.set(src,copy);
      }
    }
  }
  const segments=library.map(()=>$('#strip').appendChild(document.createElement('span')));
  function notice(message) {
    clearTimeout(timer); $('#toast').textContent=message;
    timer=setTimeout(()=>$('#toast').textContent='',2100);
  }
  function face(index,right=false,other='') {
    const node=document.createElement('div');
    node.className='face'+(right?' right':'')+' '+other;
    const article=library[index].cloneNode(true);
    if(panorama(index)) {
      node.classList.add('panorama');
      const art=article.querySelector('.coverart');
      if(art) {
        art.src=wideCover;
        art.width=1280;
        art.height=960;
      }
    }
    node.append(article);
    return node;
  }
  function put(index,target=book) {
    const paired=visibleCount(index)===2;
    target.classList.toggle('spread',paired);
    target.replaceChildren(face(index,paired));
    if(paired) target.append(face(index+1));
  }
  // Leave a margin even if a device substitutes a typeface with wider Hebrew glyphs.
  function fit() {
    if(zoom) return;
    for(const a of book.querySelectorAll('article:not(.cover):not(.illustration)')){
      const last=a.querySelector('.when,.basis p,.cert p,.advice .explain p,.opening .credit,.callout p,.contact .firmname,.employers>p:last-of-type,.employees .receipt,.judgment .human p,.quarterly .paths,.story .linkup:nth-last-child(2) p')||a.lastElementChild;
      const floor=a.querySelector('.direct,.landscape,.responsibility,.quarterBand,.footline,.sourceLine,.joint');
      a.style.removeProperty('--correction');
      a.classList.remove('tight','tighter');
      const over=()=>{
        const edge=a.getBoundingClientRect();
        const bottom=floor?floor.getBoundingClientRect().top:edge.bottom;
        return last.getBoundingClientRect().bottom>bottom-10*w/640 || a.scrollWidth > a.clientWidth+2;
      };
      if(over()) a.classList.add('tight');
      if(over()) a.classList.add('tighter');
    }
  }
  function label() {
    const shown=visibleCount(page);
    const last=page+shown===total;
    back.disabled=page===0;
    next.querySelector('span').textContent=last?'חזרה לשער':'העבר דף';
    next.querySelector('svg').style.display=last?'none':'';
    $('#number').innerHTML=two(page+1)+(shown===2?'–'+two(page+2):'')+'<small>/ '+two(total)+'</small>';
    $('#info').textContent=library.slice(page,page+shown).map(n=>n.getAttribute('aria-label')).join(' · ');
    chapters.forEach((el,i)=>{
      const current=i>=page&&i<page+shown;
      if(current) el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current');
      segments[i].className=current?'here':i<page?'seen':'';
    });
  }
  function draw(scroll=true) {
    cancelAnimationFrame(frame);
    page=firstOf(selected);
    busy=false;
    book.classList.remove('turning');
    book.style.removeProperty('overflow');
    book.removeAttribute('aria-busy');
    put(page);fit();label();warm(page);
    if(scroll) stage.scrollTop=0;
  }
  function resize(){
    const height=stage.clientHeight, width=stage.clientWidth;
    if(!height||!width) return;
    count=!zoom && root.clientWidth>=726 && width/height>1.01 ? 2:1;
    const fill=root.classList.contains('immersive');
    const gutter=fill ? (width<500?4:16) : width<500?16:width<760?28:54;
    const vertical=fill ? 18 : height<500?22:height<650?31:44;
    w=Math.min(fill ? 1024:640,Math.floor((width-gutter)/count),Math.floor((height-vertical)/1.5)); h=1.5*w;
    down=null;
    book.style.cssText=zoom?'':'--w:'+w+'px;--ratio:'+(w/640)+';width:'+w*count+'px;height:'+h+'px';
    draw(false);
  }
  function remember(){
    try{history.replaceState(null,'',location.pathname+location.search+(selected?'#'+library[selected].dataset.chapter:''));}catch{}
  }
  function animate(fn,duration) {
    let start=null;
    const run=at=>{
      if(start===null) start=at;
      const t=Math.min((at-start)/duration,1);
      const e=.5-.5*Math.cos(Math.PI*t);
      if(t===1){draw();return;}
      fn(e);
      frame=requestAnimationFrame(run);
    };
    frame=requestAnimationFrame(run);
  }
  function spreadTurn(from,to,forward) {
    const paper=document.createElement('div');
    paper.className='sheet'+(forward?'':' right');
    const front=face(from+(forward?1:0)), rear=face(to+(forward?0:1),false,'reverse');
    paper.append(front,rear);
    book.replaceChildren(face(forward?from:to,true),face(forward?to+1:from+1),paper);
    fit();
    animate(t=>{
      paper.style.transform='rotateY('+(forward?1:-1)*180*t+'deg)';
      paper.style.setProperty('--shade',Math.sin(t*Math.PI));
    },665);
  }
  function oneTurn(from,to,forward){
    // Turn the entire cover as one flat sheet, keeping its title clear of the gutter.
    const surface=i=>{
      if(count===1) return face(i);
      const layer=document.createElement('div');
      layer.className='surface';
      put(i,layer);
      return layer;
    };
    const width=w*count;
    const under=surface(to), before=surface(from);
    book.classList.remove('spread');
    const flap=document.createElement('div'), crease=document.createElement('div');
    flap.className='flap';crease.className='crease';
    book.replaceChildren(under,before,flap,crease);
    book.style.overflow='hidden';
    fit();
    // A moving crease carries the paper reverse across the page, from left to right in Hebrew.
    animate(t=>{
      const tilt=.118*Math.sin(t*Math.PI), mid=forward?t:1-t;
      const a=(mid-tilt)*width,b=(mid+tilt)*width;
      const tail=forward?width:0;
      const front='polygon('+a+'px 0,'+tail+'px 0,'+tail+'px 100%,'+b+'px 100%)';
      const x=2*a-(forward?0:width),y=2*b-(forward?0:width);
      const backClip='polygon('+a+'px 0,'+x+'px 0,'+y+'px 100%,'+b+'px 100%)';
      before.style.clipPath=front;flap.style.clipPath=backClip;
      crease.style.transform='translateX('+(mid*width-41)+'px) rotate('+(-Math.atan2(b-a,h))+'rad) scaleX('+(forward?1:-1)+')';
      crease.style.opacity=Math.min(1,Math.sin(t*Math.PI)*6);
    },560);
  }
  function go(index,turn=true) {
    if(index<0||index>=total||busy) return;
    selected=index;remember();
    const to=firstOf(index), from=page;
    if(!turn||from===to||zoom||matchMedia('(prefers-reduced-motion: reduce)').matches){draw();return;}
    busy=true;book.setAttribute('aria-busy','true');book.classList.add('turning');
    if(visibleCount(from)===2 && visibleCount(to)===2) spreadTurn(from,to,from<to);
    else oneTurn(from,to,from<to);
  }
  const stepNext=()=>go(page+visibleCount(page));
  const advance=()=>page+visibleCount(page)===total ? go(0,false) : stepNext();
  const previous=()=>{if(page>0) go(firstOf(page-1));};
  const root = document.documentElement, screenButton = $('#fullscreen');
  const nativeScreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const canExpand = !!((root.requestFullscreen && document.fullscreenEnabled !== false) ||
                      (root.webkitRequestFullscreen && document.webkitFullscreenEnabled !== false));
  // A link opened from another app has no user activation. Use the available
  // screen at once, then ask for native fullscreen on the first cover click.
  let promptOnCover = canExpand && !nativeScreen() && !root.dataset.fromArchive;
  let expanded = !promptOnCover;
  function setScreen(on) {
    expanded = on;
    root.classList.toggle('immersive', on);
    const label = on ? 'יציאה ממסך מלא' : 'מסך מלא';
    screenButton.title = label;
    screenButton.setAttribute('aria-label', label);
    screenButton.setAttribute('aria-pressed', String(on));
    screenButton.querySelector('span').textContent = label;
    resize();
  }
  function enterScreen() {
    promptOnCover = false;
    setScreen(true);
    if (!canExpand || nativeScreen()) return;
    try {
      const pending = root.requestFullscreen
        ? root.requestFullscreen({navigationUI:'hide'}) : root.webkitRequestFullscreen();
      pending?.catch(() => {}); // Keep the full-viewport layout if the app declines.
    } catch {}
  }
  function leaveScreen() {
    promptOnCover = false;
    if (!nativeScreen()) { setScreen(false); return; }
    try {
      const pending = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      pending?.catch(() => setScreen(nativeScreen()));
    } catch { setScreen(nativeScreen()); }
  }
  for (const name of ['fullscreenchange','webkitfullscreenchange']) {
    document.addEventListener(name, () => {
      promptOnCover = false;
      setScreen(nativeScreen());
    });
  }
  screenButton.onclick = () => expanded ? leaveScreen() : enterScreen();
  function openCover() {
    if (page === 0 && promptOnCover) enterScreen();
    advance();
  }
  back.onclick=previous;next.onclick=openCover;
  $('#toc').onclick=()=>{toc.showModal();toc.scrollTop=0;};
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('click',ev=>{
      const r=dialog.getBoundingClientRect();
      if(ev.target===dialog&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)) dialog.close();
    });
  });
  chapters.forEach((el,i)=>el.onclick=()=>{toc.close();if(busy) draw();go(i,false);book.focus({preventScroll:true});});
  large.onclick=()=>{
    zoom=!zoom;stage.classList.toggle('large',zoom);
    large.setAttribute('aria-pressed',String(zoom));
    large.title=zoom?'חזרה לתצוגת דפדוף':'הגדלת הטקסט';
    large.setAttribute('aria-label',large.title);
    large.querySelector('bdi').textContent=zoom?'א−':'א+';
    stage.scrollTop=0;resize();
  };
  $('#share').onclick=async()=>{
    const url=document.querySelector('link[rel=canonical]').href;
    if(navigator.share) {
      try{await navigator.share({url,title:document.title});return;}
      catch(e){if(e.name==='AbortError')return;}
    }
    try{await navigator.clipboard.writeText(url);notice('הקישור לאיגרת הועתק');}
    catch{const text=$('#copy input');text.value=url;$('#copy').showModal();text.select();}
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape' && expanded && !nativeScreen()) leaveScreen();
    else if(e.key==='ArrowRight'||e.key==='PageDown')stepNext();
    else if(e.key==='ArrowLeft'||e.key==='PageUp') previous();
    else if(e.key==='Home')go(0,false);
    else if(e.key==='End')go(total-1,false);
    else return;
    e.preventDefault();
  });
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||busy||window.visualViewport?.scale>1.01){down=null;return;}
    down={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  stage.addEventListener('pointercancel',()=>down=null);
  stage.addEventListener('pointerup',e=>{
    if(!down||down.id!==e.pointerId)return;
    const x=e.clientX-down.x,y=e.clientY-down.y;down=null;
    if(Math.abs(x)>43&&Math.abs(x)>Math.abs(y)*1.35) {
      ignoreClick=performance.now()+400;
      if(x>0) stepNext();else previous();
    }
  });
  stage.addEventListener('click',e=>{
    if(performance.now()<ignoreClick||busy){e.preventDefault();e.stopPropagation();return;}
    if(e.target.closest('.cover'))openCover();
  },true);
  window.addEventListener('hashchange',()=>{selected=fromURL();draw();});
  const refresh=()=>{cancelAnimationFrame(rafResize);rafResize=requestAnimationFrame(resize);};
  new ResizeObserver(refresh).observe(stage);
  if (expanded) setScreen(true);
  else resize();
  if(root.dataset.fromArchive) book.focus({preventScroll:true});
  if(document.fonts) document.fonts.ready.then(fit);
  window.addEventListener('pageshow',refresh);
})();
