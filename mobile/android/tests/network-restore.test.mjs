import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(specifier,context,next){
  try{return next(specifier,context)}catch(e){
    if(specifier.startsWith(".")&&!/\.[a-z]+$/i.test(specifier))return next(specifier+".ts",context)
    throw e
  }
}});
const {SchoolGateway,RestoreRequestError}=await import("../src/official/gateway.ts");
const AUTH="https://hvilzrdcdcgtbxkkbjag.supabase.co/auth/v1/token?grant_type=refresh_token";
const API="https://tobixfuoye.com.ng/api/unibix/v1";
const key="sb_publishable_mock_key_only";
const user={campus:"fuoye",email:"test@example.test",displayName:"Test Student"};
const session={access_token:"mockaccess-token-for-one-account",refresh_token:"rotated-token",expires_in:600};
const response=(data,status=200)=>Response.json(data,{status});
function vault(initial="existing-refresh"){let saved=initial;return {read:async()=>saved,write:async v=>{saved=v},clear:async()=>{saved=null}};}
function requestHarness(auth,profile,store=vault()){let refresh=0,profiles=0; const urls=[];
const gateway=new SchoolGateway(key,async(url,opts)=>{urls.push(url);if(url===AUTH){refresh++;assert.equal(JSON.parse(opts.body).refresh_token,await store.read());return auth(refresh,opts);}
assert.equal(url,API);assert.equal(JSON.parse(opts.body).action,"profile");assert.equal(opts.headers.Authorization,"Bearer "+session.access_token);profiles++;return profile(profiles,opts)},Date.now,store);
return {gateway,store,counts:()=>({refresh,profiles}),urls};}
test("slow/unreliable LTE refresh succeeds after one transient transport retry",async()=>{const t=requestHarness(n=>{if(n===1)throw new TypeError("Network request failed");return response(session)},()=>response(user));assert.deepEqual(await t.gateway.restore(),user);assert.equal(await t.store.read(),"rotated-token");assert.deepEqual(t.counts(),{refresh:2,profiles:1})});
test("temporary campus server failure retries profile without rotating token twice",async()=>{const t=requestHarness(()=>response(session),n=>n===1?response({},503):response(user));assert.deepEqual(await t.gateway.restore(),user);assert.deepEqual(t.counts(),{refresh:1,profiles:2});assert.equal(await t.store.read(),"rotated-token")});
test("carrier or CDN access denial does not clear rotated credentials or authenticate locally",async()=>{const t=requestHarness(()=>response(session),()=>response({},403));await assert.rejects(t.gateway.restore(),e=>e instanceof RestoreRequestError&&e.phase==="campus");assert.equal(await t.store.read(),"rotated-token");assert.deepEqual(t.counts(),{refresh:1,profiles:1});await assert.rejects(t.gateway.profile(),/Sign-in required/)});
test("generic auth 403 is not proof of revoked session",async()=>{const t=requestHarness(()=>new Response("<html>Blocked</html>",{status:403}),()=>response(user));await assert.rejects(t.gateway.restore(),e=>e instanceof RestoreRequestError&&e.phase==="auth");assert.equal(await t.store.read(),"existing-refresh");assert.deepEqual(t.counts(),{refresh:1,profiles:0})});
test("specific Supabase refresh expiration clears only the invalid saved token",async()=>{const t=requestHarness(()=>response({error_code:"refresh_token_not_found"},400),()=>response(user));assert.equal(await t.gateway.restore(),null);assert.equal(await t.store.read(),null);assert.deepEqual(t.counts(),{refresh:1,profiles:0})});
test("auth rate limiting does not automatically retry or erase token",async()=>{const t=requestHarness(()=>response({},429),()=>response(user));await assert.rejects(t.gateway.restore(),RestoreRequestError);assert.equal(await t.store.read(),"existing-refresh");assert.deepEqual(t.counts(),{refresh:1,profiles:0})});
test("concurrent restore and background requests share one refresh and profile",async()=>{let release;const gate=new Promise(r=>{release=r});const t=requestHarness(async()=>{await gate;return response(session)},()=>response(user));const a=t.gateway.restore(),b=t.gateway.backgroundProfile(),c=t.gateway.restore();release();assert.deepEqual(await Promise.all([a,b,c]),[user,user,user]);assert.deepEqual(t.counts(),{refresh:1,profiles:1})});
test("persistent transport failure keeps vault, permits a later successful reconnection",async()=>{let recovered=false;const t=requestHarness(()=>{if(!recovered)throw new TypeError("Network request failed");return response(session)},()=>response(user));await assert.rejects(t.gateway.restore(),RestoreRequestError);assert.equal(await t.store.read(),"existing-refresh");recovered=true;assert.deepEqual(await t.gateway.restore(),user);assert.deepEqual(t.counts(),{refresh:3,profiles:1})});
test("unexpected redirect fails closed, does not retry or erase saved credential",async()=>{const t=requestHarness(()=>Object.defineProperty(response(session),"url",{value:"https://example.test"}),()=>response(user));await assert.rejects(t.gateway.restore(),RestoreRequestError);assert.equal(await t.store.read(),"existing-refresh");assert.deepEqual(t.counts(),{refresh:1,profiles:0})});
test("session generation change cancels retry without reviving signed-out student",async()=>{const t=requestHarness(()=>{throw new TypeError("Network request failed")},()=>response(user));const pending=t.gateway.restore();await new Promise(r=>setTimeout(r,30));await t.gateway.signOut();assert.equal(await pending,null);assert.equal(await t.store.read(),null);assert.deepEqual(t.counts(),{refresh:1,profiles:0})});
