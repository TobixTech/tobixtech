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
