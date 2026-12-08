// Isolated recovery Worker only. Do not use this as the production entry point.
import { timingSafeEqual } from "node:crypto";
import worker from "./.open-next/worker.js";
export * from "./.open-next/worker.js";

const encoder = new TextEncoder();
const hash = (s) => crypto.subtle.digest("SHA-256", encoder.encode(s));

export default {
  async fetch(request, env, ctx) {
    const secret = env.TOBIX_PREVIEW_PASSWORD;
    const auth = request.headers.get("Authorization") ?? "";
    const header = request.headers.get("X-Tobix-Preview-Key");
    const basic = auth.startsWith("Basic ");
    if (typeof secret !== "string" || secret.length < 32) {
      return new Response("Preview access is not configured", {
        status: 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
      });
    }
    const presented = header ?? auth;
    const expected = header === null ? "Basic " + btoa("preview:" + secret) : secret;
    if (!timingSafeEqual(new Uint8Array(await hash(presented)), new Uint8Array(await hash(expected)))) {
      return new Response("Private TobixFuoye preview", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="TobixFuoye preview"', "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
      });
    }
    const headers = new Headers(request.headers);
    headers.delete("X-Tobix-Preview-Key");
    if (basic) headers.delete("Authorization");
    const response = await worker.fetch(new Request(request, { headers }), env, ctx);
    const guarded = new Response(response.body, response);
    guarded.headers.set("Cache-Control", "private, no-store");
    guarded.headers.set("X-Robots-Tag", "noindex, nofollow");
    return guarded;
  }
};
