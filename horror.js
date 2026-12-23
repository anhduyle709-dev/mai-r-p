import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://wimlevyfzekncfanvyry.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_ImF4RDIz7bDL8UD9rkJ1PQ_8avzSfaH';
const $=s=>document.querySelector(s), overlay=$('#overlay'), hud=$('#hud'), hint=$('#hint'), online=$('#onlineStatus');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x06090e); scene.fog=new THREE.FogExp2(0x08111a,.008);
const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.06,500);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.2)); renderer.setSize(innerWidth,innerHeight); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.24;
document.body.prepend(renderer.domElement); renderer.domElement.id='gameCanvas';

const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;
const envCtx=envCanvas.getContext('2d');
const envGradient=envCtx.createLinearGradient(0,0,0,256);
envGradient.addColorStop(0,'#8f9eab');envGradient.addColorStop(.42,'#34404b');envGradient.addColorStop(1,'#080b10');
envCtx.fillStyle=envGradient;envCtx.fillRect(0,0,512,256);
for(let i=0;i<18;i++){envCtx.fillStyle=i%3?'rgba(204,174,127,.16)':'rgba(185,210,224,.14)';envCtx.fillRect((i*73)%512,80+(i%5)*18,18+(i%4)*8,2);}
const envTexture=new THREE.CanvasTexture(envCanvas);envTexture.mapping=THREE.EquirectangularReflectionMapping;envTexture.colorSpace=THREE.SRGBColorSpace;scene.environment=envTexture;
scene.add(new THREE.HemisphereLight(0x71849a,0x080a0d,.5));
const moon=new THREE.DirectionalLight(0x8292aa,.5); moon.position.set(-20,45,10); scene.add(moon);
const car=new THREE.Group();car.rotation.order='YXZ';scene.add(car);
const mat=(c,r=.8,m=0,e=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e});
const M={body:mat(0x171c23,.4,.7),dash:mat(0x252a31,.48,.25),rubber:mat(0x08090b),metal:mat(0x707985,.32,.8),glass:new THREE.MeshPhysicalMaterial({color:0x536b7a,roughness:.12,metalness:.28,transparent:true,opacity:.32,clearcoat:1,clearcoatRoughness:.08,reflectivity:.75}),lamp:mat(0xe8c78e,.3,0,0x917347),red:mat(0xd64b3d,.4,0,0x65170f),seat:mat(0x242a31),road:mat(0x20252b),line:mat(0xbeb08a,.8,0,0x4e4228),grass:mat(0x111916),black:mat(0x020304),pale:mat(0x9b9692),eye:new THREE.MeshBasicMaterial({color:0xf4f5f3})};
function add(p,g,m,x,y,z,rx=0,ry=0,rz=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
function B(p,w,h,d,m,x,y,z){return add(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);}
function limb(p,a,b,r,m){const A=new THREE.Vector3(...a),C=new THREE.Vector3(...b),v=C.clone().sub(A),o=add(p,new THREE.CylinderGeometry(r,r,v.length(),8),m,(A.x+C.x)/2,(A.y+C.y)/2,(A.z+C.z)/2);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;}
// Cockpit, dashboard, steering wheel, mirrors and four fixed seats.
B(car,2.12,.28,4.3,M.body,0,.25,0); B(car,1.9,.1,2,M.body,0,.47,-1.05); B(car,1.95,.42,.4,M.dash,0,.78,-.86); B(car,1.8,.12,1.7,M.dash,0,1.96,.2);
for(const x of [-.95,.95]){limb(car,[x,1.85,-.6],[x*.8,.82,-1.15],.065,M.body);limb(car,[x,1.84,.9],[x*.8,.82,1.2],.065,M.body);B(car,.12,.55,2,M.dash,x,.7,0);}
add(car,new THREE.PlaneGeometry(1.72,.95),M.glass,0,1.38,-1.13,-.16);
add(car,new THREE.PlaneGeometry(1.72,.8),M.glass,0,1.37,1.1,Math.PI+.16);
for(const x of [-.62,-.22]){
 add(car,new THREE.CylinderGeometry(.2,.2,.045,32),M.metal,x,1,-.9,Math.PI/2);
 add(car,new THREE.CircleGeometry(.17,24),mat(0x171b20),x,1,-.872,Math.PI/2);
}
B(car,.42,.32,.06,M.metal,.55,.92,-.92);
// Premium cockpit details: center vents, stitched dash, gear selector and rear-view mirror.
const ventMat=mat(0x111820,.45,.45),leatherMat=mat(0x171b20,.94,.02),displayAccent=mat(0x3e8290,.32,.2,0x174653);
for(let v=0;v<5;v++)B(car,.09,.018,.018,ventMat,-.28+v*.14,.84,-.925);
B(car,.34,.018,.025,M.metal,-.18,.88,-.94);
const console=B(car,.34,.13,.5,M.dash,.53,.62,-.24);console.rotation.x=-.12;
limb(car,[.53,.69,-.2],[.53,.86,-.31],.025,M.metal);
add(car,new THREE.SphereGeometry(.065,16,12),leatherMat,.53,.87,-.32);
B(car,.3,.12,.035,displayAccent,.52,.76,-.53);
const rearMirror=B(car,.48,.07,.1,M.black,0,1.83,-1.02);rearMirror.rotation.x=-.12;
B(car,.5,.018,.012,M.metal,0,1.78,-1.02);
for(let side of [-1,1]){
 B(car,.22,.045,.04,M.body,side*.78,1.72,-.72);
 B(car,.018,.018,.46,M.metal,side*.78,.91,-.05);
}
for(let r=0;r<2;r++)for(let c=0;c<3;c++)B(car,.07,.045,.03,(r+c)%3?M.metal:M.lamp,.43+c*.12,.95-r*.1,-.85);
const vehicleExtras=new THREE.Group();car.add(vehicleExtras);
const cabinTrim=mat(0x555b60,.72,.18),stitchMat=mat(0x9a7860,.8,.1),chromeMat=mat(0xb4b9bd,.24,.82);
for(const side of [-1,1]){
 B(car,.045,.34,2.9,cabinTrim,side*.91,.72,.02);
 B(car,.06,.035,.42,chromeMat,side*.94,.94,-.42);
 B(car,.045,.07,.18,chromeMat,side*.94,.9,.28);
 const mirrorStem=B(car,.035,.035,.28,M.metal,side*1.02,1.36,-.88);mirrorStem.rotation.x=-.28;
 const mirror=B(car,.22,.12,.09,M.glass,side*1.12,1.4,-.78);mirror.rotation.y=side*.18;
 for(let k=0;k<4;k++)B(car,.012,.012,.28,stitchMat,side*.78,.91,.35+k*.09);
}
B(car,.5,.035,.035,chromeMat,0,.61,-1.12);
B(car,.24,.045,.04,M.metal,0,.58,-1.14);

const wheel=new THREE.Group(); wheel.position.set(-.44,.91,-.72); wheel.rotation.x=.12; car.add(wheel);
add(wheel,new THREE.TorusGeometry(.31,.045,12,48),M.rubber,0,0,0);
const spokeMat=mat(0x9aa5ad,.42,.72),hubMat=mat(0x424c55,.3,.8);
for(let a=0;a<6;a++){
 const angle=a*Math.PI/3;
 const spoke=B(wheel,.038,.265,.045,spokeMat,Math.sin(angle)*.145,Math.cos(angle)*.145,0);
 spoke.rotation.z=-angle;
}
add(wheel,new THREE.CylinderGeometry(.105,.105,.075,24),hubMat,0,0,.012,Math.PI/2);
add(wheel,new THREE.CircleGeometry(.075,24),M.body,0,0,.055);
B(wheel,.018,.16,.025,M.metal,0,.19,.012);
 
const cabinGlow=new THREE.PointLight(0xd9e8ff,5.2,10,1.45);cabinGlow.position.set(0,1.72,.05);car.add(cabinGlow);
const cabinFill=new THREE.PointLight(0xffd7a1,2.6,7,1.7);cabinFill.position.set(0,1.28,-.72);car.add(cabinFill);
const cabinRearFill=new THREE.PointLight(0xb9d7ff,1.8,6,1.8);cabinRearFill.position.set(0,1.48,1.18);car.add(cabinRearFill);
const dashGlowMat=mat(0x9bc5d7,.3,.15,0x426b7e);
const gaugeGlowMat=new THREE.MeshBasicMaterial({color:0xffd6a0});
const gaugeNeedles=[];
for(let i=0;i<4;i++){
 const gx=-.62+i*.34;
 const gauge=add(car,new THREE.CircleGeometry(.105,32),dashGlowMat,gx,1.02,-.865,0,0,0);
 gauge.material.side=THREE.DoubleSide;
 const needle=B(car,.012,.13,.012,gaugeGlowMat,gx,1.02,-.84);
 needle.rotation.z=-.35;gaugeNeedles.push(needle);
}
const dashCanvas=document.createElement('canvas');dashCanvas.width=512;dashCanvas.height=192;
const dashCtx=dashCanvas.getContext('2d');
const dashTexture=new THREE.CanvasTexture(dashCanvas);dashTexture.colorSpace=THREE.SRGBColorSpace;
const dashScreenMat=new THREE.MeshBasicMaterial({map:dashTexture,toneMapped:false});
const dashScreen=add(car,new THREE.PlaneGeometry(.72,.27),dashScreenMat,0,1.05,-.925);
const miniScreen=add(car,new THREE.PlaneGeometry(.28,.16),dashScreenMat,.57,.99,-.91);
function updateDashboard(){
 dashCtx.clearRect(0,0,512,192);
 dashCtx.fillStyle='#07131a';dashCtx.fillRect(0,0,512,192);
 dashCtx.strokeStyle='#31515c';dashCtx.lineWidth=5;dashCtx.strokeRect(5,5,502,182);
 dashCtx.fillStyle='#9fd8e5';dashCtx.font='bold 25px monospace';dashCtx.fillText('LAST MILE  /  SYSTEM',20,35);
 dashCtx.fillStyle='#f1d39b';dashCtx.font='bold 72px monospace';dashCtx.fillText(String(Math.round(speed)).padStart(3,'0'),20,119);
 dashCtx.fillStyle='#9fd8e5';dashCtx.font='24px monospace';dashCtx.fillText('MPH',205,116);
 dashCtx.fillStyle='#a9c5b4';dashCtx.font='22px monospace';dashCtx.fillText('RPM '+Math.round(850+speed*34),20,158);
 dashCtx.fillStyle=threat>24?'#ef665e':'#9fc4a5';dashCtx.fillText('THREAT '+Math.round(threat)+'%',280,158);
 dashCtx.fillStyle='#f0d39c';dashCtx.font='bold 24px monospace';dashCtx.fillText(autoDriveOn?'AUTO':'MANUAL',350,35);
 dashTexture.needsUpdate=true;
}
B(car,.34,.06,.05,M.metal,.45,.59,-.8);B(car,.12,.26,.12,M.metal,.45,.43,-.8);
B(car,.46,.075,.09,M.metal,0,1.78,-.8);B(car,.4,.045,.018,M.glass,0,1.78,-.85);
for(const x of [-.73,.73]){B(car,.42,.2,.08,M.rubber,x,.64,-2.12);B(car,.3,.12,.025,M.lamp,x,.65,-2.17);B(car,.38,.19,.09,M.red,x,.62,2.13);}
const cabinGlowAccent=new THREE.PointLight(0x7898b5,.75,4,2);cabinGlowAccent.position.set(0,1.45,-.5);car.add(cabinGlowAccent);
const wipers=[];
for(const x of [-.42,.42]){const pivot=new THREE.Group();pivot.position.set(x,1.045,-1.105);car.add(pivot);B(pivot,.78,.026,.026,M.metal,x<0?.39:-.39,0,0);B(pivot,.11,.045,.045,M.rubber,x<0?.78:-.78,0,0);wipers.push(pivot);}
const searchBeam=new THREE.SpotLight(0xb8d8ed,0,32,Math.PI/5,.6,1.1);searchBeam.position.set(.82,1.25,-.25);searchBeam.target.position.set(3,0,-15);car.add(searchBeam,searchBeam.target);
B(wheel,.38,.07,.06,M.body,0,0,0); add(wheel,new THREE.CircleGeometry(.1,20),M.body,0,0,.025);
for(const z of [-.18,.78])for(const x of [-.48,.48]){
 B(car,.7,.18,.72,M.seat,x,.43,z);
 const back=B(car,.7,.52,.18,M.seat,x,.68,z+.28);
 back.rotation.x=-.06;
 B(car,.58,.045,.12,cabinTrim,x,.91,z+.18);
}
const headlights=[];for(const x of [-.72,.72]){const l=new THREE.SpotLight(0xffe7c1,82,86,Math.PI/7,.5,1.3);l.position.set(x,.8,-1.9);l.target.position.set(x*.8,-.1,-18);car.add(l,l.target);headlights.push(l);}
const seats=[
 {name:'TÀI XẾ',role:'Lái xe',pos:[-.48,1.31,.1]},
 {name:'GHẾ PHỤ',role:'Dẫn đường · radar',pos:[.48,1.31,.1]},
 {name:'SAU TÀI XẾ',role:'Quan sát cửa trái',pos:[-.48,1.28,.82]},
 {name:'SAU GHẾ PHỤ',role:'Quan sát phía sau',pos:[.48,1.28,.82]}
];
const avatars=seats.map((s,i)=>{const g=new THREE.Group();g.position.set(s.pos[0],0,s.pos[2]+.12);car.add(g);const shirt=mat([0x596575,0x665047,0x4b625b,0x625a70][i]);add(g,new THREE.CapsuleGeometry(.2,.55,4,7),shirt,0,.9,0);add(g,new THREE.SphereGeometry(.16,12,10),M.pale,0,1.42,-.03);limb(g,[-.17,1.05,0],[-.3,.72,-.1],.05,shirt);limb(g,[.17,1.05,0],[.3,.72,-.1],.05,shirt);g.visible=false;return g;});

const rainDrops=Array.from({length:115},()=>({x:(Math.random()-.5)*3.25,y:(Math.random()-.5)*1.85,len:.025+Math.random()*.095,fall:.8+Math.random()*1.45,drift:(Math.random()-.5)*.08}));
const rainPositions=new Float32Array(rainDrops.length*6),rainGeometry=new THREE.BufferGeometry();
rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainLines=new THREE.LineSegments(rainGeometry,new THREE.LineBasicMaterial({color:0xb4c9d8,transparent:true,opacity:.34}));
const splashGroup=new THREE.Group();camera.add(splashGroup);let splashTimer=0;
const splashMats=[0,1,2].map(()=>new THREE.MeshPhysicalMaterial({color:0xb9dce8,transparent:true,opacity:.55,roughness:.06,metalness:.08,depthWrite:false}));
for(let i=0;i<18;i++){const bead=add(splashGroup,new THREE.SphereGeometry(.035+Math.random()*.055,8,6),splashMats[i%3],(Math.random()-.5)*1.25,(Math.random()-.5)*.72,0);bead.scale.set(.8,1.6,.22);}
splashGroup.position.set(0,0,-.79);splashGroup.visible=false;
function triggerWindshieldSplash(){splashTimer=.72;splashGroup.visible=true;splashGroup.scale.setScalar(.62);splashGroup.children.forEach((p,i)=>{p.position.x+=(Math.random()-.5)*.18;p.position.y+=(Math.random()-.5)*.18;p.rotation.z=(Math.random()-.5)*.9;});}
function tickWindshieldSplash(dt){if(splashTimer<=0)return;splashTimer=Math.max(0,splashTimer-dt);splashGroup.scale.setScalar(1.18-splashTimer*.62);splashMats.forEach(m=>m.opacity=.52*(splashTimer/.72));if(splashTimer<=0)splashGroup.visible=false;}
const windshieldDrops=Array.from({length:34},(_,i)=>{const g=new THREE.Group();const bead=add(g,new THREE.SphereGeometry(.012+Math.random()*.016,7,5),new THREE.MeshPhysicalMaterial({color:0xb9dce8,transparent:true,opacity:.48,roughness:.08,metalness:.12}),0,0,0);bead.scale.set(.7,1.7,.35);g.position.set((Math.random()-.5)*1.7,(Math.random()-.5)*.92,-.83);camera.add(g);return {g,vy:.08+Math.random()*.22,vx:(Math.random()-.5)*.025,phase:Math.random()*6};});
function tickWindshield(dt){for(const d of windshieldDrops){d.phase+=dt;d.g.position.y-=d.vy*dt*(1+Math.min(speed,150)/190);d.g.position.x+=d.vx*dt;if(d.g.position.y<-.52||d.g.position.x<-.92||d.g.position.x>.92){d.g.position.y=.52+Math.random()*.35;d.g.position.x=(Math.random()-.5)*1.75;}d.g.rotation.z=Math.sin(d.phase*1.7)*.08;}}

rainLines.position.set(0,0,-.82);camera.add(rainLines);
function tickRain(dt){for(let i=0;i<rainDrops.length;i++){const d=rainDrops[i];d.y-=d.fall*dt;d.x+=d.drift*dt;if(d.y<-.98){d.y=1;d.x=(Math.random()-.5)*3.25;}const k=i*6;rainPositions[k]=d.x;rainPositions[k+1]=d.y;rainPositions[k+2]=0;rainPositions[k+3]=d.x+d.drift*.16;rainPositions[k+4]=d.y+d.len;rainPositions[k+5]=0;}rainGeometry.attributes.position.needsUpdate=true;}
const viewRig=new THREE.Group();car.add(viewRig);viewRig.position.set(-.48,1.34,-.02);camera.position.set(0,0,0);viewRig.add(camera);
let lookYaw=0,lookPitch=0;
const skinMat=mat(0xb9876d,.78,0),sleeveMat=mat(0x292e36,.92,0);
const handRigs=[];
for(const side of [-1,1]){
 const handRig=new THREE.Group();
 handRig.position.set(side*.235,-.385,-.79);
 camera.add(handRig);
 const palm=add(handRig,new THREE.SphereGeometry(.085,16,12),skinMat,0,0,0);
 palm.scale.set(1.05,.72,1.18);
 for(let f=0;f<4;f++){
  const finger=add(handRig,new THREE.CapsuleGeometry(.018,.075,3,7),skinMat,side*(f-1.5)*.033,-.068,-.025);
  finger.rotation.z=side*.12;
 }
 const thumb=add(handRig,new THREE.CapsuleGeometry(.022,.065,3,7),skinMat,-side*.075,-.012,.035);
 thumb.rotation.z=side*.85;
 const cuff=add(handRig,new THREE.CylinderGeometry(.064,.078,.12,12),sleeveMat,0,.105,.03);
 cuff.rotation.x=.28;
 const sleeve=add(camera,new THREE.CapsuleGeometry(.075,.32,4,8),sleeveMat,side*.39,-.53,-.57);
 sleeve.rotation.z=-side*.48;
 handRigs.push(handRig);
}

function setLook(){camera.rotation.set(lookPitch,lookYaw,0,'YXZ');}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;lookYaw-=e.movementX*.002;lookPitch=THREE.MathUtils.clamp(lookPitch-e.movementY*.0018,-.65,.55);setLook();});
// Route 1610 night drive: a winding road, reflective lane markings, lit industrial
// frontage, road signs and distant shelter, built along one continuous spline.
const routeCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,-48),new THREE.Vector3(8,12,-92),
 new THREE.Vector3(31,22,-132),new THREE.Vector3(43,28,-174),new THREE.Vector3(14,9,-211),
 new THREE.Vector3(-28,-8,-247),new THREE.Vector3(-42,-12,-286),new THREE.Vector3(-8,3,-326),
 new THREE.Vector3(35,14,-365),new THREE.Vector3(48,25,-405),new THREE.Vector3(12,30,-446),
 new THREE.Vector3(-34,8,-486),new THREE.Vector3(-45,-12,-528),new THREE.Vector3(-5,8,-568),
 new THREE.Vector3(38,16,-609),new THREE.Vector3(42,28,-650),new THREE.Vector3(3,1,-691),
 new THREE.Vector3(-25,-6,-730),new THREE.Vector3(0,0,-775)
],false,'centripetal');
const terrainDefs=[
 {name:'NÚI',surface:mat(0x292d32,.94),rock:0x34383c,tree:0x111a19,height:24},
 {name:'ĐỒI',surface:mat(0x252d25,.96),rock:0x3b4038,tree:0x17231d,height:10},
 {name:'CAO NGUYÊN',surface:mat(0x34332c,.95),rock:0x4a4940,tree:0x1d2822,height:16},
 {name:'ĐỒNG BẰNG',surface:mat(0x18251d,.98),rock:0x353a32,tree:0x1b2a20,height:3},
 {name:'BÌNH NGUYÊN',surface:mat(0x202b25,.98),rock:0x45463d,tree:0x1a2821,height:5},
 {name:'VÙNG TRŨNG',surface:mat(0x101d22,.8),rock:0x28363a,tree:0x111d1c,height:-8}
];
const roadSurfaces=[M.road,mat(0x34302a,.96),mat(0x17252b,.22,.35),mat(0x292b30,.82),mat(0x9aa5ad,.88),mat(0x202a26,.9)];
const roadSnowMat=mat(0xb9c4ca,.9);
const routeLength=routeCurve.getLength();
function routeFrame(distance){
 const u=THREE.MathUtils.clamp(distance/routeLength,0,1),point=routeCurve.getPointAt(u),t=routeCurve.getTangentAt(u);
 const yaw=Math.atan2(-t.x,-t.z),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const pitch=Math.asin(THREE.MathUtils.clamp(t.y,-.35,.35));
 return {point,tangent:t,yaw,right,pitch};
}
for(let d=0;d<routeLength;d+=4){
 const len=Math.min(4,routeLength-d),f=routeFrame(d+len*.5),p=routeFrame(d).point.clone().add(routeFrame(d+len).point).multiplyScalar(.5);
 const roadType=Math.floor((d+len*.5)/125)%6;
 const surface=roadSurfaces[roadType],roadTile=B(scene,9.6,.22,len+.25,surface,p.x,p.y-.15,p.z);roadTile.rotation.set(f.pitch,f.yaw,0,'YXZ');
 const shoulderMaterial=roadType===4?roadSnowMat:roadType===5?mat(0x29251d,.98):M.grass;
 for(const side of [-1,1]){const shoulderPos=p.clone().addScaledVector(f.right,side*6.65);const shoulder=B(scene,4.2,.3,len+.3,shoulderMaterial,shoulderPos.x,p.y-.32,shoulderPos.z);shoulder.rotation.set(f.pitch,f.yaw,0,'YXZ');}
 for(const side of [-1,1]){
  const edge=p.clone().addScaledVector(f.right,side*4.48);
  if(roadType===0||roadType===2||roadType===3||roadType===4){const stripe=B(scene,.13,.035,len+.12,roadType===4?roadSnowMat:M.line,edge.x,p.y-.025,edge.z);stripe.rotation.set(f.pitch,f.yaw,0,'YXZ');}
  if(Math.floor(d/4)%4===0){const post=edge.clone().addScaledVector(f.right,side*1.7);B(scene,.12,1.05,.12,M.metal,post.x,p.y+.5,post.z);}
 }
 if((roadType===0||roadType===2||roadType===3)&&Math.floor(d/4)%5===0){const mid=p.clone(),stripe=B(scene,roadType===3?.2:.12,.025,roadType===3?3.2:2.2,M.line,mid.x,p.y-.02,mid.z);stripe.rotation.set(f.pitch,f.yaw,0,'YXZ');}
 if((roadType===1||roadType===5)&&Math.floor(d/4)%7===0){const side=Math.random()>.5?1:-1,q=p.clone().addScaledVector(f.right,side*4.1);const patch=B(scene,.35,.025,1.1,roadType===1?mat(0x51483a,.98):mat(0x171711,.98),q.x,p.y-.025,q.z);patch.rotation.set(f.pitch,f.yaw+Math.random()*.25,0,'YXZ');}
 if(Math.floor(d/4)%13===0){
  for(const side of [-1,1]){
   const q=p.clone().addScaledVector(f.right,side*6.25);
   B(scene,.13,5.2,.13,M.metal,q.x,q.y+2.6,q.z);
   B(scene,1.55,.09,.14,M.metal,q.x-side*.65,q.y+5.15,q.z);
   B(scene,.42,.12,.32,M.lamp,q.x-side*1.27,q.y+5.03,q.z);
   const bulb=new THREE.PointLight(0xd7bd91,.95,18,2);bulb.position.set(q.x-side*1.27,q.y+4.9,q.z);scene.add(bulb);
  }
 }
 if(Math.floor(d/4)%16===4){
  for(const side of [-1,1]){
   const q=p.clone().addScaledVector(f.right,side*(8.2+Math.random()*3.2));
   const h=6+Math.random()*10,w=5.5+Math.random()*5;
   B(scene,w,h,7,mat(Math.random()>.5?0x283039:0x343238),q.x,q.y+h/2-.2,q.z);
   for(let wy=1.5;wy<h-1;wy+=2)for(let wx=-w/2+1;wx<w/2;wx+=2)if(Math.random()>.42)B(scene,.38,.55,.035,M.lamp,q.x+wx,q.y+wy,q.z-3.53);
  }
 }
 if(Math.floor(d/4)%25===3){
  const side=Math.floor(d/100)%2?1:-1,q=p.clone().addScaledVector(f.right,side*5.8);
  B(scene,.12,3.3,.12,M.metal,q.x,q.y+1.65,q.z);
  const board=B(scene,1.65,.75,.12,M.dash,q.x,q.y+3.2,q.z);board.rotation.y=f.yaw;
  const arrow=B(scene,.06,.42,.04,M.lamp,q.x,q.y+3.2,q.z-.08);arrow.rotation.z=-.55;
 }
}

