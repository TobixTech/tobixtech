import {NextResponse} from "next/server"

// This legacy endpoint previously accepted a code/name and changed payment state.
// It is deliberately retired. Payment state may only change through a validated
// payment-provider webhook or an authenticated and audited admin reconciliation.
export async function POST(){
  return NextResponse.json(
    {error:"This verification method has been retired. Use your booking status or verified payment flow."},
    {status:410,headers:{"Cache-Control":"no-store"}}
  )
}
