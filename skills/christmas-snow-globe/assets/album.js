function buildAlbum(pauseScene,resumeScene) {
  const modal=$('#album'),title=$('#photo-title'),mount=$('.mount'),zone=$('.frame-zone')
  const wait=$('.waiting'),well=$('.light-well')
  let version=0,index=0,source=null,timer,swipe=null,decoding=null
  // 只旋转装裱整体。背景星光和玻璃高光独立响应，照片不做局部变形。
  const toggle=$('#tilt'),feedback=$('#tilt-note')
  let enabled=!motion.matches,sensing=false,ticket=0,neutral=null,sampleTimer,tipTimer
  let x=0,y=0,tx=0,ty=0,frame=0,last=0,tipOff
  const touchScreen=matchMedia('(pointer: coarse)')
  function label(){
    toggle.hidden=motion.matches
    toggle.textContent=sensing?'关闭感应':touchScreen.matches?'倾斜感应':enabled?'关闭倾斜':'开启倾斜'
    toggle.setAttribute('aria-pressed',String(touchScreen.matches?sensing:enabled))
  }
  function tip(text){
    clearTimeout(tipTimer)
    feedback.textContent=text;feedback.hidden=false
    tipTimer=setTimeout(()=>{feedback.hidden=true},2800)
  }
  function move(a,b){
    tx=clamp(a,-1,1);ty=clamp(b,-1,1)
    if(!frame && modal.open && !document.hidden)frame=requestAnimationFrame(paint)
  }
  function paint(now){
    frame=0
    if(!modal.open||document.hidden)return
    const amount=motion.matches?1:1-Math.exp(-Math.min(60,now-last||17)/105)
    last=now;x+=(tx-x)*amount;y+=(ty-y)*amount
    if(Math.abs(x-tx)+Math.abs(y-ty)>.001)frame=requestAnimationFrame(paint)
    else{x=tx;y=ty}
    const s=$('.viewer').style
    s.setProperty('--turn',(x*11.6).toFixed(3)+'deg')
    s.setProperty('--pitch',(-y*8.6).toFixed(3)+'deg')
    s.setProperty('--shine',(48-x*43-y*14).toFixed(2)+'%')
    s.setProperty('--haze-x',(-x*16).toFixed(2)+'px')
    s.setProperty('--haze-y',(-y*12).toFixed(2)+'px')
  }
  function neutralize(){
    clearTimeout(tipOff);neutral=null;move(0,0)
  }
  function sensor(e){
    if(!sensing||!modal.open||document.hidden||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return
    clearTimeout(sampleTimer)
    if(!neutral)neutral=[e.gamma,e.beta]
    const delta=(a,b)=>((a-b+540)%360)-180
    const yaw=delta(e.gamma,neutral[0]),pitch=delta(e.beta,neutral[1])
    if(Math.abs(yaw)>120||Math.abs(pitch)>120){neutralize();return}
    const angle=(screen.orientation?.angle||window.orientation||0)*Math.PI/180
    const damp=d=>Math.sign(d)*Math.max(0,Math.abs(d)-.7)/15
    move(damp(yaw*Math.cos(angle)+pitch*Math.sin(angle)),damp(pitch*Math.cos(angle)-yaw*Math.sin(angle)))
    clearTimeout(tipOff);tipOff=setTimeout(neutralize,1900)
  }
  function resetTilt(){
    ++ticket;clearTimeout(sampleTimer);clearTimeout(tipTimer)
    window.removeEventListener('deviceorientation',sensor)
    sensing=false;toggle.disabled=false;feedback.hidden=true;neutralize();label()
  }
  toggle.addEventListener('click',async()=>{
    if(sensing){resetTilt();return}
    if(!touchScreen.matches){enabled=!enabled;neutralize();label();return}
    const id=++ticket
    toggle.disabled=true
    const unavailable=()=>{
      if(id!==ticket)return
      resetTilt();tip('感应暂不可用，可用手指轻移预览倾斜。')
    }
    try{
      const tilt=window.DeviceOrientationEvent
      if(!tilt)throw new Error()
      if(typeof tilt.requestPermission==='function' && await tilt.requestPermission()!=='granted')throw new Error()
      if(id!==ticket||!modal.open||motion.matches)return
      sensing=true;toggle.disabled=false;label();neutralize()
      window.addEventListener('deviceorientation',sensor)
      sampleTimer=setTimeout(unavailable,2600)
      tip('先持稳手机，再轻轻倾斜。')
    }catch{unavailable()}
  })
  modal.addEventListener('pointermove',e=>{
    if(sensing||motion.matches||!enabled||!e.isPrimary||e.target.closest('button'))return
    const rect=zone.getBoundingClientRect()
    move((e.clientX-rect.left)*2/rect.width-1,(e.clientY-rect.top)*2/rect.height-1)
  })
  modal.addEventListener('pointerleave',()=>{if(!sensing)neutralize()})
  for(const event of ['pointerup','pointercancel'])modal.addEventListener(event,e=>{
    if(!sensing&&e.pointerType!=='mouse')neutralize()
  })
  window.addEventListener('orientationchange',neutralize)
  window.addEventListener('blur',neutralize)
  document.addEventListener('visibilitychange',()=>{if(modal.open&&document.hidden)resetTilt()})
  motion.addEventListener('change',()=>{enabled=!motion.matches;resetTilt()})
  touchScreen.addEventListener('change',resetTilt)
  label()
  const isCurrent=id=>version===id && modal.open
  const fit=()=>{
    const card=mount.firstElementChild
    if(!card)return
    const ratio=Number(card.dataset.ratio)
    const padding=innerWidth<600?9:13
    const w=zone.clientWidth*.958-padding*2,h=zone.clientHeight*.952-padding*2
    const fitted=Math.max(1,Math.min(w,h*ratio))
    card.style.width=(fitted+2*padding)+'px'
    card.style.height=(fitted/ratio+2*padding)+'px'
    card.style.setProperty('--inset',padding+'px')
  }
  new ResizeObserver(fit).observe(zone)
  function selectNext(delta){ select(index+delta,delta) }
  function stopLoad(){
    clearTimeout(timer);wait.hidden=true
    if(decoding){decoding.removeAttribute('src');decoding=null}
    for(const a of zone.getAnimations({subtree:true}))a.cancel()
    mount.replaceChildren()
    well.replaceChildren()
  }
  function dismiss(){
    if(!modal.open)return
    ++version;stopLoad()
    resetTilt();cancelAnimationFrame(frame);frame=x=y=tx=ty=0;paint(0)
    modal.close();swipe=null
    resumeScene()
    if(source?.isConnected)source.focus({preventScroll:true})
  }
  async function select(n,direction=1){
    const id=++version
    index=(n+CARD.photos.length)%CARD.photos.length
    const photo=CARD.photos[index]
    clearTimeout(timer)
    wait.hidden=true;zone.setAttribute('aria-busy','true')
    swipe=null;title.textContent='';$('#count').textContent=''
    // 每次请求有自己的解码对象。旧图立即脱离显示树，不会因异步回调重新出现。
    stopLoad()
    timer=setTimeout(()=>{
      if(!isCurrent(id))return
      wait.textContent='正在展开照片…'
      const small=document.createElement('span');small.lang='en';small.textContent='Loading photo…'
      wait.append(small);wait.hidden=false
    },170)
    try{
      if(!photo.src)throw new Error('缺少照片')
      const image=new Image();decoding=image
      image.alt=photo.alt;image.decoding='async';image.draggable=false
      image.src=photo.src
      await image.decode()
      if(!isCurrent(id))return
      decoding=null
      if(!image.naturalWidth||!image.naturalHeight)throw new Error('无效尺寸')
      const card=document.createElement('div')
      card.className='flip-card'
      card.dataset.ratio=String(image.naturalWidth/image.naturalHeight)
      card.style.setProperty('--start',direction>0?'-179deg':'179deg')
      const front=document.createElement('div')
      front.className='photo-front';front.append(image)
      const back=document.createElement('div')
      back.className='photo-back'
      back.setAttribute('aria-hidden','true')
      back.innerHTML='<svg class="i tree-mark"><use href="#a-tree"/></svg><span></span><div><svg><use href="#sprig"/></svg><svg><use href="#a-star"/></svg><svg><use href="#sprig"/></svg></div>'
      back.querySelector('span').textContent=CARD.recipient+' · '+CARD.year
      card.append(back,front)
      // 即使图片已在缓存，挂载时整张卡片仍为 visibility:hidden，正面另有独立的可见性门控。
      mount.replaceChildren(card);fit()
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      if(!isCurrent(id))return
      clearTimeout(timer);wait.hidden=true
      zone.setAttribute('aria-busy','false')
      title.textContent=photo.alt
      $('#count').textContent=String(index+1).padStart(2,'0')+'   /   '+String(CARD.photos.length).padStart(2,'0')
      if(motion.matches){card.classList.add('still');return}
      const total=842
      // 保持翻转物体本身完全不透明，避免浏览器把双面卡压成平面。
      // 淡入效果只施加在卡背上。少量光点由卡片周围向外散开。
      back.animate([{opacity:0},{opacity:1}],{duration:118,fill:'both'})
      const rng=seededRandom(1313+index)
      for(let j=0;j<17;j++){
        const spark=document.createElement('i')
        well.append(spark)
        const a=TAU*(j+rng())/17
        const x=cos(a)*mount.clientWidth*(.25+.19*rng()),y=sin(a)*mount.clientHeight*(.34+.2*rng())
        spark.style.width=4+rng()*11+'px'
        spark.animate([
          {opacity:0,transform:'translate('+x*.52+'px,'+y*.52+'px) scale(.22)'},
          {opacity:.94,offset:.39},
          {opacity:0,transform:'translate('+x+'px,'+y+'px) scale(1.16)'}
        ],{delay:85+rng()*232,duration:695+rng()*250,fill:'both',easing:'ease-out'})
      }
      // 起始关键帧在解除隐藏之前就绪。到翻过侧边之后才允许正面参与绘制。
      const flip=card.animate([
        {transform:'translateY(24px) rotateY('+ (direction>0?-179:179) +'deg) scale(.49)',offset:0,easing:'cubic-bezier(.19,.7,.43,1)'},
        {transform:'translateY(5px) rotateY('+ (direction>0?-134:134) +'deg) scale(.76)',offset:.29,easing:'ease-in'},
        {transform:'translateY(0px) rotateY('+ (direction>0?-90:90) +'deg) scale(.84)',offset:.46,easing:'cubic-bezier(.18,.85,.25,1)'},
        {transform:'translateY(0) rotateY(0deg) scale(1)',offset:1}
      ],{duration:total,fill:'both'})
      const gate=front.animate([{visibility:'hidden',offset:0},{visibility:'hidden',offset:.459},{visibility:'visible',offset:.46},{visibility:'visible',offset:1}],{duration:total,fill:'both'})
      well.animate([{opacity:0,transform:'scale(.53)'},{opacity:.89,transform:'scale(1.12)',offset:.42},{opacity:.3,transform:'scale(1)'}],{duration:1020,fill:'both'})
      card.classList.add('armed')
      flip.finished.then(()=>{
        if(!isCurrent(id)||!card.isConnected)return
        card.classList.add('still');flip.cancel();gate.cancel()
      }).catch(()=>{})
    }catch{
      if(!isCurrent(id))return
      clearTimeout(timer);wait.textContent='这张照片暂时无法打开，请试试其他照片。'
      wait.hidden=false;zone.setAttribute('aria-busy','false')
    }
  }
  function show(n,trigger) {
    if(!modal.open){
      source=trigger;pauseScene()
      modal.showModal();$('#close').focus({preventScroll:true})
    }
    select(n)
  }
  modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
  $('#close').addEventListener('click',dismiss)
  $('#prev').addEventListener('click',()=>selectNext(-1))
  $('#next').addEventListener('click',()=>selectNext(1))
  modal.addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault()
      selectNext(e.key==='ArrowRight'?1:-1)
    }
  })
  modal.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||!e.isPrimary)return
    swipe={x:e.clientX,y:e.clientY,id:e.pointerId,onImage:!!e.target.closest('.flip-card,.caption')}
    modal.setPointerCapture(e.pointerId)
  })
  modal.addEventListener('pointerup',e=>{
    if(!swipe||e.pointerId!==swipe.id)return
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
    if(abs(dx)>38&&abs(dx)>1.32*abs(dy))selectNext(dx<0?1:-1)
    else if(!swipe.onImage&&Math.hypot(dx,dy)<6)dismiss()
    swipe=null
  })
  modal.addEventListener('pointercancel',()=>swipe=null)
  return show
}