const forestGroup=new THREE.Group(),snowGroup=new THREE.Group(),rockGroup=new THREE.Group(),terrainGroup=new THREE.Group();scene.add(forestGroup,snowGroup,rockGroup,terrainGroup);
const treeBark=mat(0x251d18),pine=mat(0x17231f),snowMat=mat(0xb9c4ca,.9),rockMat=mat(0x303238);
for(let d=12;d<routeLength-20;d+=13){const f=routeFrame(d);for(const side of [-1,1]){
 const p=f.point.clone().addScaledVector(f.right,side*(8.5+Math.random()*5.5)),h=5+Math.random()*5;
 add(forestGroup,new THREE.CylinderGeometry(.14,.22,h*.42,6),treeBark,p.x,p.y+h*.21,p.z);
 for(let tier=0;tier<3;tier++){const crown=add(forestGroup,new THREE.ConeGeometry(1.25-tier*.22,2.5,7),pine,p.x,p.y+h*.42+tier*.92,p.z);crown.rotation.z=(Math.random()-.5)*.08;}
 const bank=add(snowGroup,new THREE.SphereGeometry(2.5+Math.random()*2,7,5),snowMat,p.x,p.y-.8,p.z);bank.scale.y=.34;
 const rock=add(rockGroup,new THREE.DodecahedronGeometry(.8+Math.random()*1.3,0),rockMat,p.x,p.y+.15,p.z);rock.scale.y=.65;
}}
// Six short biome sections with distinct silhouettes; the route changes terrain frequently.
for(let d=0;d<routeLength-25;d+=24){
 const section=Math.floor(d/78)%terrainDefs.length,def=terrainDefs[section],f=routeFrame(d+12);
 for(const side of [-1,1]){
  const spread=side*(48+Math.random()*18),p=f.point.clone().addScaledVector(f.right,spread);
  const h=def.height*(.38+Math.random()*.25),w=13+Math.random()*13;
  if(section===0||section===2){
   const peak=add(terrainGroup,new THREE.ConeGeometry(w,h,7),mat(def.rock,.98),p.x,p.y+h*.42,p.z);peak.rotation.z=(Math.random()-.5)*.16;
   if(section===0){const ridge=add(terrainGroup,new THREE.ConeGeometry(w*.72,h*.82,6),mat(0x20272d,.98),p.x+side*8,p.y+h*.38,p.z-13);ridge.rotation.z=.12*side;}
  }else if(section===1||section===4){
   const hill=add(terrainGroup,new THREE.SphereGeometry(w,9,6),mat(def.rock,.98),p.x,p.y+h*.22,p.z);hill.scale.set(1.3,.55+Math.random()*.2,1.5);
  }else if(section===3){
   const field=add(terrainGroup,new THREE.BoxGeometry(22,1.4,30),def.surface,p.x,p.y-.7,p.z);field.rotation.y=f.yaw;
  }else{
   const basin=add(terrainGroup,new THREE.SphereGeometry(w*1.25,10,6),mat(0x101c22,.7),p.x,p.y-2,p.z);basin.scale.y=.12;
   const pool=add(terrainGroup,new THREE.CircleGeometry(w*.55,18),new THREE.MeshStandardMaterial({color:0x203b43,roughness:.18,metalness:.35}),p.x,p.y-1.55,p.z);pool.rotation.x=-Math.PI/2;
  }
 }
}
forestGroup.visible=true;snowGroup.visible=false;rockGroup.visible=true;terrainGroup.visible=true;
const curbMat=mat(0x55585a,.88),railMat=mat(0x303a40,.62,.48),waterMat=new THREE.MeshStandardMaterial({color:0x174454,roughness:.18,metalness:.42,transparent:true,opacity:.9});
for(let d=0;d<routeLength-12;d+=8){const f=routeFrame(d);for(const side of [-1,1]){
 const curb=f.point.clone().addScaledVector(f.right,side*5.05),kerb=B(scene,.28,.24,8.2,curbMat,curb.x,curb.y-.02,curb.z);kerb.rotation.set(f.pitch,f.yaw,0,'YXZ');
 if(Math.floor(d/8)%3===0){const rail=f.point.clone().addScaledVector(f.right,side*6.1),bar=B(scene,.12,.72,8.2,railMat,rail.x,rail.y+.52,rail.z);bar.rotation.set(f.pitch,f.yaw,0,'YXZ');for(const z of [-3.4,3.4]){const post=rail.clone().addScaledVector(f.tangent,z);B(scene,.16,1,.16,railMat,post.x,post.y+.5,post.z);}}
}}
for(const fraction of [.34,.73]){
 const dist=routeLength*fraction,f=routeFrame(dist),center=f.point.clone(),waterCenter=center.clone().add(new THREE.Vector3(0,-3.3,0));
 const water=new THREE.Mesh(new THREE.BoxGeometry(48,.28,30),waterMat);water.position.copy(waterCenter);water.rotation.y=f.yaw;scene.add(water);
 for(const side of [-1,1]){const bank=center.clone().addScaledVector(f.right,side*23),embank=B(scene,5,2,31,rockMat,bank.x,bank.y-2.5,bank.z);embank.rotation.y=f.yaw;for(let pier=-1;pier<=1;pier++){const pp=center.clone().addScaledVector(f.tangent,pier*9);B(scene,1.2,3.6,1.2,rockMat,pp.x+side*5.3,pp.y-1.6,pp.z);}}
 const deck=B(scene,10.2,.55,31,mat(0x41464a,.8,.25),center.x,center.y+.12,center.z);deck.rotation.y=f.yaw;
 for(const side of [-1,1]){const rail=center.clone().addScaledVector(f.right,side*5),beam=B(scene,.22,1.05,31,railMat,rail.x,rail.y+.78,rail.z);beam.rotation.y=f.yaw;for(let z=-13;z<=13;z+=4){const pp=rail.clone().addScaledVector(f.tangent,z);B(scene,.24,1.25,.24,railMat,pp.x,pp.y+.72,pp.z);}}
 for(let n=0;n<12;n++){const p=center.clone().addScaledVector(f.right,(Math.random()-.5)*42).addScaledVector(f.tangent,(Math.random()-.5)*25),ripple=B(scene,.3,.025,1.2,mat(0x6b9aa4,.24,.35),p.x,p.y-3.12,p.z);ripple.rotation.y=Math.random()*Math.PI;}
}
for(let d=32;d<routeLength-30;d+=56){const f=routeFrame(d);for(const side of [-1,1]){
 const p=f.point.clone().addScaledVector(f.right,side*(8.4+Math.random()*2.2)),h=8+Math.random()*8,w=5+Math.random()*3;
 B(scene,w,h,6,mat([0x353a42,0x414044,0x343d3b][Math.floor(Math.random()*3)],.92),p.x,p.y+h/2-.3,p.z);
 const front=p.clone().addScaledVector(f.right,-side*3.04);
 for(let y=2;y<h-1;y+=2.3)for(let x=-w/2+.9;x<w/2;x+=1.6){const win=B(scene,.82,1.05,.055,Math.random()>.42?M.lamp:mat(0x26343a,.35,.15),p.x+x,p.y+y,p.z-side*3.04);win.rotation.y=f.yaw;}
 const awning=B(scene,w*.72,.22,.9,mat(0x5a3930,.75),front.x,front.y+1.25,front.z);awning.rotation.y=f.yaw;
 const sign=B(scene,w*.65,.13,.09,M.lamp,front.x,front.y+2.15,front.z-side*.08);sign.rotation.y=f.yaw;
}}

