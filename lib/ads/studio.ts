import type { AdVariant, AdTarget } from "@/lib/ads/ad-policy"

export type SlotKey =
 | "interstitial_global" | "home_floating" | "home_inline" | "home_feature_large"
 | "accommodation_results" | "exam_catalog" | "study_resources_inline"
 | "talk_feed" | "talk_post" | "courses_header"
 | "admission_guide" | "jamb_corner"
 | "sitewide_footer" | "sitewide_inline" | "exam_catalog_secondary" | "exam_catalog_vertical" | "exam_catalog_wide" | "exam_intro" | "exam_review"

export type AdSource = "house" | "direct"
export type DeliveryMode = "internal_first" | "network_first" | "alternate"

export type AdCampaign = {
 id:string;title:string;subtitle:string|null;cta_text:string;cta_link:string;
 image_url:string|null;badge_text:string|null;variant:AdVariant;placement:string;
 priority:number;frequency:number;max_impressions_per_session:number;
 advertiser_kind:AdSource;advertiser_name:string|null;slot_key?:SlotKey|null;
 is_active?:boolean;page_target?:AdTarget;booked_amount_ngn?:number|null;
 starts_at?:string|null;ends_at?:string|null
}
export type AdSlotSettings = {
 slot_key:SlotKey;label:string;page_target:AdTarget;variant:AdVariant;
 active:boolean;delivery_mode:DeliveryMode;network_enabled:boolean;
 network_slot_id:string|null;sort_order:number;rotation_seconds:number
}
export type NetworkUnit =
 | {provider:"adsense";publisher_id:string;slot_id:string}
 | {provider:"adsterra";format:"native"|"banner";key:string;width?:number;height?:number}

/** Approved publisher code only. Never accept arbitrary script URLs from requests. */
export const ADSTERRA_NATIVE = {key:"be3acc47f2b62b703d6870757fe93135",src:"https://bicea.org/21/be3acc47f2b62b703d6870757fe93135"} as const
export const ADSTERRA_BANNERS = {
 "300x250":{key:"9a1d29d56eed0ac4f6ff93832245db8f",width:300,height:250,src:"https://bicea.org/22/9a1d29d56eed0ac4f6ff93832245db8f"},
 "320x50":{key:"d7ab6b03d24f7263cac544832732d64f",width:320,height:50,src:"https://bicea.org/22/d7ab6b03d24f7263cac544832732d64f"},
 "728x90":{key:"83a42dce4841248396098ea6b41bd047",width:728,height:90,src:"https://bicea.org/22/83a42dce4841248396098ea6b41bd047"},
 "468x60":{key:"47d7ea86b833bb83286e6bd0f83218bc",width:468,height:60,src:"https://bicea.org/22/47d7ea86b833bb83286e6bd0f83218bc"},
 "160x300":{key:"8f0ac6e1cf51c8fea6e3a3fbd6a97a20",width:160,height:300,src:"https://bicea.org/22/8f0ac6e1cf51c8fea6e3a3fbd6a97a20"},
} as const
/** Whitelisted publisher-supplied Native and five banner units. */
export function adsterraUnitForSlot(slot:SlotKey,viewportWidth=1024):Extract<NetworkUnit,{provider:"adsterra"}>|null{
 if(slot==="exam_catalog"||slot==="talk_feed")return {provider:"adsterra",format:"native",key:ADSTERRA_NATIVE.key}
 if(slot==="exam_catalog_vertical"){
  const b=ADSTERRA_BANNERS["160x300"]
  return {provider:"adsterra",format:"banner",key:b.key,width:b.width,height:b.height}
 }
 if(slot==="exam_catalog_wide"){
  const b=ADSTERRA_BANNERS["468x60"]
  return viewportWidth>=520?{provider:"adsterra",format:"banner",key:b.key,width:b.width,height:b.height}:null
 }
 if(["home_inline","home_feature_large","courses_header"].includes(slot)){
  const b=viewportWidth<760?ADSTERRA_BANNERS["320x50"]:ADSTERRA_BANNERS["728x90"]
  return {provider:"adsterra",format:"banner",key:b.key,width:b.width,height:b.height}
 }
 if(slot==="sitewide_footer"||slot==="study_resources_inline"){
  const b=viewportWidth<760?ADSTERRA_BANNERS["320x50"]:ADSTERRA_BANNERS["728x90"]
  return {provider:"adsterra",format:"banner",key:b.key,width:b.width,height:b.height}
 }
 if(["exam_catalog_secondary","exam_intro","exam_review","sitewide_inline",
     "accommodation_results","talk_post","admission_guide"].includes(slot)){
  const b=ADSTERRA_BANNERS["300x250"]
  return {provider:"adsterra",format:"banner",key:b.key,width:b.width,height:b.height}
 }
 return null
}
export type DeliveredAd =
 | {kind:"campaign";slot:SlotKey;campaign:AdCampaign;rotate_after_seconds?:number;eligible_campaigns?:number}
 | {kind:"network";slot:SlotKey;unit:NetworkUnit}
 | {kind:"empty";slot:SlotKey}

