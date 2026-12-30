const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const folder = 'results/';
const sections = [
  ['capabilities','Fully Zero-shot Results with Multi Source','Youtube','Explore real events recorded by three to eight cameras. Drag the camera plot to inspect each path.'],
  ['combinations','Fully Zero-shot Results with Single Source','DAVIS 2016','Explore selected DAVIS 2016 scenes. Switch camera paths to see the same event from different viewpoints.'],
  ['multi','Multi-to-Multi Comparison','ReCamMaster','Watch four synchronized views together or select a target path to compare methods.'],
  ['results','Multi-to-Single Comparison','ReCamMaster / Cam×Time','Compare a single target video generated from three or four synchronized recordings.'],
  ['video','Single-to-Single Comparison','ReCamMaster / Cam×Time','Each method follows the same camera path from a single source video.'],
  ['worldatlas','Long-horizon','WorldAtlas',''],
  ['revisit','Close-loop Revisit','WorldAtlas','Compare each input with the final frame at the same camera pose. The selected WorldAtlas loops are ordered by revisit fidelity.'],
  ['dynamic','Dynamic Novel View Synthesis','DyCheck','Synthesize a moving view from two synchronized videos of a dynamic scene in DyCheck.'],
  ['static','Static Novel View Synthesis','RealEstate10K','Explore a static scene in RealEstate10K along a continuous camera path using three input frames.'],
  ['ablation','Ablation Studies','ReCamMaster / DAVIS','Compare each variant with the full model at the same pose and time. Switch paths to inspect different components.']
];
const methods = {
  recam:'ReCamMaster', tc:'TrajectoryCrafter', gen3c:'Gen3C', neo:'NeoVerse',
  wiw:'World in World', wf:'WorldForge H3', bullet:'BulletTime', stp:'SpaceTimePilot',
  vmem:'VMem', seva:'SEVA', stableworld:'StableWorld', infinite:'Infinite-World',
  lgsr:'w/o LGSR', ecag:'w/o ECAG', edr:'w/o EDR', eam:'w/o EAM', ecmd:'w/o ECMD'
};
const components = {
  lgsr:'Latent Gaussian reconstruction', ecag:'Event cue-guided autoregressive generation',
  edr:'Dual-memory retrieval', eam:'Event-conditioned attention modulation', ecmd:'Event-constrained mode distillation'
};
const colors = ['#00887c','#2462b6','#008bb2','#428755','#cc8700','#00769b','#b95e40','#3e73ae'];
// Motivation is 01. The galleries start at 02 and share their numbers with their tables.
const sectionNo = index => pad(index+2);
const tableFor = id=>id==='dynamic'?'static':id;
const icon = d => '<svg aria-hidden="true" viewBox="0 0 20 20"><path d="'+d+'"/></svg>';
const tableIcon = icon('M2 3h16v14H2zM2 8h16M2 12.5h16M8 8v9');
const expand = icon('M3 8V3h5m4 0h5v5M3 12v5h5m4 0h5v-5');
const arrow = dir => icon(dir<0 ? 'm12 5-5 5 5 5' : 'm8 5 5 5-5 5');
const step = (dir, what) => '<button class="step" data-dir="'+dir+'" aria-label="'+(dir<0?'Previous ':'Next ')+what+'">'+arrow(dir)+'</button>';
const thumb = s => folder+s.replace('.mp4','.jpg');
const pad = n => String(n).padStart(2,'0');
const reel = catalog.reel;
const viewer = $('#viewer');

function scrollTab(el) {
  const list = el.parentNode;
  if (list.scrollWidth > list.clientWidth)
    list.scrollLeft += el.getBoundingClientRect().left-list.getBoundingClientRect().left-(list.clientWidth-el.offsetWidth)/2;
}
const videoAttrs = 'muted playsinline loop disablepictureinpicture disableremoteplayback controlslist="nodownload noremoteplayback"';
const speedButton = '<button class="speed" aria-label="Playback speed">1×</button>';
function bindSpeed(el, videos, initial=1) {
  let rate = initial;
  const button = $('.speed', el);
  function apply() {
    button.textContent = rate+'×';
    button.title = 'Playback speed · '+rate+'×';
    videos().forEach(v=>{ v.defaultPlaybackRate = v.playbackRate = rate; });
  }
  button.onclick = () => { rate = rate===1 ? 2 : rate===2 ? 5 : 1; apply(); };
  apply();
  return apply;
}

function play(v) {
  v.muted = true;
  if (v.paused) v.play().catch(()=>{});
}

