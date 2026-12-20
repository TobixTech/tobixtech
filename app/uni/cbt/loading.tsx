export default function Loading(){
  return <section role="status" className="mx-auto max-w-2xl p-5">
    <p className="text-sm font-semibold">Opening UniBix CBT…</p>
    {[0,1,2,3].map(i=><div key={i} className="mt-4 h-16 rounded-2xl bg-cyan-500/10 motion-safe:animate-pulse"/>)}
  </section>
}
