export const testPackage = "com.tobixtech.unibix.test"
export const testTitle = "Unibix phone test"

export function supportsPrivatePushTest(os: string, packageName?: string, env?: string | null) {
  return os === "android" && packageName === testPackage && env !== "storeClient"
}

export function isPrivatePushTest(title?: string | null, requestId?: string | null) {
  return title === testTitle && typeof requestId === "string" && requestId.length > 0
}
