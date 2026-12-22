
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { PointerLockControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/PointerLockControls.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { createDisasterSystem } from './disasters.js';
import { createWeatherSystem } from './weather.js';
import { createAmbientAudioSystem } from './audio.js?v=20261221-audio-procedural1';
import { createNaturalStructureGenerator } from './structures.js';

const SUPABASE_URL="https://wimlevyfzekncfanvyry.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_ImF4RDIz7bDL8UD9rkJ1PQ_8avzSfaH";
const ONLINE_ROOM='voxelcraft-main-world';
const onlineId=crypto.randomUUID();
let onlineClient=null,onlineChannel=null,onlineConnected=false,onlineLastMove=0;
const remotePlayers=new Map();
const onlineWorldEdits=new Map();
const $ = s => document.querySelector(s);
const ui = {
 overlay:$('#overlay'), start:$('#start'), mode:$('#mode'), help:$('#help'), hud:$('#hud'),
 hotbar:$('#hotbar'), crosshair:$('#crosshair'), target:$('#target'), health:$('#health'),
 hunger:$('#hunger'), coords:$('#coords'), toast:$('#toast'), inventory:$('#inventory'),
 invGrid:$('#invGrid'), invClose:$('#invClose'), craft:$('#craft'), craftList:$('#craftList'),
 modeLabel:$('#modeLabel'), pause:$('#pause'), resume:$('#resume'), save:$('#save'), load:$('#load'),
 audioToggle:$('#audioToggle'), audioVolume:$('#audioVolume'),
};
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91c9f5);
scene.fog = new THREE.Fog(0x91c9f5, 35, 105);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .1, 180);
camera.position.set(0, 10, 8);
scene.add(camera); // Camera-attached arms and held item models render in first person.
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
const graphicsScale = Math.min(devicePixelRatio, 1.15);
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(graphicsScale);
renderer.shadowMap.enabled = true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
renderer.info.autoReset = true;
document.body.prepend(renderer.domElement);
const controls = new PointerLockControls(camera, renderer.domElement);
const hemi = new THREE.HemisphereLight(0xc9e8ff,0x59412b,1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffedc7,2.2); sun.position.set(-35,55,-55); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-34; sun.shadow.camera.right=34; sun.shadow.camera.top=34; sun.shadow.camera.bottom=-34;
sun.shadow.camera.near=1; sun.shadow.camera.far=260; sun.shadow.bias=-0.00012; sun.shadow.normalBias=0.025; sun.shadow.radius=2; sun.shadow.camera.updateProjectionMatrix();
sun.target.position.set(0,0,0); scene.add(sun,sun.target);
// A visible sun disc and soft halo: the directional light alone cannot be seen in the sky.
const sunCanvas=document.createElement('canvas');sunCanvas.width=sunCanvas.height=128;
const sunCtx=sunCanvas.getContext('2d'),sunGradient=sunCtx.createRadialGradient(64,64,8,64,64,64);
sunGradient.addColorStop(0,'rgba(255,255,235,1)');sunGradient.addColorStop(.22,'rgba(255,235,170,.98)');
sunGradient.addColorStop(.48,'rgba(255,205,110,.42)');sunGradient.addColorStop(1,'rgba(255,190,90,0)');
sunCtx.fillStyle=sunGradient;sunCtx.fillRect(0,0,128,128);
const sunTexture=new THREE.CanvasTexture(sunCanvas);
const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:sunTexture,color:0xffffff,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false}));
sunGlow.scale.set(18,18,1);sunGlow.renderOrder=5;scene.add(sunGlow);
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(2.15,20,16),new THREE.MeshBasicMaterial({color:0xfff0b5,toneMapped:false,depthTest:false,depthWrite:false,fog:false}));
scene.add(sunDisc);
// Moon: a softly glowing, world-space celestial body opposite the sun.
const moonCanvas=document.createElement('canvas');moonCanvas.width=moonCanvas.height=64;
const moonCtx=moonCanvas.getContext('2d');moonCtx.fillStyle='#e5eaf4';moonCtx.fillRect(0,0,64,64);
for(const [x,y,r,c] of [[17,18,7,'#c4ccda'],[43,15,5,'#b9c4d5'],[34,39,9,'#cbd3e0'],[12,46,4,'#c0c9d8'],[49,48,3,'#b5c0d0']]){moonCtx.fillStyle=c;moonCtx.beginPath();moonCtx.arc(x,y,r,0,Math.PI*2);moonCtx.fill();}
const moonTexture=new THREE.CanvasTexture(moonCanvas);moonTexture.colorSpace=THREE.SRGBColorSpace;
const moonGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:sunTexture,color:0x9fcaff,transparent:true,opacity:.9,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false}));
moonGlow.scale.set(26,26,1);moonGlow.renderOrder=4;scene.add(moonGlow);
const moonDisc=new THREE.Mesh(new THREE.SphereGeometry(3.0,24,18),new THREE.MeshBasicMaterial({map:moonTexture,color:0xffffff,toneMapped:false,depthTest:false,depthWrite:false,fog:false}));
scene.add(moonDisc);
// A fixed star sphere: stars do not rotate with the camera and fade in at night.
const starPositions=[];
let starSeed=91731;
const starRand=()=>{starSeed=(starSeed*1664525+1013904223)>>>0;return starSeed/4294967296;};
for(let i=0;i<900;i++){
 const elevation=.06+starRand()*1.35,azimuth=(starRand()-.5)*2.45;
 const ring=Math.cos(elevation);
 starPositions.push(Math.sin(azimuth)*ring*210,Math.sin(elevation)*210,-Math.cos(azimuth)*ring*210);
}
const starGeometry=new THREE.BufferGeometry();
starGeometry.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));
const starMaterial=new THREE.PointsMaterial({color:0xeaf3ff,size:1.35,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,depthTest:false,fog:false});
const starField=new THREE.Points(starGeometry,starMaterial);starField.frustumCulled=false;scene.add(starField);
const fireCanvas=document.createElement('canvas');fireCanvas.width=16;fireCanvas.height=64;
const fireCtx=fireCanvas.getContext('2d');
function drawFireFrame(frame){
 fireCtx.clearRect(0,frame*16,16,16);const y=frame*16;
 fireCtx.fillStyle=frame%2?'#ff4a12':'#ff6817';fireCtx.beginPath();fireCtx.moveTo(2,y+15);fireCtx.quadraticCurveTo(0,y+7,5,y+2);fireCtx.quadraticCurveTo(5,y+8,8,y);fireCtx.quadraticCurveTo(9,y+7,13,y+3);fireCtx.quadraticCurveTo(17,y+10,13,y+15);fireCtx.closePath();fireCtx.fill();
 fireCtx.fillStyle='#ffd34b';fireCtx.beginPath();fireCtx.moveTo(5,y+15);fireCtx.quadraticCurveTo(4,y+9,8,y+6);fireCtx.quadraticCurveTo(9,y+10,11,y+8);fireCtx.quadraticCurveTo(13,y+13,10,y+15);fireCtx.closePath();fireCtx.fill();
}
for(let frame=0;frame<4;frame++)drawFireFrame(frame);
const fireTexture=new THREE.CanvasTexture(fireCanvas);fireTexture.colorSpace=THREE.SRGBColorSpace;fireTexture.magFilter=THREE.NearestFilter;fireTexture.minFilter=THREE.NearestFilter;fireTexture.repeat.set(1,.25);
const fireMaterial=new THREE.SpriteMaterial({map:fireTexture,transparent:true,depthWrite:false,depthTest:true,alphaTest:.08});
const fireSprites=[];
const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=8;
const leafCtx=leafCanvas.getContext('2d');leafCtx.fillStyle='#397b2b';leafCtx.fillRect(1,1,6,6);leafCtx.fillStyle='#69a83c';leafCtx.fillRect(2,1,4,4);leafCtx.fillStyle='#a1c65a';leafCtx.fillRect(3,2,1,3);
const leafTexture=new THREE.CanvasTexture(leafCanvas);leafTexture.colorSpace=THREE.SRGBColorSpace;leafTexture.magFilter=THREE.NearestFilter;leafTexture.minFilter=THREE.NearestFilter;
const leafMaterial=new THREE.SpriteMaterial({map:leafTexture,transparent:true,depthWrite:false,alphaTest:.1});
const leafParticles=[];let leafSpawnClock=0,fireFrameClock=0;
function rebuildEffectSprites(){
 for(const sprite of fireSprites){scene.remove(sprite);sprite.material=fireMaterial;}
 fireSprites.length=0;
 for(const key of fireKeys){const [x,y,z]=key.split(',').map(Number);if(Math.abs(x-camera.position.x)>30||Math.abs(z-camera.position.z)>30)continue;
  const sprite=new THREE.Sprite(fireMaterial);sprite.position.set(x+.5,y+.55,z+.5);sprite.scale.set(.72,1.12,1);sprite.renderOrder=3;scene.add(sprite);fireSprites.push(sprite);
 }
}
function updateWorldEffects(dt){
 fireFrameClock+=dt;
 if(fireFrameClock>.11){fireFrameClock=0;const frame=Math.floor(clock.elapsedTime*9)%4;fireTexture.offset.y=frame*.25;fireTexture.needsUpdate=true;}
 leafSpawnClock+=dt;
 if(leafSpawnClock>.16&&leafParticles.length<36){
  leafSpawnClock=0;let checked=0;
  for(const key of blocks.keys()){
   if(checked++>900||leafParticles.length>=36)break;
   const type=blocks.get(key);if(!['leaves','spruce_leaves','birch_leaves','jungle_leaves','acacia_leaves','dark_oak_leaves'].includes(type))continue;
   const [x,y,z]=key.split(',').map(Number);if(Math.abs(x-camera.position.x)>18||Math.abs(z-camera.position.z)>18)continue;
   if(Math.random()>.018||get(x,y-1,z))continue;
   const sprite=new THREE.Sprite(leafMaterial);sprite.position.set(x+.25+Math.random()*.5,y-.15,z+.25+Math.random()*.5);const scale=.13+Math.random()*.13;sprite.scale.set(scale,scale,1);sprite.userData={vx:(Math.random()-.5)*.45,vy:-.35-Math.random()*.35,vz:(Math.random()-.5)*.45,life:2.5+Math.random()*2,spin:Math.random()*6};scene.add(sprite);leafParticles.push(sprite);
  }
 }
 for(let i=leafParticles.length-1;i>=0;i--){const p=leafParticles[i],d=p.userData;d.life-=dt;d.vy-=.45*dt;p.position.x+=d.vx*dt;p.position.y+=d.vy*dt;p.position.z+=d.vz*dt;p.material.rotation=Math.sin(clock.elapsedTime*2+d.spin)*.7;if(d.life<=0||p.position.y<0||p.position.distanceTo(camera.position)>27){scene.remove(p);leafParticles.splice(i,1);}}
}
const world = new THREE.Group(); scene.add(world);
const raycaster = new THREE.Raycaster(); raycaster.far=6.5;
const clock = new THREE.Clock();
const SIZE=64, HALF=SIZE/2, MINY=-48, MAXY=64;
let mode='survival', selected=0, currentHit=null, health=20, hunger=20, gameStarted=false, paused=false, invOpen=false, activeVerticalBand=0;
let velocityY=0, onGround=false, dayTime=.23, lastAttack=0, lastHunger=0;
 const boatState={active:false,mesh:null,speed:0,type:'oak'};let boatMenuOpen=false,boatFoamGroup=null;
let isTouchDevice=('ontouchstart' in window)||navigator.maxTouchPoints>0, activeChunk='0,0', chunkRenderRadius=1, fluidClock=0, fireClock=0, fluidLevel=new Map(), tntTimers=new Map(), fireTimers=new Map(), furnaceJobs=new Map(), fluidCanvases={}, texturesReady=false, chunkBlocks=new Map(), fluidKeys=new Set(), fireKeys=new Set();
const NETHER_OFFSET=100000,END_OFFSET=200000;let dimension='overworld',returnPortal=null,portalGroup=null,portalFrame=null,portalCooldown=false,portalCharge=0,portalNotice=0,villageChunks=new Set();
const equipment={helmet:null,chestplate:null,leggings:null,boots:null};const durability={};let cursorStack=null,inventoryViewQuaternion=null,inventoryViewPosition=null;const droppedItems=[];let lastSpikeDamage=0,endEyeFrames=new Set(),endPortalActive=false,endPortalPos=null,endReturnPosition=null,endPortalVisual=null,endCrystals=[],dragonFireballs=[],endDragon=null,endDragonDefeated=false,endDragonAttackClock=0,endDragonSwoop=0,endDragonBumpCooldown=0;const itemSlots={iron_helmet:'helmet',diamond_helmet:'helmet',iron_chestplate:'chestplate',diamond_chestplate:'chestplate',iron_leggings:'leggings',diamond_leggings:'leggings',iron_boots:'boots',diamond_boots:'boots'};const weaponDamage={wooden_sword:4,stone_sword:5,iron_sword:7,diamond_sword:9,wooden_axe:5,stone_axe:6,iron_axe:8,diamond_axe:10};const toolDurability={wooden_sword:60,stone_sword:132,iron_sword:251,diamond_sword:1562,wooden_pickaxe:60,stone_pickaxe:132,iron_pickaxe:251,diamond_pickaxe:1562,wooden_axe:60,stone_axe:132,iron_axe:251,diamond_axe:1562,wooden_shovel:60,stone_shovel:132,iron_shovel:251,diamond_shovel:1562};
const keys={};
const blockDefs = {
 grass:{name:'Cỏ',color:0x75b94b,texture:'grass'}, dirt:{name:'Đất',color:0x9b6846,texture:'dirt'}, stone:{name:'Đá',color:0x999999,texture:'stone'},
 sand:{name:'Cát',color:0xd9c27b}, sandstone:{name:'Đá sa thạch',color:0xd7bd78}, gravel:{name:'Sỏi',color:0x89877e}, clay:{name:'Đất sét',color:0xa5a5a0},
 wood:{name:'Gỗ sồi',color:0x8c6037}, leaves:{name:'Lá cây',color:0x4b9b39,transparent:true}, planks:{name:'Ván gỗ',color:0xb88750},
 cobble:{name:'Đá cuội',color:0x777777}, mossy_cobble:{name:'Đá cuội rêu',color:0x647b58}, stone_bricks:{name:'Gạch đá',color:0x858585},
 bricks:{name:'Gạch nung',color:0xa6533e}, obsidian:{name:'Hắc diện thạch',color:0x29213e}, snow:{name:'Tuyết',color:0xeaf4f8}, ice:{name:'Băng',color:0x9bd9ec,transparent:true}, bedrock:{name:'Đá nền',color:0x333333},
 coal:{name:'Quặng than',color:0x454545}, iron:{name:'Quặng sắt',color:0xb6a18d}, gold:{name:'Quặng vàng',color:0xe2b83e}, diamond:{name:'Quặng kim cương',color:0x47d6d2},
 redstone_ore:{name:'Quặng Redstone',color:0x8f3834}, lapis_ore:{name:'Quặng Lapis',color:0x315db4}, emerald_ore:{name:'Quặng Emerald',color:0x32a96b}, redstone_dust:{name:'Bụi Redstone',color:0xd12d28}, lapis_lazuli:{name:'Lapis Lazuli',color:0x315db4}, emerald:{name:'Ngọc lục bảo',color:0x32c879}, slime:{name:'Bóng nhầy',color:0x77bd58,transparent:true},
 iron_block:{name:'Khối sắt',color:0xc4c9cc}, gold_block:{name:'Khối vàng',color:0xf4cf35}, diamond_block:{name:'Khối kim cương',color:0x65e7dc}, lapis_block:{name:'Khối Lapis',color:0x294caa}, emerald_block:{name:'Khối Emerald',color:0x36bd72},
 glass:{name:'Kính',color:0x9edee8,transparent:true}, wool_white:{name:'Len trắng',color:0xe8e5dc}, wool_red:{name:'Len đỏ',color:0xb83232}, wool_blue:{name:'Len xanh dương',color:0x3659b8}, wool_green:{name:'Len xanh lá',color:0x4a873c}, wool_yellow:{name:'Len vàng',color:0xe4c83e}, wool_purple:{name:'Len tím',color:0x7842a8}, wool_black:{name:'Len đen',color:0x292929},
 bookshelf:{name:'Giá sách',color:0x8b5b32}, farmland:{name:'Đất nông trại',color:0x765039}, pumpkin:{name:'Bí ngô',color:0xd97920}, jack_o_lantern:{name:'Đèn bí ngô',color:0xf28b22},
 crafting_table:{name:'Bàn chế tạo',color:0x9b6338}, furnace:{name:'Lò nung',color:0x666666}, chest:{name:'Rương',color:0x9b6a2e}, jukebox:{name:'Máy phát nhạc',color:0x68462d}, tnt:{name:'TNT',color:0xc93b32},
 dispenser:{name:'Máy bắn',color:0x777777}, note_block:{name:'Khối âm thanh',color:0x79503b}, glowstone:{name:'Đá phát sáng',color:0xe8bd54}, netherrack:{name:'Netherrack',color:0x713b36}, soul_sand:{name:'Cát linh hồn',color:0x594337},
 torch:{name:'Đuốc',color:0xffb347}, redstone_torch:{name:'Đuốc Redstone',color:0x9d342c}, redstone_wire:{name:'Dây Redstone',color:0xb92d28}, repeater:{name:'Bộ lặp Redstone',color:0x9d9180}, lever:{name:'Cần gạt',color:0x817b72},
 pressure_plate:{name:'Bàn đạp',color:0xa18a6b}, button:{name:'Nút bấm',color:0xaaa69d}, door:{name:'Cửa gỗ',color:0x96643a}, trapdoor:{name:'Cửa sập',color:0x80532f},
 rail:{name:'Đường ray',color:0x887b62}, powered_rail:{name:'Đường ray điện',color:0xb99c49}, ladder:{name:'Thang',color:0x9c7847}, sign:{name:'Biển báo',color:0x9a6c3e}, fence:{name:'Hàng rào',color:0x9c7046},
 stairs:{name:'Cầu thang',color:0xa77d50}, slab:{name:'Phiến đá',color:0x999999}, bed:{name:'Giường',color:0xb23b3b}, cake:{name:'Bánh kem',color:0xe8d4bd}, web:{name:'Mạng nhện',color:0xdedbd2,transparent:true},
 water:{name:'Nước',color:0x287dbb,transparent:true}, lava:{name:'Dung nham',color:0xf05a16}, magma:{name:'Khối magma',color:0xd64a24}, quartz_ore:{name:'Quặng thạch anh Nether',color:0xe6ddd2}, piston:{name:'Piston',color:0x9a8a69}, sticky_piston:{name:'Piston dính',color:0x64965a},
 oak_log:{name:'Thân gỗ sồi',color:0x76502f}, spruce_log:{name:'Thân vân sam',color:0x493426}, birch_log:{name:'Thân bạch dương',color:0xd8cf9c}, jungle_log:{name:'Thân gỗ rừng',color:0x765034}, acacia_log:{name:'Thân keo',color:0x6c4530}, dark_oak_log:{name:'Thân sồi đen',color:0x38271c},
 spruce_planks:{name:'Ván vân sam',color:0x765438}, birch_planks:{name:'Ván bạch dương',color:0xd9c58b}, jungle_planks:{name:'Ván gỗ rừng',color:0xa8754b}, acacia_planks:{name:'Ván keo',color:0xb85b32}, dark_oak_planks:{name:'Ván sồi đen',color:0x49301f},
 spruce_leaves:{name:'Lá vân sam',color:0x315b35,transparent:true}, birch_leaves:{name:'Lá bạch dương',color:0x6c9c42,transparent:true}, jungle_leaves:{name:'Lá rừng rậm',color:0x28733c,transparent:true}, acacia_leaves:{name:'Lá keo',color:0x6b8b3b,transparent:true}, dark_oak_leaves:{name:'Lá sồi đen',color:0x345b2d,transparent:true}, cherry_log:{name:'Thân anh đào',color:0x81545b}, cherry_leaves:{name:'Lá anh đào',color:0xe99dbb,transparent:true}, mud:{name:'Bùn',color:0x554b3c},
 wool_orange:{name:'Len cam',color:0xe58b2c}, wool_magenta:{name:'Len hồng tím',color:0xb34b9b}, wool_light_blue:{name:'Len xanh nhạt',color:0x69a9d5}, wool_lime:{name:'Len xanh nõn',color:0x8cbd35}, wool_gray:{name:'Len xám',color:0x55585b}, wool_light_gray:{name:'Len xám nhạt',color:0xa5a5a0}, wool_cyan:{name:'Len cyan',color:0x258b91}, wool_brown:{name:'Len nâu',color:0x765037},
 concrete_white:{name:'Bê tông trắng',color:0xe1e1dc}, concrete_red:{name:'Bê tông đỏ',color:0x9e2928}, concrete_blue:{name:'Bê tông xanh',color:0x354b9b}, terracotta:{name:'Đất nung',color:0x985f49}, hardened_clay:{name:'Đất sét cứng',color:0x9c7760},
 sponge:{name:'Bọt biển',color:0xd6c94d}, wet_sponge:{name:'Bọt biển ướt',color:0xb6a83c}, end_stone:{name:'Đá End',color:0xd9d6a0}, end_portal_frame:{name:'Khung cổng End',color:0x777c69}, end_portal:{name:'Cổng End',color:0x111126,transparent:true}, chest:{name:'Rương',color:0x9a642f}, dragon_egg:{name:'Trứng rồng',color:0x211b35}, purpur:{name:'Purpur',color:0xa77ca9}, prismarine:{name:'Prismarine',color:0x5a9c8c}, sea_lantern:{name:'Đèn biển',color:0xb6e5d6}, quartz_ore:{name:'Quặng thạch anh Nether',color:0xe8dfd3}, quartz_block:{name:'Khối thạch anh',color:0xe9e5dc}, nether_bricks:{name:'Gạch Nether',color:0x351b22},
 tall_grass:{name:'Cỏ cao',color:0x5e9b35,transparent:true}, dead_bush:{name:'Bụi cây khô',color:0x8b6339,transparent:true}, sugar_cane:{name:'Mía',color:0x77a944,transparent:true}, cactus:{name:'Xương rồng',color:0x287c3a}, red_flower:{name:'Hoa đỏ',color:0xc83c32,transparent:true}, yellow_flower:{name:'Hoa vàng',color:0xe7d23d,transparent:true}, brown_mushroom:{name:'Nấm nâu',color:0x95613d,transparent:true}, red_mushroom:{name:'Nấm đỏ',color:0xb93632,transparent:true}, wheat:{name:'Lúa mì',color:0xc5a33c,transparent:true}, melon:{name:'Dưa hấu',color:0x4d9843}, melon_slice:{name:'Miếng dưa hấu',color:0xd94e57},
 apple:{name:'Táo',color:0xd94335}, raw_meat:{name:'Thịt sống',color:0xd87575}, rotten_flesh:{name:'Thịt thối',color:0x72513f}, fire:{name:'Lửa',color:0xff7925,transparent:true}, flint_steel:{name:'Bật lửa',color:0xb8b8b8}, flint:{name:'Đá lửa',color:0x77736c}, iron_ingot:{name:'Thỏi sắt',color:0xc9c9c5}, gold_ingot:{name:'Thỏi vàng',color:0xf0c43c},
 moss_block:{name:'Khối rêu',color:0x527b3d}, packed_ice:{name:'Băng nén',color:0x8ed7ef}, ice_spike:{name:'Gai băng',color:0xb7edff}, dripstone:{name:'Đá nhỏ giọt',color:0x936d54}, cave_mushroom:{name:'Nấm hang',color:0x9a4b82,transparent:true},
 stick:{name:'Que gỗ',color:0x9a7045}, bow:{name:'Cung',color:0x8b6038}, arrow:{name:'Mũi tên',color:0x8b8b8b}, spawn_egg_zombie:{name:'Trứng Zombie',color:0x4e9b55}, spawn_egg_skeleton:{name:'Trứng Skeleton',color:0xd8d5c9}, spawn_egg_creeper:{name:'Trứng Creeper',color:0x4eaa48}, spawn_egg_spider:{name:'Trứng Nhện',color:0x292a2c}, spawn_egg_cow:{name:'Trứng Bò',color:0x4a3325}, spawn_egg_pig:{name:'Trứng Heo',color:0xe99b9d}, spawn_egg_sheep:{name:'Trứng Cừu',color:0xe9e4d7}, spawn_egg_chicken:{name:'Trứng Gà',color:0xf2eee2}, ender_eye:{name:'Mắt Ender',color:0x54b66d}, ender_pearl:{name:'Ngọc Ender',color:0x35b77a}, blaze_powder:{name:'Bột quỷ lửa',color:0xe7a12c}, wooden_sword:{name:'Kiếm gỗ',color:0xb88750}, stone_sword:{name:'Kiếm đá',color:0x999999}, iron_sword:{name:'Kiếm sắt',color:0xc9c9c5}, diamond_sword:{name:'Kiếm kim cương',color:0x47d6d2}, wooden_pickaxe:{name:'Cuốc chim gỗ',color:0xb88750}, stone_pickaxe:{name:'Cuốc chim đá',color:0x999999}, iron_pickaxe:{name:'Cuốc chim sắt',color:0xc9c9c5}, diamond_pickaxe:{name:'Cuốc chim kim cương',color:0x47d6d2}, wooden_axe:{name:'Rìu gỗ',color:0xb88750}, stone_axe:{name:'Rìu đá',color:0x999999}, iron_axe:{name:'Rìu sắt',color:0xc9c9c5}, diamond_axe:{name:'Rìu kim cương',color:0x47d6d2}, wooden_shovel:{name:'Xẻng gỗ',color:0xb88750}, stone_shovel:{name:'Xẻng đá',color:0x999999}, iron_shovel:{name:'Xẻng sắt',color:0xc9c9c5}, diamond_shovel:{name:'Xẻng kim cương',color:0x47d6d2}, iron_helmet:{name:'Mũ sắt',color:0xc9c9c5}, diamond_helmet:{name:'Mũ kim cương',color:0x47d6d2}, iron_chestplate:{name:'Áo giáp sắt',color:0xc9c9c5}, diamond_chestplate:{name:'Áo giáp kim cương',color:0x47d6d2}, iron_leggings:{name:'Quần giáp sắt',color:0xc9c9c5}, diamond_leggings:{name:'Quần kim cương',color:0x47d6d2}, iron_boots:{name:'Ủng sắt',color:0xc9c9c5}, diamond_boots:{name:'Ủng kim cương',color:0x47d6d2}
};
const blockKeys=Object.keys(blockDefs);
const inventory=Object.fromEntries(blockKeys.map(t=>[t,0]));
Object.assign(inventory,{arrow:16,grass:32,dirt:32,stone:24,wood:8,planks:0,torch:4,apple:2});
const hot=['grass','dirt','stone','wood','planks','cobble','sand','tnt','flint_steel'];
const blocks=new Map(), meshes={}, meshIds={};const chestLootClaimed=new Set();let dynamicBlockLights=[],specialTorchObjects=[],specialPlantObjects=[];
const k=(x,y,z)=>`${x},${y},${z}`;
const get=(x,y,z)=>blocks.get(k(x,y,z));
const chunkOf=(x,z)=>Math.floor(x/CHUNK)+','+Math.floor(z/CHUNK);
const put=(x,y,z,t,level=0)=>{if(y<MINY||y>MAXY)return;const key=k(x,y,z),ck=chunkOf(x,z);blocks.set(key,t);if(!chunkBlocks.has(ck))chunkBlocks.set(ck,new Set());chunkBlocks.get(ck).add(key);if(t==='water'||t==='lava'){fluidLevel.set(key,level);fluidKeys.add(key);}else{fluidLevel.delete(key);fluidKeys.delete(key);}if(t==='fire')fireKeys.add(key);else fireKeys.delete(key);};
const del=(x,y,z)=>{const key=k(x,y,z),ck=chunkOf(x,z);fluidLevel.delete(key);fluidKeys.delete(key);fireKeys.delete(key);const set=chunkBlocks.get(ck);if(set)set.delete(key);return blocks.delete(key);};
function hash(x,z){let n=Math.sin(x*127.1+z*311.7)*43758.5453;return n-Math.floor(n)}
function smoothNoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi;const u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
 const a=hash(xi,zi),b=hash(xi+1,zi),c=hash(xi,zi+1),d=hash(xi+1,zi+1);
 return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
