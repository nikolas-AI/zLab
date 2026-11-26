import * as THREE from './vendor/three.module.js';
const mount=document.querySelector('#world'), labels=document.querySelector('#hotspots');
try{
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.setClearColor(0xffffff,0);mount.append(renderer.domElement);document.querySelector('#loading').hidden=true;
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xffffff,19,35);const camera=new THREE.PerspectiveCamera(34,1,.1,70);const target=new THREE.Vector3(0,1,0);let zoom=1, elevation=1, angle=.13,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const skyLight=new THREE.HemisphereLight(0xffffff,0xb2b9a0,2.8);scene.add(skyLight);const sun=new THREE.DirectionalLight(0xfff4db,3.1);sun.position.set(-5,10,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;scene.add(sun);
const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});const green=mat('#456a30'),lightGreen=mat('#6c863c'),stemMat=mat('#496a31');const wood=mat('#c1a07c'),edge=mat('#855b35'),metal=mat('#c3c7c1',.35),black=mat('#202c29');
const grain=document.createElement('canvas');grain.width=512;grain.height=256;const gc=grain.getContext('2d');gc.fillStyle='#c6a17a';gc.fillRect(0,0,512,256);for(let i=0;i<170;i++){const y=i*1.6;gc.strokeStyle=i%3?'#98724a28':'#e7ccaa55';gc.lineWidth=.5+(i%4)*.25;gc.beginPath();gc.moveTo(0,y);for(let x=0;x<=512;x+=8)gc.lineTo(x,y+Math.sin(x*.014+i)*2+Math.sin(x*.06+i)*.4);gc.stroke()}const grainMap=new THREE.CanvasTexture(grain);grainMap.colorSpace=THREE.SRGBColorSpace;wood.map=grainMap;wood.color.set('#ffffff');
function mesh(geo,material,x=0,y=0,z=0,parent=scene){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(w,h,d,m,x,y,z,p=scene){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p)}
function sphere(x,y,z,s,m,p=scene){return mesh(new THREE.SphereGeometry(s,10,7),m,x,y,z,p)}
const groundMaterial=mat('#ffffff');groundMaterial.transparent=true;groundMaterial.depthWrite=false;
mesh(new THREE.PlaneGeometry(200,200),groundMaterial,0,-.04,0).rotation.x=-Math.PI/2;
const daylight=new THREE.Color(0xffffff),moonlight=new THREE.Color(0xacc8ff);
const warmSun=new THREE.Color(0xfff4db),nightFog=new THREE.Color(0x17263a);
let dusk=document.documentElement.dataset.appearance==='night'?1:0;
function lightGarden(delta){
 const target=document.documentElement.dataset.appearance==='night'?1:0;
 dusk=reduce.matches?target:THREE.MathUtils.damp(dusk,target,4,delta/1000);
 groundMaterial.opacity=1-dusk;
 scene.fog.color.lerpColors(daylight,nightFog,dusk);
 skyLight.color.lerpColors(daylight,moonlight,dusk);
 skyLight.intensity=2.8-1.45*dusk;
 sun.color.lerpColors(warmSun,moonlight,dusk);
 sun.intensity=3.1-1.6*dusk;
}
const island=mesh(new THREE.CylinderGeometry(3.85,3.72,.065,80),mat('#627247'),0,.0,.2);island.scale.z=.8;
// Curved botanical surfaces, shared between instances for a light GPU footprint.
let seed=57;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
const windTime={value:0};
function windMaterial(material){
 const moving=material.clone();
 moving.onBeforeCompile=shader=>{
  shader.uniforms.breezeTime=windTime;
  shader.vertexShader='uniform float breezeTime;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vec4 gardenPoint=modelMatrix*instanceMatrix*vec4(transformed,1.);
   float height=max(0.,gardenPoint.y-.08);
   float phase=breezeTime*1.75-gardenPoint.x*.88-gardenPoint.z*.46;
   float gust=.14*sin(phase)+.064*sin(phase*.52+.8)+.025*sin(phase*2.1);
   vec3 bend=.82*vec3(gust,-.28*gust*gust,.36*gust)*height*height;
   mvPosition.xyz+=(viewMatrix*vec4(bend,0.)).xyz;
   gl_Position=projectionMatrix*mvPosition;
  `);
 };
 return moving;
}
function bladeGeometry(width,length,cup,leaf=false){
 const vertices=[],uv=[],indices=[],rows=12,cols=8;
 for(let i=0;i<=rows;i++){const t=i/rows;const profile=Math.pow(Math.sin(Math.PI*t),leaf?.85:.48);
  for(let j=0;j<=cols;j++){const q=j/cols*2-1;vertices.push(q*width*profile,length*t,(leaf?cup*t*t:cup*(.65*Math.sin(Math.PI*t)-.8*t*t))+q*q*width*.42*profile+Math.cos(q*9)*.003*profile+Math.sin(t*15+q*4)*.006*Math.abs(q)*profile);uv.push(j/cols,t)}}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){let n=i*(cols+1)+j;indices.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const petalGeo=bladeGeometry(.066,.25,.065),daisyGeo=bladeGeometry(.026,.22,.025),leafGeo=bladeGeometry(.065,.36,.055,true);
const stemGeo=new THREE.CylinderGeometry(.007,.011,1,6);
const petalColors=['#ed9fa9','#dd634e','#efbb42','#fff8e8','#b75177','#f5b184'];
const petalMats=petalColors.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.66,side:THREE.DoubleSide}));
const leafMats=['#365b2b','#537b36','#759044'].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.85,side:THREE.DoubleSide}));
const pollenGeometry=new THREE.SphereGeometry(.007,5,4),diskGeometry=new THREE.SphereGeometry(1,12,8);const centerMat=mat('#80602b');const pollenMat=mat('#d5a338');
function segment(a,b,material,parent){const d=b.clone().sub(a);const m=mesh(stemGeo,material,...a.clone().add(b).multiplyScalar(.5).toArray(),parent);m.scale.y=d.length();m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());}
function flower(x,z,height,color,scale=1,parent=scene,petalMaterial=petalMats[color]){
 const g=new THREE.Group();g.position.set(x,.08,z);parent.add(g);const lean=(rnd()-.5)*.17;
 const bend=new THREE.Vector3(lean*.35,height*.48,.025),tip=new THREE.Vector3(lean,height,0);
 segment(new THREE.Vector3(),bend,stemMat,g);segment(bend,tip,stemMat,g);
 for(let j=0;j<3;j++){const leaf=mesh(leafGeo,leafMats[j%3],lean*.5,height*(.2+j*.19),0,g);leaf.rotation.set(.45+j*.25,j*2.4+x,-.7);leaf.scale.setScalar(.7+rnd()*.45)}
 const head=new THREE.Group();head.position.copy(tip);head.rotation.set((rnd()-.5)*.45,rnd()*6.28,(rnd()-.5)*.35);head.scale.setScalar(scale);g.add(head);
 const daisy=color===3,count=daisy?15:color===4?8:10,layers=daisy?1:2;
 for(let ring=0;ring<layers;ring++)for(let k=0;k<count;k++){const a=k/count*Math.PI*2+ring*.25;const petal=mesh(daisy?daisyGeo:petalGeo,petalMaterial,0,ring*.012,0,head);petal.rotation.order="YXZ";petal.rotation.set(1.43-ring*.30+.07*Math.sin(a*3+x),a,.06*Math.cos(k*2.4));petal.scale.setScalar((ring?.77:1)*(.96+.06*Math.sin(k*2.4+x)))}
 const center=mesh(diskGeometry,centerMat,0,.012,0,head);center.scale.setScalar(daisy?.052:.041);center.scale.y*=.55;
 for(let k=0;k<9;k++){const a=k*2.399,r=.012*Math.sqrt(k);const pollen=mesh(pollenGeometry,pollenMat,Math.cos(a)*r,.034,Math.sin(a)*r,head)}
 return g;
}
// Drift planting: species share small neighborhoods, with an open approach to the chair.
const beds=Array.from({length:13},(_,i)=>{const a=i/13*Math.PI*2;return{x:Math.cos(a)*2.8,z:Math.sin(a)*2.1+.2,color:i%6}});
for(let i=0;i<270;i++){const bed=beds[i%beds.length],x=bed.x+(rnd()-.5)*1.55,z=bed.z+(rnd()-.5)*1.2;if(x*x/15+((z-.2)**2)/9>1)continue;if(Math.abs(x)<1.72&&z>-.95&&z<1.2)continue;if(z>1&&Math.abs(x)<.85)continue;let h=.35+rnd()*.55+(z<-.8?.25:0);const f=flower(x,z,h,bed.color,.65+rnd()*.5);f.userData.wind=true}
for(let i=0;i<310;i++){const a=rnd()*Math.PI*2,r=2+rnd()*1.8,x=Math.cos(a)*r,z=Math.sin(a)*r*.78+.2;if(z>1&&Math.abs(x)<.85)continue;const leaf=mesh(leafGeo,leafMats[i%3],x,.07,z);leaf.scale.setScalar(.65+rnd()*.8);leaf.rotation.set((rnd()-.5)*.8,a,(rnd()-.5)*1.5)}
// Low hosta rosettes and airy seed grasses at the edges of the flower beds.
const hostaBlade=bladeGeometry(.12,.49,.13,true);
const grassBlade=bladeGeometry(.013,.66,.18,true);
const seedSpike=new THREE.SphereGeometry(1,8,6);
const straw=mat('#b79859');
for(const [x,z,grass] of [[-2.8,.85,false],[2.55,1.35,false],[-1.8,-1.65,false],
 [2.8,-.9,true],[-2.7,-1.1,true],[1.8,1.75,true]]){
 const clump=new THREE.Group();clump.position.set(x,.08,z);clump.userData.wind=true;scene.add(clump);
 const blades=grass?17:11;
 for(let i=0;i<blades;i++){
  const blade=mesh(grass?grassBlade:hostaBlade,leafMats[i%3],0,0,0,clump);
  blade.rotation.order='YXZ';blade.rotation.set((grass?.12:.42)+rnd()*.62,i*2.4,0);
  blade.scale.setScalar(.76+rnd()*.48);
 }
 if(grass)for(let i=0;i<5;i++){
  const tip=new THREE.Vector3(Math.cos(i*2.4)*.22,.72+rnd()*.22,Math.sin(i*2.4)*.22);
  segment(new THREE.Vector3(),tip,stemMat,clump);
  const plume=mesh(seedSpike,straw,...tip.toArray(),clump);
  plume.scale.set(.023,.09,.023);plume.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tip.clone().normalize());
 }
}
// Desk, tapered legs, and a chair.
box(3.15,.13,1.5,wood,0,1.45,0);box(3.1,.035,1.48,edge,0,1.38,0);for(const x of [-1.32,1.32])for(const z of [-.55,.55]){const leg=box(.1,1.36,.1,wood,x,.7,z);leg.rotation.z=x>0?-.04:.04}
const chair=new THREE.Group();chair.position.set(0,0,1.25);scene.add(chair);box(.85,.13,.85,wood,0,.69,0,chair);for(const x of [-.32,.32])for(const z of [-.32,.32])box(.055,.68,.055,edge,x,.34,z,chair);box(.85,.55,.07,wood,0,1.12,.38,chair);box(.06,.45,.06,edge,-.36,.91,.38,chair);box(.06,.45,.06,edge,.36,.91,.38,chair);
const laptop=new THREE.Group();laptop.position.set(-.12,1.53,-.17);laptop.rotation.y=-.08;scene.add(laptop);box(.95,.04,.66,metal,0,0,0,laptop);box(.78,.012,.29,black,0,.025,-.04,laptop);for(let row=0;row<4;row++)for(let col=0;col<12;col++)box(.046,.006,.045,mat('#77827c'),-.35+col*.064,.034,-.14+row*.065,laptop);box(.3,.005,.13,mat('#a2aaa3'),0,.025,.2,laptop);
const lid=new THREE.Group();lid.position.set(0,.03,-.3);lid.rotation.x=-.18;laptop.add(lid);box(.96,.65,.035,black,0,.31,0,lid);
const screenCanvas=document.createElement('canvas');
screenCanvas.width=800;screenCanvas.height=500;
const ctx=screenCanvas.getContext('2d');
const screenTexture=new THREE.CanvasTexture(screenCanvas);
screenTexture.colorSpace=THREE.SRGBColorSpace;
const screen=mesh(new THREE.PlaneGeometry(.86,.54),new THREE.MeshBasicMaterial({map:screenTexture,toneMapped:false}),0,.32,.021,lid);
const wallpaper=new Image();
let screenPrefs={};
try{screenPrefs=JSON.parse(localStorage.getItem('zek.desktop')||'{}')||{}}catch{}
function paintScreen(){
 const {background='Bloom',theme='Light',alignment='Center',clock='12-hour'}=screenPrefs;
 const dark=theme==='Dark';
 const colors=background==='Midnight'?['#0b1635','#635586']:background==='Meadow'?['#16493c','#c5dab2']:['#3275c5','#b9dafa'];
 const gradient=ctx.createLinearGradient(0,0,800,500);
 gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[1]);ctx.fillStyle=gradient;ctx.fillRect(0,0,800,500);
 if(background==='Bloom'&&wallpaper.naturalWidth){
  const scale=Math.max(800/wallpaper.width,500/wallpaper.height);
  ctx.drawImage(wallpaper,(800-wallpaper.width*scale)/2,(500-wallpaper.height*scale)/2,wallpaper.width*scale,wallpaper.height*scale);
 }
 function icon(index,x,y){
  if(index===0){ctx.fillStyle='#e9a525';ctx.fillRect(x,y,11,7);ctx.fillStyle='#ffd46b';ctx.fillRect(x,y+4,24,16)}
  else if(index===1){ctx.fillStyle='#df82a0';ctx.beginPath();ctx.ellipse(x+12,y+10,13,9,-.5,0,Math.PI*2);ctx.fill()}
  else{ctx.fillStyle='#63788c';ctx.font='24px Segoe UI Symbol, sans-serif';ctx.fillText(String.fromCharCode(9881),x+12,y+19)}
 }
 ctx.textAlign='center';
 ['File Explorer','Sketchbook','Settings'].forEach((name,i)=>{icon(i,22,12+54*i);ctx.fillStyle='#fff';ctx.font='12px Segoe UI,sans-serif';ctx.fillText(name,34,46+54*i)});
 ctx.fillStyle=dark?'#282b31':'#e6eff8';ctx.fillRect(0,464,800,36);
 const start=alignment==='Left'?14:334;ctx.fillStyle='#0786db';
 for(let i=0;i<4;i++)ctx.fillRect(start+i%2*9,474+Math.floor(i/2)*9,8,8);
 for(let i=0;i<3;i++)icon(i,start+32+i*32,471);
 const now=new Date();ctx.textAlign='right';ctx.fillStyle=dark?'white':'#233449';ctx.font='11px Segoe UI,sans-serif';
 ctx.fillText(now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:clock==='12-hour'}),790,479);
 ctx.fillText(now.toLocaleDateString([],{month:'numeric',day:'numeric'}),790,493);
 screenTexture.needsUpdate=true;
}
wallpaper.onload=paintScreen;wallpaper.src='images/desktop.webp';paintScreen();
addEventListener('laptop-preferences',event=>{screenPrefs=event.detail;paintScreen()});
function book(x,z,w,d,color,angle=0){const g=new THREE.Group();g.position.set(x,1.55,z);g.rotation.y=angle;g.userData.page=x<-.8?'about':z<0?'research':'art';scene.add(g);box(w,.065,d,mat(color),0,0,0,g);box(w-.025,.04,d-.025,mat('#f2edda'),.005,.005,0,g);box(w,.012,d,mat(color),0,.035,0,g);return g}
const stickyPad=new THREE.Group();stickyPad.userData.page='about';stickyPad.position.set(-1.02,1.45+.13/2+.009/2,.13);stickyPad.rotation.y=-.12;scene.add(stickyPad);
for(let i=0;i<5;i++)box(.43,.009,.43,mat(i===4?'#ffed98':i%2?'#ead078':'#f7df88'),i*.001,i*.009,0,stickyPad);
book(1.03,.18,.55,.67,'#b85e3e',.14);const papers=book(.93,-.49,.5,.37,'#e6e5d7',-.1);for(let i=0;i<4;i++){let p=box(.49,.008,.36,mat('#fcfbf4'),.93,1.6+i*.012,-.49);p.rotation.y=-.1+i*.025}for(let i=0;i<5;i++)box(.33,.001,.006,mat('#a8afa6'),.92,1.65,-.57+i*.03);
// Brass reading lamp, tucked behind the research stack.
const lamp=new THREE.Group();
lamp.position.set(1.39,1.516,-.56);lamp.userData.page='lamp';scene.add(lamp);
const brass=new THREE.MeshStandardMaterial({color:'#b39a66',metalness:.48,roughness:.32});
const enamel=mat('#28594c',.32);
function turned(profile,material,x,y){
 const geometry=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),36);
 return mesh(geometry,material,x,y,0,lamp);
}
turned([[.001,0],[.128,0],[.133,.016],[.125,.035],[.085,.05],[.037,.057],[.001,.057]],brass,0,0);
const arm=new THREE.CatmullRomCurve3([[0,.045,0],[0,.37,0],[-.015,.56,0],[-.09,.63,0],[-.19,.61,0],[-.22,.545,0]].map(v=>new THREE.Vector3(...v)));
mesh(new THREE.TubeGeometry(arm,28,.015,10,false),brass,0,0,0,lamp);
const shade=turned([[.178,0],[.181,.012],[.153,.051],[.105,.101],[.059,.132],[.032,.144],[.001,.144]],enamel,-.22,.404);
shade.rotation.z=-.22;
const lining=new THREE.MeshStandardMaterial({color:'#f7ddae',emissive:'#ffbe68',side:THREE.DoubleSide});
const inner=turned([[.001,.137],[.055,.125],[.102,.094],[.148,.044],[.175,.004]],lining,-.22,.404);
inner.rotation.z=shade.rotation.z;
const rim=mesh(new THREE.TorusGeometry(.178,.006,8,40),brass,-.22,.404,0,lamp);
rim.rotation.order='ZXY';rim.rotation.x=Math.PI/2;rim.rotation.z=shade.rotation.z;
const bulbMaterial=new THREE.MeshStandardMaterial({color:'#fff1ce',emissive:'#ffcc83'});
const bulb=sphere(-.22,.432,0,.041,bulbMaterial,lamp);bulb.scale.y=1.22;
const readingLight=new THREE.SpotLight(0xffd297,0,1.7,.87,.63,2);
readingLight.position.set(-.23,.399,0);readingLight.target.position.set(-.43,.065,.08);
lamp.add(readingLight,readingLight.target);
let lampOn=document.documentElement.dataset.appearance==='night';
try{const saved=localStorage.getItem('zek.reading-lamp');if(saved!==null)lampOn=saved==='on'}catch{}
let glow=Number(lampOn);
function setLampGlow(delta){
 glow=reduce.matches?Number(lampOn):THREE.MathUtils.damp(glow,Number(lampOn),10,delta/1000);
 readingLight.intensity=glow*.84;bulbMaterial.emissiveIntensity=glow*2.4;lining.emissiveIntensity=glow*.68;
}
const vase=mesh(new THREE.LatheGeometry([new THREE.Vector2(.075,0),new THREE.Vector2(.12,.07),new THREE.Vector2(.09,.23),new THREE.Vector2(.045,.29),new THREE.Vector2(.05,.31)],24),mat('#e5e4d4',.25),-1.25,1.54,-.48);
// Place each cut stem just inside the mouth. Its first leaf starts above the lip.
const blushPetals=petalMats[3].clone();
blushPetals.color.set('#f3b9c8');
for(const [offset,height,color,tilt,size,material] of [[-.014,.44,2,.39,.74],[.014,.59,3,-.32,.82,blushPetals]]){
 const bloom=flower(vase.position.x+offset,vase.position.z,height,color,size,scene,material);
 bloom.position.y=vase.position.y+.29;
 bloom.rotation.z=tilt;
}
// Rest a flat face of the hexagonal barrel directly on the last sheet.
const pencil=new THREE.Group();
const barrelRadius=.016, restingHeight=barrelRadius*Math.cos(Math.PI/6);
const sheetTop=4*.009+.009/2;
pencil.position.set(.004,sheetTop+restingHeight,0);
pencil.rotation.order='YXZ';pencil.rotation.y=-.62;pencil.rotation.z=Math.PI/2;
stickyPad.add(pencil);
function pencilSection(start,end,rStart,rEnd,sides,material){
 return mesh(new THREE.CylinderGeometry(rEnd,rStart,end-start,sides),material,0,(start+end)/2,0,pencil);
}
const lacquer=mat('#dfa32d',.4),cedar=mat('#dbb481'),graphite=mat('#302f32',.35);
const ferrule=new THREE.MeshStandardMaterial({color:'#c4beb3',metalness:.64,roughness:.32});
pencilSection(-.161,.147,barrelRadius,barrelRadius,6,lacquer);
pencilSection(.147,.185,barrelRadius,.004,6,cedar);
pencilSection(.185,.198,.004,0,6,graphite);
pencilSection(-.19,-.161,restingHeight,restingHeight,16,ferrule);
for(const y of [-.185,-.168])pencilSection(y,y+.002,restingHeight,restingHeight,16,mat('#847d70'));
pencilSection(-.211,-.19,.012,restingHeight,16,mat('#bc7976'));

laptop.userData.page='projects';
// Batch static botanical geometry into GPU instances; preserve a few live stems for the breeze.
scene.updateMatrixWorld(true);const batches=new Map();scene.traverse(o=>{if(!o.isMesh)return;let p=o.parent,wind=false;while(p){if(p.userData.page)return;if(p.userData.wind)wind=true;p=p.parent}o.userData.wind=wind;const key=o.geometry.uuid+o.material.uuid+wind;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o)});for(const list of batches.values()){if(list.length<4)continue;const instances=new THREE.InstancedMesh(list[0].geometry,list[0].userData.wind?windMaterial(list[0].material):list[0].material,list.length);instances.castShadow=true;instances.receiveShadow=true;list.forEach((m,i)=>{instances.setMatrixAt(i,m.matrixWorld);m.removeFromParent()});scene.add(instances)}renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
const points=[['about','Leave a note',new THREE.Vector3(-1.05,1.6,.32),-55,25],['projects','Open laptop',new THREE.Vector3(-.15,2.18,-.23),0,-28],['art','Open art book',new THREE.Vector3(1.05,1.6,.35),65,25],['research','Research papers',new THREE.Vector3(.99,1.65,-.52),70,-27],['lamp','Desk lamp',new THREE.Vector3(1.17,2.11,-.56),53,-52]];
laptop.userData.page='projects';const clickable=scene.children.filter(item=>item.userData.page);const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();function objectPage(e){if(zoom>=1.60)return null;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);for(const hit of raycaster.intersectObjects(clickable,true)){let p=hit.object;while(p){if(p.userData.page)return p.userData.page;p=p.parent}if(hit.object.geometry.type!=='PlaneGeometry')break}return null}renderer.domElement.addEventListener('click',e=>{if(dragged)return;const page=objectPage(e);if(page==='lamp')labels.querySelector('[data-lamp]').click();else if(page)labels.querySelector(`[data-open="${page}"]`).click()});let overLaptop=false;
renderer.domElement.addEventListener('pointermove',event=>{
 const page=objectPage(event);
 overLaptop=page==='projects'&&event.pointerType!=='touch'&&!event.buttons;
 renderer.domElement.style.cursor=page?'pointer':'default';
});
renderer.domElement.addEventListener('pointerleave',()=>{overLaptop=false});
const entry=document.querySelector('#laptop-entry');
let desktopControlHover=false;
for(const eventName of ['pointerover','pointerout']){
 document.addEventListener(eventName,event=>{
  if(event.target.closest('#laptop-entry,#hotspots [data-open="projects"]')){
   desktopControlHover=eventName==='pointerover'&&event.pointerType!=='touch';
  }
 });
}
for(const [id,text,pos,ox,oy] of points){const el=document.createElement('button');el.className='hotspot';el.textContent=text;if(id==='lamp'){
 el.dataset.lamp='';el.setAttribute('aria-pressed',String(lampOn));
 el.onclick=()=>{lampOn=!lampOn;el.setAttribute('aria-pressed',String(lampOn));try{localStorage.setItem('zek.reading-lamp',lampOn?'on':'off')}catch{}};
}else el.dataset.open=id;
labels.append(el);points.find(p=>p[0]===id).push(el)}
function resize(){let w=mount.clientWidth,h=mount.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
function position(){labels.hidden=zoom>.76;const mobile=innerWidth<760;const radius=(mobile?18.5:12.7)*zoom;camera.position.set(Math.sin(angle)*radius, (mobile?12.5:8.3)*zoom*elevation,Math.cos(angle)*radius);target.set(mobile?0:-.65,mobile?1.35:1.1,0);camera.lookAt(target);camera.updateMatrixWorld();for(const [id,text,pos,ox,oy,el] of points){const v=pos.clone().project(camera);el.style.left=((v.x*.5+.5)*mount.clientWidth+ox*(mobile?.55:1))+'px';el.style.top=((-v.y*.5+.5)*mount.clientHeight+oy)+'px'}}
document.querySelector('#reset').onclick=()=>{angle=.13;zoom=1;elevation=1;updateFooter();position();renderer.render(scene,camera)};
const surface=renderer.domElement;
surface.tabIndex=0;
surface.setAttribute('aria-label','Garden view. Use left and right arrow keys to rotate.');
surface.addEventListener('keydown',event=>{
 if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
 event.preventDefault();angle+=event.key==='ArrowLeft'?-.15:.15;
});
surface.style.touchAction='none';
const pointers=new Map();
let dragged=false, travel=0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const garden=mount.closest('.garden');
const clouds=document.createElement('div');
clouds.className='distance-clouds';
clouds.setAttribute('aria-hidden','true');
mount.append(clouds);
function setCloudCover(distance){
 const progress=clamp((distance-1.12)/(1.65-1.12),0,1);
 const cover=progress*progress*(3-2*progress);
 clouds.classList.toggle('gathering',cover>Number(clouds.style.opacity));
 clouds.style.opacity=String(cover);
 clouds.style.transform='scale('+(1.13-.13*cover)+')';
}
const lowerCopy=garden.querySelectorAll('footer,.garden-note,.camera-hint');
function updateFooter(){
 setCloudCover(zoom);
 const t=clamp((zoom-.64)/.36,0,1);
 garden.style.setProperty('--footer-opacity',String(t*t*(3-2*t)));
 for(const element of lowerCopy)element.inert=t===0;
}
function magnify(factor){zoom=clamp(zoom*factor,.4,1.65);updateFooter()}
document.querySelector('#closer').onclick=()=>magnify(.84);
document.querySelector('#farther').onclick=()=>magnify(1/.84);
surface.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(clamp(e.deltaY,-120,120)*.0015))},{passive:false});
function distance(){const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
surface.onpointerdown=e=>{if(e.button!==0)return;if(!pointers.size){travel=0;dragged=false}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});surface.setPointerCapture(e.pointerId)};
surface.onpointermove=e=>{
 const previous=pointers.get(e.pointerId);if(!previous)return;
 const pinch=pointers.size===2,oldDistance=pinch?distance():0;
 const dx=e.clientX-previous.x,dy=e.clientY-previous.y;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 travel+=Math.hypot(dx,dy);dragged ||= pinch||travel>4;
 if(pinch&&oldDistance>1)magnify(oldDistance/Math.max(1,distance()));
 else if(dragged){angle-=dx*.006;elevation=clamp(elevation+dy*.003,.45,1.8)}
};
surface.onlostpointercapture=e=>pointers.delete(e.pointerId);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event=>{paused=event.matches});
let flight=null, savedView=null;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function moveCamera(destination,lookAt,onFinish){
 flight={from:camera.position.clone(),aim:target.clone(),destination,lookAt,onFinish,start:performance.now()};
 document.body.classList.add('camera-moving');
}
const cameraTravelMs=950;
function advanceFlight(now){
 const f=flight,t=reduce.matches?1:Math.min(1,Math.max(0,(now-f.start)/cameraTravelMs)),ease=t*t*t*(10+t*(6*t-15));
 camera.position.lerpVectors(f.from,f.destination,ease);
 target.lerpVectors(f.aim,f.lookAt,ease);
 camera.lookAt(target);camera.updateMatrixWorld();
 if(t===1){flight=null;document.body.classList.remove('camera-moving');f.onFinish?.()}
}
window.gardenLaptop={
 enter(done){
  if(flight||savedView)return false;
  position();
  setCloudCover(1);
  savedView={position:camera.position.clone(),aim:target.clone()};
  const center=screen.getWorldPosition(new THREE.Vector3());
  const normal=screen.getWorldDirection(new THREE.Vector3());
  const distance=Math.max(.27,.43/camera.aspect)/Math.tan(camera.fov*Math.PI/360)*1.05;
  moveCamera(center.clone().addScaledVector(normal,distance),center,()=>{
   const corners=[[-.43,-.27],[.43,.27]].map(([x,y])=>screen.localToWorld(new THREE.Vector3(x,y,0)).project(camera));
   const bounds=mount.getBoundingClientRect();
   const [lo,hi]=corners;
   done({left:bounds.left+(lo.x+1)*bounds.width/2,top:bounds.top+(1-hi.y)*bounds.height/2,width:(hi.x-lo.x)*bounds.width/2,height:(hi.y-lo.y)*bounds.height/2});
  });
  if(reduce.matches)advanceFlight(performance.now());
  return true;
 },
 leave(){
  if(!savedView)return;
  const view=savedView;
  moveCamera(view.position,view.aim,()=>{savedView=null;setCloudCover(zoom);position()});
  if(reduce.matches)advanceFlight(performance.now());
 }
};
let last=0;
function animate(time){
 requestAnimationFrame(animate);
 const delta=time-last;
 if(!flight&&delta<32)return;
 last=time;
 lightGarden(delta);setLampGlow(delta);
 if(!paused)windTime.value+=Math.min(delta,80)/1000;
 const focused=document.activeElement;
 const highlight=!savedView&&(overLaptop||desktopControlHover||focused===entry||focused?.matches('#hotspots [data-open="projects"]:focus-visible'));
 const brightness=highlight?1:.78;
 const blend=reduce.matches?1:1-Math.exp(-delta/100);
 screen.material.color.setScalar(screen.material.color.r+(brightness-screen.material.color.r)*blend);
 if(flight)advanceFlight(time);else if(!savedView)position();
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();document.querySelector('#toast').textContent='The garden renderer paused. All pages are available in the navigation.'});
 }catch(error){
 const loading=document.querySelector('#loading');loading.hidden=false;
 loading.textContent='3D view unavailable. Use the navigation to explore.';
 document.querySelector('.view-controls').hidden=true;
 console.error(error);
}
