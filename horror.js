import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL='https://wimlevyfzekncfanvyry.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_ImF4RDIz7bDL8UD9rkJ1PQ_8avzSfaH';
const $=s=>document.querySelector(s);
const overlay=$('#overlay'), start=$('#start'), hud=$('#hud'), hint=$('#hint'), status=$('#objective'), online=$('#onlineStatus');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x08090b); scene.fog=new THREE.FogExp2(0x090a0c,.027);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.08,90); camera.position.set(0,1.65,7);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,.85)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement); renderer.domElement.id='gameCanvas';
let yaw=0,pitch=0;
const controls={
 get isLocked(){return document.pointerLockElement===renderer.domElement;},
 lock(){renderer.domElement.requestPointerLock?.();},
 moveRight(distance){camera.translateX(distance);},
 moveForward(distance){camera.translateZ(-distance);}
};
document.addEventListener('mousemove',e=>{
 if(!controls.isLocked)return;
 yaw-=e.movementX*.0022;
 pitch-=e.movementY*.0022;
 pitch=Math.max(-1.48,Math.min(1.48,pitch));
 camera.rotation.set(pitch,yaw,0,'YXZ');
});

const hemi=new THREE.HemisphereLight(0x68717a,0x101014,.38); scene.add(hemi);
const ambient=new THREE.AmbientLight(0x30343b,.18); scene.add(ambient);
const flashlight=new THREE.SpotLight(0xe5e9ee,42,24,Math.PI/7,.45,1.2); flashlight.position.set(0,0,0); flashlight.target.position.set(0,0,-1); camera.add(flashlight,flashlight.target); scene.add(camera);
const mats={
 wall:new THREE.MeshStandardMaterial({color:0x55575a,roughness:.94}),
 floor:new THREE.MeshStandardMaterial({color:0x333438,roughness:.98}),
 ceiling:new THREE.MeshStandardMaterial({color:0x292b2e,roughness:1}),
 trim:new THREE.MeshStandardMaterial({color:0x202124,roughness:.9}),
 metal:new THREE.MeshStandardMaterial({color:0x45484b,metalness:.35,roughness:.7}),
 black:new THREE.MeshStandardMaterial({color:0x030304,roughness:1}),
 white:new THREE.MeshStandardMaterial({color:0xd8dce0,emissive:0x5a6068,emissiveIntensity:.5}),
};
const solidBoxes=[];
function box(x,y,z,w,h,d,mat,sh=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=true;scene.add(m);
 if(mat===mats.wall||mat===mats.trim) solidBoxes.push({x,z,hw:w/2,hd:d/2,hy:y,hh:h/2});
 return m;
}
function floorTile(x,z,w=5,d=5){box(x,-.12,z,w,.24,d,mats.floor,false);box(x,3.15,z,w,.22,d,mats.ceiling,false);}
function wallX(x,z,len=5){box(x,1.5,z,.2,3,len,mats.wall);}
function wallZ(x,z,len=5){box(x,1.5,z,len,3,.2,mats.wall);}
function lamp(x,z){box(x,3.01,z,.8,.055,.22,mats.white,false);const l=new THREE.PointLight(0xcbd1d8,1.35,8,2);l.position.set(x,2.83,z);scene.add(l);}
let exitDoor=null;const lockMeshes=[];const lockColors=[0x2878ff,0xef3340,0x8b45dc,0xf2c230];let doorCollider=null;
function lobby(){
 floorTile(0,7,12,10);
 wallX(-6,7,10);wallX(6,7,10);wallZ(-4.3,12,3.4);wallZ(4.3,12,3.4);wallZ(-2.1,12,.95);wallZ(2.1,12,.95);
 // South wall with a wide opening into the basement route
 wallZ(-4.25,2,3.5);wallZ(4.25,2,3.5);
 lamp(-3,7);lamp(0,7);lamp(3,7);
 const doorMat=new THREE.MeshStandardMaterial({color:0x292c30,metalness:.55,roughness:.62});
 exitDoor=box(0,1.5,12,3.15,2.95,.22,doorMat);doorCollider={x:0,z:12,hw:1.62,hd:.18,hy:1.5,hh:1.5};solidBoxes.push(doorCollider);
 lockMeshes.length=0;
 for(let i=0;i<4;i++){const x=-1.25+i*.58;const ring=new THREE.Mesh(new THREE.TorusGeometry(.16,.045,10,24),new THREE.MeshStandardMaterial({color:lockColors[i],metalness:.65,roughness:.28,emissive:lockColors[i],emissiveIntensity:.16}));ring.position.set(x,1.65,11.86);scene.add(ring);lockMeshes.push(ring);box(x,1.34,11.86,.07,.26,.06,mats.black,false);}
 box(1.45,1.5,11.84,.72,.95,.12,mats.metal);box(1.45,1.78,11.765,.48,.18,.025,mats.white,false);
 for(let row=0;row<3;row++)for(let col=0;col<3;col++)box(1.28+col*.17,1.55-row*.17,11.76,.07,.07,.025,mats.trim,false);
 box(0,3.02,11.9,3.7,.12,.3,mats.metal);
 box(-3,1.25,7,1.4,2.5,.22,mats.metal);box(3,1.25,7,1.4,2.5,.22,mats.metal);
}
lobby();
// Connected 11x11 DFS maze: every basement cell belongs to one continuous route.
const N=11, CELL=5, maze=Array.from({length:N},()=>Array.from({length:N},()=>({v:false,n:[true,true,true,true]})));
const dirs=[[-1,0,0,2],[0,1,1,3],[1,0,2,0],[0,-1,3,1]];
const stack=[[0,5]];maze[0][5].v=true;
while(stack.length){
 const [r,c]=stack[stack.length-1];
 const opts=dirs.map(([dr,dc,wall,opp])=>[r+dr,c+dc,wall,opp]).filter(([nr,nc])=>nr>=0&&nr<N&&nc>=0&&nc<N&&!maze[nr][nc].v);
 if(!opts.length){stack.pop();continue;}
 const [nr,nc,w,o]=opts[Math.floor(Math.random()*opts.length)];
 maze[r][c].n[w]=false;maze[nr][nc].n[o]=false;maze[nr][nc].v=true;stack.push([nr,nc]);
}
for(const [r,c,d] of [[1,4,1],[2,7,2],[3,3,1],[4,8,2],[5,5,1],[6,2,2],[7,7,1],[8,4,2],[9,6,1]]){const [dr,dc,,opp]=dirs[d],nr=r+dr,nc=c+dc;if(nr>=0&&nr<N&&nc>=0&&nc<N){maze[r][c].n[d]=false;maze[nr][nc].n[opp]=false;}}
const cellPos=(r,c)=>({x:(c-5)*CELL,z:-4-r*CELL});
for(let r=0;r<N;r++)for(let c=0;c<N;c++){
 const {x,z}=cellPos(r,c);floorTile(x,z,CELL,CELL);
 // north/east/south/west edges; open edges become doorways, closed edges remain solid
 const edges=[
  {open:maze[r][c].n[0],x,z:z-CELL/2,axis:'h'},
  {open:maze[r][c].n[1],x:x+CELL/2,z,axis:'v'},
  {open:maze[r][c].n[2],x,z:z+CELL/2,axis:'h'},
  {open:maze[r][c].n[3],x:x-CELL/2,z,axis:'v'}
 ];
 for(const e of edges){
  if(e.open)continue;
  if(e.axis==='h')wallZ(e.x,e.z,CELL);else wallX(e.x,e.z,CELL);
 }
 // soft ceiling lights spaced through the corridors
 if((r+c)%3===0)lamp(x,z);
}
// The maze's entrance is connected directly to the elevator lobby.
const entrance=cellPos(0,5);
box(0,-.12,0,4,.24,4,mats.floor,false);box(0,3.15,0,4,.22,4,mats.ceiling,false);
wallX(-2,0,4);wallX(2,0,4); // open toward lobby and first maze cell
// Furniture landmarks placed in connected maze cells.
const searchCells=[[1,2],[2,8],[4,3],[5,8],[7,2],[8,7],[9,4],[10,9],[3,5],[6,6]];
function furniture(x,z){box(x,.48,z,1.4,.9,.65,mats.metal);box(x,.98,z,1.45,.12,.7,mats.trim);for(let y of [.35,.68])box(x,y,z-.34,1.1,.035,.035,mats.white,false);}
function closet(x,z){box(x,.95,z,.9,1.9,.65,mats.trim);box(x-.23,.95,z-.34,.42,1.75,.05,mats.black);box(x+.23,.95,z-.34,.42,1.75,.05,mats.black);}
searchCells.forEach(([r,c],i)=>{const p=cellPos(r,c);if(i%3===0)closet(p.x+1,p.z);else furniture(p.x-1,p.z+.7);});
const exitLamp=new THREE.PointLight(0xd5dbe4,2.1,11);exitLamp.position.set(0,2.7,10);scene.add(exitLamp);
const keyCells=[[1,2],[3,8],[7,2],[9,8]];
const keyPalette=[0x2878ff,0xef3340,0x8b45dc,0xf2c230],keyLabels=['XANH DƯƠNG','ĐỎ','TÍM','VÀNG'];
const wood=new THREE.MeshStandardMaterial({color:0x302923,roughness:.86}),woodEdge=new THREE.MeshStandardMaterial({color:0x514237,roughness:.78});
const keyMaterials=keyPalette.map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.48,roughness:.27,emissive:c,emissiveIntensity:.12}));
const cabinets=keyCells.map(([r,c],i)=>{
 const p=cellPos(r,c),g=new THREE.Group();g.position.set(p.x+1.05,0,p.z+.55);
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.42,1.35,.72),wood);body.position.y=.72;body.castShadow=true;g.add(body);
 const top=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.78),woodEdge);top.position.y=1.43;g.add(top);
 const drawer=new THREE.Group();drawer.position.set(0,.78,-.39);g.add(drawer);
 const front=new THREE.Mesh(new THREE.BoxGeometry(1.18,.32,.09),woodEdge);drawer.add(front);
 const inset=new THREE.Mesh(new THREE.BoxGeometry(.82,.18,.025),wood);inset.position.z=-.052;drawer.add(inset);
 const handle=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshStandardMaterial({color:0xaaa49b,metalness:.8,roughness:.25}));handle.position.set(0,0,-.11);drawer.add(handle);
 for(const y of [.35,1.12]){const line=new THREE.Mesh(new THREE.BoxGeometry(1.2,.035,.04),woodEdge);line.position.set(0,y,-.385);g.add(line);}
 const key=new THREE.Group(),km=keyMaterials[i];
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.19,.055,10,24),km);ring.position.set(0,.05,0);key.add(ring);
 const shaft=new THREE.Mesh(new THREE.BoxGeometry(.105,.52,.095),km);shaft.position.set(0,-.28,0);key.add(shaft);
 for(const [x,y,w] of [[.055,-.42,.2],[.035,-.52,.17]]){const tooth=new THREE.Mesh(new THREE.BoxGeometry(w,.075,.1),km);tooth.position.set(x,y,0);key.add(tooth);}
 key.position.set(0,.15,-.18);key.visible=false;drawer.add(key);scene.add(g);solidBoxes.push({x:g.position.x,z:g.position.z,hw:.72,hd:.36,hy:.7,hh:.7});
 return {g,drawer,key,opened:false,found:false,label:keyLabels[i],cell:[r,c]};
});
const keys=cabinets;const insertedKeys=[false,false,false,false];let insertedCount=0;
const code=String(Math.floor(1000+Math.random()*9000));let codeRead=false,keyCount=0,codeEntered=false,doorOpen=false;
const notePos=cellPos(10,5);const note=box(notePos.x,1.12,notePos.z,.48,.02,.34,mats.white,false);
const monster=new THREE.Group(),dark=new THREE.MeshStandardMaterial({color:0x010102,roughness:1});
function mpart(parent,w,h,d,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),dark);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
const torso=mpart(monster,.48,1.2,.32,0,1.48,0);
const head=new THREE.Mesh(new THREE.SphereGeometry(.55,7,5),dark);head.scale.set(1.45,.62,.72);head.position.set(0,2.48,0);head.castShadow=true;monster.add(head);
// Long, narrow limbs pivot at shoulders and hips for a loping walk cycle.
function limb(x,y,len){const pivot=new THREE.Group();pivot.position.set(x,y,0);const limb=mpart(pivot,.14,len,.16,0,-len/2,0);monster.add(pivot);return pivot;}
const armL=limb(-.38,2.02,1.55),armR=limb(.38,2.02,1.55),legL=limb(-.16,.92,1.25),legR=limb(.16,.92,1.25);
for(const x of [-.16,.16]){const e=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),new THREE.MeshBasicMaterial({color:0xffffff}));e.position.set(x,2.5,-.36);monster.add(e);}
monster.position.set(entrance.x,0,entrance.z-22);scene.add(monster);
let monsterPhase='patrol',monsterWalk=0,scareCooldown=0;
const scare=document.createElement('div');scare.id='scareFlash';scare.innerHTML='<div class="scareEyes">●　●</div><div class="scareText">MONOCHROME</div>';document.body.appendChild(scare);
function scarePlayer(){scare.classList.remove('active');void scare.offsetWidth;scare.classList.add('active');playSting();}
let audioCtx=null,heartbeatOsc=null;
function startAudio(){if(audioCtx)return;try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='sine';osc.frequency.value=48;gain.gain.value=.012;osc.connect(gain).connect(audioCtx.destination);osc.start();heartbeatOsc={osc,gain};}catch(e){}}
function playSting(){if(!audioCtx)return;const t=audioCtx.currentTime;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(42,t+.55);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.75);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.8);}
function playFootstep(){if(!audioCtx)return;const t=audioCtx.currentTime;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='triangle';o.frequency.value=72+Math.random()*25;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.1);}
const remote=new Map();let channel=null,playerId=crypto.randomUUID(),connected=false;
try{
 const sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 channel=sb.channel('monochrome-multiplayer',{config:{presence:{key:playerId},broadcast:{self:false}}});
 channel.on('presence',{event:'sync'},()=>{const state=channel.presenceState();for(const [id,rows] of Object.entries(state)){if(id===playerId)continue;if(!remote.has(id)){const body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.95,4,7),new THREE.MeshStandardMaterial({color:0x85898d}));scene.add(body);remote.set(id,body);}const p=rows[0];if(p?.x!==undefined)remote.get(id).position.set(p.x,p.y-.75,p.z);}});
 channel.on('presence',{event:'leave'},({key})=>{if(remote.has(key)){scene.remove(remote.get(key));remote.delete(key);}});
 channel.subscribe(async state=>{if(state==='SUBSCRIBED'){connected=true;online.textContent='● MULTIPLAYER ĐANG HOẠT ĐỘNG';online.classList.add('is-online');await channel.track({x:camera.position.x,y:camera.position.y,z:camera.position.z});}});
}catch(e){console.warn('Multiplayer unavailable',e);}
const held={};addEventListener('keydown',e=>{held[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.code==='KeyE')interact();if(e.code==='KeyF'){flashlight.visible=!flashlight.visible;}});
addEventListener('keyup',e=>held[e.code]=false);
start.addEventListener('click',()=>{overlay.classList.add('hidden');hud.classList.remove('hidden');startAudio();if(!('ontouchstart'in window))controls.lock();});
renderer.domElement.addEventListener('click',()=>{if(!overlay.classList.contains('hidden')===false&&!controls.isLocked&& !('ontouchstart'in window))controls.lock();});
let touch=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&touch){yaw-=(e.clientX-touch.x)*.004;pitch-=(e.clientY-touch.y)*.003;touch={x:e.clientX,y:e.clientY};camera.rotation.set(pitch,yaw,0,'YXZ');}});
renderer.domElement.addEventListener('pointerup',()=>touch=null);
function say(t){hint.textContent=t;hint.classList.add('show');clearTimeout(say.timer);say.timer=setTimeout(()=>hint.classList.remove('show'),2500);}
const keypadUI=document.createElement('div');keypadUI.id='keypadUI';keypadUI.innerHTML='<div class="keypad-card"><div class="keypad-kicker">ELEVATOR SECURITY</div><h2>ACCESS PANEL</h2><p>Nhập mã 4 chữ số tìm được</p><div id="keypadValue">— — — —</div><div class="keypad-grid">'+[1,2,3,4,5,6,7,8,9,'CLEAR',0,'ENTER'].map(v=>'<button data-key="'+v+'">'+v+'</button>').join('')+'</div><button id="keypadClose">ĐÓNG</button></div>';document.body.appendChild(keypadUI);
let keypadInput='';
function showKeypad(){keypadInput='';$('#keypadValue').textContent='— — — —';keypadUI.classList.add('visible');}
keypadUI.addEventListener('click',e=>{const v=e.target?.dataset?.key;if(!v)return;
 if(v==='CLEAR'){keypadInput='';}
 else if(v==='ENTER'){if(keypadInput===code){codeEntered=true;doorOpen=true;exitDoor.visible=false;const ci=solidBoxes.indexOf(doorCollider);if(ci>=0)solidBoxes.splice(ci,1);keypadUI.classList.remove('visible');say('MÃ ĐÚNG — CỬA THANG MÁY ĐÃ MỞ!');status.textContent='CỬA ĐÃ MỞ · ĐI RA NGOÀI';}else{keypadInput='';say('Mã không đúng. Hãy kiểm tra tờ giấy trong tầng hầm.');}}
 else if(keypadInput.length<4&&/^\d$/.test(v))keypadInput+=v;
 $('#keypadValue').textContent=keypadInput.padEnd(4,'_').split('').join(' ');
});
$('#keypadClose').addEventListener('click',()=>keypadUI.classList.remove('visible'));