function heightAt(x,z){return Math.floor(5+smoothNoise(x*.075,z*.075)*5+Math.sin(x*.16)*1.2+Math.cos(z*.13)*1.1);}
function netherHeight(x,z){return 12+Math.floor(smoothNoise(x*.045+400,z*.045-200)*5);}
const CHUNK=16;
const generatedChunks=new Set(),caveGeneratedChunks=new Set();
const generateNaturalStructures=createNaturalStructureGenerator({put,del,get,heightAt,hash});
function addStronghold(cx,cz){if(cx!==5||cz!==5)return;const ox=cx*CHUNK+5,oz=cz*CHUNK+5,y=1;for(let dx=-2;dx<=10;dx++)for(let dz=-2;dz<=10;dz++){put(ox+dx,y-1,oz+dz,'stone_bricks');if(Math.abs(dx)===2||Math.abs(dz)===2){for(let yy=0;yy<4;yy++)put(ox+dx,y+yy,oz+dz,'stone_bricks');}}const cx0=ox+4,cz0=oz+4,ring=[[1,0],[2,0],[3,0],[4,1],[4,2],[4,3],[3,4],[2,4],[1,4],[0,3],[0,2],[0,1]];for(const [a,b] of ring){const xx=cx0+a,zz=cz0+b;put(xx,y+1,zz,'end_portal_frame');if(hash(xx*17,zz*29)>.74)endEyeFrames.add(k(xx,y+1,zz));}put(ox+8,y,oz+4,'chest');put(ox+4,y,oz+8,'chest');}
function addVillage(cx,cz){
 if(hash(cx+73,cz-41)<.965)return;const key=cx+','+cz;if(villageChunks.has(key))return;villageChunks.add(key);
 const ox=cx*CHUNK+5,oz=cz*CHUNK+5;
 for(let h=0;h<3;h++){const x=ox+(h%2)*6,z=oz+Math.floor(h/2)*6,y=heightAt(x,z)+1;
  for(let dx=0;dx<5;dx++)for(let dz=0;dz<5;dz++)put(x+dx,y-1,z+dz,'cobble');
  for(let yy=0;yy<3;yy++)for(let dx=0;dx<5;dx++)for(let dz=0;dz<5;dz++)if(dx===0||dx===4||dz===0||dz===4){const door=dx===2&&dz===0&&yy<2,window=yy===1&&(dx===0||dx===4)&&(dz===1||dz===3);if(!door&&!window)put(x+dx,y+yy,z+dz,yy===2?'oak_log':'planks');}
  for(let dx=-1;dx<=5;dx++)for(let dz=-1;dz<=5;dz++)if(dx===-1||dx===5||dz===-1||dz===5)put(x+dx,y+3,z+dz,'stairs');
  put(x+2,y,z,'door');
 }
 put(ox+2,heightAt(ox+2,oz+2)+1,oz+2,'chest');
 for(let i=0;i<7;i++)put(ox+i,heightAt(ox+i,oz+12),oz+12,'dirt');
 createMob('villager',ox+2,heightAt(ox+2,oz+2)+1,oz+2);
}
function addDungeon(cx,cz){
 const seed=hash(cx*131+47,cz*197-23);if(seed<.982)return;
 const ox=cx*CHUNK+5+Math.floor(hash(cx+9,cz-4)*5),oz=cz*CHUNK+5+Math.floor(hash(cx-7,cz+3)*5),floorY=-7;
 for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){put(ox+dx,floorY,oz+dz,'mossy_cobble');put(ox+dx,floorY+4,oz+dz,'stone_bricks');for(let dy=1;dy<=3;dy++){if(dx===0||dx===6||dz===0||dz===6)put(ox+dx,floorY+dy,oz+dz,(hash(dx+cx,dz+cz)>.55?'mossy_cobble':'stone_bricks'));else del(ox+dx,floorY+dy,oz+dz);}}
 put(ox+3,floorY+1,oz+3,'chest');put(ox+1,floorY+1,oz+1,'cobble');put(ox+5,floorY+1,oz+5,'torch');if(typeof mobs!=='undefined'&&mobs.length<18)createMob('zombie',ox+3,floorY+1,oz+3);
 if(hash(cx+51,cz-91)>.5){put(ox+3,floorY+1,oz+1,'tnt');put(ox+3,floorY+2,oz+1,'redstone_dust');}
}
function generateChunk(cx,cz){
 const ck=(dimension==='nether'?'n:':dimension==='end'?'e:':'')+cx+','+cz;if(generatedChunks.has(ck))return;
 if(dimension==='nether'){generatedChunks.add(ck);for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){const lx=x-NETHER_OFFSET,h=netherHeight(lx,z);for(let y=0;y<=h;y++)put(x,y,z,y===0?'bedrock':y===h?'netherrack':hash(lx+y,z-y)>.965?'glowstone':'netherrack');if(hash(lx*7-9,z*11+2)>.992)put(x,h+1,z,'quartz_ore');if(hash(lx*13+3,z*17-6)>.985)put(x,h+1,z,'magma');if(hash(lx*31,z*23)>.994)for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)put(x+dx,h+1,z+dz,'lava',0);}return;}if(dimension==='end'){generatedChunks.add(ck);for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){const lx=x-END_OFFSET,r=Math.hypot(lx,z),edge=22+Math.sin(lx*.42)*1.8+Math.cos(z*.38)*1.8;if(r<edge){for(let y=-2;y<=1;y++)put(x,y,z,'end_stone');if(hash(lx*13,z*7)>.992&&r<19){put(x,2,z,'end_stone');put(x,3,z,'end_stone');}}}return;}generatedChunks.add(ck);
 for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){
  const h=heightAt(x,z), biome=hash(Math.floor(x/48)+71,Math.floor(z/48)-31), caveBiome=hash(cx+317,cz-811);
  for(let y=0;y<=h;y++){
   let t=y===h?(biome>.88&&biome<.94?'sand':biome<.08&&h>8?'snow':biome>.08&&biome<.16?'mud':h<7?'sand':h>12?'stone':'grass'):y>h-4?(biome>.08&&biome<.16?'mud':'dirt'):'stone';if(y===0)t='bedrock';
   if(y<h-4&&y>MINY+2){const r=hash(x*7+y*3,z*9-y*5);if(r>.985)t='coal';else if(r>.978)t='iron';else if(r>.997&&y<8)t='diamond';else if(r>.992&&y<18)t='gold';else if(r>.970&&y<10)t='redstone_ore';else if(r>.965&&y<16)t='lapis_ore';else if(r>.962&&y<20)t='emerald_ore';}
   put(x,y,z,t);
  }
  if(h<7&&hash(x*11-4,z*13+6)>.965)put(x,h,z,'clay');
  if(h<6){for(let wy=h+1;wy<=6;wy++)put(x,wy,z,'water',0);}
  if(hash(x*19+33,z*23-5)>.993){del(x,2,z);del(x,3,z);put(x,2,z,'lava',0);}
  if((h>10&&hash(x+71,z-18)>.68)||(biome<.08&&hash(x*7,z*9)>.72))put(x,h+1,z,'snow');
  if(hash(x*3+9,z*5-2)>.992&&h>5)put(x,h+1,z,'pumpkin');
  if(h>7&&hash(x*17+4,z*13-8)>.975)put(x,h+1,z,biome>.82?'red_flower':'yellow_flower');
  else if(h>7&&hash(x*19-6,z*7+12)>.986)put(x,h+1,z,'tall_grass');
  if(h<7&&hash(x*23+9,z*5-4)>.988)put(x,h+1,z,'sugar_cane');
  if(h<8&&hash(x*5-17,z*11+8)>.992)put(x,h+1,z,'cactus');
  if(hash(x*31+5,z*29-3)>.996&&h>6)put(x,h+1,z,biome>.5?'red_mushroom':'brown_mushroom');
  if(hash(x+100,z+20)>.986&&Math.abs(x)>3&&Math.abs(z)>3){
   const trunk=3+Math.floor(hash(x,z)*2),tree=hash(x*3,z*5);
   const woodType=biome>.94?'cherry_log':tree>.86?'birch_log':tree>.72?'spruce_log':tree>.55?'jungle_log':tree>.36?'acacia_log':tree>.18?'dark_oak_log':'oak_log';
   const leafType=woodType==='cherry_log'?'cherry_leaves':woodType==='birch_log'?'birch_leaves':woodType==='spruce_log'?'spruce_leaves':woodType==='jungle_log'?'jungle_leaves':woodType==='acacia_log'?'acacia_leaves':woodType==='dark_oak_log'?'dark_oak_leaves':'leaves';
   for(let y=1;y<=trunk;y++)put(x,h+y,z,woodType);
   for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=trunk-1;dy<=trunk+2;dy++)
    if(Math.abs(dx)+Math.abs(dz)+Math.abs(dy-trunk)<5&&!get(x+dx,h+dy,z+dz))put(x+dx,h+dy,z+dz,leafType);
  }
  if(hash(x*101+17,z*73-9)>.997){for(let ey=Math.max(1,h-5);ey<=h;ey++)del(x,ey,z);}
 }
 addVillage(cx,cz);addStronghold(cx,cz);addDungeon(cx,cz);generateNaturalStructures(cx,cz,hash(Math.floor((cx*CHUNK+8)/48)+71,Math.floor((cz*CHUNK+8)/48)-31));if(hash(cx*37+17,cz*19-4)>.965){const tx=cx*CHUNK+11,tz=cz*CHUNK+11,ty=heightAt(tx,tz)+1;for(let yy=0;yy<5;yy++){put(tx,ty+yy,tz,'oak_log');put(tx+2,ty+yy,tz,'oak_log');put(tx,ty+yy,tz+2,'oak_log');put(tx+2,ty+yy,tz+2,'oak_log');}for(let dx=0;dx<=2;dx++)for(let dz=0;dz<=2;dz++)put(tx+dx,ty+5,tz+dz,'planks');put(tx+1,ty,tz+1,'chest');}
}
function generateCaveChunk(cx,cz){
 const ck=(dimension==='nether'?'n:':'')+cx+','+cz;if(dimension==='nether'||caveGeneratedChunks.has(ck))return false;caveGeneratedChunks.add(ck);
 const caveBiome=hash(cx+317,cz-811);
 for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){
  const h=heightAt(x,z);
  for(let y=MINY;y<0;y++){let t=y===MINY?'bedrock':'stone';const r=hash(x*7+y*3,z*9-y*5);if(y< -4){if(r>.986)t='coal';else if(r>.978)t='iron';else if(r>.997&&y< -24)t='diamond';else if(r>.992&&y< -15)t='gold';else if(r>.970&&y< -20)t='redstone_ore';else if(r>.965&&y< -12)t='lapis_ore';}put(x,y,z,t);}
  for(let y=MINY+2;y<h-2;y++){
   const n=Math.sin(x*.17+y*.23+Math.sin(z*.11))*.48+Math.cos(z*.16-y*.19+Math.sin(x*.09))*.42+Math.sin((x+z)*.07+y*.12)*.28;
   if(n>.78){del(x,y,z);if(caveBiome<.24&&y<8&&hash(x+y*7,z-y*3)>.91){put(x,y-1,z,'moss_block');if(hash(x*3+y,z*5)>.65)put(x,y,z,'water');}else if(caveBiome>.80&&y<18&&hash(x+y*11,z-y*7)>.86){put(x,y-1,z,'packed_ice');if(hash(x*7+y,z*9)>.73)put(x,y,z,'ice_spike');}else if(caveBiome>=.24&&caveBiome<=.80&&y<12&&hash(x*5+y,z*7-y)>.96)put(x,y-1,z,'dripstone');}
  }
  if(caveBiome<.24){for(let y=MINY+2;y<h-3;y++)if(!get(x,y,z)&&get(x,y-1,z)==='stone'&&hash(x*13+y*7,z*17-y*3)>.986){put(x,y-1,z,'moss_block');if(hash(x*9+y,z*11)>.5)put(x,y,z,'cave_mushroom');}}
  if(caveBiome>.80){for(let y=MINY+2;y<h-3;y++)if(!get(x,y,z)&&get(x,y-1,z)==='stone'&&hash(x*19+y,z*23-y)>.991)put(x,y,z,'ice_spike');}
  if(hash(x*101+17,z*73-9)>.997){for(let ey=MINY+1;ey<h;ey++)del(x,ey,z);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let ey=-8;ey<=-3;ey++){if(Math.abs(dx)+Math.abs(dz)<=3)del(x+dx,ey,z+dz);}}
 }
 return true;
}
function ensureChunks(){
 const cx=Math.floor(camera.position.x/CHUNK),cz=Math.floor(camera.position.z/CHUNK),center=(dimension==='nether'?'n:':dimension==='end'?'e:':'')+cx+','+cz;
 let changed=false;
 for(let dx=-chunkRenderRadius;dx<=chunkRenderRadius;dx++)for(let dz=-chunkRenderRadius;dz<=chunkRenderRadius;dz++){
  const key=(dimension==='nether'?'n:':dimension==='end'?'e:':'')+(cx+dx)+','+(cz+dz);if(!generatedChunks.has(key)){generateChunk(cx+dx,cz+dz);changed=true;}
 }
 if(center!==activeChunk){activeChunk=center;changed=true;}
 const px=Math.floor(camera.position.x),pz=Math.floor(camera.position.z);if(dimension==='overworld'&&camera.position.y<heightAt(px,pz)-1){for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(generateCaveChunk(cx+dx,cz+dz))changed=true;}
 const verticalBand=Math.floor(camera.position.y/16);if(verticalBand!==activeVerticalBand){activeVerticalBand=verticalBand;changed=true;}
 if(changed&&texturesReady)rebuildMeshes();
}
const cubeGeo=new THREE.BoxGeometry(1,1,1),waterGeo=new THREE.BoxGeometry(1,1,1,5,2,5),iceSpikeGeo=new THREE.ConeGeometry(.48,1.35,4),plantStemGeo=new THREE.CylinderGeometry(.035,.05,.48,5),petalGeo=new THREE.SphereGeometry(.12,6,5);
const mats={};
function makeCanvasTexture(type,face='all'){
 const c=document.createElement('canvas');c.width=c.height=16;const ctx=c.getContext('2d');if(type==='water'||type==='lava')fluidCanvases[type]={canvas:c,ctx};
 const hex=blockDefs[type]?.color||0x888888,base=[(hex>>16)&255,(hex>>8)&255,hex&255];
 let state=(type.split('').reduce((a,ch)=>a*31+ch.charCodeAt(0),17))>>>0;
 const rand=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
 const shade=(v,n)=>Math.max(0,Math.min(255,Math.round(v+n)));
 const col=(d=0)=>'rgb('+base.map(v=>shade(v,d)).join(',')+')';
 const px=(x,y,v)=>{ctx.fillStyle=v;ctx.fillRect(x,y,1,1);};
 ctx.fillStyle=col();ctx.fillRect(0,0,16,16);
 if(type==='cobble'||type==='mossy_cobble'||type==='stone'||type==='bedrock'||type==='obsidian'||type==='end_stone'||type==='netherrack'){
  const palettes=type==='cobble'?['#777777','#8b8b8b','#555555']:type==='mossy_cobble'?['#647b58','#7e8768','#4e5e48']:type==='obsidian'?['#211b35','#39304f','#171323']:type==='netherrack'?['#713b36','#8a4b42','#4f2928']:type==='end_stone'?['#d9d6a0','#c9c38a','#eee6b4']:type==='bedrock'?['#292929','#484848','#171717']:['#888888','#999999','#707070'];
  ctx.fillStyle=palettes[0];ctx.fillRect(0,0,16,16);for(let yy=0;yy<16;yy+=4)for(let xx=0;xx<16;xx+=4){ctx.fillStyle=palettes[Math.floor(rand()*palettes.length)];ctx.fillRect(xx+(rand()*2|0),yy+(rand()*2|0),3+(rand()*2|0),3+(rand()*2|0));}
 }else if(type==='sandstone'||type==='bricks'||type==='stone_bricks'||type==='nether_bricks'){
  const mortar=type==='sandstone'?'#b49b62':type==='nether_bricks'?'#28151b':'#51483f',fill=type==='sandstone'?'#d8c18a':type==='nether_bricks'?'#542b32':type==='bricks'?'#a6533e':'#858585';ctx.fillStyle=fill;ctx.fillRect(0,0,16,16);for(let yy=0;yy<16;yy+=4){ctx.fillStyle=mortar;ctx.fillRect(0,yy,16,1);for(let xx=(yy%8?0:4);xx<16;xx+=8)ctx.fillRect(xx,yy,1,4);}
 }else if(type==='chest'){
  ctx.fillStyle='#6f4525';ctx.fillRect(0,0,16,16);ctx.fillStyle='#b47a35';ctx.fillRect(1,2,14,12);ctx.fillStyle='#59391f';ctx.fillRect(0,1,16,2);ctx.fillRect(0,13,16,2);ctx.fillStyle='#e4c06a';ctx.fillRect(7,6,3,4);ctx.fillStyle='#38291e';ctx.fillRect(8,7,1,2);
 }else if(type==='furnace'){
  ctx.fillStyle='#777777';ctx.fillRect(0,0,16,16);for(let i=0;i<35;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),rand()>.5?'#929292':'#5b5b5b');if(face==='front'||face==='all'){ctx.fillStyle='#292929';ctx.fillRect(3,4,10,8);ctx.fillStyle='#bd5b24';ctx.fillRect(5,9,6,3);ctx.fillStyle='#f4a13a';ctx.fillRect(7,8,2,4);}
 }else if(type==='crafting_table'){
  ctx.fillStyle='#98633a';ctx.fillRect(0,0,16,16);if(face==='top'){ctx.fillStyle='#4d3524';ctx.fillRect(2,2,12,12);ctx.fillStyle='#d1a46b';for(let i=0;i<4;i++){ctx.fillRect(3+i*3,3,1,10);ctx.fillRect(3,3+i*3,10,1);}}else{ctx.fillStyle='#634126';for(let y=2;y<16;y+=4)ctx.fillRect(0,y,16,1);ctx.fillStyle='#d1a46b';ctx.fillRect(2,2,12,2);}
 }else if(type==='tnt'){
  ctx.fillStyle='#b92e27';ctx.fillRect(0,0,16,16);ctx.fillStyle='#e8dfc6';ctx.fillRect(0,5,16,6);ctx.fillStyle='#27211c';ctx.font='bold 5px monospace';ctx.textAlign='center';ctx.fillText('TNT',8,10);for(let x=0;x<16;x+=4){ctx.fillStyle='#79201d';ctx.fillRect(x,0,1,16);}
 }else if(type==='fire'){
  ctx.clearRect(0,0,16,16);for(let i=0;i<12;i++){const x=(i*7)%15,y=5+(i*5)%10;ctx.fillStyle=i%3===0?'#fff27a':i%2?'#ff4c16':'#ff9a20';ctx.fillRect(x,y,2,3);}ctx.fillStyle='#ffce36';ctx.fillRect(6,9,4,6);
 }else if(type==='grass'&&face==='side'){
  ctx.fillStyle='#79502f';ctx.fillRect(0,2,16,14);
  for(let i=0;i<90;i++)px(Math.floor(rand()*16),2+Math.floor(rand()*14),col((rand()-.5)*48));
  ctx.fillStyle='#65a936';ctx.fillRect(0,0,16,3);
  for(let x=0;x<16;x++){if(rand()>.48)px(x,3,'#65a936');if(rand()>.82)px(x,4,'#65a936');}
 }else if(type==='grass'&&face==='top'){
  ctx.fillStyle='#65a936';ctx.fillRect(0,0,16,16);
  for(let i=0;i<80;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),rand()>.5?'#57952e':'#78bb43');
 }else if(type==='dirt'||type==='farmland'||type==='soul_sand'||type==='sand'||type==='gravel'||type==='clay'){
  for(let i=0;i<110;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),col((rand()-.5)*55));
  if(type==='farmland'){ctx.fillStyle='#493523';for(let y=2;y<16;y+=4)ctx.fillRect(0,y,16,1);}
 }else if(type.includes('log')||type==='wood'){
  if(face==='top'||face==='bottom'){ctx.fillStyle='#b28a58';ctx.fillRect(0,0,16,16);ctx.strokeStyle='#76502f';ctx.lineWidth=1;ctx.strokeRect(2,2,12,12);ctx.strokeRect(5,5,6,6);px(8,8,'#5b3b25');}
  else{for(let x=0;x<16;x++){ctx.fillStyle=x%4===0?'#553820':x%4===1?'#9a7044':'#80552f';ctx.fillRect(x,0,1,16);}for(let i=0;i<20;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),'#b18a58');}
 }else if(type.includes('planks')){
  for(let y of [0,5,10,15]){ctx.fillStyle='#563b25';ctx.fillRect(0,y,16,1);}for(let y of [2,7,12]){ctx.fillStyle='rgba(255,220,160,.24)';ctx.fillRect(1,y,14,1);}
 }else if(type.includes('ore')){
  for(let i=0;i<48;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),'#55514c');
  const ore=type.includes('diamond')?'#42d8d0':type.includes('gold')?'#f2ce35':type.includes('iron')?'#c6a98c':type.includes('coal')?'#252525':type.includes('lapis')?'#254fbd':type.includes('emerald')?'#20bd67':type.includes('quartz')?'#eee5d8':'#bd3028';
  for(let i=0;i<24;i++){const x=2+Math.floor(rand()*12),y=2+Math.floor(rand()*12);px(x,y,ore);if(rand()>.45)px(Math.min(15,x+1),y,ore);}
 }else if(type.includes('wool')){
  for(let i=0;i<65;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),col((rand()-.5)*22));
 }else if(type.includes('leaves')){
  ctx.clearRect(0,0,16,16);for(let i=0;i<155;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),col(rand()>.5?18:-24));
 }else if(type==='glass'||type==='ice'){
  ctx.clearRect(0,0,16,16);ctx.fillStyle='rgba(170,225,238,.35)';ctx.fillRect(0,0,16,16);ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(1,1,14,1);ctx.fillRect(1,1,1,14);
 }else if(type.includes('brick')){
  for(let y=0;y<16;y+=4){ctx.fillStyle='#45352f';ctx.fillRect(0,y,16,1);for(let x=(y%8===0?0:4);x<16;x+=8)ctx.fillRect(x,y,1,4);}
 }else if(type==='magma'||type==='quartz_ore'){
  ctx.fillStyle=type==='magma'?'#9b321f':'#713b36';ctx.fillRect(0,0,16,16);for(let i=0;i<35;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),type==='magma'?(rand()>.5?'#f16b2c':'#3b1715'):(rand()>.5?'#f4eee4':'#c9b9a9'));
 }else if(type==='water'||type==='lava'){
  ctx.clearRect(0,0,16,16);ctx.fillStyle=type==='water'?'rgba(35,110,190,.72)':'#ef5b16';ctx.fillRect(0,0,16,16);for(let i=0;i<36;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),type==='water'?'rgba(140,210,255,.6)':'#ffb52b');
 }else{
  for(let i=0;i<75;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),col((rand()-.5)*40));
  if(type.includes('redstone'))for(let i=0;i<18;i++)px(Math.floor(rand()*16),Math.floor(rand()*16),'#e84a35');
  if(type==='pumpkin'||type==='jack_o_lantern'){for(let x=3;x<16;x+=4){ctx.fillStyle='#9b4e17';ctx.fillRect(x,0,1,16);}if(type==='jack_o_lantern'){ctx.fillStyle='#ffe46b';ctx.fillRect(4,5,2,3);ctx.fillRect(10,5,2,3);ctx.fillRect(5,11,6,1);}}
 }
 const tex=new THREE.CanvasTexture(c);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function loadTexture(data){return new Promise(resolve=>{const im=new Image();im.onload=()=>{const t=new THREE.Texture(im);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapNearestFilter;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;resolve(t)};im.onerror=()=>resolve(null);im.src=data;});}
