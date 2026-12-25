import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://wimlevyfzekncfanvyry.supabase.co',SUPABASE_ANON_KEY='sb_publishable_ImF4RDIz7bDL8UD9rkJ1PQ_8avzSfaH';
const $=s=>document.querySelector(s);
let mode='1v1',room='FPS01',myId=crypto.randomUUID(),channel=null,ready=false,players={},team=0,started=false;
let hp=100,ammo=30,reserve=120,kills=0,reloading=false,fireAt=0,weaponType='rifle',ads=false,move={w:false,a:false,s:false,d:false},yaw=0,pitch=0,bot={pos:new THREE.Vector3(0,1,0),hp:100,alive:true,nextShot:0,respawn:0};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bb5c2);scene.fog=new THREE.Fog(0x9bb5c2,28,95);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,180);camera.position.set(0,1.7,10);
const renderer=new THREE.WebGLRenderer({canvas:$('#arenaCanvas'),antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);
scene.add(new THREE.HemisphereLight(0xd8edff,0x46505b,2));const sun=new THREE.DirectionalLight(0xffe3bd,2.1);sun.position.set(-12,24,10);scene.add(sun);
const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const obstacles=[],arenaObjects=[];
function addArenaObject(o){scene.add(o);arenaObjects.push(o);return o;}
function box(w,h,d,c,x,y,z,metal=0,collide=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,.62,metal));o.position.set(x,y,z);addArenaObject(o);if(collide)obstacles.push({x,z,w,d,h,mesh:o});return o;}
function cover(x,z,w=4,d=2,h=2.2,color=0x6f7772){box(w,h,d,color,x,h/2,z);box(w+.12,.12,d+.12,0x8c9690,x,h+.06,z);}
function building(x,z,w,d,h=7,color=0xc3c5bd){box(w,h,d,color,x,h/2,z);box(w+.12,.22,d+.12,0x858d88,x,h,z);}
function arenaFloor(color,gridColor){const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mat(color));floor.rotation.x=-Math.PI/2;addArenaObject(floor);const grid=new THREE.GridHelper(96,48,gridColor,gridColor);grid.position.y=.012;addArenaObject(grid);}
function arenaBounds(color){for(const x of [-44,44])box(2,8,88,color,x,4,0);for(const z of [-44,44])box(88,8,2,color,0,4,z);}
function pillar(x,z,r=1.1,h=2.8,color=0x9a927f){const p=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),mat(color));p.position.set(x,h/2,z);addArenaObject(p);obstacles.push({x,z,w:r*2,d:r*2,h,mesh:p});}
function tree(x,z,scale=1){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*scale,.26*scale,1.5*scale,7),mat(0x75543a));trunk.position.set(x,.75*scale,z);addArenaObject(trunk);obstacles.push({x,z,w:.48*scale,d:.48*scale,h:1.5*scale,mesh:trunk});const crown=new THREE.Mesh(new THREE.DodecahedronGeometry(.95*scale,0),mat(0x718d62));crown.position.set(x,2.05*scale,z);addArenaObject(crown);}
function streetLight(x,z){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.09,4.6,7),mat(0x4c5050,.5,.65));pole.position.set(x,2.3,z);addArenaObject(pole);box(.9,.07,.08,0x444b4c,x+.4,4.48,z,0,false);box(.38,.12,.3,0xe6d49b,x+.78,4.38,z,0,false);}
function clearArenaMap(){for(const o of arenaObjects){scene.remove(o);o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}arenaObjects.length=0;obstacles.length=0;}
let currentMapId=0;
function buildArenaMap(mapId=0){
 clearArenaMap();
 if(mapId===0){
  scene.background=new THREE.Color(0x9bb5c2);scene.fog=new THREE.Fog(0x9bb5c2,28,95);arenaFloor(0x596b65,0x7a8882);arenaBounds(0x35434a);
  building(-30,-29,20,13,8,0xbbbeb6);building(28,-30,22,14,9,0xd0d0c7);building(-31,29,18,12,7,0xaaaFA8);building(31,29,20,12,8,0xc4c6bf);
  cover(-17,-16,5,3,2.8,0x3d4848);cover(-17,-10,5,2,2.2,0x59645e);cover(17,-16,5,3,2.8,0x66716b);cover(17,-10,5,2,2.2,0x46534f);cover(-18,15,7,3,2.5,0x737a72);cover(18,15,7,3,2.5,0x777e77);cover(-6,-23,4,3,2.4,0x596b58);cover(7,-23,4,3,2.4,0x596b58);cover(-7,23,4,3,2.3,0x777b72);cover(7,23,4,3,2.3,0x777b72);cover(0,-8,8,2,1.4,0x777f79);cover(0,9,8,2,1.4,0x777f79);
  for(const x of [-27,27])for(const z of [-5,5])cover(x,z,3,3,2.6,0x68736c);
  for(const x of [-10,10])for(const z of [-2,2])box(1.7,1.7,1.7,0x8b7658,x,.85,z);
  for(const x of [-36,36])box(.12,.018,62,0xc5c8b5,x,.025,0,0,false);
 }else if(mapId===1){
  scene.background=new THREE.Color(0x7f7562);scene.fog=new THREE.Fog(0xc5a978,38,105);arenaFloor(0xc8b17e,0x9d895e);arenaBounds(0x75694f);
  building(-31,-29,16,10,6,0xb79d6d);building(30,-29,15,10,6,0xc5a978);building(-30,29,17,11,6,0xb99d70);building(30,29,16,10,6,0xcbb783);
  cover(-17,-31,12,1.5,2.2,0x9f875e);cover(16,-31,11,1.5,2.2,0xb69a6d);cover(-17,31,12,1.5,2.2,0x9e855d);cover(17,31,12,1.5,2.2,0xb69a6d);
  cover(-25,-14,2,15,2.8,0xb69a73);cover(-17,-8,2,12,2.5,0xc1a878);cover(25,-14,2,15,2.8,0xb69a73);cover(17,-8,2,12,2.5,0xc1a878);
  cover(-27,13,12,1.7,2.4,0xb89c6d);cover(27,13,12,1.7,2.4,0xb89c6d);cover(-12,22,2,12,2.1,0xc3aa79);cover(12,22,2,12,2.1,0xc3aa79);
  pillar(-8,-18,1.2,3.4,0x98815c);pillar(8,-18,1.2,3.4,0x98815c);pillar(-8,18,1.2,3.4,0x98815c);pillar(8,18,1.2,3.4,0x98815c);
  for(const p of [[-34,0],[34,0],[-5,-34],[5,-34],[-5,34],[5,34]])pillar(p[0],p[1],.75,2.4,0xc2ad7e);
  cover(-3,-5,7,1.2,1.2,0xa38b63);cover(3,5,7,1.2,1.2,0xa38b63);
 }else if(mapId===2){
  scene.background=new THREE.Color(0x77818a);scene.fog=new THREE.Fog(0x77818a,35,110);arenaFloor(0x555c60,0x737c80);arenaBounds(0x41494d);
  for(const x of [-31,-10,11,32])for(const z of [-28,0,28])building(x,z,11,13,5.5,0x9da6a8);
  for(const z of [-20,20]){cover(-20,z,10,2.2,2.6,0x59656a);cover(0,z,10,2.2,2.6,0x657176);cover(20,z,10,2.2,2.6,0x59656a);}
  for(const x of [-28,28]){cover(x,-9,2,12,2.8,0x68777c);cover(x,9,2,12,2.8,0x68777c);}
  for(const p of [[-20,-9],[20,-9],[-20,9],[20,9]]){const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,3,12),mat(0x697e86,.45,.35));tank.position.set(p[0],1.5,p[1]);addArenaObject(tank);obstacles.push({x:p[0],z:p[1],w:3.2,d:3.2,h:3,mesh:tank});}
  for(let i=-3;i<=3;i++)if(i!==0)cover(i*5,0,2.2,2.2,1.3,0x768084);
  cover(0,-34,16,2,2.2,0x69767b);cover(0,34,16,2,2.2,0x69767b);
 }else{
  scene.background=new THREE.Color(0x94a9b2);scene.fog=new THREE.Fog(0x94a9b2,40,115);arenaFloor(0x777879,0xa2a6a2);arenaBounds(0x3e4547);
  for(const p of [[-31,-29,13,13,10],[0,-31,14,12,12],[31,-29,13,14,9],[-31,29,14,13,9],[0,31,14,12,11],[31,29,13,13,10]])building(p[0],p[1],p[2],p[3],p[4],p[4]%2?0x9f8070:0xaab0aa);
  for(const z of [-15,15]){box(5,.04,66,0x42494b,0,.03,z,0,false);for(const x of [-24,-12,12,24])box(3,.08,1.2,0xd8d2b8,x,.08,z,0,false);}
  for(const x of [-22,22]){cover(x,-3,2,10,1.1,0xb7b1a3);cover(x,3,2,10,1.1,0xb7b1a3);}
  for(const p of [[-18,-22],[18,-22],[-18,22],[18,22],[-37,0],[37,0]])tree(p[0],p[1],.9);
  for(const p of [[-9,-8],[9,-8],[-9,8],[9,8]]){box(3.3,1.35,5.2,0xc06d43,p[0],.68,p[1]);box(3.1,.12,5,0x353d40,p[0],1.4,p[1],.25);}
  for(const p of [[-34,-13],[34,-13],[-34,13],[34,13]])streetLight(p[0],p[1]);
  cover(-4,-25,8,1.2,1.2,0x9b9e98);cover(4,25,8,1.2,1.2,0x9b9e98);
 }
 currentMapId=mapId;setText('mapName',['KHU HUẤN LUYỆN','PHẾ TÍCH SA MẠC','KHO CÔNG NGHIỆP','THÀNH PHỐ LOW-POLY'][mapId]||'ĐẤU TRƯỜNG');
}
function isWalkable(x,z,radius=.48){
 if(x<-41||x>41||z<-41||z>41)return false;
 for(const o of obstacles){if(o.h>.35&&Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius)return false;}
 return true;
}
function findZombieSpawn(){
 const candidates=[];
 for(let i=0;i<900;i++){
  const x=THREE.MathUtils.randFloat(-39,39),z=THREE.MathUtils.randFloat(-39,39),d=Math.hypot(x-camera.position.x,z-camera.position.z);
  if(d<15||!isWalkable(x,z,.95))continue;
  let clear=true;for(const other of zombies.values()){if(Math.hypot(other.model.position.x-x,other.model.position.z-z)<1.65){clear=false;break;}}
  if(clear)candidates.push({x,z,d});
 }
 if(!candidates.length){
  const nav=getNavCache();
  for(let i=0;i<nav.length;i++){if(!nav[i])continue;const p=navPoint(i),d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z);if(d<12||!isWalkable(p.x,p.z,.95))continue;let clear=true;for(const other of zombies.values()){if(Math.hypot(other.model.position.x-p.x,other.model.position.z-p.z)<1.65){clear=false;break;}}if(clear)candidates.push({x:p.x,z:p.z,d});}
 }
 if(!candidates.length)return null;
 candidates.sort((a,b)=>b.d-a.d);
 const pool=candidates.slice(0,Math.min(18,candidates.length)),pick=pool[Math.floor(Math.random()*pool.length)];
 return new THREE.Vector3(pick.x,0,pick.z);
}
const NAV_N=37,NAV_MIN=-39.6,NAV_STEP=2.2;let navCache=null;
function getNavCache(){if(navCache)return navCache;navCache=new Uint8Array(NAV_N*NAV_N);for(let i=0;i<navCache.length;i++){const p=navPoint(i);navCache[i]=isWalkable(p.x,p.z,.48)?1:0;}return navCache;}
function navPoint(index){const x=index%NAV_N,z=Math.floor(index/NAV_N);return {x:NAV_MIN+x*NAV_STEP,z:NAV_MIN+z*NAV_STEP};}
function nearestNavIndex(pos){
 const ix=THREE.MathUtils.clamp(Math.round((pos.x-NAV_MIN)/NAV_STEP),0,NAV_N-1),iz=THREE.MathUtils.clamp(Math.round((pos.z-NAV_MIN)/NAV_STEP),0,NAV_N-1);
 for(let r=0;r<7;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const x=ix+dx,z=iz+dz;if(x<0||z<0||x>=NAV_N||z>=NAV_N)continue;const idx=z*NAV_N+x;if(getNavCache()[idx])return idx;}
 return -1;
}
function findZombiePath(from,to){
 const start=nearestNavIndex(from),goal=nearestNavIndex(to);if(start<0||goal<0)return [];
 const total=NAV_N*NAV_N,parent=new Int32Array(total),queue=new Int32Array(total);parent.fill(-2);let head=0,tail=0;queue[tail++]=start;parent[start]=-1;
 while(head<tail&&parent[goal]===-2){const cur=queue[head++],x=cur%NAV_N,z=Math.floor(cur/NAV_N),next=[x>0?cur-1:-1,x<NAV_N-1?cur+1:-1,z>0?cur-NAV_N:-1,z<NAV_N-1?cur+NAV_N:-1];for(const n of next){if(n<0||parent[n]!==-2)continue;if(!getNavCache()[n])continue;parent[n]=cur;queue[tail++]=n;}}
 if(parent[goal]===-2)return [];
 const path=[];for(let cur=goal;cur!==-1&&cur!==start;cur=parent[cur])path.push(navPoint(cur));path.reverse();return path;
}
function setArenaMap(id){id=THREE.MathUtils.clamp(Number(id)||0,0,3);if(id!==currentMapId){buildArenaMap(id);navCache=null;}}
buildArenaMap(0);

