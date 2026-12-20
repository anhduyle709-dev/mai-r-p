// Lightweight local weather controller: one GPU point cloud, bounded particles, no per-particle meshes.
export function createWeatherSystem({THREE,scene,camera}){
 const COUNT=520,positions=new Float32Array(COUNT*3),velocities=new Float32Array(COUNT*3);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const mat=new THREE.PointsMaterial({color:0xc9e6ff,size:.075,transparent:true,opacity:.72,depthWrite:false,sizeAttenuation:true});
 const rain=new THREE.Points(geo,mat);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 const lightning=new THREE.PointLight(0xdcecff,0,70);scene.add(lightning);
 const types=['clear','rain','storm','snow','fog'];let type='clear',timer=0,flash=0;
 function respawn(i,initial=false){const j=i*3;positions[j]=camera.position.x+(Math.random()-.5)*34;positions[j+1]=camera.position.y+(initial?Math.random()*22:12+Math.random()*8);positions[j+2]=camera.position.z+(Math.random()-.5)*34;velocities[j]=(Math.random()-.5)*.7;velocities[j+1]=type==='snow'?-(1+Math.random()*1.5):-(13+Math.random()*8);velocities[j+2]=(Math.random()-.5)*.7;}
 for(let i=0;i<COUNT;i++)respawn(i,true);geo.attributes.position.needsUpdate=true;
 function setWeather(next){type=next;rain.visible=next==='rain'||next==='storm'||next==='snow';mat.color.set(next==='snow'?0xf4f8ff:0xa8cbe9);mat.size=next==='snow'?.12:.065;mat.opacity=next==='storm'?.82:next==='snow'?.9:.65;
  if(next==='fog'){scene.fog.near=8;scene.fog.far=48;}else if(next==='storm'){scene.fog.near=12;scene.fog.far=72;}else{scene.fog.near=35;scene.fog.far=105;}
 }
 function update(dt,enabled,dimension){if(!enabled||dimension!=='overworld'){rain.visible=false;lightning.intensity=0;return;}timer+=dt;if(timer>115){timer=0;const choices=['clear','rain','storm','snow','fog'];let next=choices[Math.floor(Math.random()*choices.length)];if(next===type)next='clear';setWeather(next);}
  if(rain.visible){for(let i=0;i<COUNT;i++){const j=i*3;positions[j]+=velocities[j]*dt;positions[j+1]+=velocities[j+1]*dt;positions[j+2]+=velocities[j+2]*dt;if(positions[j+1]<camera.position.y-12||Math.abs(positions[j]-camera.position.x)>23||Math.abs(positions[j+2]-camera.position.z)>23)respawn(i); }geo.attributes.position.needsUpdate=true;rain.position.set(0,0,0);}
  if(type==='storm'&&Math.random()<dt*.16){flash=.13;lightning.position.copy(camera.position).add(new THREE.Vector3((Math.random()-.5)*24,9,(Math.random()-.5)*24));}
  if(flash>0){flash=Math.max(0,flash-dt);lightning.intensity=flash>0?5:0;}else lightning.intensity=0;
 }
 function getType(){return type;}
 return {update,getType,setWeather};
}
