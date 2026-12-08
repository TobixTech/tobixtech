type Scope={owner:string|null;tag:string}
export function aiNotificationScope(env:Record<string,string|undefined>,base:{scopedOwner:string|null}|null): Scope|null
export function aiNotificationAllowed(scope:Scope|null,verifiedUid:unknown): boolean
