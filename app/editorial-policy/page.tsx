import type { Metadata } from "next"
import Link from "next/link"
export const metadata: Metadata = { title: "Editorial policy | TobixFuoye", description: "How TobixFuoye guides should be sourced, corrected and distinguished from advertising." }
export default function Page() {
  return <main className="mx-auto max-w-3xl px-5 pb-20 pt-28">
    <h1 className="text-3xl font-bold mb-5">Editorial policy</h1>
    <div className="space-y-6 text-base leading-relaxed"><p>Our student guides are independent educational resources. We aim to distinguish official information, practical student advice, community contributions and paid promotions.</p><section className="space-y-3"><h2 className="text-xl font-semibold">Sources and accuracy</h2><p>For admission requirements, academic calendars, fees and official procedures, readers should consult the university or JAMB directly. Editorial guides should link to relevant official sources when available and avoid presenting estimates as confirmed facts. Practice materials should not be represented as leaked or guaranteed exam questions.</p></section><section className="space-y-3"><h2 className="text-xl font-semibold">Corrections and advertising</h2><p>Send the page URL, disputed statement and supporting evidence through our contact page. Sponsored placements should be distinguishable from editorial recommendations. Advertising does not establish that a product, property or service is verified.</p></section></div>
    <nav className="mt-10 flex flex-wrap gap-4 text-sm"><Link href="/guides">Student guides</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/disclaimer">Disclaimer</Link><Link href="/editorial-policy">Editorial policy</Link></nav>
  </main>
}
