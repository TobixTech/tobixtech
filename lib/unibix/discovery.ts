// Public documents for the app host only. No account or database access.
const base = "https://app.unibix.com.ng"
const guides = new Map([
  ["/ios", {
    title:"iPhone and iPad", os:"iOS, iPadOS", browser:"Safari",
    steps:["Open the UniBix web app in Safari.", "Tap Share, then Add to Home Screen. If needed, choose Edit Actions to find it.", "Turn on Open as Web App if shown and tap Add. Launch UniBix from your Home Screen."]
  }],
  ["/windows", {
    title:"Windows", os:"Windows", browser:"Edge or Chrome",
    steps:["Visit the UniBix web app in Microsoft Edge or Google Chrome on your PC.", "Select the install icon in the address bar. In Edge you can also use the Apps menu. In Chrome look under Cast, save and share.", "Choose Install. Open UniBix from the Start menu or pin it to your taskbar."]
  }],
  ["/mac", {
    title:"Mac", os:"macOS", browser:"Safari or Chrome",
    steps:["Open the UniBix web app in Safari on macOS Sonoma or later.", "Choose File → Add to Dock, then click Add. In Chrome, select the install icon in the address bar instead.", "Launch UniBix from the Dock. If installation is unavailable, keep using the browser tab."]
  }]
])
const links = Array.from(guides, ([path,guide])=>({path,...guide}))
const summary = `# UniBix web app

> The official UniBix website is https://unibix.com.ng/. Open the web application directly at ${base}/ for CBT practice, study guides and progress tracking.

Tobix Tech develops UniBix for Nigerian universities. The first campus hub is [TobixFUOYE](https://tobixfuoye.com.ng/) for Federal University Oye-Ekiti. FUOYE students can use their existing campus account.

## Installation

${links.map(g=>"- ["+g.title+"]("+base+g.path+") — Install the web app using "+g.browser+".").join("\n")}
- [Android APK](https://tobixfuoye.com.ng/unibix) — Official signed Android release when available.
- [All devices](https://unibix.com.ng/download/) — Compare setup instructions.
`
export function appDocument(path:string){
  function send(body:string,type="text/plain"){
    return new Response(body,{headers:{"Content-Type":type+"; charset=utf-8","Cache-Control":"public, max-age=300","X-Content-Type-Options":"nosniff"}})
  }
  if(path==="/robots.txt")return send(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /auth/
Disallow: /uni/
Disallow: /profile
Disallow: /history
Disallow: /payment
Disallow: /booking
Disallow: /plus
Disallow: /downloads
Disallow: /account
Disallow: /settings
Disallow: /notifications

Sitemap: ${base}/sitemap.xml
`)
  if(path==="/sitemap.xml")return send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/",...guides.keys()].map(p=>"<url><loc>"+base+p+"</loc></url>").join("")}</urlset>`,"application/xml")
  if(path==="/llms.txt")return send(summary)
  if(path==="/llms-full.txt")return send(summary+links.map(g=>"\n## "+g.title+"\n\n"+g.steps.join("\n")+"\n").join(""))
  const g=guides.get(path)
  if(!g)return
  const title="Install UniBix on "+g.title+" | Student web app"
  const description="Use "+g.browser+" to install UniBix on "+g.title+" for CBT practice, study guides and progress tracking. Sign in with your TobixFUOYE account."
  const schema={"@context":"https://schema.org","@type":"WebPage",name:title,url:base+path,description,
    about:{"@type":"WebApplication","@id":base+"/#app",name:"UniBix",url:base+"/",operatingSystem:g.os,applicationCategory:"EducationalApplication"}}
  return send(`<!doctype html><html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${description}"><link rel="canonical" href="${base+path}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${base+path}">
<meta property="og:image" content="${base}/uni-assets/icon-512.png"><link rel="icon" href="/uni-assets/icon-192.png">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<link rel="stylesheet" href="/uni-assets/home.css"><style>
main{max-width:690px;margin:auto;padding:clamp(24px,6vw,52px) 22px} header{margin-bottom:40px}ol{list-style:none;counter-reset:step;padding:0;margin:24px 0}li{display:flex;gap:14px;align-items:center;line-height:1.55;padding:18px 0;border-top:1px solid var(--line)}li:before{counter-increment:step;content:counter(step);color:var(--a);background:var(--card);border:1px solid var(--line);border-radius:50%;min-width:38px;text-align:center;line-height:38px;font-weight:700}p{color:var(--muted);line-height:1.6;margin:18px 0}footer{display:flex;flex-wrap:wrap;gap:16px}footer a,p a{color:var(--a);text-decoration:underline;text-underline-offset:4px;padding:12px 0}
</style></head><body><main><header><a href="https://unibix.com.ng/"><img src="/uni-assets/icon-180.png" width="38" height="38" alt="">UniBix</a><a href="/">Open app ↗</a></header>
<div class="eyebrow">Web app · ${g.os}</div><h1>Install UniBix on ${g.title}</h1>
<p>Practise CBT, read study guides and track your progress in ${g.browser}. You can study in a browser tab or install the app for quicker access.</p>
<ol>${g.steps.map(step=>"<li>"+step+"</li>").join("")}</ol><a class="btn" href="/">Open the UniBix web app ↗</a>
<p>At Federal University Oye-Ekiti? Choose Continue with TobixFUOYE and verify your existing email. You may need to sign in again in the installed app.</p>
<footer>${links.filter(item=>item.path!==path).map(item=>'<a href="'+item.path+'">'+item.title+'</a>').join("")}<a href="https://unibix.com.ng/download/">All devices</a></footer></main></body></html>`,"text/html")
}
