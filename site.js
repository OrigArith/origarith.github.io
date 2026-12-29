const $ = s => document.querySelector(s)
const menu = $('.menu'), nav = $('nav')
function toggle(open) {
  menu.setAttribute('aria-expanded', open)
  nav.classList.toggle('visible', open)
}
menu.onclick = () => toggle(!nav.classList.contains('visible'))
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggle(false) })
document.addEventListener('keydown', e => { if(e.key==='Escape') toggle(false) })
const links = [...nav.querySelectorAll('a')]
function currentSection() {
  let current = links.filter(a => $(a.hash).getBoundingClientRect().top < innerHeight*.35).pop()
  if(scrollY+innerHeight >= document.body.scrollHeight-3) current = links.at(-1)
  links.forEach(a => a.classList.toggle('active', current===a))
  $('.lang').hash = current?.hash || ''
}
currentSection()
addEventListener('scroll',currentSection,{passive:true})
document.querySelectorAll('[data-show]').forEach(button => {
  const dialog = document.getElementById(button.dataset.show)
  button.onclick = () => {dialog.showModal(); dialog.scrollTop = 0}
  dialog.onclick = e => { if(e.target===dialog) dialog.close() }
})

const canvas = $('canvas'), ctx = canvas.getContext('2d')
const toggleMotion = $('#motion')
let w,h,small,playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let onscreen = false, elapsed = 0, frame, last, pointer=0, goal=0
const {cos,sin,exp,PI} = Math
const g = x => exp(-x*x)
const clamp = x => Math.max(0,Math.min(1,x))
function paint(t) {
  ctx.clearRect(0,0,w,h)
  const s = Math.min(w/850,h/550)
  const cx = small ? .48 : .57
  const d = Math.max(3,4.4*s), step = d/h
  const dx = .017*sin(t*.35)+pointer*.022
  const dy = .017*cos(t*.42)
  const peaks = [[cx+.03+dx,.32+dy,.435,.171,.222],[cx+.36,.48,.32,.21,.28],[cx-.212,.45,.22,.146,.165],[cx+.12-dx,.72,.177,.162,.174]]
  const field = (x,z) => {
    let v=0
    for(const [u,r,a,b,c] of peaks) v+= a*g((x-u)/b)*g((z-r)/c)
    return v + .046*sin(13*x+5*z+t*.42) + .036*cos(21*x-6*z+t*.36) + .017*cos(32*x+12*z-t*.48) + .009*sin(47*x-9*z+t*.33)
  }
  ctx.fillStyle='#1754dd'
  for(let i=0;i<w;i+=32) for(let j=6;j<h;j+=32) {
    ctx.globalAlpha=.17*clamp(i/w*3-.3)
    ctx.fillRect(i,j,1,1)
  }
  const marks=[]
  for(let r=0;r<1;r+=step) {
    const z=r, fade=clamp(r*9)*clamp((1-r)*6)
    const size=(1.65+1.32*z)*s
    for(let x=-.12+(z-.5)*.18;x<1.06;x+=d/w){
      const u=x+.04*sin(z*6+x*4+t*.22)
      const elevation=field(u,z)
      const y=(.513+z*.463-elevation)*h
      if(x<0||y>h)continue
      const side=clamp((x-(small?-.14:.065))/(small?.42:.34))
      ctx.globalAlpha=clamp(fade*side*(.38+elevation*1.35+.24*z))
      ctx.fillStyle= z<.18?'#6194ff':z<.48?'#235bf9':z<.75?'#0b42ec':'#174ce8'
      ctx.beginPath()
      ctx.arc(x*w,y,Math.max(.33,size*.51),0,2*PI)
      ctx.fill()
    }
  }
  ctx.globalAlpha=1
  for(const [x,z,l] of [[cx-.19,.445,49],[cx+.036,.323,65],[cx+.27,.57,82],[cx+.105,.735,37]]){
    const px=x*w,py=(.513+z*.463-field(x+.04*sin(z*6+x*4+t*.22),z))*h
    ctx.strokeStyle='#1d56fe88';ctx.lineWidth=1
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px,py-l*s);ctx.stroke()
    ctx.fillStyle='#124cfb'
    ctx.beginPath();ctx.arc(px,py,4.1*s,0,2*PI);ctx.fill()
    ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.stroke()
    ctx.beginPath();ctx.arc(px,py,8*s,0,2*PI);ctx.strokeStyle='#1b59ff77';ctx.lineWidth=1;ctx.stroke()
    ctx.fillRect(px-1.6,py-l*s-1.6,3.2,3.2)
  }
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio)
  w=canvas.clientWidth;h=canvas.clientHeight;small=innerWidth<=800
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio)
  paint(elapsed)
}
function next(now){
  if(!playing||!onscreen||document.hidden)return
  if(now-last>=60){
    elapsed+=Math.min(100,now-last)/1000
    last=now
    pointer+=(goal-pointer)*.1
    paint(elapsed)
  }
  frame=requestAnimationFrame(next)
}
function update(){
  toggleMotion.classList.toggle('paused',!playing)
  toggleMotion.setAttribute('aria-label',playing?toggleMotion.dataset.stop:toggleMotion.dataset.play)
  cancelAnimationFrame(frame)
  last=performance.now()
  if(playing && onscreen)frame=requestAnimationFrame(next)
}
toggleMotion.onclick=()=>{playing=!playing;update()}
canvas.onpointermove=e=>{goal=2*e.offsetX/w-1}
canvas.onpointerleave=()=>{goal=0}
new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;update()}).observe(canvas)
document.addEventListener('visibilitychange', update)
new ResizeObserver(resize).observe(canvas)
resize()
