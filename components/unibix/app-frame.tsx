"use client"
import {useLayoutEffect,useState,type ReactNode} from "react"
import {usePathname} from "next/navigation"
import {ArrowLeft,UserRound} from "lucide-react"

// Shared student routes render their real content and keep the same auth cookies.
// Only the current app tab opts in. Ordinary website visits keep their website navigation.
export function AppFrame({children,header,extras}:{children:ReactNode;header:ReactNode;extras:ReactNode}){
  const path=usePathname()||"/"
  const cbt=path.startsWith("/uni/cbt/")
  const [back,setBack]=useState("")
  useLayoutEffect(()=>{
    function update(){
      const standalone=(navigator as Navigator & {standalone?:boolean}).standalone||matchMedia("(display-mode: standalone)").matches
      let from=""
      try{from=sessionStorage.getItem("uni.return")||""}catch{}
      if(!/^#(home|cbt|campus|study|saved|me|settings|read\/[a-z0-9-]+)$/.test(from))from=""
      const eligible=/^\/(uni\/account|exam-practice|tobix-ai|study-resources|news|study-partners|marketplace|weekly-cbt|drops|talk|accommodation|review-support|notification-preferences|booking|payment)(\/|$)/.test(path)
      const app=location.origin==="https://app.unibix.com.ng"||cbt||eligible&&(standalone||from||path==="/uni/account")
      if(!eligible&&!cbt)try{sessionStorage.removeItem("uni.return")}catch{}
      document.documentElement.toggleAttribute("data-unibix",!!app)
      setBack(cbt?"#cbt":app?from||"#home":"")
    }
    update()
    window.addEventListener("pageshow",update)
    return ()=>window.removeEventListener("pageshow",update)
  },[path,cbt])
  if(path==="/admin"||path.startsWith("/admin/"))return <>{children}</>
  return <div className="relative min-h-screen flex flex-col bg-background text-foreground">
    {cbt||back ? <div className="sticky top-0 z-40 border-b border-cyan-400/20 bg-[#071722]/95 pt-[env(safe-area-inset-top)] text-white backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-1">
        <a href={cbt?"/uni#cbt":"/uni"+back} className="flex min-h-11 items-center gap-2 font-bold"><ArrowLeft size={19} className="text-cyan-300"/>UniBix{cbt?" · CBT":""}</a>
        <a href="/uni#me" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-200"><UserRound size={17}/> Me</a>
      </div>
    </div> : header}
    <main className="flex-1">{children}</main>
    {!cbt&&!back&&extras}
  </div>
}
