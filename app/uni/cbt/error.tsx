"use client"
export default function ErrorScreen({reset}:{reset:()=>void}){
  return <section role="alert" className="mx-auto max-w-lg p-6">
    <h1 className="text-lg font-bold">Couldn’t open this CBT</h1>
    <button onClick={reset} className="my-4 rounded-xl bg-cyan-300 px-5 py-3 text-slate-950">Try again</button>
    <a className="block underline" href="/uni#cbt">Back to UniBix CBT</a>
  </section>
}
