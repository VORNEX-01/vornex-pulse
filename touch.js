import {liquidButtons} from './liquid-buttons.js'
import {effect,soundSwitch} from './sounds.js'
const $=s=>document.querySelector(s)

export function accents(reduce){
 const sound=soundSwitch()
 const tapSurface=$('.art')
 liquidButtons(reduce)
 const tactile='.round,.pill,.cart,.choice'
 const hover=matchMedia('(hover:hover) and (pointer:fine)')
 let lastTick=0
 document.addEventListener('pointerover',e=>{
   const b=e.target.closest('button')
   if(!b||b.contains(e.relatedTarget)||b.disabled||!hover.matches)return
   if(performance.now()-lastTick>130&&b.matches(tactile)){
     effect('tick')
     lastTick=performance.now()
   }
 })
 tapSurface.addEventListener('pointerdown',e=>{
   if(tapSurface.hasPointerCapture(e.pointerId))effect('bubble')
 })
 document.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled||b===sound)return

   effect(b.matches('[data-action="add"]')?'add':'bubble')
 },true)
}
