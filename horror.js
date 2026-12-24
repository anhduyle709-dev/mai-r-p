import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://wimlevyfzekncfanvyry.supabase.co',SUPABASE_ANON_KEY='sb_publishable_ImF4RDIz7bDL8UD9rkJ1PQ_8avzSfaH',$=s=>document.querySelector(s);
const heroes=[['blox','BLOX-SLAYER','ĐẤU SĨ / SÁT THỦ',0x2698e8,'Lướt Chém Oof!','Khiên Admin','Ban Hammer'],['adam','ADAM','XẠ THỦ / ĐẤU SĨ',0xd6a16d,'Bom Keo','Shotgun M1887','MP40'],['steve','STEVE','ĐẤU SĨ / ĐỠ ĐÒN',0x49a879,'Tường Khối','Lướt Khiên','TNT & Sét'],['pyra','PYRA','PHÁP SƯ / XẠ THỦ',0xe56c50,'Pháo Hoa','Lửa Rực','Mưa Sao']];
const sizes={'1v1':2,'2v1':3,'2v2':4,'3v3':6};let hero='blox',mode='1v1',map='verdant',room='ARENA1',myId=crypto.randomUUID(),channel=null,channelReady=false,players={},slot=0,x=-55,z=0,hp=100,face=0,cd=[0,0,0],effects=[],keys={},last=0,started=false,aiEnabled=true,aiClock=0;
function cards(){$('#heroCards').innerHTML=heroes.map(h=>'<button class="hero-card '+(h[0]===hero?'selected':'')+'" data-id="'+h[0]+'"><i style="background:#'+h[3].toString(16)+'">'+h[1][0]+'</i><b>'+h[1]+'</b><small>'+h[2]+'</small></button>').join('');document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{hero=b.dataset.id;cards();info();});}
function info(){let h=heroes.find(a=>a[0]===hero);$('#heroName').textContent=h[1];$('#heroRole').textContent=h[2];$('#heroDesc').textContent='Nhân vật có bộ kỹ năng riêng, phong cách chiến đấu đặc trưng.';$('#skillNames').innerHTML=h.slice(4).map((v,i)=>'<span><b>'+['Q','E','R'][i]+'</b> '+v+'</span>').join('');$('#heroPreview').style.setProperty('--hero-color','#'+h[3].toString(16));}
cards();info();$('#modeSelect').onchange=e=>mode=e.target.value;$('#aiToggle').onchange=e=>aiEnabled=e.target.checked;$('#mapSelect').onchange=e=>{map=e.target.value;ground.material.color.setHex(map==='dunes'?0x927b4e:map==='ruins'?0x615b52:0x36533b);scene.background.setHex(map==='dunes'?0x9eb9bd:map==='ruins'?0x858078:0x101b1d);};$('#roomCode').oninput=e=>room=(e.target.value||'ARENA1').toUpperCase().replace(/[^A-Z0-9]/g,'');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101b1d);const camera=new THREE.OrthographicCamera(-62,62,43,-43,.1,300),renderer=new THREE.WebGLRenderer({canvas:$('#arenaCanvas'),antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.4));renderer.setSize(innerWidth,innerHeight);camera.position.set(0,55,42);camera.lookAt(0,0,0);scene.add(new THREE.HemisphereLight(0xc9e8ff,0x33402e,2));let sun=new THREE.DirectionalLight(0xffe6bd,2);sun.position.set(-20,45,18);scene.add(sun);
const material=c=>new THREE.MeshStandardMaterial({color:c,roughness:.85});
function cube(w,h,d,c,x,y,z){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));o.position.set(x,y,z);scene.add(o);return o;}
let ground=cube(140,.3,110,0x36533b,0,-.25,0);
function plane(w,d,c,x,z){let o=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material(c));o.rotation.x=-Math.PI/2;o.position.set(x,.01,z);scene.add(o);}
const towers=[],towerProjectiles=[],mapMotion=[],jungleMonsters=[],structures=[];
function build(){
 function connector(x1,z1,x2,z2,w=7,color=path){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);const road=new THREE.Mesh(new THREE.PlaneGeometry(len,w),material(color));road.rotation.x=-Math.PI/2;road.rotation.z=-Math.atan2(dz,dx);road.position.set((x1+x2)/2,.025,(z1+z2)/2);scene.add(road);mapMotion.push({obj:road,type:'Road',baseY:.025,phase:0,baseRot:road.rotation.z});}

 // Bố cục MOBA 3 đường: hai căn cứ ở hai đầu, rừng đối xứng và sông uốn giữa bản đồ.
 const grass=map==='dunes'?0x9b875b:map==='ruins'?0x625d50:0x365b3d;
 const path=map==='dunes'?0xc4aa75:map==='ruins'?0x938875:0x9b966d;
 const river=map==='dunes'?0x477d88:0x315e63;
 ground.material.color.setHex(grass);
 scene.background.setHex(map==='dunes'?0x9eb9bd:map==='ruins'?0x858078:0x101b1d);
 // Bờ đá bao quanh chiến trường.
 for(let side of [-1,1]){
  for(let j=0;j<13;j++){
   let zz=-51+j*8.5;
   let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.5+(j%3)*.25,0),material(map==='dunes'?0x776b55:0x536052));
   rock.position.set(side*68,.4,zz);rock.scale.set(1.2,1.1,1.8);scene.add(rock);
   let shrub=new THREE.Mesh(new THREE.SphereGeometry(1.2,7,5),material(0x24452e));
   shrub.position.set(side*(65.5+(j%2)),.55,zz+1.5);shrub.scale.set(1.5,.65,1.2);scene.add(shrub);
  }
 }
 // Ba đường rộng chạy xuyên bản đồ.
 for(let zz of [-32,0,32]){
  plane(128,8,path,0,zz);
  for(let xx=-60;xx<=60;xx+=10){
   let seam=cube(1.8,.035,7,map==='ruins'?0xaaa08b:0xb7ad80,xx,.035,zz);
   seam.material.roughness=1;
  }
  // Cỏ thấp và đá nhỏ ở hai mép đường.
  for(let xx=-54;xx<=54;xx+=12){
   for(let side of [-1,1]){
    let bush=new THREE.Mesh(new THREE.SphereGeometry(1.15,7,5),material(0x294d31));
    bush.position.set(xx,.38,zz+side*5.8);bush.scale.set(1.55,.58,1);scene.add(bush);
   }
  }
 }
 for(let side of [-1,1]){connector(side*61,-32,side*43,-16);connector(side*43,-16,side*29,0);connector(side*29,0,side*43,16);connector(side*43,16,side*61,32);connector(side*48,-32,side*28,-22,6);connector(side*48,0,side*28,4,6);connector(side*48,32,side*28,27,6);}
 // Sông uốn khúc qua khu rừng trung tâm, không cắt đứt ba đường lính.
 for(let k=0;k<16;k++){
  let z0=-48+k*6.4, x0=Math.sin(k*.62)*10;
  let seg=new THREE.Mesh(new THREE.PlaneGeometry(6.2,8.5),material(river));
  seg.rotation.x=-Math.PI/2;seg.rotation.z=Math.sin(k*.62)*-.18;
  seg.position.set(x0,.035,z0);scene.add(seg);mapMotion.push({obj:seg,type:'River',baseY:.035,phase:k*.8,baseRot:seg.rotation.z});
  let bank=new THREE.Mesh(new THREE.TorusGeometry(2.7,.16,5,14),material(0x68765b));
  bank.rotation.x=Math.PI/2;bank.position.set(x0,.07,z0);bank.scale.set(1,.65,1);scene.add(bank);
 }
 // Hai khu rừng với bụi cỏ che khuất tầm nhìn, đá và cây nhỏ.
 for(let side of [-1,1]){
  for(let j=0;j<19;j++){
   let xx=side*(12+(j%4)*8),zz=-42+Math.floor(j/4)*18+(j%2)*4;
   if(Math.abs(zz)<8&&Math.abs(xx)<16)continue;
   let rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.25+(j%3)*.38,0),material(j%3===0?0x657064:0x4b5a4b));
   rock.position.set(xx,.65,zz);rock.scale.set(1.5,.8,1.1);scene.add(rock);
   let bush=new THREE.Mesh(new THREE.SphereGeometry(1.45,8,6),material(j%4===0?0x315b38:0x24492e));
   bush.position.set(xx+side*2,.65,zz+1.8);bush.scale.set(1.55,.75,1.2);scene.add(bush);
   if(j%3===0){
    let trunk=cube(.55,2.4,.55,0x594735,xx-side*1.5,1.2,zz-1.6);
    let crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.8,0),material(0x285338));
    crown.position.set(xx-side*1.5,3,zz-1.6);scene.add(crown);
   }
  }
  // Bãi quái rừng có vòng đá bao quanh và lõi phát sáng.
  for(let camp=0;camp<3;camp++){
   let cx=side*(23+camp*7),cz=[-22,4,27][camp];
   let ring=new THREE.Mesh(new THREE.TorusGeometry(3.1,.22,6,24),material(0x78836a));
   ring.rotation.x=Math.PI/2;ring.position.set(cx,.12,cz);scene.add(ring);
   for(let n=0;n<5;n++){
    let a=n*Math.PI*2/5,rr=3.2;
    let stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.65,0),material(0x657064));
    stone.position.set(cx+Math.cos(a)*rr,.45,cz+Math.sin(a)*rr);scene.add(stone);
   }
   let core=new THREE.Mesh(new THREE.OctahedronGeometry(camp===1?1.05:.72),new THREE.MeshBasicMaterial({color:camp===0?0x9d56d8:camp===1?0xe06b4e:0x62b8df}));
   core.position.set(cx,.95,cz);scene.add(core);
   // Quái rừng trang trí theo từng bãi, tạo silhouette dễ nhận ra từ góc nhìn xa.
   let beast=new THREE.Group();
   let body=new THREE.Mesh(new THREE.DodecahedronGeometry(1.15,1),material(camp===0?0x714b87:camp===1?0x9a5941:0x587f83));
   body.scale.set(1.25,.9,1.05);body.position.y=1.05;beast.add(body);
   let head=new THREE.Mesh(new THREE.SphereGeometry(.62,8,7),material(camp===0?0x9872ad:camp===1?0xb87855:0x78a8a8));
   head.position.set(0,1.85,.65);beast.add(head);
   for(let s of [-1,1]){
    let horn=new THREE.Mesh(new THREE.ConeGeometry(.22,.9,5),material(0xd7c6a0));
    horn.position.set(s*.42,2.45,.55);horn.rotation.z=s*.35;beast.add(horn);
    let eye=new THREE.Mesh(new THREE.SphereGeometry(.09,6,5),new THREE.MeshBasicMaterial({color:0xffdf8a}));
    eye.position.set(s*.22,1.95,1.18);beast.add(eye);
    let leg=new THREE.Mesh(new THREE.CylinderGeometry(.18,.22,.75,6),material(0x343b38));
    leg.position.set(s*.55,.42,.1);beast.add(leg);
   }
   beast.position.set(cx,.08,cz);scene.add(beast);mapMotion.push({obj:beast,type:'BeastGroup',baseY:.08,phase:camp*2+side});jungleMonsters.push({model:beast,x:cx,z:cz,hp:camp===1?500:260,maxHp:camp===1?500:260,attack:0,phase:camp*2+side,kind:camp===1?'boss':'normal'});
  }
 }
 // Trụ phòng thủ thật: có máu, tầm bắn, hồi chiêu và đạn gây sát thương.
 for(let side of [-1,1])for(let lane=0;lane<3;lane++)for(let tier=0;tier<2;tier++){
  let tx=side*(37-tier*18),tz=laneZ[lane],teamColor=side<0?0x55baff:0xff7468;
  cube(3.4,.65,3.4,0x555c5b,tx,.32,tz);
  let tower=cube(1.8,4.1,1.8,teamColor,tx,2.55,tz);
  let cap=new THREE.Mesh(new THREE.OctahedronGeometry(1.15),new THREE.MeshBasicMaterial({color:teamColor}));
  cap.position.set(tx,5.2,tz);scene.add(cap);
  let glow=new THREE.Mesh(new THREE.TorusGeometry(1.25,.1,6,20),new THREE.MeshBasicMaterial({color:0xffffff}));
  glow.rotation.x=Math.PI/2;glow.position.set(tx,.72,tz);scene.add(glow);
  let t={id:'tower-'+side+'-'+lane+'-'+tier,team:side,lane,x:tx,z:tz,hp:620,maxHp:620,range:20,cooldown:1.1,model:tower,cap,glow};t.healthBar=addHealthBar(tower,2.4,5.1);towers.push(t);
 }
 // Sân căn cứ, cổng thành và tinh thể nhà chính hai đầu.
 for(let side of [-1,1]){
  let teamColor=side<0?0x55baff:0xff7468, bx=side*61;
  plane(15,22,map==='ruins'?0x77766d:0x777f73,bx,0);
  for(let zz of [-10,10]){
   cube(2.2,6,2.2,0x656d70,side*39,3,zz);
   let banner=cube(.22,3.2,.12,teamColor,side*38,5,zz);banner.rotation.z=.08;
  }
  let base=new THREE.Mesh(new THREE.CylinderGeometry(4.2,5.2,1.4,8),material(0x515e66));
  base.position.set(bx,.7,0);scene.add(base);
  let crystal=new THREE.Mesh(new THREE.OctahedronGeometry(2.6),new THREE.MeshStandardMaterial({color:teamColor,emissive:teamColor,emissiveIntensity:.55,roughness:.3}));
  crystal.position.set(bx,3.2,0);scene.add(crystal);let core={id:'core-'+side,team:side,x:bx,z:0,hp:1350,maxHp:1350,model:crystal,kind:'core'};core.healthBar=addHealthBar(crystal,3.2,4.8);structures.push(core);
  let ring=new THREE.Mesh(new THREE.TorusGeometry(4.8,.22,8,32),new THREE.MeshBasicMaterial({color:teamColor}));
  ring.rotation.x=Math.PI/2;ring.position.set(bx,.18,0);scene.add(ring);
 }
} 
function part(g,w,h,d,c,x,y,z,geo='box'){let geom=geo==='sphere'?new THREE.SphereGeometry(1,12,10):new THREE.BoxGeometry(1,1,1);let m=new THREE.Mesh(geom,material(c));m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;}
function avatar(id,team){
 let h=heroes.find(a=>a[0]===id)||heroes[0],g=new THREE.Group(),skin=0xe6b995,cloth=h[3],dark=0x202a38;
 if(id==='blox'){skin=0xffd52f;part(g,1.55,1.65,.85,0x1685c8,0,1.7,0);part(g,.78,1.65,.7,0xffd52f,-1.15,1.7,0);part(g,.78,1.65,.7,0xffd52f,1.15,1.7,0);part(g,.68,1.55,.72,0x75b84b,-.42,.35,0);part(g,.68,1.55,.72,0x75b84b,.42,.35,0);part(g,1.2,1.2,1.05,skin,0,3.15,0);part(g,.13,.22,.08,0x151515,-.25,3.25,.54);part(g,.13,.22,.08,0x151515,.25,3.25,.54);let smile=part(g,.45,.08,.06,0x171717,0,2.94,.55);smile.rotation.z=.12;let sword=part(g,.16,2.2,.22,0x9deaff,1.25,2.2,.25);sword.rotation.z=-.55;part(g,.5,.18,.5,0x263d63,1.1,1.1,.25);
 }else if(id==='steve'){
 part(g,.9,1.5,.65,0x168f8b,0,1.7,0);part(g,.36,1.55,.4,0xd7a17e,-.65,1.7,0);part(g,.36,1.55,.4,0xd7a17e,.65,1.7,0);part(g,.42,1.5,.48,0x263c9b,-.25,.4,0);part(g,.42,1.5,.48,0x263c9b,.25,.4,0);part(g,1,1,1,0xb9825d,0,3,0);part(g,1.03,.28,1.03,0x493024,0,3.57,0);part(g,.18,.16,.06,0x273e9a,-.23,3.1,.52);part(g,.18,.16,.06,0x273e9a,.23,3.1,.52);part(g,.55,.12,.07,0x503126,0,2.82,.53);part(g,.2,1.8,.2,0x777d82,1.05,2,.2);
 }else if(id==='adam'){
 part(g,.88,1.45,.5,0xe9e7dd,0,1.8,0);part(g,.3,1.4,.36,skin,-.62,1.8,0);part(g,.3,1.4,.36,skin,.62,1.8,0);part(g,.38,1.55,.42,0x34363c,-.25,.4,0);part(g,.38,1.55,.42,0x242a32,.25,.4,0);part(g,.8,.95,.7,skin,0,3,0,'sphere');part(g,.82,.28,.72,0x47382e,0,3.48,-.03);part(g,.18,.12,.08,0x242424,-.2,3.05,.34);part(g,.18,.12,.08,0x242424,.2,3.05,.34);let gun=part(g,.22,.8,.25,0x323b43,.65,1.9,.3);gun.rotation.z=-.45;part(g,.1,.48,.1,0x111820,.65,2.45,.3);
 }else{
 part(g,.85,1.45,.5,0x9b303c,0,1.8,0);part(g,.32,1.35,.34,skin,-.62,1.8,0);part(g,.32,1.35,.34,skin,.62,1.8,0);part(g,.34,1.55,.38,0xeee2d2,-.25,.4,0);part(g,.34,1.55,.38,0xeee2d2,.25,.4,0);part(g,.78,.95,.68,skin,0,3,0,'sphere');part(g,.9,.35,.75,0x9a5038,0,3.48,-.08);part(g,.42,.2,.3,0xf0c56d,-.48,3.55,0);part(g,.42,.2,.3,0xf0c56d,.48,3.55,0);part(g,.16,.13,.07,0x3b2524,-.2,3.04,.34);part(g,.16,.13,.07,0x3b2524,.2,3.04,.34);part(g,.22,1.6,.22,0xd34e42,1.05,2,.1);
 }

 // Armor trim, shoulder plates, belt and luminous character accents.
 if(id==='blox'){
  part(g,.9,.3,.95,0x17466d,-.72,2.48,0);part(g,.9,.3,.95,0x17466d,.72,2.48,0);
  part(g,.95,.18,.92,0xffd34f,0,.95,.02);part(g,.12,.12,.12,0x9df5ff,0,1.72,.49);
 }else if(id==='steve'){
  part(g,1.08,.18,.76,0x8b929b,0,2.45,0);part(g,.22,.22,.78,0x6a7788,-.48,1.1,.02);part(g,.22,.22,.78,0x6a7788,.48,1.1,.02);
  part(g,.24,.24,.24,0x48d5ff,0,1.05,.39);
 }else if(id==='adam'){
  part(g,.96,.28,.62,0x7b8793,0,2.48,-.02);part(g,.22,.9,.58,0x343b48,0,1.55,-.02);
  part(g,.42,.12,.56,0xe0b65f,0,1.18,.08);part(g,.28,.18,.12,0x9ee7ff,.66,2.12,.38);
 }else{
  part(g,.95,.24,.68,0x672b48,0,2.5,0);part(g,.28,1.15,.12,0x6b2849,0,1.55,-.36);
  part(g,.22,.22,.22,0xffd36b,0,1.16,.34);part(g,.14,.8,.14,0xff9c4c,1.05,2,.1);
 }
 // Chi tiết silhouette và phụ kiện riêng để nhân vật dễ nhận diện từ góc camera cao.
 if(id==='blox'){
  let crest=part(g,.18,.85,.22,0x8ff4ff,0,4.02,-.05);crest.rotation.z=-.18;
  for(let s of [-1,1]){let spike=part(g,.2,.48,.2,0x55cfff,s*.72,2.8,0);spike.rotation.z=s*.35;}
 }else if(id==='steve'){
  for(let s of [-1,1]){let plate=part(g,.55,.32,.72,0x9da9b8,s*.68,2.48,0);plate.rotation.z=s*.12;}
  part(g,.12,.62,.12,0x55e4ff,0,2.05,.4);
 }else if(id==='adam'){
  let pack=part(g,.62,.95,.35,0x3a4654,0,1.85,-.38);
  part(g,.45,.12,.42,0xc99d5b,0,2.23,-.59);
  part(g,.16,.42,.16,0x242d39,-.48,2.05,.02);
 }else{
  // Hai dải áo choàng nhỏ tạo cảm giác chuyển động khi chạy.
  let capeL=part(g,.34,1.35,.16,0x6d294b,-.32,1.65,-.42);capeL.rotation.z=-.16;
  let capeR=part(g,.34,1.35,.16,0x7e354d,.32,1.65,-.42);capeR.rotation.z=.16;
  for(let s of [-1,1]){let gem=part(g,.18,.18,.18,0xffd56b,s*.55,2.65,.2,'sphere');}
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});scene.add(g);return g;
}
function addHealthBar(model,width=2.1,y=4.4){const group=new THREE.Group(),bg=new THREE.Mesh(new THREE.BoxGeometry(width,.18,.08),new THREE.MeshBasicMaterial({color:0x171b20,depthTest:false})),fill=new THREE.Mesh(new THREE.BoxGeometry(width-.06,.12,.09),new THREE.MeshBasicMaterial({color:0x55e078,depthTest:false}));bg.position.z=.02;fill.position.z=.08;group.add(bg,fill);group.position.set(0,y,0);group.renderOrder=20;model.add(group);return {group,fill,width};}
function updateHealthBar(bar,hp,maxHp){if(!bar)return;const pct=Math.max(0,Math.min(1,hp/maxHp));bar.fill.scale.x=pct;bar.fill.position.x=-(bar.width-.06)*(1-pct)/2;bar.fill.material.color.setHex(pct>.55?0x55df79:pct>.25?0xffc44f:0xff5b59);bar.group.visible=hp>0;}
function player(id,h,t){if(players[id])return players[id];let model=avatar(h,t),p=players[id]={model,hero:h,team:t,x:t<0?-55:55,z:0,hp:100,maxHp:100};p.healthBar=addHealthBar(model,2,4.7);return p;}
const minions=[],laneZ=[-32,0,32],teamBase={};
function makeMinion(team,lane,kind='melee'){
 let g=new THREE.Group(),c=team<0?0x5ca9f0:0xe86b62,skin=0xc99b78;
 part(g,.8,.9,.55,c,0,1.1,0);part(g,.42,.75,.4,c,-.55,1.05,0);part(g,.42,.75,.4,c,.55,1.05,0);part(g,.3,.8,.32,0x343a48,-.22,.38,0);part(g,.3,.8,.32,0x343a48,.22,.38,0);part(g,.62,.62,.62,skin,0,1.95,0);part(g,.7,.22,.7,team<0?0x284d80:0x822e35,0,2.28,0);part(g,.1,.1,.06,0x161616,-.14,2,.32);part(g,.1,.1,.06,0x161616,.14,2,.32);
 if(kind==='ranged'){part(g,.12,1,.12,0x4c3a2b,.7,1.4,.15);part(g,.12,.12,.85,0x292b31,.7,1.9,.15);}
 scene.add(g);g.position.set(team<0?-57:57,0,laneZ[lane]);let m={model:g,team,lane,kind,hp:kind==='ranged'?48:65,maxHp:kind==='ranged'?48:65,x:g.position.x,z:laneZ[lane],attack:0,phase:Math.random()*5};m.healthBar=addHealthBar(g,1.25,2.75);return m;
}
function spawnWave(){for(let team of [-1,1])for(let lane=0;lane<3;lane++){for(let n=0;n<3;n++)minions.push(makeMinion(team,lane,'melee'));minions.push(makeMinion(team,lane,'ranged'));}}
function addBases(){for(let t of [-1,1])for(let lane=0;lane<3;lane++){let b=cube(3.4,5,3.4,t<0?0x3b9de8:0xe45b4d,t*62,2.5,laneZ[lane]);teamBase[t+':'+lane]=b;let gate={id:'gate-'+t+'-'+lane,team:t,lane,x:t*62,z:laneZ[lane],hp:520,maxHp:520,model:b,kind:'gate'};gate.healthBar=addHealthBar(b,2.4,5.2);structures.push(gate);}}
build();
addBases();
for(const obj of scene.children){if(obj.isMesh&&obj.geometry){const type=obj.geometry.type;mapMotion.push({obj,type,baseY:obj.position.y,phase:Math.random()*6.28,baseRot:obj.rotation.y});}}
let waveTimer=1;
function updateMinions(dt){
 waveTimer-=dt;if(waveTimer<=0){spawnWave();waveTimer=13;}
 for(let m of minions){if(m.hp<=0)continue;updateHealthBar(m.healthBar,m.hp,m.maxHp);let target=null,dist=99;
 for(let other of minions){if(other.hp<=0||other.team===m.team||other.lane!==m.lane)continue;let d=Math.hypot(other.x-m.x,other.z-m.z);if(d<dist){dist=d;target=other;}}
 let enemyHero=Object.values(players).find(p=>p.team!==m.team&&Math.abs(p.z-m.z)<5&&Math.abs(p.x-m.x)<7);
 if(enemyHero&&Math.hypot(enemyHero.x-m.x,enemyHero.z-m.z)<dist){target=enemyHero;dist=Math.hypot(enemyHero.x-m.x,enemyHero.z-m.z);}
 if(!target){for(const s of [...towers,...structures])if(s.team!==m.team&&s.hp>0&&(s.lane===undefined||s.lane===m.lane)){let d=Math.hypot(s.x-m.x,s.z-m.z);if(d<dist){dist=d;target=s;}}}
 if(target&&dist<(m.kind==='ranged'?8:2.4)){m.attack-=dt;if(m.attack<=0){m.attack=m.kind==='ranged'?1.4:1.05;if(target.model){target.hp=Math.max(0,target.hp-(target.kind==='core'?4:(m.kind==='ranged'?9:14)));fx(target.x,target.z,m.team<0?0x65baff:0xff756c,.8); }else target.hp=Math.max(0,target.hp-9);}}
 else {m.x-=m.team*(m.kind==='ranged'?3.5:4.3)*dt;m.model.position.x=m.x;}
 m.phase+=dt*8;m.model.position.y=Math.abs(Math.sin(m.phase))*.12;m.model.rotation.z=Math.sin(m.phase)*.04;m.model.children.forEach((part,j)=>{if(part.userData.restY===undefined){part.userData.restY=part.position.y;part.userData.restRot=part.rotation.z;}if(part.userData.restY<1.6)part.position.y=part.userData.restY+Math.abs(Math.sin(m.phase+j))*.07;else part.rotation.z=part.userData.restRot+Math.sin(m.phase+j)*.1;});
 }
 for(let j=minions.length-1;j>=0;j--)if(minions[j].hp<=0||Math.abs(minions[j].x)>52){scene.remove(minions[j].model);minions.splice(j,1);}
}
function updateTowers(dt){
 for(const s of structures){updateHealthBar(s.healthBar,s.hp,s.maxHp);if(s.hp<=0&&s.model.visible){s.model.visible=false;if(s.kind==='core'){$('#online').textContent='NHÀ CHÍNH ĐÃ BỊ PHÁ';for(const o of structures)if(o.team===s.team&&o.model)o.model.visible=false;}}}
 for(const t of towers){
  updateHealthBar(t.healthBar,t.hp,t.maxHp);if(t.hp<=0){t.model.visible=false;t.cap.visible=false;t.glow.visible=false;continue;}t.cooldown-=dt;
  t.cap.rotation.y+=dt*1.25;
  t.glow.rotation.z+=dt*.7;
  t.model.position.y=2.55+Math.sin(performance.now()*.002+t.x)*.06;
  t.model.rotation.y=Math.sin(performance.now()*.001+t.z)*.025;
  let minionTargets=minions.filter(m=>m.hp>0&&m.team!==t.team&&Math.hypot(m.x-t.x,m.z-t.z)<t.range);
  let heroTargets=Object.values(players).filter(p=>p.hp>0&&p.team!==t.team&&Math.hypot(p.x-t.x,p.z-t.z)<t.range);
  let candidates=minionTargets.length?minionTargets:heroTargets;
  let target=null,best=t.range;
  for(const a of candidates){let d=Math.hypot(a.x-t.x,a.z-t.z);if(d<best){best=d;target=a;}}
  if(target&&t.cooldown<=0){
   t.cooldown=1.55;
   const orb=new THREE.Mesh(new THREE.SphereGeometry(.32,8,7),new THREE.MeshBasicMaterial({color:t.team<0?0x8be6ff:0xffa09a,emissive:t.team<0?0x3b9de8:0xe45b4d}));
   orb.position.set(t.x,4.7,t.z);scene.add(orb);
   towerProjectiles.push({mesh:orb,target,speed:19,damage:target.model?11:13,team:t.team});
   fx(t.x,t.z,t.team<0?0x55baff:0xff7468,.75);
  }
 }
 for(let i=towerProjectiles.length-1;i>=0;i--){
  const b=towerProjectiles[i],p=b.mesh.position;
  if(!b.target||b.target.hp<=0){scene.remove(b.mesh);towerProjectiles.splice(i,1);continue;}
  const tx=b.target.x, tz=b.target.z, ty=1.5,dx=tx-p.x,dy=ty-p.y,dz=tz-p.z,dist=Math.hypot(dx,dy,dz),step=b.speed*dt;
  if(dist<=step+.35){b.target.hp=Math.max(0,b.target.hp-b.damage);if(b.target===players[myId]){hp=Math.max(0,hp-b.damage);b.target.hp=hp;if(hp<=0){hp=100;b.target.hp=100;x=-55;z=0;$('#online').textContent='BẠN ĐÃ HỒI SINH';}}fx(tx,tz,b.team<0?0x72dfff:0xff8178,1.15);scene.remove(b.mesh);towerProjectiles.splice(i,1);}
  else{p.x+=dx/dist*step;p.y+=dy/dist*step;p.z+=dz/dist*step;}
 }
}
function animateWorld(dt,now){
 for(const m of jungleMonsters){m.phase+=dt*2.2;m.model.position.y=.08+Math.sin(m.phase)*.12;m.model.rotation.y=Math.sin(m.phase*.55)*.18;m.model.children.forEach((part,i)=>{if(part.userData.homeY===undefined)part.userData.homeY=part.position.y;if(i>=3)part.rotation.x=Math.sin(m.phase*2+i)*.16;else part.position.y=part.userData.homeY+Math.sin(m.phase*1.4+i)*.06;});updateHealthBar(m.healthBar,m.hp,m.maxHp);}
 for(const a of mapMotion){
  const o=a.obj;if(!o.parent)continue;
  if(a.type==='OctahedronGeometry'){o.rotation.y+=dt*.9;o.position.y=a.baseY+Math.sin(now*.002+a.phase)*.22;}
  else if(a.type==='TorusGeometry'){o.rotation.z+=dt*.18;}
  else if(a.type==='DodecahedronGeometry'){o.rotation.y+=dt*.12;o.position.y=a.baseY+Math.sin(now*.0018+a.phase)*.08;}
  else if(a.type==='IcosahedronGeometry'){o.rotation.y+=dt*.22;o.position.y=a.baseY+Math.sin(now*.002+a.phase)*.12;}
  else if(a.type==='Road'){o.position.y=a.baseY;}
  else if(a.type==='River'){o.position.y=a.baseY+Math.sin(now*.002+a.phase)*.035;o.rotation.z=a.baseRot+Math.sin(now*.0015+a.phase)*.025;}
  else if(a.type==='BeastGroup'){o.position.y=a.baseY+Math.sin(now*.003+a.phase)*.16;o.rotation.y=Math.sin(now*.001+a.phase)*.12;}
  else if(a.type==='SphereGeometry'&&a.baseY>.3){o.scale.y=1+Math.sin(now*.0015+a.phase)*.025;}
 }
}
function playHeroAction(p,action){if(!p?.model)return;p._action=action;p._actionTime=.34;p._actionParts=p.model.children.filter(o=>o.position.y>1.2&&o.position.y<2.6);}
function animateFighters(now,dt){
 for(const p of Object.values(players)){
  if(!p.model)continue;
  const moving=p._lastX!==undefined&&(Math.abs(p.x-p._lastX)+Math.abs(p.z-p._lastZ))>.002;
  p._walkPhase=(p._walkPhase||0)+dt*(moving?13:2);if(p._actionTime>0){p._actionTime-=dt;const swing=Math.sin((1-p._actionTime/.34)*Math.PI);for(let j=0;j<(p._actionParts||[]).length;j++)p._actionParts[j].rotation.z+=swing*(p._action==='attack'?.22:.42)*(j%2?1:-1);}
  p.model.position.y=Math.abs(Math.sin(p._walkPhase))*(moving?.13:.035);
  p.model.rotation.z=moving?Math.sin(p._walkPhase)*.025:0;
  p._lastX=p.x;p._lastZ=p.z;
  p.model.children.forEach((part,j)=>{if(part.userData.baseRotZ===undefined){part.userData.baseRotZ=part.rotation.z;part.userData.baseY=part.position.y;part.userData.phase=j*.73;}const swing=moving?Math.sin(p._walkPhase+part.userData.phase):Math.sin(p._walkPhase*.35+part.userData.phase)*.08;if(part.userData.baseY<1.4)part.position.y=part.userData.baseY+Math.abs(swing)*.1;else if(part.userData.baseY<2.7)part.rotation.z=part.userData.baseRotZ+swing*.16;else part.rotation.z=part.userData.baseRotZ+swing*.035;});updateHealthBar(p.healthBar,p.hp,p.maxHp||100);
 }
}
function skillTexture(color,style){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const grad=g.createRadialGradient(64,64,2,64,64,62);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.2,'rgba(255,255,255,.9)');grad.addColorStop(.5,'rgba(255,255,255,.3)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);g.globalCompositeOperation='source-in';g.fillStyle='#'+color.toString(16).padStart(6,'0');g.fillRect(0,0,128,128);g.globalCompositeOperation='source-over';if(style==='pixel'){g.strokeStyle='#d9f5ff';g.lineWidth=5;for(let i=0;i<4;i++)g.strokeRect(20+i*18,20+i*12,22,22);}if(style==='fire'){g.strokeStyle='#ffe3a3';g.lineWidth=5;for(let i=0;i<5;i++){g.beginPath();g.moveTo(64,112);g.quadraticCurveTo(20+i*18,65,45+i*5,12);g.stroke();}}if(style==='tech'){g.strokeStyle='#e5fbff';g.lineWidth=3;g.beginPath();g.arc(64,64,42,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(20,64);g.lineTo(108,64);g.moveTo(64,20);g.lineTo(64,108);g.stroke();}return new THREE.CanvasTexture(c);}
const skillMaps={blox:skillTexture(0x50dfff,'tech'),adam:skillTexture(0xffb35c,'fire'),steve:skillTexture(0x63cfff,'pixel'),pyra:skillTexture(0xff7048,'fire')};
function skillBurstSprite(px,pz,scale=4){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:skillMaps[hero]||skillMaps.blox,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.95}));sp.position.set(px,1.4,pz);sp.scale.set(scale,scale,1);scene.add(sp);effects.push({m:sp,t:.62,expand:1.9,spin:1.4});}
function fx(px,pz,c,r){
 // Vòng năng lượng nhiều lớp, tia sáng và hạt bay tỏa ra.
 for(let k=0;k<4;k++){
  let m=new THREE.Mesh(new THREE.RingGeometry(r*(.12+k*.13),r*(.18+k*.13),40),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9-k*.12,side:THREE.DoubleSide,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(px,.16+k*.035,pz);scene.add(m);
  effects.push({m,t:.48+k*.13,expand:1.7+k*.25});
 }
 for(let n=0;n<18;n++){
  let a=n*Math.PI/9, speed=.65+(n%4)*.18;
  let sp=new THREE.Mesh(new THREE.SphereGeometry(Math.max(.055,r*.026),7,6),new THREE.MeshBasicMaterial({color:n%3===0?0xffffff:c,transparent:true,opacity:1}));
  sp.position.set(px+Math.cos(a)*r*.18,.28+(n%3)*.12,pz+Math.sin(a)*r*.18);scene.add(sp);
  effects.push({m:sp,t:.42+(n%4)*.06,dx:Math.cos(a)*r*speed,dz:Math.sin(a)*r*speed,baseY:sp.position.y});
 }
}
function skillAura(px,pz,c,r){
 let halo=new THREE.Mesh(new THREE.TorusGeometry(r*.68,Math.max(.08,r*.025),8,48),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.95,depthWrite:false}));
 halo.rotation.x=Math.PI/2;halo.position.set(px,.32,pz);scene.add(halo);effects.push({m:halo,t:.95,spin:3,expand:1.65});
 let inner=new THREE.Mesh(new THREE.TorusGeometry(r*.34,Math.max(.045,r*.012),6,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,depthWrite:false}));
 inner.rotation.x=Math.PI/2;inner.position.set(px,.38,pz);scene.add(inner);effects.push({m:inner,t:.62,spin:-4,expand:2});
 fx(px,pz,c,r);
}
function slashEffect(px,pz,c,angle,r){
 let arc=new THREE.Mesh(new THREE.TorusGeometry(r*.72,Math.max(.12,r*.045),8,32,Math.PI*.78),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));
 arc.rotation.set(Math.PI/2,0,angle-.4);arc.position.set(px,.95,pz);scene.add(arc);effects.push({m:arc,t:.38,expand:1.25});
 let flash=new THREE.Mesh(new THREE.SphereGeometry(.22,8,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95}));
 flash.position.set(px,1.2,pz);scene.add(flash);effects.push({m:flash,t:.2,expand:3});
}
function energyPillar(px,pz,c,height=7){
 let beam=new THREE.Mesh(new THREE.CylinderGeometry(.18,.75,height,12,1,true),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false}));
 beam.position.set(px,height/2,pz);scene.add(beam);effects.push({m:beam,t:.65,expand:1.25});
 let cap=new THREE.Mesh(new THREE.TorusGeometry(.8,.12,7,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9}));
 cap.rotation.x=Math.PI/2;cap.position.set(px,.22,pz);scene.add(cap);effects.push({m:cap,t:.55,expand:2.2,spin:2});
}
function movingOrb(x1,y1,z1,x2,y2,z2,color,r=.42,duration=.48){
 let orb=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.98}));
 orb.position.set(x1,y1,z1);scene.add(orb);
 let glow=new THREE.Mesh(new THREE.SphereGeometry(r*1.8,8,7),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false}));
 glow.position.copy(orb.position);scene.add(glow);
 effects.push({m:orb,t:duration,dx:(x2-x1)/duration,dy:(y2-y1)/duration,dz:(z2-z1)/duration,expand:1.04});
 effects.push({m:glow,t:duration,dx:(x2-x1)/duration,dy:(y2-y1)/duration,dz:(z2-z1)/duration,expand:1.08});
}
function burstColumn(px,pz,color){
 energyPillar(px,pz,color,9);
 for(let k=0;k<5;k++){let a=k*Math.PI*2/5;movingOrb(px+Math.cos(a)*2,.5,pz+Math.sin(a)*2,px,4,pz,color,.3,.42);}
 fx(px,pz,0xffffff,2.4);
}
let audioContext=null;
function playGameSound(type,heroKey='blox',skillIndex=0){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!audioContext)audioContext=new AC();if(audioContext.state==='suspended')audioContext.resume();
  const ctx=audioContext,now=ctx.currentTime;
  const presets={blox:[620,980],adam:[180,420],steve:[260,720],pyra:[330,880]};
  const base=(presets[heroKey]||presets.blox)[Math.min(1,skillIndex===2?1:0)];
  const tones=type==='hit'?[145,95]:type==='attack'?[base,base*1.45]:[base,base*(skillIndex===2?2.1:1.65)];
  tones.forEach((freq,n)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=heroKey==='steve'?'square':type==='hit'?'triangle':'sawtooth';osc.frequency.setValueAtTime(freq,now+n*.035);osc.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.52),now+.16+n*.035);gain.gain.setValueAtTime(.0001,now+n*.035);gain.gain.exponentialRampToValueAtTime(type==='hit'?.12:.075,now+.012+n*.035);gain.gain.exponentialRampToValueAtTime(.0001,now+.2+n*.035);osc.connect(gain);gain.connect(ctx.destination);osc.start(now+n*.035);osc.stop(now+.22+n*.035);});
 }catch(e){/* Audio is optional on unsupported browsers. */}
}
addEventListener('pointerdown',()=>{try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audioContext=audioContext||new AC();if(audioContext.state==='suspended')audioContext.resume();}}catch(e){}},{once:true});
function addChatMessage(name,message){
 const log=$('#chatLog');if(!log)return;const row=document.createElement('div');row.className='chat-line';const who=document.createElement('b');who.textContent=(name||'Người chơi')+': ';const msg=document.createElement('span');msg.textContent=message;row.append(who,msg);log.append(row);while(log.children.length>35)log.firstChild.remove();log.scrollTop=log.scrollHeight;
}
const chatForm=$('#chatForm');if(chatForm)chatForm.addEventListener('submit',e=>{e.preventDefault();const input=$('#chatInput'),message=(input.value||'').trim();if(!message)return;const name=($('#playerName')?.value||'Người chơi').slice(0,18);addChatMessage(name,message);if(channelReady)channel.send({type:'broadcast',event:'chat',payload:{id:myId,name,text:message}});input.value='';input.blur();});
function network(){let sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);channel=sb.channel('hero-clash-'+room,{config:{presence:{key:myId},broadcast:{self:false}}});channelReady=false;channel.on('presence',{event:'sync'},()=>{let all=Object.values(channel.presenceState()).flat().sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0)||String(a.id).localeCompare(String(b.id)));slot=Math.max(0,all.findIndex(p=>p.id===myId));const team=slot%2===0?-1:1;const me=players[myId];if(me){me.team=team;const spawnX=team<0?-55:55;x=spawnX;z=(Math.floor(slot/2)-1)*5;me.x=x;me.z=z;me.model.position.set(x,0,z);$('#playerPortrait').style.borderColor=team<0?'#65caff':'#ff7568';}$('#online').textContent='ONLINE '+all.length+'/'+sizes[mode];});channel.on('broadcast',{event:'state'},({payload:p})=>{if(!p||p.id===myId)return;let a=player(p.id,p.hero,p.team);a.x=p.x;a.z=p.z;a.hp=p.hp??a.hp;a.model.position.set(p.x,0,p.z);});channel.on('broadcast',{event:'fx'},({payload:p})=>{if(p&&p.id!==myId)fx(p.x,p.z,p.color,p.r);});channel.on('broadcast',{event:'skill-hit'},({payload:p})=>{if(!p||!Array.isArray(p.targets)||!p.targets.includes(myId))return;hp=Math.max(0,hp-p.damage);const me=players[myId];if(me)me.hp=hp;$('#healthFill').style.width=hp+'%';playGameSound('hit',p.hero,p.skill);if(hp<=0){hp=100;if(me)me.hp=100;x=-55;z=0;if(me){me.x=x;me.z=z;me.model.position.set(x,0,z);}$('#online').textContent='BẠN ĐÃ HỒI SINH';}});channel.on('broadcast',{event:'structure-hit'},({payload:p})=>{if(!p||p.source===myId)return;const target=structureById(p.id);if(target)target.hp=Math.max(0,target.hp-p.amount);});channel.on('broadcast',{event:'chat'},({payload:p})=>{if(p&&p.id!==myId)addChatMessage(p.name,p.text);});channel.subscribe(async s=>{channelReady=s==='SUBSCRIBED';if(s==='SUBSCRIBED'){await channel.track({id:myId,name:$('#playerName').value,hero,mode,joinedAt:Date.now()});$('#online').textContent='ĐÃ KẾT NỐI';}});}
$('#startBtn').onclick=()=>{$('#menu').classList.add('hidden');$('#game').classList.remove('hidden');started=true;let team=slot%2===0?-1:1;x=team<0?-55:55;z=(Math.floor(slot/2)-1)*5;let p=player(myId,hero,team);p.x=x;p.z=z;p.model.position.set(x,0,z);$('#playerLabel').textContent=heroes.find(h=>h[0]===hero)[1];const portrait=$('#playerPortrait');if(portrait){$('#portraitLetter').textContent=hero==='blox'?'B':hero==='adam'?'A':hero==='steve'?'S':'P';portrait.style.background='radial-gradient(circle at 35% 25%,#fff8,#fff0 32%),linear-gradient(145deg,#'+heroes.find(h=>h[0]===hero)[3].toString(16)+',#142d4c)';}if(aiEnabled&&mode==='1v1'){let bot=player('arena-ai','steve',1);bot.x=55;bot.z=0;bot.hp=100;bot.isAI=true;bot.model.position.set(bot.x,0,bot.z);$('#online').textContent='1 NGƯỜI + 1 AI';}network();};
function enemy(){let best=null,d=13;for(let [id,p] of Object.entries(players)){let n=Math.hypot(p.x-x,p.z-z);if(id!==myId&&p.team!==players[myId]?.team&&n<d){best=p;d=n;}}return best;}
function structureById(id){return [...towers,...structures].find(o=>o.id===id);}
function damageStructure(target,amount){
 if(!target||target.hp<=0)return;
 target.hp=Math.max(0,target.hp-amount);
 if(channelReady&&target.id)channel.send({type:'broadcast',event:'structure-hit',payload:{id:target.id,amount,source:myId}});
}
let basicAttackClock=0;
function attack(){if(basicAttackClock>0)return;playGameSound('attack',hero,0);let range=hero==='adam'?12:hero==='pyra'?10:6.2;basicAttackClock=hero==='adam'?.48:hero==='pyra'?.62:.72;
 let team=players[myId]?.team??-1,targets=[],enemyStructures=[...towers,...structures].filter(o=>o.team!==team&&o.hp>0);
 let nearbyStructure=enemyStructures.filter(o=>Math.hypot(o.x-x,o.z-z)<range+0.01).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
 if(nearbyStructure)targets=[nearbyStructure];else{for(let [id,p] of Object.entries(players)){if(id!==myId&&p.team!==team&&p.hp>0)targets.push(p);}for(let m of minions)if(m.team!==team&&m.hp>0)targets.push(m);for(let m of jungleMonsters)if(m.hp>0)targets.push(m);}
 let target=null,best=range+0.01;for(let t of targets){let d=Math.hypot(t.x-x,t.z-z);if(d<best){best=d;target=t;}}
 if(!target){fx(x+Math.cos(face)*range*.7,z+Math.sin(face)*range*.7,0x8ca3ad,.55);return;}
 let dmg=hero==='adam'?26:hero==='pyra'?23:30;if(target.kind==='core')dmg*=.65;if(towers.includes(target))dmg*=1.35;if(towers.includes(target)||structures.includes(target))damageStructure(target,dmg);else target.hp=Math.max(0,target.hp-dmg);fx(target.x,target.z,hero==='adam'?0xffc27a:0xffe3a1,1.4);if(target.model){target.model.userData.hitFlash=.16;target.model.position.y+=.12;}let me=players[myId];if(me){me.model.rotation.y=-face;playHeroAction(me,'attack');}
 if(target.isAI&&target.hp<=0){target.hp=100;target.x=34;target.z=(Math.random()-.5)*12;target.model.position.set(target.x,0,target.z);}
}
function skill(i){if(cd[i]>0)return;cd[i]=[6,10,32][i];let actor=players[myId];if(actor)playHeroAction(actor,'skill'+i);let h=heroes.find(a=>a[0]===hero),r=[6,8,12][i],c=h[3],px=x+Math.cos(face)*r,pz=z+Math.sin(face)*r;
 if(hero==='blox'&&i===0){x=THREE.MathUtils.clamp(x+Math.cos(face)*5,-46,46);z=THREE.MathUtils.clamp(z+Math.sin(face)*5,-37,37);fx(x,z,0x48caff,4);}
 if(hero==='blox'&&i===1){let shield=new THREE.Mesh(new THREE.BoxGeometry(3.5,4,3.5),new THREE.MeshBasicMaterial({color:0x36d9ff,wireframe:true,transparent:true,opacity:.8}));shield.position.set(x,2,z);scene.add(shield);effects.push({m:shield,t:2});}
 if(hero==='blox'&&i===2){let hammer=cube(2,5,2,0x273d5e,px,4,pz);hammer.rotation.z=.5;effects.push({m:hammer,t:.8});}
 if(hero==='adam'&&i===0){let wall=cube(1,3.5,9,0x9be5ff,px,1.8,pz);wall.rotation.y=face;effects.push({m:wall,t:4});}
 if(hero==='adam'&&i===1){x=THREE.MathUtils.clamp(x+Math.cos(face)*3,-46,46);z=THREE.MathUtils.clamp(z+Math.sin(face)*3,-37,37);for(let n=-2;n<=2;n++)fx(x+Math.cos(face)*3-Math.sin(face)*n,z+Math.sin(face)*3+Math.cos(face)*n,0xffc27a,1.3);}
 if(hero==='adam'&&i===2){for(let n=0;n<9;n++){let a=face+(n-4)*.11;fx(x+Math.cos(a)*8,z+Math.sin(a)*8,0xffbd72,1.2);}}
 if(hero==='steve'&&i===0){for(let n=-1;n<=1;n++){let wall=cube(2,2.7,1.6,0x888e99,x+Math.cos(face)*3-Math.sin(face)*n*2,1.35,z+Math.sin(face)*3+Math.cos(face)*n*2);effects.push({m:wall,t:3});}}
 if(hero==='steve'&&i===1){let shield=cube(2.8,3.5,.5,0x77a6c9,px,1.8,pz);shield.rotation.y=face;effects.push({m:shield,t:1.2});}
 if(hero==='steve'&&i===2){for(let n=0;n<3;n++){let t=cube(1.5,1.5,1.5,0x3b3030,px+Math.cos(face)*n*2,6-n,pz+Math.sin(face)*n*2);effects.push({m:t,t:1.5});}fx(px,pz,0x9deaff,12);}
 if(hero==='pyra'){for(let n=0;n<12;n++){let a=n*Math.PI/6;fx(px+Math.cos(a)*r*.5,pz+Math.sin(a)*r*.5,0xff8b47,1.2);}}
 if(hero==='blox'){
  slashEffect(px,pz,0x63ddff,face,r);
  movingOrb(x,2,z,px,2.1,pz,0x9cf5ff,.55,.32);
 }else if(hero==='adam'){
  for(let n=0;n<5;n++){let a=face+(n-2)*.075;movingOrb(x,1.9,z,x+Math.cos(a)*10,1.9,z+Math.sin(a)*10,0xffc47c,.22,.34);}
  fx(px,pz,0xffe0a8,2);
 }else if(hero==='steve'){
  burstColumn(px,pz,0x75d8ff);
  for(let n=0;n<4;n++){let a=n*Math.PI/2;let bx=px+Math.cos(a)*3,bz=pz+Math.sin(a)*3;let block=cube(1.25,1.25,1.25,0x64b8d5,bx,.7,bz);effects.push({m:block,t:.7,expand:1.15});}
 }else{
  burstColumn(px,pz,0xff874b);
  for(let n=0;n<7;n++){let a=n*Math.PI*2/7;movingOrb(px+Math.cos(a)*7,7,pz+Math.sin(a)*7,px+Math.cos(a),.5,pz+Math.sin(a),0xffd16a,.28,.55);}
  slashEffect(px,pz,0xffd16a,face,r*.8);
 }
 skillAura(px,pz,c,r);playGameSound('skill',hero,i);let skillRange=[9,11,15][i],team=players[myId]?.team??-1,dmg=i===2?95:48;
 const hitIds=[];for(const [id,p] of Object.entries(players)){if(id!==myId&&p.team!==team&&p.hp>0&&Math.hypot(p.x-px,p.z-pz)<=skillRange){p.hp=Math.max(0,p.hp-dmg);hitIds.push(id);}}
 for(const m of minions)if(m.team!==team&&m.hp>0&&Math.hypot(m.x-px,m.z-pz)<=skillRange)m.hp=Math.max(0,m.hp-dmg*1.15);
 for(const t of towers)if(t.team!==team&&t.hp>0&&Math.hypot(t.x-px,t.z-pz)<=skillRange)damageStructure(t,dmg*.4);
 for(const s of structures)if(s.team!==team&&s.hp>0&&Math.hypot(s.x-px,s.z-pz)<=skillRange)damageStructure(s,dmg*.55);
 for(const m of jungleMonsters)if(m.hp>0&&Math.hypot(m.x-px,m.z-pz)<=skillRange)m.hp=Math.max(0,m.hp-dmg);
 if(channelReady){channel.send({type:'broadcast',event:'fx',payload:{id:myId,x:px,z:pz,color:c,r}});if(hitIds.length)channel.send({type:'broadcast',event:'skill-hit',payload:{source:myId,targets:hitIds,damage:dmg,skill:i,hero}});}}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space'){e.preventDefault();attack();}if(e.code==='KeyQ')skill(0);if(e.code==='KeyE')skill(1);if(e.code==='KeyR')skill(2);});addEventListener('keyup',e=>keys[e.code]=false);
