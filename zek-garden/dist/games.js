export function createMemoryGame(pairs, random = Math.random) {
 const deck = Array.from({length:pairs * 2}, (_, i) => i % pairs);
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const matched=new Set();let open=[],moves=0;
 return {
  deck, matched,
  get moves(){return moves},
  get complete(){return matched.size===deck.length},
  flip(index){
   if(!Number.isInteger(index)||index<0||index>=deck.length||matched.has(index)||open.includes(index)||open.length===2)return null;
   open.push(index);
   if(open.length===1)return {type:'first'};
   moves++;
   const cards=[...open];
   if(deck[open[0]]===deck[open[1]]){cards.forEach(i=>matched.add(i));open=[];return {type:'match',cards}}
   return {type:'miss',cards};
  },
  conceal(){open=[]}
 };
}

const icons={
 controller:'<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M19 19h26c7 0 11 7 13 23 1 9-6 12-11 6l-7-7H24l-7 7C12 54 5 51 6 42c2-16 6-23 13-23Z" fill="#c6f19d" stroke="#ffffff" stroke-width="3"/><path d="M18 26v14m-7-7h14" stroke="#0f1f10" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="29" r="3" fill="#fff0c0"/><circle cx="50" cy="36" r="3" fill="#77dfcb"/></svg>',
 back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>',
 cards:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="6" y="6" width="26" height="34" rx="5" transform="rotate(-12 19 23)" fill="#7c9d74"/><rect x="17" y="10" width="25" height="34" rx="5" fill="#f6dfac"/><path d="m29 19 7 8-7 8-6-8Z" fill="#24452b"/></svg>',
 trophy:'<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M20 10h24v20c0 17-24 17-24 0Z" fill="#f2ce7d"/><path d="M20 15H9v9c0 9 8 12 14 12m21-21h11v9c0 9-8 12-14 12M32 43v10m-12 3h24" stroke="#f2ce7d" stroke-width="5" stroke-linecap="round"/></svg>'
};

