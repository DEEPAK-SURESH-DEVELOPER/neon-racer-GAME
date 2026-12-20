import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';

const B=import.meta.env.BASE_URL;
let base,sign=1;
const WN=['wheel_fl','wheel_fr','wheel_rl','wheel_rr'];

export async function loadCar(){
  const gl=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(B+'draco/'));
  const m=(await gl.loadAsync(B+'models/ferrari.glb')).scene;
  m.updateMatrixWorld(true);
  const p=n=>m.getObjectByName(n).getWorldPosition(new THREE.Vector3());
  const f=p('wheel_fl').add(p('wheel_fr')).multiplyScalar(.5).sub(p('wheel_rl').add(p('wheel_rr')).multiplyScalar(.5));
  sign=Math.sign(f.z)||1;                       // which way the model's own front points
  m.rotation.y=-Math.atan2(f.x,f.z);            // make front face +Z
  const box=new THREE.Box3().setFromObject(m),sz=box.getSize(new THREE.Vector3());
  m.scale.setScalar(4.5/Math.max(sz.z,sz.x));   // real-world length ~4.5 m
  box.setFromObject(m);const c=box.getCenter(new THREE.Vector3());
  m.position.set(-c.x,-box.min.y,-c.z);
  m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  base=new THREE.Group();base.add(m);
}

export function makeCar(scene,color,player){
  const g=new THREE.Group(),m=base.clone(true);
  const set=(n,mat)=>{const o=m.getObjectByName(n);if(o)o.material=mat;};
  set('body',new THREE.MeshPhysicalMaterial({color,metalness:1,roughness:.45,clearcoat:1,clearcoatRoughness:.03}));
  const det=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.5});
  ['rim_fl','rim_fr','rim_rr','rim_rl','trim'].forEach(n=>set(n,det));
  set('glass',new THREE.MeshPhysicalMaterial({color:0x0a0c10,metalness:1,roughness:.05}));
  g.add(m);
  const glow=(c,x,y,z,w)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,.1,.05),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(3),toneMapped:false}));o.position.set(x,y,z);g.add(o);};
  for(const s of[-1,1]){glow(0xff1030,s*.6,.78,-2.27,.5);glow(0xfff2c0,s*.65,.62,2.27,.4);}
  const ug=new THREE.Mesh(new THREE.BoxGeometry(1.8,.03,4),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(3),toneMapped:false}));ug.position.set(0,.1,0);g.add(ug);
  if(player){const sp=new THREE.SpotLight(0xfff0d0,90,80,.55,.6);sp.position.set(0,.9,2);sp.target.position.set(0,0,24);g.add(sp,sp.target);}
  g.userData.wheels=WN.map(n=>m.getObjectByName(n)).filter(Boolean);
  scene.add(g);return g;
}

export function spinWheels(g,dist){
  for(const w of g.userData.wheels||[])w.rotation.x+=dist/.34*sign;
}
