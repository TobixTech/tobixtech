/** Release-only: validates the real public client key without signing anyone in. */
const key=process.env.EXPO_PUBLIC_TOBIXFUOYE_KEY;
if (!/^sb_publishable_[A-Za-z0-9_-]{12,200}$/.test(key ?? "")) {
  console.error("Official release requires a Supabase publishable key.");
  process.exit(1);
}
try {
  const res=await fetch("https://hvilzrdcdcgtbxkkbjag.supabase.co/auth/v1/settings",{
    headers:{apikey:key},
    redirect:"error",
    signal:AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    console.error("TobixFuoye rejected the build's public key (HTTP %d).",res.status);
    process.exit(1);
  }
  console.log("TobixFuoye release authentication preflight passed.");
} catch {
  console.error("Could not verify the build's authentication configuration.");
  process.exit(1);
}