function interact(){
 let nearest=null,dist=2.6;
 for(const k of keys){if(!k.found&&camera.position.distanceTo(k.g.position)<dist){nearest=k;dist=camera.position.distanceTo(k.g.position);}}
 if(nearest){if(!nearest.opened){nearest.opened=true;nearest.drawer.position.z=-.78;nearest.key.visible=true;say('Ngăn kéo mở ra... Có chìa khóa '+nearest.label+'!');}
 else{nearest.found=true;nearest.key.visible=false;keyCount++;say('Đã nhặt chìa khóa '+nearest.label+' ('+keyCount+'/4)');status.textContent='CHÌA KHÓA '+keyCount+'/4 · TÌM MÃ SỐ · VỀ CỬA THOÁT';}return;}
 if(camera.position.distanceTo(note.position)<2.5){codeRead=true;say('Mã số của lượt chơi: '+code);status.textContent='ĐÃ GHI NHỚ MÃ SỐ · QUAY LẠI SẢNH';return;}
 if(camera.position.distanceTo(new THREE.Vector3(0,1.5,10.8))<3){
  const next=insertedKeys.findIndex((v,i)=>!v&&keys[i].found);
  if(next>=0){insertedKeys[next]=true;insertedCount++;lockMeshes[next].material.emissiveIntensity=.9;lockMeshes[next].scale.setScalar(1.22);say('Đã lắp chìa khóa '+keyLabels[next]+' vào ổ cùng màu ('+insertedCount+'/4)');status.textContent='Ổ KHÓA '+insertedCount+'/4 · BÀN PHÍM MÃ SỐ';return;}
  if(insertedCount<4){say('Cần tìm đủ 4 chìa khóa: xanh dương, đỏ, tím và vàng.');return;}
  if(!codeRead){say('Đã mở đủ 4 ổ khóa. Còn thiếu mã số trong tầng hầm!');return;}
  showKeypad();return;
 }
 if(camera.position.distanceTo(new THREE.Vector3(-10,1,-18))<2||camera.position.distanceTo(new THREE.Vector3(10,1,-24))<2){say('Tủ trú ẩn: đứng sát vào và nhấn E để ẩn nấp.');return;}
 say('Không có gì để tương tác. Hãy đến gần đồ vật hơn.');
}
const clock=new THREE.Clock();let lastSync=0,stamina=100,hidden=false;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 const moving=held.KeyW||held.KeyA||held.KeyS||held.KeyD;
 const speed=held.ShiftLeft?4.15:2.45;
 const forward=(held.KeyW?1:0)-(held.KeyS?1:0),side=(held.KeyD?1:0)-(held.KeyA?1:0);
 if(moving){
  const mag=Math.hypot(forward,side)||1, f=forward/mag*speed*dt, a=side/mag*speed*dt;
  const dx=-Math.sin(yaw)*f+Math.cos(yaw)*a, dz=-Math.cos(yaw)*f-Math.sin(yaw)*a;
  const can=(x,z)=>!solidBoxes.some(b=>Math.abs(x-b.x)<b.hw+.34&&Math.abs(z-b.z)<b.hd+.34);
  const nx=camera.position.x+dx;if(can(nx,camera.position.z))camera.position.x=nx;
  const nz=camera.position.z+dz;if(can(camera.position.x,nz))camera.position.z=nz;
 }
 camera.position.y=1.65;
 const playerCell=(()=>{let c=Math.round(camera.position.x/CELL+5),r=Math.round((-4-camera.position.z)/CELL);if(camera.position.z> -1.5)return [0,5];return [Math.max(0,Math.min(N-1,r)),Math.max(0,Math.min(N-1,c))];})();
 const monsterCell=(()=>{let c=Math.max(0,Math.min(N-1,Math.round(monster.position.x/CELL+5))),r=Math.max(0,Math.min(N-1,Math.round((-4-monster.position.z)/CELL)));return [r,c];})();
 const bfsNext=(from,to)=>{
  const q=[[from[0],from[1],null]],seen=new Set([from.join(',')]);
  for(let qi=0;qi<q.length;qi++){const [r,c,first]=q[qi];if(r===to[0]&&c===to[1])return first||[r,c];
   for(const [dr,dc,wall] of [[-1,0,0],[0,1,1],[1,0,2],[0,-1,3]]){if(maze[r][c].n[wall])continue;const nr=r+dr,nc=c+dc,k=nr+','+nc;if(nr<0||nr>=N||nc<0||nc>=N||seen.has(k))continue;seen.add(k);q.push([nr,nc,first||[nr,nc]]);}
  }return from;
 };
 const nextCell=bfsNext(monsterCell,playerCell),mp=cellPos(nextCell[0],nextCell[1]);
 const target=new THREE.Vector3(camera.position.x,0,camera.position.z),md=monster.position.distanceTo(target);
 const chaseRange=42;
 if(md<chaseRange){
  monsterPhase='chase';const dest=(camera.position.z>-1.5)?{x:0,z:3.5}:((monsterCell[0]===playerCell[0]&&monsterCell[1]===playerCell[1])?{x:camera.position.x,z:camera.position.z}:mp);
  const v=new THREE.Vector3(dest.x-monster.position.x,0,dest.z-monster.position.z);const len=v.length();
  if(len>.22){v.normalize();monster.position.addScaledVector(v,dt*(md<7?2.7:1.65));monster.rotation.y=Math.atan2(v.x,v.z)+Math.PI;}
 }else{monsterPhase='patrol';}
 monsterWalk+=dt*(monsterPhase==='chase'?10:4);
 armL.rotation.x=Math.sin(monsterWalk)*.72;armR.rotation.x=-Math.sin(monsterWalk)*.72;
 legL.rotation.x=-Math.sin(monsterWalk)*.62;legR.rotation.x=Math.sin(monsterWalk)*.62;
 torso.position.y=1.48+Math.abs(Math.sin(monsterWalk*2))*.045;
 monster.position.y=Math.abs(Math.sin(monsterWalk*2))*.035;
 if(heartbeatOsc&&audioCtx){const vol=md < chaseRange ? 0.012+(0.045*(1-md/chaseRange)) : 0.008;heartbeatOsc.gain.gain.setTargetAtTime(vol,audioCtx.currentTime,.15);}
 if(moving&&clock.elapsedTime-(animate.lastStep||0)>.43){animate.lastStep=clock.elapsedTime;playFootstep();}
 if(md<1.45&&scareCooldown<=0){scareCooldown=4;scarePlayer();say('BẠN ĐÃ BỊ BẮT! Hãy thử lại.');camera.position.set(0,1.65,7);monster.position.set(entrance.x,0,entrance.z-22);}
 scareCooldown=Math.max(0,scareCooldown-dt);
 for(const k of keys)if(!k.found&&k.opened)k.key.rotation.y+=dt*.8;
 if(channel&&connected&&clock.elapsedTime-lastSync>.12){lastSync=clock.elapsedTime;channel.track({x:camera.position.x,y:camera.position.y,z:camera.position.z}).catch(()=>{});channel.send({type:'broadcast',event:'position',payload:{id:playerId,x:camera.position.x,y:camera.position.y,z:camera.position.z}}).catch(()=>{});}
 renderer.render(scene,camera);
}
if(channel)channel.on('broadcast',{event:'position'},({payload:p})=>{if(!p||p.id===playerId)return;if(!remote.has(p.id)){const body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.95,4,7),new THREE.MeshStandardMaterial({color:0x85898d}));scene.add(body);remote.set(p.id,body);}remote.get(p.id).position.set(p.x,p.y-.75,p.z);});
$('#touchForward')?.addEventListener('pointerdown',()=>held.KeyW=true);$('#touchForward')?.addEventListener('pointerup',()=>held.KeyW=false);
$('#touchLeft')?.addEventListener('pointerdown',()=>held.KeyA=true);$('#touchLeft')?.addEventListener('pointerup',()=>held.KeyA=false);
$('#touchBack')?.addEventListener('pointerdown',()=>held.KeyS=true);$('#touchBack')?.addEventListener('pointerup',()=>held.KeyS=false);
$('#touchRight')?.addEventListener('pointerdown',()=>held.KeyD=true);$('#touchRight')?.addEventListener('pointerup',()=>held.KeyD=false);
$('#touchUse')?.addEventListener('pointerdown',interact);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
status.textContent='TÌM 4 CHÌA KHÓA · TÌM MÃ SỐ · TRỞ LẠI THANG MÁY';animate();