const EMBED={"grass_side": "data:image/jpeg;base64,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", "grass_top": "data:image/webp;base64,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", "stone": "data:image/webp;base64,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", "dirt": "data:image/webp;base64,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"};
async function initTextures(){
 const mk=(map=null,transparent=false,type='')=>new THREE.MeshStandardMaterial({color:0xffffff,map,roughness:.95,metalness:0,transparent,alphaTest:transparent?.25:0,emissive:['lava','torch','redstone_torch','glowstone','jack_o_lantern','magma'].includes(type)?new THREE.Color(blockDefs[type]?.color||0xffaa33):new THREE.Color(0x000000),emissiveIntensity:type==='lava'?1.25:type==='torch'||type==='redstone_torch'?1.8:type==='glowstone'||type==='jack_o_lantern'?1.1:.45});
 for(const t of blockKeys){
  if(t==='tnt')mats[t]=[mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t,'top')),mk(makeCanvasTexture(t,'top')),mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t))];
  else if(t==='furnace')mats[t]=[mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t)),mk(makeCanvasTexture(t,'front')),mk(makeCanvasTexture(t))];
  else if(t==='crafting_table')mats[t]=[mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'top')),mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'side'))];
  else if(t==='grass')mats[t]=[mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture('dirt')),mk(makeCanvasTexture(t,'top')),mk(makeCanvasTexture('dirt')),mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'side'))];
  else if(t.includes('log')||t==='wood')mats[t]=[mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'top')),mk(makeCanvasTexture(t,'top')),mk(makeCanvasTexture(t,'side')),mk(makeCanvasTexture(t,'side'))];
  else mats[t]=mk(makeCanvasTexture(t),!!blockDefs[t].transparent,t);
 }
 if(mats.water){
  const waterMat=mats.water; waterMat.color.set(0x9bd9ed); waterMat.transparent=true; waterMat.opacity=.82;
  waterMat.roughness=.16; waterMat.metalness=.04; waterMat.depthWrite=false;
  waterMat.clearcoat=.92; waterMat.clearcoatRoughness=.12; waterMat.ior=1.333;
  waterMat.onBeforeCompile=shader=>{
   shader.uniforms.uWaterTime={value:0}; waterMat.userData.waterShader=shader;
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uWaterTime; varying vec2 vWaterPos;');
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat wx=position.x+instanceMatrix[3].x; float wz=position.z+instanceMatrix[3].z; float waveA=sin(wx*.72+uWaterTime*1.72)*cos(wz*.66-uWaterTime*1.28); float waveB=sin((wx+wz)*1.42-uWaterTime*2.05); float waveC=cos(wx*2.35-wz*1.9+uWaterTime*1.45); transformed.y += waveA*.052+waveB*.021+waveC*.009; vWaterPos=vec2(wx,wz);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uWaterTime; varying vec2 vWaterPos;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat waterFresnel=pow(1.0-abs(normalize(vViewPosition).z),3.0);\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.78,.88),waterFresnel*.48);\nfloat swell=sin(vWaterPos.x*.72+uWaterTime*1.72)*cos(vWaterPos.y*.66-uWaterTime*1.28); float crest=smoothstep(.58,.96,swell)*.18; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.91,.98),crest); float glint=pow(max(0.0,sin(vWaterPos.x*2.1+vWaterPos.y*1.7+uWaterTime*1.8)),22.0)*.13;\ndiffuseColor.rgb+=vec3(.65,.82,.92)*glint;');
  };
  waterMat.customProgramCacheKey=()=> 'voxelcraft-water-waves-v3'; waterMat.needsUpdate=true;
 }
}
const torchFlameCanvas=document.createElement('canvas');torchFlameCanvas.width=torchFlameCanvas.height=16;{const c=torchFlameCanvas.getContext('2d');c.clearRect(0,0,16,16);c.fillStyle='#ffcf45';c.fillRect(6,1,4,4);c.fillStyle='#ff8b22';c.fillRect(5,4,6,7);c.fillStyle='#ffe98a';c.fillRect(7,3,2,5);c.fillStyle='#e65316';c.fillRect(6,9,4,3);}
const torchFlameTexture=new THREE.CanvasTexture(torchFlameCanvas);torchFlameTexture.magFilter=THREE.NearestFilter;torchFlameTexture.minFilter=THREE.NearestFilter;
const torchStickMaterial=new THREE.MeshStandardMaterial({color:0x79502d,roughness:1}),torchFlameMaterial=new THREE.MeshBasicMaterial({map:torchFlameTexture,transparent:true,side:THREE.DoubleSide,depthWrite:false}),redstoneTipMaterial=new THREE.MeshBasicMaterial({color:0xff2525});
const torchStickGeometry=new THREE.BoxGeometry(.105,.38,.105),torchFlameGeometry=new THREE.PlaneGeometry(.22,.28);
function createTorchInstances(type,arr){const red=type==='redstone_torch';for(const p of arr){const g=new THREE.Group();g.position.set(p.x+.5,p.y,p.z+.5);g.userData={type,x:p.x,y:p.y,z:p.z};const stick=new THREE.Mesh(torchStickGeometry,torchStickMaterial);stick.position.set(0,.22,0);stick.rotation.z=-.13;g.add(stick);if(red){const tip=new THREE.Mesh(new THREE.BoxGeometry(.13,.12,.13),redstoneTipMaterial);tip.position.set(0,.45,0);g.add(tip);}else{const flame=new THREE.Group();flame.position.set(0,.47,0);const a=new THREE.Mesh(torchFlameGeometry,torchFlameMaterial),b=new THREE.Mesh(torchFlameGeometry,torchFlameMaterial);b.rotation.y=Math.PI/2;flame.add(a,b);g.add(flame);}world.add(g);specialTorchObjects.push(g);}
 const max=red?3:4;for(let i=0;i<arr.length&&dynamicBlockLights.length<max;i+=Math.max(1,Math.ceil(arr.length/max))){const p=arr[i],light=new THREE.PointLight(red?0xff2424:0xffb85b,red?.55:.85,red?4.5:6,2);light.position.set(p.x+.5,p.y+.65,p.z+.5);world.add(light);dynamicBlockLights.push(light);}}