export const SLOT_INFO: Record<SlotKey,{label:string;description:string;target:AdTarget;variant:AdVariant;networkAllowed:boolean}> = {
 sitewide_footer:{label:"Public footer",description:"Compact native promotion before the footer on eligible public pages",target:"all",variant:"short",networkAllowed:true},
 sitewide_inline:{label:"Public inline",description:"Sponsored content block on informational public pages",target:"all",variant:"card",networkAllowed:true},
 exam_catalog_secondary:{label:"CBT catalog repeated",description:"Additional native card among course cards; spaced apart from other promotions",target:"study",variant:"card",networkAllowed:true},
 exam_catalog_vertical:{label:"CBT vertical banner · 160×300",description:"Approved tall publisher banner between CBT exam cards",target:"study",variant:"card",networkAllowed:true},
 exam_catalog_wide:{label:"CBT wide banner · 468×60",description:"Approved wide publisher banner across an exam-card row",target:"study",variant:"card",networkAllowed:true},
 exam_intro:{label:"CBT introduction",description:"Sponsored recommendation before the timed test starts",target:"study",variant:"short",networkAllowed:true},
 exam_review:{label:"CBT results",description:"Optional promotion after the student has finished and received a score",target:"study",variant:"short",networkAllowed:true},
 interstitial_global:{label:"Welcome promotion",description:"Short, skippable house or direct-sponsor message",target:"all",variant:"interstitial",networkAllowed:false},
 home_floating:{label:"Home corner",description:"Small dismissible corner promotion",target:"home",variant:"floating",networkAllowed:false},
 home_inline:{label:"Home feature",description:"Promotional strip after main content",target:"home",variant:"banner",networkAllowed:true},
 home_feature_large:{label:"Home featured sponsor",description:"Large creative in the homepage content",target:"home",variant:"large",networkAllowed:true},
 accommodation_results:{label:"Hostel listings",description:"Sponsored card between accommodation listings",target:"accommodation",variant:"card",networkAllowed:true},
 exam_catalog:{label:"Exam catalog",description:"Sponsored card among exam choices, never during a test",target:"study",variant:"card",networkAllowed:true},
 study_resources_inline:{label:"Study resources",description:"Responsive banner between study resources",target:"study",variant:"banner",networkAllowed:true},
 talk_feed:{label:"Community feed",description:"Compact label-bearing sponsored item",target:"talk",variant:"short",networkAllowed:true},
 talk_post:{label:"Community article",description:"Sponsored card after post content",target:"talk_post",variant:"card",networkAllowed:true},
 courses_header:{label:"Courses",description:"Responsive strip on course overview",target:"courses",variant:"banner",networkAllowed:true},
 admission_guide:{label:"Admissions",description:"Helpful sponsored card within guide",target:"admission",variant:"card",networkAllowed:true},
 jamb_corner:{label:"JAMB guide corner",description:"Small dismissible promotional card",target:"jamb",variant:"floating",networkAllowed:false},
}
export const SLOT_KEYS=Object.keys(SLOT_INFO) as SlotKey[]
export function isSlotKey(v:unknown):v is SlotKey {
 return typeof v==="string" && Object.prototype.hasOwnProperty.call(SLOT_INFO,v)
}
export function legacySlot(variant:AdVariant,target:string):SlotKey {
 if(variant==="interstitial")return "interstitial_global"
 if(target==="accommodation")return "accommodation_results"
 if(target==="admission")return "admission_guide"
 if(target==="jamb")return "jamb_corner"
 if(target==="courses")return "courses_header"
 if(target==="talk")return "talk_feed"
 if(target==="talk_post")return "talk_post"
 if(target==="study")return variant==="banner"?"study_resources_inline":"exam_catalog"
 if(target==="home")return variant==="floating"?"home_floating":"home_inline"
 return "home_inline"
}
