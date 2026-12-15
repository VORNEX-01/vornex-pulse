import {ice} from './ice.js'
import {geometry} from './studio.js'
import * as T from 'three'

const pi=Math.PI, tau=2*pi
const vertexShader=`
 attribute vec3 skin;
 varying vec3 P,N,peel;
 varying vec2 st;
 void main(){
   peel=skin;st=uv;
   P=position;
   N=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`

// Object-space pores and blush stay attached as the fruit tumbles.
const fragmentShader=`
 varying vec3 P,N,peel;
 varying vec2 st;
 uniform sampler2D pulp,atlas;
 uniform float flavor;
 uniform int part;
 float hash(vec3 p){
   p=fract(p*.1031);
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float noise(vec3 p){
   vec3 i=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   vec3 d=vec3(1.,0.,0.);
   vec4 q=vec4(hash(i),hash(i+d.xyy),hash(i+d.yxy),hash(i+d.xxy));
   i.z+=1.;
   vec4 r=vec4(hash(i),hash(i+d.xyy),hash(i+d.yxy),hash(i+d.xxy));
   q=mix(q,r,f.z);
   return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);
 }
 void main(){
   vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
   vec3 key=normalize(vec3(-.72,.77,.62));
   vec3 halfV=normalize(key+vec3(0.,0.,1.));
   float peach=1.-step(.1,abs(flavor-1.));
   float lime=step(1.5,flavor);
   float spec=.48, shine=29.;
   float m=noise(P*6.)*.65+noise(P*16.)*.35;
   float grain=noise(P*64.);
   vec3 base;
   if(part==1){
     // Use local XY on the domed cut surface, including the peach stone.
     vec2 uv=P.xy*vec2(.467,.466)+vec2(.5,.5);
     uv.x=(flavor+uv.x)/3.;
     vec2 texel=1./vec2(textureSize(pulp,0));
     base=texture2D(pulp,uv).rgb;
     vec3 blur=(texture2D(pulp,uv+texel*2.).rgb+texture2D(pulp,uv-texel*2.).rgb)*.5;
     base=clamp(base+1.69*(base-blur)+.081*(grain-.5),0.,1.);
     float pulpEdge=abs(fract(atan(P.y,P.x)*1.59155+.022*m)-.5);
     base+=vec3(.38,.34,.21)*(1.-smoothstep(.001,.027,pulpEdge))*smoothstep(.065,.23,length(P.xy))*(1.-smoothstep(.81,.91,length(P.xy)))*(1.-peach);
     base+=.23*smoothstep(.77,.94,grain);
     base+=vec3(.04,.022,.012)*smoothstep(.81,.91,length(P.xy));
     vec2 faceUV=vec2(.25,.254)+P.xy*vec2(.247,.244);
     vec3 juice=texture2D(atlas,clamp(faceUV,.005,.494),-.83).rgb;
     vec2 delta=vec2(.0024,0.);
     vec3 meanPulp=.25*(texture2D(atlas,faceUV+delta).rgb+texture2D(atlas,faceUV-delta).rgb+
         texture2D(atlas,faceUV+delta.yx).rgb+texture2D(atlas,faceUV-delta.yx).rgb);
     juice+=1.14*(juice-meanPulp);
     juice+=vec3(.23,.19,.158)*smoothstep(.67,.92,juice.g);
     juice+=vec3(.195,.2,.25)*smoothstep(.885,.94,length(P.xy));
     base=mix(juice*vec3(1.015,.991,.95),base,max(peach,lime));
     spec=.083;
     shine=16.;
   }else if(part==2){
     float rib=abs(st.y-.5);
     float veins=abs(fract(st.x*9.-rib*1.7)-.5);
     base=mix(vec3(.045,.26,.003),vec3(.58,.79,.04),st.x*.35+m*.53);
     base*=.82+.25*step(.5,st.y)+.28*(1.-smoothstep(.01,.095,veins));
     base+=vec3(.39,.36,.08)*(1.-smoothstep(.003,.018,rib));
     vec2 veinUV=vec2(.5,.5)+clamp(st*.49+vec2(.006,.012),.007,.494);
     base=texture2D(atlas,veinUV).rgb*vec3(1.1,1.17,.96)+.05*base;
     spec=.61;
   }else{
     vec3 gold=mix(vec3(1.,.52,.004),vec3(1.,.91,.015),m);
     vec3 green=mix(vec3(.09,.36,.006),vec3(.67,.94,.03),m);
     float blush=smoothstep(-.6,.62,P.x+.4*P.y+m*.65-.22);
     vec3 rose=mix(vec3(1.,.67,.12),vec3(.94,.055,.12),blush);
     base=mix(mix(gold,green,lime),rose,peach);
     if(part==3){
       float organic=smoothstep(-.07,.045,peel.g-peel.r);
       vec3 natural=mix(gold*vec3(1.10,.84,.64),vec3(.35,.57,.025),organic);
       vec2 uv=vec2(.25,.75)+.17*P.xy;
       vec3 zest=texture2D(atlas,clamp(uv,vec2(.008,.508),vec2(.492,.992))).rgb;
       vec3 rind=mix(natural,zest*vec3(1.08,.98,.83),.78);
       vec3 foliage=texture2D(atlas,vec2(.75,.75)+.213*P.xy).rgb;
       base=mix(rind,mix(foliage,peel,.44),organic);
       float pores=texture2D(atlas,clamp(uv,vec2(.008,.508),vec2(.492,.992)),-.78).g;
       base*=.86+.19*smoothstep(.41,.76,pores);
       base+=vec3(.48,.44,.32)*smoothstep(.82,.975,pores);
       spec=.31;
     }
     base*=.88+.24*grain;
     spec=mix(.65,.085,peach);
   }
   float rough=(part==0||part==3)?mix(.24,.041,peach):.067;
   vec3 detail=vec3(grain,noise(P*51.+13.),noise(P*39.+11.))-.5;
   n=normalize(n+detail*rough);
   float l=dot(key,n);
   float rim=pow(1.-abs(n.z),3.);
   float h=pow(max(dot(n,halfV),0.),shine);
   vec3 fill=mix(vec3(.68,.45,.29),vec3(1.10,1.09,1.03),smoothstep(-.9,.81,l));
   if(part==1)fill=mix(fill,vec3(1.05,.978,.946),.77);
   vec3 color=base*fill;
   if(part==3){
     color=base*mix(vec3(.67,.47,.26),vec3(1.01,.971,.858),smoothstep(-.88,.82,l));
     color+=vec3(.17,.104,.02)*rim;
     color+=vec3(1.,.94,.78)*(.24*pow(h,1.6)+.095*smoothstep(.63,.83,grain));
   }
   color+=vec3(1.,.98,.87)*(h*spec+rim*(.23+peach*.23));
   color+=vec3(1.,.81,.34)*.18*pow(max(dot(n,normalize(vec3(.86,-.4,.23))),0.),14.);
   if(part==1)color*=vec3(.98,.98,.94);
   if(part==2)color=mix(color,vec3(1.,1.,.95),.52*pow(h,1.4));
   gl_FragColor=vec4(color,1.);
 }`

