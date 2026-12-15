// 根据开场时间绘制光带。暂停、跳过和重播共用贺卡时间轴。
const drawSpiral=(()=>{
  const canvas=document.querySelector('#spiral'),ctx=canvas.getContext('2d')
  const rand=seededRandom(383)
  const dust=Array.from({length:260},()=>[rand()*650,rand()*910,rand(),rand()*TAU])
  const lamps=Array.from({length:1160},(_,n)=>[n/1160,rand()*TAU,rand(),rand()])
  const halo=document.createElement('canvas')
  halo.width=halo.height=100
  const paint=halo.getContext('2d'),g=paint.createRadialGradient(50,50,0,50,50,50)
  for(const [p,c] of [[0,'#fffce3'],[.09,'#fff0b6'],[.25,'#ffbe5373'],[.6,'#ffa5401e'],[1,'#ff9d3900']])g.addColorStop(p,c)
  paint.fillStyle=g;paint.fillRect(0,0,100,100)
  function dot(x,y,r,a){
    ctx.globalAlpha=clamp(a,0,1);ctx.drawImage(halo,x-r,y-r,2*r,2*r)
  }
  function star(x,y,n,a){
    ctx.save();ctx.translate(x,y);ctx.scale(n,n);ctx.fillStyle='#fff6c3';ctx.globalAlpha=a
    ctx.beginPath();ctx.moveTo(0,-1)
    for(let i=0;i<4;i++) {ctx.quadraticCurveTo(.05,-.07,.82,0);ctx.rotate(PI/2)}
    ctx.fill();ctx.restore()
  }
  return ms=>{
    const t=ms*.001,progress=min(1,t*.52),tip=clamp((t-1.78)*2.2,0,1)
    ctx.clearRect(0,0,650,910);ctx.globalCompositeOperation='lighter'
    for(const [x,y,k,p] of dust){
      dot(x+sin(t*.8+p)*16,(y+t*(13+30*k))%910,3+4*k,.42+.27*sin(4*t+p))
    }
    const swirl=(f,drift,d)=>{
      const angle=f*TAU*6.6+t*1.75,r=(1-f)*214+drift
      return [325+r*cos(angle),716-f*544+sin(angle)*r*.215+d,sin(angle)]
    }
    for(const [f,p,k,q] of lamps){
      if(f>progress)break
      const width=sin(p)*(8+k*k*61)*(1.16-f)
      const [x,y,z]=swirl(f,width,cos(p)*width*.69)
      const light=(.36+.50*q+.15*z)*(.8+.2*sin(5*t+p))
      dot(x,y,4+q*q*16,light)
      if(k>.98)star(x,y,6+q*9,light)
    }
    const [x,y]=swirl(progress,0,0)
    dot(x,y,62+tip*90,.92);star(x,y,16+tip*36,1)
    if(tip>0){
      for(let j=0;j<20;j++){
        const a=j*PI/10,r=tip*(j%2?87:140)
        dot(x+r*cos(a),y+r*sin(a),9,1-tip*.8)
      }
    }
    ctx.globalAlpha=1
  }
})()
