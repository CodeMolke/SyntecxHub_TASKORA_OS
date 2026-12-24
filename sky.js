import * as T from 'three';

// Screen-space sky behind the island. Distances use the banner height as one unit.
export function skyLayer(day){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{
      clockTime:{value:0}, ratio:{value:1}, day:{value:day}, tilt:{value:0},
      origin:{value:new T.Vector2()}, age:{value:10}, expanded:{value:false}
    },
    vertexShader:`
      varying vec2 skyUV;
      void main(){
        skyUV=uv;
        gl_Position=vec4(position.xy,0.999,1.0);
      }`,
    fragmentShader:`
      varying vec2 skyUV;
      uniform float clockTime,ratio,tilt,age;
      uniform bool day,expanded;
      uniform vec2 origin;
      float glow(float d,float width){return exp(-abs(d)/width);}
      void main(){
        vec2 uv=skyUV;
        float t=clockTime*.35;
        float x=uv.x*min(ratio,4.0)+.09*tilt;
        float h=uv.y-.64-.09*sin(3.6*x+t)-.055*sin(6.3*x-1.7*t);
        float strands=.68+.17*cos(52.*x+sin(8.*x+t)*6.)+.15*sin(103.*x-t);
        float veil=smoothstep(-.04,.035,h)*exp(-max(h,0.)*6.)*strands;
        float edge=glow(h,.009)*.28+glow(h-.026,.004)*.15;
        float hue=.5+.5*sin(x*3.2+t);
        vec3 color=day?mix(vec3(1.,.65,.26),vec3(1.,1.,.82),hue):
          mix(vec3(.27,.98,.76),vec3(.6,.46,1.),hue);
        float opacity=(veil+edge)*(day?.48:.7);
        opacity*=expanded?1.:smoothstep(.17,.56,uv.x);
        // A travelling meteor with a tapered trail.
        float phase=fract(clockTime/8.);
        vec2 head=vec2(.88-1.35*phase,.99-.7*phase);
        vec2 delta=(uv-head)*vec2(ratio,1.);
        vec2 dir=normalize(vec2(1.35*ratio,.7));
        float trail=dot(delta,dir);
        float meteor=glow(length(delta),.013)+glow(delta.x*dir.y-delta.y*dir.x,.004)
          *step(0.,trail)*exp(-max(0.,trail)*4.);
        meteor*=smoothstep(.0,.07,phase)*(1.-smoothstep(.36,.53,phase));
        vec2 p=(uv-origin)*vec2(ratio,1.);
        float radius=length(p);
        float wave=0.;
        if(age<2.){
          float a=atan(p.y,p.x);
          float distanceFromRing=radius-(1.-exp(-age*1.8))*1.28;
          float rays=pow(.5+.5*cos(24.*a+3.*sin(a*9.)),16.);
          wave=(glow(distanceFromRing,.019)+.58*glow(distanceFromRing+.07,.04)
             +rays*glow(distanceFromRing,.13))*(1.-smoothstep(.05,1.95,age));
        }
        color=mix(color,day?vec3(1.,.48,.1):vec3(1.,.93,.58),min(1.,wave+meteor));
        float mask=expanded?1.:smoothstep(.24,.56,uv.x);
        gl_FragColor=vec4(color,clamp(opacity+mask*(meteor+wave*(day?.65:.82)),0.,1.));
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
  mesh.frustumCulled=false;
  return mesh;
}

export function constellation(host,tasks,pulse){
  const open=document.createElement('button');
  open.className='sky-open';
  open.textContent='✧ Task stars';
  open.setAttribute('aria-expanded','false');
  const panel=document.createElement('div');
  panel.className='sky-map';
  panel.hidden=true;
  panel.innerHTML='<div class="star-heading">Completed tasks</div><div class="star-field"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg></div><div class="star-detail" aria-live="polite"><small></small><strong></strong></div>';
  const field=panel.querySelector('.star-field');
  const points=[];
  let selected=0;
  function show(index){
    selected=index;
    const task=tasks[index];
    const date=task?.completedAt?new Date(task.completedAt).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'';
    panel.querySelector('small').textContent=task?
      'Task '+(index+1)+' of '+tasks.length+(date?' · '+date:''):'Your first star';
    panel.querySelector('strong').textContent=task?.title||'Complete a task to light up the sky.';
    field.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  }
  tasks.forEach((task,i)=>{
    const row=Math.floor(i/4);
    // Each task contributes a stable offset within a touch-friendly grid.
    let seed=0;
    for(const ch of task.id)seed=(31*seed+ch.codePointAt(0))|0;
    const x=10+26*(row%2?3-i%4:i%4)+2.2*Math.cos(seed);
    const y=16+row*33+7*Math.sin(2.37*i+seed);
    points.push(x+','+y);
    const star=document.createElement('button');
    star.className='task-star';
    star.style.left=x+'%';
    star.style.top=y+'%';
    star.textContent='✦';
    star.title=task.title;
    star.setAttribute('aria-label',task.title);
    star.onclick=()=>{show(i);pulse(star)};
    field.append(star);
  });
  field.querySelector('polyline').setAttribute('points',points.join(' '));
  function toggle(){
    panel.hidden=!panel.hidden;
    host.classList.toggle('exploring',!panel.hidden);
    open.setAttribute('aria-expanded',String(!panel.hidden));
    open.textContent=panel.hidden?'✧ Task stars':'× Close';
    if(!panel.hidden){
      show(selected);
      pulse(field.querySelector('[aria-pressed=true]'));
    }
  }
  open.onclick=toggle;
  host.onkeydown=e=>{
    if(e.key==='Escape'&&!panel.hidden){toggle();open.focus()}
  };
  host.append(open,panel);
}
