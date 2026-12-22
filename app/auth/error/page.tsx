import {headers} from "next/headers"
import Link from "next/link"

export default async function AuthErrorPage() {
  const app=(await headers()).get("host")==="app.unibix.com.ng"
  return (
    <div className="min-h-screen bg-[#080d17] flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-white text-2xl font-bold mb-2">Authentication Error</h1>
        <p className="text-slate-400 mb-6">Something went wrong during sign in. Please try again.</p>
        <Link
          href={app?"/uni/account":"/auth/login"}
          className="bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold px-6 py-3 rounded-xl transition-colors text-sm"
        >
          Back to Login
        </Link>
      </div>
    </div>
  )
}