const roadObstacles=[];
for(let d=48;d<routeLength-30;d+=39){
 const f=routeFrame(d),lane=(Math.floor(d/39)%3-1)*1.75;
 const p=f.point.clone().addScaledVector(f.right,lane);
 const group=new THREE.Group();group.position.copy(p);group.rotation.y=f.yaw;scene.add(group);
 if(Math.floor(d/39)%2===0){
  B(group,1.65,.72,.9,mat(0x4a4037,.9),0,.38,0);
  B(group,1.7,.12,.95,mat(0x9b7950,.85),0,.78,0);
 }else{
  const rock=add(group,new THREE.DodecahedronGeometry(.78,1),rockMat,0,.55,0);rock.scale.set(1.15,.8,1.05);
 }
 roadObstacles.push({distance:d,lane,hit:false});
}

const safe=new THREE.Group();safe.position.copy(routeCurve.getPointAt(.985));safe.rotation.y=routeFrame(routeLength*.985).yaw;scene.add(safe);B(safe,17,.5,4,M.metal,0,4,0);B(safe,6,1.2,.2,mat(0x244033,.7,0,0x14271c),0,3.1,-.3);
const signGlow=new THREE.PointLight(0x93c29e,2,32);signGlow.position.set(safe.position.x,safe.position.y+3,safe.position.z);scene.add(signGlow);
// Main chaser: a low, four-legged forest creature with a plated back and hooked claws.
const dark=mat(0x050708,1),pale=mat(0xb9c0b8,.72),carapace=mat(0x11191a,.88),scar=mat(0x394448,.9);
const runner=new THREE.Group();scene.add(runner);
const torso=add(runner,new THREE.CapsuleGeometry(.43,.92,6,10),dark,0,.88,0);torso.rotation.x=Math.PI/2;
const backPlate=add(runner,new THREE.BoxGeometry(.62,.2,1.18),carapace,0,1.12,-.02);backPlate.rotation.x=-.08;
for(let n=0;n<5;n++){const ridge=add(runner,new THREE.ConeGeometry(.13,.42,5),scar,(n%2?-.22:.22),1.25,.42-n*.22);ridge.rotation.x=-Math.PI/2;}
for(const x of [-.27,.27]){const shoulder=add(runner,new THREE.SphereGeometry(.29,9,7),carapace,x,.84,.48);shoulder.scale.set(1,.78,1.2);}
const runnerHead=new THREE.Group();runnerHead.position.set(0,.88,.94);runner.add(runnerHead);
const skull=add(runnerHead,new THREE.SphereGeometry(.34,12,9),carapace,0,.02,.12);skull.scale.set(1,.82,1.28);
const jaw=add(runnerHead,new THREE.ConeGeometry(.22,.62,7),dark,0,-.16,.48);jaw.rotation.x=Math.PI/2;
for(const x of [-.2,.2]){
 const socket=add(runnerHead,new THREE.SphereGeometry(.105,8,6),dark,x,.12,.31);
 add(runnerHead,new THREE.SphereGeometry(.055,8,6),M.eye,x,.13,.39);
 const tusk=add(runnerHead,new THREE.ConeGeometry(.055,.25,5),pale,x*.78,-.19,.52);tusk.rotation.x=Math.PI;
}
const feelers=[];
for(const x of [-.24,.24]){const feel=limb(runnerHead,[x,.12,.02],[x*1.9,.32,-.28],.035,scar);feelers.push(feel);}
const joints=[];
for(const z of [-.48,.48])for(const x of [-.34,.34]){
 const leg=new THREE.Group();leg.position.set(x,.78,z);runner.add(leg);
 const upperEnd=[x<0?-.1:.1,-.34,z<0?-.12:.12];
 limb(leg,[0,0,0],upperEnd,.105,dark);
 const knee=new THREE.Group();knee.position.set(...upperEnd);leg.add(knee);
 limb(knee,[0,0,0],[x<0?-.06:.06,-.34,.08],.072,carapace);
 const foot=add(knee,new THREE.SphereGeometry(.13,8,6),dark,x<0?-.06:.06,-.34,.12);foot.scale.set(1,.55,1.35);
 for(let c=-1;c<=1;c++){const claw=add(knee,new THREE.ConeGeometry(.035,.2,5),pale,(x<0?-.06:.06)+c*.075,-.37,.23);claw.rotation.x=Math.PI/2;}
 leg.userData.knee=knee;joints.push(leg);
}
runner.position.set(0,0,22);
let monsterState='chase',monsterTimer=0,monsterDuration=0,monsterClock=7,monsterSide=1;let chaserDistance=-24,chaserLane=0,chaserSpeed=8.6,chaserStun=0,chaserStride=0;
let monsterTrickMode='none',monsterTrickTimer=0,monsterTrickClock=13+Math.random()*5,monsterTrickSide=1;
let knockbackTimer=0,knockbackVelocity=new THREE.Vector3(),knockbackSpin=0;
// Glitch-face apparition shown briefly on the windshield, not a permanent overlay.
const staticFace=new THREE.Group();add(staticFace,new THREE.ConeGeometry(1.08,1.55,3),dark,0,0,0,Math.PI,0,0);
for(const x of [-.38,.38])add(staticFace,new THREE.SphereGeometry(.17,12,10),M.eye,x,.12,.38);
for(let i=0;i<35;i++)add(staticFace,new THREE.SphereGeometry(.018+Math.random()*.02,5,5),M.eye,(Math.random()-.5)*1.8,(Math.random()-.5)*1.2,.4);
camera.add(staticFace);staticFace.position.set(0,-.05,-2.4);staticFace.scale.setScalar(.01);staticFace.visible=false;
const ghost=new THREE.Group();scene.add(ghost);add(ghost,new THREE.CapsuleGeometry(.2,.9,5,8),pale,0,1,0);add(ghost,new THREE.SphereGeometry(.27,12,10),pale,0,1.85,0);
for(let i=0;i<12;i++){const h=add(ghost,new THREE.CylinderGeometry(.012,.025,1+Math.random()*.5,5),dark,(Math.random()-.5)*.45,1.5,-.1);h.rotation.z=(Math.random()-.5)*.4;}ghost.visible=false;
// Three additional low-poly entities: roadside watcher, road crawler and blackout wraith.
const extraMonsters=[];
function makeWatcher(){const g=new THREE.Group();const ink=mat(0x050708,.98),glow=new THREE.MeshBasicMaterial({color:0xb8dce0});add(g,new THREE.CapsuleGeometry(.28,.9,4,7),ink,0,1.1,0);add(g,new THREE.SphereGeometry(.3,9,7),ink,0,1.9,0);for(const x of [-.12,.12])add(g,new THREE.SphereGeometry(.045,6,5),glow,x,1.94,.25);for(const x of [-.24,.24])limb(g,[x,1.55,0],[x*2,.35,.05],.045,ink);scene.add(g);g.visible=false;return g;}
function makeCrawler(){const g=new THREE.Group(),ink=mat(0x080b0d,.96),eyes=new THREE.MeshBasicMaterial({color:0xe2b98a});add(g,new THREE.SphereGeometry(.52,.0+10,7),ink,0,.48,0);for(const x of [-.34,.34]){limb(g,[x*.5,.48,0],[x*1.8,.08,.35],.055,ink);limb(g,[x*.5,.48,0],[x*1.8,.08,-.35],.055,ink);add(g,new THREE.SphereGeometry(.055,6,5),eyes,x*.45,.63,.39);}scene.add(g);g.visible=false;return g;}
function makeWraith(){const g=new THREE.Group(),veil=new THREE.MeshBasicMaterial({color:0x526a75,transparent:true,opacity:.24,side:THREE.DoubleSide}),darkMat=mat(0x020609,.9);add(g,new THREE.ConeGeometry(.65,2.1,7),veil,0,1.15,0);add(g,new THREE.SphereGeometry(.24,9,7),darkMat,0,2.05,0);for(const x of [-.12,.12])add(g,new THREE.SphereGeometry(.035,6,5),new THREE.MeshBasicMaterial({color:0x9de4ef}),x,2.08,.2);scene.add(g);g.visible=false;return g;}
extraMonsters.push({name:'WATCHER',kind:'watcher',group:makeWatcher(),timer:0,next:13+Math.random()*8});extraMonsters.push({name:'CRAWLER',kind:'crawler',group:makeCrawler(),timer:0,next:19+Math.random()*8});extraMonsters.push({name:'WRAITH',kind:'wraith',group:makeWraith(),timer:0,next:26+Math.random()*8});
let blackout=0,monsterEvent='';
// Local synthesized engine, heartbeat and scare sounds. Audio starts only after Start.
let audio=null,engine=null,heart=null;
function startAudio(){if(audio)return;try{audio=new(window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type='sawtooth';o.frequency.value=42;g.gain.value=.012;o.connect(g).connect(audio.destination);o.start();engine={o,g};const h=audio.createOscillator(),hg=audio.createGain();h.type='sine';h.frequency.value=1.2;hg.gain.value=.0001;h.connect(hg).connect(audio.destination);h.start();heart={h,hg};}catch(e){}}
function tone(f=400,d=.15,v=.04,type='sine'){if(!audio)return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d+.02);}
function repelMonster(kind){if(seat!==0||travelled-chaserDistance>30)return;const learned=monsterMemory[kind]||0;if(kind==='flash'){monsterMemory.flash=Math.min(12,learned+1);if(['roof','windshield','window','door'].includes(monsterState)){chaserStun=Math.max(chaserStun,Math.max(.65,2.2-learned*.11));chaserDistance=Math.max(-24,chaserDistance-(2.8-learned*.12));monsterState='retreat';monsterTimer=1.15;monsterDuration=1.15;monsterTrickMode='none';monsterTrickTimer=0;monsterTrickClock=9;say(learned>3?'NÓ ĐÃ QUEN VỚI ÁNH ĐÈN!':'ÁNH ĐÈN KHIẾN THỰC THỂ LÙI LẠI!');tone(150,.28,.06,'triangle');}}else if(kind==='horn'){monsterMemory.horn=Math.min(12,learned+1);if(Math.random()<Math.max(.28,.72-learned*.055)){chaserStun=Math.max(chaserStun,Math.max(.7,2.8-learned*.13));chaserDistance=Math.max(-24,chaserDistance-(4.2-learned*.16));monsterState='retreat';monsterTimer=1.5;monsterDuration=1.5;monsterTrickMode='none';monsterTrickTimer=0;monsterTrickClock=9;say(learned>3?'NÓ ĐANG HỌC CÁCH PHỚT LỜ TIẾNG CÒI!':'TIẾNG CÒI ĐÁNH LẠC HƯỚNG THỰC THỂ!');tone(125,.34,.055,'sawtooth');}}}
 function scare(){const e=$('#scareFlash');e.classList.remove('active');void e.offsetWidth;e.classList.add('active');tone(170,.65,.18,'sawtooth');setTimeout(()=>tone(60,.7,.15,'triangle'),90);}
