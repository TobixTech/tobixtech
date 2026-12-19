export type KeyboardGeometry = { visible:boolean; overlap:number }
/** Native overlap is already zero if Android resized the content itself. */
export function chatKeyboardPadding(value:KeyboardGeometry|null,bottomSafeInset:number) {
  if(!value?.visible || !Number.isFinite(value.overlap) || value.overlap < 0) return 0
  return Math.max(0,Math.ceil(value.overlap - Math.max(0,Number.isFinite(bottomSafeInset)?bottomSafeInset:0)))
}
