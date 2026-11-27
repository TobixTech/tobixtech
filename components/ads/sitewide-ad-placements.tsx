"use client"
import {usePathname} from "next/navigation"
import {AdSlot} from "@/components/ads/ad-slot"
import {isEditorialAdPath} from "@/lib/ads/editorial-policy"
export function SitewideAdPlacements(){const path=usePathname()||"/";if(!isEditorialAdPath(path)||path==="/")return null;return <div aria-label="Sponsored content" className="mx-auto max-w-6xl px-4 py-6"><AdSlot slot="sitewide_footer" dismissKey={"sitewide-footer-"+path} source="internal"/></div>}
