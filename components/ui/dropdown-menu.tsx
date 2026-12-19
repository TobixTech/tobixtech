"use client"
import * as Base from "@radix-ui/react-dropdown-menu"
import type {ComponentProps} from "react"
import {cn} from "@/lib/utils"
export const DropdownMenu=Base.Root
export const DropdownMenuTrigger=Base.Trigger
export function DropdownMenuContent({className,sideOffset=6,...props}:ComponentProps<typeof Base.Content>){
  return <Base.Portal><Base.Content sideOffset={sideOffset} className={cn("z-50 min-w-40 rounded-xl border bg-popover p-1 text-popover-foreground shadow-md",className)} {...props}/></Base.Portal>
}
export function DropdownMenuItem({className,...props}:ComponentProps<typeof Base.Item>){
  return <Base.Item className={cn("flex cursor-pointer items-center rounded-lg px-3 py-2 text-sm outline-none focus:bg-accent data-[disabled]:opacity-50",className)} {...props}/>
}
