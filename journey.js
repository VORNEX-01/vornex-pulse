import {breakthrough} from './breakthrough.js'
import {overflow} from './overflow.js'
import {wetLid} from './froth.js'
import {glassDrops} from './lens.js'
import {pressure as shakePressure} from './pressure.js'
import {runningDrops} from './patina.js'
import {signature,productShadows} from './cut.js'
import {orchard} from './fruit.js'
import * as T from 'three'
import {buildCan,bubbles} from './scene.js'

const $=s=>document.querySelector(s)
const lerp=T.MathUtils.lerp
const range=(v,a,b)=>T.MathUtils.clamp((v-a)/(b-a),0,1)
const smooth=t=>t*t*(3-2*t)
const ease=(v,a,b)=>smooth(range(v,a,b))
const pi=Math.PI
const flavors=['yuzu','peach','lime']

function measure(canvas){
 const art=$('.art').getBoundingClientRect()
 return {w:canvas.clientWidth,h:canvas.clientHeight,narrow:matchMedia('(max-aspect-ratio:1/1)').matches,
  hero:{x:art.left,y:art.top,w:art.width,h:art.height}}
}
const pose=(x,y,s,z=0,rx=.15,yaw=0)=>({x,y,s,z,rx,yaw})
function setPose(group,p,z){
 group.position.set(p.x,-p.y,z)
 group.scale.setScalar(p.s)
 group.rotation.set(p.rx,0,p.z)
 group.children[0].rotation.y=p.yaw
}
function opening(L){
 const {hero}=L
 const wide=L.w/L.h>1.95
 return pose(wide?L.w*.61:hero.x+hero.w*.61,hero.y+hero.h*(wide?.515:.487),
   Math.min(hero.w*.122,hero.h*(wide?.179:.201)),-.323,.209)
}
export async function createScene(canvas,image,reduce,index,maps=[],loading=null){
 let constructing=true
 // Separate the costly batches so the meter and skip control get a paint
 // between the mesh decode, normals, and upload of the fluid buffers.
 async function stage(n){
   if(!loading?.active)return
   loading.mark(n)
   await new Promise(resolve=>requestAnimationFrame(resolve))
 }
 await stage(3)
 const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!ctx)return fallback(canvas,index,reduce)
 const renderer=new T.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true})
 const world=new T.Scene(),camera=new T.OrthographicCamera(0,1,0,-1,.1,12000)
 camera.position.z=6000
 document.documentElement.classList.add('film')
 const loader=new T.TextureLoader()
 function readyMap(i,key){
   if(!maps[i])return loader.load(media[key],request)
   const texture=new T.Texture(maps[i])
   texture.needsUpdate=true
   return texture
 }
 const probe=readyMap(0,'probe'),atlas=readyMap(1,'orchard')
 probe.wrapS=T.RepeatWrapping
 atlas.anisotropy=4
 await stage(3)
 const model=buildCan(image,probe)
 const {pivot,can,flavor}=model
 await stage(3)
 const shot=signature(world,model,flavor)
 const shadows=productShadows(world)
 const pulp=readyMap(2,'pulp')
 pulp.anisotropy=4
 await stage(6)
 const fizz=bubbles()
 const runoff=runningDrops(can,model.labelMap,flavor,world,fizz.mesh)
 const fizzUp=shakePressure(reduce,request)
 const lens=glassDrops(renderer,flavor)
 await stage(2)
 const cascade=overflow(world,can,flavor,reduce.matches?null:renderer)
 const foam=wetLid(can,flavor,renderer,reduce)
 if(!reduce.matches)lens.prime()
 await stage(3)
 const fruit=orchard(world,flavor,pulp,fizz.mesh,atlas,probe)
 const lamp=new T.DirectionalLight(0xfff3e2,2.15)
 lamp.position.set(-5,6,7)
 world.add(pivot,fizz.mesh,new T.HemisphereLight(0xfffcf4,0xffddaf,1.62),lamp)
 let opened=-1,selected=index,transition,clock=0,frame=0,last=0,L
 const hero=$('#top'),art=$('.art')
 let wipe=loading?.active?breakthrough(world):null
 // A single product and camera carry both shots. Lock the projected
 // centre of the lid while the optical axis swings down to the label.
 function closeup(p){
   const t=loading.time
   const size=L.narrow?Math.min(.82*L.w,.47*L.h):Math.min(.4*L.w,.74*L.h)
   const shock=ease(t,.54,.61)*(1-ease(t,.62,.79))
   const rattle=ease(t,.17,.54)*(1-ease(t,.54,.63))*Math.sin(t*115)
   const pull=ease(t,.505,.845)
   const radius=size*(.144+.211*ease(t,.088,.295)+.329*pull+.045*shock)
   const k=loading.mix
   const angle=1.568-.031*Math.sin(t*5)+.015*rattle
   p.rx=lerp(p.rx,angle,k)
   p.z*=1-k
   p.yaw=lerp(p.yaw,.44-.72*ease(t,0,.74)+.021*rattle-.12*shock,k)
   p.s=lerp(p.s,radius,k)
   p.x=lerp(p.x,L.w*.5+size*.004*rattle,k)
   p.y=lerp(p.y,L.h*.5+2.011*radius*Math.cos(angle),k)
 }
 const hand={x:0,rate:0,impulse:0,held:false}
 let hintTimer,entryStart,landed=false,heroTime=0,painted=0
 const title=hero.querySelector('h1')
 // Start the fall after the initial shader and texture uploads.
 // Restoring scroll, switching flavours or grabbing the can skips the take.
 function entrance(p,now,quiet,y){
   if(entryStart===undefined&&painted>=2&&(!loading?.active||loading.time>.945))entryStart=now
   if(quiet||drag||transition||dialog.open||y>4||fizzUp.phase||document.hidden)entryStart=-Infinity
   const t=(now-(entryStart??now))*.001
   hand.impact=false
   hand.entry=t
   if(!landed&&t>=.49){
     landed=true
     art.classList.add('settled')
     if(t<.61){
       hand.impact=true
       title.animate([
         {transform:'none'},
         {transform:'translateY(1.1%) scale(1.019,.95)',offset:.16},
         {transform:'translateY(-1.1%) scale(.991,1.028)',offset:.49},
         {transform:'none'}
       ],{duration:365,easing:'ease-out'})
     }
   }
   if(t>=1.31)return
   const u=range(t,0,.49),remaining=1-u
   const fall=1-u*u,age=Math.max(0,t-.49)
   const settle=1-ease(age,.42,.82)
   const hop=Math.abs(Math.sin(age*9.7))*Math.exp(-age*6.4)*settle
   const rock=Math.sin(age*14)*Math.exp(-age*6.6)*settle
   const s=p.s
   p.x+=s*(L.narrow?.21:.31)*(1-smooth(u))-s*.069*rock
   p.y-=s*((L.narrow?.31:.43)*fall+.32*hop-.081*ease(t,.37,.49)*(1-ease(age,0,.09)))
   p.z-=.42*remaining-.103*rock
   p.rx+=.29*remaining-.042*rock
   p.yaw+=.86*(1-smooth(u))-.155*rock
   p.s*=1-.29*fall+.024*rock
 }
 let pressed=-10,drag,turn=0,tilt=0,aimX=0,aimY=0,px=0,py=0,lean=0,aim=0
 // Keep the primary canvas sharp. When sustained frame misses occur in the
 // splash, trim supersampling in two steps. Restore it outside the shot.
 let density=1,pressure=0,quality=0
 function budget(dt,y){
   const inShot=fizzUp.glassTime>=0
   if(!inShot){
     if(quality)renderer.setDrawingBufferSize(L.w,L.h,density)
     quality=pressure=0
     return
   }
   if(quality===2)return
   pressure=Math.max(0,pressure+(dt>.024?1:-.12))
   if(pressure<3)return
   pressure=0
   quality++
   const scale=Math.min(density,Math.max(.93,density*(quality===1?.82:.68)))
   if(scale<renderer.getPixelRatio())renderer.setDrawingBufferSize(L.w,L.h,scale)
 }
 function resize(){
   L=measure(canvas)
   density=Math.min(2,Math.max(1.35,devicePixelRatio),2240/L.w,2150/L.h)
   quality=pressure=0
   renderer.setDrawingBufferSize(L.w,L.h,density)
   camera.right=L.w;camera.bottom=-L.h;camera.updateProjectionMatrix()
   request()
 }
 function request(){
   if(!constructing&&!document.hidden&&!frame)frame=requestAnimationFrame(draw)
 }
 function draw(now){
   frame=0
   const dt=Math.min(.055,(now-last)*.001)
   last=now
   const quiet=reduce.matches
   const {w,h}=L
   const y=0,follow=0
   if(!quiet)budget(dt)
   clock+=quiet?0:dt
   const t=quiet?0:clock
   const ambient=quiet?0:heroTime
   const intro=opening(L)
   let spin=0,bounce=0,ink=selected
   if(transition){
     const phase=range(now,transition.start,transition.start+720)
     if(phase<.325)ink=transition.from
     spin=smooth(phase)*pi*2*transition.dir
     bounce=Math.sin(pi*phase)
     if(phase===1)transition=null
   }
   if(drag&&(quiet||y>=.14*h||fizzUp.phase||dialog.open))releaseCan()
   // Horizontal travel banks the cylinder. Keep the wordmark in view even
   // at full travel and keep a held pose until the pointer is released.
   const oldX=hand.x, oldRate=hand.rate
   const response=quiet?1:1-Math.exp(-dt*(drag?22:5.6))
   hand.x=lerp(oldX,drag?.target??0,response)
   hand.rate=quiet?0:lerp(oldRate,(hand.x-oldX)/Math.max(dt,.005),1-Math.exp(-dt*19))
   hand.impulse=T.MathUtils.clamp(hand.rate-oldRate,-4,4)
   hand.held=!!drag
   turn=.22*hand.x
   tilt=lerp(tilt,drag?.pitch??0,response)
   const amount=Math.abs(hand.x)
   const bank=hand.x*(hand.x<0?1.12:.52)
   // Reserve the headline on desktop and keep both rims in the phone viewport.
   const travel=L.narrow?.34:hand.x<0?.46:.78
   intro.x+=intro.s*hand.x*travel
   intro.z-=bank
   const edge=L.narrow?.02*w:.36*w
   const room=Math.min(intro.x-edge,.98*w-intro.x)
   const reach=2.16*Math.abs(Math.sin(intro.z))+1.06*Math.cos(intro.z)
   const fit=Math.max(.61,room/(reach*intro.s))
   const scale=1-(L.narrow?.185:.085)*amount
   intro.s*=lerp(scale,Math.min(scale,fit),ease(amount,.05,.5))
   px=lerp(px,aimX,1-Math.exp(-dt*6));py=lerp(py,aimY,1-Math.exp(-dt*6))
   const tap=quiet?0:Math.sin(pi*range(t,pressed,pressed+.74))
   const float=quiet?0:1-amount
   intro.y-=intro.s*(.026*Math.sin(ambient*1.35)+tap*.062)
   intro.rx+=tilt+float*(py*.06+.014*Math.cos(ambient*.94))
   intro.z+=float*.017*Math.sin(ambient*1.2)+bounce*.22+tap*.045
   intro.s*=1-bounce*.108
   intro.yaw=turn+spin+float*(px*.16+.041*Math.sin(ambient*.85))
   loading?.advance(now,painted)
   const loadingShot=!!loading?.active
   const macro=loadingShot?loading.mix:0
   fizzUp.introLid=loadingShot?loading.lid*(1-ease(loading.time,.88,1.025)):0
   entrance(intro,now,quiet,y)
   if(loadingShot)closeup(intro)
   fizzUp.update(now,dt,turn,intro)
   if(!quiet)heroTime+=fizzUp.step
   fizzUp.entry=hand.entry
   // A torn score cannot reseal. Keep the tab down until another can
   // spins into view, the hero exits, or a new take begins.
   if(quiet||ink!==opened||y>.72*h)opened=-1
   if(fizzUp.phase&&fizzUp.foamTime>.079)opened=ink
   const heldOpen=opened===ink
   if(heldOpen&&fizzUp.foamTime>1.38){
     // Keep a gap between the base and the ground for the draining foam.
     const hover=ease(fizzUp.foamTime,1.38,2.65)*(1-ease(fizzUp.foamTime,5.09,6.37))
     intro.s*=1-(L.narrow?.089:.122)*hover
     intro.y-=intro.s*(L.narrow?.118:.167)*hover
   }
   const visibility=1
   setPose(pivot,intro,1200)
   flavor.value=ink
   fizz.mesh.visible=false
   if(!loadingShot&&(+canvas.style.opacity!==visibility||!canvas.style.opacity))canvas.style.opacity=String(visibility)
   if(loadingShot&&loading.time<.956)foam({foamTime:loading.time-.557,phase:1,power:.83,drift:.06,swirl:.12},true)
   else foam(fizzUp,heldOpen)
   cascade(fizzUp,heldOpen,L,follow)
   runoff(fizzUp.step,ambient,fizzUp,quiet?0:(!painted?1:1-macro),hand,L,follow,heldOpen)
   fruit(L,pivot,follow,ambient,dt,quiet,spin,bounce,turn,px,py,fizzUp,hand.x)
   if(loadingShot){
     // Warm the fruit and condensation shaders once while the canvas is
     // transparent, before the close-up excludes them from the shot.
     fruit.parent.visible=!painted||loading.time>.91
     fruit.parent.scale.multiplyScalar(.54+.46*ease(loading.time,.91,1.27))
     canvas.style.opacity=ease(loading.time,.075,.238)
     wipe?.tick(L,loading.spray)
   }else if(wipe){wipe.dispose();wipe=null;loading=null}
   if(y<h){
     const offset=quiet?0:px*w*.037
     art.style.setProperty('--parallax',offset.toFixed(1)+'px')
   }
   shadows(L,pivot,follow,quiet,t,fruit.parent,Math.max(fizzUp.blast,fizzUp.macro),macro)
   renderer.render(world,shot.draw(L,follow,ambient,camera,quiet,fruit.parent,renderer,fizzUp,heldOpen))
   if(!loadingShot&&!painted&&entryStart!==-Infinity){
     // Let the compositor carry the reveal while the first buffers settle.
     canvas.animate([{opacity:0},{opacity:1}],{duration:255,easing:'ease-out'})
   }
   if(painted<2)painted++
   lens(L,fizzUp)
   if((!quiet)||transition||Math.abs(turn)+Math.abs(tilt)>.002)request()
 }
 const dialog=$('dialog')
 function atCan(e){
   if(loading?.active||reduce.matches||scrollY>=.14*L.h||fizzUp.phase||dialog.open)return
   // Hit-test against the live pose, including the settling motion.
   const x=(e.clientX-pivot.position.x)/pivot.scale.x
   const y=(e.clientY+pivot.position.y)/pivot.scale.x
   const c=Math.cos(pivot.rotation.z),s=Math.sin(pivot.rotation.z)
   const side=x*c-y*s
   if(Math.abs(side)<=1.09&&Math.abs(y*c+x*s)<=2.18)return {side}
 }
 art.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||drag)return
   const hit=atCan(e)
   if(!hit)return
   pressed=clock
   const initial=hand.x
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial,side:hit.side,
     target:T.MathUtils.clamp(initial+.61*hit.side,-1,1),pitch:tilt,startPitch:tilt}
   art.setPointerCapture(e.pointerId)
   hero.classList.remove('tilted')
   hero.classList.add('handling')
   art.style.cursor='grabbing'
   request()
 }
 art.onpointermove=e=>{
   if(!e.isPrimary)return
   const a=opening(L)
   if(drag){
     if(e.pointerId!==drag.id)return
     const dx=(e.clientX-drag.x)/a.s
     const local=drag.initial+.61*drag.side*(1-ease(Math.abs(dx),0,.64))
     drag.target=Math.tanh(dx*1.62+Math.atanh(T.MathUtils.clamp(local,-.985,.985)))
     drag.pitch=T.MathUtils.clamp(drag.startPitch+(e.clientY-drag.y)/a.s*.26,-.31,.32)
     request()
   }else{
     art.style.cursor=atCan(e)?'grab':''
     aimX=T.MathUtils.clamp((e.clientX-a.x)/a.s*.4,-1,1)
     aimY=T.MathUtils.clamp((e.clientY-a.y)/a.s*.5,-1,1)
   }
 }
 art.onpointerleave=()=>aimX=aimY=0
 function releaseCan(e){
   if(!drag||e?.pointerId!=null&&e.pointerId!==drag.id)return
   const {id}=drag
   drag=null
   if(art.hasPointerCapture(id))art.releasePointerCapture(id)
   art.style.cursor=''
   hero.classList.remove('handling')
   if(e?.type==='pointerup'&&e.pointerType!=='touch'&&!reduce.matches&&!fizzUp.phase&&scrollY<.14*L.h){
     clearTimeout(hintTimer)
     hero.classList.add('tilted')
     hintTimer=setTimeout(()=>hero.classList.remove('tilted'),6100)
   }
   request()
 }
 art.onpointerup=art.onpointercancel=art.onlostpointercapture=releaseCan
 window.addEventListener('blur',releaseCan)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseCan()})
 constructing=false
 loading?.mark(2)
 const watch=new ResizeObserver(resize)
 for(const el of [canvas,art])watch.observe(el)
 document.addEventListener('visibilitychange',()=>{entryStart=-Infinity;request()})
 reduce.addEventListener('change',resize)
 window.addEventListener('resize',resize)
 resize()
 return {film:true,request,spin(i,dir){
   transition=reduce.matches?null:{start:performance.now(),dir,from:flavor.value}
   selected=i
   request()
 }}
}

