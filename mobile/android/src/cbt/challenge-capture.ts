import {useCallback,useEffect,useRef,useState} from "react"
import {AppState,NativeModules,Platform} from "react-native"

type NativeCapture={acquire:(key:string)=>Promise<boolean>;release:(key:string)=>Promise<boolean>;newSessionId:()=>Promise<string>}
const bridge=Platform.OS==="android"?NativeModules.UnibixChallengeCapture as NativeCapture|undefined:undefined
let nextLease=0
export const createChallengeSessionId=()=>bridge?.newSessionId?.().catch(()=>undefined)??Promise.resolve(undefined)

/** An owner-specific lease, never a global on/off switch. */
export function useChallengeCapture(){
  const android=Platform.OS==="android"
  const key=useRef("")
  if(!key.current)key.current="weekly-ct-"+(++nextLease)
  const wanted=useRef(false),generation=useRef(0),alive=useRef(true)
  const queue=useRef(Promise.resolve())
  const [ready,setReady]=useState(!android)
  const protect=useCallback(async()=>{
    if(!android)return true
    wanted.current=true
    const id=++generation.current
    if(alive.current)setReady(false)
    const job=queue.current.then(async()=> {
      if(!wanted.current||id!==generation.current||!bridge)return false
      return await bridge.acquire(key.current).catch(()=>false)
    })
    queue.current=job.then(()=>{},()=>{})
    const ok=await job
    if(id!==generation.current||!wanted.current||!alive.current)return false
    setReady(ok)
    return ok
  },[android])
  const release=useCallback(()=>{
    if(!android||!wanted.current)return
    wanted.current=false
    const id=++generation.current
    // Keep the old secure Modal mounted (without questions) until release
    // actually completes; then a newly created Modal inherits the cleared flag.
    const job=queue.current.then(async()=>{
      if(!bridge)return true
      try{return await bridge.release(key.current)}catch{
        try{return await bridge.release(key.current)}catch{return false}
      }
    })
    queue.current=job.then(()=>{},()=>{})
    void job.then(ok=>{if(alive.current&&id===generation.current&&ok)setReady(false)})
  },[android])
  useEffect(()=>{
    alive.current=true
    const listener=AppState.addEventListener("change",state=>{
      // Keep FLAG_SECURE while backgrounded so recents stay protected. Recheck
      // after foreground handover and remount the challenge dialog if needed.
      if(state==="active"&&wanted.current)void protect()
    })
    return()=>{alive.current=false;listener.remove();release()}
  },[protect,release])
  return {android,ready,available:!android||!!bridge,protect,release}
}
