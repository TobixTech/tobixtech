import type { Metadata } from "next"

// This route also receives redirects when someone cancels or closes checkout.
// Never read or reflect the reference/URL parameters as payment proof.
export const metadata: Metadata = {
  title: "Return from checkout • TobixFuoye",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default function CheckoutReturnPage() {
  return <main className="min-h-svh bg-slate-950 px-6 py-16 text-slate-50 sm:py-24">
    <section className="mx-auto max-w-lg rounded-3xl border border-cyan-900 bg-slate-900 p-7">
      <p className="text-sm font-semibold text-cyan-300">TOBIXFUOYE · ACCOMMODATION</p>
      <h1 className="mt-3 text-3xl font-bold">Return from checkout</h1>
      <p className="mt-3 leading-relaxed text-slate-300">
        This page does not confirm payment. Close checkout, then go back to your booking and refresh its payment status.
      </p>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        If money left your account, wait for verification before paying again.
      </p>
    </section>
  </main>
}
