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
function box(x,y,z,w,h,d,mat,sh=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=true;scene.add(m);return m;}
function room(x,z,w,d){
 box(x,-.12,z,w,.24,d,mats.floor,false); box(x,3.15,z,w,.22,d,mats.ceiling,false);
 box(x-w/2,1.5,z,.18,3,d,mats.wall);box(x+w/2,1.5,z,.18,3,d,mats.wall);
 box(x,1.5,z-d/2,w,3,.18,mats.wall);box(x,1.5,z+d/2,w,3,.18,mats.wall);
 box(x,0.02,z-d/2+0.14,w,.12,.12,mats.trim,false);box(x,0.02,z+d/2-.14,w,.12,.12,mats.trim,false);
}
function corridor(x,z,w,d){room(x,z,w,d); for(let k=-1;k<=1;k++){const lamp=box(x+k*w*.27,3.01,z,.72,.055,.18,mats.white,false);const l=new THREE.PointLight(0xbfc7d1,k===0?1.25:.72,7,2);l.position.set(x+k*w*.27,2.85,z);scene.add(l);}}
room(0,7,12,10); // elevator lobby
corridor(0,-2,4,12); corridor(-7,-11,10,4); corridor(7,-11,10,4); corridor(0,-19,4,12);
room(-7,-17,8,8);room(7,-17,8,8);room(-12,-11,6,6);room(12,-11,6,6);
room(-7,-25,8,8);room(7,-25,8,8);corridor(0,-29,4,8);
box(0,1.5,12,2.5,3,.22,mats.metal);box(-1,1.5,11.86,.12,2.6,.12,mats.white,false);
box(-3,1.25,7,1.4,2.5,.22,mats.metal);box(3,1.25,7,1.4,2.5,.22,mats.metal);
function furniture(x,z){box(x,.48,z,1.4,.9,.65,mats.metal);box(x,.98,z,1.45,.12,.7,mats.trim);for(let y of [.35,.68]){box(x,y,z-.34,1.1,.035,.035,mats.white,false);}}
[[-9,-17],[-5,-17],[5,-17],[9,-17],[-14,-11],[14,-11],[-9,-25],[9,-25]].forEach(p=>furniture(...p));
function closet(x,z){box(x,.95,z,.9,1.9,.65,mats.trim);box(x-.23,.95,z-.34,.42,1.75,.05,mats.black);box(x+.23,.95,z-.34,.42,1.75,.05,mats.black);}
closet(-10,-18);closet(10,-24);
const exitLamp=new THREE.PointLight(0xd5dbe4,1.8,10);exitLamp.position.set(0,2.7,10);scene.add(exitLamp);
const keys=[[-9,-17],[9,-17],[-14,-11],[9,-25]].map((p,i)=>{const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.16,.045,7,16),new THREE.MeshStandardMaterial({color:0xbfc3c8,metalness:.8,roughness:.25,emissive:0x303030}));ring.rotation.x=Math.PI/2;g.add(ring);const stem=box(0,0,0,.06,.36,.06,mats.metal,false);stem.position.y=-.2;g.add(stem);g.position.set(p[0],1.15,p[1]);scene.add(g);return {g,found:false};});
const code=String(Math.floor(1000+Math.random()*9000));let codeRead=false,keyCount=0,codeEntered=false,doorOpen=false;
const note=box(0,1.12,-29,.48,.02,.34,mats.white,false);
const ray=new THREE.Raycaster();const center=new THREE.Vector2(0,0);
const monster=new THREE.Group();const dark=new THREE.MeshStandardMaterial({color:0x010102,roughness:1});
function part(w,h,d,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),dark);m.position.set(x,y,z);m.castShadow=true;monster.add(m);return m;}
part(.55,1.1,.32,0,1.55,0);part(.34,.65,.3,0,2.38,0);part(.18,.85,.2,-.34,1.55,0);part(.18,.85,.2,.34,1.55,0);part(.2,.9,.22,-.16,.48,0);part(.2,.9,.22,.16,.48,0);
for(const x of [-.105,.105]){const e=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),new THREE.MeshBasicMaterial({color:0xf4f4f4}));e.position.set(x,2.42,-.16);monster.add(e);}
monster.position.set(0,0,-27);scene.add(monster);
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
start.addEventListener('click',()=>{overlay.classList.add('hidden');hud.classList.remove('hidden');if(!('ontouchstart'in window))controls.lock();});
renderer.domElement.addEventListener('click',()=>{if(!overlay.classList.contains('hidden')===false&&!controls.isLocked&& !('ontouchstart'in window))controls.lock();});
let touch=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touch={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&touch){yaw-=(e.clientX-touch.x)*.004;pitch-=(e.clientY-touch.y)*.003;touch={x:e.clientX,y:e.clientY};camera.rotation.set(pitch,yaw,0,'YXZ');}});
renderer.domElement.addEventListener('pointerup',()=>touch=null);
function say(t){hint.textContent=t;hint.classList.add('show');clearTimeout(say.timer);say.timer=setTimeout(()=>hint.classList.remove('show'),2500);}
function interact(){
 let nearest=null,dist=2.2;
 for(const k of keys){if(!k.found&&camera.position.distanceTo(k.g.position)<dist){nearest=k;dist=camera.position.distanceTo(k.g.position);}}
 if(nearest){nearest.found=true;nearest.g.visible=false;keyCount++;say('Đã tìm thấy chìa khóa ('+keyCount+'/4)');status.textContent='CHÌA KHÓA '+keyCount+'/4 · TÌM MÃ SỐ';return;}
 if(camera.position.distanceTo(note.position)<2.5){codeRead=true;say('Mã số của lượt chơi: '+code);status.textContent='MÃ SỐ ĐÃ GHI NHỚ · QUAY LẠI SẢNH';return;}
 if(camera.position.z>8&&keyCount===4&&codeEntered){doorOpen=true;say('CỬA THANG MÁY ĐÃ MỞ · THOÁT THÀNH CÔNG');status.textContent='ĐÃ THOÁT!';return;}
 if(camera.position.distanceTo(new THREE.Vector3(0,1.5,7))<3&&keyCount===4&&codeRead){const v=prompt('Nhập mã 4 chữ số tìm được:');if(v===code){codeEntered=true;say('Mã chính xác. Cửa thang máy đã mở!');}else say('Mã không đúng. Hãy kiểm tra tờ giấy trong tầng hầm.');return;}
 if(camera.position.distanceTo(new THREE.Vector3(-10,1,-18))<2||camera.position.distanceTo(new THREE.Vector3(10,1,-24))<2){say('Tủ trú ẩn: đứng sát vào và nhấn E để ẩn nấp.');return;}
 say('Không có gì để tương tác. Hãy đến gần đồ vật hơn.');
}
const clock=new THREE.Clock();let lastSync=0,stamina=100,hidden=false;
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(controls.isLocked){const speed=held.ShiftLeft?4.5:2.65;const dir=new THREE.Vector3((held.KeyD?1:0)-(held.KeyA?1:0),0,(held.KeyS?1:0)-(held.KeyW?1:0));if(dir.lengthSq())dir.normalize();controls.moveRight(dir.x*speed*dt);controls.moveForward(-dir.z*speed*dt);}
 else if('ontouchstart'in window){const speed=2.5;if(held.KeyW)camera.translateZ(-speed*dt);if(held.KeyS)camera.translateZ(speed*dt);if(held.KeyA)camera.translateX(-speed*dt);if(held.KeyD)camera.translateX(speed*dt);}
 camera.position.y=1.65;
 const target=new THREE.Vector3(camera.position.x,0,camera.position.z);const md=monster.position.distanceTo(target);
 if(md>1.5&&md<25){const v=target.clone().sub(monster.position).normalize();monster.position.addScaledVector(v,dt*(md<8?1.55:.82));monster.rotation.y=Math.atan2(v.x,v.z);}
 if(md<1.25){say('NÓ ĐÃ BẮT ĐƯỢC BẠN — ĐANG KHỞI ĐỘNG LẠI...');monster.position.set(0,0,-27);camera.position.set(0,1.65,7);}
 for(const k of keys)if(!k.found)k.g.rotation.y+=dt*.8;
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
