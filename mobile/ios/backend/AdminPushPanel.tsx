"use client"

import { useState, type FormEvent } from "react"

type Preview = { id: string; eligibleCount: number; title: string; body: string; route: string }

export function AdminPushPanel() {
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [route, setRoute] = useState("home")
  const [preview, setPreview] = useState<Preview | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  async function call(data: object) {
    const response = await fetch("/api/admin/mobile/push", {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(data),
    })
    if (!response.ok) throw new Error("Could not perform action")
    return await response.json()
  }
  async function doPreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true); setMessage(""); setConfirmed(false); setPreview(null)
    try {
      const result = await call({action:"preview",title,body,route})
      setPreview({id:result.id,eligibleCount:result.eligibleCount,title,body,route})
    } catch { setMessage("Could not preview the audience.") }
    finally { setBusy(false) }
  }
  async function launch() {
    if (!preview || !confirmed || busy || preview.eligibleCount === 0) return
    setBusy(true); setMessage("")
    try {
      const result = await call({action:"launch",confirm:true,previewId:preview.id,eligibleCount:preview.eligibleCount})
      setMessage(`Queued for ${result.count} devices. Delivery is not yet confirmed.`)
      setPreview(null); setConfirmed(false)
    } catch { setMessage("Not queued. Preview the audience again or check whether sending is enabled.") }
    finally { setBusy(false) }
  }
  return <section aria-label="Android push announcements">
    <h2>Phone announcements</h2>
    <p>Audience: recently active Android installs enrolled for general announcements.</p>
    <form onSubmit={doPreview}>
      <fieldset disabled={busy}>
        <label>Title<input required maxLength={70} value={title} onChange={e => {setTitle(e.target.value);setPreview(null)}}/></label>
        <label>Message<textarea required maxLength={180} value={body} onChange={e => {setBody(e.target.value);setPreview(null)}}/></label>
        <label>Open on tap<select value={route} onChange={e => {setRoute(e.target.value);setPreview(null)}}>
          <option value="home">Home</option><option value="guide">ACC105 guide</option>
          <option value="cbt">Practice</option><option value="settings">Settings</option>
        </select></label>
        <button type="submit">Preview eligible audience</button>
      </fieldset>
    </form>
    {preview && <section aria-label="Launch review">
      <p><strong>{preview.eligibleCount} eligible installations</strong></p>
      <p>{preview.title}<br/>{preview.body}</p>
      <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} disabled={busy || preview.eligibleCount === 0}/> I confirm this general phone announcement.</label>
      <button onClick={launch} disabled={busy || !confirmed || preview.eligibleCount === 0}>Queue announcement</button>
    </section>}
    <p role="status">{message}</p>
  </section>
}