function createChestObjects(arr){for(const p of arr){const g=new THREE.Group();g.position.set(p.x+.5,p.y,p.z+.5);g.userData={type:'chest',x:p.x,y:p.y,z:p.z};const wood=new THREE.MeshStandardMaterial({color:0x9b632e}),dark=new THREE.MeshStandardMaterial({color:0x57351d}),gold=new THREE.MeshStandardMaterial({color:0xe5bd48,metalness:.6,roughness:.3});const base=new THREE.Mesh(new THREE.BoxGeometry(.82,.56,.82),wood);base.position.y=.3;g.add(base);const lid=new THREE.Mesh(new THREE.BoxGeometry(.84,.2,.84),wood);lid.position.y=.68;g.add(lid);const band=new THREE.Mesh(new THREE.BoxGeometry(.12,.2,.86),dark);band.position.set(0,.68,0);g.add(band);const latch=new THREE.Mesh(new THREE.BoxGeometry(.15,.2,.08),gold);latch.position.set(0,.49,.44);g.add(latch);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});world.add(g);specialPlantObjects.push(g);}}
function createEndEyeObjects(arr){for(const p of arr){if(!endEyeFrames.has(k(p.x,p.y,p.z)))continue;const g=new THREE.Group();g.position.set(p.x+.5,p.y+1.02,p.z+.5);g.userData={type:'end_portal_frame',x:p.x,y:p.y,z:p.z};const eye=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshStandardMaterial({color:0x4ecb83,emissive:0x164c2d,emissiveIntensity:.8}));g.add(eye);world.add(g);specialPlantObjects.push(g);}}
function createFlowerObjects(type,arr){
 for(const p of arr){const g=new THREE.Group();g.position.set(p.x+.5,p.y,p.z+.5);g.userData={type,x:p.x,y:p.y,z:p.z};const stem=new THREE.Mesh(plantStemGeo,new THREE.MeshStandardMaterial({color:0x43852f}));stem.position.y=.25;g.add(stem);const colors={red_flower:0xd52d38,yellow_flower:0xf3d33b,cave_mushroom:0xb84d9a,red_mushroom:0xc83232,brown_mushroom:0x95613d};const petal=new THREE.MeshStandardMaterial({color:colors[type]||0xffffff,roughness:.8});if(type.includes('mushroom')){const cap=new THREE.Mesh(new THREE.SphereGeometry(.2,7,5),petal);cap.scale.y=.42;cap.position.y=.52;g.add(cap);}else{for(let i=0;i<5;i++){const a=i*Math.PI*2/5,leaf=new THREE.Mesh(petalGeo,petal);leaf.scale.set(1,.62,1.2);leaf.position.set(Math.cos(a)*.14,.55,Math.sin(a)*.14);g.add(leaf);}const center=new THREE.Mesh(new THREE.SphereGeometry(.075,6,5),new THREE.MeshStandardMaterial({color:0xffdf67}));center.position.y=.56;g.add(center);}g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});world.add(g);specialPlantObjects.push(g);}
}
function rebuildMeshes(){
 for(const m of Object.values(meshes)){world.remove(m);}for(const o of specialTorchObjects)world.remove(o);specialTorchObjects=[];for(const o of specialPlantObjects)world.remove(o);specialPlantObjects=[];for(const l of dynamicBlockLights)world.remove(l);dynamicBlockLights=[];for(const t of blockKeys){delete meshes[t];delete meshIds[t];}
 const cx=Math.floor(camera.position.x/CHUNK),cz=Math.floor(camera.position.z/CHUNK),nearby=[],minVisibleY=Math.floor(camera.position.y-12),maxVisibleY=Math.ceil(camera.position.y+16);for(let dx=-chunkRenderRadius;dx<=chunkRenderRadius;dx++)for(let dz=-chunkRenderRadius;dz<=chunkRenderRadius;dz++){const set=chunkBlocks.get((cx+dx)+','+(cz+dz));if(set)for(const key of set){const y=Number(key.split(',')[1]);if(y>=minVisibleY&&y<=maxVisibleY)nearby.push(key);}}
 const grouped=new Map(blockKeys.map(t=>[t,[]]));for(const key of nearby){const type=blocks.get(key);if(grouped.has(type)){const [x,y,z]=key.split(',').map(Number);grouped.get(type).push({x,y,z});}}
 for(const t of blockKeys){const arr=grouped.get(t)||[];if(!arr.length)continue;
  if(t==='end_portal'){continue;}if(t==='chest'){createChestObjects(arr);continue;}if(t==='end_portal_frame'){createEndEyeObjects(arr);}if(t==='torch'||t==='redstone_torch'){createTorchInstances(t,arr);continue;}if(['red_flower','yellow_flower','cave_mushroom','red_mushroom'].includes(t)){createFlowerObjects(t,arr);continue;}if(t==='fire')continue;
  const geometry=t==='ice_spike'?iceSpikeGeo:t==='water'?waterGeo:cubeGeo;const mesh=new THREE.InstancedMesh(geometry,mats[t],arr.length);
   mesh.castShadow=!['water','lava','fire','glass','web'].includes(t); mesh.receiveShadow=!['water','lava','fire','glass','web'].includes(t); mesh.userData.type=t;
  const dummy=new THREE.Object3D();arr.forEach((p,i)=>{dummy.position.set(p.x+.5,p.y+(t==='ice_spike'?.68:t==='water'||t==='lava'?.43:.5),p.z+.5);if(t==='water'||t==='lava')dummy.scale.set(1,.86,1);else dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;meshIds[t]=arr;meshes[t]=mesh;world.add(mesh);
  if(['lava','glowstone','jack_o_lantern'].includes(t)&&dynamicBlockLights.length<10){const stride=Math.max(1,Math.ceil(arr.length/3));for(let i=0;i<arr.length&&dynamicBlockLights.length<10;i+=stride){const p=arr[i],color=t==='lava'?0xff762d:0xffc46b,light=new THREE.PointLight(color,t==='lava'?1.25:.8,t==='lava'?7:5,2);light.position.set(p.x+.5,p.y+.7,p.z+.5);world.add(light);dynamicBlockLights.push(light);}}
 }
 rebuildEffectSprites();rebuildOceanFoam();
}
function rebuildOceanFoam(){
 if(boatFoamGroup){world.remove(boatFoamGroup);boatFoamGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
 boatFoamGroup=new THREE.Group();const foamMat=new THREE.MeshBasicMaterial({color:0xeafaff,transparent:true,opacity:.58,depthWrite:false,side:THREE.DoubleSide});const cx=Math.floor(camera.position.x/CHUNK),cz=Math.floor(camera.position.z/CHUNK),items=[];
 for(let dx=-chunkRenderRadius;dx<=chunkRenderRadius;dx++)for(let dz=-chunkRenderRadius;dz<=chunkRenderRadius;dz++){const set=chunkBlocks.get((cx+dx)+','+(cz+dz));if(!set)continue;for(const key of set){if(blocks.get(key)!=='water')continue;const [x,y,z]=key.split(',').map(Number);for(const [ox,oz,rot] of [[1,0,0],[-1,0,0],[0,1,Math.PI/2],[0,-1,Math.PI/2]]){const side=get(x+ox,y,z+oz),above=get(x+ox,y+1,z+oz);if((side&&side!=='water'&&side!=='lava')||(above&&above!=='water'&&above!=='lava'))items.push({x:x+.5+ox*.46,y:y+.885,z:z+.5+oz*.46,rot});}}}
 const splashGeo=new THREE.SphereGeometry(.045,5,4),splashMat=new THREE.MeshBasicMaterial({color:0xf5fdff,transparent:true,opacity:.78});for(let i=0;i<items.length&&i<90;i++){const p=items[i];const strip=new THREE.Mesh(new THREE.PlaneGeometry(.82,.075),foamMat);strip.rotation.x=-Math.PI/2;strip.rotation.z=p.rot;strip.position.set(p.x,p.y,p.z);strip.userData.phase=Math.random()*6.28;boatFoamGroup.add(strip);if(i%3===0){const spray=new THREE.Mesh(splashGeo,splashMat);spray.position.set(p.x,p.y+.035,p.z);spray.userData={phase:Math.random()*6.28,splash:true,baseY:p.y};boatFoamGroup.add(spray);}}world.add(boatFoamGroup);
}
function updateOceanFoam(dt){if(boatFoamGroup)for(const o of boatFoamGroup.children){const pulse=.5+Math.sin(clock.elapsedTime*2.8+o.userData.phase)*.18;if(o.userData.splash){o.position.y=o.userData.baseY+.025+Math.max(0,Math.sin(clock.elapsedTime*4+o.userData.phase))*.11;o.scale.setScalar(.45+pulse*.8);}else{o.scale.x=.82+pulse*.25;o.material.opacity=.48+pulse*.22;}}}
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006,1.006,1.006)),new THREE.LineBasicMaterial({color:0xffffff,depthTest:false}));outline.visible=false;outline.renderOrder=5;scene.add(outline);
function makeWater(){
 const geo=new THREE.PlaneGeometry(140,140,1,1);
 const mat=new THREE.ShaderMaterial({transparent:true,uniforms:{time:{value:0}},vertexShader:`varying vec2 vUv; varying vec3 vPos; void main(){vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.);vPos=position;gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform float time; varying vec2 vUv; varying vec3 vPos; void main(){float w=sin(vUv.x*38.+time*1.4)*.025+cos(vUv.y*31.+time)*.02;vec3 c=mix(vec3(.025,.25,.38),vec3(.08,.58,.67),vUv.y+w);gl_FragColor=vec4(c,.58);}`});
 const water=new THREE.Mesh(geo,mat);water.rotation.x=-Math.PI/2;water.position.y=5.1;water.userData.water=true;scene.add(water);return water;
}
const water=null;
 function makeBoat(type='oak'){
 const g=new THREE.Group(),palette={oak:0x986037,spruce:0x69452f,birch:0xd4b77d,jungle:0x8a542e,mangrove:0x8c3e43,war:0x53616a},wood=new THREE.MeshStandardMaterial({color:palette[type]||palette.oak,roughness:.82}),dark=new THREE.MeshStandardMaterial({color:0x49301f,roughness:.9}),trim=new THREE.MeshStandardMaterial({color:type==='war'?0xb7c6cc:0xd2ad62,metalness:.18,roughness:.55});
 const box=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);};
 box(1.12,.22,1.72,wood,0,-.13,0);box(.82,.22,.42,wood,0,-.13,-.91);box(.82,.22,.42,wood,0,-.13,.91);box(.12,.34,1.9,dark,-.66,.02,0);box(.12,.34,1.9,dark,.66,.02,0);box(1.18,.12,.13,trim,0,.12,-.22);
 for(const side of [-1,1]){const o=new THREE.Group();o.position.set(side*.62,.12,.05);const shaft=new THREE.Mesh(new THREE.BoxGeometry(.055,.055,1.18),dark);shaft.position.set(side*.38,0,.28);o.add(shaft);const blade=new THREE.Mesh(new THREE.BoxGeometry(.18,.055,.34),wood);blade.position.set(side*.76,0,.82);o.add(blade);o.userData.side=side;o.name='boatOar';g.add(o);}
 if(['war','jungle','mangrove'].includes(type)){const mast=new THREE.Mesh(new THREE.BoxGeometry(.075,1.2,.075),dark);mast.position.set(0,.68,-.12);mast.castShadow=true;g.add(mast);const sailMat=new THREE.MeshStandardMaterial({color:type==='war'?0xd9e2e6:type==='mangrove'?0xc75b55:0xe6d5a8,side:THREE.DoubleSide,roughness:.95});const sail=new THREE.Mesh(new THREE.PlaneGeometry(.78,.86),sailMat);sail.position.set(0,.82,-.12);sail.rotation.y=Math.PI;g.add(sail);}
 if(type==='war'){box(.92,.12,.18,trim,0,.12,.68);const prow=new THREE.Mesh(new THREE.ConeGeometry(.19,.5,4),trim);prow.rotation.x=Math.PI/2;prow.position.set(0,.02,-1.02);g.add(prow);}
 g.userData.boatType=type;world.add(g);return g;
}
function findWaterSurface(x,z,baseY){
  const bx=Math.floor(x),bz=Math.floor(z),by=Math.floor(baseY);
  for(let r=0;r<=12;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)for(let y=by+3;y>=by-4;y--)if(get(bx+dx,y,bz+dz)==='water'&&get(bx+dx,y+1,bz+dz)!=='water')return{x:bx+dx+.5,y:y+.48,z:bz+dz+.5};
  return null;
 }
 function toggleBoat(type=boatState.type){
  if(boatState.active){boatState.active=false;boatState.speed=0;if(boatState.mesh){world.remove(boatState.mesh);boatState.mesh=null;}camera.position.y+=.55;toast('Bạn đã rời thuyền.');return;}
  const p=findWaterSurface(camera.position.x,camera.position.z,camera.position.y-1.5);
  if(!p){toast('Không tìm thấy nước gần đây. Hãy đến gần bờ biển hoặc hồ rồi chọn thuyền.');return;}
  boatState.type=type;boatState.mesh=makeBoat(type);boatState.mesh.position.set(p.x,p.y,p.z);boatState.active=true;boatState.speed=0;camera.position.set(p.x,p.y+1.42,p.z);toast('Đã lên thuyền! W/S chèo, A/D rẽ, B xuống thuyền.');
 }