function deform(geometry,fn){
 const {position:p,uv}=geometry.attributes
 for(let i=0;i<p.count;i++){
   p.setXYZ(i,...fn(p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)))
 }
 geometry.computeVertexNormals()
 return geometry
}

function fruitSet(material,kind,leaf,stem){
 const peach=kind===1
 const full=new T.Group(),half=new T.Group(),wheel=new T.Group()
 const shape=deform(new T.SphereGeometry(1,72,48),(x,y,z)=>{
   const seam=peach?.098*Math.exp(-50*x*x)*Math.max(0,z):0
   const bump=kind===0?.022*Math.sin(11*x+7*z)*Math.sin(10*y+5*z):0
   const r=1+bump-seam+(peach?.073*y:0)
   const pole=Math.exp(-12*(1-y*y))
   return [x*r,y*r*([.93,1,1.09][kind]-pole*(peach?.21:.10)),z*r]
 })
 if(kind===0){
   full.add(new T.Mesh(geometry('yuzu/fruit'),material(3)))
   const twig=new T.Mesh(stem,new T.MeshStandardMaterial({color:0x766220,roughness:.61}))
   twig.position.set(.02,.72,.21)
   twig.rotation.set(.28,.12,-.53)
   twig.scale.setScalar(1.02)
   const tip=new T.Mesh(new T.SphereGeometry(.061,12,8),twig.material)
   tip.position.set(-.12,.41,0)
   twig.add(tip)
   full.add(twig)
   const top=leaf.clone()
   top.position.set(.067,.994,.29)
   top.scale.set(.78,.69,.69)
   top.rotation.set(-.19,.34,.39)
   full.add(top)
 }
 else {
 full.add(new T.Mesh(shape,material(0)))
 const sprig=new T.Mesh(stem,new T.MeshStandardMaterial({color:0x704719}))
 sprig.position.y=peach?.8:kind===2?.96:.84
 full.add(sprig)
 const attached=leaf.clone()
 attached.position.set(-.06,sprig.position.y+.25,0)
 attached.scale.setScalar(.64)
 attached.rotation.set(-.15,.32,.25)
 full.add(attached)
 }
 const face=deform(new T.RingGeometry(0,1,80,24),(x,y)=>{
   const pit=peach?.29*Math.sqrt(Math.max(0,1-10*x*x-5*y*y)):0
   return [x,y,pit+.018*(1-x*x-y*y)]
 })
 const cut=new T.Mesh(face,material(1))
 const shell=new T.SphereGeometry(1,80,28,0,tau,0,pi/2)
 shell.rotateX(-pi/2)
 shell.scale(1,1,kind===2?1.1:.87)
 const back=new T.Mesh(shell,material(0))
 back.position.z=cut.position.z=.32
 half.add(cut,back)
 // A bevel joins both cut faces to a narrow band of rind.
 const profile=[[.986,-.19],[1,-.166],[1,.166],[.986,.19]]
 const band=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),80)
 band.rotateX(pi/2)
 const a=cut.clone(),b=cut.clone()
 a.position.z=.19;b.position.z=-.19;b.rotation.y=pi
 wheel.add(new T.Mesh(band,material(0)),a,b)
 return [half,full,peach?half.clone():wheel,leaf.clone(),leaf.clone()]
}

