// One place defines availability for the Home shortcuts. Remote feature flags are
// fail-closed by useLaunchFeatures; private FUOYE services also require a gateway.
export type ShortcutId = "tobix-ai"|"cbt-history"|"offline-cbt"|"talk"|"news"|"study-partners"|"housing"|"roommates"|"housing-payments"|"weekly-cbt"|"marketplace"|"anonymous-talk"|"drops"
export type ShortcutAccess = {
 ai:boolean; history:boolean; offline:boolean; talk:boolean; news:boolean;
 partners:boolean; housing:boolean; roommates:boolean; rentals:boolean;
 weekly:boolean; market:boolean; anonymous:boolean; drops:boolean;
}
export function homeShortcutIds(a:ShortcutAccess):ShortcutId[]{
 const entries:[ShortcutId,boolean][]=[
  ["tobix-ai",a.ai],["cbt-history",a.history],["offline-cbt",a.offline],
  ["talk",a.talk],["news",a.news],["study-partners",a.partners],
  ["weekly-cbt",a.weekly],["marketplace",a.market],["drops",a.drops],
  ["anonymous-talk",a.anonymous],["housing",a.housing],
  ["roommates",a.housing&&a.roommates],["housing-payments",a.housing&&a.rentals],
 ]
 return entries.filter(([,enabled])=>enabled).map(([id])=>id)
}