function timeline(el, seek) {
  el.innerHTML = speedButton+'<input type="range" aria-label="Playback position" min="0" max="1000" value="0"><output></output>';
  const slider = $('input',el), out = $('output',el);
  slider.oninput = () => seek(+slider.value/1000);
  return (time,duration) => {
    slider.value = Math.round(1000*time/duration);
    slider.style.setProperty('--progress',slider.value/10+'%');
    out.textContent = time.toFixed(1)+' / '+duration.toFixed(1)+' s';
  };
}

function navigation() {
  const links = [['top','Paper & highlights'],['motivation','Motivation'],...sections,
    ['method','Method'],['data','Experiments'],['end','Thank you']];
  $('#links').innerHTML = links.map(([id,label],i) => {
    const number = i ? pad(i) : '◆';
    const link = '<a href="#'+id+'"><span>'+number+'</span><b>'+label+'</b></a>';
    if (!experiments[tableFor(id)]) return link;
    const title = label+' · Table '+experiments[tableFor(id)].table;
    return '<div class="rail-pair">'+link+'<a class="rail-table" href="#data-'+tableFor(id)+'" title="'+title+'" aria-label="'+title+'">'+tableIcon+'</a></div>';
  }).join('');
  const rail = $('.rail'), menu = $('.menu'), nav = $$('#links a');
  const pages = nav.map(a => $(a.hash));
  const setMenu = open => {
    rail.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
  };
  menu.onclick = () => setMenu(!rail.classList.contains('open'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key==='Escape') setMenu(false); });
  function position() {
    document.body.classList.toggle('at-top',scrollY < 70);
    const index = pages.findLastIndex(page => page.getBoundingClientRect().top <= innerHeight*.36);
    const last = scrollY+innerHeight >= document.documentElement.scrollHeight-2;
    nav.forEach((a,i) => a.setAttribute('aria-current',i===(last?nav.length-1:Math.max(0,index))));
  }
  window.addEventListener('scroll',position,{passive:true});
  window.addEventListener('resize',position);
  position();
}

async function linkPDF(file, selector) {
  if (location.protocol==='file:') return;
  let response;
  try {
    response = await fetch(file,{method:'HEAD',cache:'no-store'});
  } catch { return; }
  if (!response.ok || response.headers.get('Content-Length')==='0' ||
      !/^application\/(pdf|octet-stream)\b/i.test(response.headers.get('Content-Type'))) return;
  $$(selector).forEach(el=>{
    if (el.tagName==='A') el.href = file;
    el.hidden = false;
  });
}

function dialogs() {
  linkPDF('Chronos4D.pdf','.pdf-link, [data-popup="paper"], #paper a');
  linkPDF('Chronos4D-Appendix.pdf','.appendix-link');
  $$('[data-popup]').forEach(b => b.onclick = () => {
    const dialog = $('#'+b.dataset.popup);
    if (dialog.id==='paper') {
      const link = $('a',dialog);
      if (!link.hasAttribute('href')) return;
      if (navigator.pdfViewerEnabled===false || innerWidth<760) return link.click();
      $('iframe',dialog).src = link.href;
    }
    dialog.showModal();
  });
  $$('dialog').forEach(d => {
    $('.close',d).onclick = () => d.close();
    d.onclick = e => { if (e.target === d || e.target.closest('a')) d.close(); };
  });
  $('#copy').onclick = async e => {
    const button = e.currentTarget;
    try {
      await navigator.clipboard.writeText($('#bib pre').textContent);
      button.textContent = 'Copied';
    } catch {
      const selection = getSelection();
      selection.selectAllChildren($('#bib pre'));
      button.textContent = document.execCommand('copy') ? 'Copied' : 'Text selected';
    }
    setTimeout(() => button.textContent='Copy BibTeX',1800);
  };
  document.addEventListener('contextmenu',e=>{
    if (e.target.closest('video, .media, .recording-grid, #viewer')) e.preventDefault();
  });
  $('#paper').addEventListener('close',()=>{
    $('#paper iframe').removeAttribute('src');
  });
  document.addEventListener('click',e=>{
    const button = e.target.closest('.expand');
    if (!button) return;
    const node = $('video, img',button.parentNode);
    const big = node.cloneNode();
    $('div',viewer).replaceChildren(big);
    $('.speed',viewer).hidden = big.tagName!=='VIDEO';
    viewer.showModal();
    if (big.tagName==='VIDEO') {
      const limit = +node.dataset.limit;
      big.currentTime = node.currentTime;
      if (limit) big.ontimeupdate = () => { if (big.currentTime>=limit) big.currentTime=0; };
      bindSpeed(viewer,()=>[big],node.defaultPlaybackRate);
      play(big);
    }
    viewer.onclose = () => big.remove();
  });

  const recordings = $('#recordings');
  const inputs = {
    concert:['Concert', [1,2,8].map(i=>['C'+i,'multiview/Music-2-in'+i+'.mp4'])],
    square:['Square', [1,2,3].map(i=>['C'+i,'recam/2342-in'+i+'.mp4'])],
    fjord:['Fjord', [['Input image','atlas/01_481-in.jpg'],['Chronos4D · 30 s loop','atlas/01_481-ours.mp4']]]
  };
  const grid = $('.recording-grid',recordings);
  $$('[data-input]').forEach(b=>b.onclick=()=>{
    const [scene,files] = inputs[b.dataset.input];
    $('#recording-title').textContent = scene+' · '+(files.length===3?'Synchronized inputs':'Single-image input');
    grid.innerHTML = files.map(([label,file])=>'<figure><figcaption>'+label+'</figcaption>'+mediaTile(file,label)+'</figure>').join('');
    const videos = $$('video',grid);
    videos.forEach(v=>v.src=folder+v.dataset.file);
    recordings.showModal();
    bindSpeed(recordings,()=>videos);
    videos.forEach(play);
  });
  recordings.onclose = () => grid.replaceChildren();
}