export function games(host,art=[]){
 const fallback=[
  {title:'The Great Wave',artist:'Katsushika Hokusai',image:'images/hokusai.jpg'},
  {title:'The Bedroom',artist:'Vincent van Gogh',image:'images/van-gogh.jpg'},
  {title:'Water Lilies',artist:'Claude Monet',image:'images/monet.jpg'},
  {title:'Nocturne',artist:'James McNeill Whistler',image:'images/whistler.jpg'}
 ];
 const works=(art.length>=12?art:fallback).slice(0,12);
 // Local crops keep the fallback playable if the artwork catalogue is unavailable.
 while(works.length<12){const i=works.length;works.push({...fallback[i%4],title:fallback[i%4].title+' / detail '+Math.floor(i/4),position:i<8?'15% 30%':'85% 70%',scale:true})}
 host.innerHTML=`<section class="arcade" aria-label="Games">
  <section class="arcade-library" data-enter>
   <header class="arcade-bar"><span class="arcade-brand">${icons.controller}<strong>Games</strong></span><span class="arcade-tag">Zek's desktop</span></header>
   <div class="arcade-intro"><h2>Your game library</h2><p>Memory Match is ready to play. 2048 is next.</p></div>
   <div class="arcade-shelf">
    <button type="button" class="game-tile memory-tile" data-play>
     <div class="game-cover"><img class="memory-key-art" src="images/hokusai.jpg" alt="The Great Wave by Katsushika Hokusai" data-source="Wikimedia Commons" data-subject="Memory Match artwork"></div>
     <div class="game-tile-info"><span class="game-genre">Picture puzzle</span><h3>Memory Match</h3><p>Match paintings across 6, 8, or 12 pairs.</p><span class="game-launch">Play Memory Match <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7 4 8 6-8 6Z" fill="currentColor"/></svg></span></div>
    </button>
    <article class="game-tile numbers-tile" aria-label="2048, coming soon">
     <div class="game-cover number-cover" aria-hidden="true"><div class="number-mosaic"><span>2</span><span>4</span><span>8</span><span>16</span><span>32</span><span>64</span><span>128</span><span>256</span><span>2048</span></div></div>
     <div class="game-tile-info"><span class="game-genre">Number puzzle</span><h3>2048</h3><p>Slide tiles and combine matching numbers.</p><span class="game-soon">Coming soon</span></div>
    </article>
   </div><footer class="arcade-footer">Artwork from the garden's art book. Scores saved in this browser.</footer>
  </section>
  <section class="match-screen" hidden aria-label="Memory Match">
   <div class="match-topbar"><button type="button" data-library>${icons.back}Library</button><span>Memory Match <small> / Paintings</small></span><button type="button" data-sound aria-pressed="false">Sound off</button></div>
   <div class="match-heading"><div><h2>Memory Match</h2></div><div class="match-controls"><label>Board size<select aria-label="Board size"><option value="6">6 pairs</option><option value="8" selected>8 pairs</option><option value="12">12 pairs</option></select></label><button type="button" data-restart>Restart game</button></div></div>
   <div class="match-playfield"><div class="match-table"><div class="match-board" role="group" aria-label="Memory cards"></div><section class="match-win" hidden aria-label="Game completed">${icons.trophy}<h3>All pairs found</h3><p data-result></p><button type="button" data-again>Play again</button><button type="button" data-finish>Back to library</button></section></div>
   <aside class="match-hud" aria-label="Round progress"><div class="round-label">This round</div><div><span>Moves</span><strong data-moves>0</strong></div><div><span>Pairs found</span><strong data-pairs>0 / 8</strong></div><div><span>Best moves</span><strong data-best>--</strong></div><div class="match-progress"><span>Board cleared</span><progress value="0" max="8" aria-label="Pairs collected"></progress></div><p class="round-instruction">Turn over two cards.<br>Find every matching pair.</p></aside></div>
   <div class="match-bottom"><p class="match-status" role="status" aria-live="polite">Choose your first card.</p><span>Tab to move / Enter to flip</span></div>
   <details class="match-help"><summary>How to play &amp; artwork credits</summary><p>Click or tap two cards to reveal their paintings. Matching pairs stay face up. Clear the board in as few moves as possible. Use Tab and Enter with a keyboard. Your round stays in memory when you return to the library or switch apps. Best scores are saved in this browser.</p><div data-credits></div></details>
  </section></section>`;
 const root=host.querySelector('.arcade'),library=root.querySelector('.arcade-library'),screen=root.querySelector('.match-screen'),board=root.querySelector('.match-board'),select=root.querySelector('select'),status=root.querySelector('.match-status'),win=root.querySelector('.match-win');
 let game=null,buttons=[],pending=null,best=null,roundWorks=[],sound=false,audio=null;
 const storageKey=()=>`zek.games.memory.art.best.${select.value}`;
 function tone(matched){
  if(!sound)return;
  try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);osc.type='sine';osc.frequency.setValueAtTime(matched?660:330,audio.currentTime);if(matched)osc.frequency.setValueAtTime(880,audio.currentTime+.10);gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22);osc.start();osc.stop(audio.currentTime+.23)}catch{}
 }
 function stats(){
  root.querySelector('[data-moves]').textContent=game.moves;
  root.querySelector('[data-pairs]').textContent=`${game.matched.size/2} / ${game.deck.length/2}`;
  root.querySelector('[data-best]').textContent=best===null?'--':best;
  const progress=root.querySelector('progress');progress.max=game.deck.length/2;progress.value=game.matched.size/2;
 }
 function show(index,visible){
  const button=buttons[index],work=roundWorks[game.deck[index]],matched=game.matched.has(index);
  button.classList.toggle('is-flipped',visible);button.classList.toggle('is-matched',matched);
  button.setAttribute('aria-label',`Card ${index+1}: ${visible?work.title+(matched?', matched':', revealed'):'face down'}`);
  button.setAttribute('aria-disabled',String(visible));
 }
 function start(){
  clearTimeout(pending);pending=null;win.hidden=true;
  game=createMemoryGame(Number(select.value));roundWorks=works.slice(0,Number(select.value));best=null;
  try{const value=Number(localStorage.getItem(storageKey()));if(Number.isInteger(value)&&value>=game.deck.length/2)best=value}catch{}
  board.replaceChildren();board.dataset.pairs=select.value;
  buttons=game.deck.map((value,index)=>{
   const work=roundWorks[value],button=document.createElement('button');button.type='button';button.className='match-card';
   button.innerHTML=`<span class="match-card-inner" aria-hidden="true"><span class="match-card-back"><span class="card-ornament">${icons.cards}</span></span><span class="match-card-front"><span class="art-fallback"></span><img alt="" draggable="false"><span class="match-seal">Matched</span></span></span>`;
   button.querySelector('.art-fallback').textContent=work.title;
   const img=button.querySelector('img');img.src=work.image;img.style.objectPosition=work.position||'center';if(work.scale)img.style.transform='scale(1.65)';img.onerror=()=>img.hidden=true;
   button.onclick=()=>{
    const result=game.flip(index);if(!result)return;show(index,true);tone(result.type==='match');
    if(result.type==='first')status.textContent='Choose a second card.';
    if(result.type==='miss'){
     status.textContent='No match. Remember these paintings.';
     pending=setTimeout(()=>{result.cards.forEach(i=>show(i,false));game.conceal();pending=null;status.textContent='Choose another card.'},1100);
    }
    if(result.type==='match'){
     result.cards.forEach(i=>show(i,true));status.textContent=`Collected: ${work.title}.`;
     if(game.complete){
      const record=best===null||game.moves<best;let saved=true;
      if(record){best=game.moves;try{localStorage.setItem(storageKey(),String(best))}catch{saved=false}}
      const message=`${game.deck.length/2} pairs in ${game.moves} moves.${record?' A new personal best.':''}${saved?'':' Score storage is unavailable.'}`;
      status.textContent=message;root.querySelector('[data-result]').textContent=message;win.hidden=false;win.querySelector('button').focus();
     }
    }stats();
   };board.append(button);return button;
  });
  buttons.forEach((_,i)=>show(i,false));stats();status.textContent='Choose your first card. Take your time.';
  const credits=root.querySelector('[data-credits]');credits.replaceChildren();
  roundWorks.forEach(work=>{const p=document.createElement('p');p.textContent=work.title+' / '+work.artist;if(work.source){const a=document.createElement('a');a.href=work.source;a.target='_blank';a.rel='noopener';a.textContent='Source';p.append(' ',a)}credits.append(p)});
 }
 function openGame(){library.hidden=true;screen.hidden=false;if(!game)start();root.querySelector('[data-library]').focus()}
 function openLibrary(){screen.hidden=true;library.hidden=false;root.querySelector('[data-play]').focus();root.querySelector('.game-launch').firstChild.textContent=game&&!game.complete?'Resume Memory Match ':'Play Memory Match '}
 root.querySelector('[data-play]').onclick=openGame;
 root.querySelector('[data-library]').onclick=openLibrary;root.querySelector('[data-finish]').onclick=openLibrary;
 root.querySelector('[data-restart]').onclick=start;root.querySelector('[data-again]').onclick=()=>{start();buttons[0].focus()};select.onchange=start;
 root.querySelector('[data-sound]').onclick=event=>{sound=!sound;event.currentTarget.setAttribute('aria-pressed',String(sound));event.currentTarget.textContent=sound?'Sound on':'Sound off';if(sound)tone(true)};
}

