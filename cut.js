import * as T from 'three'
import {splash} from './splash.js'
const {lerp:mix,smoothstep:ease}=T.MathUtils
const sat=v=>Math.min(1,Math.max(0,v))
const pi=Math.PI

export function signature(world,model,flavor){
 const liquid=splash(world,flavor,model.labelMap)
 const warmupCamera=new T.PerspectiveCamera()
 function draw(L,follow,t,camera,quiet,fruit,renderer,pressure,heldOpen){
   const burst=pressure.phase
   if(!quiet)liquid.warm(renderer,warmupCamera)
   // The metal yields at the click. Pressure can keep feeding foam
   // through the open score while the main jet is still below the rim.
   const tear=pressure.foamTime<0?0:.224+.159*ease(pressure.foamTime,0,.27)
   const lidPhase=pressure.introLid|| (burst?Math.min(.82,Math.max(burst,tear)):heldOpen?.82:0)
   model.light(0,t,0,lidPhase,burst,pressure.entry)
   if(burst){
     liquid.draw(burst,t,model.pivot,L,renderer,camera,fruit,pressure)
     return camera
   }
   liquid.hide()
   return camera
 }
 return {draw}
}

export function productShadows(world){
 const strength={value:0}
 function plane(floor,power){
   const mat=new T.ShaderMaterial({
     transparent:true,depthWrite:false,uniforms:{power},
     vertexShader:`varying vec2 p;void main(){
       p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
     fragmentShader:`uniform float power;varying vec2 p;
     void main(){
       vec2 q=abs(p)-vec2(.59,1.52);
       float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.36;
       float f=${floor?'exp(-dot(p,p)*.94)':'1.-smoothstep(-.76,.92,d)'};
       gl_FragColor=vec4(.084,.012,.11,power*f);
     }`
   })
   const plane=new T.Mesh(new T.PlaneGeometry(5,7),mat)
   plane.renderOrder=-3
   world.add(plane)
   return plane
 }
 const soft=plane(false,strength)
 // Project the wet objects onto the yellow sweep. Tight contact and
 // broad penumbra are separate, so they can respond to lift independently.
 const floorPower={value:1}
 const floor=new T.Group()
 const oval=new T.PlaneGeometry(2,2)
 const spots=Array.from({length:9},()=>{
   const mesh=new T.Mesh(oval,new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     uniforms:{power:floorPower,alpha:{value:0}},
     vertexShader:`varying vec2 st;
       void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 st;uniform float power,alpha;
       void main(){
        float f=exp(-4.5*dot(st,st));
        gl_FragColor=vec4(.295,.125,.001,power*alpha*f);
       }`
   }))
   mesh.renderOrder=-5
   floor.add(mesh)
   return mesh
 })
 world.add(floor)
 const q=new T.Vector3()
 function cast(i,x,y,w,h,angle,a){
   const spot=spots[i]
   spot.position.set(x,y,0)
   spot.scale.set(w,h,1)
   spot.rotation.z=angle
   spot.material.uniforms.alpha.value=a
 }
 return (L,pivot,y,quiet,t,fruit,blast,overhead=0)=>{
   const {x,y:cy,z}=pivot.position,s=pivot.scale.x
   const hero=1-ease(y,0,L.h*.44)
   floor.visible=hero>.001
   if(floor.visible){
     floorPower.value=hero*(1-.69*blast)*(1-overhead)
     const base=L.hero,unit=Math.min(base.h*.201,base.w*.122)
     const fy=-base.y-base.h*.908+y
     const foot=x+Math.sin(pivot.rotation.z)*s*2.04+s*.57
     const w=unit
     const bottom=cy-s*(2.06*Math.cos(pivot.rotation.z)+.83*Math.hypot(Math.sin(pivot.rotation.z),Math.sin(pivot.rotation.x)))
     const lift=Math.max(0,bottom-fy)
     const air=Math.min(1,lift/w)
     const roll=Math.sin(pivot.rotation.z)
     const grounded=x+2.04*s*roll-.77*s*Math.tanh(roll*4.6)
     // The contact follows the lowest point of the rolled rim. As the
     // can rises the soft shadow widens and the contact disappears first.
     cast(0,foot+w*.61,fy-.054*w,(2.08+air)*w,(.281+.18*air)*w,-.082,.34-.15*air)
     cast(1,grounded,Math.min(fy,bottom)+.026*w,(.65+air)*w,(.092+.18*air)*w,-.03,.98/(1+air*13))
     cast(2,foot+.066*w,fy+.012*w,1.66*w,.165*w,-.056,.6/(1+air*4))
     fruit.updateMatrixWorld()
     for(const [idx,id] of [2,4,7].entries()){
       const obj=fruit.children[id]
       q.setFromMatrixPosition(obj.matrixWorld)
       const r=obj.matrixWorld.getMaxScaleOnAxis()
       const h=idx===0?fy-.165*w:fy+(idx===1?.42:.26)*w
       const height=Math.max(0,q.y-r-h)
       const shade=(idx===2?.22:idx===1?.86:1.15)/(1+height*.024)
       const cx=q.x+(idx===1?r*.8:0)
       cast(3+idx*2,cx,h,r*(idx===1?1.97:1.37),r*.19,-.04,.9*shade)
       cast(4+idx*2,cx+w*.31,h-w*.078,1.82*r,r*.31,-.24,.28*shade)
     }
   }
   const light=.045*Math.sin(2*y/L.h+t*.62)
   const pitch=Math.abs(pivot.rotation.x)
   strength.value=quiet?0:(1-overhead)*.45*.19*(1-ease(pitch,.46,.85))
   soft.visible=strength.value>.001
   soft.scale.set(s,s*Math.cos(pitch),s)
   soft.rotation.z=pivot.rotation.z
   soft.position.set(x+s*(.24+light),cy-s*(.3+light),z-s*2.36)
 }
}
