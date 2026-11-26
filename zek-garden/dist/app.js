const dialog=document.querySelector('#sheet'),content=document.querySelector('#sheet-content'),label=document.querySelector('#sheet-label');let projects=[],art=[],offset=0,artIndex=0,returnFocus=null;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Promise.all([fetch('project-data.json').then(r=>r.json()),fetch('art-data.json').then(r=>r.json())]).then(([p,a])=>{projects=p;art=a;const route=location.hash.slice(1);if(['projects','art','drawing','research','about','resume','contact'].includes(route))open(route)}).catch(()=>{});
function toast(s){const t=document.querySelector('#toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',3000)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)open(b.dataset.open)});document.querySelector('#close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>returnFocus?.focus());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
const navigationHistory=[];
function back(){
 const visibleWindow=content.querySelector('.explorer:not([hidden])');
 if(visibleWindow){visibleWindow.querySelector('#window-back').click();return}
 const previous=navigationHistory.pop();
 if(!previous){dialog.close();return}
 content.replaceChildren(...previous.nodes);
 label.textContent=previous.title;
 dialog.scrollTop=previous.scroll;
 previous.focus?.focus();
}
document.querySelector('#navigate-back').onclick=back;
dialog.addEventListener('close',()=>navigationHistory.length=0);
function open(page){
 if(page==='drawing'){open('projects');content.querySelector('[data-paint]').click();return}
 if(dialog.open)navigationHistory.push({nodes:[...content.childNodes],title:label.textContent,scroll:dialog.scrollTop,focus:document.activeElement});
 if(!dialog.open){returnFocus=document.activeElement;dialog.showModal()}content.className='';const names={about:'The journal / About Zek',projects:'The laptop / Zek’s workspace',art:'The art book / Works I’m looking at',research:'The papers / Research & experiments',drawing:'The sketchbook / Make something',contact:'Keep in touch',guide:'A little guide',resume:'Résumé / Education & interests'};label.textContent=names[page]||'Zek’s garden';({about,projects:desktop,art:artBook,research,drawing,contact,guide,resume}[page]||about)();dialog.scrollTop=0}
// Cylindrical arc-length mapping, as described in Microsoft's Project Austin.
function curl(leaf, departing, direction) {
 const width = leaf.clientWidth, height = leaf.clientHeight;
 if (!width || !height) return;
 departing.querySelector('.turning-sheet')?.remove();
 const stage = document.createElement('div');
 stage.className = 'turning-sheet';
 stage.inert = true;
 stage.setAttribute('aria-hidden', 'true');
 leaf.append(stage);

 // Slice perpendicular to the curl axis so the bottom corner lifts first.
 const nx = direction * .9781476, ny = .2079117;
 const origin = direction > 0 ? 0 : -width * Math.abs(nx);
 const span = Math.abs(nx) * width + ny * height;
 const count = 32, step = span / count, radius = Math.min(width * .15, 96);
 const pieces = [];
 for (let i = 0; i < count; i++) {
  const low = origin + i * step, high = low + step + .45;
  const piece = document.createElement('div');
  piece.className = 'curl-panel';
  const x = (distance, y) => (distance - ny * y) / nx + 'px';
  const mask = 'polygon('+x(low,0)+' 0,'+x(high,0)+' 0,'+x(high,height)+' 100%,'+x(low,height)+' 100%)';
  const front = departing.cloneNode(true);
  front.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  const reverse = document.createElement('div');
  reverse.className = 'paper-reverse';
  front.style.clipPath = reverse.style.clipPath = mask;
  piece.append(front, reverse);
  stage.append(piece);
  pieces.push(piece);
 }

 // The flat, curved, and overturned portions meet with matching tangents.
 function sample(distance, axis) {
  const arc = Math.max(0, distance - axis);
  if (!arc) return [distance, 0];
  const angle = Math.min(Math.PI, arc / radius);
  return [axis + radius * Math.sin(angle) - Math.max(0, arc - Math.PI * radius),
          radius * (1 - Math.cos(angle))];
 }
 const start = performance.now();
 function frame(now) {
  if (!stage.isConnected) return;
  const t = Math.min(1, (now - start) / 1650);
  const smooth = t*t*(3-2*t);
  const axis = origin + span - smooth*(span + Math.PI*radius + ny*height);
  for (let i=0;i<count;i++) {
   const low=origin+i*step;
   const [u,z]=sample(low,axis), [v,h]=sample(low+step,axis);
   const stretch=(v-u)/step-1, slope=(h-z)/step;
   const shift=u-low-stretch*low;
   const m=[1+stretch*nx*nx,stretch*nx*ny,slope*nx,0,
            stretch*nx*ny,1+stretch*ny*ny,slope*ny,0,
            -slope*nx,-slope*ny,1+stretch,0,
            nx*shift,ny*shift,z-slope*low,1];
   pieces[i].style.transform='matrix3d('+m.join(',')+')';
   pieces[i].style.setProperty('--shade', String(1-.18*Math.abs(slope)));
  }
  if(t<1)requestAnimationFrame(frame);else stage.remove();
 }
 frame(start);
}
function reader(pages,kind){
 let index=0,startX;
 function show(direction=0){
  const departing=content.querySelector('.leaf')?.cloneNode(true);
  content.innerHTML='<article class="reader '+kind+'"><div class="leaf">'+pages[index]+'</div><div class="book-nav"><button id="prior">Previous</button><output aria-live="polite">Page '+(index+1)+' of '+pages.length+'</output><button id="later">Next</button></div></article>';
  const leaf=content.querySelector('.leaf');
  if(direction && departing && !matchMedia('(prefers-reduced-motion: reduce)').matches)curl(leaf,departing,direction);
  for(const [id,step] of [['prior',-1],['later',1]]){
   const btn=content.querySelector('#'+id);btn.disabled=index+step<0||index+step>=pages.length;
   btn.onclick=()=>{index+=step;show(step);content.querySelector('#'+(index===0?'later':index===pages.length-1?'prior':id)).focus()};
  }
  leaf.ontouchstart=e=>startX=e.changedTouches[0].clientX;
  leaf.ontouchend=e=>{const delta=e.changedTouches[0].clientX-startX;if(Math.abs(delta)>65)content.querySelector(delta<0?'#later':'#prior').click()};
 }show();
}
dialog.addEventListener('keydown',e=>{if(content.querySelector('.reader')&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();content.querySelector(e.key==='ArrowRight'?'#later':'#prior').click()}});
function about(){reader([
 '<h2>My journal</h2><p>I’m Zek. I study computer science at Texas State and minor in applied mathematics. I expect to graduate in 2028.</p>',
 '<h2>What I study</h2><p>I’m interested in how a model learns. In one project I explored how changing the size of a gradient step affects a neural network.</p><button data-open="research">Read the experiments</button>',
 '<h2>Outside the code</h2><p>I love flowers and paintings. My art book collects works by artists I return to.</p><button data-open="art">Browse the art book</button><button data-open="resume">Education and profile</button>'],'journal-book')}
const optionSets = {
 theme: ['Light','Dark'], background: ['Bloom','Meadow','Midnight'],
 alignment: ['Center','Left'], clock: ['12-hour','24-hour']
};
const preferences = Object.fromEntries(Object.entries(optionSets).map(([name, values]) => [name, values[0]]));
try {
 const saved = JSON.parse(localStorage.getItem('zek.desktop') || '{}');
 for(const [name,values] of Object.entries(optionSets)) if(values.includes(saved[name])) preferences[name]=saved[name];
} catch {}
function desktop(){
 const apps=[['projects','Projects','folder'],['drawing','Sketchbook','paint'],['settings','Settings','gear']];
 const icons=apps.map(([page,name,icon])=>'<button '+(page==='projects'?'data-files':page==='drawing'?'data-paint':page==='settings'?'data-settings':'data-open="'+page+'"')+'><i aria-hidden="true" class="glyph '+icon+'"></i>'+name+'</button>').join('');
 content.innerHTML='<div class="windows"><div class="shortcuts">'+icons+'</div><section class="explorer" hidden><div class="caption"><strong id="app-name">File Explorer</strong><button id="min" aria-label="Minimize">−</button><button id="max" aria-label="Toggle maximized window">□</button><button id="dismiss" aria-label="Close Explorer">×</button></div><div class="path"><button id="window-back">Back</button><span id="location">This PC　›　Projects</span></div><div id="project-window"></div></section><section class="launcher" hidden><input type="search" class="app-search" placeholder="Search apps" aria-label="Search apps"><b>Pinned apps</b><div>'+icons+'</div><p class="empty-search" hidden>No matching apps</p></section><div class="winbar"><button id="start" aria-label="Start menu" aria-expanded="false"><i class="winlogo"></i></button><button data-files aria-label="File Explorer"><i class="glyph folder"></i></button><button data-paint aria-label="Sketchbook"><i class="glyph paint"></i></button><button data-settings aria-label="Settings"><i class="glyph gear"></i></button><div class="system-tray"><button id="quick" aria-label="Quick settings" aria-expanded="false">&#9788;</button><button id="clock" aria-label="Open calendar" aria-expanded="false"><time></time><small></small></button></div></div></div>';
 const explorer=content.querySelector('.explorer'),menu=content.querySelector('.launcher'),start=content.querySelector('#start');
 const shell=content.querySelector('.windows');
 const flyout=document.createElement('aside');
 flyout.className='tray-flyout';flyout.hidden=true;shell.append(flyout);
 const clock=shell.querySelector('#clock'), quick=shell.querySelector('#quick');
 let displayedMonth=new Date(), owner=null;
 function dismissTray(){
  flyout.hidden=true;owner?.setAttribute('aria-expanded','false');owner=null;
 }
 function renderCalendar(){
  const year=displayedMonth.getFullYear(), month=displayedMonth.getMonth(), today=new Date();
  const first=new Date(year,month,1).getDay(), days=new Date(year,month+1,0).getDate();
  const cells=Array.from({length:first},()=>'<span></span>');
  for(let day=1;day<=days;day++){
   const current=year===today.getFullYear()&&month===today.getMonth()&&day===today.getDate();
   cells.push('<span'+(current?' aria-current="date"':'')+'>'+day+'</span>');
  }
  flyout.innerHTML='<div class="month-head"><strong>'+displayedMonth.toLocaleString([],{month:'long',year:'numeric'})+'</strong><button aria-label="Previous month">‹</button><button aria-label="Next month">›</button></div><div class="month-grid">'+['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>'<b>'+d+'</b>').join('')+cells.join('')+'</div>';
  flyout.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
   displayedMonth=new Date(year,month+(i?1:-1),1);renderCalendar();flyout.querySelectorAll('button')[i].focus();
  });
 }
 function showTray(button){
  const wasOpen=owner===button;dismissTray();toggleMenu(false);if(wasOpen)return;
  owner=button;button.setAttribute('aria-expanded','true');flyout.hidden=false;
  if(button===clock){displayedMonth=new Date();renderCalendar()}
  else{
   flyout.innerHTML='<strong>Quick settings</strong><button class="theme-toggle">Dark mode</button><button class="open-settings">Open Settings</button>';
   const theme=flyout.querySelector('.theme-toggle');
   theme.setAttribute('aria-pressed',String(preferences.theme==='Dark'));
   theme.onclick=()=>{preferences.theme=preferences.theme==='Dark'?'Light':'Dark';savePreferences();theme.setAttribute('aria-pressed',String(preferences.theme==='Dark'));const select=shell.querySelector("select[name=theme]");if(select)select.value=preferences.theme};
   flyout.querySelector('.open-settings').onclick=()=>{dismissTray();launch('settings')};
  }
  flyout.querySelector('button').focus();
 }
 clock.onclick=()=>showTray(clock);quick.onclick=()=>showTray(quick);
 shell.addEventListener('click',event=>{if(owner&&!flyout.contains(event.target)&&!event.target.closest('.system-tray'))dismissTray()});
 shell.addEventListener('keydown',event=>{if(event.key==='Escape'&&owner){event.preventDefault();const trigger=owner;dismissTray();trigger.focus()}});
 function savePreferences(){
  applyPreferences();try{localStorage.setItem('zek.desktop',JSON.stringify(preferences))}catch{}
 }
 const caption=explorer.querySelector('.caption');
 let grab=null;
 caption.onpointerdown=event=>{
  if(event.button!==0||event.target.closest('button')||explorer.classList.contains('maximized'))return;
  grab={x:event.clientX,y:event.clientY,left:explorer.offsetLeft,top:explorer.offsetTop};
  explorer.style.width=explorer.offsetWidth+'px';explorer.style.height=explorer.offsetHeight+'px';
  explorer.style.right='auto';explorer.style.bottom='auto';caption.setPointerCapture(event.pointerId);
 };
 caption.onpointermove=event=>{
  if(!grab)return;
  explorer.style.left=Math.max(0,Math.min(shell.clientWidth-explorer.offsetWidth,grab.left+event.clientX-grab.x))+'px';
  explorer.style.top=Math.max(0,Math.min(shell.clientHeight-90,grab.top+event.clientY-grab.y))+'px';
 };
 caption.onlostpointercapture=()=>grab=null;
 caption.ondblclick=event=>{if(!event.target.closest('button'))shell.querySelector('#max').click()};
 const search=menu.querySelector('.app-search');
 function filterApps(){
  const term=search.value.trim().toLowerCase();
  const buttons=[...menu.querySelectorAll('button')];
  buttons.forEach(button=>button.hidden=!button.textContent.toLowerCase().includes(term));
  menu.querySelector('.empty-search').hidden=buttons.some(button=>!button.hidden);
 }
 search.oninput=filterApps;
 search.onkeydown=event=>{
  if(event.key==='Enter')menu.querySelector('button:not([hidden])')?.click();
 };
 shell.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!menu.hidden){event.preventDefault();event.stopPropagation();toggleMenu(false);start.focus()}
 });
 shell.addEventListener('click',event=>{
  if(!menu.hidden&&!menu.contains(event.target)&&!start.contains(event.target))toggleMenu(false);
 });
 function applyPreferences(){
  for(const [name,value] of Object.entries(preferences))shell.dataset[name]=value.toLowerCase();
  const now=new Date();
  clock.querySelector('small').textContent=now.toLocaleDateString([],{month:'numeric',day:'numeric'});
  shell.querySelector('time').textContent=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:preferences.clock==='12-hour'});
 }
 applyPreferences();
 function tick(){
  if(!dialog.open||!shell.isConnected)return;
  applyPreferences();setTimeout(tick,60000-Date.now()%60000);
 }
 tick();
 function settings(view){
  const labels={theme:'Color mode',background:'Desktop background',alignment:'Taskbar alignment',clock:'Clock format'};
  view.innerHTML='<section class="personalization"><h2>Personalization</h2><div class="wall-preview" aria-hidden="true"></div>'+
   Object.entries(optionSets).map(([name,values])=>'<label>'+labels[name]+'<select name="'+name+'">'+values.map(value=>'<option'+(value===preferences[name]?' selected':'')+'>'+value+'</option>').join('')+'</select></label>').join('')+'</section>';
  view.querySelectorAll('select').forEach(select=>select.onchange=()=>{
   preferences[select.name]=select.value;savePreferences();
  });
 }
 function toggleMenu(value){menu.hidden=!value;start.setAttribute('aria-expanded',String(value))}
 start.onclick=()=>{toggleMenu(menu.hidden);if(!menu.hidden){search.value='';filterApps();search.focus()}};
 menu.addEventListener('click',event=>{if(event.target.closest('[data-open]'))toggleMenu(false)});
 let activeApp='';
 const sessions=new Map();
 const pane=content.querySelector('#project-window');
 function launch(app){
  toggleMenu(false);explorer.hidden=false;
  if(activeApp!==app){
   if(activeApp)sessions.set(activeApp,{nodes:[...pane.childNodes],keyHandler:pane.onkeydown,scroll:explorer.scrollTop});
   activeApp=app;
   const paint=app==='drawing';
   content.querySelector('#app-name').textContent=paint?'Sketchbook':app==='settings'?'Settings':'File Explorer';
   content.querySelector('#location').textContent=paint?'Sketchbook':app==='settings'?'Settings / Personalization':'This PC / Projects';
   pane.onkeydown=null;
   const saved=sessions.get(app);
   if(saved){pane.replaceChildren(...saved.nodes);pane.onkeydown=saved.keyHandler;explorer.scrollTop=saved.scroll}
   else if(paint)drawing(pane);else if(app==='settings')settings(pane);else renderProjects();
   if(app==='settings')pane.querySelectorAll('select').forEach(select=>select.value=preferences[select.name]);
  }
  for(const [key,selector] of Object.entries({settings:'[data-settings]',projects:'[data-files]',drawing:'[data-paint]'}))
   shell.querySelector('.winbar '+selector).setAttribute('aria-pressed',String(key===app));
  content.querySelector('#window-back').focus();
 }
 content.querySelectorAll('[data-files]').forEach(button=>button.onclick=()=>launch('projects'));
 content.querySelectorAll('[data-paint]').forEach(button=>button.onclick=()=>launch('drawing'));
 content.querySelectorAll('[data-settings]').forEach(button=>button.onclick=()=>launch('settings'));
 function windowBack(){
  if(pane.querySelector('.details')){renderProjects();return}
  explorer.hidden=true;content.querySelector(activeApp==='drawing'?'[data-paint]':activeApp==='settings'?'[data-settings]':'[data-files]').focus();
 }
 content.querySelector('#window-back').onclick=windowBack;
 content.querySelector('#min').onclick=()=>{explorer.hidden=true;content.querySelector('.winbar [data-files]').focus()};
 content.querySelector('#dismiss').onclick=()=>{sessions.delete(activeApp);shell.querySelector('.winbar [aria-pressed=true]')?.setAttribute('aria-pressed','false');activeApp='';explorer.hidden=true;content.querySelector('#project-window').replaceChildren();content.querySelector('[data-files]').focus()};
 content.querySelector('#max').onclick=()=>explorer.classList.toggle('maximized');
}
function renderProjects(){const w=document.querySelector('#project-window');if(!projects.length){w.innerHTML='<h2>Project collection</h2><p>The collection could not load.</p><a href="https://github.com/nikolas-AI" target="_blank" rel="noopener">Browse my GitHub projects</a>';return}let list=Array.from({length:Math.min(3,projects.length)},(_,i)=>projects[(offset+i)%projects.length]);w.innerHTML=`<div class="project-top"><div><h2>Things I’ve been building</h2><p>Software, experiments, and a few games.</p></div><a href="https://github.com/nikolas-AI" target="_blank" rel="noopener">GitHub ↗</a></div><div class="carousel" aria-label="Project collection">${list.map((p,i)=>`<button class="project" data-project="${(offset+i)%projects.length}"><span class="project-art" aria-hidden="true">${['∇','{ }','◈','⌘','✦','↟'][(offset+i)%6]}</span><span class="project-copy"><h3>${escape(p.name)}</h3><p>${escape(p.summary)}</p><small>${escape(p.language)} · View project</small></span></button>`).join('')}</div><div class="carousel-controls"><span aria-live="polite">${offset+1} / ${projects.length}</span><button id="prev" aria-label="Previous projects">Previous</button><button id="next" aria-label="Next projects">Next</button></div>`;w.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>projectDetails(+b.dataset.project));w.querySelector('#prev').onclick=()=>{offset=(offset-1+projects.length)%projects.length;renderProjects();w.querySelector('#prev').focus()};w.querySelector('#next').onclick=()=>{offset=(offset+1)%projects.length;renderProjects();w.querySelector('#next').focus()};w.onkeydown=e=>{if(e.key==='ArrowRight'){e.preventDefault();w.querySelector('#next')?.click()}if(e.key==='ArrowLeft'){e.preventDefault();w.querySelector('#prev')?.click()}}}
function projectDetails(i){const p=projects[i],w=document.querySelector('#project-window');w.innerHTML=`<article class="details"><button id="back">Back to projects</button><h2>${escape(p.name)}</h2><p>${escape(p.summary)}</p><dl>${[['Problem','problem'],['Contribution','contribution'],['Approach','approach'],['Results','results'],['Lessons','lessons']].map(([n,k])=>`<dt>${n}</dt><dd>${escape(p[k])}</dd>`).join('')}</dl><a class="primary" href="${escape(p.url)}" target="_blank" rel="noopener">Read the repository</a><p class="muted">Project notes are based on the public repository. Undocumented personal details are left open.</p></article>`;w.querySelector('#back').onclick=renderProjects}
function research(){const papers=projects.filter(p=>/gradient|annotation|UI4ANOT/i.test(p.name));reader(papers.length?papers.map(p=>'<small>Experiment notes</small><h2>'+escape(p.name)+'</h2><p>'+escape(p.problem)+'</p><h3>Method</h3><p>'+escape(p.approach)+'</p><a href="'+escape(p.url)+'">Read the repository</a>'):['<h2>Experiment notes</h2><a href="https://github.com/nikolas-AI">Browse repositories</a>'],'papers')}
function artBook(){reader(art.length?art.map(a=>'<div class="art-layout"><img src="'+escape(a.image)+'" alt="'+escape(a.title)+' by '+escape(a.artist)+'"><div><small>Art collection</small><h2>'+escape(a.title)+'</h2><p>'+escape(a.artist)+' · '+escape(a.date)+'</p><p>'+escape(a.note)+'</p><small>Editorial viewing note</small><p><a href="'+escape(a.source)+'">Museum record</a></p></div></div>'):['<h2>Art collection unavailable</h2>'],'art-book')}
let drawingUrl='';function drawing(host=content){host.innerHTML=`<h2>Sketchbook</h2><p class="lede">Draw with your mouse, finger, or pen. Your work stays in this browser until you save it.</p><div class="drawing-tools"><label>Ink <input id="ink" type="color" value="#356447"></label><label>Brush <input id="size" type="range" min="1" max="28" value="5"></label><button id="undo">Undo stroke</button><button id="clear">Clear drawing</button><button class="primary" id="save">Save PNG</button></div><canvas id="drawing" width="1400" height="650" tabindex="0" aria-label="Drawing canvas. Use arrow keys to move the pen; hold Shift with arrows to draw. Home centers the pen."></canvas><p class="muted">Keyboard: focus the canvas, use arrows to move, and Shift + arrows to draw. Home returns the pen to the center.</p>`;const c=document.querySelector('#drawing'),ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);if(drawingUrl){let im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src=drawingUrl}let down=false,x=700,y=325,history=[];function remember(){history.push(ctx.getImageData(0,0,c.width,c.height));if(history.length>15)history.shift()}function persist(){drawingUrl=c.toDataURL()}function line(nx,ny){ctx.strokeStyle=document.querySelector('#ink').value;ctx.lineWidth=+document.querySelector('#size').value*2;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(nx,ny);ctx.stroke();x=nx;y=ny}function pos(e){const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}c.onpointerdown=e=>{remember();down=true;c.setPointerCapture(e.pointerId);[x,y]=pos(e);line(x+.1,y+.1)};c.onpointermove=e=>{if(down)line(...pos(e))};c.onpointerup=c.onpointercancel=()=>{down=false;persist()};c.onkeydown=e=>{if(e.key==='Home'){e.preventDefault();x=700;y=325;return}const d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(!d)return;e.preventDefault();const nx=Math.max(0,Math.min(c.width,x+d[0])),ny=Math.max(0,Math.min(c.height,y+d[1]));if(e.shiftKey){if(!e.repeat)remember();line(nx,ny);persist()}else{x=nx;y=ny}};document.querySelector('#undo').onclick=()=>{const p=history.pop();if(p){ctx.putImageData(p,0,0);persist()}};document.querySelector('#clear').onclick=()=>{remember();ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);persist()};document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.download='a-drawing-from-zeks-garden.png';a.href=c.toDataURL('image/png');a.click();toast('Drawing saved as a PNG.')}}
function contact(){content.innerHTML=`<p class="eyebrow">Keep in touch</p><h2>Let’s compare notes.</h2><p class="lede">Interested in intelligent systems, mathematics, building software, or a painting worth looking at?</p><div class="links"><a class="primary" href="https://github.com/nikolas-AI" target="_blank" rel="noopener">Find me on GitHub</a><a class="primary" href="https://www.linkedin.com/in/prashant-subedi" target="_blank" rel="noopener">Connect on LinkedIn</a></div><button data-open="resume">View résumé information</button>`}
function resume(){content.innerHTML=`<h2>Zek</h2><p class="lede">Computer Science undergraduate · Applied Mathematics minor</p><h3>Education</h3><p>Texas State University<br>Expected graduation: 2028</p><h3>Interests</h3><p>Artificial intelligence, machine learning, mathematics, and building software.</p><h3>Selected work</h3><p>${projects.slice(0,3).map(p=>escape(p.name)).join(' · ')}</p><p><a href="https://github.com/nikolas-AI">github.com/nikolas-AI</a></p><p class="muted">This is an education and project summary. A full résumé has not been supplied yet.</p><button id="download-summary" class="primary">Download profile summary</button>`;document.querySelector('#download-summary').onclick=()=>{const text='ZEK\n\nEDUCATION\nTexas State University\nComputer Science undergraduate\nMinor in Applied Mathematics\nExpected graduation: 2028\n\nINTERESTS\nArtificial intelligence, machine learning, mathematics, software, paintings, flowers.\n\nPROJECTS\n'+projects.map(p=>p.name+'\n'+p.url).join('\n\n')+'\n\nGitHub: https://github.com/nikolas-AI\n\nProfile summary; not a full resume.';const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='Zek-profile-summary.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}
function guide(){content.innerHTML=`<h2>Everything has a place.</h2><p>The laptop holds my projects. The journal is about me. The art book is a collection of other artists’ paintings. The papers hold research and experiments. Open Sketchbook on the laptop to draw.</p><div class="links"><button data-open="projects">Open laptop</button><button data-open="about">Read journal</button><button data-open="art">Open art book</button><button data-open="research">Read research</button></div><h3>Getting around</h3><p>Use Tab to move between objects and controls, Enter to open them, and Escape to return to the garden. Project collections also support left and right arrow keys.</p><p>Rotate view changes the garden’s angle. Pause breeze stops the flowers; your device’s reduced-motion preference is respected automatically.</p><p class="muted">The laptop is a Windows-inspired portfolio interface, not an operating system. No accounts or sign-in are needed. Drawings stay on your device.</p>`}
