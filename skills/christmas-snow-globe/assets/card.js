const $=selector=>document.querySelector(selector)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const root=document.documentElement
const cover=$('#cover'),inside=$('#inside'),opening=$('#open'),controls=$('.transport')
const replay=$('#replay'),movie=$('video'),cinema=$('#cinema'),pause=$('#pause'),film=$('#film')
const audio=$('#song'),music=$('#music')
let globe=null,phase='cover',soundsOn=!!CARD.music,soundSession=0
let ready=false,noticeId=0
function notice(text,delay=3600){
  const box=$('#notice')
  clearTimeout(noticeId);box.textContent=text;box.hidden=false
  noticeId=setTimeout(()=>box.hidden=true,delay)
}
function fill(){
  document.title='给'+CARD.recipient+'的圣诞来信 · '+CARD.year
  document.querySelectorAll('.name').forEach(n=>n.textContent=CARD.recipient)
  document.querySelectorAll('.year').forEach(n=>n.textContent=CARD.year)
  $('.stamp-date').textContent=CARD.year+'.12.25'
  $('.wish').textContent=CARD.greeting
  for(const line of CARD.note){
    const row=document.createElement('span')
    row.textContent=line;$('.note').append(row)
  }
  // 输入略长的称呼或祝福时，在信纸的固定区域内收紧字号，仍保留文字与照片的间距。
  const fitWriting=()=>{
    const letter=$('.letter')
    if(!letter.clientWidth)return
    for(const [selector,defaultSize,limit] of [['.wish',5.3,.122],['.note',3.97,.133]]){
      const block=$(selector)
      let size=defaultSize
      block.style.fontSize=size+'cqw'
      while(block.offsetHeight>letter.clientHeight*limit+1&&size>2.4){
        size-=.12
        block.style.fontSize=size.toFixed(2)+'cqw'
      }
    }
  }
  const names=[...String(CARD.recipient)].length
  if(names>4){
    $('.address').style.fontSize=max(3.5,7.15*4/names)+'cqw'
    $('.letter-to').style.fontSize=max(3,6.5*4/names)+'cqw'
  }
  document.fonts.ready.then(fitWriting)
  new ResizeObserver(fitWriting).observe($('.letter'))
  opening.setAttribute('aria-label','打开你的圣诞树')
  $('#title').setAttribute('aria-label','给'+CARD.recipient+'的圣诞来信，'+CARD.year+'年')
}
function labelSound(){
  const playing=!audio.paused&&soundsOn
  music.classList.toggle('playing',playing)
  music.setAttribute('aria-pressed',String(soundsOn))
  music.setAttribute('aria-label',soundsOn?'关闭音乐':'开启音乐')
  music.querySelector('use').setAttribute('href',soundsOn?'#a-note':'#a-mute')
  music.querySelector('span').textContent=soundsOn?'音乐':'已静音'
}
function soundFailure(){
  soundsOn=false;labelSound()
  notice('音乐未能播放，点右上角的音乐按钮可重试。',5000)
}
function startSound(){
  if(!soundsOn||!CARD.music||!audio.paused)return
  const id=++soundSession
  try{
    if(!audio.hasAttribute('src'))audio.src=CARD.music
    const playing=audio.play()
    if(playing)playing.then(()=>{
      if(id!==soundSession)return
      labelSound()
      if($('#notice').textContent.startsWith('音乐未能播放'))$('#notice').hidden=true
    }).catch(()=>{
      if(id===soundSession&&soundsOn)soundFailure()
    })
  }catch{soundFailure()}
}
audio.loop=true;audio.volume=clamp(Number(CARD.volume)||.46,0,1)
audio.addEventListener('playing',labelSound)
audio.addEventListener('pause',labelSound)
audio.addEventListener('error',()=>{if(soundsOn)soundFailure()})
music.addEventListener('click',()=>{
  if(!CARD.music){notice('没有找到音乐文件。');return}
  soundsOn=!soundsOn
  if(!soundsOn){soundSession++;audio.pause()}
  else if(phase!=='cover'){if(audio.error)audio.removeAttribute('src');startSound()}
  else notice('打开贺卡时将播放音乐。',2200)
  labelSound()
})
function galleryThumb(photo,num){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=c.height=384;c.setAttribute('aria-hidden','true')
  ctx.fillStyle='#184632';ctx.fillRect(0,0,384,384)
  ctx.fillStyle='#fae0a3';ctx.textAlign='center';ctx.font='118px Georgia';ctx.fillText(String(num+1),192,225)
  const button=document.createElement('button')
  button.className='print';button.setAttribute('aria-label','查看第'+(num+1)+'张照片，'+photo.alt)
  button.append(c);$('#thumbnails').append(button)
  button.addEventListener('click',()=>showPhoto(num,button))
  const image=new Image()
  image.decoding='async'
  if(photo.src)image.src=photo.src
  const decoded=photo.src?image.decode():Promise.reject()
  decoded.then(()=>{
    // 浏览器按 EXIF 方向解码，焦点基于正向显示后的图像坐标。这里仅绘制挂件的小缩略图。
    const [fx,fy,magnify]=photo.focus||[.5,.5,1]
    const w=image.naturalWidth,h=image.naturalHeight,d=min(w,h)/max(magnify||1,1)
    const x=clamp(w*fx-d/2,0,w-d),y=clamp(h*fy-d/2,0,h-d)
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,x,y,d,d,0,0,c.width,c.height)
    globe?.updateThumb(num)
  }).catch(()=>{
    button.setAttribute('aria-label','第'+(num+1)+'张照片加载失败')
    notice('第'+(num+1)+'张照片暂时无法加载。')
  })
  return c
}
const showPhoto=buildAlbum(()=>globe?.stop(),()=>{if(phase==='main')globe?.start()})
function unavailable(status){
  $('.globe-block').classList.toggle('unavailable',status)
  $('#webgl-error').hidden=!status
  $('#loading').hidden=true
}
function prepareGlobe(thumbs){
  if(ready)return
  ready=true
  try{
    globe=buildGlobe(thumbs,showPhoto,unavailable)
    $('#loading').hidden=true
    if(phase==='main')globe.start()
  }catch{unavailable(true)}
}
$('#retry').addEventListener('click',()=>location.reload())
function ambient(){
  const canvas=$('#lights'),ctx=canvas.getContext('2d')
  const random=seededRandom(701)
  let w=0,h=0,id=0,last=0,phaseT=0,dots
  const glow=document.createElement('canvas');glow.width=glow.height=80
  const g=glow.getContext('2d'),gradient=g.createRadialGradient(40,40,0,40,40,40)
  gradient.addColorStop(0,'#fffcdb');gradient.addColorStop(.10,'#ffe58a')
  gradient.addColorStop(.27,'#ffbc385e');gradient.addColorStop(1,'#ffb44200')
  g.fillStyle=gradient;g.fillRect(0,0,80,80)
  function draw(now){
    id=0
    if(!document.hidden && !motion.matches)id=requestAnimationFrame(draw)
    if(now && now-last<33)return
    phaseT+=min((now-last||0)*.001,.09)
    last=now||0
    ctx.clearRect(0,0,w,h)
    const t=phaseT
    for(const p of dots){
      const [x0,y0,r,k,s,kind]=p,x=x0+9*sin(t*.43+k),y=(y0+t*s)%(h+32)-16
      ctx.globalAlpha=(.65+.33*sin(t*1.2+k))*(kind>.87?.82:.66)
      const dim=(kind<.18?13:7)*r
      if(kind<.18)ctx.globalAlpha*=.21
      ctx.drawImage(glow,x-dim/2,y-dim/2,dim,dim)
      if(kind>.907){
        ctx.beginPath();ctx.moveTo(x,y-r*4)
        ctx.quadraticCurveTo(x+.3,y-.5,x+3*r,y);ctx.quadraticCurveTo(x+.3,y+.4,x,y+r*4)
        ctx.quadraticCurveTo(x-.3,y+.5,x-r*3,y);ctx.quadraticCurveTo(x-.3,y-.5,x,y-r*4)
        ctx.fillStyle='#ffedac';ctx.fill()
      }
    }
    ctx.globalAlpha=1
  }
  function resize(){
    const ratio=min(devicePixelRatio,1.5)
    w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio)
    dots=Array.from({length:clamp(Math.round(w*h/11750),37,166)},()=>{
      const kind=random()
      return [random()*w,random()*h,.47+random()*(kind<.18?2.95:1.64),random()*TAU,2+random()*6,kind]
    })
    cancelAnimationFrame(id);draw(0)
  }
  addEventListener('resize',resize);motion.addEventListener('change',resize)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!id)draw(0)})
  resize()
}
// 一条可暂停的时间轴管理封口、信纸、无声视频与场景显现。跳过和重播会清理同一组状态。
const tracks=[]
let pos=0,paused=false,lastTime=0,raf=0,filmStarted=false,hiddenPause=false
const endTime=5040
function track(node,delay,duration,keys,easing='cubic-bezier(.34,.04,.24,1)'){
  const a=$(node).animate(keys,{duration,delay,easing,fill:'both'})
  a.pause();a.currentTime=0;tracks.push(a)
}
function animateMail(){
  track('.heading',0,525,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-25px)'}])
  track('.open-space',0,410,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px)'}])
  track('.mail',0,1690,[{transform:'rotate(-2.8deg) scale(1)',opacity:1},{transform:'translateY(9%) scale(1.06)',opacity:1,offset:.48},{transform:'translateY(28%) scale(.98)',opacity:1,offset:.75},{transform:'translateY(70%) scale(.83)',opacity:0}],'cubic-bezier(.4,.05,.54,1)')
  track('.flap',238,620,[{transform:'rotateX(0)'},{transform:'rotateX(174deg)'}])
  track('.insert',680,918,[{transform:'translateY(0)'},{transform:'translateY(-77%)',offset:.74,opacity:1},{transform:'translateY(-108%) scale(.82)',opacity:0}])
  track('.burst',775,1090,[{opacity:0,transform:'translateY(-32%) scale(.28)'},{opacity:1,transform:'translateY(-48%) scale(1.26)',offset:.56},{opacity:0,transform:'translateY(-55%) scale(2.16)'}])
  track('#film',1230,3690,[{opacity:0,transform:'scale(.52)'},{opacity:1,transform:'scale(1)',offset:.19},{opacity:1,transform:'scale(1)',offset:.817},{opacity:0,transform:'scale(1.09)'}],'linear')
  track('.globe-block',4090,895,[{opacity:0,transform:'translateX(var(--offset)) scale(.91)'},{opacity:1,transform:'none'}])
  track('.letter-wrap',4240,800,[{opacity:0,translate:'10% 5%'},{opacity:1,translate:'0 0'}])
}
// 默认先画星光树。可选短片要有实际画面和播放进度才接管显示。
let lastClipTime=0,lastProgress=0,clipFailed=false,clipRun=0
function tryMovie(){
  if(!CARD.opening||movie.error||clipFailed)return
  const id=++clipRun
  movie.muted=true;movie.defaultMuted=true
  const fallback=()=>{
    if(id!==clipRun||phase!=='opening'||paused)return
    clipFailed=true;movie.pause();film.classList.add('no-film')
  }
  try{Promise.resolve(movie.play()).catch(fallback)}catch{fallback()}
}
function drawOpening(){
  const elapsed=pos-1260
  if(!clipFailed&&CARD.opening){
    if(movie.error||movie.ended)clipFailed=true
    else if(movie.readyState>=2 && movie.videoWidth>0 && movie.currentTime>lastClipTime+.002){
      lastClipTime=movie.currentTime;lastProgress=elapsed
      film.classList.remove('no-film')
    }else if(elapsed-lastProgress>650)clipFailed=true
    if(clipFailed){++clipRun;movie.pause();film.classList.add('no-film')}
  }
  if(film.classList.contains('no-film'))drawSpiral(elapsed)
}
function playFrame(now){
  if(phase!=='opening'||paused)return
  pos+=lastTime?min(100,now-lastTime):0;lastTime=now
  if(pos>=endTime){finish();return}
  for(const track of tracks)track.currentTime=pos
  $('.flap').style.zIndex=pos>487?'0':'3'
  if(!filmStarted&&pos>=1260){filmStarted=true;tryMovie()}
  if(filmStarted)drawOpening()
  if(pos>=4050&&inside.style.visibility!=='visible'){
    inside.style.visibility='visible';inside.style.opacity='1'
    globe?.start()
  }
  raf=requestAnimationFrame(playFrame)
}
function setPause(state){
  if(phase!=='opening')return
  paused=state;lastTime=0
  pause.querySelector('span').textContent=state?'继续':'暂停'
  pause.querySelector('use').setAttribute('href',state?'#a-play':'#a-pause')
  cancelAnimationFrame(raf)
  if(state){++clipRun;movie.pause()}
  else{if(filmStarted)tryMovie();raf=requestAnimationFrame(playFrame)}
}
function finish(){
  if(phase==='main')return
  cancelAnimationFrame(raf);++clipRun;movie.pause()
  phase=root.dataset.phase='main'
  controls.hidden=cinema.hidden=true;replay.hidden=false
  inside.inert=false;inside.setAttribute('aria-hidden','false')
  cover.inert=true;cover.setAttribute('aria-hidden','true')
  inside.style.removeProperty('visibility');inside.style.removeProperty('opacity')
  for(const anim of tracks)anim.cancel()
  tracks.length=0;$('.flap').style.removeProperty('z-index')
  if(!ready)$('#loading').hidden=false
  if(!CARD.opening)film.classList.add('no-film')
  globe?.start()
  if(!$('#webgl-error').hidden)$('#retry').focus({preventScroll:true})
  else $('#touch').focus({preventScroll:true})
}
function openCard(){
  if(phase==='opening')return
  const restart=phase==='main'
  phase=root.dataset.phase='opening'
  startSound()
  window.scrollTo(0,0)
  inside.inert=true;inside.setAttribute('aria-hidden','true')
  replay.hidden=true;cover.inert=true
  globe?.stop();globe?.reset()
  if(!ready)setTimeout(()=>prepareGlobe(thumbs),75)
  if(motion.matches&&!restart){finish();return}
  cover.setAttribute('aria-hidden','true')
  cinema.hidden=false;controls.hidden=false
  ++clipRun;lastClipTime=lastProgress=0;clipFailed=false
  film.classList.add('no-film')
  pause.querySelector('span').textContent='暂停'
  pause.querySelector('use').setAttribute('href','#a-pause')
  if(movie.readyState>=1)movie.currentTime=0
  pos=lastTime=0;paused=filmStarted=hiddenPause=false
  root.style.setProperty('--offset',getComputedStyle($('.layout')).flexDirection==='row'?'33%':'0%')
  animateMail()
  $('#skip').focus({preventScroll:true})
  raf=requestAnimationFrame(playFrame)
}
fill();labelSound()
if(CARD.opening){movie.muted=true;movie.src=CARD.opening}
movie.addEventListener('error',()=>film.classList.add('no-film'))
for(const btn of [opening,$('.mail'),replay])btn.addEventListener('click',openCard)
pause.addEventListener('click',()=>{hiddenPause=false;setPause(!paused)})
$('#skip').addEventListener('click',finish)
document.addEventListener('keydown',e=>{
  if(phase==='opening'&&e.key==='Escape')finish()
})
document.addEventListener('visibilitychange',()=>{
  if(phase!=='opening')return
  if(document.hidden&&!paused){hiddenPause=true;setPause(true)}
  else if(!document.hidden&&hiddenPause){hiddenPause=false;setPause(false)}
})
motion.addEventListener('change',()=>{if(motion.matches&&phase==='opening')finish()})
const thumbs=CARD.photos.map(galleryThumb)
ambient()
if(!CARD.music)notice('没有找到音乐文件，贺卡仍可打开。')
if('requestIdleCallback' in window)requestIdleCallback(()=>prepareGlobe(thumbs),{timeout:1050})
else setTimeout(()=>prepareGlobe(thumbs),190)