// Keep the selection and shopping controls usable on non-WebGL browsers.
function fallback(canvas,index,reduce){
 const img=new Image()
 img.alt='';img.className='stage-still'
 canvas.after(img)
 $('.art').classList.add('settled')
 let L,mx=0,my=0
 const art=$('.art')
 art.onpointermove=e=>{
   mx=e.clientX/L.w-.5;my=e.clientY/L.h-.5;request()
 }
 art.onpointerleave=()=>{mx=my=0;request()}
 function request(){
   const y=0,a=opening(L)
   if(!reduce.matches){
     a.x+=mx*a.s*.18;a.y+=my*a.s*.13
     a.z+=mx*.17+.15*Math.min(1,y/L.h)
   }
   a.y-=y
   const p=a
   img.style.width=p.s*4.18+'px'
   img.style.transform='translate(-50%,-50%) translate('+p.x+'px,'+p.y+'px) rotate('+(19*-1-p.z*180/pi)+'deg)'
 }
 function spin(i){img.src=media[flavors[i]+'-still']}
 function resize(){L=measure(canvas);request()}
 const watch=new ResizeObserver(resize)
 watch.observe(canvas);watch.observe(document.body)
 reduce.addEventListener('change',resize)
 resize();spin(index)
 return {request,spin}
}