function openBoatMenu(){boatMenuOpen=true;$('#boatMenu').classList.remove('hidden');ui.pause.classList.add('hidden');if(controls.isLocked)controls.unlock();}
function closeBoatMenu(){boatMenuOpen=false;$('#boatMenu').classList.add('hidden');if(gameStarted&&!paused)controls.lock();}
function chooseBoat(type){closeBoatMenu();toggleBoat(type);}
function createMob(type,x,y,z){
 const g=new THREE.Group(),colors={zombie:0x4e9b55,cow:0x4a3325,pig:0xe99b9d,sheep:0xe9e4d7,chicken:0xf2eee2,skeleton:0xd8d5c9,creeper:0x4eaa48,spider:0x292a2c,wolf:0x888d92,piglin:0x9c6a53,ghast:0xf0eee9,magma_cube:0x9d3827,villager:0xb98b5d};
 const mat=new THREE.MeshStandardMaterial({color:colors[type]||0x888888}),dark=new THREE.MeshStandardMaterial({color:0x302821}),white=new THREE.MeshStandardMaterial({color:0xf1eee3}),eye=new THREE.MeshStandardMaterial({color:0x161313}),parts=[];
 const cube=(w,h,d,m,xp,yp,zp,limb=false)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(xp,yp,zp);o.castShadow=true;g.add(o);if(limb)parts.push(o);return o;};
 if(type==='spider'){
  cube(1.15,.42,.85,mat,0,.65,0);cube(.5,.42,.5,mat,0,.72,.58);for(let i=0;i<8;i++){const side=i%2?1:-1,front=(Math.floor(i/2)-1.5)*.28,leg=cube(.12,.78,.12,mat,side*.68,.42,front,true);leg.rotation.z=side*.55;}
 }else if(type==='ghast'){
  cube(1.65,1.65,1.65,white,0,1.4,0);for(let i=0;i<9;i++)cube(.12,.6,.12,white,(i%3-1)*.48,.25,((i/3|0)-1)*.48);
 }else if(type==='magma_cube'){
  cube(1.05,.9,1.05,mat,0,.55,0);cube(.85,.12,.85,dark,0,1.02,0);cube(.6,.1,.6,mat,0,1.13,0);
 }else if(type==='creeper'){
  cube(.65,1.15,.45,mat,0,.95,0);cube(.58,.58,.58,mat,0,1.72,.08);for(const sx of [-.2,.2])cube(.12,.1,.04,eye,sx,1.8,.39);cube(.28,.24,.04,eye,0,1.57,.4);for(const sx of [-.22,.22])cube(.2,.45,.2,mat,sx,.22,-.08,true);
 }else if(type==='chicken'){
  cube(.62,.65,.62,white,0,.78,0);cube(.42,.42,.42,white,0,1.25,.18);cube(.16,.13,.18,new THREE.MeshStandardMaterial({color:0xe6a12d}),0,1.18,.43);cube(.18,.12,.18,new THREE.MeshStandardMaterial({color:0xb83a2c}),0,1.48,.1);for(const sx of [-.2,.2])cube(.08,.35,.08,new THREE.MeshStandardMaterial({color:0xe5a32d}),sx,.2,0,true);
 }else if(type==='cow'||type==='pig'||type==='sheep'||type==='wolf'){
  cube(.85,.8,1.15,mat,0,.8,0);cube(.58,.58,.58,mat,0,1.38,.55);for(const sx of [-.24,.24])for(const sz of [-.4,.4])cube(.18,.62,.18,mat,sx,.32,sz,true);
  if(type==='cow'){cube(.12,.3,.12,white,-.25,1.75,.58);cube(.12,.3,.12,white,.25,1.75,.58);cube(.4,.25,.04,white,0,.83,-.59);}
  if(type==='pig'){cube(.3,.2,.12,new THREE.MeshStandardMaterial({color:0xd77c86}),0,1.35,.88);}
  if(type==='sheep'){cube(1,.9,1.2,white,0,.9,-.05);}
  if(type==='wolf'){cube(.16,.22,.16,dark,-.2,1.45,.82);cube(.16,.22,.16,dark,.2,1.45,.82);}
 }else{
  cube(.68,.9,.48,mat,0,.9,0);cube(.58,.62,.58,mat,0,1.65,.12);cube(.38,.18,.22,dark,0,1.48,.43);for(const sx of [-.28,.28]){cube(.18,.68,.18,mat,sx,.85,0,true);cube(.2,.55,.2,mat,sx,.32,0,true);}
  if(type==='villager'){cube(.22,.5,.22,mat,0,1.85,.12);cube(.38,.13,.18,dark,0,1.48,.47);}
  if(type==='piglin'){cube(.12,.32,.12,mat,-.25,2,.05);cube(.12,.32,.12,mat,.25,2,.05);}
  if(type==='skeleton'){cube(.16,.16,.04,eye,-.14,1.7,.42);cube(.16,.16,.04,eye,.14,1.7,.42);}
  if(type==='zombie'){cube(.16,.1,.04,eye,-.14,1.7,.42);cube(.16,.1,.04,eye,.14,1.7,.42);}
 }
 g.position.set(x,y,z);g.userData={type,hp:['zombie','skeleton','creeper','spider','piglin'].includes(type)?6:3,attack:0,phase:Math.random()*5,parts};scene.add(g);mobs.push(g);
}
const mobs=[];
function spawnMobs(){const kinds=dimension==='nether'?['piglin','ghast','skeleton','magma_cube']:['zombie','cow','pig','sheep','chicken','skeleton','creeper','spider','wolf'];for(let i=0;i<22;i++){const x=Math.floor(camera.position.x+(Math.random()-.5)*36),z=Math.floor(camera.position.z+(Math.random()-.5)*36),lx=dimension==='nether'?x-NETHER_OFFSET:x;createMob(kinds[i%kinds.length],x,(dimension==='nether'?netherHeight(lx,z):heightAt(x,z))+1,z);}}
function toast(msg){ui.toast.textContent=msg;ui.toast.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>ui.toast.classList.remove('show'),1900);}
function itemGlyph(t){const m={grass:'▦',dirt:'▧',stone:'▩',wood:'▤',planks:'▥',sand:'▨',cobble:'▩',obsidian:'◆',end_stone:'✧',end_portal_frame:'◉',end_portal:'✦',chest:'▣',dragon_egg:'●',red_flower:'✿',yellow_flower:'✿',cave_mushroom:'♣',bow:'⌒',arrow:'➶',ender_eye:'◉',ender_pearl:'●',flint_steel:'♨',tnt:'▣',diamond:'◆',emerald:'♦',iron_ingot:'▰',gold_ingot:'▰'};if(m[t])return m[t];if(t.includes('sword'))return '⚔';if(t.includes('pickaxe'))return '⛏';if(t.includes('axe'))return '🪓';if(t.includes('shovel'))return '⚒';if(t.startsWith('spawn_egg'))return '🥚';if(t.includes('helmet')||t.includes('chestplate')||t.includes('leggings')||t.includes('boots'))return '⛨';if(t.includes('ore'))return '◈';if(t.includes('leaves'))return '♣';return '▪';}
function updateHotbar(){buildHeldItem();ui.hotbar.innerHTML='';hot.forEach((t,i)=>{const d=document.createElement('button');d.className='slot'+(selected===i?' selected':'');d.innerHTML=`<span class="swatch" style="--c:#${blockDefs[t].color.toString(16).padStart(6,'0')}">${itemGlyph(t)}</span><small>${i+1}</small><b>${blockDefs[t].name}</b><em>${mode==='creative'?'∞':(inventory[t]||0)}</em>`;d.onclick=()=>{selected=i;updateHotbar();};ui.hotbar.append(d);});}
function nearbyCraftingTable(){
 const px=Math.floor(camera.position.x),py=Math.floor(camera.position.y-1),pz=Math.floor(camera.position.z);
 for(const [key,type] of blocks){if(type!=='crafting_table')continue;const [x,y,z]=key.split(',').map(Number);if(Math.abs(x-px)<=4&&Math.abs(y-py)<=3&&Math.abs(z-pz)<=4)return true;}
 return false;
}
function renderInventory(){
 ui.invGrid.innerHTML='';
 ui.invGrid.className='inventory-layout '+(mode==='creative'?'creative-layout':'survival-layout');
 const makeSlot=(item,count,small='')=>{
  const b=document.createElement('button');b.className='mc-slot'+(item?' filled':'');b.title=item?(blockDefs[item]?.name||item):'Ô trống';
  if(item){b.draggable=true;b.dataset.item=item;b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',item);e.dataTransfer.setData('application/x-voxel-count',String(count||0));e.dataTransfer.effectAllowed='move';});}
  b.addEventListener('click',e=>{if(b.dataset.equip)return;if(e.shiftKey&&item&&mode==='survival'){hot[selected]=item;updateHotbar();toast('Đã chuyển nhanh '+(blockDefs[item]?.name||item)+' vào ô đang chọn');return;}clickInventoryStack(item,count,e.button);});
  b.addEventListener('dblclick',e=>{e.preventDefault();if(item&&mode==='survival'){toast('Đã gom '+(inventory[item]||0)+' '+(blockDefs[item]?.name||item)+' vào một chồng');renderInventory();}});
  b.addEventListener('contextmenu',e=>{e.preventDefault();clickInventoryStack(item,count,2);});
  b.addEventListener('dragover',e=>e.preventDefault());
  b.addEventListener('drop',e=>{e.preventDefault();const t=e.dataTransfer.getData('text/plain');if(!t||!blockDefs[t])return;if(mode==='creative'){hot[selected]=t;}else if(t===item){toast('Các vật phẩm cùng loại đã được gộp');}else{hot[selected]=t;}updateHotbar();renderInventory();});

  if(item){const def=blockDefs[item]||{color:0x999999,name:item};b.innerHTML='<span class="mc-swatch" style="--c:#'+def.color.toString(16).padStart(6,'0')+'">'+itemGlyph(item)+'</span><small class="mc-count">'+(count>1?count:'')+'</small>';}
  else b.innerHTML='<span class="mc-empty"></span>';
  return b;
 };
 const itemButton=(t,creative=false)=>{
  const b=document.createElement('button');b.className='mc-item';const def=blockDefs[t]||{name:t,color:0x999999};
  b.innerHTML='<span class="mc-swatch" style="--c:#'+def.color.toString(16).padStart(6,'0')+'">'+itemGlyph(t)+'</span><span class="mc-item-name">'+def.name+'</span><small>'+(creative?'∞':(inventory[t]||0))+'</small>';
  b.title=def.name;b.draggable=true;b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',t);e.dataTransfer.effectAllowed='copy';});b.onclick=()=>{
   if(itemSlots[t]){
    if(mode==='survival'&&(inventory[t]||0)<=0)return toast('Bạn chưa có '+def.name);
    const slot=itemSlots[t];if(equipment[slot]&&mode==='survival')inventory[equipment[slot]]=(inventory[equipment[slot]]||0)+1;
    equipment[slot]=t;if(mode==='survival')inventory[t]--;renderInventory();toast('Đã trang bị '+def.name);return;
   }
   if(mode==='survival'&&(inventory[t]||0)<=0)return toast('Bạn không có '+def.name);
   hot[selected]=t;updateHotbar();toast('Đã chọn '+def.name);
  };return b;
 };
 const makeGrid=(items,limit)=>{
  const grid=document.createElement('div');grid.className='mc-slot-grid';
  for(let i=0;i<limit;i++){const t=items[i];const count=t?(mode==='creative'?1:(inventory[t]||0)):0;const s=makeSlot(t,count);if(t){s.onclick=()=>{hot[selected]=t;updateHotbar();toast('Đã chọn '+(blockDefs[t]?.name||t));};}grid.append(s);}return grid;
 };
 if(mode==='survival'){
  const left=document.createElement('section');left.className='mc-survival-left';
  left.innerHTML='<div class="mc-section-title">NHÂN VẬT</div><div class="mc-avatar-area"><div class="mc-armor-column"><div class="mc-armor-label">MŨ</div><div class="mc-armor-slot" data-equip="helmet"></div><div class="mc-armor-label">ÁO</div><div class="mc-armor-slot" data-equip="chestplate"></div><div class="mc-armor-label">QUẦN</div><div class="mc-armor-slot" data-equip="leggings"></div><div class="mc-armor-label">ỦNG</div><div class="mc-armor-slot" data-equip="boots"></div></div><div class="mc-player-preview"><div class="mc-player-head"></div><div class="mc-player-body"></div><div class="mc-player-legs"><i></i><i></i></div></div></div><div class="mc-section-title">CHẾ TẠO 2 × 2</div><div class="mc-craft-mini"><div class="mc-mini-grid"></div><span class="mc-craft-arrow">➜</span><div class="mc-slot mc-output">?</div></div>';
  const right=document.createElement('section');right.className='mc-survival-right';
  right.innerHTML='<div class="mc-section-title">TÚI ĐỒ</div><div class="mc-slot-grid mc-main-slots"></div><div class="mc-section-title mc-hotbar-title">HOTBAR</div><div class="mc-slot-grid mc-player-hotbar"></div><div class="mc-section-title">VẬT PHẨM ĐANG CÓ</div><div class="mc-items-list"></div>';
  ui.invGrid.append(left,right);
  const armorNames=[['helmet','Mũ'],['chestplate','Áo'],['leggings','Quần'],['boots','Ủng']];
  left.querySelectorAll('[data-equip]').forEach(el=>{const slot=el.dataset.equip,t=equipment[slot];if(t){el.innerHTML='<span class="mc-swatch" style="--c:#'+blockDefs[t].color.toString(16).padStart(6,'0')+'"></span>';el.title=blockDefs[t].name;}else el.textContent='+';el.onclick=()=>{if(t){inventory[t]=(inventory[t]||0)+1;equipment[slot]=null;renderInventory();}};});
  const owned=Object.keys(inventory).filter(t=>(inventory[t]||0)>0);
  const main=right.querySelector('.mc-main-slots');owned.slice(0,27).forEach(t=>main.append(makeSlot(t,inventory[t])));for(let i=owned.length;i<27;i++)main.append(makeSlot(null,0));
  const hb=right.querySelector('.mc-player-hotbar');for(let i=0;i<9;i++){const t=hot[i];const sl=makeSlot(t,t?(inventory[t]||0):0);sl.onclick=()=>{selected=i;updateHotbar();};hb.append(sl);}
  const list=right.querySelector('.mc-items-list');owned.forEach(t=>list.append(itemButton(t)));
  const mini=left.querySelector('.mc-mini-grid');for(let i=0;i<4;i++)mini.append(makeSlot(null,0));
  left.querySelector('.mc-output').textContent='→';
 }else{
  const left=document.createElement('section');left.className='mc-creative-player';
  left.innerHTML='<div class="mc-section-title">INVENTORY</div><div class="mc-creative-player-preview"><div class="mc-player-head"></div><div class="mc-player-body"></div><div class="mc-player-legs"><i></i><i></i></div></div><div class="mc-section-title">HOTBAR</div><div class="mc-slot-grid mc-creative-hotbar"></div><div class="mc-section-title">KHO NGƯỜI CHƠI · 27 Ô</div><div class="mc-slot-grid mc-creative-main"></div>';
  const right=document.createElement('section');right.className='mc-creative-catalog';
  right.innerHTML='<div class="mc-section-title">TẤT CẢ KHỐI & VẬT PHẨM</div><input class="mc-search" type="search" placeholder="Tìm khối hoặc vật phẩm..."><div class="mc-category-row"><button data-cat="all" class="active">Tất cả</button><button data-cat="blocks">Khối</button><button data-cat="items">Vật phẩm</button><button data-cat="gear">Vũ khí & giáp</button></div><div class="mc-catalog-grid"></div>';
  ui.invGrid.append(left,right);
  const all=Object.keys(blockDefs),catalog=right.querySelector('.mc-catalog-grid');
  const drawCatalog=(filter='',cat='all')=>{catalog.innerHTML='';all.filter(t=>{const d=blockDefs[t],isGear=!!itemSlots[t]||!!weaponDamage[t]||!!toolDurability[t],isBlock=!isGear&&!['stick','apple','raw_meat','rotten_flesh','iron_ingot','gold_ingot','flint'].includes(t);return d.name.toLowerCase().includes(filter.toLowerCase())&&(cat==='all'||(cat==='gear'?isGear:cat==='blocks'?isBlock:!isBlock&&!isGear));}).forEach(t=>catalog.append(itemButton(t,true)));};
  drawCatalog();right.querySelector('.mc-search').addEventListener('input',e=>drawCatalog(e.target.value,right.querySelector('[data-cat].active')?.dataset.cat||'all'));
  right.querySelectorAll('[data-cat]').forEach(btn=>btn.onclick=()=>{right.querySelectorAll('[data-cat]').forEach(x=>x.classList.remove('active'));btn.classList.add('active');drawCatalog(right.querySelector('.mc-search').value,btn.dataset.cat);});
  const hb=left.querySelector('.mc-creative-hotbar'),main=left.querySelector('.mc-creative-main');
  for(let i=0;i<9;i++){const sl=makeSlot(hot[i],1);sl.onclick=()=>{selected=i;updateHotbar();};hb.append(sl);}
  for(let i=0;i<27;i++){const t=hot[i%9];const sl=makeSlot(t,1);sl.onclick=()=>{selected=i%9;updateHotbar();};main.append(sl);}
 }
 const recipes=[
  {name:'Que gỗ ×4',in:{planks:2},out:{stick:4}},
  {name:'Kiếm gỗ',in:{planks:2,stick:1},out:{wooden_sword:1}},{name:'Kiếm đá',in:{cobble:2,stick:1},out:{stone_sword:1}},{name:'Kiếm sắt',in:{iron_ingot:2,stick:1},out:{iron_sword:1}},{name:'Kiếm kim cương',in:{diamond:2,stick:1},out:{diamond_sword:1}},
  {name:'Cuốc chim gỗ',in:{planks:3,stick:2},out:{wooden_pickaxe:1}},{name:'Cuốc chim đá',in:{cobble:3,stick:2},out:{stone_pickaxe:1}},{name:'Cuốc chim sắt',in:{iron_ingot:3,stick:2},out:{iron_pickaxe:1}},{name:'Cuốc chim kim cương',in:{diamond:3,stick:2},out:{diamond_pickaxe:1}},
  {name:'Rìu gỗ',in:{planks:3,stick:2},out:{wooden_axe:1}},{name:'Rìu đá',in:{cobble:3,stick:2},out:{stone_axe:1}},{name:'Rìu sắt',in:{iron_ingot:3,stick:2},out:{iron_axe:1}},{name:'Rìu kim cương',in:{diamond:3,stick:2},out:{diamond_axe:1}},
  {name:'Xẻng gỗ',in:{planks:1,stick:2},out:{wooden_shovel:1}},{name:'Xẻng đá',in:{cobble:1,stick:2},out:{stone_shovel:1}},{name:'Xẻng sắt',in:{iron_ingot:1,stick:2},out:{iron_shovel:1}},{name:'Xẻng kim cương',in:{diamond:1,stick:2},out:{diamond_shovel:1}},
  {name:'Mũ sắt',in:{iron_ingot:5},out:{iron_helmet:1}},{name:'Áo giáp sắt',in:{iron_ingot:8},out:{iron_chestplate:1}},{name:'Quần giáp sắt',in:{iron_ingot:7},out:{iron_leggings:1}},{name:'Ủng sắt',in:{iron_ingot:4},out:{iron_boots:1}},
  {name:'Mũ kim cương',in:{diamond:5},out:{diamond_helmet:1}},{name:'Áo giáp kim cương',in:{diamond:8},out:{diamond_chestplate:1}},{name:'Quần kim cương',in:{diamond:7},out:{diamond_leggings:1}},{name:'Ủng kim cương',in:{diamond:4},out:{diamond_boots:1}},
  {name:'Ván gỗ ×4',in:{wood:1},out:{planks:4}},
  {name:'Ván gỗ sồi ×4',in:{oak_log:1},out:{planks:4}},
  {name:'Ván vân sam ×4',in:{spruce_log:1},out:{spruce_planks:4}},
  {name:'Ván bạch dương ×4',in:{birch_log:1},out:{birch_planks:4}},
  {name:'Ván gỗ rừng ×4',in:{jungle_log:1},out:{jungle_planks:4}},
  {name:'Ván keo ×4',in:{acacia_log:1},out:{acacia_planks:4}},
  {name:'Ván sồi đen ×4',in:{dark_oak_log:1},out:{dark_oak_planks:4}},
  {name:'Bàn chế tạo',in:{planks:4},out:{crafting_table:1}},
  {name:'Đá cuội',in:{stone:1},out:{cobble:1}},
  {name:'Gạch đá ×4',in:{stone:4},out:{stone_bricks:4},table:true},
  {name:'Gạch nung ×4',in:{clay:4},out:{bricks:4},table:true},
  {name:'Kính',in:{sand:2},out:{glass:1}},
  {name:'Rương',in:{planks:8},out:{chest:1},table:true},
  {name:'Lò nung',in:{cobble:8},out:{furnace:1},table:true},
  {name:'Giá sách',in:{planks:6},out:{bookshelf:1},table:true},
  {name:'Cửa gỗ ×3',in:{planks:6},out:{door:3},table:true},
  {name:'Cửa sập ×2',in:{planks:6},out:{trapdoor:2},table:true},
  {name:'Hàng rào ×3',in:{planks:4},out:{fence:3},table:true},
  {name:'Thang ×3',in:{wood:3},out:{ladder:3}},
  {name:'Biển báo ×3',in:{planks:6},out:{sign:3},table:true},
  {name:'Đuốc ×4',in:{coal:1,wood:1},out:{torch:4}},
  {name:'Đuốc Redstone',in:{redstone_dust:1,wood:1},out:{redstone_torch:1}},
  {name:'Khối sắt',in:{iron:9},out:{iron_block:1},table:true},
  {name:'Khối vàng',in:{gold:9},out:{gold_block:1},table:true},
  {name:'Khối kim cương',in:{diamond:9},out:{diamond_block:1},table:true},
  {name:'Khối Lapis',in:{lapis_lazuli:9},out:{lapis_block:1},table:true},
  {name:'Khối Emerald',in:{emerald:9},out:{emerald_block:1},table:true},
  {name:'Bí ngô phát sáng',in:{pumpkin:1,torch:1},out:{jack_o_lantern:1}},
  {name:'TNT',in:{sand:4,coal:4},out:{tnt:1},table:true},
  {name:'Bật lửa',in:{iron:1,flint:1},out:{flint_steel:1},table:true},
  {name:'Máy phát nhạc',in:{planks:8,diamond:1},out:{jukebox:1},table:true},
  {name:'Máy bắn',in:{cobble:7,redstone_dust:1},out:{dispenser:1},table:true},
  {name:'Piston',in:{planks:3,cobble:4,iron:1,redstone_dust:1},out:{piston:1},table:true}
 ];
 ui.craftList.innerHTML='';
 recipes.forEach(recipe=>{
  const needs=Object.entries(recipe.in).map(([id,n])=>n+' '+(blockDefs[id]?.name||id)).join(' + ');
  const gives=Object.entries(recipe.out).map(([id,n])=>n+' '+blockDefs[id].name).join(', ');
  const b=document.createElement('button');b.className='recipe';b.textContent=recipe.name+' | '+needs+' → '+gives+(recipe.table?' • cần Bàn chế tạo':'');
  b.onclick=()=>{
   if(mode==='survival'&&recipe.table&&!nearbyCraftingTable()){toast('Hãy đặt Bàn chế tạo gần bạn để dùng công thức này');return;}
   if(mode==='survival'&&!Object.entries(recipe.in).every(([id,n])=>(inventory[id]||0)>=n)){toast('Không đủ nguyên liệu');return;}
   if(mode==='survival')for(const [id,n] of Object.entries(recipe.in))inventory[id]-=n;
   for(const [id,n] of Object.entries(recipe.out))inventory[id]=(inventory[id]||0)+n;
   renderInventory();updateHotbar();toast('Đã chế tạo: '+recipe.name);
  };
  ui.craftList.append(b);
 });
}
function openInventory(){if(invOpen)return;inventoryViewQuaternion=camera.quaternion.clone();inventoryViewPosition=camera.position.clone();invOpen=true;paused=false;ui.pause?.classList.add('hidden');ui.inventory.classList.remove('hidden');renderInventory();if(!isTouchDevice&&controls.isLocked)controls.unlock();}
function closeInventory(){if(!invOpen)return;invOpen=false;ui.inventory.classList.add('hidden');if(inventoryViewQuaternion)camera.quaternion.copy(inventoryViewQuaternion);if(inventoryViewPosition)camera.position.copy(inventoryViewPosition);camera.updateMatrixWorld(true);if(gameStarted&&!isTouchDevice){ui.pause?.classList.add('hidden');controls.lock();}cursorStack=null;inventoryViewQuaternion=null;inventoryViewPosition=null;}
function updateDroppedItems(dt){
 for(let i=droppedItems.length-1;i>=0;i--){
  const d=droppedItems[i];d.life-=dt;d.velocity.y-=18*dt;d.mesh.position.addScaledVector(d.velocity,dt);
  if(d.mesh.position.y<d.groundY+.18){d.mesh.position.y=d.groundY+.18;d.velocity.y=Math.max(0,d.velocity.y)*-.18;d.velocity.x*=.78;d.velocity.z*=.78;}
  d.mesh.rotation.y+=dt*1.8;d.mesh.position.y+=Math.sin(clock.elapsedTime*4+d.phase)*.0015;
  if(mode==='survival'&&d.mesh.position.distanceTo(camera.position)<1.55){inventory[d.item]=(inventory[d.item]||0)+d.count;scene.remove(d.mesh);droppedItems.splice(i,1);updateHotbar();if(invOpen)renderInventory();sound(620,.045);continue;}
  if(d.life<=0){scene.remove(d.mesh);droppedItems.splice(i,1);}
 }
}
function spawnDroppedItem(item,count=1){
 if(!item||!blockDefs[item]||count<=0)return;
 const color=blockDefs[item].color??0xaaaaaa,geometry=new THREE.BoxGeometry(.28,.28,.28),material=new THREE.MeshStandardMaterial({color,roughness:.82});
 const mesh=new THREE.Mesh(geometry,material);mesh.position.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(1.15));mesh.position.y-=.2;
 mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
 const forward=camera.getWorldDirection(new THREE.Vector3());const groundY=heightAt(mesh.position.x,mesh.position.z);
 droppedItems.push({item,count,mesh,groundY,life:180,phase:Math.random()*6,velocity:new THREE.Vector3(forward.x*2.2,2.4,forward.z*2.2)});
}
function updateCursorLabel(){
 let label=ui.invGrid.querySelector('.mc-cursor-stack');
 if(!cursorStack){label?.remove();return;}
 if(!label){label=document.createElement('div');label.className='mc-cursor-stack';ui.invGrid.append(label);}
 label.textContent='ĐANG CẦM: '+(blockDefs[cursorStack.item]?.name||cursorStack.item)+' × '+cursorStack.count+' · nhấp ô để đặt';
}
function clickInventoryStack(item,count,button=0){
 if(mode==='creative'){if(item){hot[selected]=item;updateHotbar();}return;}
 if(!cursorStack){
  if(!item||count<=0)return;
  const take=button===2?Math.ceil(count/2):count;
  inventory[item]=Math.max(0,(inventory[item]||0)-take);if(!inventory[item])delete inventory[item];
  cursorStack={item,count:take};
 }else if(!item||item===cursorStack.item){
  const current=inventory[cursorStack.item]||0,space=Math.max(0,64-current),put=button===2?Math.min(1,cursorStack.count):Math.min(space,cursorStack.count);
  if(put){inventory[cursorStack.item]=current+put;cursorStack.count-=put;if(!cursorStack.count)cursorStack=null;}
 }else{
  const oldCount=inventory[item]||0;inventory[item]=cursorStack.count;cursorStack={item,count:oldCount};if(!oldCount)cursorStack=null;
 }
 renderInventory();updateHotbar();updateCursorLabel();
}
function selectedBlock(){return hot[selected];}
let heldRig=null,heldToolGroup=null,heldSwing=0,heldWalk=0,bowCharging=false,bowChargeStart=0;const arrows=[];
function buildHeldItem(){if(heldRig)camera.remove(heldRig);heldRig=new THREE.Group();heldRig.position.set(.42,-.36,-.62);heldRig.rotation.set(-.12,-.18,.12);const skin=new THREE.MeshStandardMaterial({color:0xc58b68}),sleeve=new THREE.MeshStandardMaterial({color:0x3975a8}),wood=new THREE.MeshStandardMaterial({color:0x8a5a32}),metal=new THREE.MeshStandardMaterial({color:0xc8d0d4,metalness:.62,roughness:.32});const arm=new THREE.Mesh(new THREE.BoxGeometry(.16,.38,.16),sleeve);arm.position.set(-.04,-.08,.02);heldRig.add(arm);const hand=new THREE.Mesh(new THREE.BoxGeometry(.15,.15,.16),skin);hand.position.set(-.04,-.29,-.01);heldRig.add(hand);const item=selectedBlock();if(item&&item.includes('_sword')){const grip=new THREE.Mesh(new THREE.BoxGeometry(.07,.25,.07),wood);grip.position.set(.02,-.13,-.2);grip.rotation.z=-.25;heldRig.add(grip);const blade=new THREE.Mesh(new THREE.BoxGeometry(.12,.55,.045),item.startsWith('diamond')?new THREE.MeshStandardMaterial({color:0x55e9df,metalness:.7}):metal);blade.position.set(.02,.25,-.22);blade.rotation.z=-.25;heldRig.add(blade);const guard=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.09),wood);guard.position.set(.02,-.01,-.2);heldRig.add(guard);}else if(item&&item.includes('_pickaxe')){const shaft=new THREE.Mesh(new THREE.BoxGeometry(.075,.65,.075),wood);shaft.rotation.z=-.45;shaft.position.set(.03,.04,-.2);heldRig.add(shaft);const head=new THREE.Mesh(new THREE.BoxGeometry(.55,.12,.13),metal);head.rotation.z=-.45;head.position.set(.17,.28,-.2);heldRig.add(head);}else if(item&&item.includes('_axe')){const shaft=new THREE.Mesh(new THREE.BoxGeometry(.075,.62,.075),wood);shaft.rotation.z=-.35;shaft.position.set(.03,.02,-.2);heldRig.add(shaft);const head=new THREE.Mesh(new THREE.BoxGeometry(.23,.34,.12),metal);head.position.set(.22,.22,-.2);heldRig.add(head);}else if(item&&item.includes('_shovel')){const shaft=new THREE.Mesh(new THREE.BoxGeometry(.075,.65,.075),wood);shaft.rotation.z=-.35;shaft.position.set(.02,.02,-.2);heldRig.add(shaft);const blade=new THREE.Mesh(new THREE.BoxGeometry(.22,.28,.09),metal);blade.position.set(.18,.3,-.2);heldRig.add(blade);}else if(item==='bow'){const bow=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,6,12,Math.PI),wood);bow.rotation.z=Math.PI/2;bow.position.set(.1,.04,-.2);heldRig.add(bow);const string=new THREE.Mesh(new THREE.BoxGeometry(.015,.5,.015),metal);string.position.set(.1,.04,-.2);heldRig.add(string);}else if(item==='flint_steel'){const lighter=new THREE.Mesh(new THREE.BoxGeometry(.16,.22,.09),metal);lighter.position.set(.06,-.06,-.2);heldRig.add(lighter);}else if(item.startsWith('spawn_egg_')){const egg=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:blockDefs[item].color,roughness:.28}));egg.position.set(.06,.02,-.2);heldRig.add(egg);}else if(item==='ender_eye'){const eye=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshStandardMaterial({color:0x58c77c,emissive:0x174d26}));eye.position.set(.08,.02,-.2);heldRig.add(eye);}camera.add(heldRig);}
function animateHeldItem(dt){if(!heldRig)return;const moving=(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD)?1:0;heldWalk+=dt*(moving?10:3);heldRig.position.y=-.36+Math.sin(heldWalk)*.018*moving;heldRig.rotation.x=-.12+Math.sin(heldWalk)*.025*moving;if(heldSwing>0){heldSwing=Math.max(0,heldSwing-dt*5);heldRig.rotation.x-=Math.sin((1-heldSwing)*Math.PI)*.95;heldRig.rotation.z+=Math.sin((1-heldSwing)*Math.PI)*.35;}}
function shootArrow(power){if(mode==='survival'&&(inventory.arrow||0)<1){toast('Bạn cần mũi tên!');return;}if(mode==='survival')inventory.arrow--;const dir=camera.getWorldDirection(new THREE.Vector3()).normalize();const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.55,5),new THREE.MeshStandardMaterial({color:0x8a633c,metalness:.2}));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);mesh.position.copy(camera.position).addScaledVector(dir,.8);scene.add(mesh);arrows.push({mesh,velocity:dir.multiplyScalar(12+power*16),life:5,damage:4+power*10});updateHotbar();sound(420,.06);}
function updateArrows(dt){for(let i=arrows.length-1;i>=0;i--){const a=arrows[i];a.life-=dt;a.velocity.y-=5*dt;a.mesh.position.addScaledVector(a.velocity,dt);a.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),a.velocity.clone().normalize());let hitMob=null;for(const mob of mobs){const p=mob.position.clone().add(new THREE.Vector3(0,1,0));if(p.distanceTo(a.mesh.position)<.72){hitMob=mob;break;}}if(hitMob){hitMob.userData.hp-=a.damage;toast('Tên trúng mục tiêu: '+a.damage+' sát thương');if(hitMob.userData.hp<=0){scene.remove(hitMob);mobs.splice(mobs.indexOf(hitMob),1);}a.life=0;}if(endDragon&&dimension==='end'&&a.mesh.position.distanceTo(endDragon.position)<1.6){if(!endCrystals.length){endDragon.userData.hp-=a.damage*(Math.abs(a.mesh.position.y-endDragon.position.y)<.8?3:1);toast('Mũi tên trúng rồng End!');if(endDragon.userData.hp<=0)defeatEndDragon();}else toast('Rồng vẫn được End Crystal bảo vệ!');a.life=0;}if(a.life<=0){scene.remove(a.mesh);arrows.splice(i,1);}}}
function getTarget(){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hits=raycaster.intersectObjects([...Object.values(meshes),...specialTorchObjects,...specialPlantObjects],true);if(!hits.length)return null;const h=hits[0];let o=h.object;while(o&&!o.userData.type)o=o.parent;if(!o)return null;const type=o.userData.type;if(o.userData.x!==undefined)return {x:o.userData.x,y:o.userData.y,z:o.userData.z,type,normal:h.face.normal.clone(),point:h.point};const p=meshIds[type]?.[h.instanceId];if(!p)return null;return {x:p.x,y:p.y,z:p.z,type,normal:h.face.normal.clone(),point:h.point};}
function wearTool(item){if(!toolDurability[item]||mode==='creative')return;durability[item]=(durability[item]??toolDurability[item])-1;if(durability[item]<=0){inventory[item]=Math.max(0,(inventory[item]||0)-1);durability[item]=toolDurability[item];toast('Công cụ đã hỏng: '+blockDefs[item].name);updateHotbar();}}
function mine(){
 raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const mobHits=raycaster.intersectObjects(mobs,true);
 if(dimension==='end'){const crystalHit=raycaster.intersectObjects(endCrystals,true)[0];if(crystalHit){let crystal=crystalHit.object;while(crystal.parent&&!crystal.userData.type)crystal=crystal.parent;const idx=endCrystals.indexOf(crystal);if(idx>=0){const pos=crystal.position.clone();scene.remove(crystal);endCrystals.splice(idx,1);const blast=new THREE.Mesh(new THREE.SphereGeometry(1.6,12,8),new THREE.MeshBasicMaterial({color:0xffb5ff,transparent:true,opacity:.7}));blast.position.copy(pos);scene.add(blast);setTimeout(()=>scene.remove(blast),300);if(pos.distanceTo(camera.position)<4){health=Math.max(0,health-4);updateStats();toast('End Crystal phát nổ!');}toast('Đã phá End Crystal ('+(12-endCrystals.length)+'/12)');return;}}if(endDragon){const dh=raycaster.intersectObject(endDragon,true)[0];if(dh){if(endCrystals.length){toast('Rồng được bảo vệ! Hãy phá hết End Crystal.');return;}const weapon=selectedBlock(),damage=(weaponDamage[weapon]||2)*(dh.object.userData.dragonHead?3:1);endDragon.userData.hp-=damage;heldSwing=1;toast((dh.object.userData.dragonHead?'Đánh trúng đầu rồng! ':'')+'-'+damage+' HP • '+Math.max(0,endDragon.userData.hp));if(endDragon.userData.hp<=0)defeatEndDragon();return;}}}
 if(mobHits.length){heldSwing=1;let mob=mobHits[0].object;while(mob.parent&&!mob.userData.type)mob=mob.parent;if(mob.userData.type){const type=mob.userData.type,weapon=selectedBlock(),damage=weaponDamage[weapon]||2;mob.userData.hp-=damage;wearTool(weapon);toast('Sát thương '+damage+' • còn '+Math.max(0,mob.userData.hp)+' HP');if(mob.userData.hp<=0){scene.remove(mob);const idx=mobs.indexOf(mob);if(idx>=0)mobs.splice(idx,1);if(mode==='survival'){const drop=type==='zombie'?'rotten_flesh':'raw_meat';inventory[drop]=(inventory[drop]||0)+1;}updateHotbar();toast('Đã hạ '+type);sound(110,.12);}return;}}
 if(!currentHit)return;const {x,y,z,type}=currentHit;if(type==='tnt'){igniteTNT(x,y,z);return;}if(type==='bedrock'&&mode==='survival')return;const heldTool=selectedBlock(),requiredTool=['stone','cobble','coal','iron','gold','diamond','redstone_ore','lapis_ore','emerald_ore','obsidian','netherrack','quartz_ore'].includes(type)?'pickaxe':['wood','oak_log','spruce_log','birch_log','jungle_log','acacia_log','dark_oak_log','leaves','spruce_leaves','birch_leaves','jungle_leaves','acacia_leaves','dark_oak_leaves','planks','spruce_planks','birch_planks','jungle_planks','acacia_planks','dark_oak_planks'].includes(type)?'axe':['dirt','sand','gravel','clay','snow','soul_sand'].includes(type)?'shovel':null,canHarvest=!requiredTool||heldTool.endsWith('_'+requiredTool);del(x,y,z);onlineSendBlock('remove',x,y,z);if(mode==='survival'&&canHarvest){if(requiredTool)wearTool(heldTool);const drops={redstone_ore:['redstone_dust',4],lapis_ore:['lapis_lazuli',4],emerald_ore:['emerald',1],leaves:['apple',0]};const drop=drops[type];if(drop)inventory[drop[0]]=(inventory[drop[0]]||0)+drop[1];else if(type==='gravel'&&Math.random()<.18)inventory.flint=(inventory.flint||0)+1;else inventory[type]=(inventory[type]||0)+1;}rebuildMeshes();updateHotbar();sound(160,.06);toast(mode==='survival'&&requiredTool&&!canHarvest?'Cần '+(requiredTool==='pickaxe'?'cuốc chim':requiredTool==='axe'?'rìu':'xẻng')+' để thu thập khối này':'Đã phá '+blockDefs[type].name);}
