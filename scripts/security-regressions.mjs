import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const read=path=>readFileSync(path,"utf8")
const login=read("components/email-gate-modal.tsx")
const profile=read("app/api/profile/lookup/route.ts")
const emails=[
  read("app/api/admin/email/broadcast/route.ts"),
  read("app/api/admin/talk/email-post/route.ts"),
]
const billing=read("app/api/accommodation/verify-code/route.ts")
const sql=read("supabase/migrations/20261124000001_email_studio_security_v2.sql")
assert.match(login,/verifyOtp/)
assert.match(login,/signInWithOtp/)
assert.doesNotMatch(login,/nameMatch|canVerifyByName/)
assert.match(profile,/email_confirmed_at/)
assert.doesNotMatch(profile,/typedName|savedNameParts/)
emails.forEach(file=>{
 assert.match(file,/hasTrustedAdminRole/)
 assert.doesNotMatch(file,/x-admin-password|ADMIN_PASSWORD|tobix2026/)
})
assert.doesNotMatch(billing,/payment_status:\s*["']paid["']/)
assert.match(sql,/notification_claim_due/)
assert.match(sql,/revoke all on public.notification_outbox/)
assert.match(read("app/api/admin/email/campaigns/route.ts"),/consent_source/)
console.log("Security architecture regression checks passed.")
