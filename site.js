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

const canvas = $('#etch'), toggleMotion = $('#motion')
const {PI,cos,sin,min,max} = Math
const tau=2*PI
const paper='#f9f7ef',ink='#24241f',accent='#c53b24'
function prepare(c){
  const w=c.clientWidth,h=c.clientHeight,dpr=min(2.5,devicePixelRatio||1)
  c.width=w*dpr;c.height=h*dpr
  c.getContext('2d').scale(dpr,dpr)
}
function draw(c,figure,phase=0){
 const ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight
 const large=figure===0
 ctx.clearRect(0,0,w,h)
 const n=large?186:48
 const m=large?112:52
 const loops=[],bounds=[Infinity,Infinity,-Infinity,-Infinity]
 const tilt=[.92,1.18,.54,.94,.79,.15,.61][figure]
 const rot=[-.55,.28,-.22,-.3,.74,.22,-.6][figure]+phase*.085
 for(let i=0;i<n;i++){
   const u=tau*i/n
   let loop=[],depth=0
   const f=[3,2,4,3,5,2,4][figure]
   const a=[.61,.3,.48,.45,.28,.45,.41][figure]
   const b=[.29,.4,.32,.23,.24,.29,.3][figure]
   const twist=u*f*.5+phase*.22
   for(let j=0;j<m;j++){
     const v=tau*j/m
     const radius=1 + a*cos(v)*cos(twist)-b*sin(v)*sin(twist)
     const height=a*cos(v)*sin(twist)+b*sin(v)*cos(twist)+[.43,.57,.43,.61,.5,.43,.38][figure]*sin(u*(figure===3?3:2)+.4+phase*.19)
     const X=radius*cos(u),Y=radius*sin(u)*cos(tilt)-height*sin(tilt)
     const x=X*cos(rot)-Y*sin(rot),y=X*sin(rot)+Y*cos(rot)
     depth+=radius*sin(u)*sin(tilt)+height*cos(tilt)
     loop.push([x,y])
     bounds[0]=min(x,bounds[0]);bounds[1]=min(y,bounds[1]);bounds[2]=max(x,bounds[2]);bounds[3]=max(y,bounds[3])
   }
   loops.push({loop,depth:depth/m,i})
 }
 const [l,t,r,b]=bounds
 const scale=min(w/(r-l),h/(b-t))*(large?.92:.88)
 ctx.save()
 ctx.translate(w/2-scale*(l+r)/2,h/2-scale*(t+b)/2)
 ctx.scale(scale,scale)
 const width=(large?max(.5,min(1.04,w/620)):.65)/scale
 loops.sort((a,b)=>a.depth-b.depth)
 ctx.lineJoin='round'
 ctx.strokeStyle=ink
 for(const {loop,depth,i} of loops){
   ctx.beginPath()
   for(const [x,y] of loop) ctx.lineTo(x,y)
   ctx.closePath()
   ctx.fillStyle=paper
   ctx.globalAlpha=large?.11:.24
   ctx.fill()
   ctx.globalAlpha=large?.69+.19*depth:.84
   ctx.lineWidth=width
   ctx.stroke()
 }
 ctx.globalAlpha=1
 if(large) {
   const [x,y]=loops.find(p=>p.i===Math.round(.635*n)).loop[4]
   ctx.beginPath()
   ctx.arc(x,y,.052,0,tau)
   ctx.fillStyle=accent;ctx.fill()
 }
 ctx.restore()
}
const minis=[...document.querySelectorAll('.mini canvas')]
let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
let visible=false,frame,last=0,t=0,offset=0,target=0
function layout(){
 prepare(canvas)
 draw(canvas,0,sin(t)+offset)
 minis.forEach((c,i)=>{prepare(c);draw(c,i+1)})
}
function tick(now){
 if(!motion||!visible||document.hidden)return
 if(now-last>76){
   t+=min(now-last,100)*.00038;last=now
   offset+=(target-offset)*.1
   draw(canvas,0,sin(t)+offset)
 }
 frame=requestAnimationFrame(tick)
}
function update(){
 toggleMotion.classList.toggle('paused',!motion)
 toggleMotion.setAttribute('aria-label',motion?toggleMotion.dataset.stop:toggleMotion.dataset.play)
 cancelAnimationFrame(frame)
 if(motion&&visible)frame=requestAnimationFrame(tick)
}
toggleMotion.onclick=()=>{motion=!motion;update()}
canvas.onpointermove=e=>{target=e.offsetX/canvas.clientWidth-.5}
canvas.onpointerleave=()=>{target=0}
minis.forEach((c,i)=>{
 const control=c.closest('button')
 let id
 function animate(){
  if(!motion)return
  const start=performance.now()
  cancelAnimationFrame(id)
  function step(now){
   const progress=min(1,(now-start)/1300)
   draw(c,i+1,sin(progress*PI)*2.8)
   if(progress<1)id=requestAnimationFrame(step)
  }
  id=requestAnimationFrame(step)
 }
 control.addEventListener('mouseenter',animate)
 control.addEventListener('focus',animate)
})
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas)
document.addEventListener('visibilitychange',update)
new ResizeObserver(layout).observe(canvas)
layout()
