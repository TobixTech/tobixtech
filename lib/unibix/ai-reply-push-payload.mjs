export function aiReplyPushPayload(device, requestId, validateOnly = false, preview = false) {
  if (typeof device !== "string" || !/^[A-Za-z0-9_:-]{40,512}$/.test(device)
      || typeof requestId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId)) return null
  if (preview === true) return {validate_only:validateOnly===true,message:{token:device,data:{protocol:"2",route:"tobix-ai",requestId},android:{ttl:"90s",priority:"HIGH"}}}
  return {
    validate_only: validateOnly === true,
    message: {
      token:device,
      notification:{title:"TobixAI",body:"Your reply is ready."},
      data:{route:"tobix-ai",requestId},
      android:{ttl:"90s",priority:"HIGH",notification:{channel_id:"unibix-tobix-ai-replies",tag:"tobix-ai-"+requestId}}
    }
  }
}