const weapon=new THREE.Group();camera.add(weapon);scene.add(camera);
const gunMat=mat(0x222b30,.3,.72),poly=mat(0x252c2f,.72,.05),tan=mat(0xc6a45f,.72,.08),rubber=mat(0x171d20,.9),metal=mat(0x78838a,.28,.78),skin=mat(0xb98260,.82),sleeve=mat(0x263a43,.9);
function part(parent,w,h,d,material,x,y,z,rx=0,ry=0,rz=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o;}
function capsulePart(parent,r,len,material,x,y,z,rx=Math.PI/2,ry=0,rz=0){const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,3,8),material);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o;}
function spherePart(parent,material,x,y,z,sx,sy,sz){const o=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;}
const weaponModel=new THREE.Group();weapon.add(weaponModel);
part(weaponModel,.24,.24,.64,gunMat,.34,-.25,-.61);part(weaponModel,.29,.19,.48,tan,.34,-.25,-.91);part(weaponModel,.18,.17,.55,poly,.34,-.24,-1.27);part(weaponModel,.16,.13,.28,metal,.34,-.24,-1.56);
part(weaponModel,.28,.1,.34,poly,.34,-.16,-.46);part(weaponModel,.22,.22,.38,poly,.34,-.26,-.26);part(weaponModel,.2,.38,.23,rubber,.34,-.52,-.43,-.2);part(weaponModel,.18,.38,.14,poly,.34,-.57,-.78,-.12);
const optic=new THREE.Group();optic.position.set(.34,-.07,-.72);weaponModel.add(optic);part(optic,.22,.12,.23,rubber,0,.04,0);
const lens=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.025,20),new THREE.MeshBasicMaterial({color:0x68c6d4,transparent:true,opacity:.7}));lens.rotation.x=Math.PI/2;lens.position.set(0,.06,-.01);optic.add(lens);
const rightArm=new THREE.Group();rightArm.position.set(.29,-.49,.05);weapon.add(rightArm);part(rightArm,.205,.19,.48,sleeve,0,-.015,-.12,.22,0,.035);
function buildDetailedHand(wrist,side){
 const palmMat=skin,knuckleMat=skin,nailMat=mat(0xc9917e),creaseMat=mat(0x9b6958),fingers=[],joints=[];
 // Palm: tapered low-poly volume with raised palm pads and wrist transition.
 const palm=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),palmMat);palm.scale.set(.115,.075,.19);palm.position.set(0,.005,-.105);wrist.add(palm);
 spherePart(wrist,palmMat,side*.052,-.002,-.205,.064,.058,.072);
 spherePart(wrist,palmMat,-side*.052,-.002,-.205,.064,.058,.072);
 part(wrist,.13,.012,.11,creaseMat,0,.065,-.12);
 // Four fingers: three articulated phalanges and visible knuckles per digit.
 for(let f=0;f<4;f++){
  const x=(f-1.5)*.052,root=new THREE.Group();root.position.set(x,.002,-.235);wrist.add(root);
  const length=[.125,.15,.145,.12][f],spread=(f-1.5)*.035;
  capsulePart(root,.025,length*.55,palmMat,0,0,-length*.25,-Math.PI/2,0,spread);
  spherePart(root,knuckleMat,0,0,-length*.53,.027,.027,.027);
  const mid=new THREE.Group();mid.position.set(0,0,-length*.53);root.add(mid);
  capsulePart(mid,.021,length*.43,palmMat,0,0,-length*.22,-Math.PI/2,0,spread*.45);
  spherePart(mid,knuckleMat,0,0,-length*.44,.022,.022,.022);
  const tip=new THREE.Group();tip.position.set(0,0,-length*.44);mid.add(tip);
  capsulePart(tip,.018,length*.34,palmMat,0,0,-length*.17,-Math.PI/2);
  spherePart(tip,knuckleMat,0,0,-length*.34,.019,.019,.02);
  const nail=part(tip,.022,.008,.032,nailMat,0,.017,-length*.33);
  nail.rotation.x=-.15;
  fingers.push({root,mid,tip});
  joints.push(root,mid,tip);
 }
 // Thumb is angled outward and has two independently animated joints.
 const thumbRoot=new THREE.Group();thumbRoot.position.set(side*.105,.002,-.115);thumbRoot.rotation.y=side*-.25;wrist.add(thumbRoot);
 capsulePart(thumbRoot,.031,.095,palmMat,side*.025,0,-.045,-Math.PI/2,0,side*-.55);
 spherePart(thumbRoot,knuckleMat,side*.05,0,-.09,.03,.03,.03);
 const thumbTip=new THREE.Group();thumbTip.position.set(side*.05,0,-.09);thumbRoot.add(thumbTip);
 capsulePart(thumbTip,.023,.075,palmMat,side*.025,0,-.035,-Math.PI/2,0,side*-.5);
 part(thumbTip,.025,.008,.03,nailMat,side*.025,.018,-.067);
 return {fingers,thumbRoot,thumbTip};
}
const rightWrist=new THREE.Group();rightWrist.position.set(.02,-.015,-.15);rightWrist.rotation.set(0,0,0);rightWrist.scale.setScalar(.96);rightArm.add(rightWrist);
const rightHand=buildDetailedHand(rightWrist,1),rightFingers=rightHand.fingers;
part(rightArm,.245,.235,.12,mat(0x344d58),0,-.01,-.055,.38,0,.06);part(rightArm,.19,.018,.025,mat(0x607984),0,.095,.115);
const leftArm=new THREE.Group();leftArm.position.set(.10,-.50,-.40);weapon.add(leftArm);part(leftArm,.19,.18,.43,sleeve,0,-.015,.12,.30,0,-.10);
const leftWrist=new THREE.Group();leftWrist.position.set(.20,.22,-.08);leftWrist.rotation.set(0,0,0);leftWrist.scale.setScalar(.92);leftArm.add(leftWrist);
const leftHand=buildDetailedHand(leftWrist,-1),leftFingers=leftHand.fingers;
 // Keep detailed hands in front of the weapon geometry so they cannot disappear behind the gun.
 function forceHandVisible(root,order){
  root.traverse(o=>{
   if(!o.isMesh)return;
   o.renderOrder=order;
   const materials=Array.isArray(o.material)?o.material:[o.material];
   for(const m of materials){m.depthTest=false;m.depthWrite=false;}
  });
 }
 forceHandVisible(rightWrist,30);forceHandVisible(leftWrist,30);
 rightWrist.visible=true;leftWrist.visible=true;rightArm.visible=true;leftArm.visible=true;
