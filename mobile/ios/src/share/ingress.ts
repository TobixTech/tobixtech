import {incomingShare,type SharedTarget} from "./model"
export type ShareEvent={target:SharedTarget;at:string}
export function makeShareIngress(clock=Date.now){
 let seq=0, current:ShareEvent|undefined, lastPath="",lastAt=-Infinity
 const listeners=new Set<()=>void>()
 return {
  get:()=>current,
  subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}},
  accept:(raw:string)=>{
    const target=incomingShare(raw)
    if(!target)return false
    const at=clock()
    // Expo Router and React Native may report the same tap within one frame.
    if(target.path===lastPath&&at-lastAt<850)return true
    lastPath=target.path;lastAt=at
    current={target,at:at+":"+ ++seq}
    listeners.forEach(fn=>fn())
    return true
  },
  clear:()=>{current=undefined;lastPath="";lastAt=-Infinity;listeners.forEach(fn=>fn())},
 }
}
export const shareIngress=makeShareIngress()
