// 所有尺度均为世界坐标。球壳、金属与烤漆用纯程序的摄影棚光源，不依赖环境贴图或外部资源。
const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), TAU=Math.PI*2
const {sin,cos,sqrt,max,min,abs,pow,PI}=Math
const clamp=(v,lo,hi)=>max(lo,min(v,hi))
function seededRandom(seed) {
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function at(parent,obj,x=0,y=0,z=0) {
  obj.position.set(x,y,z); parent.add(obj);return obj
}
function mesh(parent,shape,mat,x=0,y=0,z=0){return at(parent,new T.Mesh(shape,mat),x,y,z)}
function texture(width,height,draw){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  draw(canvas.getContext('2d'),width,height)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function curve(parent,p,r,m,steps=14,edges=6,closed=false){
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(p,closed),steps,r,edges,closed),m)
}
function vertexShape(p,idx,c,uv){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  if(idx) geometry.setIndex(idx)
  if(c) geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  if(uv) geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return geometry
}
// 合并同材质的小零件。带独立贴图或用于拾取的部分留在原场景树上。
function batch(root) {
  root.updateMatrixWorld(true)
  const groups=new Map()
  root.traverse(obj=>{
    if(!obj.isMesh || obj.isInstancedMesh || obj.material.transparent || obj.userData.keep || obj.material.map) return
    const g=obj.geometry
    if(!g.attributes.normal) return
    if(!groups.has(obj.material)) groups.set(obj.material,[])
    groups.get(obj.material).push(obj)
  })
  for(const [mat,objs] of groups) {
    if(objs.length<3)continue
    const base=root.matrixWorld.clone().invert()
    const geometries=objs.map(o=>{
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      g.deleteAttribute('uv');g.deleteAttribute('color')
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(base,o.matrixWorld))
      return g
    })
    const merged=T.mergeGeometries(geometries)
    if(!merged)continue
    const combined=mesh(root,merged,mat)
    combined.userData.occluder=objs.some(o=>o.userData.occluder)
    for(const o of objs) o.parent.remove(o)
    for(const g of geometries)g.dispose()
  }
}
const studioVS=`
  varying vec3 vN,vV,vPos;
  varying vec2 vUv;
  void main(){
    vUv=uv;
    vec4 p=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      n=mat3(instanceMatrix)*n;
    #endif
    vPos=p.xyz;
    vN=normalMatrix*n;
    vec4 eye=modelViewMatrix*p;
    vV=-eye.xyz;
    gl_Position=projectionMatrix*eye;
  }`