part(leftArm,.225,.22,.12,mat(0x344d58),0,-.015,-.055,.42,0,-.12);part(leftArm,.18,.018,.025,mat(0x607984),0,.09,.12);
const mag=part(weaponModel,.16,.38,.22,gunMat,.34,-.52,-.79,-.18);part(weaponModel,.17,.045,.23,metal,.34,-.71,-.82,-.18);
const flash=new THREE.PointLight(0xffb65c,0,7);flash.position.set(.34,-.22,-1.8);weaponModel.add(flash);
const weaponVariants={rifle:weaponModel};
function addVariant(name,parts){const g=new THREE.Group();weapon.add(g);for(const p of parts)part(g,...p);weaponVariants[name]=g;}
addVariant('pistol',[[.2,.2,.5,gunMat,.34,-.25,-.72],[.19,.14,.28,tan,.34,-.25,-.99],[.17,.34,.2,rubber,.34,-.5,-.51,-.18],[.12,.08,.15,metal,.34,-.12,-.62]]);
addVariant('smg',[[.24,.22,.62,gunMat,.34,-.25,-.68],[.23,.17,.62,tan,.34,-.25,-1.13],[.18,.18,.34,poly,.34,-.25,-.28],[.16,.34,.2,rubber,.34,-.5,-.5,-.18]]);
addVariant('shotgun',[[.24,.23,.7,gunMat,.34,-.25,-.68],[.25,.18,.75,tan,.34,-.25,-1.24],[.2,.17,.34,poly,.34,-.25,-.25],[.17,.37,.22,rubber,.34,-.51,-.48,-.18],[.16,.18,.22,metal,.34,-.23,-1.62]]);
addVariant('sniper',[[.25,.23,.85,gunMat,.34,-.25,-.72],[.24,.16,1.05,tan,.34,-.25,-1.47],[.25,.15,.3,poly,.34,-.25,-.22],[.18,.4,.22,rubber,.34,-.52,-.48,-.18],[.3,.15,.3,gunMat,.34,-.09,-.75],[.13,.16,.35,metal,.34,-.02,-.78]]);
const rifleBolt=part(weaponModel,.07,.045,.16,metal,.49,-.12,-.72);const weaponAnims={rifle:{mag,flash,magHomeY:mag.position.y,bolt:rifleBolt,boltHomeZ:rifleBolt.position.z}};
function cylWeapon(parent,r,len,material,x,y,z,rx=Math.PI/2){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),material);o.rotation.x=rx;o.position.set(x,y,z);parent.add(o);return o;}
for(const key of ['pistol','smg','shotgun','sniper']){const g=weaponVariants[key],light=new THREE.PointLight(0xffb65c,0,6);light.position.set(.34,-.23,-1.65);g.add(light);const bolt=part(g,.07,.04,.14,metal,.49,-.12,-.72);weaponAnims[key]={flash:light,bolt,boltHomeZ:bolt.position.z};if(key==='shotgun'){const pump=part(g,.2,.09,.28,rubber,.34,-.38,-1.13);weaponAnims[key].pump=pump;weaponAnims[key].pumpHomeZ=pump.position.z;}}
function addDetailedWeapon(name,spec){
 const g=new THREE.Group();weapon.add(g);
 part(g,.27,.2,spec.length||.76,gunMat,.34,-.25,-.72);
 part(g,.29,.16,.34,poly,.34,-.25,-.4);
 part(g,.22,.16,(spec.length||.76)*.55,spec.handguard||tan,.34,-.25,-.92);
 cylWeapon(g,.045,spec.barrel||.62,metal,.34,-.24,-1.38);
 cylWeapon(g,.065,.09,gunMat,.34,-.24,-1.72);
 if(spec.stock!==false){part(g,.2,.2,.45,spec.wood?tan:rubber,.34,-.26,-.18,0,0,spec.stockAngle||0);part(g,.22,.24,.12,poly,.34,-.26,.025);}
 if(spec.mag==='drum'){const drum=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.13,18),gunMat);drum.rotation.x=Math.PI/2;drum.position.set(.34,-.48,-.8);g.add(drum);part(g,.1,.16,.13,metal,.34,-.58,-.8);weaponAnims[name]={mag:drum,magHomeY:drum.position.y};}
 else if(spec.mag!=='none'){const magazine=part(g,spec.curved?.16:.14,spec.curved?.38:.3,.18,gunMat,.34,-.48,-.82,0,0,spec.curved?.15:0);part(g,.1,.05,.19,metal,.34,-.66,-.82);weaponAnims[name]={mag:magazine,magHomeY:magazine.position.y};}
 else weaponAnims[name]={};
 if(spec.optic){part(g,.19,.08,.22,rubber,.34,-.09,-.76);cylWeapon(g,.055,.08,metal,.34,-.08,-.83,0);}
 if(spec.bipod){part(g,.035,.28,.035,metal,.22,-.44,-1.28,.15);part(g,.035,.28,.035,metal,.46,-.44,-1.28,-.15);}
 const bolt=part(g,.08,.045,.18,metal,.49,-.12,-.72);
 const light=new THREE.PointLight(0xffb65c,0,7);light.position.set(.34,-.23,-1.78);g.add(light);
 weaponAnims[name]={...(weaponAnims[name]||{}),bolt,boltHomeZ:bolt.position.z,flash:light};
 if(spec.sixBarrel){const spin=new THREE.Group();spin.position.set(.34,-.24,-1.37);g.add(spin);for(let i=0;i<6;i++){const a=i*Math.PI/3;cylWeapon(spin,.035,.78,metal,Math.cos(a)*.105,Math.sin(a)*.105,0);}cylWeapon(spin,.075,.18,gunMat,0,0,0);const guard=new THREE.Mesh(new THREE.TorusGeometry(.22,.025,8,20),metal);guard.position.set(.34,-.24,-1.37);g.add(guard);weaponAnims[name].spin=spin;}
 if(spec.launcher){const tube=cylWeapon(g,.13,1.18,gunMat,.34,-.24,-1.02);cylWeapon(g,.17,.12,metal,.34,-.24,-1.62);const sight=part(g,.08,.16,.15,metal,.52,-.07,-.78);weaponAnims[name].tube=tube;weaponAnims[name].sight=sight;}
 weaponVariants[name]=g;
}
addDetailedWeapon('ak74u',{length:.58,barrel:.42,curved:true,handguard:tan});
addDetailedWeapon('p90',{length:.62,barrel:.48,stock:false,mag:'none',optic:true,handguard:poly});
addDetailedWeapon('ppsh',{length:.72,barrel:.55,wood:true,mag:'drum',handguard:tan});
addDetailedWeapon('garand',{length:.9,barrel:.86,wood:true,mag:'none'});
addDetailedWeapon('mp40',{length:.7,barrel:.52,mag:'none',handguard:poly});
addDetailedWeapon('aa12',{length:.74,barrel:.65,mag:'drum',handguard:poly});
addDetailedWeapon('mg42',{length:.9,barrel:.92,mag:'drum',bipod:true,handguard:gunMat});
addDetailedWeapon('m60',{length:.95,barrel:1.02,mag:'drum',bipod:true,handguard:poly});
addDetailedWeapon('minigun',{length:.68,barrel:.75,stock:false,mag:'none',sixBarrel:true,handguard:gunMat});
addDetailedWeapon('rpg',{length:1.05,barrel:1.05,stock:false,mag:'none',launcher:true,handguard:poly});
addDetailedWeapon('l86',{length:.94,barrel:.88,mag:'none',bipod:true,optic:true,handguard:poly});
addDetailedWeapon('mg36',{length:.82,barrel:.82,mag:'drum',optic:true,handguard:tan});
addDetailedWeapon('pkp',{length:1,barrel:1.04,mag:'drum',bipod:true,handguard:gunMat});
addDetailedWeapon('mk46',{length:.92,barrel:.96,mag:'drum',bipod:true,handguard:poly});
addDetailedWeapon('ksg12',{length:.72,barrel:.7,mag:'none',handguard:gunMat});
addDetailedWeapon('striker',{length:.7,barrel:.62,mag:'drum',stock:true,handguard:poly});
addDetailedWeapon('m1887',{length:.82,barrel:.72,wood:true,mag:'none',handguard:tan});
addDetailedWeapon('springfield',{length:1.12,barrel:1.16,wood:true,mag:'none',optic:true,handguard:tan});
addDetailedWeapon('mosin',{length:1.12,barrel:1.15,wood:true,mag:'none',handguard:tan});
addDetailedWeapon('svt40',{length:.98,barrel:.98,wood:true,mag:'none',handguard:tan});
addDetailedWeapon('thompson',{length:.78,barrel:.67,wood:true,mag:'drum',handguard:tan});
addDetailedWeapon('dp28',{length:.98,barrel:1,mag:'drum',bipod:true,handguard:gunMat});
addDetailedWeapon('stg44',{length:.84,barrel:.85,wood:true,curved:true,handguard:tan});
addDetailedWeapon('m1a1',{length:.72,barrel:.68,wood:true,curved:true,handguard:tan});
addDetailedWeapon('bar',{length:1,barrel:1.02,wood:true,mag:'none',bipod:true,handguard:tan});
function detailAllWeapons(){
 for(const [name,g] of Object.entries(weaponVariants)){
  part(g,.075,.035,.78,metal,.34,-.125,-.78);
  for(let n=0;n<7;n++)part(g,.082,.018,.035,poly,.34,-.101,-.48-n*.085);
  part(g,.075,.09,.055,metal,.34,-.075,-.39);
  part(g,.055,.11,.045,metal,.34,-.065,-1.35);
  part(g,.13,.075,.025,poly,.49,-.235,-.78);
  part(g,.075,.035,.13,metal,.52,-.19,-.78);
  const guard=new THREE.Mesh(new THREE.TorusGeometry(.082,.012,6,16),metal);guard.scale.set(.78,1,.55);guard.position.set(.34,-.405,-.49);g.add(guard);
  part(g,.018,.075,.025,metal,.34,-.39,-.53,.18);
  const collar=new THREE.Mesh(new THREE.CylinderGeometry(.068,.068,.075,16),metal);collar.rotation.x=Math.PI/2;collar.position.set(.34,-.24,-1.73);g.add(collar);
  const bore=new THREE.Mesh(new THREE.CylinderGeometry(.032,.032,.078,14),rubber);bore.rotation.x=Math.PI/2;bore.position.set(.34,-.24,-1.773);g.add(bore);
  for(const z of [-.58,-.72,-.86])spherePart(g,metal,.205,-.24,z,.012,.012,.012);
  part(g,.17,.24,.035,rubber,.34,-.51,-.43,.08);
  if(name==='pistol'||name==='rifle'||name==='ak74u'||name==='stg44')part(g,.17,.045,.24,metal,.34,-.69,-.5);
 }
}
detailAllWeapons();
const weaponStats={
 pistol:{label:'M1911',mag:12,reserve:48,delay:285,damage:28,reload:1250,kick:.55},
 rifle:{label:'AK-47',mag:30,reserve:150,delay:115,damage:22,reload:1650,kick:.85},
 smg:{label:'MP5',mag:36,reserve:180,delay:82,damage:13,reload:1450,kick:.42},
 shotgun:{label:'SPAS-12',mag:8,reserve:48,delay:620,damage:48,reload:1900,kick:1.4},
 sniper:{label:'KAR98K',mag:5,reserve:35,delay:950,damage:92,reload:2150,kick:1.8},
 ak74u:{label:'AK-74U',mag:30,reserve:150,delay:105,damage:19,reload:1500,kick:.72},
 p90:{label:'P90',mag:50,reserve:200,delay:72,damage:11,reload:1750,kick:.38},
 ppsh:{label:'PPSh-41',mag:60,reserve:240,delay:68,damage:12,reload:1900,kick:.55},
 garand:{label:'M1 GARAND',mag:8,reserve:64,delay:430,damage:52,reload:1750,kick:1.05},
 mp40:{label:'MP40',mag:32,reserve:160,delay:105,damage:15,reload:1550,kick:.58},
 aa12:{label:'AA-12',mag:20,reserve:100,delay:170,damage:25,reload:2200,kick:1.05},
 mg42:{label:'MG42',mag:90,reserve:270,delay:58,damage:10,reload:2700,kick:.65},
 m60:{label:'M60E4',mag:100,reserve:300,delay:78,damage:14,reload:2850,kick:.72},
 minigun:{label:'6 NÒNG',mag:150,reserve:450,delay:48,damage:8,reload:3300,kick:.38},
 rpg:{label:'RPG',mag:1,reserve:8,delay:1150,damage:130,reload:2350,kick:2.2,explosive:true},
 l86:{label:'L86 LSW',mag:30,reserve:180,delay:110,damage:16,reload:1900,kick:.72},
 mg36:{label:'MG36',mag:100,reserve:300,delay:70,damage:12,reload:2600,kick:.62},
 pkp:{label:'PKP',mag:100,reserve:300,delay:75,damage:14,reload:2900,kick:.78},
 mk46:{label:'MK46',mag:80,reserve:240,delay:68,damage:13,reload:2700,kick:.67},
 ksg12:{label:'KSG-12',mag:14,reserve:84,delay:430,damage:38,reload:2100,kick:1.25},
 striker:{label:'STRIKER',mag:12,reserve:72,delay:400,damage:34,reload:2050,kick:1.15},
 m1887:{label:'MODEL 1887',mag:2,reserve:24,delay:780,damage:90,reload:1600,kick:1.65},
 springfield:{label:'SPRINGFIELD',mag:5,reserve:30,delay:900,damage:88,reload:2200,kick:1.7},
 mosin:{label:'MOSIN NAGANT',mag:5,reserve:35,delay:880,damage:86,reload:2200,kick:1.7},
 svt40:{label:'SVT-40',mag:10,reserve:80,delay:360,damage:48,reload:1950,kick:1.05},
 thompson:{label:'THOMPSON',mag:50,reserve:200,delay:90,damage:13,reload:1850,kick:.62},
 dp28:{label:'DP-28',mag:47,reserve:188,delay:95,damage:14,reload:2500,kick:.72},
 stg44:{label:'STG-44',mag:30,reserve:150,delay:110,damage:20,reload:1650,kick:.8},
 m1a1:{label:'M1A1 CARBINE',mag:30,reserve:150,delay:115,damage:18,reload:1550,kick:.65},
 bar:{label:'BAR',mag:20,reserve:120,delay:150,damage:25,reload:2000,kick:1.05}
};
function chooseWeapon(type,force=false){if(!weaponStats[type]||(!force&&type===weaponType))return;switchFrom=performance.now();switchPhase=1;weaponType=type;for(const [key,g] of Object.entries(weaponVariants))g.visible=key===type;ammo=weaponStats[type].mag;reserve=weaponStats[type].reserve;reloading=false;fireAt=0;refreshHud();document.querySelectorAll('[data-weapon]').forEach(b=>b.classList.toggle('active',b.dataset.weapon===type));const selector=$('#weaponSelect');if(selector)selector.value=type;}
for(const [key,g] of Object.entries(weaponVariants))g.visible=key==='rifle';for(const [key,g] of Object.entries(weaponVariants))g.visible=key==='rifle';
let recoil=0,reloadProgress=0,reloadTimer=0,flashTimer=0,fireHeld=false,lookPointer=null,lastLookX=0,lastLookY=0,jumpVelocity=0,onGround=true,switchPhase=0,switchFrom=0;const casings=[];
function ejectCasing(){const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.09,8),metal);m.rotation.z=Math.PI/2;m.position.copy(camera.position).add(new THREE.Vector3(.48,-.34,-.72).applyEuler(camera.rotation));scene.add(m);casings.push({m,v:new THREE.Vector3(1.8+Math.random(),1.8+Math.random(),-.4+Math.random()).applyEuler(camera.rotation),life:1.25});}
const enemies=new Map(),remote=new Map(),zombies=new Map(),rocketEffects=[],shotTracers=[],muzzleBursts=[],raycaster=new THREE.Raycaster(),clock=new THREE.Clock(),particles=[];const coverMeshes=obstacles.map(o=>o.mesh);let survivalWave=0,zombiesAlive=0,zombiesToSpawn=0,zombieSpawnAt=0,waveBreakAt=0,zombieSerial=0;
function makeEnemy(color=0xd85b52){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,4,8),mat(color));body.position.y=1.05;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),mat(0xd5ad8d));head.position.y=1.78;g.add(head);const visor=new THREE.Mesh(new THREE.BoxGeometry(.34,.1,.08),mat(0x263d4b,.2,.4));visor.position.set(0,1.82,.24);g.add(visor);scene.add(g);return g;}
function makeZombie(){
 const g=new THREE.Group(),zs=mat(0x71836a,.95),cloth=mat(0x343c38,.98),eyes=new THREE.MeshBasicMaterial({color:0xb7ee76});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.3,.58,4,7),cloth);torso.position.y=1.02;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,12,10),zs);head.position.set(0,1.58,.015);g.add(head);
 for(const x of [-.09,.09]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),eyes);eye.position.set(x,1.61,.205);g.add(eye);}
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const arm=new THREE.Group();arm.position.set(side*.34,1.28,0);capsulePart(arm,.085,.34,zs,0,-.22,0,0,0,side*.22);spherePart(arm,zs,0,-.43,.005,.085,.07,.09);g.add(arm);arms.push(arm);
  const leg=new THREE.Group();leg.position.set(side*.14,.58,0);capsulePart(leg,.105,.38,cloth,0,-.2,0,0,0,side*.04);g.add(leg);legs.push(leg);
 }
 const patch=part(g,.23,.12,.035,mat(0x59604a),.04,1.19,.17,.12,0,.08);
 g.userData={arms,legs,torso,head,patch};scene.add(g);return g;
}
function disposeZombieModel(model){model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});}function clearZombieWave(){for(const z of zombies.values()){scene.remove(z.model);disposeZombieModel(z.model);}zombies.clear();zombiesAlive=0;zombiesToSpawn=0;waveBreakAt=0;}
function startZombieWave(n){survivalWave=n;zombiesToSpawn=Math.min(28,4+n*2);zombieSpawnAt=performance.now()+900;waveBreakAt=0;const banner=$('#waveBanner');if(banner){banner.textContent='WAVE '+n;banner.classList.remove('show');void banner.offsetWidth;banner.classList.add('show');}combatNotice('WAVE '+n+' · '+zombiesToSpawn+' ZOMBIE');refreshHud();}
function spawnZombie(){
 const spawn=findZombieSpawn();if(!spawn)return false;
 const model=makeZombie(),id='Z'+(++zombieSerial);model.position.copy(spawn);
 const obj={id,model,hp:68+survivalWave*13,speed:1.15+Math.min(.9,survivalWave*.055),attackAt:0,phase:Math.random()*6,path:[],pathIndex:0,repathAt:0,pathGoal:new THREE.Vector3(Infinity,0,Infinity),stuckTime:0,lastPosition:spawn.clone()};
 zombies.set(id,obj);zombiesAlive++;refreshHud();return true;
}
function killZombie(z){
 if(!z||!zombies.has(z.id))return;
 const pos=z.model.position.clone();scene.remove(z.model);disposeZombieModel(z.model);zombies.delete(z.id);zombiesAlive=Math.max(0,zombiesAlive-1);kills++;showHit(true);combatNotice('ZOMBIE BỊ HẠ');
 for(let i=0;i<5;i++)addParticle(pos.clone().add(new THREE.Vector3(0,1,0)),0xb1d879);
 refreshHud();
}
function damageZombie(z,amount){if(!z||!zombies.has(z.id))return;z.hp-=amount;z.model.userData.torso.scale.set(1.05,.96,1.05);if(z.hp<=0)killZombie(z);}
function damageZombieArea(point,radius,damage){
 for(const z of [...zombies.values()]){const dist=z.model.position.clone().add(new THREE.Vector3(0,1,0)).distanceTo(point);if(dist<radius)damageZombie(z,damage*(1-dist/radius*.42));}
 for(let i=0;i<22;i++)addParticle(point,i%2?0xffb45b:0xffe39a);
}
function launchRocketVisual(end){
 const direction=end.clone().sub(camera.position).normalize(),start=camera.position.clone().add(direction.clone().multiplyScalar(.85)).add(new THREE.Vector3(0,-.12,0));
 const rocket=new THREE.Mesh(new THREE.CylinderGeometry(.035,.055,.38,8),mat(0x87918b,.45,.3));rocket.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);rocket.position.copy(start);scene.add(rocket);rocketEffects.push({mesh:rocket,start,end:end.clone(),t:0});
}
function updateZombieSurvival(dt,now){
 if(mode!=='zombie')return;
 if(zombiesToSpawn>0&&now>=zombieSpawnAt){if(spawnZombie()){zombiesToSpawn--;zombieSpawnAt=now+Math.max(420,900-survivalWave*18);}else{zombieSpawnAt=now+650;combatNotice('ĐANG TÌM VỊ TRÍ SPAWN AN TOÀN');}refreshHud();}
 for(const z of [...zombies.values()]){
  const p=z.model.position,dx=camera.position.x-p.x,dz=camera.position.z-p.z,dist=Math.hypot(dx,dz);z.phase+=dt*7;
  if(dist>1.32){
   if(now>=z.repathAt||z.pathGoal.distanceTo(camera.position)>3){z.path=findZombiePath(p,camera.position);z.pathIndex=0;z.repathAt=now+700;z.pathGoal.set(camera.position.x,0,camera.position.z);}
   while(z.pathIndex<z.path.length&&Math.hypot(z.path[z.pathIndex].x-p.x,z.path[z.pathIndex].z-p.z)<.8)z.pathIndex++;
   let tx=camera.position.x,tz=camera.position.z;if(z.pathIndex<z.path.length){tx=z.path[z.pathIndex].x;tz=z.path[z.pathIndex].z;}
   const vx=tx-p.x,vz=tz-p.z,len=Math.hypot(vx,vz)||1,step=z.speed*dt,nx=p.x+vx/len*step,nz=p.z+vz/len*step;
   if(isWalkable(nx,nz,.5)){p.x=nx;p.z=nz;z.stuckTime=Math.max(0,z.stuckTime-dt*2);}else{z.stuckTime+=dt;z.repathAt=0;}
   if(z.lastPosition.distanceTo(p)<.012)z.stuckTime+=dt;else z.stuckTime=0;z.lastPosition.copy(p);
   if(z.stuckTime>.7){z.path=[];z.pathIndex=0;z.repathAt=0;z.stuckTime=0;const sidesteps=[[-1,0],[1,0],[0,-1],[0,1],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]];for(const v of sidesteps){const sx=p.x+v[0]*.85,sz=p.z+v[1]*.85;if(isWalkable(sx,sz,.5)){p.set(sx,0,sz);break;}}}
  }else if(now>z.attackAt){
   z.attackAt=now+Math.max(620,1050-survivalWave*14);hp=Math.max(0,hp-(7+Math.min(9,survivalWave)));showDamage();audio('hit');camera.position.x+=dx/(dist||1)*.18;camera.position.z+=dz/(dist||1)*.18;
   if(hp<=0){hp=100;clearZombieWave();camera.position.set(0,1.7,0);yaw=0;camera.rotation.set(pitch,yaw,0,'YXZ');startZombieWave(Math.max(1,survivalWave-1));combatNotice('BẠN ĐÃ GỤC · THỬ LẠI WAVE');return;}
  }
  z.model.rotation.y=Math.atan2(dx,dz);const arms=z.model.userData.arms,legs=z.model.userData.legs;
  arms[0].rotation.x=Math.sin(z.phase)*.45-.35;arms[1].rotation.x=-Math.sin(z.phase)*.45-.35;legs[0].rotation.x=-Math.sin(z.phase)*.5;legs[1].rotation.x=Math.sin(z.phase)*.5;
 }
 if(zombiesToSpawn===0&&zombiesAlive===0){if(!waveBreakAt){waveBreakAt=now+2600;combatNotice('WAVE '+survivalWave+' HOÀN THÀNH');}else if(now>=waveBreakAt){const next=survivalWave+1;startZombieWave(next);if(next%3===0){const pool=Object.keys(weaponStats),gift=pool[Math.floor(Math.random()*pool.length)];chooseWeapon(gift,true);combatNotice('THƯỞNG VŨ KHÍ: '+weaponStats[gift].label);}}}
}
function addParticle(pos,color=0xffb55d){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),new THREE.MeshBasicMaterial({color,transparent:true}));m.position.copy(pos);scene.add(m);particles.push({m,t:.28,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3)});}
function spawnShotVisual(start,end,color=0xffd58a){
 const geo=new THREE.BufferGeometry().setFromPoints([start,end]);
 const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity:.92}));
 scene.add(line);shotTracers.push({line,t:.095});
 const dir=end.clone().sub(start).normalize();
 const flash=new THREE.Mesh(new THREE.ConeGeometry(.075,.24,7),new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
 flash.position.copy(start).addScaledVector(dir,.12);flash.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);scene.add(flash);muzzleBursts.push({mesh:flash,t:.065});
}

