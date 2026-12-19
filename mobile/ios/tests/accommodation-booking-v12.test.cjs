const {readFileSync}=require("node:fs")
const {test}=require("node:test")
const assert=require("node:assert/strict")
const ts=require("typescript")
const vm=require("node:vm")
const uuidPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const uid="11111111-1111-4111-8111-111111111111",admin="22222222-2222-4222-8222-222222222222",other="33333333-3333-4333-8333-333333333333"
const listing="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", requestId="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
const who={userId:uid,email:"fixture@example.test"}, owner={id:uid,auth_user_id:uid,name:"Fixture Student"}
const booking={id:listing,name:"Published Hall",max_price:130000,is_available:true,rooms_available:1,occupancy_mode:"both"}
const paidStatus={id:requestId,state:"pending"}
const mobileFile="website/lib/unibix/accommodation-booking-v12.ts"
const adminFile="website/app/api/admin/unibix/accommodation-bookings/route.ts"
const env={UNIBIX_OWNED_BOOKING_REQUESTS_ENABLED:"1",UNIBIX_BOOKING_STAFF_ISSUANCE_ENABLED:"1"}
function load(file,requires={},e=env){
  const exports={}
  const js=ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  vm.runInNewContext(js,{exports,require:x=>{
    if(x==="server-only")return {};
    if(x in requires)return requires[x];
    throw Error(x)
  },Response,Request,URL,Buffer,Date,process:{env:e}})
  return exports
}
test("mobile intake uses verified account plus exact advertised solo quote, never caller owner or price as source of truth",async()=>{
  const calls=[]
  let published=true,intakeOpen=true
  const chain={select(){return chain},eq(){return chain},maybeSingle:async()=>({data:published?booking:null})}
  const history={select(){return this},eq(){return this},order(){return this},limit:async()=>({data:[{
    id:requestId,owner_uid:uid,listing_id:listing,listing_name:booking.name,accepted_rent:booking.max_price,state:"pending"
  }]})}
  const db={from:n=>{if(n==="unibix_owned_booking_requests")return history; assert.equal(n,"accommodations");return chain},rpc:async(...args)=>{calls.push(args);return {data:paidStatus}}}
  const {accommodationBookingApi}=load(mobileFile,{"./identity":{uidPattern:uuidPattern},"./launch-controls":{readAccommodationIntake:async()=>intakeOpen}})
  const quote=await accommodationBookingApi(db,who,owner,"accommodation-booking-quote",{listingId:listing})
  assert.deepEqual(await quote.json(),{listingId:listing,title:"Published Hall",annualRent:130000,currency:"NGN",occupancy:"solo"})
  const args={listingId:listing,acceptedTitle:"Published Hall",acceptedRent:130000,confirm:true,owner_uid:other,email:"made-up@example.test"}
  assert.equal((await accommodationBookingApi(db,who,{...owner,auth_user_id:other},"accommodation-booking-request",args)).status,403)
  assert.equal((await accommodationBookingApi(db,who,owner,"accommodation-booking-request",{...args,acceptedRent:1})).status,409)
  assert.equal((await accommodationBookingApi(db,who,owner,"accommodation-booking-request",{...args,acceptedTitle:"Other hall"})).status,409)
  assert.equal((await accommodationBookingApi(db,who,owner,"accommodation-booking-request",{...args,confirm:false})).status,409)
  assert.equal(calls.length,0)
  assert.equal((await accommodationBookingApi(db,who,owner,"accommodation-booking-request",args)).status,200)
  assert.equal(calls[0][0],"unibix_request_owned_booking")
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0][1])),{p_owner:uid,p_listing:listing,p_accepted_rent:130000,
    p_accepted_name:"Published Hall",p_student_name:"Fixture Student"})
  published=false
  assert.equal((await accommodationBookingApi(db,who,owner,"accommodation-booking-request",args)).status,409)
  assert.equal(calls.length,1)
  intakeOpen=false
  const archived=await accommodationBookingApi(db,who,owner,"accommodation-booking-requests",{})
  assert.equal(archived.status,200)
  assert.equal((await archived.json()).acceptingRequests,false)
  assert.equal((await accommodationBookingApi(db,who,owner,"accommodation-booking-quote",{listingId:listing})).status,503)
})
test("admin refuses outside origin, self-asserted roles, disabled issuance, and incomplete proof without writing",async()=>{
  const credential={id:admin,email_confirmed_at:"2026-12-07",user_metadata:{is_admin:true},app_metadata:{is_admin:false}}
  const calls=[]
  const stubs={
    "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>({data:{user:credential}})}})},
    "@/lib/supabase/service":{createServiceClient:()=>({rpc:async(...a)=>{calls.push(a);return {data:{state:"issued"}}}})},
    "@/lib/admin-role":{hasTrustedAdminRole:u=>u.app_metadata?.is_admin===true},
    "@/lib/agreement-code":{mintUniqueCodeBase:async()=>"TBX-TESTV"},
    "@/lib/unibix/identity":{uidPattern:uuidPattern},
    "@/lib/unibix/launch-controls":{launchEnabled:async()=>false,readAccommodationIntake:async()=>false},
  }
  const {POST}=load(adminFile,stubs)
  const {POST:disabled}=load(adminFile,stubs,{UNIBIX_OWNED_BOOKING_REQUESTS_ENABLED:"1"})
  const root="https://tobixfuoye.com.ng"
  const req=(args,origin=root)=>new Request(root+"/api/admin/unibix/accommodation-bookings",{method:"POST",headers:{origin},body:JSON.stringify(args)})
  const form={requestId,decision:"issue",confirm:true,expectedRent:130000,expectedTitle:"Published Hall",verificationCase:"TBX-VERIFY-TESTCASE0001",staffVerified:true,owner_uid:other}
  assert.equal((await POST(req(form,"https://other.example"))).status,403)
  assert.equal((await POST(req(form))).status,403)
  credential.app_metadata.is_admin=true
  assert.equal((await disabled(req(form))).status,503)
  assert.equal((await POST(req({...form,staffVerified:false}))).status,409)
  assert.equal((await POST(req({...form,verificationCase:"someone@email.test"}))).status,409)
  assert.equal((await POST(req({...form,confirm:false}))).status,400)
  assert.equal(calls.length,0)
  assert.equal((await POST(req(form))).status,200)
  assert.equal(calls[0][0],"unibix_review_owned_booking")
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0][1])),{p_request:requestId,p_admin:admin,p_decision:"issue",
    p_accept_rent:130000,p_accept_name:"Published Hall",p_booking_code:"TBX-TESTV",p_staff_verified:true,p_verification_case:"TBX-VERIFY-TESTCASE0001"})
})

