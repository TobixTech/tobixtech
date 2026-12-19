export const claimFields = {
  cash: [["bank_name", "Bank name", 100], ["account_name", "Account holder name", 120], ["account_number", "10-digit account number", 10]],
  airtime: [["phone", "Phone number", 40]],
  data: [["phone", "Phone number", 40]],
  delivery: [["phone", "Phone number", 40], ["address", "Delivery address", 450]],
  sponsored: [],
} as const

export type DropKind = keyof typeof claimFields
type Field = (typeof claimFields)[DropKind][number][0]

export function claimFieldError(field:Field, value:string):string|null {
  const text=value.trim()
  if(field==="phone")return /^\+?[0-9]{10,15}$/.test(text.replace(/[\s()-]/g,""))?null:"Enter a valid phone number with 10 to 15 digits."
  if(field==="account_number")return /^\d{10}$/.test(text)?null:"Enter exactly 10 digits."
  const minimum=field==="address"?6:2
  return text.length>=minimum&&!/[\u0000-\u001f\u007f-\u009f]/.test(text)?null
    :field==="address"?"Enter a delivery address.":"Enter a name with at least two characters."
}
