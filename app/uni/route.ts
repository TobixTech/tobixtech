export const dynamic="force-static"
export function GET(){
 return new Response(`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>UniBix • Your study space</title>
<meta name="theme-color" content="#071722"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="UniBix">
<link rel="apple-touch-icon" href="/uni-assets/icon-180.png">
<link rel="icon" href="/uni-assets/icon-192.png"><link rel="manifest" href="/uni-assets/app.webmanifest">
<link rel="stylesheet" href="/uni-assets/home.css"><script defer src="/uni-assets/home.js"></script>
</head><body><div id="frame"><header><a href="#home"><img src="/uni-assets/icon-180.png" width="38" height="38" alt=""> UniBix</a><button id="install">Get the app</button><a href="#me" aria-label="My profile" id="avatar">Me</a></header>
<div role="status" id="status"></div><main id="main"><p>Opening your study space…</p></main>
<nav aria-label="Study tools"></nav>
<dialog id="sheet" aria-labelledby="sheet-title"></dialog><div role="status" id="toast"></div>
</div></body></html>`,{headers:{"Content-Type":"text/html; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"no-cache"}})
}