let PGlite
try{({PGlite}=require(process.env.UNIBIX_PGLITE_PATH||"../../.unibix-test-tooling/node_modules/@electric-sql/pglite"))}catch{}
test("SQL confirms fresh terms and reviewed evidence, then atomically issues one canonical owner-bound solo payment slot",
  {skip:!PGlite},async()=>{
    const sql=new PGlite()
    try{
      await sql.exec(`
        create role anon; create role authenticated; create role service_role;
        create schema auth;
        create table auth.users(id uuid primary key);
        insert into auth.users values ('${uid}'),('${admin}'),('${other}');
        create table public.accommodations(id uuid primary key,name text,max_price int,is_available bool,rooms_available int,occupancy_mode text);
        insert into public.accommodations values ('${listing}','Published Hall',130000,true,1,'both');
        create table public.booking_groups(id uuid primary key default gen_random_uuid(),group_code text unique,accommodation_id uuid,
          accommodation_name text,total_price int,max_occupants int,current_occupants int,status text,merge_locked boolean,
          expires_at timestamptz default now()+interval '14 days');
        create table public.agreement_codes(id uuid primary key default gen_random_uuid(),code text unique,session_id text,
          accommodation_id uuid,accommodation_name text,negotiated_price int,agreed_price int,status text,verified_by_name text,
          group_id uuid,slot_number int,share_amount int,payment_status text,occupant_name text,is_verified bool,auth_user_id uuid);
      `)
      await sql.exec(readFileSync("website/scripts/307_unibix_owned_booking_requests.sql","utf8"))
      const one=async(text,params=[])=>(await sql.query(text,params)).rows[0]?.value
      const submit=async (owner=uid,amount=130000,title="Published Hall")=>one(
        "select public.unibix_request_owned_booking($1,$2,$3,$4,$5) value",[owner,listing,amount,title,"Student"])
      assert.equal((await submit(uid,1)).state,"repriced")
      const created=await submit()
      assert.equal(created.state,"pending")
      assert.equal((await submit()).id,created.id)
      assert.equal((await sql.query("select count(*)::int n from public.agreement_codes")).rows[0].n,0)
      const review=(id,rent=130000,ver=true,approvedCase="TBX-VERIFY-TESTCASE0001",code="TBX-TESTV")=>one(
        "select public.unibix_review_owned_booking($1,$2,'issue',$3,$4,$5,$6,$7) value",
        [id,admin,rent,"Published Hall",code,ver,approvedCase])
      assert.equal((await review(created.id,130000,false)).state,"verification-required")
      assert.equal((await review(created.id,120000)).state,"repriced")
      await sql.exec("update public.accommodations set max_price=131000")
      assert.equal((await review(created.id)).state,"repriced")
      await sql.exec("update public.accommodations set max_price=130000")
      const result=await review(created.id)
      assert.equal(result.state,"issued")
      assert.equal((await review(created.id)).bookingId,result.bookingId)
      const row=(await sql.query("select auth_user_id,share_amount,payment_status,is_verified from public.agreement_codes")).rows
      assert.deepEqual(row,[{auth_user_id:uid,share_amount:130000,payment_status:"unpaid",is_verified:true}])
      const second=await submit(other)
      assert.equal((await review(second.id,130000,true,"TBX-VERIFY-TESTCASE0002","TBX-NEXTV")).state,"unavailable")
      assert.equal((await sql.query("select count(*)::int n from public.booking_groups")).rows[0].n,1)
      const access=(await sql.query(`select has_table_privilege('anon','public.unibix_owned_booking_requests','SELECT') anon,
        has_table_privilege('authenticated','public.unibix_owned_booking_requests','INSERT') student,
        has_function_privilege('authenticated','public.unibix_review_owned_booking(uuid,uuid,text,integer,text,text,boolean,text)','EXECUTE') issue,
        has_function_privilege('service_role','public.unibix_review_owned_booking(uuid,uuid,text,integer,text,text,boolean,text)','EXECUTE') service`)).rows[0]
      assert.deepEqual(access,{anon:false,student:false,issue:false,service:true})
    }finally{await sql.close()}
  })