function highlights() {
  const el = $('.feature'), video = $('video',el);
  const picker = $('.scene-now'), menu = $('#scene-menu');
  const rate = bindSpeed(el,()=>[video]);
  let visible = true;
  const setMenu = open => {
    menu.hidden = !open;
    picker.setAttribute('aria-expanded',open);
  };
  picker.onclick = () => setMenu(menu.hidden);
  document.addEventListener('click', e => { if (!picker.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key==='Escape') setMenu(false); });
  $('.strip').innerHTML = reel.map((s,i) => '<button data-scene="'+i+'" title="'+s.name+'"><img alt="'+s.name+'" src="'+thumb(s.src)+'"></button>').join('');
  menu.innerHTML = reel.map((s,i) => '<button data-scene="'+i+'"><img alt="" src="'+thumb(s.src)+'">'+s.name+'</button>').join('');
  $('.media',el).insertAdjacentHTML('beforeend','<button class="expand" aria-label="Enlarge video">'+expand+'</button><input type="range" min="0" max="1000" value="0" aria-label="Seek highlight">');
  const slider = $('input',el);
  slider.oninput = () => { if (video.duration) video.currentTime = slider.value/1000*video.duration; };
  video.ontimeupdate = () => {
    slider.value = video.duration ? 1000*video.currentTime/video.duration : 0;
    slider.style.setProperty('--progress',slider.value/10+'%');
  };
  function sync() {
    if (visible && !document.hidden) play(video);
    else video.pause();
  }
  function select(index) {
    const shot = reel[index];
    $('.dots').innerHTML = reel.map((_,i)=>'<i class="'+(i===index?'on':'')+'"></i>').join('');
    $('small',picker).textContent = 'Scene '+(index+1)+' of '+reel.length;
    $('b',picker).textContent = shot.name;
    $$('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.scene===index));
    video.poster = thumb(shot.src);
    video.src = folder + shot.src;
    rate();
    video.setAttribute('aria-label',shot.name);
    setMenu(false);
    sync();
  }
  $$('[data-scene]').forEach(b=>b.onclick=()=>select(+b.dataset.scene));
  $('.replay',el).onclick = () => { video.currentTime=0; sync(); };
  select(0);
  new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; sync(); }).observe(el);
  document.addEventListener('visibilitychange',sync);
}

function mediaTile(file,label,badge='') {
  const element = file.endsWith('.jpg')
    ? '<img src="'+folder+file+'" alt="'+label+'">'
    : '<video '+videoAttrs+' preload="auto" aria-label="'+label+'" data-file="'+file+'"></video>';
  return '<div class="media">'+element+(badge?'<small>'+badge+'</small>':'')+'<button class="expand" aria-label="Enlarge '+label+'">'+expand+'</button></div>';
}