export function orchard(world,flavor,map,bubbles,atlas,probe){
 const target=new T.Vector3(),goal=new T.Quaternion(),facing=new T.Euler()
 const parent=new T.Group()
 world.add(parent)
 const materials=[0,1,2,3].map(part=>new T.ShaderMaterial({
   vertexShader,fragmentShader,side:part===2?T.DoubleSide:T.FrontSide,
   uniforms:{part:{value:part},flavor,pulp:{value:map},atlas:{value:atlas}}
 }))
 const leaf=new T.Mesh(deform(new T.PlaneGeometry(1,1,24,10),(x,y,z,u)=>{
   const edge=Math.sin(pi*u)
   return [-2*u,(y*.97-.08)*edge**.72,.5*edge+.32*Math.abs(y)*edge+.49*u*y*edge**.35]
 }),materials[2])
 const stem=new T.TubeGeometry(new T.QuadraticBezierCurve3(
   new T.Vector3(0,-.1,0),new T.Vector3(0,.19,0),new T.Vector3(-.12,.41,0)),8,.061,8)
 const sets=[0,1,2].map(k=>fruitSet(i=>materials[i],k,leaf,stem))
 const carriers=sets[0].map(()=>new T.Group())
 parent.add(...carriers)
 // Reuse the sparkling water shader in a single instanced draw.
 const mist=new T.InstancedMesh(bubbles.geometry,bubbles.material,36)
 const drop=new T.Object3D()
 mist.frustumCulled=false
 parent.add(mist)
 const cube=ice(atlas,probe),cubes=[cube,cube.clone()]
 // Water clings to the actual mesh, including the changing fruit varieties.
 for(const set of sets){
   const full=set[1],surface=full.children[0].geometry.attributes.position
   const dew=new T.InstancedMesh(bubbles.geometry,bubbles.material,100)
   const temp=new T.Object3D()
   for(let i=0;i<dew.count;i++){
     const j=Math.floor(((.293+i*.618034)%1)*surface.count)
     temp.position.fromBufferAttribute(surface,j)
     const r=.009+.044*(.5+.5*Math.sin(21.73*i))**4
     temp.scale.set(r,1.07*r,r)
     temp.updateMatrix()
     dew.setMatrixAt(i,temp.matrix)
   }
   full.add(dew)
   const blade=full.children[2]
   const wet=new T.InstancedMesh(bubbles.geometry,bubbles.material,38)
   const points=blade.geometry.attributes.position
   for(let i=0;i<wet.count;i++){
     const j=26+Math.floor(((.22+i*.618034)%1)*(points.count-52))
     temp.position.fromBufferAttribute(points,j)
     const r=.014+.031*(.5+.5*Math.sin(i*12.74))**6
     temp.scale.set(r,r,.8*r)
     temp.updateMatrix()
     wet.setMatrixAt(i,temp.matrix)
   }
   blade.add(wet)
 }
 parent.add(...cubes)
 let active=-1
 function show(i){
   if(active===i)return
   active=i
   carriers.forEach((c,j)=>{c.clear();c.add(sets[i][j])})
 }
 // The hero uses the art-directed fruit and ice poses throughout.
 const ease=T.MathUtils.smoothstep
 function animate(L,pivot,y,time,dt,quiet,spin,bounce,twist,mx,my,fizz,bankInput){
   if(quiet)mx=my=time=twist=0
   const {h,w,narrow}=L
   const hero=1
   show(flavor.value)
   parent.visible=true
   parent.position.copy(pivot.position)
   const s=Math.min(pivot.scale.x,w*(narrow?.176:.148),h*.21)
   parent.scale.setScalar(s)
   const surgeOut=fizz.blast+.25*fizz.kick
   mist.visible=false
   carriers[3].visible=false
   const H=L.hero.h, origin=L.hero.y+.487*H
   const dx=(w*(narrow?.5:.61)-pivot.position.x)/s
   const dy=(-origin+y-pivot.position.y)/s
   if(hero>0){
     const layout=narrow?[
       [.875,.314,-1.61,.091,-.26,-.57,.64],
       [.146,.219,-1.76,.112,.18,.35,.19],
       [.153,.821,1.43,.093,-.14,.65,-.58],
       [.122,.63,-1.8,.078,-.7,-.11,-.67],
       [.887,.514,-1.61,.056,.9,.13,2.7]
     ]:[
       [.887,.251,-1.48,.104,-.34,-.69,.55],
       [.445,.199,-1.78,.103,.27,.28,.07],
       [.408,.836,1.15,.102,.24,.43,-.61],
       [.422,.599,-1.54,.055,-.36,.07,-.7],
       [.893,.782,-1.58,.061,.36,.17,2.94]
     ]
     const unit=Math.min(H,narrow?w*1.08:w*.66)
     const parallax=(j,z)=>.066*(z<0?-1:1)*(1+.23*Math.cos(j))
     const angle=.26*bounce+.09*Math.sin(twist)+.07*mx+2.1*y/h
     const toLeft=ease(-bankInput,.04,.76),toRight=ease(bankInput,.04,.78)
     function place(obj,row,j){
       const [x,v,z,k,a,b,c]=row
       const depth=parallax(j,z)
       const u=(x-(narrow?.5:.61))*w/s, l=(.487-v)*H/s
       const r=angle*(j%2?1:-1)*.41
       const wave=ease(fizz.phase,.25+.017*(j%4),.514+.015*(j%3))*(1-ease(fizz.phase,.533,.996))
       const pulse=1+(j>=5?.21:j===2?.071:.255)*wave+.09*bounce+.22*fizz.macro
       const left=(u*Math.cos(r)+l*Math.sin(r))*pulse
       const top=(l*Math.cos(r)-u*Math.sin(r))*pulse
       const tick=time*.68+j*3.9
       // Arrival energy reaches nearby fruit first. Leave the lettering
       // clear once the airborne pieces settle into their idle orbit.
       const age=fizz.entry-.49-.024*(j%4)
       const arc=ease(age,-.52,-.055)
       const hit=Math.sin(pi*ease(age,0,.57))*(j===2?.14:j>=5?.35:.205)
       const recoil=(j%2?1:-1)*(.13*(1-arc)-.48*hit)
       // Let the foreground ice and citrus clear the label as it banks.
       const away=j===5?toLeft:j===6?toRight:j===2?toRight:0
       const slide=j===5?-toLeft*(narrow?.48:.06):j===6?.3*toRight:
         j===0?.38*toRight:j===1?-.31*toLeft:0
       const rise=j===5?-toLeft*(narrow?.44:1.1):j===1?.46*toLeft:
         j===0?-toRight*(narrow?.99:1.4):j===6?-.22*toRight:0
       const X=dx+slide+left-(j===0?(narrow?.55:.405)*fizz.blast:0)+depth*mx*1.6+.032*Math.sin(tick)+recoil
       const Y=dy+rise+top-(j===2?(narrow?-.27:-.12)*fizz.blast:0)-depth*my*1.43+(j===2||j===4?.021:.059)*Math.cos(tick*.87)+hit+.27*(1-arc)
       const R=k*unit/s*(1-.21*away)*(1-.55*bounce)*(1-(j>=5?.44:j>=3?.36:.13)*wave)
         *(1-.42*fizz.macro)*(.74+.26*arc)
         *(j===3?1-hero:1)
       obj.position.lerp(target.set(X,Y,z+.28*Math.sin(tick*.57)),hero)
       obj.scale.setScalar(R)
       obj.quaternion.slerp(goal.setFromEuler(facing.set(a+.13*Math.cos(tick)+my*.22+surgeOut*(j===0?-.527:1),
         b+.17*Math.sin(tick*.64)+mx*.23+spin+wave*(j===0?-.235:j===2?-.87:j%2?1.42:-1.29),
         c+.085*Math.sin(tick)+r+.31*twist+wave+recoil*1.76)),hero)
     }
     carriers.forEach((obj,j)=>place(obj,layout[j],j))
     const rocks=narrow?[[.184,.51,1.45,.067],[.857,.883,1.5,.087]]:
        [[.417,.454,1.52,.077],[.79,.733,1.63,.113]]
     cubes.forEach((obj,j)=>{
       obj.scale.setScalar(0)
       obj.position.set(0,0,0)
       obj.rotation.set(0,0,0)
       place(obj,[...rocks[j],.48+j,.64,.54+j*1.18],j+5)
     })
   }
   cubes.forEach(c=>c.visible=hero>0)
 }
 animate.parent=parent
 return animate
}
