export const officialAndroid = "com.tobixtech.unibix"
export const installPromptSnoozeMs = 7 * 86400_000
export function eligibleAndroidBrowser(ua:string, platform?:string){
 return (platform === "Android" || /\bAndroid\b/i.test(ua)) && !/(?:;\s*wv\b|UniBixApp|\bFBAN\b|\bFBAV\b)/i.test(ua)
}
export function hasInstallableAndroidRelease(value:unknown):boolean{
 if(!value||typeof value!=="object")return false
 const f=value as {schema?:unknown;packageId?:unknown;release?:Record<string,unknown>}
 const r=f.release
 return f.schema===1&&f.packageId===officialAndroid&&!!r&&r.fullyAvailable===true&&typeof r.url==="string"&&
   /^https:\/\/tobixfuoye\.com\.ng\/unibix\/download\/official\/[A-Za-z0-9][A-Za-z0-9._-]*\.apk$/.test(r.url)
}