function say(s){hint.textContent=s;hint.classList.add('show');const banner=$('#eventBanner');if(banner){banner.textContent=s.toUpperCase();banner.classList.add('active');clearTimeout(say.b);say.b=setTimeout(()=>banner.classList.remove('active'),2400);}clearTimeout(say.t);say.t=setTimeout(()=>hint.classList.remove('show'),2300);}
// Four player room: oldest join is driver, then front passenger, rear-left, rear-right.
const id=crypto.randomUUID();let name='Người chơi',joinedAt=0,channel=null,connected=false,seat=-1,players=[],target=null;
const seatList=$('#seatList'),role=$('#roleLabel'),actionPanel=$('#actionPanel');
function drawSeats(){seatList.innerHTML=seats.map((s,i)=>{const p=players[i];return '<div class="seat '+(i===seat?'mine ':'')+(p?'occupied':'')+'"><b>'+(i+1)+'</b><span>'+s.name+'</span><small>'+(p?p.name:'TRỐNG')+'</small></div>';}).join('');role.textContent=seat>=0?seats[seat].role:'XE ĐÃ ĐỦ 4 NGƯỜI';actionPanel.classList.toggle('hidden',seat<=0);}
function syncSeats(){if(!channel)return;const all=[];for(const [,a] of Object.entries(channel.presenceState()))if(a?.[0]?.id)all.push(a[0]);all.sort((a,b)=>(a.joinedAt-b.joinedAt)||String(a.id).localeCompare(String(b.id)));onlineCount=all.length;players=all.slice(0,4);seat=players.findIndex(p=>p.id===id);drawSeats();avatars.forEach((g,i)=>g.visible=Boolean(players[i]&&i!==seat));if(seat>=0)viewRig.position.set(...seats[seat].pos);if(seat<0&&all.length>4)say('Xe đã đầy 4 người.');}
async function connect(){try{const sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);channel=sb.channel('last-mile-route1610-four-seat',{config:{presence:{key:id},broadcast:{self:false}}});channel.on('presence',{event:'sync'},syncSeats);channel.on('broadcast',{event:'car-state'},({payload})=>{if(seat!==0&&payload)target=payload;});channel.on('broadcast',{event:'road-event'},({payload})=>{if(payload){roadEvent=payload.kind||null;$('#roadEventTitle').textContent=payload.title||'TÍN HIỆU LẠ';$('#roadEventPanel').classList.remove('hidden');}});channel.on('broadcast',{event:'scare'},()=>{$('#scareFlash').classList.add('active');});
 channel.on('broadcast',{event:'run-end'},({payload})=>{finished=true;if(payload?.result==='win')$('#winScreen').classList.remove('hidden');else{$('#endScreen').classList.remove('hidden');scare();}});channel.on('broadcast',{event:'action'},({payload})=>{if(payload?.type==='horn'){tone(220,.3,.07,'square');if(seat===0)repelMonster('horn');}if(payload?.type==='flash'){searchBeamOn=!!payload.on;searchBeam.intensity=searchBeamOn?36:0;if(seat===0&&searchBeamOn)repelMonster('flash');}if(payload?.type==='shutter'&&seat===0){threat=Math.max(4,threat-7);say('CỬA CHẮN ĐÃ ĐẨY THỰC THỂ LÙI LẠI!');}if(payload?.type==='shoot'&&seat===0)handleShoot(payload.seat);if(payload?.type==='shoot-hit'&&seat!==0)showMonsterKnockback();if(payload?.type==='supplies'&&seat!==0){supplies=payload.supplies||supplies;battery=payload.battery??battery;}});await new Promise(resolve=>channel.subscribe(async s=>{if(s==='SUBSCRIBED'){connected=true;online.textContent='● MULTIPLAYER · 4 GHẾ';online.classList.add('is-online');await channel.track({id,name,joinedAt});syncSeats();resolve();}if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')resolve();}));}catch(e){online.textContent='● CHƠI ĐƠN';console.warn(e);}}

function applyGarageChoices(){
 const vehicle=$('#vehicleSelect')?.value||'sedan',map=$('#mapSelect')?.value||'city';
 vehicleExtras.clear();car.scale.set(1,1,1);
 if(vehicle==='suv'){car.scale.set(1.04,1.02,1.08);maxSpeed=188;M.body.color.setHex(0x26343b);B(vehicleExtras,2.05,.2,.18,M.metal,0,.48,-2.23);}
 else if(vehicle==='van'){car.scale.set(1.08,1.04,1.13);maxSpeed=166;M.body.color.setHex(0x2a3038);B(vehicleExtras,1.72,.3,1.25,M.body,0,2.2,.12);B(vehicleExtras,1.9,.12,.18,M.metal,0,2.34,-.55);}
 else{maxSpeed=205;M.body.color.setHex(0x171c23);B(vehicleExtras,1.9,.13,.18,M.metal,0,.48,-2.22);}
 forestGroup.visible=map==='forest'||map==='city';snowGroup.visible=map==='snow';rockGroup.visible=map!=='forest';terrainGroup.visible=true;
 if(map==='forest'){scene.background.setHex(0x07100d);scene.fog.color.setHex(0x101b16);scene.fog.density=.012;}
 else if(map==='snow'){scene.background.setHex(0x9ba8b4);scene.fog.color.setHex(0x9ba8b4);scene.fog.density=.014;M.grass.color.setHex(0x9da9b0);M.road.color.setHex(0x31363b);}
 else{scene.background.setHex(0x06090e);scene.fog.color.setHex(0x08111a);scene.fog.density=.009;M.grass.color.setHex(0x111916);M.road.color.setHex(0x20252b);}
}
let started=false,speed=0,mile=0,travelled=0,lateral=0,threat=23,stopped=0,elapsed=0,lastSend=0,scareWait=0,faceOn=false,finished=false,steer=0,maxSpeed=148,shutterCooldown=0,searchBeamOn=false;
let monsterMemory={horn:0,flash:0,stops:0},battery=100,fuseOK=true,supplies={fuel:2,battery:1,parts:1,keys:0},roadEvent=null,roadEventCooldown=24,weatherTimer=0,fogPulse=0,fogPulseClock=38;
let roadShock=0,lastObstacleHit=-100,shootCooldown=0,fpsFrames=0,fpsElapsed=0,fpsValue=0,onlineCount=0;
const held={};

async function requestLandscape(){
 if(!matchMedia('(pointer:coarse)').matches)return;
 try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();}catch(e){}
 try{if(screen.orientation?.lock)await screen.orientation.lock('landscape');}catch(e){}
 updateOrientationNotice();
}
function updateOrientationNotice(){const n=$('#rotateNotice');if(n)n.classList.toggle('show',matchMedia('(pointer:coarse)').matches&&innerHeight>innerWidth);}
addEventListener('resize',updateOrientationNotice);addEventListener('orientationchange',()=>setTimeout(updateOrientationNotice,120));updateOrientationNotice();
function enter(){if(started)return;started=true;seat=0;name=($('#playerName').value||'Người chơi').trim().slice(0,18)||'Người chơi';joinedAt=Date.now();applyGarageChoices();overlay.classList.add('hidden');hud.classList.remove('hidden');$('#cockpitControls').classList.remove('hidden');startAudio();drawSeats();connect();if(!('ontouchstart'in window))renderer.domElement.requestPointerLock?.();else requestLandscape();}
$('#start').addEventListener('click',enter);
renderer.domElement.addEventListener('click',()=>{if(started&&!('ontouchstart'in window)&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
addEventListener('keydown',e=>{held[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.code==='KeyK'&&!e.repeat){e.preventDefault();act('shoot');}if(e.code==='KeyH'){tone(220,.3,.07,'square');if(seat===0)repelMonster('horn');channel?.send({type:'broadcast',event:'action',payload:{type:'horn'}}).catch(()=>{});}});
addEventListener('keyup',e=>held[e.code]=false);
function canShoot(){if(!started||seat<0)return false;if(monsterState==='roof')return true;if(monsterState==='window')return seat===(monsterSide<0?0:1);return false;}
function showMonsterKnockback(){knockbackTimer=1.55;const side=monsterSide||1;knockbackVelocity.set(side*4.8,3.4,5.2).applyQuaternion(car.quaternion);knockbackSpin=side*8;runner.visible=true;runner.position.copy(car.position).add(new THREE.Vector3(side*.8,1.15,1.45).applyQuaternion(car.quaternion));monsterState='chase';monsterTimer=0;monsterClock=9;chaserStun=1.8;chaserDistance=Math.max(-24,chaserDistance-7);}
function handleShoot(shooterSeat){if(seat!==0||shootCooldown>0)return;if(monsterState==='roof'){if(shooterSeat<0||shooterSeat>3)return;}else if(monsterState==='window'){if(shooterSeat!==(monsterSide<0?0:1))return;}else return;shootCooldown=1.15;threat=Math.max(4,threat-9);showMonsterKnockback();tone(760,.12,.07,'square');setTimeout(()=>tone(420,.16,.045,'triangle'),70);say('TRÚNG! QUÁI VẬT RƠI KHỎI XE!');channel?.send({type:'broadcast',event:'action',payload:{type:'shoot-hit'}}).catch(()=>{});}
function chooseRoadEvent(choice){if(!roadEvent)return;if(choice==='ignore'){roadEvent=null;$('#roadEventPanel').classList.add('hidden');say('Cả đội bỏ qua tín hiệu bên đường.');return;}if(speed>42&&(choice==='search'||choice==='help')){say('Giảm tốc dưới 42 để tương tác.');return;}if(choice==='search'||choice==='help'){if(roadEvent==='station'){supplies.fuel++;supplies.parts++;say('Nhặt được nhiên liệu và phụ tùng.');}else if(roadEvent==='stranger'&&choice==='help'){supplies.keys++;say('Người lạ để lại một chiếc chìa khóa.');}else if(roadEvent==='bunker'){supplies.keys++;supplies.battery++;say('Tìm thấy hầm bí mật và pin dự phòng.');}else say('Đã ghi nhận dấu vết.');}if(choice==='repair'){if(supplies.parts>0){supplies.parts--;battery=Math.min(100,battery+35);fuseOK=true;headlights.forEach(l=>l.intensity=82);say('Đã thay cầu chì và sửa hệ thống điện.');}else say('Không đủ phụ tùng.');}if(choice==='battery'){if(supplies.battery>0){supplies.battery--;battery=Math.min(100,battery+30);say('Đã thay pin dự phòng.');}else say('Hết pin dự phòng.');}channel?.send({type:'broadcast',event:'action',payload:{type:'supplies',supplies,battery}}).catch(()=>{});roadEvent=null;$('#roadEventPanel').classList.add('hidden');}
function triggerRoadEvent(){const options=['station','stranger','tunnel','storm','bunker','mirror'];roadEvent=options[Math.floor(Math.random()*options.length)];const titles={station:'TRẠM XĂNG BỎ HOANG — tìm nhiên liệu và phụ tùng',stranger:'NGƯỜI LẠ BÊN ĐƯỜNG — giúp đỡ hay đi tiếp?',tunnel:'ĐƯỜNG HẦM — điện chập chờn',storm:'BÃO LỚN — sương mù và mưa dày',bunker:'TÍN HIỆU DƯỚI LÒNG ĐẤT — hầm bí mật?',mirror:'GƯƠNG CHIẾU HẬU — có bóng dáng phía sau'};$('#roadEventTitle').textContent=titles[roadEvent];$('#roadEventPanel').classList.remove('hidden');if(roadEvent==='tunnel'){blackout=3;say('ĐƯỜNG HẦM MẤT ĐIỆN!');}if(roadEvent==='storm'){weatherTimer=18;scene.fog.density=.022;rainLines.material.opacity=.72;say('BÃO LỚN — TẦM NHÌN GIẢM!');}if(roadEvent==='mirror'){say('ĐỪNG TIN NHỮNG GÌ BẠN THẤY TRONG GƯƠNG.');tone(82,.7,.08,'sine');}channel?.send({type:'broadcast',event:'road-event',payload:{kind:roadEvent,title:$('#roadEventTitle').textContent}}).catch(()=>{});}
function act(t){if(t==='shoot'){if(!canShoot()){say('CHƯA THẤY QUÁI Ở NÓC HOẶC CỬA SỔ!');return;}if(seat===0)handleShoot(seat);else channel?.send({type:'broadcast',event:'action',payload:{type:'shoot',seat}}).catch(()=>{});return;}if(t==='radar'){say('RADAR: Runner còn '+Math.round(threat)+' m phía sau');tone(720,.08,.03);}if(t==='flash'){searchBeamOn=!searchBeamOn;searchBeam.intensity=searchBeamOn?36:0;say(searchBeamOn?'Đèn tìm kiếm bật':'Đèn tìm kiếm tắt');if(searchBeamOn&&seat===0)repelMonster('flash');channel?.send({type:'broadcast',event:'action',payload:{type:'flash',on:searchBeamOn}}).catch(()=>{});tone(900,.07,.03);}if(t==='shutter'){if(shutterCooldown>0){say('Cửa chắn đang hồi '+Math.ceil(shutterCooldown)+' giây');return;}shutterCooldown=9;say('Đã đóng cửa chắn phía sau!');channel?.send({type:'broadcast',event:'action',payload:{type:'shutter'}}).catch(()=>{});tone(330,.22,.05,'square');}if(t==='horn'){tone(220,.3,.07,'square');if(seat===0)repelMonster('horn');channel?.send({type:'broadcast',event:'action',payload:{type:'horn'}}).catch(()=>{});}}
$('#roadSearchBtn').addEventListener('click',()=>chooseRoadEvent('search'));$('#roadHelpBtn').addEventListener('click',()=>chooseRoadEvent('help'));$('#roadRepairBtn').addEventListener('click',()=>chooseRoadEvent('repair'));$('#roadBatteryBtn').addEventListener('click',()=>chooseRoadEvent('battery'));$('#roadIgnoreBtn').addEventListener('click',()=>chooseRoadEvent('ignore'));$('#mobileFlashBtn').addEventListener('click',()=>act('flash'));$('#mobileHornBtn').addEventListener('click',()=>act('horn'));$('#mobileDefendBtn').addEventListener('click',()=>act('shoot'));$('#mobileEventBtn').addEventListener('click',()=>$('#roadEventPanel').classList.toggle('hidden'));$('#radarBtn').addEventListener('click',()=>act('radar'));$('#flashBtn').addEventListener('click',()=>act('flash'));$('#shutterBtn').addEventListener('click',()=>act('shutter'));$('#hornBtn').addEventListener('click',()=>act('horn'));$('#shootBtn').addEventListener('click',()=>act('shoot'));
function bind(id,code){const e=$(id);e.addEventListener('pointerdown',v=>{v.preventDefault();held[code]=true;e.setPointerCapture?.(v.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(t=>e.addEventListener(t,()=>held[code]=false));}
let handbrakeOn=false,autoDriveOn=false;
bind('#gasBtn','KeyW');bind('#brakeBtn','KeyS');bind('#leftBtn','KeyA');bind('#rightBtn','KeyD');$('#driftBtn').addEventListener('pointerdown',()=>held.Space=true);$('#driftBtn').addEventListener('pointerup',()=>held.Space=false);
$('#handbrakeBtn').addEventListener('click',()=>{handbrakeOn=!handbrakeOn;$('#handbrakeBtn').classList.toggle('active',handbrakeOn);if(handbrakeOn)autoDriveOn=false;});
$('#autoBtn').addEventListener('click',()=>{autoDriveOn=!autoDriveOn;$('#autoBtn').classList.toggle('active',autoDriveOn);if(autoDriveOn)handbrakeOn=false;});
bind('#quickBrakeBtn','KeyS');
let touch=null;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.clientX>innerWidth*.32)touch={x:e.clientX,y:e.clientY};});renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&touch){lookYaw-=(e.clientX-touch.x)*.003;lookPitch=THREE.MathUtils.clamp(lookPitch-(e.clientY-touch.y)*.002,-.65,.55);touch={x:e.clientX,y:e.clientY};setLook();}});renderer.domElement.addEventListener('pointerup',()=>touch=null);
const speedText=$('#speedText'),mileText=$('#mileText'),arrow=$('#routeArrow'),timer=$('#timerText'),warning=$('#warning');
function updateHud(){speedText.textContent=String(Math.round(speed)).padStart(3,'0');const inv=$('#inventoryText');if(inv)inv.textContent='PIN '+Math.round(battery)+'% · XĂNG '+supplies.fuel+' · PHỤ TÙNG '+supplies.parts+' · CHÌA '+supplies.keys;const roadNames=terrainDefs.map(t=>t.name);$('#telemetry').textContent='FPS '+(fpsValue||'--')+' · ONLINE '+onlineCount+'/4 · '+roadNames[Math.floor(mile/78)%roadNames.length];mileText.textContent='MILE '+Math.min(7,Math.floor(mile/100))+' / 7';timer.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');const here=routeFrame(mile),ahead=routeFrame(Math.min(routeLength,mile+45));let turn=ahead.yaw-here.yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));arrow.textContent=turn>.11?'↱':turn<-.11?'↰':'↑';warning.textContent=threat>27?'NÓ ĐANG Ở RẤT GẦN!':threat>17?'RADAR: TÍN HIỆU ĐANG TIẾN LẠI':'ĐỪNG DỪNG XE';warning.classList.toggle('danger',threat>24);}
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);fpsFrames++;fpsElapsed+=dt;if(fpsElapsed>=.5){fpsValue=Math.round(fpsFrames/fpsElapsed);fpsFrames=0;fpsElapsed=0;}shootCooldown=Math.max(0,shootCooldown-dt);$('#shootBtn').classList.toggle('hidden',!canShoot());
 if(started&&!finished){
  elapsed+=dt;
  if(seat===0){
   const gas=(held.KeyW||held.ArrowUp||autoDriveOn)?1:0;
   const brake=(held.KeyS||held.ArrowDown||handbrakeOn)?1:0;
   speed=THREE.MathUtils.clamp(speed+gas*72*dt-brake*(handbrakeOn?145:68)*dt-(!gas&&!brake?6*dt:0),0,maxSpeed);if(autoDriveOn)speed=THREE.MathUtils.damp(speed,132,1.35,dt);
   const steerInput=((held.KeyD||held.ArrowRight)?1:0)-((held.KeyA||held.ArrowLeft)?1:0);
   steer=THREE.MathUtils.damp(steer,steerInput,7.2,dt);
   lateral=THREE.MathUtils.clamp(lateral+steer*dt*(.42+speed*.019)*(held.Space?1.55:1),-6.1,6.1);
   travelled=Math.min(routeLength,travelled+speed*.055*dt);
   const frame=routeFrame(travelled);const roadType=Math.floor(travelled/125)%5;const grade=frame.pitch;const surfaceDrag=[0,.12,.2,.08,.28][roadType];speed=THREE.MathUtils.clamp(speed-grade*34*dt-surfaceDrag*speed*.055*dt,0,maxSpeed);
   car.position.copy(frame.point).addScaledVector(frame.right,lateral);
   car.rotation.order='YXZ';
   car.rotation.set(frame.pitch,frame.yaw-steer*.22*(speed/120),0,'YXZ');
   car.rotation.z=-steer*.035;
   mile=travelled;
   for(const obstacle of roadObstacles){if(!obstacle.hit&&Math.abs(travelled-obstacle.distance)<2.8&&Math.abs(lateral-obstacle.lane)<1.45){obstacle.hit=true;speed=Math.max(8,speed*.48);roadShock=1.8;triggerWindshieldSplash();threat=Math.min(34,threat+3.5);lastObstacleHit=elapsed;}}
   if(Math.abs(lateral)>5.2)speed=Math.max(0,speed-35*dt);
   if(speed<5)stopped+=dt;else stopped=Math.max(0,stopped-dt*1.5);
   threat=THREE.MathUtils.clamp(34-Math.max(0,travelled-chaserDistance)*.85,0,34);

   monsterClock-=dt;
   monsterTrickClock-=dt;
   if(monsterTrickTimer>0){monsterTrickTimer=Math.max(0,monsterTrickTimer-dt);if(monsterTrickTimer<=0)monsterTrickMode='none';}
   if(monsterTrickClock<=0&&threat>9&&travelled-chaserDistance<38){
    const trick=Math.random();monsterTrickSide=Math.random()>.5?1:-1;
    if(trick<.48){monsterTrickMode='feint';monsterTrickTimer=4.2;say('NÓ GIẢ VỜ RÚT LUI RỒI ĐỔI HƯỚNG!');tone(165,.32,.045,'triangle');}
    else if(trick<.78){monsterTrickMode='rush';monsterTrickTimer=3.6;say('NÓ ĐANG LAO TỚI RẤT NHANH — BẬT ĐÈN HOẶC BẤM CÒI!');tone(88,.48,.07,'sawtooth');}
    else{monsterTrickMode='rush';monsterTrickTimer=2.8;blackout=Math.max(blackout,1.25);say('NÓ LÀM ĐÈN CHỚP TẮT! GIỮ TAY LÁI!');tone(68,.6,.08,'sawtooth');}
    monsterTrickClock=15+Math.random()*9;
   }
    if(roadEventCooldown>0)roadEventCooldown-=dt;else if(!roadEvent&&travelled>45&&seat===0){triggerRoadEvent();roadEventCooldown=42+Math.random()*24;}
    if(weatherTimer>0){weatherTimer-=dt;if(weatherTimer<=0){rainLines.material.opacity=.34;}}
    fogPulseClock-=dt;if(fogPulseClock<=0&&travelled>65){fogPulse=11+Math.random()*5;fogPulseClock=72+Math.random()*58;say('SƯƠNG MÙ DÀY ĐẶC PHÍA TRƯỚC! GIẢM TỐC VÀ BẬT ĐÈN.');tone(210,.55,.035,'sine');}
    if(fogPulse>0)fogPulse=Math.max(0,fogPulse-dt);
    scene.fog.density=(weatherTimer>0?.022:.009)+(fogPulse>0?.014*(fogPulse/15):0);
    if(searchBeamOn&&battery>0)battery=Math.max(0,battery-dt*.18);if(battery<=0&&fuseOK){fuseOK=false;headlights.forEach(l=>l.intensity=0);searchBeam.intensity=0;say('HẾT ĐIỆN! CẦN THAY CẦU CHÌ HOẶC PIN.');}
    if(monsterClock<=0&&threat<25){
    monsterState=['roof','windshield','window','door','chase'][Math.floor(Math.random()*5)];
    monsterDuration=monsterState==='roof'?4.5:monsterState==='windshield'?3.2:monsterState==='window'?2.6:monsterState==='door'?3.1:3.2;
    monsterTimer=monsterDuration;
    monsterClock=10+Math.random()*5;
    monsterSide=Math.random()>.5?1:-1;
   }
   // Pursuit AI: follows the road spline, chooses a lane, and can be delayed by obstacles.
   chaserStun=Math.max(0,chaserStun-dt);
   const gap=Math.max(0,travelled-chaserDistance);
   const learnedApproach=monsterMemory.flash>3?Math.sign(lateral||1)*1.1:0;
   const feintOffset=monsterTrickMode==='feint'?monsterTrickSide*(Math.sin((4.2-monsterTrickTimer)*2.7)*2.35):0;
   const desiredLane=THREE.MathUtils.clamp(lateral*.42+Math.sin(elapsed*.43)*1.25+learnedApproach+feintOffset,-3.2,3.2);
   chaserLane=THREE.MathUtils.damp(chaserLane,desiredLane,chaserStun>0?1.1:1.9,dt);
   const playerPace=speed*.055;
   const pursuitPace=chaserStun>0?1.2:monsterTrickMode==='rush'?12.2:THREE.MathUtils.clamp(6.2+Math.max(0,26-gap)*.14,6.2,9.8);
   chaserSpeed=THREE.MathUtils.damp(chaserSpeed,pursuitPace,2.2,dt);
   if(chaserStun<=0)chaserDistance=Math.min(travelled+8,chaserDistance+chaserSpeed*dt);
   for(const obstacle of roadObstacles){
    if(!obstacle.aiHit&&Math.abs(chaserDistance-obstacle.distance)<1.5&&Math.abs(chaserLane-obstacle.lane)<1.55){
     obstacle.aiHit=true;chaserStun=3.8;chaserSpeed=1.1;chaserDistance=Math.max(-20,chaserDistance-3.5);roadShock=Math.max(roadShock,.18);
     say('THỰC THỂ ĐÂM VÀO CHƯỚNG NGẠI VẬT!');tone(95,.32,.055,'triangle');
    }
   }
   const chaserFrame=routeFrame(chaserDistance);
   const chaserPos=chaserFrame.point.clone().addScaledVector(chaserFrame.right,chaserLane);
   runner.position.copy(chaserPos);
   runner.rotation.set(chaserFrame.pitch, chaserFrame.yaw+Math.PI,0,'YXZ');
   const behind=new THREE.Vector3(Math.sin(car.rotation.y),0,Math.cos(car.rotation.y));
   if(monsterState==='roof'&&monsterTimer>0){
    const u=THREE.MathUtils.clamp(1-monsterTimer/Math.max(.01,monsterDuration),0,1);
    const off=new THREE.Vector3(THREE.MathUtils.lerp(monsterSide*.52,monsterSide*.12,u),2.02,THREE.MathUtils.lerp(.62,-1.02,u)).applyQuaternion(car.quaternion);
    runner.position.copy(car.position).add(off);
    runner.rotation.set(-.18,car.rotation.y,monsterSide*.1+Math.sin(u*Math.PI)*.08,'YXZ');
   }else if(monsterState==='windshield'&&monsterTimer>0){
    const off=new THREE.Vector3(Math.sin(elapsed*2.4)*.22,1.46,-1.38).applyQuaternion(car.quaternion);
    runner.position.copy(car.position).add(off);
    runner.rotation.set(.08,car.rotation.y,Math.sin(elapsed*3)*.06,'YXZ');
   }else if((monsterState==='window'||monsterState==='door')&&monsterTimer>0){
    const off=new THREE.Vector3(monsterSide*1.05,.48,monsterState==='door'?.72:-.1).applyQuaternion(car.quaternion);
    runner.position.copy(car.position).add(off);
    runner.lookAt(camera.getWorldPosition(new THREE.Vector3()));
   }else if(monsterState==='retreat'&&monsterTimer>0){
    const off=new THREE.Vector3(monsterSide*.9,.55,1.15).applyQuaternion(car.quaternion);
    runner.position.copy(car.position).add(off);
    runner.rotation.set(0,car.rotation.y+Math.PI,0,'YXZ');
   }else{
    monsterState='chase';
    runnerHead.rotation.z=THREE.MathUtils.damp(runnerHead.rotation.z,Math.sin(elapsed*1.8)*.12,3,dt);
   }
   if(knockbackTimer>0){knockbackTimer=Math.max(0,knockbackTimer-dt);if(knockbackTimer>.34){runner.visible=true;runner.position.addScaledVector(knockbackVelocity,dt);knockbackVelocity.y-=8.5*dt;runner.rotation.z+=knockbackSpin*dt;runner.rotation.x+=2.4*dt;}else runner.visible=false;if(knockbackTimer<=0){runner.visible=true;runner.rotation.set(0,car.rotation.y+Math.PI,0,'YXZ');knockbackVelocity.set(0,0,0);knockbackSpin=0;chaserDistance=Math.max(-24,chaserDistance-8);chaserStun=1.6;say('NÓ ĐANG ĐỨNG DẬY Ở PHÍA SAU!');}}
   if(monsterTimer>0)monsterTimer-=dt;else monsterState='chase';
   const roofCrawl=knockbackTimer>0?false:(monsterState==='roof'||monsterState==='windshield'||monsterState==='door')&&monsterTimer>0;
   chaserStride+=dt*(chaserStun>0?1.5:roofCrawl?11:5.5+chaserSpeed*.45);
   joints.forEach((p,i)=>{
    const phase=chaserStride* (roofCrawl?1.65:1.0)+(i===0||i===3?0:Math.PI);
    p.rotation.x=Math.sin(phase)*(chaserStun>0?.08:roofCrawl?.82:.58);
    p.rotation.z=Math.cos(phase)* (roofCrawl?.16:.09);
    if(p.userData.knee)p.userData.knee.rotation.x=.28+Math.max(0,Math.sin(phase+1))*(roofCrawl?.72:.42);
   });
   runnerHead.rotation.x=chaserStun>0?-.3:Math.sin(elapsed*(roofCrawl?8:2.7))*(roofCrawl?.18:.09);
   runnerHead.rotation.y=Math.sin(elapsed*3.1)*.12;
   torso.rotation.z=Math.sin(chaserStride*2)*.035;
   backPlate.rotation.z=Math.sin(chaserStride*2)*.035;
   feelers.forEach((f,i)=>{f.rotation.x=Math.sin(elapsed*7+i*2)*.18;});
   runner.scale.y=chaserStun>0?.94:1+Math.abs(Math.sin(chaserStride*4))*.025;
   if(heart&&audio)heart.hg.gain.setTargetAtTime(threat<18?.01+(18-threat)*.003:.0001,audio.currentTime,.2);
   if(engine&&audio){
    engine.o.frequency.setTargetAtTime(38+speed*1.15,audio.currentTime,.08);
    engine.g.gain.setTargetAtTime(.009+speed*.00014,audio.currentTime,.1);
   }
   if(elapsed-lastSend>.1&&channel&&connected){
    lastSend=elapsed;
    channel.send({type:'broadcast',event:'car-state',payload:{
     x:car.position.x,y:car.position.y,z:car.position.z,
     yaw:car.rotation.y,pitch:car.rotation.x,speed,mile,threat,steer,
     rx:runner.position.x,ry:runner.position.y,rz:runner.position.z,
     ryaw:runner.rotation.y,monsterState,monsterSide,battery,supplies,monsterMemory
    }}).catch(()=>{});
   }
  }else if(seat>0&&target){
   car.position.lerp(new THREE.Vector3(target.x,target.y,target.z),Math.min(1,dt*12));
   car.rotation.y=THREE.MathUtils.damp(car.rotation.y,target.yaw,12,dt);
   car.rotation.x=THREE.MathUtils.damp(car.rotation.x,target.pitch||0,12,dt);
   speed=target.speed;
   mile=target.mile;
   threat=target.threat;
   steer=target.steer||0;
   if(target.rx!==undefined)runner.position.lerp(new THREE.Vector3(target.rx,target.ry,target.rz),Math.min(1,dt*12));
   runner.rotation.y=target.ryaw??runner.rotation.y;
   monsterState=target.monsterState||monsterState;monsterSide=target.monsterSide??monsterSide;battery=target.battery??battery;if(target.supplies)supplies=target.supplies;if(target.monsterMemory)monsterMemory=target.monsterMemory;
  }

  if(seat>=0){
  const wheelTarget=THREE.MathUtils.clamp(steer*.92,-.78,.78);
  wheel.rotation.z=THREE.MathUtils.damp(wheel.rotation.z,wheelTarget,8.5,dt);
  wheel.rotation.x=.12+Math.sin(elapsed*18)*(.002+roadShock*.025);
  wheel.rotation.y=Math.sin(elapsed*13)*(.002+roadShock*.018);
  handRigs.forEach((hand,i)=>{
   hand.rotation.z=THREE.MathUtils.damp(hand.rotation.z,-steer*.22,7,dt);
   hand.position.y=-.385+Math.sin(elapsed*7+i)*(.002+roadShock*.012);
  });
  gaugeNeedles.forEach((needle,i)=>{
   const values=[speed/Math.max(1,maxSpeed),Math.min(1,speed/105),Math.min(1,(850+speed*34)/5200),threat/34];
   needle.rotation.z=THREE.MathUtils.damp(needle.rotation.z,-1.05+THREE.MathUtils.clamp(values[i],0,1)*2.1,7,dt);
  });
  updateDashboard();
 }
  if(mile>210&&mile<260){ghost.visible=true;ghost.position.set(-8,0,car.position.z-24);}else ghost.visible=false;
   // Ambient entities have independent, readable attack patterns and lightweight procedural motion.
   for(const m of extraMonsters){m.next-=dt;if(m.timer<=0&&m.next<=0&&seat===0&&started){m.timer=m.kind==='watcher'?4.8:m.kind==='crawler'?3.2:4.2;m.next=(m.kind==='watcher'?23:m.kind==='crawler'?29:35)+Math.random()*12;monsterEvent=m.kind; if(m.kind==='wraith'){blackout=2.6;say('BÓNG MẤT ĐIỆN! GIỮ TAY LÁI!');tone(72,.8,.12,'sawtooth');}else{say(m.kind==='watcher'?'CÓ THỨ ĐANG NHÌN TỪ RỪNG!':'CẨN THẬN! CÓ THỨ BÒ TRÊN ĐƯỜNG!');tone(m.kind==='watcher'?190:115,.45,.09,'triangle');}}
    if(m.timer>0){m.timer-=dt;m.group.visible=true;const side=m.kind==='watcher'?(Math.sin(elapsed*1.7)>0?1:-1):0;const forward=m.kind==='crawler'?8: m.kind==='wraith'?15:24;m.group.position.set(car.position.x+side* (m.kind==='watcher'?10:2),car.position.y+(m.kind==='wraith'?1.8:0)+Math.sin(elapsed*4)*.08,car.position.z-forward);m.group.rotation.y=m.kind==='watcher'?car.rotation.y+Math.PI*.7:m.kind==='crawler'?car.rotation.y:Math.sin(elapsed*2)*.18;if(m.kind==='crawler'){m.group.position.x=car.position.x+Math.sin(elapsed*2)*2.2;m.group.position.z=car.position.z-8+Math.cos(elapsed*2)*3;}if(m.kind==='watcher'){m.group.scale.setScalar(1+Math.sin(elapsed*7)*.025);}if(m.kind==='wraith'){m.group.scale.setScalar(1+Math.sin(elapsed*5)*.06);m.group.children[0].material.opacity=.18+Math.sin(elapsed*18)*.1;}}
    else m.group.visible=false;
   }
   blackout=Math.max(0,blackout-dt);if(blackout>0){headlights.forEach(l=>l.intensity=THREE.MathUtils.damp(l.intensity,blackout>.2?1.2:12,8,dt));if(Math.random()<.08)renderer.domElement.style.filter='contrast(1.35) saturate(.65)';}else{headlights.forEach(l=>l.intensity=THREE.MathUtils.damp(l.intensity,82,2,dt));renderer.domElement.style.filter='';}
  if(threat>27&&!faceOn){
   faceOn=true;staticFace.visible=true;staticFace.scale.setScalar(.9);
   setTimeout(()=>staticFace.visible=false,750);
  }
  if(threat<23)faceOn=false;
  if(seat===0&&travelled-chaserDistance<2.4&&scareWait<=0){
   scareWait=7;scare();channel?.send({type:'broadcast',event:'scare',payload:{}}).catch(()=>{});
   chaserDistance=travelled-34;chaserStun=0;threat=5;speed=Math.min(speed,24);say('NÓ ĐÃ CHẠM SÁT XE — TĂNG TỐC!');
  }
  if(stopped>4){monsterMemory.stops=Math.min(12,monsterMemory.stops+1);finished=true;scare();$('#endScreen').classList.remove('hidden');channel?.send({type:'broadcast',event:'run-end',payload:{result:'fail'}}).catch(()=>{});}
  if(mile>=routeLength-18){finished=true;$('#winScreen').classList.remove('hidden');const ending=$('#endingText');if(ending)ending.textContent=supplies.keys>=2?'Cả đội tìm được lối thoát bí mật — KẾT THÚC: ÁNH SÁNG.':supplies.parts===0?'Xe đến nơi trú ẩn trong tình trạng nguy cấp — KẾT THÚC: SUÝT SOÁT.':'Cả đội đã đến nơi trú ẩn — KẾT THÚC: SỐNG SÓT.';channel?.send({type:'broadcast',event:'run-end',payload:{result:'win'}}).catch(()=>{});}
  scareWait=Math.max(0,scareWait-dt);
  updateHud();
 }
 tickRain(dt);tickWindshield(dt);tickWindshieldSplash(dt);
 const activeSeat=seats[Math.max(0,seat)]||seats[0];
 const bump=Math.abs(Math.sin(mile*.12)*Math.cos(mile*.047));
 roadShock=THREE.MathUtils.damp(roadShock,0,8.5,dt);const cruiseShake=(.0012+speed/118*.0035)*(1+bump*.28);const impactShake=roadShock*.19;const shake=cruiseShake+impactShake;
 viewRig.position.set(
  activeSeat.pos[0]+Math.sin(elapsed*15)*shake*.35,
  activeSeat.pos[1]+.03+Math.sin(elapsed*12)*shake+bump*shake*.55,
  activeSeat.pos[2]-.12
 );
 viewRig.rotation.set(
  Math.sin(elapsed*9)*cruiseShake*.22+Math.sin(elapsed*31)*impactShake*.12,
  0,
  steer*.035+Math.sin(elapsed*13)*cruiseShake*.2+Math.sin(elapsed*37)*impactShake*.18
 );
 const wantedFov=74+speed*.055;
 if(Math.abs(camera.fov-wantedFov)>.15){
  camera.fov+=(wantedFov-camera.fov)*Math.min(1,dt*2.5);
  camera.updateProjectionMatrix();
 }
 wipers.forEach((w,i)=>{
  const phase=elapsed%4.2;
  const sweep=phase<.8?Math.sin(phase/.8*Math.PI)*.6:0;
  w.rotation.y=(i===0?1:-1)*sweep;
 });
 shutterCooldown=Math.max(0,shutterCooldown-dt);
 renderer.render(scene,camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.2));});
$('#restartBtn').addEventListener('click',()=>location.reload());$('#retryBtn').addEventListener('click',()=>location.reload());

// Start the render/update loop; without this the canvas stays blank.
animate();