$('#attackBtn').onclick=attack;['Q','E','R'].forEach((v,i)=>$('#skill'+v).onclick=()=>skill(i));
const stick=$('#mobileStick'),knob=$('#stickKnob');let stickPointer=null;
if(stick&&knob){
 const resetStick=()=>{keys.KeyW=keys.KeyA=keys.KeyS=keys.KeyD=false;knob.style.transform='translate(0px,0px)';stickPointer=null;};
 stick.addEventListener('pointerdown',e=>{stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
 stick.addEventListener('pointermove',e=>{if(stickPointer===e.pointerId)moveStick(e);});
 stick.addEventListener('pointerup',e=>{if(stickPointer===e.pointerId)resetStick();});
 stick.addEventListener('pointercancel',resetStick);
 function moveStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,lim=34,d=Math.hypot(dx,dy)||1;if(d>lim){dx=dx/d*lim;dy=dy/d*lim;}knob.style.transform='translate('+dx+'px,'+dy+'px)';keys.KeyD=dx>10;keys.KeyA=dx< -10;keys.KeyS=dy>10;keys.KeyW=dy< -10;}
}

for(const m of jungleMonsters)m.healthBar=addHealthBar(m.model,m.kind==='boss'?2.8:2.1,3.25);
const mini=$('#miniMap'),miniCtx=mini?.getContext('2d');let miniClock=0;
function drawMinimap(now){
 if(!miniCtx||now-miniClock<100)return;miniClock=now;
 const c=miniCtx,w=mini.width,h=mini.height;c.clearRect(0,0,w,h);
 c.fillStyle='#1b382c';c.fillRect(0,0,w,h);
 const px=v=>(v+70)/140*w, py=v=>(v+55)/110*h;
 c.strokeStyle='#b8aa7a';c.lineWidth=8;
 for(const zz of laneZ){c.beginPath();c.moveTo(px(-64),py(zz));c.lineTo(px(64),py(zz));c.stroke();}
 c.strokeStyle='#397f91';c.lineWidth=7;c.beginPath();
 for(let k=0;k<=40;k++){const zz=-50+k*2.5,xx=Math.sin((k/40*16)*.62)*10;if(k===0)c.moveTo(px(xx),py(zz));else c.lineTo(px(xx),py(zz));}c.stroke();
 c.fillStyle='#4f7350';for(let side of [-1,1])for(let j=0;j<19;j++){const xx=side*(12+(j%4)*8),zz=-42+Math.floor(j/4)*18+(j%2)*4;c.beginPath();c.arc(px(xx),py(zz),2.2,0,Math.PI*2);c.fill();}
 for(const t of towers){c.fillStyle=t.team<0?'#69caff':'#ff827a';c.fillRect(px(t.x)-2.5,py(t.z)-2.5,5,5);}
 for(const m of minions){if(m.hp<=0)continue;c.fillStyle=m.team<0?'#a7dfff':'#ffc0b8';c.beginPath();c.arc(px(m.x),py(m.z),1.7,0,Math.PI*2);c.fill();}
 for(const j of jungleMonsters){c.fillStyle='#e5bd63';c.beginPath();c.arc(px(j.x),py(j.z),2.5,0,Math.PI*2);c.fill();}
 for(const p of Object.values(players)){if(p.hp<=0)continue;c.fillStyle=p.team<0?'#42c9ff':'#ff665e';c.beginPath();c.arc(px(p.x),py(p.z),3.2,0,Math.PI*2);c.fill();}
 c.fillStyle='#70d7ff';c.beginPath();c.arc(px(x),py(z),4.2,0,Math.PI*2);c.fill();c.strokeStyle='#fff';c.lineWidth=1;c.stroke();
 c.fillStyle='#78b9ff';c.fillRect(px(-65)-5,py(0)-5,10,10);c.fillStyle='#ff8178';c.fillRect(px(65)-5,py(0)-5,10,10);
}
let prev=performance.now();function loop(now){requestAnimationFrame(loop);let dt=Math.min(.04,(now-prev)/1000);prev=now;if(started){drawMinimap(now);basicAttackClock=Math.max(0,basicAttackClock-dt);updateMinions(dt);updateTowers(dt);animateWorld(dt,now);animateFighters(now,dt);let bot=players['arena-ai'];if(bot&&bot.hp>0){let bx=x-bot.x,bz=z-bot.z,bd=Math.hypot(bx,bz)||1;if(bd>2.4){bot.x+=bx/bd*5.5*dt;bot.z+=bz/bd*5.5*dt;}bot.model.position.set(bot.x,0,bot.z);bot.model.rotation.y=Math.atan2(bz,bx);aiClock-=dt;if(bd<3&&aiClock<=0){hp=Math.max(0,hp-7);aiClock=1.25;fx(x,z,0xff625a,1.6);if(hp<=0){hp=100;x=-55;z=0;$('#online').textContent='BẠN ĐÃ HỒI SINH';}}}cd=cd.map(v=>Math.max(0,v-dt));['Q','E','R'].forEach((v,i)=>$('#cd'+v).textContent=cd[i]>.1?cd[i].toFixed(1):v);let dx=(keys.KeyD?1:0)-(keys.KeyA?1:0),dz=(keys.KeyS?1:0)-(keys.KeyW?1:0),l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;if(dx||dz){face=Math.atan2(dz,dx);x=THREE.MathUtils.clamp(x+dx*13*dt,-64,64);z=THREE.MathUtils.clamp(z+dz*13*dt,-50,50);}let me=players[myId];if(me){me.x=x;me.z=z;me.model.position.set(x,Math.abs(Math.sin(now*.009))*.07, z);me.model.rotation.y=-face;for(let j=0;j<me.model.children.length;j++){let part=me.model.children[j];if(!part.userData.animBaseY){part.userData.animBaseY=part.position.y;part.userData.animBaseZ=part.position.z;part.userData.animPhase=j*.7;}let moving=!!(dx||dz);if(part.userData.animBaseY<1.2){part.position.y=part.userData.animBaseY+(moving?Math.sin(now*.014+part.userData.animPhase)*.12:0);}if(part.userData.animBaseY>1.3&&part.userData.animBaseY<2.2){part.rotation.z=moving?Math.sin(now*.014+part.userData.animPhase)*.12:Math.sin(now*.002+part.userData.animPhase)*.025;}}}camera.position.x=THREE.MathUtils.damp(camera.position.x,x,1,dt);camera.position.z=THREE.MathUtils.damp(camera.position.z,z+55,1,dt);camera.lookAt(x,0,z);for(let e of effects){e.t-=dt;e.m.scale.multiplyScalar(1+dt*(e.expand|| (e.spin?2.8:2.1)));if(e.spin)e.m.rotation.y+=e.spin*dt;if(e.dx!==undefined){e.m.position.x+=e.dx*dt;e.m.position.z+=e.dz*dt;e.m.position.y+=(e.dy??1.8)*dt;}e.m.material.opacity=Math.max(0,e.t);}effects=effects.filter(e=>{if(e.t<=0){scene.remove(e.m);return false;}return true;});if(channel&&channelReady&&now-last>150){last=now;channel.send({type:'broadcast',event:'state',payload:{id:myId,hero,team:me?.team??-1,x,z,hp}});}$('#healthFill').style.width=hp+'%';}renderer.render(scene,camera);}requestAnimationFrame(loop);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);const aspect=innerWidth/innerHeight,viewH=86;camera.top=viewH/2;camera.bottom=-viewH/2;camera.left=-viewH*aspect/2;camera.right=viewH*aspect/2;camera.updateProjectionMatrix();});
