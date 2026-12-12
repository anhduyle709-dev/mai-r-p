import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 22, 58);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 100);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x64734a, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.position.set(-20, 35, 15);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const loader = new THREE.TextureLoader();
function tex(path) {
  const t = loader.load(path);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapNearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const assetUrl = (name) => new URL(`./assets/${name}`, import.meta.url).href;
const grassSide = new THREE.MeshLambertMaterial({ map: tex(assetUrl('grass_side.jpg')) });
const grassTop = new THREE.MeshLambertMaterial({ map: tex(assetUrl('grass_top.webp')) });
const dirt = new THREE.MeshLambertMaterial({ map: tex(assetUrl('dirt.webp')) });
const stone = new THREE.MeshLambertMaterial({ map: tex(assetUrl('stone.webp')) });
const grassMaterials = [grassSide, grassSide, grassTop, dirt, grassSide, grassSide];
const materials = { grass: grassMaterials, dirt, stone };
const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
const blocks = new Map();
const blockMeshes = [];
const key = (x,y,z) => `${x},${y},${z}`;

function addBlock(x,y,z,type, collide=true) {
  const k = key(x,y,z);
  if (blocks.has(k)) return;
  const mesh = new THREE.Mesh(cubeGeo, materials[type]);
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { x,y,z,type };
  scene.add(mesh);
  blocks.set(k, mesh);
  blockMeshes.push(mesh);
  return mesh;
}
function removeBlock(mesh) {
  const {x,y,z} = mesh.userData;
  blocks.delete(key(x,y,z));
  scene.remove(mesh);
  const i = blockMeshes.indexOf(mesh);
  if (i >= 0) blockMeshes.splice(i,1);
}

// Tạo địa hình nhỏ với các lớp cỏ, đất và đá.
for (let x=-16; x<=16; x++) {
  for (let z=-16; z<=16; z++) {
    const h = Math.floor(1 + Math.sin(x*0.28)*0.7 + Math.cos(z*0.23)*0.6);
    for (let y=-4; y<=h; y++) {
      const type = y === h ? 'grass' : (y >= h-2 ? 'dirt' : 'stone');
      addBlock(x,y,z,type);
    }
  }
}

// Player capsule-like AABB movement.
const player = { x:0, y:4, z:5, vy:0, height:1.75, radius:0.28, grounded:false };
camera.position.set(player.x, player.y, player.z);
let yaw = 0, pitch = 0;
const keys = {};
let selected = 'grass';
const raycaster = new THREE.Raycaster();
raycaster.far = 6;
const outline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012,1.012,1.012)),
  new THREE.LineBasicMaterial({ color:0xffffff, depthTest:false })
);
outline.visible = false;
outline.renderOrder = 999;
scene.add(outline);
let target = null;

function solidAt(x,y,z) { return blocks.has(key(Math.round(x),Math.round(y),Math.round(z))); }
function collides(px,py,pz) {
  const minX=Math.floor(px-player.radius+0.5), maxX=Math.floor(px+player.radius+0.5);
  const minY=Math.floor(py+0.5), maxY=Math.floor(py+player.height-0.05+0.5);
  const minZ=Math.floor(pz-player.radius+0.5), maxZ=Math.floor(pz+player.radius+0.5);
  for(let x=minX;x<=maxX;x++) for(let y=minY;y<=maxY;y++) for(let z=minZ;z<=maxZ;z++) if(solidAt(x,y,z)) return true;
  return false;
}
function updateTarget() {
  raycaster.setFromCamera(new THREE.Vector2(0,0), camera);
  const hits = raycaster.intersectObjects(blockMeshes, false);
  target = hits.length ? hits[0] : null;
  if(target) { outline.position.copy(target.object.position); outline.visible = true; }
  else outline.visible = false;
}

const startScreen = document.querySelector('#start-screen');
document.querySelector('#start').addEventListener('click', () => renderer.domElement.requestPointerLock());
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  startScreen.style.display = locked ? 'none' : 'grid';
  document.querySelector('#status').textContent = locked ? 'Đang chơi' : 'Nhấn CHƠI để tiếp tục';
});
document.addEventListener('mousemove', e => {
  if(document.pointerLockElement !== renderer.domElement) return;
  yaw -= e.movementX * 0.0022;
  pitch -= e.movementY * 0.0022;
  pitch = Math.max(-Math.PI/2+0.01, Math.min(Math.PI/2-0.01, pitch));
  camera.rotation.set(pitch,yaw,0);
});
document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if(['Space','ArrowUp','ArrowDown'].includes(e.code)) e.preventDefault();
  if(e.code === 'Digit1') selectBlock('grass');
  if(e.code === 'Digit2') selectBlock('dirt');
  if(e.code === 'Digit3') selectBlock('stone');
});
document.addEventListener('keyup', e => keys[e.code] = false);
function selectBlock(type) {
  selected = type;
  document.querySelectorAll('.slot').forEach(el => el.classList.toggle('selected', Number(el.dataset.slot) === ({grass:1,dirt:2,stone:3}[type])));
}
document.querySelectorAll('.slot').forEach(el => el.addEventListener('click', () => selectBlock(({1:'grass',2:'dirt',3:'stone'})[el.dataset.slot])));

renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('mousedown', e => {
  if(document.pointerLockElement !== renderer.domElement) return;
  updateTarget();
  if(!target) return;
  const hit = target;
  if(e.button === 0) {
    // Không cho phá khối ngay dưới chân để tránh rơi khỏi bản đồ.
    if(hit.object.position.y < -3.5) return;
    removeBlock(hit.object);
  } else if(e.button === 2) {
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const p = hit.object.position.clone().add(normal);
    const bx=Math.round(p.x), by=Math.round(p.y), bz=Math.round(p.z);
    // Không đặt khối xuyên vào người chơi.
    const overlapsPlayer = Math.abs(bx-player.x)<0.8 && Math.abs(bz-player.z)<0.8 && Math.abs(by-(player.y+player.height/2)) < (1+player.height)/2;
    if(!overlapsPlayer) addBlock(bx,by,bz,selected);
  }
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(),0.05);
  if(document.pointerLockElement === renderer.domElement) {
    const forward = new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const move = new THREE.Vector3();
    if(keys.KeyW) move.add(forward);
    if(keys.KeyS) move.sub(forward);
    if(keys.KeyD) move.add(right);
    if(keys.KeyA) move.sub(right);
    if(move.lengthSq()) move.normalize().multiplyScalar(5.2*dt);
    const nx=player.x+move.x, nz=player.z+move.z;
    if(!collides(nx,player.y,player.z)) player.x=nx;
    if(!collides(player.x,player.y,nz)) player.z=nz;
    if(keys.Space && player.grounded) { player.vy=8; player.grounded=false; }
    player.vy -= 22*dt;
    let ny=player.y+player.vy*dt;
    if(collides(player.x,ny,player.z)) {
      if(player.vy<0) player.grounded=true;
      player.vy=0;
      while(collides(player.x,ny,player.z)) ny += 0.02;
    } else player.grounded=false;
    player.y=ny;
    if(player.y < -12) { player.x=0; player.y=5; player.z=5; player.vy=0; }
    camera.position.set(player.x,player.y+1.55,player.z);
    updateTarget();
  }
  renderer.render(scene,camera);
}
animate();
window.addEventListener('resize', () => {
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
