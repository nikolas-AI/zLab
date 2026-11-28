import {studentFiles, projectFileDate} from './explorer-library.js';
import {games} from './games.js';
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
 if(!dialog.open){returnFocus=document.activeElement;dialog.showModal()}content.className='';const names={about:'Sticky notes',projects:'The laptop / Zek’s workspace',art:'The art book / Works I’m looking at',research:'The papers / Research & experiments',drawing:'The sketchbook / Make something',contact:'Keep in touch',guide:'A little guide',resume:'Résumé / Education & interests'};label.textContent=names[page]||'Zek’s garden';({about,projects:desktop,art:artBook,research,drawing,contact,guide,resume}[page]||about)();dialog.scrollTop=0}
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
 content.innerHTML=`<form class="sticky-message"><h2>Leave Zek a note</h2>
 <label>Your note<textarea name="note" required maxlength="800" rows="5"></textarea></label>
 <label>Signature (optional)<input name="signature" maxlength="60"></label>
 <button type="submit">Leave note</button><p role="status"></p></form>`;
 const form=content.querySelector('form'),status=form.querySelector('[role=status]'),button=form.querySelector('button');
 let id=crypto.randomUUID();
 form.oninput=()=>{id=crypto.randomUUID();status.textContent=''};
 form.onsubmit=async event=>{
  event.preventDefault();if(button.disabled)return;
  const note=form.elements.note,signature=form.elements.signature;
  if(!note.value.trim()){note.focus();status.textContent='Write a note first.';return}
  button.disabled=true;note.readOnly=signature.readOnly=true;status.textContent='Sending…';
  try{
   const response=await fetch('/api/notes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,note:note.value,signature:signature.value}),signal:AbortSignal.timeout(15000)});
   if(!response.ok||!(await response.json()).saved)throw Error();
   form.reset();id=crypto.randomUUID();status.textContent='Your note is on my desk. Thank you!';
  }catch{status.textContent='Your note couldn’t be saved. Please try again.'}
  finally{button.disabled=false;note.readOnly=signature.readOnly=false}
 };
}
function spreadReader(count,page,kind){
 let spread=0,animation=null,touch=null;
 content.innerHTML='<article class="reader '+kind+'" ><div class="journal-spread"></div><div class="book-nav"><button id="prior">Previous</button><output aria-live="polite"></output><button id="later">Next</button></div></article>';
 const book=content.querySelector('.journal-spread'),prev=content.querySelector('#prior'),next=content.querySelector('#later'),status=content.querySelector('output');
 for(const [button,arrow,label] of [[prev,'←','Previous spread'],[next,'→','Next spread']]){
  button.textContent=arrow;button.setAttribute('aria-label',label);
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
const nightToggle=document.querySelector('#night-toggle');
const sky=document.querySelector('.night-sky');
const skyMotion=matchMedia('(prefers-reduced-motion: reduce)');
let cometTimer,cometFlight;
function scheduleComet(){
 clearTimeout(cometTimer);
 cometFlight?.cancel();
 if(document.documentElement.dataset.appearance!=='night'||skyMotion.matches||document.hidden)return;
 cometTimer=setTimeout(flyComet,8000+Math.random()*24000);
}
function flyComet(){
 const comet=document.createElement('span');
 comet.className='garden-comet';
 const direction=Math.random()<.5?-1:1;
 const angle=(12+Math.random()*16)*Math.PI/180;
 const dx=direction*sky.clientWidth*(.23+Math.random()*.22);
 const dy=Math.abs(dx)*Math.tan(angle);
 comet.style.left=((direction>0?8:50)+Math.random()*35)+'%';
 comet.style.top=(3+Math.random()*23)+'%';
 comet.style.setProperty('--heading',Math.atan2(dy,dx)+'rad');
 sky.append(comet);
 const flight=comet.animate([
  {opacity:0,transform:'translate(0,0)'},
  {opacity:.9,offset:.18},
  {opacity:.75,offset:.68},
  {opacity:0,transform:'translate('+dx+'px,'+dy+'px)'}
 ],{duration:1600+Math.random()*1000,easing:'linear'});
 cometFlight=flight;
 flight.oncancel=()=>comet.remove();
 flight.onfinish=()=>{comet.remove();cometFlight=null;scheduleComet()};
}
skyMotion.addEventListener('change',scheduleComet);
document.addEventListener('visibilitychange',scheduleComet);
function syncAppearance(){
 const night=document.documentElement.dataset.appearance==='night';
 document.documentElement.dataset.appearance=night?'night':'day';
 nightToggle.setAttribute('aria-pressed',String(night));
 nightToggle.title=night?'Switch to daylight':'Switch to night';
 scheduleComet();
}
syncAppearance();
nightToggle.onclick=()=>{
 document.documentElement.dataset.appearance=document.documentElement.dataset.appearance==='night'?'day':'night';
 syncAppearance();
 try{localStorage.setItem('zek.garden.appearance',document.documentElement.dataset.appearance)}catch{}
};
for(let i=0;i<84;i++){
 const star=document.createElement('i');
 star.style.left=Math.random()*100+'%';
 star.style.top=Math.pow(Math.random(),1.45)*74+'%';
 star.style.setProperty('--diameter',(Math.random()*1.55+.7)+'px');
 star.style.setProperty('--period',(4+Math.random()*5)+'s');
 star.style.animationDelay=(-Math.random()*9)+'s';
 sky.append(star);
}
function desktop(){
 const apps=[
  ['projects','File Explorer','folder','files'],
  ['drawing','Sketchbook','paint','paint'],
  ['notepad','Notepad','paper','note'],
  ['terminal','Terminal','terminal-icon','terminal'],
  ['games','Games','games-icon','games'],
  ['settings','Settings','gear','settings']
 ];
 const icons=apps.map(([,name,icon,key])=>'<button data-'+key+'><i aria-hidden="true" class="glyph '+icon+'"></i>'+name+'</button>').join('');
 const pinned=apps.map(([,name,icon,key])=>'<button data-'+key+' aria-label="'+name+'"><i aria-hidden="true" class="glyph '+icon+'"></i></button>').join('');
 content.innerHTML='<div class="windows"><div class="shortcuts">'+icons+'</div><section class="explorer" hidden><div class="caption"><strong id="app-name">File Explorer</strong><button id="min" aria-label="Minimize">&#x2212;</button><button id="max" aria-label="Toggle maximized window">&#x25a1;</button><button id="dismiss" aria-label="Close window">&#x00d7;</button></div><div class="path"><button id="window-back" type="button" aria-label="Go back"><span aria-hidden="true">&larr;</span></button><button id="window-forward" type="button" aria-label="Go forward" title="Forward">→</button><nav id="location" aria-label="Folder path"></nav><input class="folder-search" type="search" placeholder="Search this folder" aria-label="Search this folder"></div><div id="project-window"></div></section><section class="launcher" hidden><input type="search" class="app-search" placeholder="Search apps" aria-label="Search apps"><b>Pinned apps</b><div>'+icons+'</div><p class="empty-search" hidden>No matching apps</p><button class="exit-laptop">Return to garden</button></section><div class="winbar"><button id="start" aria-label="Start menu" aria-expanded="false"><i class="winlogo"></i></button>'+pinned+'<div class="system-tray"><button id="clock" aria-label="Open calendar" aria-expanded="false"><time></time><small></small></button></div></div></div>';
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
 const editors=new Map();
 const filePrefix='zek.desktop.file.';
 const shortcuts=shell.querySelector('.shortcuts');
 function confirmFileDeletion(key){
  if(!key.startsWith(filePrefix))return;
  let file;
  try{file=JSON.parse(localStorage.getItem(key))}catch{toast('Could not read the saved file.');return}
  if(!file||!['notepad','drawing'].includes(file.app)){refreshFiles();return}
  const prompt=document.createElement('dialog');
  prompt.className='delete-file-prompt';prompt.setAttribute('aria-labelledby','delete-file-title');
  prompt.innerHTML='<form method="dialog"><h3 id="delete-file-title">Delete this file?</h3><p></p><div><button value="cancel" autofocus>Cancel</button><button value="delete">Delete file</button></div></form>';
  prompt.querySelector('p').textContent='“'+file.name+'” will be removed from this desktop.';
  shell.append(prompt);
  prompt.onclose=()=>prompt.remove();
  prompt.querySelector('form').onsubmit=event=>{
   event.preventDefault();
   prompt.close();prompt.remove();
   if(event.submitter?.value!=='delete')return;
   try{localStorage.removeItem(key)}catch{toast('Could not delete the file.');return}
   sessions.delete(key);
   if(editors.get(file.app)===key)editors.delete(file.app);
   if(sessionKey===key)shell.querySelector('#dismiss').click();
   refreshFiles();
   if(explorer.hidden)shortcuts.querySelector('[data-'+(file.app==='drawing'?'paint':'note')+']').focus();
  };
  prompt.showModal();
 }
 function refreshFiles(){
  shortcuts.querySelectorAll('.desktop-file').forEach(b=>b.remove());
  try{
   for(const key of Object.keys(localStorage).filter(key=>key.startsWith(filePrefix)).sort()){
    const file=JSON.parse(localStorage.getItem(key));
    if(!file||!['notepad','drawing'].includes(file.app))continue;
    const b=document.createElement('button');
    b.className='desktop-file';b.title=file.name;
    const icon=document.createElement('i');icon.className='saved-document-icon';icon.setAttribute('aria-hidden','true');
    icon.innerHTML=file.app==='drawing'
     ? '<svg viewBox="0 0 26 30" focusable="false"><path d="m7 28 5-12m7 12-5-12M13 2v5" fill="none" stroke="#724d34" stroke-width="2.5" stroke-linecap="round"/><rect x="2" y="5" width="22" height="18" rx="1" fill="#fff4db" stroke="#ad8960"/><path d="M14 21q-2-4-1-9m0 7q4-6 7-5-1 5-7 5" fill="#497b58" stroke="#497b58"/><g fill="#bf5668"><circle cx="12" cy="9" r="2.4"/><circle cx="15" cy="11" r="2.4"/><circle cx="14" cy="14" r="2.4"/><circle cx="10.5" cy="14" r="2.4"/><circle cx="9.5" cy="11" r="2.4"/></g><circle cx="12.2" cy="11.8" r="1.8" fill="#ffd66c"/><path d="M2 23h22" stroke="#89613e" stroke-width="2.2" stroke-linecap="round"/></svg>'
     : '<svg viewBox="0 0 26 30" focusable="false"><path d="M3 1h13l7 7v20H3z" fill="#fbfcff" stroke="#8798aa"/><path d="M16 1v7h7" fill="#d5e1ec" stroke="#8798aa"/><path d="M6 13h11M6 17h11M6 21h7" stroke="#5276a0" stroke-width="1.6"/></svg>';
    const name=document.createElement('span');name.textContent=file.name;
    b.append(icon,name);shortcuts.append(b);
    b.onclick=()=>launch(file.app,key);
    b.onkeydown=e=>{if(e.key==='Delete'){e.preventDefault();confirmFileDeletion(key)}};
   }
  }catch{/* Editors also work when storage is unavailable. */}
 }
 refreshFiles();
 function editorBar(app,key,file){
  const note=app==='notepad',ext=note?'.txt':'.png';
  const bar=document.createElement('div');bar.className='editor-bar';
  bar.innerHTML='<input aria-label="File name" maxlength="80"><button type="button" data-new>New</button><button type="button" data-store title="Save on the portfolio desktop">Save</button><button type="button" data-download title="Download to your device">Download</button><button type="button" data-delete hidden>Delete</button>';
  const remove=bar.querySelector('[data-delete]');remove.hidden=!file;
  remove.onclick=()=>confirmFileDeletion(key);
  const title=bar.querySelector('input');
  const footer=document.createElement('div');footer.className='editor-footer';
  const status=document.createElement('span');status.setAttribute('role','status');footer.append(status);
  const clearStatus=()=>{status.textContent=''};
  title.oninput=clearStatus;
  title.value=file?.name||('Untitled '+(note?'note':'sketch')+ext);
  function filename(){
   const name=title.value.trim()||('Untitled '+(note?'note':'sketch'));
   return name.toLowerCase().endsWith(ext)?name:name+ext;
  }
  pane.prepend(bar);
  bar.querySelector('[data-new]').onclick=()=>launch(app,filePrefix+crypto.randomUUID());
  const actions=note?notepad(pane,file?.data):drawing(pane,file?.data,clearStatus);
  if(note){
   const area=pane.querySelector('textarea'),counts=document.createElement('span');
   counts.className='note-counts';footer.append(counts);
   function updateCounts(){
    const text=area.value,lines=text.split('\n').length,words=(text.match(/\S+/g)||[]).length;
    counts.textContent=lines+' line'+(lines===1?'':'s')+' · '+words+' word'+(words===1?'':'s');
   }
   area.oninput=()=>{clearStatus();updateCounts()};
   updateCounts();
  }
  pane.append(footer);
  bar.querySelector('[data-store]').onclick=()=>{
   const name=filename();
   try{
    localStorage.setItem(key,JSON.stringify({app,name,data:actions.snapshot()}));
    title.value=name;remove.hidden=false;refreshFiles();status.textContent='Saved to desktop';
   }catch{status.textContent='Save failed. Use Download.'}
  };
  bar.querySelector('[data-download]').onclick=()=>actions.download(filename());
  pane.onkeydown=e=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();bar.querySelector('[data-store]').click()}
  };
 }
 const rootFolder=()=>({parts:[],query:''});
 let trail=[rootFolder()],position=0,directory=trail[0],view='details',sort='asc',groupByDate=false;
 function visit(next){
  trail.splice(position+1);directory={...next,query:''};trail.push(directory);position++;
  renderDirectory();shell.querySelector('#window-back').focus();
 }
 function travel(to){position=to;directory=trail[to];renderDirectory()}
 shell.querySelector('#window-forward').onclick=()=>{if(position+1<trail.length)travel(position+1)};
 const pane=content.querySelector('#project-window');
 let sessionKey='';
 function launch(app,requestedKey){
  const editable=app==='drawing'||app==='notepad';
  const key=editable?(requestedKey||editors.get(app)||filePrefix+crypto.randomUUID()):app;
  let file=null;
  if(requestedKey&&!sessions.has(key)&&key!==sessionKey){
   try{file=JSON.parse(localStorage.getItem(key))}catch{/* Start with a blank document. */}
  }
  if(editable)editors.set(app,key);
  toggleMenu(false);explorer.hidden=false;
  if(sessionKey!==key){
   if(activeApp)sessions.set(sessionKey,{nodes:[...pane.childNodes],keyHandler:pane.onkeydown,scroll:explorer.scrollTop});
   activeApp=app;sessionKey=key;
   const paint=app==='drawing';
   content.querySelector('#app-name').textContent=apps.find(([id])=>id===app)[1];
   content.querySelector('#location').textContent=paint?'Sketchbook':app==='settings'?'Settings / Personalization':'This PC / Projects';
   pane.onkeydown=null;
   const saved=sessions.get(key);
   if(app==='projects')renderDirectory();
   else if(saved){pane.replaceChildren(...saved.nodes);pane.onkeydown=saved.keyHandler;explorer.scrollTop=saved.scroll}
   else if(editable){pane.replaceChildren();editorBar(app,key,file)}
   else if(app==='terminal')terminal(pane);else if(app==='games')games(pane,art);else if(app==='settings')settings(pane);else renderDirectory();
   if(app==='settings')pane.querySelectorAll('select').forEach(select=>select.value=preferences[select.name]);
  }
  for(const [id,,,key] of apps)
   shell.querySelector('.winbar [data-'+key+']').setAttribute('aria-pressed',String(id===app));
  explorer.querySelector('.path').hidden=app!=='projects';
  if(app==='projects')updateAddress();
  (app==='terminal'?pane.querySelector('.terminal-input'):app==='notepad'?pane.querySelector('textarea'):content.querySelector('#min')).focus();
 }
 for(const [id,,,key] of apps)
  content.querySelectorAll('[data-'+key+']').forEach(button=>button.onclick=()=>launch(id));
 function activeShortcut(){return shell.querySelector('.winbar [aria-pressed="true"]')||start}
 function windowBack(){
  if(activeApp==='projects'){
   if(position>0)travel(position-1);
   else{explorer.hidden=true;content.querySelector('[data-files]').focus()}
   return;
  }
  explorer.hidden=true;activeShortcut().focus();
 }
 content.querySelector('#window-back').onclick=windowBack;
 content.querySelector('#min').onclick=()=>{explorer.hidden=true;activeShortcut().focus()};
 content.querySelector('#dismiss').onclick=()=>{if(activeApp==='projects'){trail=[rootFolder()];position=0;directory=trail[0]}sessions.delete(sessionKey);editors.delete(activeApp);sessionKey='';shell.querySelector('.winbar [aria-pressed=true]')?.setAttribute('aria-pressed','false');activeApp='';explorer.hidden=true;content.querySelector('#project-window').replaceChildren();content.querySelector('[data-files]').focus()};
 const maximize=content.querySelector('#max');
 maximize.onclick=()=>{
  const full=explorer.classList.toggle('maximized');
  maximize.innerHTML=full?'&#x2750;':'&#x25a1;';maximize.setAttribute('aria-label',full?'Restore window':'Maximize window');
 };
 const projectDocs=[
  ['Overview.txt',['summary','problem']],
  ['Implementation.txt',['contribution','approach']],
  ['Results and lessons.txt',['results','lessons']]
 ];
 function fileTree(){
  const root={name:'Home',kind:'Folder',date:'',children:[]};
  function ensureFolder(parent,name){
   let folder=parent.children.find(item=>item.name===name&&item.children);
   if(!folder){folder={name,kind:'Folder',date:'',children:[]};parent.children.push(folder)}
   return folder;
  }
  ensureFolder(root,'Credentials').date='2026-11-26T22:56:28+00:00';
  const projectFolder=ensureFolder(root,'Projects');
  for(const project of projects){
   const folder=ensureFolder(projectFolder,project.name);
   folder.detail=[project.summary,project.language].filter(Boolean).join(' · ');
   for(const [name,fields] of projectDocs){
    folder.children.push({name,kind:'Text document',date:projectFileDate,fields,project});
   }
   folder.children.push({name:'GitHub repository',kind:'Web shortcut',date:projectFileDate,external:project.url});
  }
  for(const item of studentFiles){
   const parent=item.folder.split('/').reduce(ensureFolder,root);
   parent.children.push(item);
  }
  function dateFolder(folder){
   for(const item of folder.children){
    if(item.children)dateFolder(item);
    if(item.date>folder.date)folder.date=item.date;
   }
   return folder.date;
  }
  dateFolder(root);return root;
 }
 function resolveDirectory(){
  return directory.parts.reduce((parent,name)=>parent.children.find(item=>item.name===name),fileTree());
 }
 const dateFormat=new Intl.DateTimeFormat(undefined,{year:'numeric',month:'short',day:'numeric'});
 const timeFormat=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
 function updateAddress(){
  const nav=shell.querySelector('#location');nav.replaceChildren();
  ['Home',...directory.parts].forEach((name,i)=>{
   const last=i===directory.parts.length,crumb=document.createElement(last?'span':'button');
   crumb.textContent=name;crumb.title=name;
   if(last)crumb.setAttribute('aria-current','page');
   else crumb.onclick=()=>visit({parts:directory.parts.slice(0,i)});
   nav.append(crumb);
  });
  nav.scrollLeft=nav.scrollWidth;
  shell.querySelector('#window-forward').disabled=position===trail.length-1;
 }
 function filePreview(item){
  const article=document.createElement('article');article.className='explorer-document';
  const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;article.append(el);return el};
  add('h2',item.title||item.name);
  if(item.fields){
   for(const field of item.fields){add('h3',field[0].toUpperCase()+field.slice(1));add('p',item.project[field])}
  }
  for(const paragraph of item.paragraphs||[])add('p',paragraph);
  if(item.lines)add('pre',item.lines.join('\n')).className='explorer-meme';
  if(item.kind.endsWith('image')){
   const img=document.createElement('img');img.src=item.url;img.alt=item.title;img.className='explorer-photo';article.append(img);
   if(item.credit)add('p',item.credit);
  }
  if(item.kind==='Word document'){
   article.className='word-page';
   const preview=document.createElement('section');preview.className='word-preview';
   const bar=document.createElement('div');bar.className='word-preview-bar';
   const filename=document.createElement('span');filename.textContent=item.name;
   const link=document.createElement('a');link.textContent='Download .docx';link.href=item.url;link.download=item.name;
   bar.append(filename,link);preview.append(bar,article);pane.append(preview);return;
  }
  if(item.source){const link=add('a','Artwork source');link.href=item.source;link.target='_blank';link.rel='noopener'}
  pane.append(article);
 }
 function renderDirectory(){
  updateAddress();pane.replaceChildren();pane.onkeydown=null;explorer.scrollTop=0;
  const here=resolveDirectory(), search=explorer.querySelector('.folder-search');
  search.value=directory.query;search.hidden=!here.children;search.oninput=null;
  if(!here.children){filePreview(here);return}
  const tools=document.createElement('div');tools.className='folder-tools';
  tools.innerHTML='<label>Sort <select aria-label="Sort items"><option value="asc">Name A–Z</option><option value="desc">Name Z–A</option><option value="new">Newest first</option><option value="old">Oldest first</option></select></label><button data-group>Date groups</button><div role="group" aria-label="Folder view"><button data-view="icons">Icons</button><button data-view="details">Details</button></div>';
  const grid=document.createElement('div');grid.className='directory-grid';
  const status=document.createElement('small');status.className='folder-status';status.setAttribute('role','status');
  pane.append(tools,grid,status);
  function row(item){
   const el=document.createElement(item.external?'a':'button');el.className='file-entry';
   if(item.external){el.href=item.external;el.target='_blank';el.rel='noopener'}
   else el.onclick=()=>visit({parts:[...directory.parts,item.name]});
   const icon=document.createElement('i');
   icon.className='glyph '+(item.children?'folder':item.kind==='Word document'?'word-file':item.kind.endsWith('image')?'gallery':'paper');icon.setAttribute('aria-hidden','true');
   const label=document.createElement('span');label.className='entry-name';label.textContent=item.name;
   if(item.detail){const detail=document.createElement('small');detail.className='entry-detail';detail.textContent=item.detail;label.append(detail)}
   const modified=document.createElement('time');modified.dateTime=item.date;
   if(item.date){const date=new Date(item.date);modified.textContent=dateFormat.format(date)+' '+timeFormat.format(date)}
   const type=document.createElement('small');type.className='entry-kind';type.textContent=item.kind;
   el.append(icon,label,modified,type);return el;
  }
  function paint(){
   directory.query=search.value;const term=directory.query.trim().toLowerCase();
   const items=here.children.filter(item=>[item.name,item.kind,item.detail].join(' ').toLowerCase().includes(term));
   items.sort((a,b)=>{
    if(view==='details'&&groupByDate){
     const day=dayKey(b).localeCompare(dayKey(a));if(day)return sort==='old'?-day:day;
    }
    const foldersFirst=Number(Boolean(b.children))-Number(Boolean(a.children));if(foldersFirst)return foldersFirst;
    if(sort==='new'||sort==='old'){
     const diff=new Date(a.date)-new Date(b.date);if(diff)return sort==='new'?-diff:diff;
    }
    return a.name.localeCompare(b.name)*(sort==='desc'?-1:1);
   });
   grid.classList.toggle('folder-details',view==='details');grid.replaceChildren();
   if(view==='details'){
    const header=document.createElement('div');header.className='file-columns';
    header.innerHTML='<span>Name</span><span>Date modified</span><span>Type</span>';grid.append(header);
   }
   let lastDay=null;
   for(const item of items){
    const day=dayKey(item);
    if(view==='details'&&groupByDate&&day!==lastDay){
     const heading=document.createElement('h3');heading.className='date-group';heading.textContent=item.date?dateFormat.format(new Date(item.date)):'Undated';grid.append(heading);lastDay=day;
    }
    grid.append(row(item));
   }
   status.textContent=items.length?items.length+' item'+(items.length===1?'':'s'):term?'No matches':'This folder is empty.';
   tools.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
   tools.querySelector('[data-group]').hidden=view!=='details';
   tools.querySelector('[data-group]').setAttribute('aria-pressed',String(groupByDate));
  }
  function dayKey(item){
   if(!item.date)return '';
   const d=new Date(item.date);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  const select=tools.querySelector('select');select.value=sort;select.onchange=()=>{sort=select.value;paint()};
  tools.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;paint()});
  tools.querySelector('[data-group]').onclick=()=>{groupByDate=!groupByDate;paint()};
  search.oninput=paint;paint();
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
function notepad(host,text=''){
 const area=document.createElement('textarea');area.className='note-paper';area.setAttribute('aria-label','Note text');area.value=text;host.append(area);
 return {
  snapshot:()=>area.value,
  download(name){
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([area.value],{type:'text/plain;charset=utf-8'}));
   a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
 };
}
function drawing(host=content,data,changed=()=>{}) {
 const sketch=data||{ steps: [], index: 0, width: 0, height: 0, ink: '#356447', size: 5, tool: 'pen' };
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
 host.insertAdjacentHTML('beforeend',`<div class="sketch-tools" role="group" aria-label="Sketch tools">
 <div>${button('pen','Pen',true)}${button('eraser','Eraser',true)}
 <input type="color" aria-label="Ink color" title="Ink color" value="${sketch.ink}">
 <select aria-label="Stroke width" title="Stroke width">${[2,5,10,18,28].map(n=>`<option value="${n}">${n} px</option>`).join('')}</select></div>
 <div>${button('undo','Undo')}${button('redo','Redo')}${button('clear','Clear canvas')}</div></div>
 <div class="sketch-stage"><canvas id="drawing" tabindex="0" aria-label="Sketch canvas. Use arrows to move and Shift plus arrows to draw. Home centers the pen."></canvas></div>`);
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
 const size=host.querySelector('select'), color=host.querySelector('input[type=color]');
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
 function append(step){changed();sketch.steps.splice(sketch.index);sketch.steps.push(step);sketch.index++;controls()}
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
 buttons.undo.onclick=()=>{changed();sketch.index--;redraw()};
 buttons.redo.onclick=()=>{changed();sketch.index++;redraw()};
 buttons.clear.onclick=()=>{append({clear:true});white()};
 redraw();
 return {
  snapshot:()=>sketch,
  download(name){
   const a=document.createElement('a');a.download=name;a.href=canvas.toDataURL('image/png');a.click();
  }
 };
}
function terminal(host){
 const prompt='Zek@Garden ~>';
 host.innerHTML=`<section class="terminal-session" aria-label="Portfolio terminal">
 <div class="terminal-log" role="log" aria-label="Terminal output"></div>
 <form class="terminal-line"><label><span aria-hidden="true"></span>
 <input class="terminal-input" aria-label="Terminal command" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label></form></section>`;
 const session=host.querySelector('.terminal-session'), log=session.querySelector('.terminal-log');
 const form=session.querySelector('form'), input=form.querySelector('input');
 form.querySelector('span').textContent=prompt;
 const history=[];
 let index=0,draft='';
 function print(text,kind=''){
  const line=document.createElement('div');
  line.className=kind;line.textContent=text;log.append(line);
 }
 let specimen=null;
 const shelfKey='zek.terminal.herbarium.v1';
 function savedSeeds(){
  const seeds=JSON.parse(localStorage.getItem(shelfKey)||'[]');
  return Array.isArray(seeds)?seeds.filter(s=>typeof s==='string'?s.length<=64:s&&Object.hasOwn(flowers,s.name)&&Number.isInteger(s.variant)):[];
 }
 function legacyFlower(word,target=log){
  if(!word.trim()||word.length>64)return 'Usage: grow <word or phrase, up to 64 characters>';
  const seed=word.trim().normalize('NFC').toLowerCase();
  let state=2166136261;
  for(const char of seed)state=Math.imul(state^char.codePointAt(0),16777619);
  function random(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
  const canvas=document.createElement('canvas');
  canvas.width=360;canvas.height=208;canvas.className='terminal-flower';
  const ctx=canvas.getContext('2d');
  const palettes=[
   ['apricot','#ffa284','#ffcf98'],['lilac','#b399f1','#dfc5ff'],
   ['rose','#ee87a0','#ffc2c3'],['gold','#f4b94b','#ffdf91'],
   ['cornflower','#709ee9','#b5d9ff']
  ];
  const [color,petal,light]=palettes[Math.floor(random()*palettes.length)];
  const petals=5+Math.floor(random()*6),length=10+random()*6,width=3+random()*4;
  const stalks=3+Math.floor(random()*3);
  ctx.fillStyle='#111c20';ctx.fillRect(0,0,360,208);
  for(let i=0;i<225;i++){
   ctx.fillStyle=i%4?'#1d2b2e':'#31413d';ctx.fillRect(random()*360,random()*208,1,1);
  }
  function oval(x,y,rx,ry,angle,fill){
   ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
  }
  for(let i=0;i<stalks;i++){
   const t=i/(stalks-1),x=58+t*244+(random()-.5)*20,y=44+Math.abs(t-.5)*64+random()*18;
   const base=177+(t-.5)*40, bend=(x-base)*.22;
   ctx.beginPath();ctx.moveTo(base,193);ctx.quadraticCurveTo(base+bend,133,x,y);ctx.strokeStyle='#76a28a';ctx.lineWidth=1.7;ctx.stroke();
   for(let j=1;j<=3;j++){
    const u=j*.18,v=1-u,side=(i+j)%2?1:-1;
    const lx=v*v*base+2*v*u*(base+bend)+u*u*x,ly=v*v*193+2*v*u*133+u*u*y;
    oval(lx+side*7,ly-6,11,3.1,-side*.68,j%2?'#658f77':'#94b194');
   }
   const rot=random()*Math.PI,scale=.72+random()*.5;
   for(let j=0;j<petals;j++){
    const a=rot+j*Math.PI*2/petals;
    oval(x+Math.cos(a)*length*.75*scale,y+Math.sin(a)*length*.75*scale,length*scale,width*scale,a,j%3?petal:light);
   }
   oval(x,y,4*scale,4*scale,0,'#e9bd69');oval(x-1,y-1,1.4,1.4,0,'#fff0ab');
  }
  const description=stalks+' '+color+' flowers with '+petals+' petals each';
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',description);
  target.append(canvas);if(target===log)specimen={seed,canvas};
  return seed+'  ·  '+description;
 }
 const flowers={
  tulip:'upright cups and long blade-shaped leaves',
  lavender:'slender spikes of violet buds',
  sunflower:'golden rays around a broad seed head',
  poppy:'crinkled scarlet petals and dark stamens',
  'calla lily':'an ivory trumpet around a golden spadix'
 };
 function grow(arg){
  const name=arg.trim().toLowerCase().replace(/\s+/g,' ');
  if(!Object.hasOwn(flowers,name))return 'Usage: grow <flower>. Available: '+Object.keys(flowers).join(', ')+'.';
  return renderFlower({name,variant:crypto.getRandomValues(new Uint32Array(1))[0]});
 }
 function renderFlower(record,target=log){
  const {name,variant}=record;
  let state=variant;
  function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const canvas=document.createElement('canvas');
  canvas.width=720;canvas.height=416;canvas.className='terminal-flower';
  canvas.style.width='360px';
  const c=canvas.getContext('2d');c.scale(2,2);
  function shape(path,color){c.fillStyle=color;c.fill(new Path2D(path))}
  function oval(x,y,w,h,r,color){
   c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function ring(count,length,width,offset,color){
   for(let j=0;j<count;j++){
    c.save();c.rotate(j*Math.PI*2/count+offset);
    oval(0,-length,length*.3+width,length,0,color);c.restore();
   }
  }
  c.fillStyle='#111d21';c.fillRect(0,0,360,208);
  const count=name==='lavender'?7:name==='sunflower'?2:3;
  const hue=random()*18;
  for(let i=0;i<count;i++){
   const t=(i+.5)/count,x=24+t*312+(random()-.5)*17;
   const y=49+random()*35+Math.abs(t-.5)*28,base=135+90*t;
   c.beginPath();c.moveTo(base,204);c.quadraticCurveTo(base+(x-base)*.23,142,x,y);
   c.lineWidth=name==='sunflower'?3:1.7;c.strokeStyle='#729783';c.stroke();
   c.save();c.translate(.25*base+.5*(base+(x-base)*.23)+.25*x,122+y*.25);
   c.scale(i%2?-1:1,1);
   if(name==='tulip'||name==='calla lily')shape('M0 0 Q-18 -5 -24 -56 Q-8 -41 0 0','#719a85');
   else if(name==='lavender')shape('M0 0 Q-13 -12 -16 -35 Q-7 -24 0 0','#87a79b');
   else shape('M0 0 Q-18 3 -32 -24 Q-8 -28 0 0','#658960');
   c.restore();
   c.save();c.translate(x,y);c.rotate((random()-.5)*.42);
   const scale=.82+random()*.32;c.scale(scale,scale);
   if(name==='tulip'){
    shape('M-15 -23 Q-6 -17 0 -29 Q6 -20 16 -23 Q19 1 1 6 Q-15 4 -15 -23', 'hsl('+ (337+hue)+' 63% 65%)');
    shape('M-15 -23 Q-4 -18 5 -2 Q14 -9 16 -23 Q20 1 1 6 Q-14 4 -15 -23','#de8095');
    shape('M-13 -18 Q-8 -3 1 4 Q-10 2 -13 -18','#ffd1ce');
   }else if(name==='lavender'){
    c.fillStyle='#869f7c';c.fillRect(-.7,-38,1.4,39);
    for(let k=0;k<7;k++){
     const w=4.9-k*.46;
     oval(-w*.7,-k*5,w,2.7,.72,'#a598d8');
     oval(w*.7,-k*5-2,w,2.6,-.72,'#7969af');
    }
    oval(0,-36,2,4,0,'#c4b6eb');
   }else if(name==='sunflower'){
    ring(23,12,0,0,'#da942e');ring(19,11,.1,.12,'#ffd263');
    oval(0,0,12,12,0,'#54392d');
    for(let k=0;k<78;k++){const r=Math.sqrt(k)*1.23,a=k*2.4;oval(Math.cos(a)*r,Math.sin(a)*r,.72,.72,0,k%3?'#96693d':'#d49d55')}
   }else if(name==='poppy'){
    for(let j=0;j<4;j++){
     c.save();c.rotate(j*Math.PI/2+.15*random());
     shape('M0 2 Q-17 -2 -17 -15 Q-16 -21 -11 -19 Q-6 -25 -1 -21 Q7 -25 13 -19 Q20 -9 0 2', ['#c44638','#f17957','#e35542','#fb8968'][j]);c.restore();
    }
    ring(16,2.8,-.15,0,'#3e3034');oval(0,0,2.8,2.8,0,'#92936c');
   }else{
    shape('M1 7 Q-2 -2 -11 -11 Q-25 -26 -7 -24 Q11 -21 17 -38 Q23 -9 8 0 Z','#f7edda');
    shape('M-12 -20 Q-3 -15 4 -2 Q9 -7 13 -17 Q2 -9 -12 -20','#c6bc9e');
    oval(3,-14,2.4,9,.22,'#e9b34f');
    shape('M-9 -18 Q0 -15 7 -5 L2 6 Q0 -3 -9 -18','#fff8e7');
   }
   c.restore();
  }
  const description=name+' · '+flowers[name];
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',description);
  target.append(canvas);if(target===log)specimen={seed:name,record,canvas};return description;
 }
 function keep(){
  if(!specimen)return 'Grow a flower first.';
  try{
   const seeds=savedSeeds();
   const entry=specimen.record||specimen.seed;
   if(seeds.some(s=>typeof entry==='string'?s===entry:s?.name===entry.name&&s.variant===entry.variant))return 'Already in your herbarium.';
   localStorage.setItem(shelfKey,JSON.stringify([...seeds,entry]));
   return 'Pressed “'+specimen.seed+'” into your herbarium.';
  }catch{return 'Browser storage is unavailable. Use export to keep a PNG.'}
 }
 function herbarium(number){
  try{
   const seeds=savedSeeds();
   if(!seeds.length)return 'No pressed flowers yet. Try grow tulip, then press.';
   const action=number.trim().toLowerCase().replace(/\s+/g,' ');
   if(action==='clear')return 'Delete all '+seeds.length+' saved flower'+(seeds.length===1?'':'s')+'? Type herbarium clear confirm to delete.';
   if(action==='clear confirm'){
    try{localStorage.removeItem(shelfKey)}catch{return 'Could not clear the herbarium.'}
    return 'Herbarium cleared.';
   }
   if(action==='view'){
    const gallery=document.createElement('div');
    gallery.className='herbarium-gallery';gallery.setAttribute('role','group');gallery.setAttribute('aria-label','Pressed flowers');
    seeds.forEach((item,i)=>{
     const figure=document.createElement('figure'),caption=document.createElement('figcaption');
     if(typeof item==='string')legacyFlower(item,figure);else renderFlower(item,figure);
     caption.textContent=(i+1)+' · '+(item.name||item);figure.append(caption);gallery.append(figure);
    });
    log.append(gallery);return;
   }
   if(!number)return seeds.map((seed,i)=>(i+1)+'  '+(seed.name||seed)).join('\n')+'\nType herbarium view to see all flowers.';
   if(!/^[1-9]\d*$/.test(number)||!seeds[Number(number)-1])return 'Choose a number listed by herbarium.';
   const item=seeds[Number(number)-1];
   return typeof item==='string'?legacyFlower(item):renderFlower(item);
  }catch{return 'Your herbarium could not be read.'}
 }
 function exportFlower(argument){
  const query=argument.trim().toLowerCase().replace(/\s+/g,' ');
  let flower=specimen;
  if(query){
   let seeds;
   try{seeds=savedSeeds()}catch{return 'Your herbarium could not be read.'}
   if(!seeds.length)return 'Your herbarium is empty. Grow a flower and type press first.';
   const matches=seeds.map((item,i)=>({item,name:item.name||item,number:i+1})).filter(({name,number})=>
    name.toLowerCase().replace(/\s+/g,' ')===query||'#'+number===query);
   if(!matches.length)return 'No saved flower matches that. Type herbarium to see the names and numbers.';
   if(matches.length>1)return 'Choose a saved specimen: '+matches.map(m=>'export #'+m.number).join(' or ')+'.';
   const {item,name}=matches[0],preview=document.createDocumentFragment();
   if(typeof item==='string')legacyFlower(item,preview);else renderFlower(item,preview);
   flower={seed:name,canvas:preview.querySelector('canvas')};
  }
  if(!flower)return 'Grow a flower first, or type export <name> to download a pressed flower.';
  const link=document.createElement('a');link.href=flower.canvas.toDataURL('image/png');
  link.download=(flower.seed.replace(/[^a-z0-9-]+/g,'-').slice(0,50)||'garden-flower')+'.png';link.click();
  return 'PNG ready: '+link.download;
 }
 const commands=new Map([
  ['help',['List commands and what they do.',()=>Array.from(commands,([name,[description]])=>name.padEnd(10)+description).join('\n')]],
  ['whoami',['Meet the person behind this garden.',()=>'Zek · Computer Science at Texas State University, class of 2028.\nApplied Mathematics minor. Interested in AI, machine learning, and painting.']],
  ['projects',['List the projects in File Explorer.',()=>projects.map(p=>p.name).join('\n')||'No projects loaded.']],
  ['project',['Read a project. Usage: project <name>',name=>{
   const p=projects.find(p=>p.name.toLowerCase()===name.toLowerCase());
   return p?[p.name,p.summary,p.url].filter(Boolean).join('\n'):name?'Project not found. Type projects for exact names.':'Usage: project <name>';
  }]],
  ['flowers',['List the species you can grow.',()=>Object.entries(flowers).map(([name,detail])=>name.padEnd(12)+detail).join('\n')]],
  ['grow',['Grow a fresh specimen. Usage: grow <flower>',grow]],
  ['press',['Keep your latest flower in this browser.',keep]],
  ['herbarium',['List pressed flowers. Use herbarium view, herbarium <number>, or herbarium clear.',herbarium]],
  ['export',['Download a PNG: export for the latest flower, or export <name> / export #<number> from your herbarium.',exportFlower]],
  ['art',['Pull a painting from the art book. Optionally add an artist name.',query=>{
   const pool=art.filter(work=>String(work.artist).toLowerCase().includes(query.toLowerCase()));
   if(!pool.length)return query?'No matching artist in the art book.':'The art book is unavailable.';
   const work=pool[Math.floor(Math.random()*pool.length)];
   const img=document.createElement('img');img.className='terminal-art';img.alt=work.title;img.src=work.image;
   log.append(img);return work.title+'\n'+work.artist+' · '+work.date;
  }]],
  ['github',['Show my GitHub address.',()=>'https://github.com/nikolas-AI']],
  ['history',['Show commands from this session.',()=>history.map((line,i)=>(i+1)+'  '+line).join('\n')]],
  ['clear',['Clear the terminal screen.',()=>{log.replaceChildren()}]]
 ]);
 print('Z-Terminal','terminal-title');
 print("Try 'grow tulip', or type 'help' for all commands.'",'terminal-hint');
 form.onsubmit=event=>{
  event.preventDefault();
  const line=input.value.trim();input.value='';
  if(!line)return;
  history.push(line);index=history.length;draft='';
  print(prompt+' '+line,'terminal-echo');
  const [,name,args]=line.match(/^(\S+)\s*(.*)$/);
  const cmd=commands.get(name.toLowerCase());
  const result=cmd?cmd[1](args):'Unknown command: '+name+'. Type help for commands.';
  if(result)print(result);
  input.scrollIntoView({block:'nearest'});
 };
 input.onkeydown=event=>{
  if(event.key==='Tab'&&!event.shiftKey&&input.value.trim()&&!/\s/.test(input.value)){
   const matches=[...commands.keys()].filter(name=>name.startsWith(input.value.toLowerCase()));
   if(matches.length===1&&input.value!==matches[0]){
    event.preventDefault();input.value=matches[0]+' ';return;
   }
  }
  if(!['ArrowUp','ArrowDown'].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  if(index===history.length)draft=input.value;
  index=Math.max(0,Math.min(history.length,index+(event.key==='ArrowUp'?-1:1)));
  input.value=history[index]??draft;input.setSelectionRange(input.value.length,input.value.length);
 };
 session.onclick=e=>{if(e.target!==input&&!window.getSelection()?.toString())input.focus()};
}
function contact(){content.innerHTML=`<p class="eyebrow">Keep in touch</p><h2>Let’s compare notes.</h2><p class="lede">Interested in intelligent systems, mathematics, building software, or a painting worth looking at?</p><div class="links"><a class="primary" href="https://github.com/nikolas-AI" target="_blank" rel="noopener">Find me on GitHub</a><a class="primary" href="https://www.linkedin.com/in/prashant-subedi" target="_blank" rel="noopener">Connect on LinkedIn</a></div><button data-open="resume">View résumé information</button>`}
function resume(){content.innerHTML=`<h2>Zek</h2><p class="lede">Computer Science undergraduate · Applied Mathematics minor</p><h3>Education</h3><p>Texas State University<br>Expected graduation: 2028</p><h3>Interests</h3><p>Artificial intelligence, machine learning, mathematics, and building software.</p><h3>Selected work</h3><p>${projects.slice(0,3).map(p=>escape(p.name)).join(' · ')}</p><p><a href="https://github.com/nikolas-AI">github.com/nikolas-AI</a></p><p class="muted">This is an education and project summary. A full résumé has not been supplied yet.</p><button id="download-summary" class="primary">Download profile summary</button>`;document.querySelector('#download-summary').onclick=()=>{const text='ZEK\n\nEDUCATION\nTexas State University\nComputer Science undergraduate\nMinor in Applied Mathematics\nExpected graduation: 2028\n\nINTERESTS\nArtificial intelligence, machine learning, mathematics, software, paintings, flowers.\n\nPROJECTS\n'+projects.map(p=>p.name+'\n'+p.url).join('\n\n')+'\n\nGitHub: https://github.com/nikolas-AI\n\nProfile summary; not a full resume.';const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='Zek-profile-summary.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}}
function guide(){content.innerHTML=`
 <h2>A little guide</h2>
 <p>Drag to look around. Scroll, pinch, or use + and − to zoom. Come closer to the desk and the object labels appear.</p>
 <h3>On the desk</h3>
 <p>Flip through the art book or open the stack of research papers. Click the brass lamp to light the pages. The yellow sticky pad is for messages to me. You can sign yours or leave it anonymous.</p>
 <div class="links"><button data-open="projects">Open laptop</button><button data-open="about">Leave a note</button><button data-open="art">Open art book</button><button data-open="research">Read research</button></div>
 <h3>Inside the laptop</h3>
 <p>Open <strong>File Explorer → Projects</strong> to see what I’ve built. The other folders hold coursework, pictures, and a few things I still need to sort.</p>
 <p>Write in Notepad or draw in Sketchbook. <strong>Save</strong> puts your file on this laptop’s desktop for your next visit in the same browser. <strong>Download</strong> gives you a copy on your device.</p>
 <p>Try <code>grow lavender</code> in Terminal. If you like the flower, type <code>press</code> to keep it and <code>herbarium view</code> to see your collection. Type <code>help</code> for more commands.</p>
 <h3>After dark</h3>
 <p>The moon in the upper-right turns the garden to night. Stay a little while and you might see a comet. The laptop has its own light and dark modes in Settings.</p>
 <h3>Using a keyboard</h3>
 <p>Tab to a control and press Enter to use it. With the garden view focused, use ← and → to rotate. In the art book, those keys turn the pages. Escape closes the guide or the open desk item.</p>`}