// 这里的着色器已按屏幕输出色彩空间调色，灯条和点灯的亮度各自独立。
const enamelFS=`
  varying vec3 vN,vV,vPos;
  uniform vec3 tint;
  uniform float gloss,metal,soft;
  float peak(float x,float w){return exp(-x*x/w);}
  void main(){
    vec3 N=normalize(vN);
    if(!gl_FrontFacing)N=-N;
    vec3 V=normalize(vV),R=reflect(-V,N);
    float edge=pow(1.-max(0.,dot(V,N)),3.);
    float lambert=dot(N,normalize(vec3(-.58,.86,.65)));
    float lit=.52+.44*lambert+.13*N.y+.2*max(0.,N.z);
    float vertical=.48+.21*R.y+.21*sin(8.*R.y-.92)+.057*cos(19.*R.y);
    float side=R.x*(.89+R.z*.12)+R.z*.12;
    float stripes=.23*sin(side*8.3+1.4)+.087*sin(side*18.+.8);
    float key=peak(R.x+.63,.039+soft)*smoothstep(-.5,.48,R.z);
    float card=peak(R.x-.71,.019+soft)*smoothstep(-.6,.25,R.z);
    float streak=peak(side+.45,.003+soft)*.87+peak(side-.28,.001+soft)*.4;
    float glints=peak(R.y-.62,.012+soft)*.57+peak(R.y+.52,.003+soft)*.48;
    float ambience=vertical*.6+.28+stripes*.82+key*.45+card*.6+edge*.32;
    float base=mix(lit,ambience,metal);
    vec3 c=tint*max(.27,base);
    c+=tint*metal*(streak*.32+glints*.36);
    c+=vec3(1.,.88,.55)*max(0.,base-1.)*metal;
    float l1=pow(max(0.,dot(R,normalize(vec3(-.57,.7,.62)))),max(6.,70.-soft*1200.));
    float l2=pow(max(0.,dot(R,normalize(vec3(.79,.35,.5)))),max(9.,105.-soft*1800.));
    float l3=pow(max(0.,dot(R,normalize(vec3(-.2,-.7,.5)))),36.);
    float splash=peak(R.x+.38,.035+soft)*peak(R.y-.48,.04+soft)*smoothstep(.0,.45,R.z);
    c+=gloss*(vec3(1.,.94,.79)*(l1*1.3+l2*.8+splash*.7+l3*.24)
      +vec3(.95,.86,.62)*edge*.45+vec3(.98,.83,.62)*peak(R.y-.97,.008)*.3);
    c+=metal*gloss*vec3(1.,.92,.69)*(.26*key+.11*card+.235*streak+.224*glints);
    c+=.081*tint*max(-N.x,0.);
    if(metal>.6)c=mix(c,vec3(.92,.68,.25)*sqrt(clamp(base,.05,1.)),.072);
    if(vPos.y< -1.19 && vPos.y> -2.08 && metal<.62) {
      float a=length(vPos.xz);
      float shade=mix(.56,.98,smoothstep(.72,1.89,a))*(.84+.16*smoothstep(-2.07,-1.93,vPos.y));
      c*=shade*(.91+.09*max(N.y,0.));
      c+=vec3(.16,.102,.044)*smoothstep(1.35,1.78,a)*max(N.y,.0);
    }
    gl_FragColor=vec4(c,1.);
  }`