function place(){const held=selectedBlock();if(held.startsWith('spawn_egg_')){const mobType=held.slice(10);if(mode==='survival'&&(inventory[held]||0)<1){toast('Bạn không có '+blockDefs[held].name);return;}if(!currentHit){toast('Hãy nhắm vào mặt đất để thả trứng sinh vật.');return;}const sx=currentHit.x+Math.round(currentHit.normal.x),sz=currentHit.z+Math.round(currentHit.normal.z),sy=dimension==='nether'?netherHeight(sx-NETHER_OFFSET,sz)+1:dimension==='end'?2:heightAt(sx,sz)+1;createMob(mobType,sx,sy,sz);if(mode==='survival')inventory[held]--;updateHotbar();toast('Đã gọi '+blockDefs[held].name+'!');return;}if(currentHit?.type==='crafting_table'){openInventory();return;}if(currentHit?.type==='furnace'){startFurnace(currentHit.x,currentHit.y,currentHit.z);return;}if(currentHit?.type==='chest'){const chestKey=k(currentHit.x,currentHit.y,currentHit.z);if(!chestLootClaimed.has(chestKey)){chestLootClaimed.add(chestKey);inventory.ender_eye=(inventory.ender_eye||0)+12;inventory.iron_ingot=(inventory.iron_ingot||0)+5;inventory.gold_ingot=(inventory.gold_ingot||0)+3;inventory.bow=(inventory.bow||0)+1;inventory.arrow=(inventory.arrow||0)+16;for(const egg of ['spawn_egg_zombie','spawn_egg_skeleton','spawn_egg_creeper','spawn_egg_cow','spawn_egg_pig','spawn_egg_sheep','spawn_egg_chicken'])inventory[egg]=(inventory[egg]||0)+1;updateHotbar();toast('Mở rương: Mắt Ender, cung, tên và trứng sinh vật!');}else toast('Rương đã trống.');return;}if(currentHit?.type==='end_portal_frame'&&held==='ender_eye'){const eyeKey=k(currentHit.x,currentHit.y,currentHit.z);if(!endEyeFrames.has(eyeKey)){if(mode==='survival'&&(inventory.ender_eye||0)<1){toast('Bạn cần Mắt Ender!');return;}endEyeFrames.add(eyeKey);if(mode==='survival')inventory.ender_eye--;rebuildMeshes();updateHotbar();toast('Đã lắp Mắt Ender ('+endEyeFrames.size+'/12)');if(endEyeFrames.size>=12)activateEndPortal(currentHit.x,currentHit.y,currentHit.z);}return;}if(weaponDamage[held]||toolDurability[held]||itemSlots[held]||held==='stick'||held==='bow'||held.startsWith('spawn_egg_')||held==='ender_eye'||held==='arrow'){toast('Không thể đặt vật phẩm này.');return;}if(held==='flint_steel'&&currentHit){if(currentHit.type==='tnt'){igniteTNT(currentHit.x,currentHit.y,currentHit.z);return;}const fx=currentHit.x+Math.round(currentHit.normal.x),fy=currentHit.y+Math.round(currentHit.normal.y),fz=currentHit.z+Math.round(currentHit.normal.z);if(['wood','oak_log','spruce_log','birch_log','jungle_log','acacia_log','dark_oak_log','leaves','spruce_leaves','birch_leaves','jungle_leaves','acacia_leaves','dark_oak_leaves'].includes(get(fx,fy-1,fz))||get(fx,fy-1,fz)==='netherrack'){put(fx,fy,fz,'fire');fireTimers.set(k(fx,fy,fz),8);rebuildMeshes();toast('Đã châm lửa!');}return;}if(mode==='survival'&&['apple','raw_meat','rotten_flesh'].includes(held)&&controls.isLocked){if((inventory[held]||0)<=0){toast('Bạn không có '+blockDefs[held].name);return;}if(held==='rotten_flesh'){hunger=Math.min(20,hunger+2);health=Math.max(0,health-1);}else hunger=Math.min(20,hunger+(held==='apple'?4:3));inventory[held]--;updateStats();updateHotbar();toast('Đã ăn '+blockDefs[held].name);return;}if(!currentHit)return;const n=currentHit.normal;const x=currentHit.x+Math.round(n.x),y=currentHit.y+Math.round(n.y),z=currentHit.z+Math.round(n.z),existing=get(x,y,z),t=selectedBlock();if(existing==='water'&&t==='lava'){put(x,y,z,'obsidian');onlineSendBlock('put',x,y,z,'obsidian');rebuildMeshes();toast('Dung nham gặp nước: tạo hắc diện thạch!');return;}if(existing==='lava'&&t==='water'){put(x,y,z,'stone');onlineSendBlock('put',x,y,z,'stone');rebuildMeshes();toast('Nước gặp dung nham: tạo đá!');return;}if(existing)return;if(Math.abs(camera.position.x-x)<.8&&Math.abs(camera.position.z-z)<.8&&camera.position.y>y&&camera.position.y<y+2)return;if(mode==='survival'&&(inventory[t]||0)<=0){toast('Hết '+blockDefs[t].name);return;}put(x,y,z,t);onlineSendBlock('put',x,y,z,t);if(mode==='survival')inventory[t]--;rebuildMeshes();updateHotbar();sound(240,.05);}

