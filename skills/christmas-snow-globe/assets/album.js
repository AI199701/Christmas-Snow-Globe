function buildAlbum(pauseScene,resumeScene) {
  const modal=$('#album'),title=$('#photo-title'),mount=$('.mount'),zone=$('.frame-zone')
  const wait=$('.waiting'),well=$('.light-well')
  let version=0,index=0,source=null,timer,swipe=null,decoding=null
  const isCurrent=id=>version===id && modal.open
  const fit=()=>{
    const card=mount.firstElementChild
    if(!card)return
    const ratio=Number(card.dataset.ratio)
    const padding=innerWidth<600?9:13
    const w=zone.clientWidth-padding*2,h=zone.clientHeight-padding*2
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
    title.textContent='';$('#count').textContent=''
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
