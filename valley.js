import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {skyLayer, constellation} from './sky.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let renderer, host, scene, camera, world, rotor, balloon, sparks, light, progress;
let frame, last, elapsed = 0, visible = false, paused = false, aim = 0, drift = 0;
let altitude;
let sky, orbit, pulseStart=-10, previousTask, pulseTarget;
function pulse(element){
  if(paused || reduced.matches)return;
  pulseTarget=element;
  pulseStart=elapsed;
  refresh();
}
function orbitLights(){
  const path=[];
  for(let i=0;i<96;i++){
    const a=i*tau/96;
    path.push(new T.Vector3(3.95*Math.cos(a),-.22+.9*Math.sin(a),3.95*Math.sin(a)));
  }
  const curve=new T.CatmullRomCurve3(path,true);
  const band=new T.Mesh(new T.TubeGeometry(curve,96,.018,4,true),
    new T.MeshBasicMaterial({color:light?0xfff8cc:0x99ffef,transparent:true,opacity:.68}));
  world.add(band);
  for(let i=0;i<22;i++){
    const p=curve.getPoint(1-i*.006);
    part(new T.OctahedronGeometry(.15*(1-i/23)),light?0xff9729:0xffed91,p.x,p.y,p.z);
  }
  assemble(band,true);
  return band;
}
const tau = 2*Math.PI;
const batch = [];
function part(geometry, color, x,y,z, rz=0, ry=0, rx=0) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const colors = new Float32Array(g.attributes.position.count*3);
  const tint = new T.Color(color);
  for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i);
  g.setAttribute('color',new T.BufferAttribute(colors,3));
  batch.push(g);
}
function assemble(parent, unlit=false) {
  const geo = mergeGeometries(batch);
  batch.length=0;
  const Mat = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial;
  const mesh = new T.Mesh(geo,new Mat({vertexColors:true,side:T.DoubleSide}));
  parent.add(mesh);
  return mesh;
}
function box(w,h,d,...args){part(new T.BoxGeometry(w,h,d),...args)}
function cone(r,h,n,...args){part(new T.ConeGeometry(r,h,n),...args)}
function pine(x,z,s){
  box(.1*s,.7*s,.1*s,0x77492f,x,.28*s,z);
  for(let j=0;j<3;j++)cone((.55-j*.10)*s,.94*s,6,
    (light?[0x156251,0x248565,0x53aa75]:[0x10383c,0x17605b,0x2d8970])[j],x,(.69+j*.39)*s,z);
}
function island(){
  const stone=light?[0x85564d,0xab7460,0x724954]:[0x273052,0x3a4269,0x191e3c];
  part(new T.CylinderGeometry(3.45,3.2,.32,14),light?0x98c65d:0x479b76,0,-.16,0);
  for(let i=0;i<14;i++){
    const a=i*tau/14, h=1.1+.95*Math.sin(i*47)**2;
    cone(.98,h,5,stone[i%3],2.47*Math.cos(a),-.26-h/2,2.47*Math.sin(a),Math.PI);
  }
  cone(3,2.48,10,stone[0],0,-1.41,0,Math.PI);
  for(const p of [[-2.3,-.7,1.25],[-1.65,-1.46,1.63],[-2.74,.34,.83],[-1.72,.58,.65],[1.84,-.88,1.43],[2.55,-.2,.88],[2.14,1.3,.7],[-.95,-2,.87]])pine(...p);
  for(let i=0;i<9;i++){
    const z=.48+i*.32;
    part(new T.CylinderGeometry(.22,.23,.04,7),0xe4bb8a,.38+.5*Math.sin(i*.57),.03,z);
  }
  // Tapered mill with a shingled roof and lit windows.
  part(new T.CylinderGeometry(.57,.92,2.26,10),light?0xffefca:0xa4b3c1,0,1.13,0);
  cone(.94,1.16,10,light?0xd75231:0x8c4676,0,2.84,0);
  box(.42,.76,.15,0x633735,.05,.38,.86);
  for(const x of [-.39,.4])box(.19,.29,.12,0xffbd46,x,1.06,.65);
  for(let i=0;i<13;i++){
    const x=Math.sin(i*11)*2.5,z=1.7+.5*Math.cos(i*13);
    if(x*x+z*z<10)part(new T.IcosahedronGeometry(.09),i%2?0xffab45:0xffee99,x,.12,z);
  }
  assemble(world);
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    box(.095,1.62,.11,0x573e37,-.81*Math.sin(a),.81*Math.cos(a),0,a);
    box(.32,1.14,.065,0xffedbb,-1.09*Math.sin(a)+.13*Math.cos(a),1.09*Math.cos(a)+.13*Math.sin(a),.06,a);
  }
  part(new T.IcosahedronGeometry(.22,1),0xe88c33,0,0,.15);
  rotor=assemble(world);
  rotor.position.set(0,2.13,.89);
  for(const x of [-.39,.4])box(.15,.26,.12,0xffdf8b,x,1.06,.67);
  assemble(world,true);
}
function aerostat(){
  for(let j=0;j<12;j++){
    const section=new T.SphereGeometry(.84,3,12,j*tau/12,tau/12);
    const v=section.attributes.position;
    for(let k=0;k<v.count;k++){
      const y=v.getY(k), w=1+Math.min(0,y)*.36;
      v.setXYZ(k,v.getX(k)*w,y*1.22,v.getZ(k)*w);
    }
    part(section,j%2?0xffedb2:light?0xe95236:0xff863e,0,0,0);
  }
  for(const sign of [-1,1])box(.032,.48,.032,0x713e27,.2*sign,-1.12,0,-sign*.3);
  box(.39,.31,.38,0xad6039,0,-1.46,0);
  balloon=assemble(scene);
}
function build(){
  scene?.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose()});
  scene=new T.Scene();
  camera=new T.OrthographicCamera(-10,10,4, -4,.1,80);
  camera.position.set(0,5,25);
  camera.lookAt(0,0,0);
  world=new T.Group();
  scene.add(world,new T.HemisphereLight(light?0xfff9ef:0xc9dcff,0xb2b2d8,light?1.85:1.28));
  const sun=new T.DirectionalLight(light?0xffebbf:0xffd197,light?2.1:2.6);
  sun.position.set(5,8,3);
  scene.add(sun);
  island();
  aerostat();
  orbit=orbitLights();
  sky=skyLayer(light);
  scene.add(sky);
  for(let i=0;i<92;i++){
    const x=Math.sin(i*13)*19,y=Math.cos(i*5.33)*3.8;
    part(new T.OctahedronGeometry(.024+.035*(i%5)/5),light?0xfff6c7:0xffec9a,x,y,-2);
  }
  sparks=assemble(scene,true);
}
function draw(now){
  frame=0;
  if(!host?.isConnected || !visible || document.hidden)return;
  const motion=!paused&&!reduced.matches;
  if(motion)elapsed+=Math.min(.06,(now-(last||now))/1000);
  last=now;
  const exploring=host.classList.contains('exploring');
  const t=elapsed, aspect=camera.right/4, narrow=host.clientWidth<680 || exploring;
  altitude=motion ? altitude+(progress-altitude)*.065 : progress;
  drift+=((motion?aim:0)-drift)*.06;
  const scale=narrow?Math.min(.72,aspect*.31):Math.min(.95,aspect*.245);
  world.scale.setScalar(scale);
  world.position.set(camera.right*(narrow?.59:.34)+drift*.22,-.57+.11*Math.sin(t),0);
  world.rotation.y=-.29+drift*.28+.06*Math.sin(t*.6);
  rotor.rotation.z=.51-t*.64;
  balloon.scale.setScalar(narrow?.45:.9);
  balloon.position.set(narrow?camera.right*.29:world.position.x-5.55*scale,
    (narrow?1.97:-1.16)+altitude*(narrow?1.24:3.47)+.12*Math.sin(t*1.12),.4);
  balloon.rotation.z=.08*Math.sin(t);
  sparks.position.y=.36*Math.sin(t*.56);
  sparks.visible=!light;
  orbit.rotation.y=-t*.72;
  const u=sky.material.uniforms;
  u.clockTime.value=t;
  u.expanded.value=exploring;
  u.ratio.value=aspect;
  u.tilt.value=drift;
  u.age.value=motion?t-pulseStart:10;
  if(u.age.value<2){
    if(pulseTarget?.isConnected && pulseTarget.offsetWidth){
      const rect=pulseTarget.getBoundingClientRect(),banner=host.getBoundingClientRect();
      u.origin.value.set((rect.left+rect.width/2-banner.left)/banner.width,1-(rect.top+rect.height/2-banner.top)/banner.height);
    }else u.origin.value.set(narrow?.795:.67,.55);
  }
  renderer.render(scene,camera);
  if(motion)frame=requestAnimationFrame(draw);
}
function refresh(){
  cancelAnimationFrame(frame);
  last=0;
  frame=requestAnimationFrame(draw);
}
const resize=new ResizeObserver(()=>{
  if(!host?.clientHeight)return;
  const w=host.clientWidth,h=host.clientHeight;
  renderer.setSize(w,h,false);
  camera.right=w/h*4;
  camera.left=-camera.right;
  camera.updateProjectionMatrix();
  refresh();
});
const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.target===host)visible=e.isIntersecting;
  refresh();
});
function mount(){
  cancelAnimationFrame(frame);
  observer.disconnect();
  resize.disconnect();
  host=document.querySelector('.hero');
  visible=false;
  if(!host)return;
  if(!renderer){
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));
    renderer.domElement.setAttribute('aria-hidden','true');
    renderer.domElement.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);host?.classList.remove('valley')});
    renderer.domElement.addEventListener('webglcontextrestored',()=>{host?.classList.add('valley');refresh()});
  }
  const day=document.body.classList.contains('light');
  if(!scene||light!==day){light=day;build()}
  progress=Number(host.dataset.progress)||0;
  altitude??=progress;
  host.classList.add('valley');
  host.append(renderer.domElement);
  const tasks=globalThis.valleyTasks?.()||[];
  constellation(host,tasks,pulse);
  if(previousTask!==undefined && tasks[0] && tasks[0].id!==previousTask &&
      Date.now()-tasks[0].completedAt<15000)pulse();
  previousTask=tasks[0]?.id||null;
  host.onclick=e=>{if(!e.target.closest('button,.hero-copy,.sky-map'))pulse()};
  host.onpointermove=e=>{aim=2*(e.clientX-host.getBoundingClientRect().left)/host.clientWidth-1};
  host.onpointerleave=()=>{aim=0};
  const toggle=document.createElement('button');
  toggle.className='valley-toggle';
  function label(){
    toggle.textContent=paused?'▶':'Ⅱ';
    toggle.title=paused?'Play landscape animation':'Pause landscape animation';
    toggle.setAttribute('aria-label',toggle.title);
  }
  label();
  toggle.onclick=()=>{paused=!paused;label();refresh()};
  host.append(toggle);
  resize.observe(host);
  observer.observe(host);
}
globalThis.mountValley=()=>{
  try{mount()}catch(error){
    host?.classList.remove('valley');
    console.warn('Using static mountain artwork',error);
    globalThis.mountValley=undefined;
  }
};
document.addEventListener('visibilitychange',refresh);
reduced.addEventListener('change',refresh);
globalThis.mountValley();
