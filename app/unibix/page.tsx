import type { Metadata } from "next"
import { apkAvailable, readState } from "@/lib/unibix/release-storage"
export const dynamic="force-dynamic"
export const metadata:Metadata={title:"Download UniBix for Android | TobixFuoye",description:"Get the official UniBix Android app for FUOYE learning and campus services.",alternates:{canonical:"https://tobixfuoye.com.ng/unibix"}}
export default async function UniBixDownload(){
 const result=process.env.UNIBIX_RELEASE_MANAGEMENT==="1"?await readState().catch(()=>null):null
 const release=result?.state&&!result.state.paused?result.state.current:null
 const current=release&&await apkAvailable(release).catch(()=>false)?release:null
 return <main className="mx-auto max-w-3xl px-5 py-12">
  <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-700">Built by TobixFuoye</p>
  <h1 className="mb-4 text-4xl font-bold">UniBix for Android</h1>
  <p className="mb-6 max-w-xl text-base">Practice CBT, save study guides, talk to your campus and browse accommodation in one app.</p>
  <section className="rounded-2xl border p-5">
   {current?<><p className="mb-3 text-sm">Version {current.version} · {(current.size/1024**2).toFixed(1)} MB</p>
    <a className="inline-flex rounded-lg bg-cyan-700 px-4 py-3 font-semibold text-white" href={current.url}>Download Android APK</a>
    <p className="mt-4 text-sm">If UniBix is already installed, install this APK over it. Don’t uninstall first.</p>
    {current.notes&&<p className="mt-3 whitespace-pre-wrap text-sm">{current.notes}</p>}
    <details className="mt-4 text-sm"><summary>Verify this download</summary><p className="mt-2 break-all font-mono">SHA-256: {current.sha256}</p></details>
   </>:<p>There isn’t a public Android download available right now.</p>}
  </section>
  <p className="mt-4 text-sm">Sign in with your campus account. You can choose whether to allow phone notifications.</p>
 </main>
}
