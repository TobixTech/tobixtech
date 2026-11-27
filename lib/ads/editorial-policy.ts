// Conservative allowlist while AdSense review and consent setup are pending.
export function isEditorialAdPath(path:string):boolean {
 return path==="/" || path==="/jamb-guide" || /^\/guides\/[a-z0-9-]+$/.test(path)
}
