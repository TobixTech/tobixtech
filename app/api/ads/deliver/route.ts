import {NextRequest,NextResponse} from "next/server"
import {createServiceClient} from "@/lib/supabase/service"
import {safeAdHref,safeAdImage} from "@/lib/ads/ad-policy"
import {isSlotKey,SLOT_INFO,adsterraUnitForSlot,type AdCampaign,type DeliveredAd} from "@/lib/ads/studio"
export const dynamic="force-dynamic"

export async function GET(request:NextRequest){
 const key=request.nextUrl.searchParams.get("slot")
 if(!isSlotKey(key))return NextResponse.json({error:"Unknown placement"},{status:400})
 const indexRaw=Number(request.nextUrl.searchParams.get("rotation")||0)
 const rotation=Number.isSafeInteger(indexRaw)?Math.min(100000,Math.max(0,indexRaw)):0
 // Explicit extra house placements do not consume duplicate external tags.
 // The override can only limit delivery to internal campaigns.
 const internalOnly=request.nextUrl.searchParams.get("source")==="internal"
 const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
 const avoid=new Set((request.nextUrl.searchParams.get("avoid")||"").split(",").slice(0,15).filter(id=>uuid.test(id)))
 const db=createServiceClient()
 const {data:slot,error:slotErr}=await db.from("ad_placements").select("*").eq("slot_key",key).maybeSingle()
 if(slotErr){console.error("[ads/deliver] registry",slotErr.code);return NextResponse.json({error:"Ad service unavailable"},{status:503})}
 const empty:DeliveredAd={kind:"empty",slot:key}
 if(!slot?.active)return NextResponse.json(empty,{headers:{"Cache-Control":"no-store"}})
 const spec=SLOT_INFO[key]
 const now=new Date().toISOString()
 const {data:campaigns,error}=await db.from("ads")
  .select("id,title,subtitle,cta_text,cta_link,image_url,badge_text,variant,placement,priority,frequency,max_impressions_per_session,advertiser_kind,advertiser_name,slot_key")
  .eq("is_active",true).eq("variant",spec.variant)
  .or(spec.target==="all"?"page_target.eq.all":`page_target.eq.all,page_target.eq.${spec.target}`)
  .or(`starts_at.is.null,starts_at.lte.${now}`)
  .or(`ends_at.is.null,ends_at.gte.${now}`)
  .order("priority",{ascending:false}).limit(50)
 if(error){console.error("[ads/deliver] campaigns",error.code);return NextResponse.json({error:"Ad service unavailable"},{status:503})}
 const possible=(campaigns??[]).filter(ad=>(!ad.slot_key||ad.slot_key===key)&&Boolean(safeAdHref(ad.cta_link))&&Boolean(ad.title?.trim()))
 // The legacy 'frequency' number used to silently suppress every pop-up:
 // an interstitial with frequency=40 never showed on the first visit.
 // Interstitial timing/exposure is now globally controlled, not campaign frequency.
 const eligible=possible
 const fresh=eligible.filter(ad=>!avoid.has(ad.id))
 const selectable=fresh.length?fresh:eligible
 const chosen=selectable.length?selectable[rotation%selectable.length]:null
 let network:Extract<DeliveredAd,{kind:"network"}>|null=null
 if(!internalOnly && spec.networkAllowed && slot.network_enabled){
   const viewport=Number(request.nextUrl.searchParams.get("vw")||1024)
   const approvedUnit=adsterraUnitForSlot(key,Number.isFinite(viewport)?Math.max(320,Math.min(1920,viewport)):1024)
   if(approvedUnit){
     const {data:settings,error:settingsError}=await db.from("ad_network_settings").select("enabled").eq("provider","adsterra").maybeSingle()
     if(!settingsError&&settings?.enabled)network={kind:"network",slot:key,unit:approvedUnit}
   }
 }
 if(!internalOnly && !network&&spec.networkAllowed&&slot.network_enabled&&/^\d{5,30}$/.test(slot.network_slot_id||"")){
   const {data:config}=await db.from("ad_network_settings").select("publisher_id,enabled").eq("provider","adsense").maybeSingle()
   if(config?.enabled&&/^ca-pub-\d{16}$/.test(config.publisher_id||"")){
     network={kind:"network",slot:key,unit:{provider:"adsense",publisher_id:config.publisher_id,slot_id:slot.network_slot_id}}
   }
 }
 const useNetwork=Boolean(network&&(
  !chosen ||
  (slot.delivery_mode==="network_first") ||
  (slot.delivery_mode==="alternate"&&rotation%2===1)
 ))
 const output:DeliveredAd=useNetwork&&network?network:
  chosen?{kind:"campaign",slot:key,campaign:{...chosen,advertiser_kind:chosen.advertiser_kind==="direct"?"direct":"house"} as AdCampaign,
    rotate_after_seconds:key==="interstitial_global"||spec.variant==="floating"?0:(slot.rotation_seconds??45),
    eligible_campaigns:eligible.length}:
  network||empty
 return NextResponse.json(output,{headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}})
}
