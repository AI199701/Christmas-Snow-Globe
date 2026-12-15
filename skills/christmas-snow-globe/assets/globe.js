function lampGlow(parent,lamps){
  const pos=[],attributes=[]
  for(const [v,size,phase,type] of lamps){
    pos.push(...v.toArray());attributes.push(size,phase,type)
  }
  const geo=vertexShape(pos)
  geo.setAttribute('aLamp',new T.Float32BufferAttribute(attributes,3))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},scale:{value:800}},
    vertexShader:`
      attribute vec3 aLamp;
      uniform float scale,clock;
      varying float light,kind;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        kind=aLamp.z;
        light=.86+.14*sin(clock*(1.72+kind*.39)+aLamp.y);
        gl_PointSize=scale*aLamp.x/(-p.z)*light;
        p.z+=aLamp.z>1.5?.14:.047;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float light,kind;
      void main(){
        vec2 d=abs(gl_PointCoord-.5)*2.;
        float r=length(d);
        if(r>1.) discard;
        float v=exp(-r*4.)*.77+exp(-r*r*64.)*.62+exp(-r*r*460.)*.64;
        if(kind>1.5)v=exp(-r*3.4)*.58;
        if(kind>2.5||kind<.045)v+=max(0.,1.-r)*.68*exp(-min(d.x,d.y)*54.);
        vec3 c=mix(vec3(1.,.47,.095),vec3(1.,.88,.5),exp(-r*r*27.));
        gl_FragColor=vec4(c,v*light*(1.-smoothstep(.68,1.,r)));
      }`
  })
  const lights=at(parent,new T.Points(geo,mat));lights.renderOrder=5
  return mat.uniforms
}
// 每一片雪都在球体内部按其半径计算顶点和落点。雪阵增加密度、横向气流和速度。
function snowField(parent,rich){
  const count=rich?2060:900
  const pos=[],params=[],random=seededRandom(641)
  for(let i=0;i<count;i++){
    const angle=random()*TAU,r=sqrt(random())*2.9
    pos.push(r*sin(angle),random(),r*cos(angle))
    params.push(.012+random()**2*.038,random(),i/count,random()*TAU)
  }
  const geo=vertexShape(pos)
  geo.setAttribute('flakes',new T.Float32BufferAttribute(params,4))
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{scale:{value:1000},clock:{value:0},wind:{value:0},density:{value:.27}},
    vertexShader:`
      uniform float clock,wind,scale,density;
      attribute vec4 flakes;
      varying float alpha,blur;
      void main(){
        float t=clock*(.54+flakes.y*.78);
        float a=flakes.w;
        vec2 disk=position.xz+vec2(.085*sin(a+t),.102*cos(a+1.07*t));
        float gust=wind*.21*sin(4.*t+flakes.w);
        disk=mat2(cos(gust),sin(gust),-sin(gust),cos(gust))*disk;
        disk*=min(1.,2.928/max(length(disk),.001));
        float top=sqrt(max(0.,8.66-dot(disk,disk)));
        float ground=max(-2.039,-top);
        float y=mix(top,ground,fract(position.y+t*.132));
        vec4 p=modelViewMatrix*vec4(disk.x,y,disk.y,1.);
        blur=smoothstep(1.3,3.,disk.y);
        gl_Position=projectionMatrix*p;
        float s=scale*flakes.x/(-p.z);
        gl_PointSize=max(1.55,s*(1.3+blur*.63));
        alpha=(1.-smoothstep(density-.04,density,flakes.z))*(.4+.52*flakes.y)*min(1.,s)*(.85+.15*sin(t*2.+a));
        alpha*=smoothstep(.0,.14,top-y)*smoothstep(.0,.14,y-ground);
      }`,
    fragmentShader:`
      varying float alpha,blur;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        if(d>1.)discard;
        gl_FragColor=vec4(1.,.986,.913,alpha*(1.-smoothstep(.31-blur*.3,1.,d)));
      }`
  })
  const points=at(parent,new T.Points(geo,mat))
  points.frustumCulled=false;points.renderOrder=8
  return {points,count,uniforms:mat.uniforms}
}
function buildGlobe(thumbs,showPhoto,failed){
  const canvas=$('#globe'),area=$('#touch'),spin=$('#spin'),front=$('#front'),snow=$('#snow')
  const coarse=matchMedia('(pointer:coarse)').matches
  const weak=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4
  const rich=!weak&&!coarse&&innerWidth>700
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:!weak,powerPreference:'low-power',premultipliedAlpha:true})
  if(!gl)throw new Error('WebGL 2 unavailable')
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:!weak})
  renderer.setClearColor(0,0)
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.NoToneMapping
  const scene=new T.Scene(),world=at(scene,new T.Group())
  const home={yaw:0,pitch:.081,r:15}
  // 在画布四周预留透明空间，变焦时星尖和底座都能完整绘制。
  const areaScale=1.26, half=3.526
  const vFov=2*Math.atan(half*areaScale/home.r)
  const camera=new T.PerspectiveCamera(vFov*180/PI,1,.1,45)
  const mats=materials(),rand=seededRandom(4229)
  const shadow=plinth(world,mats,rich)
  const plans=pendantPlan()
  const needles=fir(world,mats,rich,rand,plans)
  presents(world,mats,shadow,rich)
  const lamps=dressTree(world,mats,plans,rich,rand)
  const frames=pendants(world,mats,plans,thumbs,rich)
  batch(world)
  const glow=lampGlow(world,lamps),flakes=snowField(world,rich)
  const glass=makeGlass(world,rich?152:100)
  const ray=new T.Raycaster(),hits=frames.flatMap(f=>f.hits)
  const data={...home},target={...home}
  let auto=false,reset=false,active=false,frameId=0,suspended=false
  let stageSide=0,lastShape='',px=1,t=0,snowTime=2,burst=0,last=0,slow=0,framesSinceResize=0,dirty=true
  const capRatio=rich?2:weak?1.25:1.85
  let ratio=1,deviceScale=capRatio
  function size(){
    const side=area.clientWidth||canvas.parentNode.clientWidth||500
    stageSide=side/areaScale;lastShape=''
    ratio=min(deviceScale,max(devicePixelRatio,rich?1.45:1.2),(rich?1730:weak?920:1340)/side)
    px=Math.max(1,Math.round(ratio*side))
    if(canvas.width!==px||canvas.height!==px) renderer.setSize(px,px,false)
    glow.scale.value=flakes.uniforms.scale.value=px*.5/Math.tan(vFov/2)
    dirty=true
  }
  const stage=canvas.parentElement
  // 投影台座和球壳的上下边界，按视角调整留白。命中范围外的手势留给浏览器滚动。
  function silhouette(r,pitch,aimY){
    const state=[Math.round(r*200),Math.round(pitch*400),stageSide].join('/')
    if(lastShape===state)return
    lastShape=state
    const sn=sin(pitch),cs=cos(pitch)
    const cy=-aimY*cs,d=r+aimY*sn,scale=home.r/(2*half),k=d*d-9
    const y0=cy*d/k*scale,rx=scale*3/sqrt(k),ry=rx*sqrt(1+cy*cy/k)
    const foot=2.976+aimY
    const bottom=scale*(foot*cs+2.336*sn)/(r+foot*sn-2.336*cs)
    const top=y0+ry
    const footWidth=scale*2.37/sqrt(pow(r+foot*sn,2)-pow(2.37*cs,2))
    stage.style.marginTop=max(0,Math.round((top-.487)*stageSide))+'px'
    stage.style.marginBottom=max(0,Math.round((bottom-.484)*stageSide))+'px'
    const shadow=stage.firstElementChild
    shadow.style.top=(50+bottom*100-10)+'%'
    shadow.style.bottom='auto';shadow.style.height='17%'
    shadow.style.transform='scaleX('+home.r/r+')'
    const coords=[]
    const point=(u,v)=>coords.push((50+u*100/areaScale).toFixed(2)+'% '+(50-v*100/areaScale).toFixed(2)+'%')
    for(let i=0;i<=36;i++){
      const a=-2.4048+4.8096*i/36
      point(rx*sin(a),y0+ry*cos(a))
    }
    point(footWidth,-bottom+.03)
    for(let i=0;i<=12;i++){
      const a=PI*i/12
      point(footWidth*cos(a),-bottom+.032-.034*sin(a))
    }
    point(-footWidth,-bottom+.03)
    area.style.clipPath='polygon('+coords.join(',')+')'
  }
  function position(){
    const {yaw,pitch,r}=data
    const y=-.245-max(0,pitch-.1)*.41
    camera.position.set(r*sin(yaw)*cos(pitch),y+r*sin(pitch),r*cos(yaw)*cos(pitch))
    camera.lookAt(0,y,0);camera.updateMatrixWorld();silhouette(r,pitch,y)
    glass.material.uniforms.shift.value=.119*sin(yaw)+.16*(pitch-home.pitch)
  }
  function setAuto(state) {
    auto=state;spin.setAttribute('aria-pressed',String(state));reset=false;dirty=true
  }
  function restore(instant=false){
    setAuto(false);reset=true
    data.yaw=Math.atan2(sin(data.yaw),cos(data.yaw))
    Object.assign(target,home)
    if(instant||motion.matches){Object.assign(data,home);position();reset=false}
    dirty=true
  }
  function render(now) {
    frameId=0
    if(!active||suspended||document.hidden)return
    const dt=last?min(.08,(now-last)*.001):1/60
    last=now
    if(auto)target.yaw+=dt*(motion.matches?.085:.185)
    const damping=motion.matches?1:1-Math.exp(-(reset?6.3:14)*dt)
    let moving=false
    for(const key of ['yaw','pitch','r']){
      const d=target[key]-data[key]
      if(abs(d)<.00015)data[key]=target[key]
      else {moving=true; data[key]+=d*damping}
    }
    if(!moving)reset=false
    const calm=motion.matches
    if(moving||dirty||!calm||burst>0||auto){
      if(!calm)t+=dt
      if(burst>0){burst=max(0,burst-dt);if(!burst)snow.classList.remove('flurry')}
      const gust=min(1,burst*.93, max(0,(4.9-burst)*2.8))
      if(!calm||burst>0)snowTime+=dt*(.88+gust*(calm?.42:2.2))
      const density=(rich?.283:.361)+gust*(calm?.28:.61)
      flakes.uniforms.density.value=density
      flakes.uniforms.clock.value=snowTime;flakes.uniforms.wind.value=calm?0:gust
      flakes.points.geometry.setDrawRange(0,Math.ceil(flakes.count*density))
      glow.clock.value=t;position()
      renderer.render(scene,camera);dirty=false
      // 确认持续低帧率后才逐级降低分辨率，避免偶发卡顿导致图像忽然变糊。
      if(++framesSinceResize>40){
        slow=dt>.034?slow+1:max(0,slow-1)
        if(slow>27&&ratio>1){
          deviceScale=max(1,ratio*.79);framesSinceResize=slow=0;size()
        }
      }
    }
    if(active)frameId=requestAnimationFrame(render)
  }
  const observer=new ResizeObserver(()=>{framesSinceResize=0;size()})
  observer.observe(canvas.parentElement)
  const start=()=>{active=true;last=0;dirty=true;if(!frameId&&!suspended&&!document.hidden)frameId=requestAnimationFrame(render)}
  const stop=()=>{active=false;cancelAnimationFrame(frameId);frameId=0}
  document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden)start()})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspended=true;failed(true)})
  canvas.addEventListener('webglcontextrestored',()=>{suspended=false;failed(false);size();if(active)start()})
  const pick=(clientX,clientY)=>{
    const rect=area.getBoundingClientRect()
    const p=new T.Vector2((clientX-rect.left)*2/rect.width-1,1-(clientY-rect.top)*2/rect.height)
    ray.setFromCamera(p,camera)
    const closest=ray.intersectObjects(hits,false)[0]
    if(!closest)return -1
    // 对背向并被实心树冠挡住的挂件，不允许透过树点击。
    const local=closest.point
    const mid=V(0,local.y,0)
    const d=mid.clone().sub(ray.ray.origin).dot(ray.ray.direction)
    if(d<closest.distance-.04){
      const q=ray.ray.at(d,V())
      if(Math.hypot(q.x,q.z)<firRadius(q.y)*.93)return -1
      ray.far=closest.distance-.02
      const blocked=ray.intersectObject(needles,false).length>0
      ray.far=Infinity
      if(blocked)return -1
    }
    return closest.object.userData.photo
  }
  const pointers=new Map()
  let gesture=false,pinch=0,hoverId=0
  const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  const zoom=factor=>{target.r=clamp(target.r*factor,coarse||innerWidth<860?13.58:13.02,20.25);dirty=true;reset=false}
  area.addEventListener('pointerdown',e=>{
    if(e.button!==0||suspended)return
    area.setPointerCapture(e.pointerId)
    const {clientX:x,clientY:y}=e
    pointers.set(e.pointerId,{x,y,x0:x,y0:y})
    gesture=pointers.size>1
    if(gesture)pinch=gap()
    area.classList.remove('hot')
    setAuto(false)
    if(e.pointerType!=='touch')area.focus({preventScroll:true})
  })
  area.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId),x=e.clientX,y=e.clientY
    if(!p){
      if(e.pointerType==='mouse'&&!pointers.size&&!hoverId)hoverId=requestAnimationFrame(()=>{
        hoverId=0;area.classList.toggle('hot',pick(x,y)!==-1&&!pointers.size)
      })
      return
    }
    const dx=x-p.x,dy=y-p.y
    if(Math.hypot(x-p.x0,y-p.y0)>6)gesture=true
    if(!gesture)return
    p.x=x;p.y=y
    if(pointers.size>1){
      const g=gap()
      if(g>8&&pinch>8)zoom(pinch/g)
      pinch=g
    }else{
      const w=stageSide
      target.yaw-=dx*5.54/w
      target.pitch=clamp(target.pitch+dy*2.75/w,-.202,.512)
    }
    dirty=true
  })
  function end(e){
    if(!pointers.has(e.pointerId))return
    const p=pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if(e.type==='pointerup'&&!gesture&&pointers.size===0&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<=6){
      const idx=pick(e.clientX,e.clientY)
      if(idx!==-1)showPhoto(idx,area)
    }
    if(!pointers.size)gesture=false
  }
  for(const event of ['pointercancel','pointerup','lostpointercapture'])area.addEventListener(event,end)
  area.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?13:1),-220,220)*.00128))
  },{passive:false})
  area.addEventListener('keydown',e=>{
    const k=e.key
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','Home',' '].includes(k))return
    e.preventDefault();setAuto(false)
    if(k==='Home'||k===' ')restore()
    if(k==='ArrowLeft'||k==='ArrowRight')target.yaw+=k==='ArrowLeft'?-.29:.29
    if(k==='ArrowUp'||k==='ArrowDown')target.pitch=clamp(target.pitch+(k==='ArrowUp'?.095:-.095),-.202,.512)
    if(k==='+'||k==='='||k==='-')zoom(k==='-'?1.094:.914)
  })
  front.addEventListener('click',()=>restore())
  spin.addEventListener('click',()=>setAuto(!auto))
  snow.addEventListener('click',()=>{burst=burst>1?4.5:4.9;dirty=true;snow.classList.add('flurry')})
  size();position()
  flakes.uniforms.clock.value=snowTime
  renderer.render(scene,camera)
  return {start,stop,reset(){restore(true);burst=0;snow.classList.remove('flurry')},
    updateThumb(i){frames[i].map.needsUpdate=true;dirty=true}}
}
