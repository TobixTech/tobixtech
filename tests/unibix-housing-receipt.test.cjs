const assert = require("node:assert/strict")
const { test } = require("node:test")
const fs = require("node:fs")
const ts = require("typescript")

const source = fs.readFileSync(require("node:path").join(__dirname,"../lib/unibix/housing-receipt.ts"),"utf8")
const compiled = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
const subject = {}
new Function("require","exports",compiled.outputText)(name => {
  assert.equal(name,"server-only")
},subject)

const owner = {id:"slot-a",auth_user_id:"student-a",code:"FIXTURE-A",payment_status:"paid",accommodation_name:"Green roof hostel"}
const row = {id:"tx-a",agreement_code_id:owner.id,person_code:owner.code,agreement_codes:owner,status:"success",currency:"NGN",
  amount:351000,paid_at:"2026-12-12T10:00:00Z",reference:"DEMO",rent_amount:345000,platform_fee_amount:4000,
  processing_fee_amount:1500,vat_amount:500,bank_account_id:"private",payer_email:"private"}
function fixture(data) {
  const filters = []
  const query = {select(){return this},eq(key,value){filters.push([key,value]);return this},order(){return this},limit(){return this},
    maybeSingle(){return {data,error:null}}}
  return {filters,from(table){assert.equal(table,"booking_payments");return query}}
}
test("only the exact occupant and transaction produce a confirmed receipt",async()=>{
  const db=fixture(row)
  const receipt=await subject.readHousingReceipt(db,"student-a","slot-a","tx-a")
  assert.deepEqual(db.filters,[["agreement_code_id","slot-a"],["agreement_codes.auth_user_id","student-a"],["id","tx-a"]])
  assert.equal(receipt.status,"paid")
  assert.equal(receipt.amount,351000)
  for(const field of ["payer_email","bank_account_id","agreement_codes","auth_user_id"]) assert.equal(field in receipt,false)
})
test("wrong occupant, slot, payment, or booking code cannot return a receipt",async()=>{
  for(const [student,slot,tx] of [["student-b","slot-a","tx-a"],["student-a","slot-b","tx-a"],["student-a","slot-a","tx-b"]])
    assert.equal(await subject.readHousingReceipt(fixture(row),student,slot,tx),null)
  assert.equal(await subject.readHousingReceipt(fixture({...row,person_code:"FIXTURE-B"}),"student-a","slot-a","tx-a"),null)
})
test("transfer slip, missing reconciliation, refund, and malformed timestamps cannot confirm payment",async()=>{
  for(const change of [{status:"awaiting_receipt",receipt_status:"uploaded"},{paid_at:"bad-date"},{currency:"USD"},{amount:0},
    {agreement_codes:{...owner,payment_status:"unpaid"}},{agreement_codes:{...owner,payment_status:"refunded"}}]){
    const receipt=await subject.readHousingReceipt(fixture({...row,...change}),"student-a","slot-a","tx-a")
    assert.notEqual(receipt.status,"paid")
  }
})