function paint(color,gloss=.6,metal=.05,soft=.003) {
  const tint=new T.Color(color).convertLinearToSRGB()
  return new T.ShaderMaterial({vertexShader:studioVS,fragmentShader:enamelFS,side:T.DoubleSide,
    uniforms:{tint:{value:tint},gloss:{value:gloss},metal:{value:metal},soft:{value:soft}}})
}
function materials(){
  return {
    gold:paint(0xf1b961,.748,.92,.0013), pale:paint(0xf3c479,.71,.79,.003),
    star:paint(0xffb031,.72,.795,.004),
    antique:paint(0xc48131,.64,.88,.002),darkGold:paint(0x966027,.6,.85,.004),
    satin:paint(0xecab4a,.55,.61,.009),ribbon:paint(0xcf101e,.54,.14,.009),
    scarlet:paint(0xd31324,.97,.12,.0002),red:paint(0xae0817,.82,.11,.001),
    pearl:paint(0xffedd0,.6,.16,.005),ice:paint(0xc1e6e7,.78,.26,.002),
    teal:paint(0x047060,.8,.14,.002),pine:paint(0x094135,.36,.04,.009),
    wood:paint(0x532c14,.05,0,.02),
    paper:[paint(0xb71525,.24,.02,.036),paint(0x0b6a57,.32,.08,.02),paint(0xffe6ba,.2,0,.02),paint(0xd59b43,.38,.45,.013),paint(0x940e22,.3,.07,.012)],
    wire:paint(0xb57a26,.38,.58,.005)
  }
}
function makeGlass(group,segments){
  const geo=new T.SphereGeometry(3,segments,Math.round(segments*.68))
  const back=mesh(group,geo,new T.ShaderMaterial({
    vertexShader:studioVS,side:T.BackSide,transparent:true,depthWrite:false,
    fragmentShader:`
      varying vec3 vN,vV;
      void main(){
        vec3 n=normalize(vN),v=normalize(vV);
        float f=1.-abs(dot(n,v));
        float center=1.-smoothstep(.1,.98,length(n.xy-vec2(.0,.1)));
        vec3 color=mix(vec3(.055,.195,.204),vec3(.5,.69,.67),f*.68);
        color+=vec3(.32,.24,.1)*center+vec3(.05,.11,.09)*n.y;
        gl_FragColor=vec4(color,.33+.097*f);
      }`
  }))
  back.renderOrder=-10
  const glass=mesh(group,geo,new T.ShaderMaterial({
    vertexShader:studioVS,side:T.FrontSide,transparent:true,depthWrite:false,uniforms:{shift:{value:0}},
    fragmentShader:`
      varying vec3 vN,vV;
      uniform float shift;
      float soft(float x,float width){return exp(-x*x/width);}
      float panel(vec2 uv,vec2 c,vec2 wh,float slope,float blur){
        vec2 d=uv-c;d.x+=d.y*slope;
        return 1.-smoothstep(1.-blur,1.+blur,length(d/wh));
      }
      void main(){
        vec3 n=normalize(vN),v=normalize(vV);
        float f=clamp(dot(n,v),0.,1.);
        vec3 r=reflect(-v,n);
        float a=atan(n.y,n.x)+shift;
        float rim=pow(1.-f,2.35);
        float sheen=.54+.32*sin(4.*a-.3)+.13*sin(9.*a+.52);
        float edge=soft(f-.061,.0012)+.72*soft(f-.156,.00016);
        float arcL=soft(a-2.39,.18), arcR=soft(a-.58,.26);
        float light=soft(f-.465,.005)*arcL*.40+soft(f-.39,.0013)*arcR*.32;
        light+=soft(f-.32,.00032)*soft(a-1.76,.18)*.39;
        light+=soft(f-.338,.00013)*soft(a-2.47,.042)*.45;
        light+=soft(f-.27,.0006)*soft(a+.41,.19)*.38;
        light+=soft(f-.425,.002)*soft(a+2.69,.08)*.25;
        float box=panel(vec2(a,f),vec2(2.41,.54),vec2(.255,.064),.86,.33);
        box+=panel(vec2(a,f),vec2(2.78,.535),vec2(.072,.043),.9,.5)*.92;
        box+=panel(vec2(a,f),vec2(.78,.53),vec2(.22,.045),-.62,.6)*.53;
        float glow=pow(max(dot(r,normalize(vec3(-.71,.68,-.13))),0.),10.)*.36;
        glow+=pow(max(dot(r,normalize(vec3(.76,.56,-.29))),0.),19.)*.16;
        float reflected=soft(f-.207,.0016)*(.5+.5*cos(a*46.+2.7))*.16*soft(a-.34,.39);
        reflected+=soft(f-.587,.00019)*soft(a-2.49,.052)*.65+soft(f-.322,.00023)*soft(a-.75,.044)*.46;
        reflected+=soft(f-.231,.0008)*soft(a+2.09,.08)*.22;
        float shine=light+box*.57+glow*.88+edge*sheen*1.025+reflected;
        vec3 base=mix(vec3(.50,.76,.82),vec3(.92,.96,.94),.34+sheen*.33);
        base=mix(base,vec3(1.,.846,.605),max(0.,-n.y)*.85+soft(a-.28,.05)*rim*.74);
        vec3 color=mix(base,vec3(1.,1.,.974),clamp(shine+.07,0.,1.));
        float alpha=.008+rim*(.17+.395*sheen)+shine*.74+.062*soft(f-.278,.014)*sheen;
        gl_FragColor=vec4(color,clamp(alpha,0.,.94));
      }`
  }))
  glass.renderOrder=20
  return glass
}
function drawBand(ctx,w,h){
  const gradient=ctx.createLinearGradient(0,0,0,h)
  for(const [v,c] of [[0,'#321d0b'],[.11,'#0c2e26'],[.36,'#114433'],[.54,'#0d392e'],[.9,'#082a23'],[1,'#051811']])gradient.addColorStop(v,c)
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  ctx.strokeStyle=ctx.fillStyle='#ffda87'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='500 78px Georgia,serif'
  ctx.lineWidth=2
  for(let k=0;k<=4;k++){
    const mid=k*w/4
    ctx.save();ctx.translate(mid,h/2)

    ctx.fillText(String(CARD.year).split('').join(' '),0,4)
    for(let sign of [-1,1]){
      ctx.save();ctx.scale(sign,1);ctx.translate(150,0)
      for(let i=0;i<2;i++){
        const x=i*178
        ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+43,-44,x+121,36,x+175,0);ctx.stroke()
        for(let j=0;j<5;j++){
          let u=x+28+j*28,y=13*sin(j*1.17-PI/2)
          ctx.beginPath();ctx.ellipse(u,y+(j%2?11:-9),13,4,(j%2?.7:-.7)+.42,0,TAU);ctx.fill()
        }
        ctx.beginPath();ctx.arc(x,0,5,0,TAU);ctx.fill()
        ctx.beginPath();ctx.arc(x+13,0,2,0,TAU);ctx.fill()
      }
      ctx.restore()
    }
    ctx.restore()
  }

  for(let k=0;k<4;k++){
    ctx.save();ctx.translate(w*(k+.5)/4,h/2);ctx.fillStyle='#0a3427'
    ctx.beginPath();ctx.arc(0,0,44,0,TAU);ctx.fill();ctx.stroke()
    for(let i=0;i<6;i++){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,37);ctx.moveTo(-9,27);ctx.lineTo(0,19);ctx.lineTo(9,27);ctx.stroke()
      ctx.rotate(PI/3)
    }
    ctx.restore()
  }
}
function plinth(root,m,quality){
  const radial=quality?120:80
  const turn=(points,mat)=>mesh(root,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),radial),mat)
  const ring=(r,y,tube,mat)=>{mesh(root,new T.TorusGeometry(r,tube,8,radial),mat,0,y).rotation.x=PI/2}
  turn([[0,-2.978],[2.20,-2.978],[2.31,-2.956],[2.356,-2.9],[2.36,-2.873],[2.34,-2.83],[2.16,-2.762],[2.065,-2.69],[2.065,-2.36],[2.11,-2.315],[2.229,-2.259],[2.264,-2.21],[2.242,-2.158],[2.20,-2.13],[2.07,-2.1],[0,-2.1]],m.gold)
  ring(2.285,-2.948,.027,m.pale);ring(2.354,-2.875,.026,m.pale)
  ring(2.296,-2.811,.024,m.darkGold);ring(2.247,-2.798,.024,m.pale)
  ring(2.095,-2.722,.039,m.antique)
  const band=texture(4096,124,drawBand)
  mesh(root,new T.CylinderGeometry(2.08,2.08,.358,radial,1,true,-PI),new T.MeshBasicMaterial({map:band}),0,-2.526)
  ring(2.075,-2.695,.024,m.pale);ring(2.075,-2.355,.029,m.pale)
  ring(2.117,-2.316,.027,m.antique);ring(2.18,-2.286,.018,m.darkGold)
  ring(2.235,-2.244,.039,m.gold);ring(2.212,-2.156,.041,m.pale)
  ring(2.137,-2.108,.032,m.antique)
  // 雪台上绘制环境遮蔽和礼盒的接触阴影。
  const ao=texture(768,768,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    g.addColorStop(0,'#426462');g.addColorStop(.43,'#92acae');g.addColorStop(.66,'#e3eaeb')
    g.addColorStop(.94,'#fff9ed');g.addColorStop(1,'#dadfda');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
    const rnd=seededRandom(800)
    for(let i=0;i<25000;i++){
      ctx.fillStyle=i%3?'#ffffff70':'#6b98ad33';ctx.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1.2)
    }
  })
  const snow=new T.MeshBasicMaterial({map:ao,side:T.DoubleSide})
  const top=new T.CircleGeometry(2.145,radial)
  top.rotateX(-PI/2)
  mesh(root,top,snow,0,-2.056)
  turn([[1.99,-2.17],[2.145,-2.12],[2.15,-2.085],[2.14,-2.056],[2.07,-2.048]],new T.MeshBasicMaterial({color:0xeff1e8}))
  return (x,z,r)=>{
    const ctx=ao.image.getContext('2d')
    const u=384+x*179,v=384+z*179
    const g=ctx.createRadialGradient(u,v,0,u,v,r*179)
    g.addColorStop(0,'#192830c2');g.addColorStop(.45,'#333d4277');g.addColorStop(1,'#49666100')
    ctx.fillStyle=g;ctx.fillRect(0,0,768,768);ao.needsUpdate=true
  }
}
