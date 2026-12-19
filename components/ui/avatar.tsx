"use client"
import * as Base from "@radix-ui/react-avatar"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export function Avatar({className,...props}:ComponentProps<typeof Base.Root>){
  return <Base.Root className={cn("relative flex size-10 shrink-0 overflow-hidden rounded-full",className)} {...props}/>
}
export function AvatarImage({className,...props}:ComponentProps<typeof Base.Image>){
  return <Base.Image className={cn("size-full object-cover",className)} {...props}/>
}
export function AvatarFallback({className,...props}:ComponentProps<typeof Base.Fallback>){
  return <Base.Fallback className={cn("grid size-full place-items-center bg-muted",className)} {...props}/>
}
