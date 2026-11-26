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
let enteringLaptop=false;
dialog.addEventListener('close',()=>window.gardenLaptop?.leave());
function open(page,arrived=false){
 if(enteringLaptop)return;
 if(!arrived&&!dialog.open&&window.gardenLaptop&&['projects','drawing'].includes(page)){
  enteringLaptop=true;
  const started=window.gardenLaptop.enter(rect=>{
   enteringLaptop=false;open('projects',true);
   if(page==='drawing')content.querySelector('[data-paint]').click();
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const box=dialog.getBoundingClientRect();
    const x=rect.left+rect.width/2-box.left-box.width/2;
    const y=rect.top+rect.height/2-box.top-box.height/2;
    dialog.animate([{transform:'translate('+x+'px,'+y+'px) scale('+rect.width/box.width+','+rect.height/box.height+')'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.42,0,.26,1)'});
   }
  });
  if(!started)enteringLaptop=false;
  return;
 }

 if(page==='drawing'){open('projects');content.querySelector('[data-paint]').click();return}
 if(dialog.open)navigationHistory.push({nodes:[...content.childNodes],title:label.textContent,scroll:dialog.scrollTop,focus:document.activeElement});
 if(!dialog.open){returnFocus=document.activeElement;dialog.showModal()}content.className='';const names={about:'The journal / About Zek',projects:'The laptop / Zek’s workspace',art:'The art book / Works I’m looking at',research:'The papers / Research & experiments',drawing:'The sketchbook / Make something',contact:'Keep in touch',guide:'A little guide',resume:'Résumé / Education & interests'};label.textContent=names[page]||'Zek’s garden';({about,projects:desktop,art:artBook,research,drawing,contact,guide,resume}[page]||about)();dialog.scrollTop=0}
function reader(pages,kind){
 let index=0,startX;
 function show(direction=0){
  const departing=content.querySelector('.leaf')?.cloneNode(true);
  content.innerHTML='<article class="reader '+kind+'"><div class="leaf">'+pages[index]+'</div><div class="book-nav"><button id="prior">Previous</button><output aria-live="polite">Page '+(index+1)+' of '+pages.length+'</output><button id="later">Next</button></div></article>';
  const leaf=content.querySelector('.leaf');
  if(direction && departing && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(kind==='papers'){
    departing.className='leaf sliding-paper';departing.inert=true;departing.setAttribute('aria-hidden','true');
    departing.querySelectorAll('.sliding-paper').forEach(node=>node.remove());leaf.append(departing);
    departing.animate([{transform:'none'},{transform:'translateX('+(-direction*108)+'%) rotate('+(-direction*4)+'deg)'}],{duration:540,easing:'cubic-bezier(.4,0,.25,1)',fill:'forwards'}).onfinish=()=>departing.remove();
   }
  }
  for(const [id,step] of [['prior',-1],['later',1]]){
   const btn=content.querySelector('#'+id);btn.disabled=index+step<0||index+step>=pages.length;
   btn.onclick=()=>{index+=step;show(step);content.querySelector('#'+(index===0?'later':index===pages.length-1?'prior':id)).focus()};
  }
  leaf.ontouchstart=e=>startX=e.changedTouches[0].clientX;
  leaf.ontouchend=e=>{if(e.target.closest('.inspect-art'))return;const delta=e.changedTouches[0].clientX-startX;if(Math.abs(delta)>65)content.querySelector(delta<0?'#later':'#prior').click()};
 }show();
}
dialog.addEventListener('keydown',e=>{if(content.querySelector('.reader')&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();content.querySelector(e.key==='ArrowRight'?'#later':'#prior').click()}});
function about(){
 const entries=[
  ['My journal','I’m Zek. I study computer science at Texas State University.'],
  ['Mathematics','My minor is applied mathematics. I’m interested in the math behind intelligent systems.'],
  ['What I study','How does changing the size of a gradient step affect what a neural network learns? That question led me to one of my experiments.'],
  ['Outside the code','I love flowers and paintings. My art book collects works by artists I return to.']
 ];
 function page(i){
  const [title,text]=entries[i];
  const sheet=document.createElement('section');
  sheet.className='ruled-page';
  sheet.innerHTML='<h2>'+title+'</h2><p>'+text+'</p>'+'<small>'+String(i+1)+'</small>';
  return sheet;
 }
 spreadReader(entries.length/2,page,'notebook');
}
function spreadReader(count,page,kind){
 let spread=0,animation=null,touch=null;
 content.innerHTML='<article class="reader '+kind+'" ><div class="journal-spread"></div><div class="book-nav"><button id="prior">Previous</button><output aria-live="polite"></output><button id="later">Next</button></div></article>';
 const book=content.querySelector('.journal-spread'),prev=content.querySelector('#prior'),next=content.querySelector('#later'),status=content.querySelector('output');
 if(kind==='notebook'){
  for(const [button,arrow,label] of [[prev,'\u2190','Previous journal spread'],[next,'\u2192','Next journal spread']]){
   button.textContent=arrow;
   button.setAttribute('aria-label',label);
  }
 }
 function paint(sheets=[page(spread*2),page(spread*2+1)]){
  book.replaceChildren(...sheets);
  status.textContent='Pages '+(spread*2+1)+'–'+(spread*2+2);
  prev.disabled=spread===0;next.disabled=spread===count-1;
 }
 let preparing=false;
 async function turn(direction){
  if(animation||preparing)return;
  const destination=spread+direction;
  if(destination<0||destination>=count)return;
  preparing=true;
  const sheets=[page(destination*2),page(destination*2+1)];
  const images=sheets.flatMap(sheet=>Array.from(sheet.querySelectorAll('img')));
  await Promise.all(images.map(img=>img.decode().catch(()=>{})));
  preparing=false;
  if(!book.isConnected)return;
  const previous=[...book.children];
  spread=destination;paint(sheets);
  const focusTarget=direction>0?(next.disabled?prev:next):(prev.disabled?next:prev);
  focusTarget.focus({preventScroll:true});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const forward=direction>0;
  const leaf=document.createElement('div');
  leaf.className='journal-turn '+(forward?'forward':'backward');leaf.inert=true;leaf.setAttribute('aria-hidden','true');
  const front=previous[forward?1:0],back=sheets[forward?0:1].cloneNode(true);
  back.classList.add('reverse-side');
  // The stationary page remains visible until the turning leaf covers it.
  const under=previous[forward?0:1];
  under.classList.add('under-page',forward?'left':'right');under.inert=true;under.setAttribute('aria-hidden','true');
  book.append(under,leaf);leaf.append(front,back);
  animation=leaf.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+(forward?-180:180)+'deg)'}],{duration:1050,easing:'cubic-bezier(.42,0,.28,1)',fill:'forwards'});
  animation.onfinish=()=>{leaf.remove();under.remove();animation=null};
 }
 prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);
 book.ontouchstart=e=>touch=e.target.closest('.inspect-art')?null:[e.touches[0].clientX,e.touches[0].clientY];
 book.ontouchend=e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];touch=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)(dx<0?next:prev).click();
 };
 paint();
}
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
 const apps=[['projects','File Explorer','folder'],['drawing','Sketchbook','paint'],['settings','Settings','gear']];
 const icons=apps.map(([page,name,icon])=>'<button '+(page==='projects'?'data-files':page==='drawing'?'data-paint':page==='settings'?'data-settings':'data-open="'+page+'"')+'><i aria-hidden="true" class="glyph '+icon+'"></i>'+name+'</button>').join('');
 content.innerHTML='<div class="windows"><div class="shortcuts">'+icons+'</div><section class="explorer" hidden><div class="caption"><strong id="app-name">File Explorer</strong><button id="min" aria-label="Minimize">&#x2212;</button><button id="max" aria-label="Toggle maximized window">&#x25a1;</button><button id="dismiss" aria-label="Close window">&#x00d7;</button></div><div class="path"><button id="window-back" type="button" aria-label="Go back"><span aria-hidden="true">&larr;</span></button><span id="location">This PC　›　Projects</span><input class="folder-search" type="search" placeholder="Search this folder" aria-label="Search this folder"></div><div id="project-window"></div></section><section class="launcher" hidden><input type="search" class="app-search" placeholder="Search apps" aria-label="Search apps"><b>Pinned apps</b><div>'+icons+'</div><p class="empty-search" hidden>No matching apps</p><button class="exit-laptop">Return to garden</button></section><div class="winbar"><button id="start" aria-label="Start menu" aria-expanded="false"><i class="winlogo"></i></button><button data-files aria-label="File Explorer"><i class="glyph folder"></i></button><button data-paint aria-label="Sketchbook"><i class="glyph paint"></i></button><button data-settings aria-label="Settings"><i class="glyph gear"></i></button><div class="system-tray"><button id="clock" aria-label="Open calendar" aria-expanded="false"><time></time><small></small></button></div></div></div>';
 const explorer=content.querySelector('.explorer'),menu=content.querySelector('.launcher'),start=content.querySelector('#start');
 const shell=content.querySelector('.windows');
 const flyout=document.createElement('aside');
 flyout.className='tray-flyout';flyout.hidden=true;shell.append(flyout);
 const clock=shell.querySelector('#clock');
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
  displayedMonth=new Date();renderCalendar();
  flyout.querySelector('button').focus();
 }
 clock.onclick=()=>showTray(clock);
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
 menu.querySelector('.exit-laptop').onclick=()=>dialog.close();
 const search=menu.querySelector('.app-search');
 function filterApps(){
  const term=search.value.trim().toLowerCase();
  const buttons=[...menu.querySelectorAll('div > button')];
  buttons.forEach(button=>button.hidden=!button.textContent.toLowerCase().includes(term));
  menu.querySelector('.empty-search').hidden=buttons.some(button=>!button.hidden);
 }
 search.oninput=filterApps;
 search.onkeydown=event=>{
  if(event.key==='Enter')menu.querySelector('div > button:not([hidden])')?.click();
 };
 shell.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!menu.hidden){event.preventDefault();event.stopPropagation();toggleMenu(false);start.focus()}
 });
 shell.addEventListener('click',event=>{
  if(!menu.hidden&&!menu.contains(event.target)&&!start.contains(event.target))toggleMenu(false);
 });
 function applyPreferences(){
  window.dispatchEvent(new CustomEvent("laptop-preferences",{detail:{...preferences}}));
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
 const directory={folder:null,project:null,file:null};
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
   else if(paint)drawing(pane);else if(app==='settings')settings(pane);else renderDirectory();
   if(app==='settings')pane.querySelectorAll('select').forEach(select=>select.value=preferences[select.name]);
  }
  for(const [key,selector] of Object.entries({settings:'[data-settings]',projects:'[data-files]',drawing:'[data-paint]'}))
   shell.querySelector('.winbar '+selector).setAttribute('aria-pressed',String(key===app));
  explorer.querySelector('.path').hidden=app!=='projects';
  if(app==='projects')updateAddress();
  content.querySelector('#min').focus();
 }
 content.querySelectorAll('[data-files]').forEach(button=>button.onclick=()=>launch('projects'));
 content.querySelectorAll('[data-paint]').forEach(button=>button.onclick=()=>launch('drawing'));
 content.querySelectorAll('[data-settings]').forEach(button=>button.onclick=()=>launch('settings'));
 function windowBack(){
  if(activeApp==='projects'){
   if(directory.file!==null)directory.file=null;
   else if(directory.project!==null)directory.project=null;
   else if(directory.folder!==null)directory.folder=null;
   else{explorer.hidden=true;content.querySelector('[data-files]').focus();return}
   renderDirectory();return;
  }
  explorer.hidden=true;content.querySelector(activeApp==='drawing'?'[data-paint]':activeApp==='settings'?'[data-settings]':'[data-files]').focus();
 }
 content.querySelector('#window-back').onclick=windowBack;
 content.querySelector('#min').onclick=()=>{explorer.hidden=true;content.querySelector('.winbar [data-files]').focus()};
 content.querySelector('#dismiss').onclick=()=>{if(activeApp==='projects')Object.assign(directory,{folder:null,project:null,file:null});sessions.delete(activeApp);shell.querySelector('.winbar [aria-pressed=true]')?.setAttribute('aria-pressed','false');activeApp='';explorer.hidden=true;content.querySelector('#project-window').replaceChildren();content.querySelector('[data-files]').focus()};
 const maximize=content.querySelector('#max');
 maximize.onclick=()=>{
  const full=explorer.classList.toggle('maximized');
  maximize.innerHTML=full?'&#x2750;':'&#x25a1;';maximize.setAttribute('aria-label',full?'Restore window':'Maximize window');
 };
 const collections={
  'Gallery':()=>[],
  'All projects':()=>projects,
  'Python projects':()=>projects.filter(p=>/python/i.test(p.language)),
  ...Object.fromEntries([...new Set(projects.map(p=>p.folder||'Other'))].map(name=>[name,()=>projects.filter(p=>(p.folder||'Other')===name)]))
 };
 function openProject(project){
  directory.project=project;
 }
 const documents={overview:['Overview',['summary','problem']],implementation:['Implementation',['contribution','approach']],outcome:['Results and lessons',['results','lessons']]};
 function updateAddress(){
  const path=['Home',directory.folder,directory.project?.name,directory.file&&documents[directory.file][0]+'.txt'];
  shell.querySelector('#location').textContent=path.filter(Boolean).join('  ›  ');
 }
 function renderDirectory(){
  updateAddress();pane.replaceChildren();pane.onkeydown=null;explorer.scrollTop=0;
  const search=explorer.querySelector('.folder-search');
  search.value='';search.hidden=Boolean(directory.file);search.oninput=null;
  if(directory.file){
   const [title,fields]=documents[directory.file];
   pane.innerHTML='<article class="explorer-document"><h2>'+title+'</h2>'+fields.map(field=>'<h3>'+field[0].toUpperCase()+field.slice(1)+'</h3><p>'+escape(directory.project[field])+'</p>').join('')+'</article>';
   return;
  }
  const grid=document.createElement('div');grid.className='directory-grid';
   const status=document.createElement('small');status.className='folder-status';status.setAttribute('role','status');
   pane.append(grid,status);
   function filter(){
    const term=search.value.trim().toLowerCase();
    let count=0;
    for(const item of grid.children){
     item.hidden=!item.textContent.toLowerCase().includes(term);if(!item.hidden)count++;
    }
    status.textContent=count?count+' item'+(count===1?'':'s'):term?'No matches':directory.folder==='Gallery'?'No images yet.':'This folder is empty.';
   }
   search.oninput=filter;
  function entry(label,type,action){
   const button=document.createElement('button');button.className='file-entry';
   const icon=document.createElement('i');icon.className='glyph '+type;icon.setAttribute('aria-hidden','true');
   const name=document.createElement('span');name.textContent=label;
   button.append(icon,name);button.onclick=()=>{action();renderDirectory();shell.querySelector('#window-back').focus()};grid.append(button);
  }
  if(directory.project){
   Object.entries(documents).forEach(([key,[name]])=>entry(name+'.txt','paper',()=>directory.file=key));
   const link=document.createElement('a');link.className='file-entry';link.href=directory.project.url;link.target='_blank';link.rel='noopener';
   link.innerHTML='<i class="glyph gallery" aria-hidden="true"></i><span>GitHub repository</span>';grid.append(link);
  }else if(directory.folder){
   collections[directory.folder]().forEach(project=>entry(project.name,'folder',()=>openProject(project)));
  }else{
   for(const folder of Object.keys(collections))entry(folder,'folder',()=>directory.folder=folder);
   if(!projects.length)grid.textContent='Project folders are unavailable.';
  }
  filter();
 }
}
function research(){const papers=projects.filter(p=>/gradient|annotation|UI4ANOT/i.test(p.name));reader(papers.length?papers.map(p=>'<small>Experiment notes</small><h2>'+escape(p.name)+'</h2><p>'+escape(p.problem)+'</p><h3>Results</h3><p>'+escape(p.results)+'</p><h3>Method</h3><p>'+escape(p.approach)+'</p><a href="'+escape(p.url)+'">Read the repository</a>'):['<h2>Experiment notes</h2><a href="https://github.com/nikolas-AI">Browse repositories</a>'],'papers')}
function enableArtInspection(leaf){
 const button=leaf.querySelector('.inspect-art');
 if(!button)return;
 const image=button.querySelector('img');
 function aim(x,y){image.style.transformOrigin=x+'% '+y+'%'}
 function pick(event){
  const frame=button.getBoundingClientRect();
  aim(100*(event.clientX-frame.left)/frame.width,100*(event.clientY-frame.top)/frame.height);
 }
 button.onclick=event=>{
  const zoom=button.getAttribute('aria-pressed')!=='true';
  if(zoom&&event.detail)pick(event);else aim(50,50);
  button.setAttribute('aria-pressed',String(zoom));
  button.setAttribute('aria-label',zoom?'Show full painting':'Magnify painting');
 };
 button.onpointermove=event=>{if(button.getAttribute('aria-pressed')==='true')pick(event)};
 button.onkeydown=event=>{
  const steps={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]};
  if(button.getAttribute('aria-pressed')!=='true'||!steps[event.key])return;
  event.stopPropagation();event.preventDefault();
  const [x,y]=image.style.transformOrigin.split(' ').map(parseFloat);
  const [dx,dy]=steps[event.key];aim(Math.max(0,Math.min(100,x+dx)),Math.max(0,Math.min(100,y+dy)));
 };
}
function artBook(){
 if(!art.length){content.innerHTML='<h2>Art collection unavailable</h2>';return}
 function page(i){
  const side=document.createElement('section');
  side.className='art-sheet artwork-page';
  const work=art[i];
  if(!work)return side;
  const title=escape(work.title),artist=escape(work.artist);
  const date=escape(work.date).replace(/(\d{4})-(\d{4})/g,'$1&ndash;$2');
  side.innerHTML='<h2>'+title+'</h2><figure><button class="inspect-art" aria-label="Magnify '+title+'" aria-pressed="false"><img src="'+escape(work.image)+'" alt="'+title+' by '+artist+'"></button><figcaption><a href="'+escape(work.source)+'" target="_blank" rel="noopener">'+artist+' &middot; '+date+'</a></figcaption></figure>';
  enableArtInspection(side);
  return side;
 }
 spreadReader(Math.ceil(art.length/2),page,'art-book');
}
const sketch = { steps: [], index: 0, width: 0, height: 0, ink: '#356447', size: 5, tool: 'pen' };
function drawing(host=content) {
 const icons = {
  pen:'M4 20l4-1 12-12-3-3L5 16z M14 7l3 3',
  eraser:'M3 14l10-10 7 7-9 9H9z M7 10l7 7 M11 20h10',
  undo:'M9 5L4 10l5 5 M5 10h9a6 6 0 010 12',
  redo:'M15 5l5 5-5 5 M19 10h-9a6 6 0 000 12',
  clear:'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v7 M14 10v7',
  save:'M12 3v12m-5-5 5 5 5-5 M4 16v4h16v-4'
 };
 function button(id,label,toggle=false) {
  return `<button type="button" data-action="${id}" aria-label="${label}" title="${label}" ${toggle?'aria-pressed="false"':''}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg></button>`;
 }
 host.innerHTML=`<div class="sketch-tools" role="group" aria-label="Sketch tools">
 <div>${button('pen','Pen',true)}${button('eraser','Eraser',true)}
 <input type="color" aria-label="Ink color" title="Ink color" value="${sketch.ink}">
 <select aria-label="Stroke width" title="Stroke width">${[2,5,10,18,28].map(n=>`<option value="${n}">${n} px</option>`).join('')}</select></div>
 <div>${button('undo','Undo')}${button('redo','Redo')}${button('clear','Clear canvas')}${button('save','Download PNG')}</div></div>
 <div class="sketch-stage"><canvas id="drawing" tabindex="0" aria-label="Sketch canvas. Use arrows to move and Shift plus arrows to draw. Home centers the pen."></canvas></div>`;
 const canvas=host.querySelector('canvas'), ctx=canvas.getContext('2d');
 if(!sketch.width) {
  const portrait=host.clientWidth<460 && window.innerHeight>window.innerWidth;
  sketch.width=portrait?800:1400;
  sketch.height=portrait?1000:850;
 }
 canvas.width=sketch.width;
 canvas.height=sketch.height;
 canvas.style.setProperty('--ratio',canvas.width/canvas.height);
 const buttons=Object.fromEntries([...host.querySelectorAll('[data-action]')].map(b=>[b.dataset.action,b]));
 const size=host.querySelector('select'), color=host.querySelector('input');
 size.value=String(sketch.size);
 let cursor=[canvas.width/2,canvas.height/2], pointer=null, stroke=null, keyboard=false;
 function controls(){
  for(const t of ['pen','eraser']) buttons[t].setAttribute('aria-pressed',String(sketch.tool===t));
  buttons.undo.disabled=sketch.index===0;
  buttons.redo.disabled=sketch.index===sketch.steps.length;
  buttons.clear.disabled=!sketch.index||sketch.steps[sketch.index-1].clear===true;
 }
 function plot(step,from,to){
  ctx.strokeStyle=ctx.fillStyle=step.ink;
  ctx.lineWidth=step.size;
  ctx.lineCap='round';
  ctx.beginPath();
  if(from===to){ctx.arc(...to,step.size/2,0,2*Math.PI);ctx.fill()}
  else{ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke()}
 }
 function white(){ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)}
 function redraw(){
  white();
  for(const step of sketch.steps.slice(0,sketch.index)){
   if(step.clear){white();continue}
   step.points.forEach((p,i)=>plot(step,step.points[Math.max(0,i-1)],p));
  }
  controls();
 }
 function append(step){sketch.steps.splice(sketch.index);sketch.steps.push(step);sketch.index++;controls()}
 function begin(point){
  stroke={points:[point],ink:sketch.tool==='eraser'?'#ffffff':sketch.ink,size:sketch.size};
  cursor=point;append(stroke);plot(stroke,point,point);
 }
 function move(point){plot(stroke,cursor,point);stroke.points.push(point);cursor=point}
 function position(e){
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];
 }
 canvas.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return;
  keyboard=false;pointer=e.pointerId;canvas.setPointerCapture(pointer);begin(position(e));
 };
 canvas.onpointermove=e=>{if(pointer===e.pointerId)move(position(e))};
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
  if(pointer===e.pointerId){pointer=null;stroke=null}
 };
 canvas.onkeydown=e=>{
  if(pointer!==null)return;
  if(e.key==='Home'){e.preventDefault();keyboard=false;cursor=[canvas.width/2,canvas.height/2];return}
  const delta={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,-6],ArrowDown:[0,6]}[e.key];
  if(!delta)return;
  e.preventDefault();e.stopPropagation();
  const next=cursor.map((v,i)=>Math.max(0,Math.min(i?canvas.height:canvas.width,v+delta[i])));
  if(e.shiftKey){if(!keyboard)begin(cursor);keyboard=true;move(next)}
  else{keyboard=false;cursor=next}
 };
 canvas.onkeyup=canvas.onblur=()=>{keyboard=false};
 for(const tool of ['pen','eraser'])buttons[tool].onclick=()=>{sketch.tool=tool;controls()};
 color.oninput=()=>{sketch.ink=color.value;sketch.tool='pen';controls()};
 size.onchange=()=>{sketch.size=Number(size.value)};
 buttons.undo.onclick=()=>{sketch.index--;redraw()};
 buttons.redo.onclick=()=>{sketch.index++;redraw()};
 buttons.clear.onclick=()=>{append({clear:true});white()};
 buttons.save.onclick=()=>{
  const a=document.createElement('a');a.download='a-drawing-from-zeks-garden.png';a.href=canvas.toDataURL('image/png');a.click();
 };
 redraw();
}
function contact(){content.innerHTML=`<p class="eyebrow">Keep in touch</p><h2>Let’s compare notes.</h2><p class="lede">Interested in intelligent systems, mathematics, building software, or a painting worth looking at?</p><div class="links"><a class="primary" href="https://github.com/nikolas-AI" target="_blank" rel="noopener">Find me on GitHub</a><a class="primary" href="https://www.linkedin.com/in/prashant-subedi" target="_blank" rel="noopener">Connect on LinkedIn</a></div><button data-open="resume">View résumé information</button>`}
function resume(){content.innerHTML=`<h2>Zek</h2><p class="lede">Computer Science undergraduate · Applied Mathematics minor</p><h3>Education</h3><p>Texas State University<br>Expected graduation: 2028</p><h3>Interests</h3><p>Artificial intelligence, machine learning, mathematics, and building software.</p><h3>Selected work</h3><p>${projects.slice(0,3).map(p=>escape(p.name)).join(' · ')}</p><p><a href="https://github.com/nikolas-AI">github.com/nikolas-AI</a></p><p class="muted">This is an education and project summary. A full résumé has not been supplied yet.</p><button id="download-summary" class="primary">Download profile summary</button>`;document.querySelector('#download-summary').onclick=()=>{const text='ZEK\n\nEDUCATION\nTexas State University\nComputer Science undergraduate\nMinor in Applied Mathematics\nExpected graduation: 2028\n\nINTERESTS\nArtificial intelligence, machine learning, mathematics, software, paintings, flowers.\n\nPROJECTS\n'+projects.map(p=>p.name+'\n'+p.url).join('\n\n')+'\n\nGitHub: https://github.com/nikolas-AI\n\nProfile summary; not a full resume.';const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='Zek-profile-summary.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}
function guide(){content.innerHTML=`<h2>Everything has a place.</h2><p>The laptop holds my projects. The journal is about me. The art book is a collection of other artists’ paintings. The papers hold research and experiments. Open Sketchbook on the laptop to draw.</p><div class="links"><button data-open="projects">Open laptop</button><button data-open="about">Read journal</button><button data-open="art">Open art book</button><button data-open="research">Read research</button></div><h3>Getting around</h3><p>Use Tab to move between objects and controls, Enter to open them, and Escape to return to the garden. Project collections also support left and right arrow keys.</p><p>Drag to rotate the garden. The breeze follows your device’s reduced-motion preference.</p><p class="muted">The laptop is a Windows-inspired portfolio interface, not an operating system. No accounts or sign-in are needed. Drawings stay on your device.</p>`}