function audio(kind){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio.ctx=audio.ctx||new AC();const c=audio.ctx;if(c.state==='suspended')c.resume();let now=c.currentTime;const osc=c.createOscillator(),gain=c.createGain(),filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=kind==='shot'?1200:650;osc.type=kind==='shot'?'sawtooth':'triangle';osc.frequency.setValueAtTime(kind==='shot'?155:kind==='reload'?430:100,now);osc.frequency.exponentialRampToValueAtTime(kind==='shot'?48:kind==='reload'?210:55,now+.13);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(kind==='shot'?.2:.09,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+(kind==='shot'?.18:.24));osc.connect(filter);filter.connect(gain);gain.connect(c.destination);osc.start(now);osc.stop(now+.25);}catch(e){}}
addEventListener('pointerdown',()=>{if(audio.ctx?.state==='suspended')audio.ctx.resume();},{once:true});
function setText(id,value){const el=document.getElementById(id);if(el)el.textContent=value;}function combatNotice(msg){const el=$('#combatNotice');if(!el)return;el.textContent=msg;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}function showHit(kill=false){const el=$('#hitMarker');if(!el)return;el.classList.toggle('kill',kill);el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}function showDamage(){const el=$('#damageFlash');if(!el)return;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');}
function refreshHud(){setText('hpText',hp);const fill=$('#hpFill');if(fill)fill.style.width=hp+'%';setText('ammoText',reloading?'ĐANG NẠP':ammo+' / '+reserve);setText('weaponName',weaponStats[weaponType]?.label||'RIFLE');setText('killText',mode==='zombie'?'HẠ '+kills:'HẠ GỤC '+kills);setText('teamText',mode==='zombie'?'SINH TỒN':mode.toUpperCase()+' · '+(team===0?'XANH':'ĐỎ'));setText('waveText','WAVE '+survivalWave);setText('zombiesText','ZOMBIE CÒN: '+(zombiesAlive+zombiesToSpawn));setText('mapName',['HUẤN LUYỆN','SA MẠC','KHO CÔNG NGHIỆP','THÀNH PHỐ'][currentMapId]||'ĐẤU TRƯỜNG');}
function clearRemotePlayers(){for(const model of remote.values()){scene.remove(model);model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});}remote.clear();}function spawnEnemy(id,color){const model=makeEnemy(color);const obj={id,model,hp:100,team:team===0?1:0,pos:new THREE.Vector3(0,0,-12),last:0};enemies.set(id,obj);return obj;}
function weaponKick(){recoil=weaponStats[weaponType]?.kick||1;flashTimer=.075;const wa=weaponAnims[weaponType]||{};if(wa.flash)wa.flash.intensity=weaponType==='rpg'?10:7;if(weaponType!=='rpg'&&weaponType!=='minigun')ejectCasing();for(let i=0;i<(weaponType==='rpg'?14:7);i++)addParticle(camera.position.clone().add(new THREE.Vector3(.34,-.22,-1.82).applyEuler(camera.rotation)),weaponType==='rpg'?0xff8b3d:0xffc16b);}
function shoot(){
 if(!started||reloading||performance.now()<fireAt)return;if(ammo<=0){audio('empty');return;}
 ammo--;fireAt=performance.now()+weaponStats[weaponType].delay;weaponKick();audio('shot');raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const targets=mode==='zombie'?[]:[...remote.entries()].filter(([id,o])=>o.team!==team).map(([id,o])=>({id,model:o}));
 if(mode==='1vBot'&&bot.alive&&bot.model)targets.push({id:'BOT',model:bot.model});
 if(mode==='zombie')for(const z of zombies.values())targets.push({id:z.id,model:z.model,kind:'zombie',zombie:z});
 const hits=raycaster.intersectObjects(targets.map(t=>t.model),true),coverHits=raycaster.intersectObjects(coverMeshes,false);
 const clearHit=hits.length&&(!coverHits.length||hits[0].distance<coverHits[0].distance);
 const muzzle=camera.position.clone().add(new THREE.Vector3(.34,-.22,-1.42).applyEuler(camera.rotation));
 const shotEnd=clearHit?hits[0].point:(coverHits.length?coverHits[0].point:camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(36)));
 spawnShotVisual(muzzle,shotEnd,weaponType==='rpg'?0xff8b42:0xffd58a);
 if(clearHit||coverHits.length){const impact=clearHit?hits[0].point:coverHits[0].point;for(let k=0;k<5;k++)addParticle(impact,0xffd18a);}

 if(weaponStats[weaponType].explosive){
  const impact=clearHit?hits[0].point:(coverHits.length?coverHits[0].point:camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(34)));
  launchRocketVisual(impact);if(mode==='zombie')damageZombieArea(impact,5.4,weaponStats[weaponType].damage);showHit(!!clearHit);
 }
 if(clearHit){
  let root=hits[0].object;while(root.parent&&!targets.some(t=>t.model===root))root=root.parent;
  const target=targets.find(t=>t.model===root);
  if(target){
   if(target.kind==='zombie'){
    if(!weaponStats[weaponType].explosive){damageZombie(target.zombie,weaponStats[weaponType].damage);for(let j=0;j<4;j++)addParticle(hits[0].point,0xffdc9a);showHit(false);}
   }else if(target.id==='BOT'){
    showHit(false);bot.hp=Math.max(0,bot.hp-weaponStats[weaponType].damage);
    if(bot.hp<=0){showHit(true);combatNotice('HẠ GỤC BOT');bot.alive=false;bot.respawn=performance.now()+3000;kills++;if(bot.model)bot.model.visible=false;}
   }else if(channel&&ready){showHit(false);channel.send({type:'broadcast',event:'fps-hit',payload:{target:target.id,damage:weaponStats[weaponType].damage}});}
  }
 }
 if(channel&&ready)channel.send({type:'broadcast',event:'fps-shot',payload:{id:myId,pos:camera.position.toArray(),yaw,pitch}});
 refreshHud();
}
function reload(){if(!started||reloading||ammo===weaponStats[weaponType].mag||reserve<=0)return;reloading=true;reloadProgress=0;reloadTimer=performance.now();audio('reload');}
function sendState(){if(mode!=='zombie'&&channel&&ready)channel.send({type:'broadcast',event:'fps-state',payload:{id:myId,team,pos:camera.position.toArray(),yaw,pitch,hp}});}
function connect(){const sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);channel=sb.channel('fps-'+room,{config:{presence:{key:myId},broadcast:{self:false}}});channel.on('presence',{event:'sync'},async()=>{const all=Object.values(channel.presenceState()).flat().sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0));const idx=all.findIndex(p=>p.id===myId);team=idx%2;camera.position.set(team===0?-32:32,1.7,0);yaw=team===0?-Math.PI/2:Math.PI/2;camera.rotation.set(pitch,yaw,0,'YXZ');$('#teamText').textContent=team===0?'ĐỘI XANH':'ĐỘI ĐỎ';});channel.on('broadcast',{event:'fps-state'},({payload:p})=>{if(!p||p.id===myId)return;let o=remote.get(p.id);if(!o){o=makeEnemy(p.team===team?0x52b8e8:0xe56a5c);remote.set(p.id,o);}o.position.set(p.pos[0],0,p.pos[2]);o.rotation.y=p.yaw;o.team=p.team;});channel.on('broadcast',{event:'fps-hit'},({payload:p})=>{if(p?.target===myId){hp=Math.max(0,hp-p.damage);showDamage();audio('hit');if(hp<=0){combatNotice('BẠN ĐÃ BỊ HẠ');hp=100;camera.position.set(team===0?-32:32,1.7,0);}refreshHud();}});channel.on('broadcast',{event:'fps-shot'},({payload:p})=>{if(p?.id!==myId){for(let i=0;i<3;i++)addParticle(new THREE.Vector3(...p.pos),0xffd08a);}});channel.subscribe(async status=>{if(status==='SUBSCRIBED'){ready=true;await channel.track({id:myId,name:$('#playerName').value,joinedAt:Date.now()});$('#connection').textContent='ĐÃ KẾT NỐI';}});}
function start(){mode=$('#modeSelect').value;room=($('#roomCode').value||'FPS01').toUpperCase();setArenaMap($('#mapSelect')?.value||0);started=true;hp=100;kills=0;clearZombieWave();clearRemotePlayers();if(channel){channel.unsubscribe();channel=null;ready=false;}if(bot.model)bot.model.visible=false;setText('connection',mode==='zombie'?'SOLO':mode==='1vBot'?'BOT':'ĐANG KẾT NỐI');$('#game').classList.toggle('survival-mode',mode==='zombie');$('#menu').classList.add('hidden');$('#game').classList.remove('hidden');if(mode==='zombie'){team=0;camera.position.set(0,1.7,0);yaw=0;const pool=Object.keys(weaponStats),gift=pool[Math.floor(Math.random()*pool.length)];chooseWeapon(gift,true);startZombieWave(1);}else{camera.position.set(-32,1.7,0);yaw=-Math.PI/2;if(mode!=='1vBot')connect();else{team=0;bot.pos.set(8,1,0);bot.hp=100;bot.alive=true;}}camera.rotation.set(pitch,yaw,0,'YXZ');refreshHud();renderer.domElement.requestPointerLock?.();}
const mapSelect=$('#mapSelect');if(mapSelect){const mapInfo=[['KHU HUẤN LUYỆN','Đấu trường chiến thuật · Nhiều vị trí ẩn nấp'],['PHẾ TÍCH SA MẠC','Hành lang đá · Sân trong rộng'],['KHO CÔNG NGHIỆP','Container · Nhà kho · Bồn chứa'],['THÀNH PHỐ LOW-POLY','Đường phố · Nhà cao tầng · Xe bỏ lại']];const updateMapPreview=()=>{const info=mapInfo[Number(mapSelect.value)]||mapInfo[0];setText('mapPreviewTitle',info[0]);setText('mapPreviewDesc',info[1]);};mapSelect.addEventListener('change',updateMapPreview);updateMapPreview();}
const startBtn=$('#startBtn'),adsBtn=$('#adsBtn'),fireBtn=$('#fireBtn'),reloadBtn=$('#reloadBtn'),exitBtn=$('#exitBtn');if(startBtn)startBtn.onclick=start;document.querySelectorAll('[data-weapon]').forEach(b=>b.addEventListener('click',()=>chooseWeapon(b.dataset.weapon)));if(adsBtn){adsBtn.addEventListener('pointerdown',e=>{e.preventDefault();ads=true;});adsBtn.addEventListener('pointerup',()=>ads=false);adsBtn.addEventListener('pointerleave',()=>ads=false);adsBtn.addEventListener('pointercancel',()=>ads=false);}if(fireBtn){fireBtn.addEventListener('pointerdown',e=>{e.preventDefault();fireHeld=true;fireBtn.setPointerCapture?.(e.pointerId);shoot();});for(const ev of ['pointerup','pointercancel','pointerleave'])fireBtn.addEventListener(ev,()=>fireHeld=false);}
if(reloadBtn)reloadBtn.onclick=reload;const jumpBtn=$('#jumpBtn');if(jumpBtn)jumpBtn.addEventListener('pointerdown',e=>{e.preventDefault();jump();});
const stick=$('#moveStick'),knob=$('#stickKnob');let stickId=null,stickRect=null;
if(stick&&knob){const resetStick=()=>{stickId=null;move.w=move.a=move.s=move.d=false;knob.style.transform='translate(0,0)';};stick.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stickRect=stick.getBoundingClientRect();stick.setPointerCapture(e.pointerId);updateStick(e);});const updateStick=e=>{if(e.pointerId!==stickId)return;const cx=stickRect.left+stickRect.width/2,cy=stickRect.top+stickRect.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=stickRect.width*.34,len=Math.hypot(dx,dy),scale=len>max?max/len:1,x=dx*scale,y=dy*scale;knob.style.transform='translate('+x+'px,'+y+'px)';move.a=x< -12;move.d=x>12;move.w=y< -12;move.s=y>12;};stick.addEventListener('pointermove',updateStick);stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);}
const weaponSelect=$('#weaponSelect');if(weaponSelect)weaponSelect.addEventListener('change',()=>chooseWeapon(weaponSelect.value));const swapBtn=$('#swapBtn');if(swapBtn)swapBtn.onclick=()=>{const order=Object.keys(weaponStats);chooseWeapon(order[(order.indexOf(weaponType)+1)%order.length]);};
if(adsBtn){adsBtn.addEventListener('click',e=>{e.preventDefault();ads=!ads;adsBtn.classList.toggle('active',ads);});}
renderer.domElement.style.touchAction='none';
renderer.domElement.addEventListener('pointerdown',e=>{if(!started||e.pointerType==='mouse'||e.clientX<innerWidth*.38)return;if(e.target.closest?.('button'))return;lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;renderer.domElement.setPointerCapture?.(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(lookPointer!==e.pointerId)return;const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;lastLookX=e.clientX;lastLookY=e.clientY;yaw-=dx*.006;pitch=Math.max(-1.15,Math.min(1.15,pitch-dy*.006));camera.rotation.set(pitch,yaw,0,'YXZ');});
const endLook=e=>{if(lookPointer===e.pointerId)lookPointer=null;};renderer.domElement.addEventListener('pointerup',endLook);renderer.domElement.addEventListener('pointercancel',endLook);if(exitBtn)exitBtn.onclick=()=>{started=false;clearZombieWave();clearRemotePlayers();if(channel){channel.unsubscribe();channel=null;ready=false;}if(bot.model)bot.model.visible=false;document.exitPointerLock?.();$('#game').classList.add('hidden');$('#menu').classList.remove('hidden');};
$('#modeSelect').onchange=()=>{};$('#roomCode').oninput=e=>room=e.target.value;
function jump(){if(!started||!onGround)return;onGround=false;jumpVelocity=6.2;audio('jump');}document.addEventListener('keydown',e=>{if(e.code==='KeyW')move.w=true;if(e.code==='KeyA')move.a=true;if(e.code==='KeyS')move.s=true;if(e.code==='KeyD')move.d=true;if(e.code==='KeyR')reload();if(e.code==='Digit1')chooseWeapon('pistol');if(e.code==='Digit2')chooseWeapon('rifle');if(e.code==='Digit3')chooseWeapon('smg');if(e.code==='Digit4')chooseWeapon('shotgun');if(e.code==='Digit5')chooseWeapon('sniper');if(e.code==='KeyQ'){const order=Object.keys(weaponStats);chooseWeapon(order[(order.indexOf(weaponType)+1)%order.length]);}if(e.code==='Space'){e.preventDefault();jump();}});
document.addEventListener('keyup',e=>{if(e.code==='KeyW')move.w=false;if(e.code==='KeyA')move.a=false;if(e.code==='KeyS')move.s=false;if(e.code==='KeyD')move.d=false;});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=Math.max(-1.15,Math.min(1.15,pitch-e.movementY*.0022));camera.rotation.set(pitch,yaw,0,'YXZ');}});
renderer.domElement.addEventListener('click',()=>{if(started&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});document.addEventListener('mousedown',e=>{if(started&&document.pointerLockElement===renderer.domElement&&e.button===0){fireHeld=true;shoot();}if(started&&e.button===2)ads=true;});document.addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false;if(e.button===2)ads=false;});document.addEventListener('contextmenu',e=>e.preventDefault());
function updateBot(dt,now){if(mode!=='1vBot')return;if(!bot.alive){if(now>bot.respawn){bot.alive=true;bot.hp=100;bot.pos.set(0,1,Math.random()*12-6);}return;}const target=camera.position,dir=new THREE.Vector3(target.x-bot.pos.x,0,target.z-bot.pos.z),dist=dir.length();if(dist>6){dir.normalize();bot.pos.addScaledVector(dir,dt*2.4);}if(dist<20&&now>bot.nextShot){bot.nextShot=now+1700;hp=Math.max(0,hp-7);audio('hit');if(hp<=0){hp=100;camera.position.set(-32,1.7,0);}refreshHud();}if(!bot.model)bot.model=makeEnemy(0xe65b53);bot.model.visible=true;bot.model.position.copy(bot.pos);bot.model.rotation.y=Math.atan2(target.x-bot.pos.x,target.z-bot.pos.z);}
let lastState=0;
const radar=$('#miniMap');const radarCtx=radar?.getContext('2d');
function drawRadar(){if(!radarCtx)return;const w=radar.width,h=radar.height;radarCtx.clearRect(0,0,w,h);radarCtx.fillStyle='rgba(10,25,22,.88)';radarCtx.fillRect(0,0,w,h);const sx=w/96,sz=h/96;radarCtx.strokeStyle='rgba(220,235,220,.22)';radarCtx.lineWidth=1;for(let i=0;i<=96;i+=12){radarCtx.beginPath();radarCtx.moveTo(i*sx,0);radarCtx.lineTo(i*sx,h);radarCtx.stroke();radarCtx.beginPath();radarCtx.moveTo(0,i*sz);radarCtx.lineTo(w,i*sz);radarCtx.stroke();}radarCtx.fillStyle='#78847d';for(const o of obstacles){radarCtx.fillRect((o.x-o.w/2+48)*sx,(o.z-o.d/2+48)*sz,o.w*sx,o.d*sz);}for(const o of remote.values()){radarCtx.fillStyle=o.team===team?'#55d8ff':'#ff6660';radarCtx.beginPath();radarCtx.arc((o.position.x+48)*sx,(o.position.z+48)*sz,4,0,Math.PI*2);radarCtx.fill();}if(mode==='1vBot'&&bot.alive){radarCtx.fillStyle='#ff6860';radarCtx.beginPath();radarCtx.arc((bot.pos.x+48)*sx,(bot.pos.z+48)*sz,4,0,Math.PI*2);radarCtx.fill();}if(mode==='zombie'){radarCtx.fillStyle='#b8e878';for(const z of zombies.values()){radarCtx.beginPath();radarCtx.arc((z.model.position.x+48)*sx,(z.model.position.z+48)*sz,3,0,Math.PI*2);radarCtx.fill();}}radarCtx.save();radarCtx.translate((camera.position.x+48)*sx,(camera.position.z+48)*sz);radarCtx.rotate(-yaw);radarCtx.fillStyle='#ffe18a';radarCtx.beginPath();radarCtx.moveTo(0,-7);radarCtx.lineTo(-5,5);radarCtx.lineTo(5,5);radarCtx.closePath();radarCtx.fill();radarCtx.restore();}
function loop(){requestAnimationFrame(loop);const dt=Math.min(.04,clock.getDelta()),now=performance.now();if(started){if(fireHeld)shoot();const f=(move.w?1:0)-(move.s?1:0),s=(move.d?1:0)-(move.a?1:0);const dir=new THREE.Vector3(s,0,-f).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);if(dir.lengthSq()){dir.normalize();const nx=camera.position.x+dir.x*dt*7,nz=camera.position.z+dir.z*dt*7;const blocked=obstacles.some(o=>Math.abs(nx-o.x)<o.w/2+.42&&Math.abs(nz-o.z)<o.d/2+.42&&camera.position.y<o.h+.4);if(!blocked){camera.position.x=nx;camera.position.z=nz;}else{if(!obstacles.some(o=>Math.abs(nx-o.x)<o.w/2+.42&&Math.abs(camera.position.z-o.z)<o.d/2+.42&&camera.position.y<o.h+.4))camera.position.x=nx;if(!obstacles.some(o=>Math.abs(camera.position.x-o.x)<o.w/2+.42&&Math.abs(nz-o.z)<o.d/2+.42&&camera.position.y<o.h+.4))camera.position.z=nz;}}camera.position.x=THREE.MathUtils.clamp(camera.position.x,-40,40);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-40,40);if(!onGround){camera.position.y+=jumpVelocity*dt;jumpVelocity-=16*dt;if(camera.position.y<=1.7){camera.position.y=1.7;jumpVelocity=0;onGround=true;}}const moving=dir.lengthSq()>0;camera.fov=THREE.MathUtils.damp(camera.fov,ads?48:76,10,dt);camera.updateProjectionMatrix();weapon.position.x=THREE.MathUtils.damp(weapon.position.x,(ads?-.19:0)+(moving?Math.sin(now*.009)*.012:0),8,dt);const switchT=switchPhase?Math.min(1,(now-switchFrom)/360):1;if(switchPhase&&switchT>=1)switchPhase=0;weapon.position.y=THREE.MathUtils.damp(weapon.position.y,(ads?.045:0)+(moving?Math.abs(Math.sin(now*.012))*.018:0)-(reloading?.04:0)-(switchPhase?Math.sin(switchT*Math.PI)*.48:0),10,dt);weapon.position.z=THREE.MathUtils.damp(weapon.position.z,-recoil*.14,18,dt);weapon.rotation.x=THREE.MathUtils.damp(weapon.rotation.x,recoil*(ads?.09:.18)+(moving?Math.sin(now*.012)*.008:0),16,dt);const runBob=moving?Math.sin(now*.014)*.032:0,jumpPose=onGround?0:-.10,aimPose=ads?-.045:0,reloadPose=reloading?Math.sin(Math.min(1,(now-reloadTimer)/weaponStats[weaponType].reload)*Math.PI):0;rightArm.rotation.x=THREE.MathUtils.damp(rightArm.rotation.x,(reloading?-.18:recoil*.055)+runBob+jumpPose+aimPose,15,dt);leftArm.rotation.x=THREE.MathUtils.damp(leftArm.rotation.x,(reloading?.22*reloadPose:recoil*.035)-runBob*.72+jumpPose+aimPose*.7,15,dt);rightArm.rotation.z=THREE.MathUtils.damp(rightArm.rotation.z,moving?Math.cos(now*.014)*.018:0,14,dt);leftArm.rotation.z=THREE.MathUtils.damp(leftArm.rotation.z,moving?-Math.cos(now*.014)*.022:0,14,dt);const handRun=Math.sin(now*.014),handFire=fireHeld&&!reloading,handReload=reloading?Math.sin(Math.min(1,(now-reloadTimer)/weaponStats[weaponType].reload)*Math.PI):0;
for(let i=0;i<4;i++){
 const r=rightFingers[i],l=leftFingers[i],trigger=i===1? (handFire?-.42:0):0;
 const curlR=(i===1?-.36:-.82)+trigger+(reloading?.26:0)+Math.max(0,recoil)*.02;
 const curlL=(i===0||i===3?-.62:-.78)+(reloading?-.38*handReload:0);
 r.root.rotation.x=THREE.MathUtils.damp(r.root.rotation.x,curlR,16,dt);
 r.mid.rotation.x=THREE.MathUtils.damp(r.mid.rotation.x,reloading?.42:-.50,18,dt);
 r.tip.rotation.x=THREE.MathUtils.damp(r.tip.rotation.x,reloading?.28:-.28,18,dt);
 l.root.rotation.x=THREE.MathUtils.damp(l.root.rotation.x,curlL,14,dt);
 l.mid.rotation.x=THREE.MathUtils.damp(l.mid.rotation.x,reloading?.46:-.46,17,dt);
 l.tip.rotation.x=THREE.MathUtils.damp(l.tip.rotation.x,reloading?.28:-.26,17,dt);
}
rightHand.thumbRoot.rotation.x=THREE.MathUtils.damp(rightHand.thumbRoot.rotation.x,reloading?.22:handFire?-.55:-.42,17,dt);
rightHand.thumbTip.rotation.x=THREE.MathUtils.damp(rightHand.thumbTip.rotation.x,reloading?.18:-.28,17,dt);
leftHand.thumbRoot.rotation.x=THREE.MathUtils.damp(leftHand.thumbRoot.rotation.x,reloading?-.32:-.45,17,dt);
leftHand.thumbTip.rotation.x=THREE.MathUtils.damp(leftHand.thumbTip.rotation.x,reloading?-.22:-.26,17,dt);
rightWrist.rotation.z=THREE.MathUtils.damp(rightWrist.rotation.z,(reloading?-.12:0)+handRun*.012,14,dt);
leftWrist.rotation.z=THREE.MathUtils.damp(leftWrist.rotation.z,(reloading?.18*handReload:0)-handRun*.01,14,dt);

