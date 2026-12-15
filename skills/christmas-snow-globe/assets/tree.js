// 真实枝条、针叶和小枝都围绕主干生长。种子固定，重播和重新打开时位置不变。
function firRadius(y){ return max(.08,.117+(1.95-y)*.514) }
function fir(group,m,rich,rand,plans){
  const xyz=[],rgb=[]
  const push=(p,c,k)=>{
    xyz.push(p.x,p.y,p.z)
    rgb.push(c[0]*k,c[1]*k,c[2]*k)
  }
  // 针叶使用线性颜色，每根从内侧阴影渐变到稍亮的叶梢。
  const dark=[.008,.049,.026],pine=[.018,.135,.062],leaf=[.056,.248,.128],sage=[.123,.34,.185],frost=[.76,.84,.76]
  function spray(a,b,side,normal,light,count,width,needleLength,snow){
    const dir=b.clone().sub(a)
    const fwd=dir.clone().normalize()
    const root=side.clone().multiplyScalar(width*.89)
    push(a.clone().sub(root),dark,light*.63);push(a.clone().add(root),pine,light*.52);push(b,pine,light)
    const tip=snow?frost:(rand()>.7?sage:leaf)
    for(let j=0;j<count;j++){
      const u=j/(count-1),sign=(j%2?1:-1)
      const pos=a.clone().addScaledVector(dir,u)
      const angle=rand()*2.2-1.1
      const scale=needleLength*(.65+.5*rand())*(1-.45*u)
      const extrusion=side.clone().multiplyScalar(sign*cos(angle)).addScaledVector(normal,sin(angle)+.25)
      let end=pos.clone().addScaledVector(extrusion,scale).addScaledVector(fwd,(u+.56+rand()*.62)*scale)
      const w=width*(.75+rand()*.82)
      const base=pos.clone().addScaledVector(fwd,w*1.28).addScaledVector(normal,-w*.66)
      const sh=light*(.65+rand()*.48)
      const icy=snow&&angle>-.2
      push(pos.clone().addScaledVector(normal,w*.65).addScaledVector(fwd,-w),icy?leaf:dark,sh)
      push(base,icy?sage:pine,sh*.85)
      push(end,icy?frost:(!snow&&rand()>.24?tip:pine),sh*(.85+rand()*.4))
    }
  }
  const tiers=rich?12:10
  for(let i=0;i<tiers;i++){
    const f=i/(tiers-1),height=-1.33+f*3.17,limbs=Math.round((rich?22:17)-f*(rich?15:12))
    for(let j=0;j<limbs;j++){
      const theta=j*TAU/limbs+i*2.43+rand()*.175
      const radial=V(sin(theta),0,cos(theta)),lateral=V(cos(theta),0,-sin(theta))
      const y=height+(rand()-.5)*(.19-.12*f)
      const r=firRadius(y)*(.88+rand()*.145)
      const lift=min(.52,.28+f*.06+rand()*.21,2.02-y)
      const lean=(rand()-.5)*r*.28
      const stem=u=>radial.clone().multiplyScalar(r*u).addScaledVector(lateral,lean*u*u).setY(y+lift*pow(1-u,1.56)+.055*u*u*u)
      const strength=(.66+rand()*.42)*(.84+f*.19)
      const n=rich?9:7
      const k=clamp(.53+.42*r,.52,1.05)
      for(let l=0;l<n;l++){
        const t=.14+.83*l/n
        const start=stem(t)
        const su=.25+.9*t
        const len=(.12+r*.19)*(.5+.68*(1-t))*(.88+rand()*.29)
        for(let side of [-1,1]){
          const end=start.clone().addScaledVector(lateral,side*len).addScaledVector(radial,len*(1.06+.6*t))
          end.y+=k*(-.12+.2*t+.20*rand())
          const dir=end.clone().sub(start).normalize()
          const across=V(dir.z,0,-dir.x).normalize()
          const up=dir.clone().cross(across).normalize()
          const ice=t>.61&&rand()<.105
          spray(start,end,across,up,strength*su,rich?26:17,k*(rich?.019:.024),k*.117,ice)
        }
        if(l%2===1) {
          const end=start.clone().addScaledVector(radial,len*1.04).addScaledVector(lateral,len*(rand()-.5))
          end.y+=k*(.11+rand()*.12)
          spray(start,end,lateral,V(0,.8,0),strength*su*.84,rich?19:13,k*.019,k*.115,false)
        }
        if(l>0) {
          const prev=stem(t-.83/n)
          spray(prev,start,lateral,V(0,1,0),strength*su*.6,rich?10:6,k*.028,k*.105,false)
        }
      }
      spray(stem(.75),stem(1),lateral,V(0,1,0),strength,rich?31:21,.02*k,.134*k,rand()<.13)
    }
  }
  // 树心保证从仰视角也能看到完整的暗部，针叶保留稀疏边缘。
  mesh(group,new T.CylinderGeometry(.025,1.215,3.05,22),new T.MeshBasicMaterial({color:0x073224}),0,.24)
  mesh(group,new T.CylinderGeometry(.085,.20,3.7,12),m.wood,0,-.205)
  // 给黄铜相框和星顶实际留出空间，调整穿插的顶点，不覆盖深度测试。
  for(let i=0;i<xyz.length;i+=3){
    let x=xyz[i],y=xyz[i+1],z=xyz[i+2]
    if(y>1.46){
      let t=clamp((y-1.46)/.59,0,1)
      xyz[i]*=1-t*.56;xyz[i+2]*=1-t*.56
      xyz[i+1]=1.46+(y-1.46)*.63
    }else if(z>.15){
      for(const a of plans){
        const dx=x-a.x,dy=y-a.y
        if(abs(dx)>a.r+.09||abs(dy)>a.r+.09)continue
        const distance=dx*dx+dy*dy
        if(distance<(a.r+.085)*(a.r+.085)){
          const limit=a.z-.105-dx*Math.tan(Math.atan2(a.x,a.z)*.45)+dy*.05
          if(z>limit)xyz[i+2]=min(xyz[i+2],limit)
        }
      }
    }
  }
  const g=vertexShape(xyz,null,rgb)
  const needles=mesh(group,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  needles.userData.keep=true
  return needles
}
function polyStar(parent,material,r,thickness,x=0,y=0,z=0){
  const p=[],edge=[]
  for(let i=0;i<10;i++){
    let angle=i*PI/5,rad=i%2?r*.465:r
    edge.push([rad*sin(angle),rad*cos(angle),0])
  }
  for(let sign of [1,-1])for(let i=0;i<10;i++){
    let a=edge[i],b=edge[(i+1)%10]
    p.push(0,0,sign*thickness,...(sign>0?b:a),...(sign>0?a:b))
  }
  const g=vertexShape(p);g.computeVertexNormals()
  return mesh(parent,g,material,x,y,z)
}
// 绸带是沿曲线弯折的薄面，蝴蝶结的两翼有独立的内外侧。
function ribbon(parent,points,mat,width,axis,edge=15,taper=false){
  const path=new T.CatmullRomCurve3(points)
  const p=[],idx=[]
  for(let i=0;i<=edge;i++){
    const t=i/edge,v=path.getPoint(t),d=path.getTangent(t)
    const w=axis.clone().addScaledVector(d,-axis.dot(d)).normalize()
    const across=d.clone().cross(w).normalize()
    const s=width*(taper?.6+t*.7:.65+.45*sin(t*PI))
    for(let j=-1;j<=1;j++){
      const q=v.clone().addScaledVector(w,j*s).addScaledVector(across,(j===0?s*.18:0))
      if(taper&&i===edge&&j===0)q.addScaledVector(d,-width*.69)
      p.push(q.x,q.y,q.z)
    }
    if(i>0)for(let j=0;j<2;j++){
      let a=i*3+j;idx.push(a-3,a,a-2,a-2,a,a+1)
    }
  }
  const g=vertexShape(p,idx);g.computeVertexNormals()
  mesh(parent,g,mat)
}
function bow(group,m,s,mat,isGift=false){
  const base=at(group,new T.Group())
  base.scale.setScalar(s)
  for(const side of [-1,1]){
    const v=(x,y,z)=>V(side*x,y,z)
    if(isGift){
      ribbon(base,[v(0,.01,0),v(.086,.103,.012),v(.174,.122,.025),v(.19,.061,.012),v(.107,.023,0),v(0,.03,0)],mat,.044,V(.1,.03,1),17)
      ribbon(base,[v(0,.024,0),v(.104,.043,.037),v(.225,.001,.082)],mat,.049,V(-side*.4,0,1),8,true)
    }else{
      ribbon(base,[v(.01,0,.013),v(.076,.051,0),v(.16,.059,.015),v(.171,.01,.039),v(.111,-.026,.048),v(.014,0,.047)],mat,.044,V(0,.59,1),16)
      ribbon(base,[v(.01,0,.02),v(.06,-.072,.01),v(.11,-.148,.028)],mat,.034,V(side,-.6,0),10,true)
    }
  }
  const bead=mesh(base,new T.SphereGeometry(.047,12,9),isGift?mat:m.pale,0,isGift?.044:.002,.03)
  bead.scale.set(.95,1.1,.85)
  return base
}
function presents(group,m,shadow,rich){
  const list=[
    // 角度、距离、长宽高、纸色、转角、丝带色
    [-1.30,1.49,.61,.52,.60,1,.05,0],[-.84,1.57,.54,.46,.41,2,.1,1],
    [-.39,1.46,.64,.56,.62,0,.11,0],[.025,1.71,.42,.35,.32,3,-.14,1],
    [.49,1.53,.64,.49,.45,1,.31,0],[.98,1.56,.55,.51,.69,4,.22,0],
    [1.46,1.48,.52,.42,.37,2,.14,1],[1.98,1.49,.66,.57,.58,3,-.11,1],
    [2.55,1.52,.62,.5,.44,0,.25,0],[3.11,1.51,.56,.49,.59,2,.1,1],
    [3.61,1.5,.6,.46,.51,1,-.03,0],[4.14,1.53,.59,.5,.54,4,-.24,0],
    [4.57,1.56,.36,.37,.31,3,-.04,1]]
  for(let [theta,r,w,d,h,color,yaw,b] of list){
    const x=sin(theta)*r,z=cos(theta)*r
    const box=at(group,new T.Group(),x,-2.063,z)
    box.rotation.y=theta+yaw
    const mat=m.paper[color],tie=b?m.ribbon:m.satin
    const lid=h*.24,band=w*.165
    mesh(box,new T.RoundedBoxGeometry(w,h-lid,d,1,.023),mat,0,(h-lid)/2)
    mesh(box,new T.RoundedBoxGeometry(w+.037,lid,d+.037,1,.018),mat,0,h-lid*.5)
    for(let s of [-1,1]){
      mesh(box,new T.BoxGeometry(band,h,.013),tie,0,h/2,s*(d*.5+.018))
      mesh(box,new T.BoxGeometry(.012,h,band),tie,s*(w*.5+.018),h/2,0)
    }
    mesh(box,new T.BoxGeometry(band,.011,d+.041),tie,0,h+.004)
    mesh(box,new T.BoxGeometry(w+.041,.011,band),tie,0,h+.004)
    const knot=bow(box,m,w*1.2,tie,true);knot.position.y=h+.011;knot.rotation.y=.32
    if(rich && (color===0||color===1||color===4)){
      for(let side of [-1,1])for(let j=0;j<3;j++)for(let k=0;k<3;k++){
        const star=mesh(box,new T.CircleGeometry(.012,4),m.pale,side*w*(.17+j*.11),(.145+k*.235+(j%2)*.10)*h,d*.5+.002)
        star.rotation.z=.15
      }
    }
    shadow(x,z,w*1.15)
  }
}
function pendantPlan(){
  return [[-.535,.795,.365],[.745,.325,.374],[-.948,-.311,.382],[.454,-.745,.392]].map(([x,y,r])=>{
    const z=sqrt(pow(firRadius(y)+.31,2)-x*x)
    return {x,y,z,r}
  })
}
function pendants(group,m,plans,thumbs,rich){
  const disks=[]
  const backTex=texture(256,256,(c,w,h)=>{
    c.fillStyle='#0b4037';c.fillRect(0,0,w,h);c.translate(128,128);c.strokeStyle='#fce1a2'
    c.beginPath();c.arc(0,0,110,0,TAU);c.stroke();c.lineWidth=5
    for(let i=0;i<6;i++){
      c.beginPath();c.moveTo(0,0);c.lineTo(0,85)
      for(const t of [23,51]){ c.moveTo(-18,t+19);c.lineTo(0,t);c.lineTo(18,t+19) }
      c.stroke();c.rotate(PI/3)
    }
  })
  for(let i=0;i<4;i++){
    const {x,y,z,r}=plans[i]
    const frame=at(group,new T.Group(),x,y,z)
    frame.rotation.y=Math.atan2(x,z)*.45
    frame.rotation.x=-.052
    frame.rotation.z=[.064,-.049,-.078,.069][i]
    const sections=rich?56:40
    const flat=new T.CylinderGeometry(r,r,.084,sections);flat.rotateX(PI/2)
    const plate=mesh(frame,flat,m.antique)
    plate.userData.photo=i;plate.userData.keep=true
    const geom=new T.CircleGeometry(r-.023,sections)
    const map=new T.CanvasTexture(thumbs[i]);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const disk=mesh(frame,geom,new T.MeshBasicMaterial({map}),0,0,.047)
    disk.userData.photo=i
    const back=mesh(frame,geom,new T.MeshBasicMaterial({map:backTex}),0,0,-.043)
    back.rotation.y=PI;back.userData.photo=i
    const rim=mesh(frame,new T.TorusGeometry(r-.009,.034,10,sections),m.pale,0,0,.037)
    rim.userData.keep=true;rim.userData.photo=i
    mesh(frame,new T.TorusGeometry(r-.042,.010,6,sections),m.gold,0,0,.059)
    mesh(frame,new T.TorusGeometry(r-.019,.021,7,sections),m.pale,0,0,-.04)
    if(rich){
      const pearl=new T.SphereGeometry(.013,6,4)
      for(let j=0;j<48;j++){
        const a=j*TAU/48
        mesh(frame,pearl,m.pale,sin(a)*(r-.008),cos(a)*(r-.008),.066)
      }
    }
    mesh(frame,new T.TorusGeometry(.069,.018,7,20),m.gold,0,r+.052,-.004)
    mesh(frame,new T.CylinderGeometry(.053,.072,.052,14),m.pale,0,r+.026)
    const ribbon=bow(frame,m,1.13,m.ribbon)
    ribbon.position.set(0,r+.044,.08)
    const bowHit=[]
    ribbon.traverse(piece=>{
      if(!piece.isMesh)return
      piece.userData.keep=true;piece.userData.photo=i;bowHit.push(piece)
    })
    curve(frame,[V(0,r+.11,0),V(-.022,r+.253,-.06),V(-x*.16,r+.38,-.33),V(-x*.35,r+.35,-.72)],.01,m.pale)
    disks.push({disk,map,frame,hits:[disk,back,plate,rim,...bowHit]})
  }
  return disks
}
function dressTree(group,m,plans,rich,rand) {
  const excludes=(p,margin)=>plans.some(a=>p.z>a.z-.42&&Math.hypot(p.x-a.x,p.y-a.y)<a.r+margin)
  const lamps=[],positions=[]
  const path=[]
  const turns=4.7
  for(let i=0;i<=199;i++){
    const t=i/199,theta=t*TAU*turns-.66
    let y=1.763-2.986*t-.105*sin(theta*2.3+.3)
    const r=firRadius(y)+.134
    path.push(V(sin(theta)*r,y,cos(theta)*r))
  }
  const cord=new T.CatmullRomCurve3(path)
  mesh(group,new T.TubeGeometry(cord,rich?410:248,.011,5),m.wire)
  const sphere=new T.SphereGeometry(1,rich?18:12,rich?13:9)
  const cap=new T.CylinderGeometry(.028,.034,.046,9)
  const bulbMat=new T.MeshBasicMaterial({color:0xfff4c1})
  const pearl=new T.SphereGeometry(1,8,6)
  const count=rich?165:121
  for(let i=0;i<count;i++){
    const p=cord.getPointAt(i/count)
    if(excludes(p,.058))continue
    const size=.0175+rand()*.016
    mesh(group,pearl,bulbMat,p.x,p.y,p.z).scale.setScalar(size)
    lamps.push([p,.36+rand()*.27,rand()*TAU,rand()])
    positions.push([p,.037])
  }
  // 凹弧状的珠链各自环绕树冠，不贴在屏幕上。
  if(rich)for(let j=0;j<3;j++){
    const yy=-.57+j*.74
    const pearls=112-j*25
    for(let i=0;i<pearls;i++){
      const a=TAU*i/pearls
      const y=yy+.093*cos(a*5+j*.85)
      const r=firRadius(y)+.089
      const p=V(sin(a)*r,y,cos(a)*r)
      if(!excludes(p,.03))mesh(group,pearl,m.pale,p.x,p.y,p.z).scale.setScalar(i%4?.017:.026)
    }
  }
  for(let i=0;i<340 && positions.length<count+(rich?69:46);i++){
    const y=1.609-2.753*Math.pow(rand(),.74),a=rand()*TAU
    const r=firRadius(y)+.139+rand()*.06
    const p=V(sin(a)*r,y,cos(a)*r)
    const size=(.069+rand()*.103)*(y>1.12?.77:1)
    if(excludes(p,size+.077) || positions.some(([q,qr])=>p.distanceTo(q)<size+qr+.03))continue
    positions.push([p,size])
    const mat=[m.red,m.gold,m.scarlet,m.pearl,m.gold,m.scarlet,m.teal,m.ice][i%8]
    mesh(group,sphere,mat,p.x,p.y,p.z).scale.setScalar(size)
    mesh(group,cap,m.pale,p.x,p.y+size+.008,p.z).scale.set(size*7,.75,size*7)
    if(size>.122){
      mesh(group,new T.TorusGeometry(.029,.007,5,10),m.gold,p.x,p.y+size+.046,p.z).rotation.y=a
      if(i%3===0){
        const belt=mesh(group,new T.TorusGeometry(size,.008,5,21),m.pale,p.x,p.y,p.z)
        belt.rotation.x=PI/2
      }
    }
  }
  for(let i=0;i<(rich?66:38);i++){
    const y=1.72-rand()*3.03,a=rand()*TAU,r=firRadius(y)+.08
    const p=V(sin(a)*r,y,cos(a)*r)
    if(!excludes(p,.12)){
      mesh(group,pearl,bulbMat,p.x,p.y,p.z).scale.setScalar(.017)
      lamps.push([p,.22+rand()*.28,rand()*TAU,rand()])
    }
  }
  mesh(group,new T.CylinderGeometry(.034,.056,.405,12),m.gold,0,1.946)
  const star=polyStar(group,m.star,.416,.144,0,2.245,0)
  star.rotation.y=.105
  const edging=[]
  for(let i=0;i<10;i++){
    const a=i*PI/5,r=i%2?.19:.416
    edging.push(V(sin(a)*r,cos(a)*r+2.245,-sin(a)*r*.1))
  }
  for(let i=0;i<10;i++){
    const a=edging[i],b=edging[(i+1)%10]
    curve(group,[a,a.clone().lerp(b,.5),b],.012,bulbMat,2,5)
  }
  lamps.push([V(0,2.236,.15),1.64,.15,2],[V(0,2.653,0),.84,0,3])
  return lamps
}