function startFurnace(x,y,z){
 const key=k(x,y,z);if(furnaceJobs.has(key)){toast('Lò nung đang hoạt động');return;}
 let ore=null,out=null;if((inventory.iron||0)>0){ore='iron';out='iron_ingot';}else if((inventory.gold||0)>0){ore='gold';out='gold_ingot';}
 if(!ore){toast('Cần quặng sắt hoặc vàng trong túi đồ');return;}if((inventory.coal||0)<1){toast('Cần 1 than để đốt lò');return;}
 inventory[ore]--;inventory.coal--;furnaceJobs.set(key,{time:4,output:out});updateHotbar();toast('Đang nung '+blockDefs[ore].name+'...');
}
function findPortalFrame(x,y,z){
 for(let oy=y-4;oy<=y;oy++)for(let ox=x-3;ox<=x;ox++)for(let oz=z-3;oz<=z;oz++)for(const axis of ['z','x']){
  let ok=true;for(let a=0;a<4&&ok;a++)for(let b=0;b<5;b++){const xx=axis==='z'?ox+a:ox,zz=axis==='z'?oz:oz+a,frame=a===0||a===3||b===0||b===4;if(frame?get(xx,oy+b,zz)!=='obsidian':!!get(xx,oy+b,zz)){ok=false;break;}}
  if(ok)return{x:ox,y:oy,z:oz,axis};
 }return null;
}
function activatePortal(){
 if(selectedBlock()!=='flint_steel'){toast('Hãy chọn bật lửa trước!');return;}
 if(!currentHit||currentHit.type!=='obsidian'){toast('Hãy ngắm vào một khối Obsidian của khung cổng!');return;}
 const f=findPortalFrame(currentHit.x,currentHit.y,currentHit.z);
 if(!f){toast('Khung cổng chưa đúng: cần Obsidian 4×5, giữa trống 2×3!');return;}
 showPortal(f);portalCooldown=false;portalCharge=0;toast('Đã bật cổng Nether! Đi vào cổng 5 giây để dịch chuyển.');
}
function showPortal(f){if(portalGroup)scene.remove(portalGroup);portalFrame=f;const g=new THREE.Group(),p=new THREE.Mesh(new THREE.PlaneGeometry(1.94,2.94),new THREE.MeshBasicMaterial({color:0x922fe0,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}));p.position.set(f.x+2,f.y+2.5,f.z+.5);if(f.axis==='x'){p.position.set(f.x+.5,f.y+2.5,f.z+2);p.rotation.y=Math.PI/2;}g.add(p);g.add(new THREE.PointLight(0x963cff,4,12));g.children[1].position.copy(p.position);scene.add(g);portalGroup=g;}
function portalInside(){if(!portalFrame)return false;const f=portalFrame,px=camera.position.x,py=camera.position.y-1,pz=camera.position.z;return f.axis==='z'?Math.abs(px-f.x-2)<1.25&&Math.abs(pz-f.z-.5)<1.1&&py>f.y+.5&&py<f.y+4.3:Math.abs(px-f.x-.5)<1.1&&Math.abs(pz-f.z-2)<1.25&&py>f.y+.5&&py<f.y+4.3;}
function activateEndPortal(x,y,z){const cx=Math.floor((x-5)/16)*16+11,cz=Math.floor((z-5)/16)*16+11,py=y-1;for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)put(cx+dx,py,cz+dz,'end_portal');endPortalPos={x:cx,y:py,z:cz};endPortalActive=true;if(endPortalVisual)scene.remove(endPortalVisual);const mat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform float uTime;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p);float swirl=sin(atan(p.y,p.x)*5.0+r*34.0-uTime*2.2)*.5+.5;float rings=smoothstep(.48,.05,r);vec3 c=mix(vec3(.002,.003,.012),vec3(.035,.012,.085),swirl*.55);c+=vec3(.025,.008,.06)*rings;float stars=step(.992,fract(sin(dot(floor(vUv*vec2(72.0,48.0)),vec2(12.9898,78.233)))*43758.5453+uTime*.08));c+=vec3(.45,.62,1.0)*stars*.8;gl_FragColor=vec4(c,1.0);}`,side:THREE.DoubleSide,depthWrite:true});endPortalVisual=new THREE.Mesh(new THREE.PlaneGeometry(3,3),mat);endPortalVisual.rotation.x=-Math.PI/2;endPortalVisual.position.set(cx+.5,py+1.025,cz+.5);endPortalVisual.renderOrder=3;scene.add(endPortalVisual);rebuildMeshes();toast('CỔNG END ĐÃ MỞ! Hãy bước vào vùng cổng.');sound(180,.5);}
function enterEnd(){endReturnPosition={x:camera.position.x,y:camera.position.y,z:camera.position.z};dimension='end';for(const mob of mobs)scene.remove(mob);mobs.length=0;camera.position.set(END_OFFSET,9,0);endDragonDefeated=false;endCrystals.length=0;dragonFireballs.length=0;endDragonAttackClock=0;ensureChunks();createEndArena();createEndDragon();rebuildMeshes();toast('THE END — Hãy phá 12 End Crystal!');}
function createEndArena(){for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.round(Math.cos(a)*15),z=Math.round(Math.sin(a)*15),h=5+(i%4)*2;for(let y=2;y<2+h;y++)put(END_OFFSET+x,y,z,'obsidian');const crystal=new THREE.Group();const core=new THREE.Mesh(new THREE.OctahedronGeometry(.62,0),new THREE.MeshStandardMaterial({color:0xf3caff,emissive:0xc35cff,emissiveIntensity:1.8,metalness:.25,roughness:.18}));crystal.add(core);const ring=new THREE.Mesh(new THREE.TorusGeometry(.78,.045,6,16),new THREE.MeshBasicMaterial({color:0xd99cff}));ring.rotation.x=Math.PI/2;crystal.add(ring);crystal.position.set(END_OFFSET+x,2+h+.9,z);crystal.userData={type:'end_crystal',index:i};scene.add(crystal);endCrystals.push(crystal);}rebuildMeshes();}
function createEndDragon(){const g=new THREE.Group(),black=new THREE.MeshStandardMaterial({color:0x17131f,roughness:.55}),eye=new THREE.MeshStandardMaterial({color:0xff385d,emissive:0xff143d,emissiveIntensity:1.8});const part=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;};part(new THREE.BoxGeometry(1.7,.9,2.8),black,0,0,0);const head=part(new THREE.BoxGeometry(1.05,.8,1.05),black,0,.35,1.9);head.userData.dragonHead=true;for(const sx of [-.32,.32]){const e=part(new THREE.SphereGeometry(.12,8,6),eye,sx,.55,2.42);e.userData.dragonHead=true;}const neck=part(new THREE.CylinderGeometry(.32,.52,2.4,8),black,0,.35,1.15);neck.rotation.x=Math.PI/2;for(let i=0;i<6;i++){const tail=part(new THREE.ConeGeometry(.32-i*.035,1.15,6),black,0,-.1,-1.6-i*.82);tail.rotation.x=-Math.PI/2;}const wings=[];for(const side of [-1,1]){const wing=new THREE.Group();const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(side*4,1.2);shape.lineTo(side*3.1,-1.7);shape.lineTo(side*.5,-.8);shape.lineTo(0,0);const web=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color:0x3d2457,side:THREE.DoubleSide,transparent:true,opacity:.92}));wing.add(web);wing.position.set(side*.65,.25,-.15);g.add(wing);wings.push(wing);}g.userData={type:'end_dragon',hp:200,phase:0,head,wings};g.position.set(END_OFFSET,10,-14);scene.add(g);endDragon=g;}
function endDragonTick(dt){if(dimension!=='end'||!endDragon)return;const d=endDragon.userData;endDragonBumpCooldown=Math.max(0,endDragonBumpCooldown-dt);d.phase+=dt;d.wings.forEach((w,i)=>w.rotation.z=Math.sin(d.phase*5+i)*.55*(i?1:-1));endDragonAttackClock+=dt;endDragonSwoop=Math.max(0,endDragonSwoop-dt);const angle=d.phase*.32;let tx=END_OFFSET+Math.cos(angle)*13,tz=Math.sin(angle)*13,ty=11+Math.sin(d.phase*1.6)*2;if(endDragonSwoop>0){tx=camera.position.x+(camera.position.x-endDragon.position.x)*.4;tz=camera.position.z+(camera.position.z-endDragon.position.z)*.4;ty=5;}const radial=Math.hypot(tx-END_OFFSET,tz);if(radial>19){tx=END_OFFSET+(tx-END_OFFSET)/radial*19;tz=tz/radial*19;}endDragon.position.lerp(new THREE.Vector3(tx,ty,tz),Math.min(1,dt*(endDragonSwoop>0?1.6:.65)));if(endDragonSwoop>0&&endDragon.position.distanceTo(camera.position)<1.9&&endDragonBumpCooldown<=0){endDragonBumpCooldown=1.2;health=Math.max(0,health-4);updateStats();toast('Rồng End húc trúng bạn! -4 HP');}for(let ci=endCrystals.length-1;ci>=0;ci--){const crystal=endCrystals[ci];if(crystal.position.distanceTo(camera.position)<1.05){const pos=crystal.position.clone();scene.remove(crystal);endCrystals.splice(ci,1);const burst=new THREE.Mesh(new THREE.SphereGeometry(1.5,12,8),new THREE.MeshBasicMaterial({color:0xffb5ff,transparent:true,opacity:.72}));burst.position.copy(pos);scene.add(burst);setTimeout(()=>scene.remove(burst),320);health=Math.max(0,health-4);updateStats();toast('Bạn chạm End Crystal: nó phát nổ! ('+(12-endCrystals.length)+'/12)');}}endDragon.rotation.y=Math.atan2(camera.position.x-endDragon.position.x,camera.position.z-endDragon.position.z);if(endDragonAttackClock>5.2){endDragonAttackClock=0;const dir=new THREE.Vector3(camera.position.x-endDragon.position.x,camera.position.y-endDragon.position.y,camera.position.z-endDragon.position.z).normalize(),orb=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),new THREE.MeshBasicMaterial({color:0x9b42ff}));orb.position.copy(endDragon.position).add(new THREE.Vector3(0,.3,0));scene.add(orb);dragonFireballs.push({mesh:orb,velocity:dir.multiplyScalar(8),life:5});endDragonSwoop=2.5;}for(let i=dragonFireballs.length-1;i>=0;i--){const f=dragonFireballs[i];f.life-=dt;f.mesh.position.addScaledVector(f.velocity,dt);if(f.mesh.position.distanceTo(camera.position)<1.2){health=Math.max(0,health-5);updateStats();const blast=new THREE.Mesh(new THREE.SphereGeometry(1.35,12,8),new THREE.MeshBasicMaterial({color:0xb45aff,transparent:true,opacity:.72}));blast.position.copy(camera.position);scene.add(blast);setTimeout(()=>scene.remove(blast),320);toast('Hỏa cầu rồng phát nổ gây 5 sát thương!');f.life=0;}if(f.life<=0){scene.remove(f.mesh);dragonFireballs.splice(i,1);}}}
function defeatEndDragon(){if(endDragonDefeated)return;endDragonDefeated=true;try{localStorage.setItem('voxel-achievement-dragon-slayer','1');}catch{}scene.remove(endDragon);endDragon=null;put(END_OFFSET,2,0,'dragon_egg');const portal=new THREE.Mesh(new THREE.CircleGeometry(2.2,32),new THREE.MeshBasicMaterial({color:0x080817,emissive:0x25124d,emissiveIntensity:1,side:THREE.DoubleSide}));portal.rotation.x=-Math.PI/2;portal.position.set(END_OFFSET+4,2.06,4);scene.add(portal);rebuildMeshes();toast('THÀNH TỰU: HẠ GỤC RỒNG ENDER! Cổng trở về đã mở.');sound(90,.9);}
function endPortalTick(){if(endPortalActive&&dimension==='overworld'&&endPortalPos&&Math.abs(camera.position.x-endPortalPos.x)<1.6&&Math.abs(camera.position.z-endPortalPos.z)<1.6&&camera.position.y<endPortalPos.y+5)enterEnd();if(dimension==='end'&&endDragonDefeated&&Math.abs(camera.position.x-(END_OFFSET+4))<2.2&&Math.abs(camera.position.z-4)<2.2&&camera.position.y<5){dimension='overworld';camera.position.set(endReturnPosition?.x??0,endReturnPosition?.y??12,endReturnPosition?.z??8);endDragonDefeated=false;endDragon=null;endCrystals.length=0;dragonFireballs.length=0;ensureChunks();rebuildMeshes();toast('Đã trở về thế giới thường!');}}
function buildPortalAt(x,y,z){const f={x,y,z,axis:'z'};for(let a=0;a<4;a++)for(let b=0;b<5;b++)if(a===0||a===3||b===0||b===4)put(x+a,y+b,z,'obsidian');showPortal(f);rebuildMeshes();}
function portalTick(dt){if(!portalGroup)return;if(!portalInside()){portalCooldown=false;portalCharge=0;return;}if(portalCooldown)return;portalCharge+=dt;if(portalCharge>=5){portalCooldown=true;portalCharge=0;if(dimension==='overworld'){returnPortal={x:camera.position.x,y:camera.position.y,z:camera.position.z,frame:{...portalFrame}};const lx=Math.floor(camera.position.x),lz=Math.floor(camera.position.z);dimension='nether';for(const mob of mobs)scene.remove(mob);mobs.length=0;camera.position.set(NETHER_OFFSET+lx,netherHeight(lx,lz)+3,lz);buildPortalAt(NETHER_OFFSET+lx-2,Math.floor(camera.position.y)-2,lz-1);toast('Đã đến Nether!');}else{dimension='overworld';for(const mob of mobs)scene.remove(mob);mobs.length=0;const p=returnPortal||{x:0,y:10,z:0};camera.position.set(p.x,p.y,p.z);if(p.frame)showPortal(p.frame);toast('Đã trở về thế giới thường!');}ensureChunks();spawnMobs();rebuildMeshes();}else if(performance.now()-portalNotice>1000){portalNotice=performance.now();toast('Dịch chuyển sau '+Math.ceil(5-portalCharge)+' giây');}}
function igniteTNT(x,y,z){
 const key=k(x,y,z);if(get(x,y,z)!=='tnt'||tntTimers.has(key))return;
 tntTimers.set(key,5);toast('TNT đã kích hoạt! 5 giây...');
}
function explodeTNT(x,y,z){
 const radius=4;
 for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++)for(let dz=-radius;dz<=radius;dz++){
  const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);if(dist>radius||Math.random()>Math.max(.12,1-dist/(radius+1)))continue;
  const xx=x+dx,yy=y+dy,zz=z+dz,type=get(xx,yy,zz);if(!type||type==='bedrock')continue;
  del(xx,yy,zz);if(type==='tnt'&&!(xx===x&&yy===y&&zz===z))igniteTNT(xx,yy,zz);
 }
 const burst=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xff9b35,transparent:true,opacity:.75}));burst.position.set(x+.5,y+.5,z+.5);scene.add(burst);let life=.35;
 const remove=()=>{scene.remove(burst);burst.geometry.dispose();burst.material.dispose();};setTimeout(remove,350);
 sound(55,.5);rebuildMeshes();toast('BOOM! TNT phát nổ!');
}
function tickWorld(dt){
 for(const [key,job] of [...furnaceJobs]){job.time-=dt;if(job.time<=0){inventory[job.output]=(inventory[job.output]||0)+1;furnaceJobs.delete(key);updateHotbar();toast('Lò nung hoàn thành: '+blockDefs[job.output].name);}}
 portalTick(dt);endPortalTick();endDragonTick(dt);fluidClock+=dt;fireClock+=dt;
 if(fluidClock>.55){
  fluidClock=0;const active=[];for(const key of fluidKeys){const type=blocks.get(key);if(!type)continue;const [x,,z]=key.split(',').map(Number);if(Math.abs(x-camera.position.x)<28&&Math.abs(z-camera.position.z)<28)active.push([key,type]);}
  let budget=48,fluidChanged=false;
  for(const [key,type] of active){if(budget<=0)break;if(type==='lava'&&clock.elapsedTime%2.2>.55)continue;const [x,y,z]=key.split(',').map(Number),level=fluidLevel.get(key)||0,below=get(x,y-1,z);
   if(y>1&&!below){put(x,y-1,z,type,level);fluidChanged=true;budget--;continue;}
   if(type==='water'&&level>0&&below){let sources=0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(get(x+dx,y,z+dz)==='water'&&(fluidLevel.get(k(x+dx,y,z+dz))||0)===0)sources++;if(sources>=2){put(x,y,z,'water',0);fluidChanged=true;budget--;continue;}}
   const max=type==='water'?7:3;if(level>=max)continue;
   const dirs=[[1,0],[-1,0],[0,1],[0,-1]].sort(()=>Math.random()-.5);
   for(const [dx,dz] of dirs){if(budget<=0)break;const nx=x+dx,nz=z+dz,side=get(nx,y,nz);
    if(side==='water'||side==='lava'||side==='obsidian'||side==='bedrock')continue;
    if(side&&type==='water'&&side==='lava'){put(nx,y,nz,'stone');fluidChanged=true;budget--;break;}
    if(side&&type==='lava'&&side==='water'){put(x,y,z,level===0?'obsidian':'stone');if((fluidLevel.get(k(nx,y,nz))||0)>0)put(nx,y,nz,'stone');fluidChanged=true;budget--;break;}
    if(!side){if(!get(nx,y-1,nz)&&y>1){put(nx,y-1,nz,type,level+1);}else put(nx,y,nz,type,level+1);fluidChanged=true;budget--;break;}
   }
  }
  if(fluidChanged)rebuildMeshes();
 }
 if(fireClock>.45){
  fireClock=0;const burning=[];for(const key of fireKeys){const [x,,z]=key.split(',').map(Number);if(Math.abs(x-camera.position.x)<28&&Math.abs(z-camera.position.z)<28)burning.push(key);}
  let changed=false;
  for(const key of burning){let left=(fireTimers.get(key)??5)-.45;fireTimers.set(key,left);const [x,y,z]=key.split(',').map(Number);
   const neighbors=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
   for(const [dx,dy,dz] of neighbors){const xx=x+dx,yy=y+dy,zz=z+dz,t=get(xx,yy,zz);
    if(t==='water'){del(x,y,z);fireTimers.delete(key);changed=true;break;}
    if(['wood','oak_log','spruce_log','birch_log','jungle_log','acacia_log','dark_oak_log','leaves','spruce_leaves','birch_leaves','jungle_leaves','acacia_leaves','dark_oak_leaves'].includes(t)&&Math.random()<.22){del(xx,yy,zz);if(!get(xx,yy+1,zz)){put(xx,yy+1,zz,'fire');fireTimers.set(k(xx,yy+1,zz),5);}changed=true;}
   }
   if(left<=0){del(x,y,z);fireTimers.delete(key);changed=true;}
  }
  if(changed)rebuildMeshes();
 }
 for(const [key,remaining] of [...tntTimers]){const next=remaining-dt;tntTimers.set(key,next);if(next<=0){tntTimers.delete(key);const [x,y,z]=key.split(',').map(Number);if(get(x,y,z)==='tnt')del(x,y,z);explodeTNT(x,y,z);}}
 const canvasTime=clock.elapsedTime;
 for(const type of ['water','lava']){const entry=fluidCanvases[type];if(entry){const ctx=entry.ctx;ctx.clearRect(0,0,16,16);ctx.fillStyle=type==='water'?'#236fb8':'#e94b13';ctx.fillRect(0,0,16,16);for(let i=0;i<45;i++){const x=(i*7+Math.floor(canvasTime*(type==='water'?5:2)))%16,y=(i*11+Math.floor(canvasTime*3))%16;ctx.fillStyle=type==='water'?(i%3?'#398bd0':'#a8ddff'):(i%3?'#ff7921':'#ffd04a');ctx.fillRect(x,y,1,1);}if(mats[type]?.map)mats[type].map.needsUpdate=true;}
 }
}

function sound(freq,dur){try{const ac=sound.ac||(sound.ac=new AudioContext());const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.04,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);o.start();o.stop(ac.currentTime+dur);}catch{}}
function updatePlayer(dt){
 if(boatState.active&&boatState.mesh){
  const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();
  const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));
  const input=(keys.KeyW?1:0)-(keys.KeyS?1:0),steer=(keys.KeyD?1:0)-(keys.KeyA?1:0);
  boatState.speed+=(input*7.2-boatState.speed*1.45)*dt;
  boatState.mesh.position.addScaledVector(forward,boatState.speed*dt);
  boatState.mesh.position.addScaledVector(right,steer*Math.abs(boatState.speed)*.42*dt);
  boatState.mesh.rotation.y=Math.atan2(forward.x,forward.z)+steer*.12;
  const surface=findWaterSurface(boatState.mesh.position.x,boatState.mesh.position.z,boatState.mesh.position.y);
  if(surface)boatState.mesh.position.y+=(surface.y-boatState.mesh.position.y)*Math.min(1,dt*5);else boatState.speed*=Math.max(0,1-dt*2.5);
  boatState.mesh.position.y+=Math.sin(clock.elapsedTime*2.8)*.035+Math.sin(clock.elapsedTime*1.35)*.018;boatState.mesh.rotation.z=Math.sin(clock.elapsedTime*1.7)*.018;
  for(const o of boatState.mesh.children)if(o.name==='boatOar')o.rotation.x=Math.sin(clock.elapsedTime*5+o.userData.side)*.18;
  camera.position.set(boatState.mesh.position.x,boatState.mesh.position.y+1.42,boatState.mesh.position.z);ensureChunks();return;
 }
 const speed=mode==='creative'?8:5.4;const dir=new THREE.Vector3();if(keys.KeyW)dir.z-=1;if(keys.KeyS)dir.z+=1;if(keys.KeyA)dir.x-=1;if(keys.KeyD)dir.x+=1;dir.normalize();
 const forward=new THREE.Vector3();camera.getWorldDirection(forward);forward.y=0;forward.normalize();const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0));
 const move=forward.multiplyScalar(-dir.z).add(right.multiplyScalar(dir.x)).multiplyScalar(speed*dt);
 camera.position.x+=move.x;camera.position.z+=move.z;
 if(mode==='creative'){if(keys.Space||keys.KeyR)camera.position.y+=speed*dt;if(keys.ShiftLeft||keys.ShiftRight)camera.position.y-=speed*dt;}
 else{
  if(keys.Space&&onGround){velocityY=8;onGround=false;}
  velocityY-=22*dt;camera.position.y+=velocityY*dt;
  const bx=Math.floor(camera.position.x),bz=Math.floor(camera.position.z),feet=Math.floor(camera.position.y-1.65);
  let ground=-2;for(let y=feet+2;y>=feet-2;y--)if(get(bx,y,bz)){ground=y;break;}
  if(camera.position.y-1.65<ground+1){camera.position.y=ground+2.65;velocityY=0;onGround=true;}else onGround=false;
  camera.position.y=Math.max(MINY+2,camera.position.y);const under=get(bx,Math.floor(camera.position.y-2.6),bz);if(onGround&&under==='ice_spike'&&performance.now()-lastSpikeDamage>850){lastSpikeDamage=performance.now();health=Math.max(0,health-2);updateStats();toast('Gai băng gây 2 sát thương!');}
 }
 ensureChunks();
}
function updateMobs(dt){
 for(let i=mobs.length-1;i>=0;i--){const m=mobs[i],d=m.userData,dx=camera.position.x-m.position.x,dz=camera.position.z-m.position.z,dist=Math.hypot(dx,dz);d.phase+=dt*5;for(let pi=0;pi<(d.parts||[]).length;pi++)d.parts[pi].rotation.x=Math.sin(d.phase+(pi%2)*Math.PI)*.22;
  if(['zombie','skeleton','creeper','spider','piglin'].includes(d.type)&&mode==='survival'&&dist<18){if(dist>1.5){m.position.x+=dx/dist*dt*1.25;m.position.z+=dz/dist*dt*1.25;m.rotation.y=Math.atan2(dx,dz);}else if(performance.now()-d.attack>1000){d.attack=performance.now();const armor=['helmet','chestplate','leggings','boots'].reduce((sum,slot)=>sum+(equipment[slot]?.startsWith('diamond')?3:equipment[slot]?.startsWith('iron')?2:0),0);health=Math.max(0,health-Math.max(.25,1-armor*.12));updateStats();toast('Quái vật tấn công!');}}
  else if(d.type!=='zombie'&&Math.random()<dt*.12){m.rotation.y+=(Math.random()-.5)*1.5;}
  m.position.y=(dimension==='nether'?netherHeight(Math.round(m.position.x-NETHER_OFFSET),Math.round(m.position.z)):heightAt(Math.round(m.position.x),Math.round(m.position.z)))+1;
 }
}
function updateStats(){ui.health.textContent='❤ '.repeat(Math.ceil(health/2))+'♡ '.repeat(10-Math.ceil(health/2));ui.hunger.textContent='🍗 '.repeat(Math.ceil(hunger/2))+'▫ '.repeat(10-Math.ceil(hunger/2));}
function updateDay(dt){
 if(dimension==='end'){scene.background.set(0x090713);scene.fog.color.set(0x090713);scene.fog.near=22;scene.fog.far=85;sun.intensity=.18;hemi.intensity=.35;starField.visible=true;starMaterial.opacity=.9;return;}
 dayTime=(dayTime+dt*.003)%1;
 const a=dayTime*Math.PI*2,day=Math.max(0,Math.sin(a)),night=Math.max(0,-Math.sin(a));
 // Sky objects orbit in a fixed world-space arc in front of the starting play area.
 const radius=175,skyOrigin=camera.position.clone();
 const sunDirection=new THREE.Vector3(Math.cos(a)*.62,Math.max(.10,Math.sin(a)),-.78).normalize();
 const moonDirection=new THREE.Vector3(-Math.cos(a)*.62,Math.max(.10,-Math.sin(a)),-.78).normalize();
 sun.position.copy(skyOrigin).addScaledVector(sunDirection,radius);sun.target.position.copy(camera.position);sun.target.updateMatrixWorld();
 sunGlow.position.copy(skyOrigin).addScaledVector(sunDirection,radius);sunDisc.position.copy(sunGlow.position);
 sunGlow.visible=sunDisc.visible=dimension!=='nether'&&day>.025;
 sunGlow.material.opacity=.75;sunGlow.scale.set(20,20,1);
 moonGlow.position.copy(skyOrigin).addScaledVector(moonDirection,radius);moonDisc.position.copy(moonGlow.position);
 moonGlow.visible=moonDisc.visible=dimension!=='nether'&&night>.025;
 moonGlow.material.opacity=.95;moonGlow.scale.set(30,30,1);
 starField.position.copy(skyOrigin);starField.visible=dimension!=='nether';starMaterial.opacity=dimension==='nether'?0:Math.min(1,night*1.5);
 sun.intensity=dimension==='nether'?.2:Math.max(.025,day*2.1+.025);
 sun.color.setRGB(1,.88+day*.1,.72+day*.22);
 hemi.intensity=dimension==='nether'?.22:.10+day*.95+night*.12;
 hemi.color.setRGB(.22+day*.58,.30+day*.58,.52+day*.45);
 hemi.groundColor.setRGB(.035+day*.34,.045+day*.25,.09+day*.14);
 if(dimension==='end'){scene.background.set(0x090713);scene.fog.color.set(0x090713);scene.fog.near=22;scene.fog.far=85;}else if(dimension==='nether'){scene.background.setRGB(.12,.025,.018);scene.fog.color.setRGB(.19,.045,.025);scene.fog.near=12;scene.fog.far=62;}
 else{
  scene.background.setRGB(.012+day*.53,.018+day*.72,.055+day*.88);
  scene.fog.color.copy(scene.background);scene.fog.near=34;scene.fog.far=100;
 }
}
function updateTarget(){currentHit=getTarget();if(currentHit){outline.position.set(currentHit.x+.5,currentHit.y+.5,currentHit.z+.5);outline.visible=true;ui.target.textContent=blockDefs[currentHit.type].name;}else{outline.visible=false;ui.target.textContent='';}}
// Load AI-generated GLB assets committed by the Tripo GitHub Action.
const generatedModelLoader = new GLTFLoader();
async function loadGeneratedModels(){
 try{
  const response=await fetch('./assets/models/manifest.json',{cache:'no-store'});
  if(!response.ok)return;
  const manifest=await response.json();
  for(const [index,item] of (manifest.models||[]).entries()){
   if(!item.file)continue;
   try{
    const gltf=await generatedModelLoader.loadAsync('./'+item.file);
    const model=gltf.scene;
    model.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(model);
    const size=bounds.getSize(new THREE.Vector3());
    const maxDim=Math.max(size.x,size.y,size.z)||1;
    model.scale.setScalar(3.2/maxDim);
    model.updateMatrixWorld(true);
    const x=Number.isFinite(item.x)?item.x:(10+(index%4)*5);
    const z=Number.isFinite(item.z)?item.z:(10+Math.floor(index/4)*5);
    const groundY=heightAt(x,z);
    const scaledBounds=new THREE.Box3().setFromObject(model);
    model.position.set(x,groundY-scaledBounds.min.y,z);
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    scene.add(model);
   }catch(err){console.warn('Không tải được model AI:',item.file,err);}
  }
 }catch(err){console.warn('Không đọc được danh sách model AI:',err);}
}
const weatherSystem=createWeatherSystem({THREE,scene,camera});
const ambientAudio=createAmbientAudioSystem();
const disasterSystem=createDisasterSystem({THREE,scene,camera,get,put,del,rebuildMeshes,toast,getMode:()=>mode,getDimension:()=>dimension});

function makeRemotePlayer(name){
 const g=new THREE.Group();
 const shirt=new THREE.MeshStandardMaterial({color:0x3975a8,roughness:.9});
 const skin=new THREE.MeshStandardMaterial({color:0xc58b68,roughness:.95});
 const pants=new THREE.MeshStandardMaterial({color:0x303d76,roughness:.95});
 const hair=new THREE.MeshStandardMaterial({color:0x39291f,roughness:1});
 const cube=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;};
 cube(.58,.72,.30,shirt,0,1.05,0);
 cube(.48,.48,.48,skin,0,1.68,0);
 cube(.5,.12,.5,hair,0,1.94,0);
 const arms=[cube(.22,.68,.24,shirt,-.42,1.08,0),cube(.22,.68,.24,shirt,.42,1.08,0)];
 const legs=[cube(.24,.72,.27,pants,-.16,.36,0),cube(.24,.72,.27,pants,.16,.36,0)];
 for(const arm of arms)arm.userData.limb=true;
 for(const leg of legs)leg.userData.limb=true;
 const eyeMat=new THREE.MeshBasicMaterial({color:0x24201d});
 cube(.07,.07,.025,eyeMat,-.12,1.72,.245);cube(.07,.07,.025,eyeMat,.12,1.72,.245);
 const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;
 const ctx=labelCanvas.getContext('2d');ctx.fillStyle='rgba(12,20,25,.72)';ctx.fillRect(4,8,248,48);
 ctx.font='bold 27px Arial';ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.fillText(String(name||'Người chơi').slice(0,18),128,41);
 const tex=new THREE.CanvasTexture(labelCanvas);
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
 label.position.set(0,2.35,0);label.scale.set(2.1,.52,1);g.add(label);
 g.userData={arms,legs,phase:Math.random()*6, target:new THREE.Vector3(),targetYaw:0,dimension:'overworld'};
 scene.add(g);return g;
}
function onlineReceiveMove(p){
 if(!p||p.id===onlineId)return;
 let r=remotePlayers.get(p.id);
 if(!r){r=makeRemotePlayer(p.name);remotePlayers.set(p.id,r);}
 r.userData.target.set(Number(p.x)||0,Number(p.y)||0,Number(p.z)||0);
 r.userData.targetYaw=(Number(p.yaw)||0)+Math.PI;
 r.userData.dimension=p.dimension||'overworld';
 r.visible=r.userData.dimension===dimension;
}
function onlineSendMove(force=false){
 if(!onlineChannel||!onlineConnected||!gameStarted)return;
 const now=performance.now();if(!force&&now-onlineLastMove<100)return;onlineLastMove=now;
 onlineChannel.send({type:'broadcast',event:'player-move',payload:{id:onlineId,name:onlineName,x:camera.position.x,y:camera.position.y-1.65,z:camera.position.z,yaw:camera.rotation.y,dimension,mode}});
}
let onlineName='Player';
function onlineApplyBlock(p){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z))return;
 const key=`${p.x},${p.y},${p.z}`;
 if(p.action==='remove'){del(p.x,p.y,p.z);onlineWorldEdits.set(key,null);}else if(p.type&&blockDefs[p.type]){put(p.x,p.y,p.z,p.type);onlineWorldEdits.set(key,p.type);}
 rebuildMeshes();
}
function onlineSendBlock(action,x,y,z,type){
 onlineWorldEdits.set(`${x},${y},${z}`,action==='remove'?null:type);
 if(onlineChannel&&onlineConnected)onlineChannel.send({type:'broadcast',event:'world-block',payload:{action,x,y,z,type,from:onlineId}});
}
async function connectVoxelMultiplayer(){
 try{
  if(onlineChannel)return;
  onlineClient=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  onlineChannel=onlineClient.channel(ONLINE_ROOM,{config:{presence:{key:onlineId},broadcast:{self:false}}});
  onlineChannel.on('presence',{event:'sync'},()=>{
   const state=onlineChannel.presenceState(),alive=new Set();
   for(const entries of Object.values(state))for(const p of entries){if(p.id&&p.id!==onlineId){alive.add(p.id);onlineReceiveMove(p);}}
   for(const [id,model] of remotePlayers){if(!alive.has(id)){scene.remove(model);remotePlayers.delete(id);}}
   updateOnlineBadge();
  });
  onlineChannel.on('presence',{event:'leave'},({key})=>{const model=remotePlayers.get(key);if(model){scene.remove(model);remotePlayers.delete(key);}updateOnlineBadge();});
  onlineChannel.on('broadcast',{event:'player-move'},({payload})=>onlineReceiveMove(payload));
  onlineChannel.on('broadcast',{event:'world-chat'},({payload})=>{if(payload?.from!==onlineId)appendChatMessage(payload?.name||'Player',payload?.text||'',false);});
  onlineChannel.on('broadcast',{event:'world-block'},({payload})=>{if(payload?.from!==onlineId)onlineApplyBlock(payload);});
  onlineChannel.on('broadcast',{event:'world-sync-request'},({payload})=>{if(!payload?.id||payload.id===onlineId)return;const entries=[...onlineWorldEdits.entries()];for(let i=0;i<entries.length;i+=60){const batch=entries.slice(i,i+60).map(([key,type])=>({key,type}));setTimeout(()=>onlineChannel?.send({type:'broadcast',event:'world-sync-data',payload:{to:payload.id,entries:batch}}),Math.floor(i/60)*90);}});
  onlineChannel.on('broadcast',{event:'world-sync-data'},({payload})=>{if(payload?.to!==onlineId||!Array.isArray(payload.entries))return;for(const item of payload.entries){const [x,y,z]=String(item.key).split(',').map(Number);if(![x,y,z].every(Number.isFinite))continue;if(item.type===null)del(x,y,z);else if(blockDefs[item.type])put(x,y,z,item.type);onlineWorldEdits.set(item.key,item.type);}rebuildMeshes();});
  onlineChannel.subscribe(async status=>{
   if(status==='SUBSCRIBED'){
    onlineConnected=true;
    await onlineChannel.track({id:onlineId,name:onlineName,x:camera.position.x,y:camera.position.y-1.65,z:camera.position.z,yaw:camera.rotation.y,dimension,mode});
    onlineSendMove(true);
    onlineChannel.send({type:'broadcast',event:'world-sync-request',payload:{id:onlineId}});
    toast('Đã kết nối thế giới chung! Phòng: '+ONLINE_ROOM);
    updateOnlineBadge();
   }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){
    onlineConnected=false;updateOnlineBadge('Mất kết nối multiplayer');
   }
  });
 }catch(err){console.error('[VoxelCraft multiplayer]',err);updateOnlineBadge('Lỗi kết nối online');}
}
function updateOnlineBadge(message){
 const el=$('#onlineStatus');if(!el)return;
 el.textContent=message||('● '+(onlineConnected?'ONLINE':'ĐANG KẾT NỐI')+' · '+(remotePlayers.size+1)+' người');
 el.classList.toggle('offline',!onlineConnected);
}
function animateRemotePlayers(dt){
 for(const [id,g] of remotePlayers){
  g.visible=g.userData.dimension===dimension;
  if(!g.visible)continue;
  const d=g.userData,dist=g.position.distanceTo(d.target);
  g.position.lerp(d.target,Math.min(1,dt*12));
  let dy=d.targetYaw-g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
  g.rotation.y+=dy*Math.min(1,dt*10);
  d.phase+=dt*(dist>.035?10:2.2);
  const swing=dist>.035?Math.sin(d.phase)*.55:Math.sin(d.phase)*.025;
  d.arms[0].rotation.x=swing;d.arms[1].rotation.x=-swing;
  d.legs[0].rotation.x=-swing;d.legs[1].rotation.x=swing;
 }
}

const GRAPHICS_LEVELS=[
 {id:'potato',name:'Khoai tây',pixelRatio:.58,shadows:false,shadowSize:512,fog:78,chunks:1},
 {id:'low',name:'Ổn',pixelRatio:.78,shadows:false,shadowSize:512,fog:95,chunks:1},
 {id:'medium',name:'Vừa',pixelRatio:.92,shadows:true,shadowSize:1024,fog:118,chunks:1},
 {id:'beautiful',name:'Đẹp',pixelRatio:1.08,shadows:true,shadowSize:2048,fog:145,chunks:2},
 {id:'ultra',name:'Cực đẹp',pixelRatio:1.3,shadows:true,shadowSize:3072,fog:175,chunks:2}
];
let graphicsLevel='potato';
function applyGraphicsLevel(id,showToast=true){
 const preset=GRAPHICS_LEVELS.find(p=>p.id===id)||GRAPHICS_LEVELS[0];
 graphicsLevel=preset.id;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,preset.pixelRatio));
 renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=preset.shadows;
 sun.castShadow=preset.shadows;
 sun.shadow.mapSize.set(preset.shadowSize,preset.shadowSize);
 sun.shadow.needsUpdate=true;
 scene.fog.far=preset.fog;
 chunkRenderRadius=preset.chunks;
 if(texturesReady){ensureChunks();rebuildMeshes();}
 document.querySelectorAll('[data-graphics]').forEach(b=>b.classList.toggle('active',b.dataset.graphics===graphicsLevel));
 const label=GRAPHICS_LEVELS.find(p=>p.id===graphicsLevel)?.name||'Khoai tây';
 const current=$('#graphicsCurrent');if(current)current.textContent=label;
 if(showToast)toast('Đồ họa: '+label);
}
function appendChatMessage(name,message,own=false){
 const list=$('#chatMessages');if(!list)return;
 const row=document.createElement('div');row.className='chat-line'+(own?' own':'');
 const who=document.createElement('b');who.textContent=name+': ';
 const body=document.createElement('span');body.textContent=String(message).slice(0,180);
 row.append(who,body);list.append(row);
 while(list.children.length>60)list.firstChild.remove();
 list.scrollTop=list.scrollHeight;
}
function openGameChat(){const panel=$('#gameChat');if(!panel||!gameStarted)return;panel.classList.remove('hidden');$('#chatInput')?.focus();}
function closeGameChat(){const panel=$('#gameChat');if(panel)panel.classList.add('hidden');}
function sendGameChat(){
 const input=$('#chatInput'),message=(input?.value||'').trim().slice(0,180);
 if(!message)return;
 appendChatMessage(onlineName,message,true);
 if(onlineChannel&&onlineConnected)onlineChannel.send({type:'broadcast',event:'world-chat',payload:{from:onlineId,name:onlineName,text:message}});
 input.value='';input.focus();
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);animateRemotePlayers(dt);if(gameStarted)onlineSendMove();if(endPortalVisual?.material?.uniforms?.uTime)endPortalVisual.material.uniforms.uTime.value=clock.elapsedTime;const waterShader=mats.water?.userData?.waterShader;if(waterShader)waterShader.uniforms.uWaterTime.value=clock.elapsedTime;updateOceanFoam(dt);updateWorldEffects(Math.min(dt,.05));disasterSystem.update(dt,gameStarted&&!paused&&!invOpen);if(gameStarted&&!paused&&!invOpen){if(controls.isLocked||isTouchDevice){updatePlayer(dt);updateTarget();updateMobs(dt);updateDay(dt);weatherSystem.update(dt,true,dimension);tickWorld(dt);if(mode==='survival'&&performance.now()-lastHunger>18000){lastHunger=performance.now();hunger=Math.max(0,hunger-1);if(hunger===0)health=Math.max(0,health-1);if(health===0){health=20;hunger=16;camera.position.set(0,heightAt(0,0)+4,8);toast('Bạn đã hồi sinh!');}updateStats();}ui.coords.textContent=`${dimension==='nether'?'NETHER':dimension==='end'?'THE END':'OVERWORLD'} | X ${camera.position.x.toFixed(1)}  Y ${camera.position.y.toFixed(1)}  Z ${camera.position.z.toFixed(1)}`;}}
 const audioNight=(1-Math.sin(dayTime*Math.PI*2))*.5;
 const audioX=Math.floor(camera.position.x),audioZ=Math.floor(camera.position.z);
 const audioCave=dimension!=='overworld'||camera.position.y<heightAt(audioX,audioZ)-4;
 const audioMoving=Boolean(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);
 ambientAudio.update(dt,{night:audioNight,isCave:audioCave,moving:audioMoving,active:gameStarted&&!paused&&!invOpen&&(controls.isLocked||isTouchDevice)});
 updateDroppedItems(Math.min(dt,.05));animateHeldItem(dt);updateArrows(Math.min(dt,.05));renderer.render(scene,camera);}
function startGame(){ambientAudio.start();mode=ui.mode.value;disasterSystem.setEnabled(mode==='creative');ui.modeLabel.textContent=mode==='creative'?'SÁNG TẠO':'SINH TỒN';if(mode==='creative'){health=20;hunger=20;camera.position.set(0,heightAt(0,0)+7,8);}else camera.position.set(0,heightAt(0,0)+3,8);ui.overlay.classList.add('hidden');ui.hud.classList.remove('hidden');gameStarted=true;onlineName=(prompt('Tên người chơi trong Minecraft:', 'Player')||'Player').trim().slice(0,18)||'Player';connectVoxelMultiplayer();updateHotbar();updateStats();if(!isTouchDevice)controls.lock();else toast('Dùng các nút cảm ứng để di chuyển và nhìn quanh');}
ui.start.onclick=()=>startGame();
document.querySelectorAll('[data-graphics]').forEach(b=>b.addEventListener('click',()=>applyGraphicsLevel(b.dataset.graphics)));
$('#chatToggle')?.addEventListener('click',openGameChat);
$('#chatClose')?.addEventListener('click',closeGameChat);
$('#chatSend')?.addEventListener('click',sendGameChat);
$('#chatInput')?.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();sendGameChat();}if(e.key==='Escape'){e.preventDefault();closeGameChat();}});
$('#touchChat')?.addEventListener('click',openGameChat);
$('#touchGraphics')?.addEventListener('click',()=>{$('#pause').classList.remove('hidden');});
applyGraphicsLevel('potato',false);
ui.audioToggle.onclick=()=>{const muted=ambientAudio.toggleMute();ui.audioToggle.textContent=muted?'♪̸':'♫';ui.audioToggle.setAttribute('aria-label',muted?'Bật âm thanh':'Tắt âm thanh');};
ui.audioVolume.addEventListener('input',()=>ambientAudio.setVolume(Number(ui.audioVolume.value)));
controls.addEventListener('lock',()=>{ui.help?.classList.add('hidden');ui.pause?.classList.add('hidden');});
controls.addEventListener('unlock',()=>{if(gameStarted&&!invOpen&&!boatMenuOpen){ui.pause.classList.remove('hidden');}});
ui.resume.onclick=()=>{ui.pause.classList.add('hidden');if(!isTouchDevice)controls.lock();};$('#boatMenuOpen').onclick=openBoatMenu;$('#boatMenuClose').onclick=closeBoatMenu;document.querySelectorAll('[data-boat]').forEach(b=>b.onclick=()=>chooseBoat(b.dataset.boat));
ui.save.onclick=()=>{const data={mode,blocks:[...blocks],inventory,equipment,durability,caveChunks:[...caveGeneratedChunks],health,hunger,camera:[camera.position.x,camera.position.y,camera.position.z]};localStorage.setItem('voxel-world-save',JSON.stringify(data));toast('Đã lưu thế giới trên máy này');};
ui.load.onclick=()=>{try{const d=JSON.parse(localStorage.getItem('voxel-world-save'));if(!d)throw 0;blocks.clear();chunkBlocks.clear();fluidLevel.clear();fluidKeys.clear();fireKeys.clear();generatedChunks.clear();caveGeneratedChunks.clear();for(const ck of d.caveChunks||[])caveGeneratedChunks.add(ck);for(const [key,type] of d.blocks){const [x,y,z]=key.split(',').map(Number);put(x,y,z,type);generatedChunks.add(chunkOf(x,z));}Object.assign(inventory,d.inventory||{});Object.assign(equipment,d.equipment||{});Object.assign(durability,d.durability||{});health=d.health??20;hunger=d.hunger??20;mode=d.mode||mode;camera.position.fromArray(d.camera||[0,12,8]);activeChunk=Math.floor(camera.position.x/CHUNK)+','+Math.floor(camera.position.z/CHUNK);rebuildMeshes();updateHotbar();updateStats();ui.modeLabel.textContent=mode==='creative'?'SÁNG TẠO':'SINH TỒN';toast('Đã tải thế giới!');controls.lock();}catch{toast('Chưa có bản lưu trên thiết bị này');}};
ui.invClose.onclick=closeInventory;
ui.craft.onclick=()=>{ui.craftList.classList.toggle('hidden');};
addEventListener('keydown',e=>{if($('#gameChat')&&!$('#gameChat').classList.contains('hidden')){if(e.key==='Escape'){e.preventDefault();closeGameChat();}return;}if(disasterSystem.handleKey(e))return;if(e.code==='KeyT'&&gameStarted&&!invOpen){e.preventDefault();openGameChat();return;}keys[e.code]=true;if(e.code==='KeyF'&&gameStarted&&!invOpen){e.preventDefault();activatePortal();}if(e.code==='KeyB'&&gameStarted&&!invOpen){e.preventDefault();toggleBoat();}if(e.code==='KeyH'&&gameStarted&&!invOpen){e.preventDefault();openBoatMenu();}
if(e.code==='KeyQ'&&gameStarted&&!invOpen){e.preventDefault();const held=selectedBlock();if(held&&mode==='survival'&&(inventory[held]||0)>0){const amount=e.ctrlKey?(inventory[held]||0):1;inventory[held]=Math.max(0,(inventory[held]||0)-amount);if(!inventory[held])delete inventory[held];spawnDroppedItem(held,amount);updateHotbar();toast(e.ctrlKey?'Đã thả cả chồng vật phẩm':'Đã thả 1 vật phẩm');}}
if(e.code.startsWith('Digit')){const n=Number(e.code.slice(5))-1;if(n>=0&&n<9){selected=n;updateHotbar();}}if(e.code==='KeyE'&&gameStarted){e.preventDefault();invOpen?closeInventory():openInventory();}if(e.code==='Escape'&&invOpen){e.preventDefault();closeInventory();}});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousedown',e=>{if(!controls.isLocked||invOpen)return;if(e.button===0){heldSwing=1;mine();}if(e.button===2){if(selectedBlock()==='bow'){bowCharging=true;bowChargeStart=performance.now();}else place();}});
addEventListener('mouseup',e=>{if(e.button===2&&bowCharging){bowCharging=false;const power=Math.min(1,(performance.now()-bowChargeStart)/3000);if(power>.08)shootArrow(power);else toast('Giữ chuột phải lâu hơn để kéo cung!');}});
addEventListener('contextmenu',e=>e.preventDefault());
if(isTouchDevice){
 const canvas=renderer.domElement;let lookPointer=null,lastX=0,lastY=0;
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!gameStarted||invOpen)return;lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(lookPointer!==e.pointerId)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;camera.rotation.order='YXZ';camera.rotation.y-=dx*.004;camera.rotation.x=Math.max(-1.5,Math.min(1.5,camera.rotation.x-dy*.004));});
 canvas.addEventListener('pointerup',e=>{if(lookPointer===e.pointerId)lookPointer=null;});
 document.querySelectorAll('[data-key]').forEach(btn=>{const code=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();keys[code]=true;btn.setPointerCapture(e.pointerId);});const release=()=>keys[code]=false;btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release);});
 document.querySelector('#touchMine').addEventListener('pointerdown',e=>{e.preventDefault();mine();});
 document.querySelector('#touchPortal').addEventListener('pointerdown',e=>{e.preventDefault();activatePortal();});
 document.querySelector('#touchPlace').addEventListener('pointerdown',e=>{e.preventDefault();place();});
 document.querySelector('#touchJump').addEventListener('pointerdown',e=>{e.preventDefault();keys.Space=true;});document.querySelector('#touchJump').addEventListener('pointerup',()=>keys.Space=false);document.querySelector('#touchJump').addEventListener('pointercancel',()=>keys.Space=false);
 document.querySelector('#touchInventory').addEventListener('pointerdown',e=>{e.preventDefault();invOpen?closeInventory():openInventory();});
 document.querySelector('#touchUp').addEventListener('pointerdown',e=>{e.preventDefault();keys.KeyR=true;});document.querySelector('#touchUp').addEventListener('pointerup',()=>keys.KeyR=false);document.querySelector('#touchUp').addEventListener('pointercancel',()=>keys.KeyR=false);
}
addEventListener('wheel',e=>{selected=(selected+(e.deltaY>0?1:8))%9;updateHotbar();});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
ensureChunks();await initTextures();texturesReady=true;rebuildMeshes();spawnMobs();await loadGeneratedModels();updateHotbar();animate();
