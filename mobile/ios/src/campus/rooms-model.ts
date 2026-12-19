const site = "https://tobixfuoye.com.ng"
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const media = /^\/api\/media\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export type RoomsExtras = {
  area?: string
  roomType?: string
  campus?: "oye"|"ikole"
  amenities?: string[]
  availableRooms?: number
  priceFrom?: number
  priceTo?: number
  imageUrl?: string
  photoUrls?: string[]
  hasVideo?: boolean
}
function plain(x:unknown,n:number) { return typeof x === "string" && x.length <= n && x.trim() ? x.trim() : undefined }
function price(x:unknown) { return typeof x === "number" && Number.isFinite(x) && x > 0 && x <= 100_000_000 ? x : undefined }
function photo(x:unknown) {
  if (typeof x !== "string" || x.length > 512) return undefined
  try {
    const u = new URL(x, site)
    if (u.origin !== site || u.username || u.password || u.search || u.hash || !media.test(u.pathname)) return undefined
    return u.href
  } catch { return undefined }
}
export function parseRoomsExtras(input:unknown):RoomsExtras {
  const v = input && typeof input === "object" ? input as Record<string,unknown> : {}
  const images = Array.isArray(v.photoUrls) ? v.photoUrls.slice(0,8).map(photo).filter((x): x is string => x !== undefined) : []
  const imageUrl = photo(v.imageUrl) ?? images[0]
  return {
    area:plain(v.area,200), roomType:plain(v.roomType,100),
    campus:v.campus==="oye"||v.campus==="ikole"?v.campus:undefined,
    amenities:Array.isArray(v.amenities)?[...new Set(v.amenities.slice(0,16).map(x=>plain(x,60)).filter((x):x is string=>Boolean(x)))]:[],
    availableRooms:typeof v.availableRooms==="number"&&Number.isInteger(v.availableRooms)&&v.availableRooms>=0&&v.availableRooms<=10000?v.availableRooms:undefined,
    priceFrom:price(v.priceFrom), priceTo:price(v.priceTo),
    imageUrl, photoUrls:[...new Set([imageUrl,...images].filter((x): x is string => x !== undefined))].slice(0,8),
    hasVideo:v.hasVideo === true,
  }
}
export function roomVideoUrl(id: string): string|null {
  return uuid.test(id) ? `${site}/api/unibix/rooms/${id}/video` : null
}
export function filterRooms<T extends RoomsExtras & {id:string;title:string;summary:string;label?:string}>(
  rooms:T[], {search="",kind="",area="",campus="",amenity="",maximum,videoOnly=false,sort="recommended"}:{search?:string;kind?:string;area?:string;campus?:string;amenity?:string;maximum?:number;videoOnly?:boolean;sort?:string},
):T[] {
  const query = search.trim().toLowerCase()
  const matching = rooms.filter(row => {
    const type = row.roomType ?? row.label
    return (!query || [row.title,row.summary,row.area,type].some(v=>v?.toLowerCase().includes(query)))
      && (!kind || type === kind) && (!area||row.area===area)
      && (!campus||row.campus===campus)
      && (!amenity||row.amenities?.includes(amenity))
      && (!videoOnly||row.hasVideo===true)
      && (maximum === undefined || (row.priceFrom !== undefined && row.priceFrom <= maximum))
  })
  return sort==="price"?matching.sort((a,b)=>(a.priceFrom??Infinity)-(b.priceFrom??Infinity)):matching
}

export const roomRequestTypes = [
  ["any", "Any type"], ["self_con", "Self-contained"], ["single", "Single room"],
  ["shared", "Shared room"], ["en_suite", "En-suite"], ["flat", "Apartment"],
] as const
export const roomRequestWindows = [
  ["flexible", "Flexible"], ["this_month", "This month"], ["next_month", "Next month"], ["next_semester", "Next semester"],
] as const
export const roomRequestAmenities = [
  ["water", "Steady water"], ["power", "Power"], ["security", "Security"], ["parking", "Parking"],
  ["wifi", "Wi-Fi"], ["kitchen", "Kitchen"], ["tiled", "Tiled"], ["quiet", "Quiet area"],
] as const

export type RoomRequestDraft = {name:string;phone:string;min:string;max:string;area:string;notes:string;
  roomType:string;occupants:number;moveIn:string;amenities:string[];roommates:boolean}

export function prepareRoomRequest(draft:RoomRequestDraft) {
  const full_name=plain(draft.name,120),area=plain(draft.area,160)
  const whatsapp=draft.phone.replace(/[\s().-]/g,"")
  if(!full_name||full_name.length<2)throw Error("Enter your full name.")
  if(!/^\+?\d{10,15}$/.test(whatsapp))throw Error("Enter a valid WhatsApp number.")
  if(!area)throw Error("Enter your preferred area.")
  if(!/^\d{0,8}$/.test(draft.min)||!/^\d{1,8}$/.test(draft.max)||Number(draft.max)<Math.max(1,Number(draft.min)))
    throw Error("Enter a valid yearly budget range.")
  if(!roomRequestTypes.some(([k])=>k===draft.roomType)||
     !roomRequestWindows.some(([k])=>k===draft.moveIn)||
     ![1,2,3,4].includes(draft.occupants))throw Error("Check your room preferences.")
  return {full_name,whatsapp,area,budget_min:Number(draft.min),budget_max:Number(draft.max),room_type:draft.roomType,
    occupants_pref:draft.occupants,move_in_window:draft.moveIn,open_to_roommates:draft.roommates===true,
    must_haves:roomRequestAmenities.filter(([k])=>draft.amenities.includes(k)).map(([k])=>k),notes:draft.notes.trim().slice(0,1000)}
}

export const roomRequestEndpoint = site+"/api/accommodation/request"