weapon.rotation.z=THREE.MathUtils.damp(weapon.rotation.z,moving?Math.sin(now*.009)*.012:0,12,dt);const activeAnim=weaponAnims[weaponType]||{};if(activeAnim.spin)activeAnim.spin.rotation.z+=dt*(fireHeld&&!reloading?38:2.2);if(activeAnim.bolt)activeAnim.bolt.position.z=activeAnim.boltHomeZ+(recoil>.15?Math.sin(now*.04)*.025:0);if(activeAnim.pump)activeAnim.pump.position.z=activeAnim.pumpHomeZ+(recoil>.15?Math.sin(now*.04)*.045:0);recoil=Math.max(0,recoil-dt*5.5);if(flashTimer>0){flashTimer-=dt;if(flashTimer<=0){if(activeAnim.flash)activeAnim.flash.intensity=0;flash.intensity=0;}}if(reloading){const t=Math.min(1,(now-reloadTimer)/weaponStats[weaponType].reload);reloadProgress=t;weapon.rotation.z=THREE.MathUtils.damp(weapon.rotation.z,-.28*Math.sin(t*Math.PI),12,dt);if(activeAnim.mag)activeAnim.mag.position.y=activeAnim.magHomeY-(t>.24&&t<.82?.2*Math.sin(Math.PI*(t-.24)/.58):0);if(activeAnim.bolt)activeAnim.bolt.position.z=activeAnim.boltHomeZ+.15*Math.sin(t*Math.PI);if(activeAnim.pump)activeAnim.pump.position.z=activeAnim.pumpHomeZ+.2*Math.sin(t*Math.PI);if(t>=1){const take=Math.min(weaponStats[weaponType].mag-ammo,reserve);ammo+=take;reserve-=take;reloading=false;if(activeAnim.mag)activeAnim.mag.position.y=activeAnim.magHomeY;if(activeAnim.bolt)activeAnim.bolt.position.z=activeAnim.boltHomeZ;if(activeAnim.pump)activeAnim.pump.position.z=activeAnim.pumpHomeZ;weapon.rotation.z=0;refreshHud();}}updateBot(dt,now);updateZombieSurvival(dt,now);for(let ri=rocketEffects.length-1;ri>=0;ri--){const r=rocketEffects[ri];r.t=Math.min(1,r.t+dt*5.5);r.mesh.position.lerpVectors(r.start,r.end,r.t);if(r.t>=1){for(let n=0;n<5;n++)addParticle(r.end,0xff9a42);scene.remove(r.mesh);r.mesh.geometry.dispose();r.mesh.material.dispose();rocketEffects.splice(ri,1);}}if(now-lastState>90){lastState=now;sendState();}}
for(let i=casings.length-1;i>=0;i--){const c=casings[i];c.life-=dt;c.v.y-=9.8*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=dt*11;c.m.rotation.z+=dt*8;if(c.m.position.y<.06){c.m.position.y=.06;c.v.y=Math.abs(c.v.y)*.24;c.v.x*=.58;c.v.z*=.58;}if(c.life<=0){scene.remove(c.m);c.m.geometry.dispose();casings.splice(i,1);}}for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.t-=dt;p.m.position.addScaledVector(p.v,dt);p.m.scale.multiplyScalar(.94);if(p.t<=0){scene.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();particles.splice(i,1);}}for(let i=shotTracers.length-1;i>=0;i--){const e=shotTracers[i];e.t-=dt;if(e.t<=0){scene.remove(e.line);e.line.geometry.dispose();e.line.material.dispose();shotTracers.splice(i,1);}else e.line.material.opacity=Math.min(1,e.t/.095);}for(let i=muzzleBursts.length-1;i>=0;i--){const e=muzzleBursts[i];e.t-=dt;e.mesh.scale.multiplyScalar(.72);if(e.t<=0){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();muzzleBursts.splice(i,1);}}
drawRadar();renderer.render(scene,camera);}
loop();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
