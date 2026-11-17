"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BookOpen, Home, House, UserRound, UsersRound } from "lucide-react"
import type { LucideIcon } from "lucide-react"

const links: { name: string; href: string; icon: LucideIcon }[] = [
  {name:"Home",href:"/",icon:Home},
  {name:"Housing",href:"/accommodation",icon:House},
  {name:"Study",href:"/exam-practice",icon:BookOpen},
  {name:"Roommates",href:"/accommodation/roommate",icon:UsersRound},
  {name:"Me",href:"/auth/login",icon:UserRound},
]

export function Navigation(){
  const pathname=usePathname()
  if(pathname.startsWith("/payment/"))return null

  const selected=(href:string)=>{
    if(href==="/")return pathname==="/"
    if(href==="/accommodation")return pathname==="/accommodation" || (
      pathname.startsWith("/accommodation/") && !pathname.startsWith("/accommodation/roommate"))
    if(href==="/auth/login")return pathname.startsWith("/auth/")
    return pathname===href || pathname.startsWith(href+"/")
  }

  return <>
    <nav aria-label="Primary navigation" className="fixed inset-x-0 top-0 z-50 hidden border-b border-slate-200 bg-white/95 backdrop-blur-md lg:block">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-6">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/tobix-logo.jpg" width={42} height={42} alt="TobixFuoye logo" className="rounded-lg"/>
          <span className="text-sm font-bold text-slate-900">TobixFuoye Hub</span>
        </Link>
        <div className="flex items-center gap-1">
          {links.map(item=><Link key={item.name} href={item.href} aria-current={selected(item.href)?"page":undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${selected(item.href)?"bg-cyan-50 text-cyan-800":"text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
            <item.icon size={17}/>{item.name}
          </Link>)}
        </div>
      </div>
    </nav>
    <nav aria-label="Primary navigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-18px_rgba(15,23,42,0.4)] backdrop-blur-md lg:hidden">
      <div className="mx-auto grid h-16 max-w-xl grid-cols-5 items-center px-1">
        {links.map(item=><Link key={item.name} href={item.href} aria-current={selected(item.href)?"page":undefined}
          className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold ${selected(item.href)?"bg-cyan-50 text-cyan-800":"text-slate-600"}`}>
          <item.icon size={19} strokeWidth={selected(item.href)?2.5:1.9}/>
          <span>{item.name}</span>
        </Link>)}
      </div>
    </nav>
  </>
}
export default Navigation
