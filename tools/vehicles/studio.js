import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {motorCar, commercial} from './coachwork.js';
import {cng,rickshaw} from './three-wheelers.js';

export async function bake(id){
  await document.fonts.load('bold 32px "Hind Siliguri"','ঢাকা');
  const g=id==='cng'?cng():id==='rickshaw'?rickshaw():['microbus','mini_pickup','local_truck'].includes(id)?commercial(id):motorCar(id);
  g.name=id;
  const buffer=await new GLTFExporter().parseAsync(g,{binary:true});
  const scene=new T.Scene(); scene.add(g);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setSize(800,464);renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.035);
  scene.environment=env.texture;scene.environmentIntensity=.38;
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=.95;
  const sun=new T.DirectionalLight(0xffedce,2.25);sun.position.set(-4,7,-3);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024); sun.shadow.normalBias=.013;
  const rim=new T.DirectionalLight(0xc6e6ff,2);rim.position.set(3,3,3);
  scene.add(sun,rim,new T.HemisphereLight(0xdceafa,0x9a8166,1.1));
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.33}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.008;floor.receiveShadow=true;scene.add(floor);
  const cam=new T.OrthographicCamera(-4,4,2.32,-2.32,.1,60);
  cam.position.set(-6.8,3.75,-6.15);cam.lookAt(0,.85,0);cam.updateMatrixWorld();
  g.updateMatrixWorld(true);
  const bounds=new T.Box3(),p=new T.Vector3();
  g.traverse(o=>{
    if(!o.isMesh)return;
    const attr=o.geometry.attributes.position;
    for(let i=0;i<attr.count;i++) bounds.expandByPoint(p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse));
  });
  const mid=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const width=Math.max(size.x/.89,size.y*(800/464)/.86);
  cam.left=mid.x-width/2;cam.right=mid.x+width/2;cam.top=mid.y+width*464/1600;cam.bottom=mid.y-width*464/1600;cam.updateProjectionMatrix();
  renderer.render(scene,cam);
  const preview=renderer.domElement.toDataURL('image/webp',.92).split(',')[1];
  const geometry=new Blob([buffer]);const glb=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(geometry);});
  room.dispose();env.dispose();pmrem.dispose();renderer.dispose();renderer.forceContextLoss();
  return {glb,preview};
}

