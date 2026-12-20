import './style.css';
import {loadCar,makeCar,spinWheels} from './car.js';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
document.body.prepend(renderer.domElement);

const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x2a1038,0.0038);
{const c=document.createElement('canvas');c.width=2;c.height=256;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,256);
 [[0,'#0a0620'],[.5,'#3b1559'],[.85,'#ff5f7e'],[1,'#ffb36b']].forEach(s=>gr.addColorStop(s[0],s[1]));
 g.fillStyle=gr;g.fillRect(0,0,2,256);
 const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;
 scene.background=t;scene.environment=t;}
const cam=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,1400);
scene.add(new THREE.HemisphereLight(0xffa0b0,0x20103a,.8));
const sun=new THREE.DirectionalLight(0xffc9a0,2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,far:320});sun.shadow.bias=-.0004;
scene.add(sun,sun.target);

/* ---------- track ---------- */
const N=720,W=9,V3=THREE.Vector3;
const ctrl=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2,r=260+70*Math.sin(a*3+1)+45*Math.cos(a*2);ctrl.push(new V3(Math.cos(a)*r,0,Math.sin(a)*r));}
const curve=new THREE.CatmullRomCurve3(ctrl,true,'centripetal');
const P=curve.getSpacedPoints(N);P.pop();
const T=P.map((p,i)=>P[(i+1)%N].clone().sub(P[(i-1+N)%N]).normalize());
const L=T.map(t=>new V3(t.z,0,-t.x));
const seg=curve.getLength()/N;