// A replacement lineup.js starts a new set of browser-local edits.
const oldKey = 'Chronos4D.scenes.'+JSON.stringify(lineup);
const storageKey = oldKey+'.v4';
let edits = {};
try {
  const saved = localStorage.getItem(storageKey);
  edits = JSON.parse(saved ?? localStorage.getItem(oldKey)) || {};
  if (!saved) {
    // Keep earlier ordering and deletions, while making newly published scenes visible.
    for (const id of ['results','video','multi','worldatlas','ablation']) {
      if (!edits[id]) continue;
      const added = id==='worldatlas' ? ['63','15','14','64','28'] :
        catalog.groups[id].slice(id==='ablation'?1:5).map(s=>s.id);
      edits[id] = [...new Set([...edits[id], ...added])];
    }
  }
} catch {}
function exportLineup() {
  const source = 'const lineup = '+JSON.stringify({...lineup,...edits},null,2)+';\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  a.download = 'lineup.js';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

function sortable(list, move) {
  list.onkeydown = e => {
    if (!e.target.matches('.grip')) return;
    const delta = {ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];
    if (!delta) return;
    e.preventDefault();
    const i = +e.target.parentNode.dataset.row;
    if (list.children[i+delta]) {
      move(i,i+delta);
      $('.grip',list.children[i+delta]).focus();
    }
  };
  list.onpointerdown = e => {
    const row = e.target.closest('.scene-row');
    if (!row || !e.isPrimary || e.button || e.target.closest('.remove')) return;
    if (e.pointerType==='touch' && !e.target.closest('.grip')) return;
    const box = row.getBoundingClientRect();
    const horizontal = getComputedStyle(list).flexDirection==='row';
    const axis = horizontal?'clientX':'clientY', start = horizontal?'left':'top';
    const size = horizontal?'width':'height';
    let ghost, frame, pointer;
    function place(ev) {
      const items=[...list.children];
      const target = items.find(el => {
        const rect = el.getBoundingClientRect();
        return ev[axis]<rect[start]+rect[size];
      }) || items.at(-1);
      if (target!==row) list.insertBefore(row,items.indexOf(target)>items.indexOf(row)?target.nextSibling:target);
    }
    function follow() {
      const bounds = list.getBoundingClientRect();
      const pos = pointer[axis]-bounds[start];
      const edge = Math.min(38,bounds[size]/4);
      list[horizontal?'scrollLeft':'scrollTop'] += pos<edge?-7:pos>bounds[size]-edge?7:0;
      place(pointer);
      ghost.style.transform = 'translate('+(pointer.clientX-e.clientX)+'px,'+(pointer.clientY-e.clientY)+'px)';
      frame = requestAnimationFrame(follow);
    }
    function drag(ev) {
      if (ev.pointerId!==e.pointerId) return;
      pointer=ev;
      if (ghost || Math.abs(ev[axis]-e[axis])<5) return;
      list.setPointerCapture(e.pointerId);
      ghost=row.cloneNode(true);
      ghost.classList.add('dragging');
      ghost.inert=true;
      Object.assign(ghost.style,{top:box.top+'px',left:box.left+'px',width:box.width+'px'});
      document.body.append(ghost);
      row.classList.add('moving');
      follow();
    }
    function finish(ev) {
      if (ev.pointerId!==e.pointerId) return;
      window.removeEventListener('pointermove',drag);
      window.removeEventListener('pointerup',finish);
      window.removeEventListener('pointercancel',finish);
      if (!ghost) return;
      cancelAnimationFrame(frame);
      ghost.remove();
      if (ev.type==='pointerup') place(ev);
      const from=+row.dataset.row;
      move(from,ev.type==='pointercancel'?from:[...list.children].indexOf(row));
    }
    window.addEventListener('pointermove',drag);
    window.addEventListener('pointerup',finish);
    window.addEventListener('pointercancel',finish);
  };
}

function gallery([id,title,label,description],index) {
  const original = catalog.groups[id];
  const ids = edits[id] || lineup[id];
  // Older WorldAtlas lists used a shared ID for two different source images.
  const scenes = ids ? ids.flatMap(key=>original.filter(s=>s.id===key || (id==='worldatlas' && s.id.startsWith(key+'_')))) : original.slice();
  const capability = index<2;
  const num = sectionNo(index);
  const section = document.createElement('section');
  section.id = id;
  section.className = 'gallery'+(index===1?'':' band');
  const compareNav = sections.slice(2).map(([anchor,name],j)=>
    '<a href="#'+anchor+'" title="'+name+'" aria-label="'+name+'" style="--color:'+colors[j]+'" aria-current="'+(anchor===id)+'"><i></i><b>'+sectionNo(j+2)+'</b><span>'+name+'</span></a>').join('');
  const prev = sections[index===2?sections.length-1:index-1], next = sections[index===sections.length-1?2:index+1];
  const switcher = capability ? step(-1,'path')+'<div class="tabs"></div>'+step(1,'path') :
    '<a class="step" aria-label="Previous comparison" href="#'+prev[0]+'">'+arrow(-1)+'</a><div class="tabs">'+compareNav+'</div><a class="step" aria-label="Next comparison" href="#'+next[0]+'">'+arrow(1)+'</a>';
  const tableLink = capability ? '' : '<a class="results-link" href="#data-'+tableFor(id)+'">'+tableIcon+'Quantitative results ↓</a>';
  section.innerHTML = `
    <div class="shell heading"><span>${num}</span><h2>${title}</h2>${description?'<p>'+description+tableLink+'</p>':''}</div>
    <div class="switcher" aria-label="${capability?'Camera paths':'Comparison sections'}">${switcher}</div>
    <div class="deck">
      <div class="card">
        <aside>
          <h3><i style="--color:${colors[capability?index:index-2]}"></i><span>${num}</span> ${label}</h3>
          <div class="side-info"><span></span> · ${capability?'Select an event':title}</div>
          <div class="scenes" aria-label="Scenes"></div>
          <div class="list-tools" hidden>
            <button class="restore" title="Restore all scenes in the original order">Reset</button>
            <button class="export" title="Replace lineup.js in the website folder to share all scene lists">Export lists</button>
          </div>
        </aside>
        <p class="no-scenes" hidden>All scenes are hidden. Select Reset to restore them.</p>
        <div class="stage">
          <div class="scene-title">
            <span class="camera">${icon('M3 5h10v10H3zM13 9l4-3v8l-4-3')}</span>
            <h4 aria-live="polite"></h4>
            <div class="counter">${step(-1,'scene')}<b></b>${step(1,'scene')}</div>
          </div>
          <div class="route-options"></div>
          <div class="filters"></div>
          <div class="tiles"></div>
          <div class="bar"></div>
        </div>
      </div>
      ${step(-1,'example')}${step(1,'example')}
    </div>${description?'':tableLink}`;
  $('#examples').append(section);
  if (experiments[id]) quantitativeResults(id, id==='static'?'09 + 10':num, id==='static'?'Novel View Synthesis':title);
  if (id==='results') quantitativeResults('count',num,'Source Count');
  const list = $('.scenes',section), stage = $('.stage',section);
  const grid = $('.tiles',stage), bar = $('.bar',stage), filters = $('.filters',stage);
  const tabs = $(capability?'.tabs':'.route-options',section);
  if (!capability) {
    const current = $('.tabs [aria-current=true]',section);
    new ResizeObserver(()=>scrollTab(current)).observe(current.parentElement);
  }
  let sceneIndex = 0, routeIndex = 0, overview = id==='multi';
  let visible = false, videos = [], master, frame, paint, progress = 0;
  const enabled = new Set(id==='ablation' ? Object.keys(components) :
    Object.keys(original[0].routes[0].methods).slice(0,id==='dynamic'||id==='worldatlas'?4:3));
  function selection() {
    $('.counter b',stage).textContent = sceneIndex+1+' / '+scenes.length;
    $$('[data-index]',list).forEach((b,i)=>b.setAttribute('aria-pressed',i===sceneIndex));
  }
  function drawList() {
    $('.side-info span',section).textContent = scenes.length+(scenes.length===1?' scene':' scenes');
    list.innerHTML = scenes.map((s,i)=>{
      const tag = id==='capabilities' ? s.routes[0].inputs.length+' cameras' :
        id==='combinations' ? s.routes.length+' paths' :
        id==='worldatlas' ? s.routes.map(r=>r.name).join(' / ') :
        id==='revisit' ? s.routes[0].duration+' s · '+s.score.toFixed(4) :
        s.id.startsWith('scene') ? 'Scene '+s.id.slice(5) : s.id.startsWith('train_') ? 'Cam×Time '+s.id.slice(6) :
        id==='static'?s.id.slice(0,8):id==='ablation'?'DAVIS 2016':label;
      return '<div class="scene-row" data-row="'+i+'">'+
        '<button class="grip" aria-label="Move '+s.name+'" title="Drag or use arrow keys to reorder"></button>'+
        '<button data-index="'+i+'"><img draggable="false" loading="lazy" src="'+thumb(s.routes[0].output)+'" alt=""><span><small>'+tag+'</small>'+s.name+'</span></button>'+
        '<button class="remove" aria-label="Hide '+s.name+'" title="Hide this scene">×</button></div>';
    }).join('');
    $('.list-tools',section).hidden = !edits[id] && !lineup[id];
    list.hidden = stage.hidden = !scenes.length;
    $('.no-scenes',section).hidden = !!scenes.length;
    $$('.deck>.step',section).forEach(b=>b.hidden=scenes.length<2);
    if (capability) $('.switcher',section).hidden=!scenes.length || id==='capabilities';
  }
  function save(current) {
    if (!lineup[id] && scenes.length===original.length && scenes.every((s,i)=>s===original[i])) delete edits[id];
    else edits[id]=scenes.map(s=>s.id);
    try { localStorage.setItem(storageKey,JSON.stringify(edits)); } catch {}
    drawList();
    const i=scenes.indexOf(current);
    if (i<0) change(Math.min(sceneIndex,scenes.length-1));
    else { sceneIndex=i; selection(); }
  }
  sortable(list,(from,to)=>{
    const current=scenes[sceneIndex];
    scenes.splice(to,0,scenes.splice(from,1)[0]);
    save(current);
  });
  $('.restore',section).onclick=()=>{
    scenes.splice(0,scenes.length,...original);
    sceneIndex=0;
    save(null);
  };
  $('.export',section).onclick=exportLineup;
  const controls = timeline(bar,seek);
  const rate = bindSpeed(bar,()=>videos);
  function duration() { return scenes[sceneIndex].routes[routeIndex].duration || 5.4; }
  function update(time) {
    progress = time/duration();
    controls(time,duration());
    paint(progress);
  }
  function seek(ratio) {
    const time = Math.min(duration()-.001,ratio*duration());
    videos.forEach(v=>{ if(v.hasAttribute('src')) v.currentTime=time; });
    update(time);
  }
  function tick() {
    const time = master.currentTime;
    if (master.ended || time>=duration()) {
      seek(0);
      sync();
      return;
    }
    // A seek decodes from the preceding keyframe. Keep the group together during
    // buffering instead of repeatedly seeking the slower decoders at high speed.
    if (videos.some(v=>v.readyState<3 || v.seeking)) {
      sync();
      return;
    }
    if (videos.some(v=>Math.abs(v.currentTime-time)>.15*master.playbackRate)) {
      seek(time/duration());
      sync();
      return;
    }
    // Gently correct clock drift without interrupting decoding.
    for (const v of videos) {
      if (v===master) continue;
      const drift = time-v.currentTime;
      const speed = master.playbackRate;
      if (Math.abs(drift)>.1) v.playbackRate = speed*(1+.05*Math.sign(drift));
      else if (Math.abs(drift)<.045) v.playbackRate = speed;
    }
    update(time);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!scenes.length) return;
    videos.forEach(v => {
      if (visible && !v.hasAttribute('src')) {
        v.src = folder+v.dataset.file;
        v.currentTime=progress*duration();
      }
    });
    rate();
    const active = visible && !document.hidden && videos.every(v=>v.readyState>=3 && !v.seeking);
    videos.forEach(v=>active ? play(v) : v.pause());
    if (active) frame=requestAnimationFrame(tick);
  }
  function unload() {
    cancelAnimationFrame(frame);
    videos.forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  }
  function render() {
    unload();
    if (!scenes.length) {
      videos=[];
      grid.replaceChildren();
      return;
    }
    const scene = scenes[sceneIndex], routes = scene.routes, route = routes[routeIndex];
    const all = Object.keys(route.methods);
    const on = all.filter(k=>enabled.has(k));
    const count = route.inputs.length;
    const stills = route.inputs[0].endsWith('.jpg');
    const inputLabel = stills ? (count===1?'Input image':'Input frames') : count===1?'Input video':'Input videos';
    const selected = overview ? 'All four outputs' : route.path ?
      route.path+' · '+route.name.replace(' ', ' ') : route.name;
    $('h4',stage).textContent = scene.name+' · '+selected;
    selection();
    const tab = (name,i) => '<button data-route="'+i+'" aria-pressed="'+(overview?i===-1:i===routeIndex)+'" style="--color:'+colors[(i+7)%7]+'"><i></i>'+(capability?'<b>'+num+'.'+(i+1)+'</b>':'')+'<span>'+name+'</span></button>';
    tabs.replaceChildren();
    if (routes.length>1 || id==='worldatlas') {
      tabs.innerHTML = (id==='multi'?tab('All outputs',-1):'')+routes.map((a,i)=>tab(a.name,i)).join('');
      scrollTab($('[aria-pressed=true]',tabs));
    }
    filters.innerHTML = !all.length || overview ? '' :
      '<span>Compare with</span>'+all.map(k=>'<button data-key="'+k+'" title="'+(components[k] || methods[k])+'" aria-pressed="'+enabled.has(k)+'">'+methods[k]+'</button>').join('');
    if (id==='ablation') {
      const note = document.createElement('div');
      note.className = 'component-key';
      note.textContent = all.map(k=>k.toUpperCase()+' · '+components[k]).join('  /  ');
      filters.append(note);
    }
    const sourceNote = route.selected && count>1 && !overview ? ' · Single-view V'+route.selected : '';
    const input = '<figure class="input"><figcaption>'+inputLabel+sourceNote+'</figcaption><div class="sources n'+count+'">'+route.inputs.map((file,i)=>
      mediaTile(file,inputLabel+' '+(i+1),count>1&&!stills?'V'+(i+1):'')).join('')+'</div></figure>';
    const control = '<figure class="trajectory"><figcaption>Camera path</figcaption><div class="plot"><canvas tabindex="0" aria-label="3D camera paths. Drag or use arrow keys to rotate. Scroll to zoom." title="Drag to rotate · Scroll to zoom"></canvas><div class="legend"><span>Input</span><span>Target</span></div><button class="reset" aria-label="Reset camera view" title="Reset view">'+icon('M5 6a6.5 6.5 0 1 1-1.4 6M5 2v4h4')+'</button></div></figure>';
    function result(file,text,ours) {
      return '<figure class="'+(ours?'ours':'baseline')+'"><figcaption>'+text+'</figcaption>'+mediaTile(file,text)+'</figure>';
    }
    grid.className='tiles '+(capability?'ability':id==='dynamic'?'portrait':'compare')+(overview?' overview':'');
    const ours = result(route.output,'Chronos4D · '+(id==='ablation'?'Full model':'Ours'),true);
    const more = on.map(k=>result(route.methods[k],methods[k],false)).join('');
    grid.innerHTML = input+control+(overview?routes.map(r=>result(r.output,'Chronos4D · '+r.name,true)).join(''):ours+more);
    if (id==='revisit') {
      grid.className='tiles return-grid';
      grid.innerHTML = input+result(route.last,'Return · '+route.name,false)+control+ours;
      filters.innerHTML='<span>Revisit fidelity</span><strong>'+scene.score.toFixed(4)+'</strong>';
    }
    if (grid.classList.contains('compare')) {
      // Balance full rows as methods are toggled. The first three tiles are always present.
      const layout = {3:[3],4:[2,2],5:[3,2],6:[3,3],7:[3,4],8:[4,4],9:[3,3,3],10:[3,4,3],11:[3,4,4]};
      let i=0;
      for (const columns of layout[grid.childElementCount]) {
        for (let j=0;j<columns;j++) grid.children[i++].style.setProperty('--span',12/columns);
      }
    }
    if (overview) {
      $$('.ours',grid).forEach((fig,i)=>{
        $('figcaption',fig).innerHTML='<button data-target="'+i+'" aria-pressed="'+(routeIndex===i)+'">Chronos4D · T'+(i+1)+'</button>';
      });
    }
    paint=drawTrajectory($('canvas',grid),route.tracks);
    videos=$$('video',grid);
    master=$('.ours video',grid);
    videos.forEach(v=>{ v.oncanplay = v.onseeked = sync; });
    if (route.duration===20) videos.forEach(v=>v.dataset.limit=20);
    update(progress*duration());
    sync();
  }
  function change(i) {
    sceneIndex=scenes.length?(i+scenes.length)%scenes.length:0;
    routeIndex=0; progress=0;
    render();
    if (!scenes.length) return;
    const b=list.children[sceneIndex];
    if (list.scrollWidth>list.clientWidth) scrollTab(b);
    else if (b.offsetTop<list.scrollTop || b.offsetTop+b.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=b.offsetTop-(list.clientHeight-b.offsetHeight)/2;
    if (!reduceMotion) stage.animate([{transform:'translateX(10px)',opacity:.5},{}],{duration:260});
  }
  function route(i) {
    const n = scenes[sceneIndex].routes.length;
    routeIndex=(i+n)%n;
    progress=0;
    render();
  }
  section.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b) return;
    const d=b.dataset;
    if (b.matches('.remove')) {
      const current=scenes[sceneIndex];
      scenes.splice(+b.parentNode.dataset.row,1);
      save(current);
    }
    if ('index' in d) change(+d.index);
    if ('dir' in d) {
      if (b.closest('.switcher')) route(routeIndex+(+d.dir));
      else change(sceneIndex+(+d.dir));
    }
    if ('route' in d) {
      overview=+d.route===-1;
      route(Math.max(0,+d.route));
    }
    if ('target' in d) {
      routeIndex=+d.target;
      paint=drawTrajectory($('canvas',grid),scenes[sceneIndex].routes[routeIndex].tracks);
      paint(progress);
      $$('[data-target]',grid).forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
    }
    if ('key' in d) {
      if (enabled.has(d.key)) enabled.delete(d.key); else enabled.add(d.key);
      render();
      $('[data-key="'+d.key+'"]',filters).focus({preventScroll:true});
    }
  });
  let start;
  stage.addEventListener('touchstart',e=>{
    start=e.target.closest('button, input, canvas, .filters, .route-options')?null:e.touches[0];
  },{passive:true});
  stage.addEventListener('touchend',e=>{
    if (!start) return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    if (Math.abs(dx)>60 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)) change(sceneIndex-Math.sign(dx));
  },{passive:true});
  drawList();
  render();
  new ResizeObserver(()=>{ if (scenes.length) paint(progress); }).observe(grid);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible) sync(); else unload();
  }).observe(stage);
  document.addEventListener('visibilitychange',sync);
}
function quantitativeResults(id, num, short) {
  const {table,title,label,summary,note,groups,rows} = experiments[id];
  const back = id==='count' ? 'results' : id;
  const headers = groups.map(([group,labels]) =>
    '<th scope="colgroup" colspan="'+labels.split(' ').length+'">'+group+'</th>').join('');
  const metrics = groups.flatMap(([,labels])=>labels.split(' ').map((name,i) =>
    '<th scope="col" class="'+(i?'':'divider')+'">'+name.replace(/(↑|↓|s$)/,' $1')+'</th>')).join('');
  const dividers = groups.flatMap(([,labels])=>labels.split(' ').map((_,i)=>i===0));
  const body = rows.map(([method,scores,ranks])=>{
    const cells = scores.split(' ').map((value,j)=>{
      const rank = ['','best','second'][ranks[j]];
      const hint = rank ? ' aria-label="'+value+', '+rank+' in column"' : '';
      return '<td class="'+(dividers[j]?'divider ':'')+rank+'"'+hint+'>'+value+'</td>';
    }).join('');
    return '<tr><th scope="row">'+method+'</th>'+cells+'</tr>';
  }).join('');
  $('#examples').insertAdjacentHTML('beforeend', `
    <section class="quantitative" id="data-${id}" aria-labelledby="title-${id}">
      <div class="shell">
        <div class="heading">
          <span>${num} <i>/</i> Table ${table}</span><h2 id="title-${id}">${title}</h2>
          <p>${summary}</p>
        </div>
        <div class="score-sheet">
          <div class="score-heading">
            <h3>${label}</h3>
            <div class="score-key"><strong>Best</strong><u>Second best</u><span>↑ Higher is better</span><span>↓ Lower is better</span></div>
          </div>
          <div class="score-scroll" tabindex="0" role="region" aria-label="${label} results">
            <table aria-label="Table ${table}. ${label}">
              <thead>
                <tr><th scope="col" rowspan="2">${id==='ablation'?'Variant':'Method'}</th>${headers}</tr>
                <tr>${metrics}</tr>
              </thead>
              <tbody>${body}</tbody>
            </table>
          </div>
          <div class="score-note"><p>${note}</p><a href="#${back}">↑ Back to videos</a></div>
        </div>
      </div>
    </section>`);
  $('.experiment-index').insertAdjacentHTML('beforeend', `
    <a href="#data-${id}"><span>${num}</span><strong>${short}</strong><span>${summary}</span><b>Table ${table} ↗</b></a>`);
}

sections.forEach(gallery);
navigation();
dialogs();
highlights();

for (const figure of $$('.paper-figure')) {
  const view = $('.figure-view',figure), zoom = $('.zoom-toggle',figure);
  zoom.onclick = view.onclick = () => {
    const large=view.classList.toggle('zoom');
    zoom.textContent=large?'Zoom out':'Zoom in';
  };
}
