// Node 24+, mocked-only transport; never contacts Firebase.

const assert=require("node:assert/strict");
const {stripTypeScriptTypes}=require("node:module");
const fs=require("node:fs");
const path=require("node:path");
const read=name=>fs.readFileSync(path.join(__dirname,"../lib/unibix",name),"utf8");
const payload=read("ai-reply-push-payload.mjs").replace("export ","");
const fcm=read("fcm.ts").split("\n").filter(l=>!l.startsWith("import ")).join("\n").replaceAll("export ","");
const ex=new Function("createPrivateKey","sign","headers","pushImageUrl",payload+"\n"+stripTypeScriptTypes(fcm)+";return {makeFcmSender}")(null,null,async()=>new Headers(),()=>null);
const now=()=>1700000000000;
const id="12345678-1234-4abc-9234-123456789abc";
const token="d".repeat(64);
const enc=j=>Buffer.from(JSON.stringify(j)).toString("base64url");
const jwt=enc({alg:"RS256",kid:"fake"})+"."+enc({iss:"https://oidc.vercel.com/tobixtech-s-projects",aud:"https://vercel.com/tobixtech-s-projects",sub:"owner:tobixtech-s-projects:project:v0-tobix-tech-website:environment:production",exp:1700003600})+".mocksig";
process.env.VERCEL="1";process.env.VERCEL_ENV="production";
process.env.UNIBIX_FCM_WIF_PROVIDER="projects/1234567890/locations/global/workloadIdentityPools/unibix-vercel/providers/vercel-production";
let calls=[], refused=false;
const transport=async(url,opts)=>{
 if(url.startsWith("https://sts.")){calls.push("sts");return refused?new Response(null,{status:403}):Response.json({access_token:"mock_federation_token_01234567890",token_type:"Bearer"})}
 if(url.startsWith("https://iamcredentials.")){calls.push("iam");return Response.json({accessToken:"mock_firebase_token_01234567890",expireTime:new Date(now()+900000).toISOString()})}
 calls.push(JSON.parse(opts.body));return Response.json({name:"mock"})
};
(async()=>{
 const sender=ex.makeFcmSender(transport,now,async()=>jwt);
 assert.equal(await sender.sendAiReply(async()=>{assert.deepEqual(calls,["sts","iam"]);return null},true),null);
 assert.equal(calls.length,2);
 assert.deepEqual(await sender.sendAiReply(async()=>({requestId:id,device:token}),true),{status:"accepted"});
 assert.deepEqual(calls[2].message.data,{route:"tobix-ai",requestId:id});
 assert.equal(calls[2].validate_only,true);assert.equal(calls[2].message.android.ttl,"90s");
 assert.equal(calls[2].message.android.notification.channel_id,"unibix-tobix-ai-replies");
 assert.deepEqual(await sender(token,{title:"Notice",body:"Ordinary",route:"cbt"},true),{status:"accepted"});
 assert.deepEqual(calls[3].message.data,{route:"cbt"});assert.equal(calls[3].message.android.ttl,"86400s");
 refused=true;
 assert.deepEqual(await ex.makeFcmSender(transport,now,async()=>jwt).sendAiReply(async()=>{throw Error("should not claim")},true),{status:"misconfigured"});
 console.log("11 dry mocked sender assertions passed");
})().catch(e=>{console.error(e);process.exitCode=1});