function ribbon(a,b,y,mat,rep){
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=N;i++){const k=i%N,p=P[k],l=L[k];
    pos.push(p.x+l.x*a,y,p.z+l.z*a,p.x+l.x*b,y,p.z+l.z*b);uv.push(0,i/rep,1,i/rep);
    if(i<N){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3);}}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;scene.add(m);return m;}
{const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');
 g.fillStyle='#24242e';g.fillRect(0,0,128,256);
 for(let i=0;i<2500;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.05})`;g.fillRect(Math.random()*128,Math.random()*256,2,2);}
 g.fillStyle='#e8e8f0';g.fillRect(5,0,4,256);g.fillRect(119,0,4,256);
 g.fillStyle='#ffd34d';g.fillRect(62,0,4,128);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 ribbon(-W,W,.02,new THREE.MeshStandardMaterial({map:t,roughness:.38,metalness:.2}),20/seg*1.0);}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(3200,3200),new THREE.MeshStandardMaterial({color:0x120a22,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.1;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(3200,160,0xff4fd8,0x3a1b66);grid.position.y=-.04;grid.material.transparent=true;grid.material.opacity=.45;scene.add(grid);

const dummy=new THREE.Object3D(),col=new THREE.Color();
{const bars=new THREE.InstancedMesh(new THREE.BoxGeometry(.7,1,seg+.3),new THREE.MeshStandardMaterial({roughness:.5,metalness:.2}),N*2);
 let n=0;for(let i=0;i<N;i++)for(const s of[-1,1]){const d=s*(W+1.2);
  dummy.position.set(P[i].x+L[i].x*d,.5,P[i].z+L[i].z*d);dummy.rotation.y=Math.atan2(T[i].x,T[i].z);dummy.updateMatrix();
  bars.setMatrixAt(n,dummy.matrix);bars.setColorAt(n++,col.set((i>>2)%2?0xe0183c:0xeeeeee));}
 scene.add(bars);}
{const cnt=Math.floor(N/10)*2,py=new THREE.InstancedMesh(new THREE.CylinderGeometry(.15,.15,7,8),new THREE.MeshBasicMaterial({toneMapped:false}),cnt);
 let n=0;for(let i=0;i<N;i+=10)for(const s of[-1,1]){const d=s*(W+3.5);
  dummy.position.set(P[i].x+L[i].x*d,3.5,P[i].z+L[i].z*d);dummy.rotation.set(0,0,0);dummy.updateMatrix();
  py.setMatrixAt(n,dummy.matrix);py.setColorAt(n++,col.set((i/10)%2?0x20f0ff:0xff2d95).multiplyScalar(2.6));}
 scene.add(py);}
{const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:new THREE.Color(0xff2d95).multiplyScalar(2.5),toneMapped:false});
 for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.8,9,.8),m);p.position.set(s*(W+2),4.5,0);g.add(p);}
 const bar=new THREE.Mesh(new THREE.BoxGeometry(2*W+4,.9,.9),m);bar.position.y=9;g.add(bar);
 const line=new THREE.Mesh(new THREE.BoxGeometry(2*W,.05,1.6),new THREE.MeshBasicMaterial({color:0xffffff}));line.position.y=.06;g.add(line);
 g.position.copy(P[0]);g.rotation.y=Math.atan2(T[0].x,T[0].z);scene.add(g);}
{const bm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x1a1030,roughness:.4,metalness:.5}),130);
 const nm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({toneMapped:false}),130);
 let n=0;while(n<130){const x=(Math.random()-.5)*1500,z=(Math.random()-.5)*1500;
  let md=1e9;for(let i=0;i<N;i+=4)md=Math.min(md,Math.hypot(P[i].x-x,P[i].z-z));if(md<50)continue;
  const w=14+Math.random()*26,h=20+Math.random()*100;
  dummy.position.set(x,h/2,z);dummy.rotation.set(0,Math.random()*3,0);dummy.scale.set(w,h,w);dummy.updateMatrix();bm.setMatrixAt(n,dummy.matrix);
  dummy.position.y=h+.3;dummy.scale.set(w+.4,.8,w+.4);dummy.updateMatrix();nm.setMatrixAt(n,dummy.matrix);
  nm.setColorAt(n++,col.set(Math.random()<.5?0x20f0ff:0xff2d95).multiplyScalar(2.4));}
 scene.add(bm,nm);}

/* ---------- cars ---------- */

await loadCar();
const car=makeCar(scene,0xff2d55,true);
const AI=[{c:0x20c8ff,v:66,o:-3.5,t:9},{c:0xffd23f,v:62,o:3.5,t:16},{c:0x7dff6a,v:58,o:-3.5,t:23}].map(a=>({...a,t0:a.t,mesh:makeCar(scene,a.c)}));

/* ---------- state ---------- */
const S={};let mode='wait',cd=0,t0=0,best=Infinity,lapStart=0,finalT=0,done=false;
function reset(){Object.assign(S,{x:P[2].x+L[2].x*-3.5,z:P[2].z+L[2].z*-3.5,th:Math.atan2(T[2].x,T[2].z),vx:0,vz:0,idx:2,lap:0,roll:0,lat:0,nit:1});
  AI.forEach(a=>a.t=a.t0);best=Infinity;done=false;}
reset();
const keys={};
let cameraView='third';
addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='Enter'||e.code==='Space')begin();if(e.code==='KeyV'&&!e.repeat)cameraView=cameraView==='third'?'driver':'third';if(e.code.startsWith('Arrow'))e.preventDefault();});
addEventListener('keyup',e=>keys[e.code]=0);
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k;
  b.onpointerdown=e=>{keys[k]=1;begin();};b.onpointerup=b.onpointerleave=()=>keys[k]=0;});
addEventListener('pointerdown',begin);
let ac,eng,engG;
function begin(){
  if(mode==='wait'||mode==='done'){if(mode==='done')reset();mode='count';cd=3.99;
    if(!ac){try{ac=new AudioContext();eng=ac.createOscillator();eng.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;
      engG=ac.createGain();engG.gain.value=0;eng.connect(f);f.connect(engG);engG.connect(ac.destination);eng.start();}catch(e){}}
    if(ac&&ac.state==='suspended')ac.resume();}}
const msg=$('msg');
msg.innerHTML='NEON CIRCUIT<small>Press Enter or tap to start · Arrows or WASD to drive · Space = handbrake drift · Shift = nitro · V = change camera</small>';

const fmt=t=>{const m=Math.floor(t/60);return m+':'+(t%60).toFixed(2).padStart(5,'0');};
function nearest(x,z,from){let b=1e18,bi=from;for(let d=-25;d<=25;d++){const k=(from+d+N)%N,dx=P[k].x-x,dz=P[k].z-z,dd=dx*dx+dz*dz;if(dd<b){b=dd;bi=k;}}return bi;}

function step(dt){
  const racing=mode==='race';
  const thr=racing&&(keys.ArrowUp||keys.KeyW),brk=racing&&(keys.ArrowDown||keys.KeyS),hb=racing&&keys.Space;
  const st=racing?((keys.ArrowLeft||keys.KeyA)?1:0)-((keys.ArrowRight||keys.KeyD)?1:0):0;
  let fx=Math.sin(S.th),fz=Math.cos(S.th),f=S.vx*fx+S.vz*fz;
  const off=Math.abs(S.lat)>W;
  const nit=thr&&(keys.ShiftLeft||keys.ShiftRight||keys.KeyN)&&S.nit>0&&!off;
  S.nit=Math.max(0,Math.min(1,S.nit+(nit?-dt/3:dt/10)));
  // Stronger engine pull and a higher speed ceiling keep acceleration
  // noticeable through the whole run; nitro adds a further speed band.
  if(thr)f+=(110*(1-Math.max(f,0)/150)+(nit?85*Math.max(0,1-f/190):0))*dt;
  if(brk)f-=(f>0?75:25)*dt;
  f-=f*(off?1.4:.1)*dt;
  if(!thr&&!brk)f-=Math.sign(f)*Math.min(Math.abs(f),6*dt);
  if(hb)f*=1-.5*dt;
  f=Math.max(f,-12);
  S.th+=st*(2.3/(1+Math.abs(f)/70))*Math.min(1,Math.abs(f)/9)*(f<0?-1:1)*(hb?1.5:1)*dt;
  fx=Math.sin(S.th);fz=Math.cos(S.th);
  const k=1-Math.exp(-(hb?1.8:7.5)*dt);
  S.vx+=(fx*f-S.vx)*k;S.vz+=(fz*f-S.vz)*k;
  S.x+=S.vx*dt;S.z+=S.vz*dt;
  S.idx=nearest(S.x,S.z,S.idx);
  let l=L[S.idx];S.lat=(S.x-P[S.idx].x)*l.x+(S.z-P[S.idx].z)*l.z;
  const lim=W+1.1;
  if(Math.abs(S.lat)>lim){const s=Math.sign(S.lat),ex=Math.abs(S.lat)-lim;S.x-=l.x*s*ex;S.z-=l.z*s*ex;
    const vn=S.vx*l.x+S.vz*l.z;if(vn*s>0){S.vx-=l.x*vn*1.3;S.vz-=l.z*vn*1.3;}S.vx*=.97;S.vz*=.97;}
  for(const a of AI){const dx=S.x-a.mesh.position.x,dz=S.z-a.mesh.position.z,d=Math.hypot(dx,dz);
    if(d<2.8&&d>0){S.x+=dx/d*(2.8-d);S.z+=dz/d*(2.8-d);S.vx*=.93;S.vz*=.93;}}
  S.roll+=(-st*Math.min(1,Math.abs(f)/40)*.07-S.roll)*Math.min(1,8*dt);
  return {f,st,thr};
}

let prevIdx=2,fovT=65;
const clock=new THREE.Clock(),camPos=new V3(),camLook=new V3();
camPos.set(S.x,6,S.z-10);
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.75,.6,.9));
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass(innerWidth,innerHeight));
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();});

let now=0,info={f:0,st:0,thr:0};
function loop(){
  const dt=Math.min(clock.getDelta(),.05);now+=dt;
  if(mode==='count'){cd-=dt;msg.textContent=cd>0?Math.ceil(cd):'GO!';
    if(cd<=0){mode='race';t0=lapStart=now;setTimeout(()=>{if(mode==='race')msg.textContent='';},800);}}
  info=step(dt);
  if(mode==='race'){
    AI.forEach(a=>a.t+=a.v*dt/seg);
    if(prevIdx>N*.9&&S.idx<N*.1){S.lap++;const lt=now-lapStart;best=Math.min(best,lt);lapStart=now;
      if(S.lap>=3){mode='done';finalT=now-t0;const pr=S.lap*N+S.idx;
        const rank=1+AI.filter(a=>a.t>pr).length;
        msg.innerHTML=`FINISH · P${rank}<small>Time ${fmt(finalT)} · Best lap ${fmt(best)} · Press Enter to race again</small>`;}}
    prevIdx=S.idx;}
  prevIdx=S.idx;
  for(const a of AI){const i=Math.floor(a.t)%N,j=(i+1)%N,fr=a.t%1,sw=Math.sin(now*.6+a.v)*2;
    const o=a.o+sw,x=P[i].x+(P[j].x-P[i].x)*fr+L[i].x*o,z=P[i].z+(P[j].z-P[i].z)*fr+L[i].z*o;
    a.mesh.position.set(x,0,z);a.mesh.rotation.y=Math.atan2(T[i].x,T[i].z);spinWheels(a.mesh,(mode==='race'?a.v:0)*dt);}
  car.position.set(S.x,0,S.z);car.rotation.set(0,S.th,S.roll,'YXZ');spinWheels(car,info.f*dt);
  const fx=Math.sin(S.th),fz=Math.cos(S.th),sp=Math.abs(info.f);
  const third=cameraView==='third';
  camPos.lerp(new V3(S.x-fx*(third?14:0),third?6.2:1.45,S.z-fz*(third?14:0)),1-Math.exp(-6*dt));
  camLook.lerp(new V3(S.x+fx*(third?10:18),third?1.2:1.45,S.z+fz*(third?10:18)),1-Math.exp(-10*dt));
  cam.position.copy(camPos);cam.lookAt(camLook);
  fovT+=(62+sp*.3-fovT)*Math.min(1,3*dt);cam.fov=fovT;cam.updateProjectionMatrix();
  sun.position.set(S.x-70,100,S.z-45);sun.target.position.set(S.x,0,S.z);
  const prog=S.lap*N+S.idx,rank=1+AI.filter(a=>a.t>prog).length;
  $('spd').innerHTML=Math.round(sp*3.6)+'<small>KM/H</small>';
  $('pos').textContent='P'+rank+' / 4';
  $('lap').innerHTML=`LAP ${Math.min(S.lap+1,3)} / 3<br>TIME ${mode==='race'?fmt(now-t0):mode==='done'?fmt(finalT):'0:00.00'}<br>BEST ${best<1e9?fmt(best):'--'}<br>NITRO ${'▮'.repeat(Math.round(S.nit*10))}${'▯'.repeat(10-Math.round(S.nit*10))}`;
  if(ac&&engG){eng.frequency.value=48+sp*2.4;engG.gain.value=mode==='wait'?0:.03+(info.thr?.03:0);}
  composer.render();requestAnimationFrame(loop);}
loop();
