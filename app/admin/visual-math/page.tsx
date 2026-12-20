"use client"

import { useRef,useState } from "react"

export default function VisualMathImport() {
  const [questionId,setQuestionId]=useState("")
  const [source,setSource]=useState("Eben MATH 101 / FASC 101 historical booklet")
  const [page,setPage]=useState(2)
  const [alt,setAlt]=useState("")
  const [file,setFile]=useState<File|null>(null)
  const [crop,setCrop]=useState({x:0,y:0,w:100,h:100})
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  const canvas=useRef<HTMLCanvasElement>(null)
  async function prepareImage() {
    if(!file) throw new Error("Select a scanned page first")
    const image=await createImageBitmap(file)
    try {
      const x=Math.floor(image.width*crop.x/100),y=Math.floor(image.height*crop.y/100)
      const w=Math.max(1,Math.floor(image.width*crop.w/100)),h=Math.max(1,Math.floor(image.height*crop.h/100))
      const surface=canvas.current
      if(!surface) throw new Error("Preview not available")
      surface.width=w;surface.height=h
      const context=surface.getContext("2d")
      if(!context) throw new Error("Canvas not available")
      context.clearRect(0,0,w,h)
      context.drawImage(image,x,y,Math.min(w,image.width-x),Math.min(h,image.height-y),0,0,w,h)
      const png=await new Promise<Blob>((resolve,reject)=>surface.toBlob(b=>b?resolve(b):reject(new Error("Cannot create crop")),"image/png"))
      if(png.size<64000)return png
      // Preserve pixel dimensions for small labels. Keep PNG on unsupported browsers.
      const webp=await new Promise<Blob|null>(resolve=>surface.toBlob(resolve,"image/webp",0.96))
      return webp?.type==="image/webp"&&webp.size>=100&&webp.size<png.size?webp:png
    } finally {image.close()}
  }
  async function upload() {
    setBusy(true);setMessage("")
    try {
      const blob=await prepareImage()
      if(blob.size>2*1024*1024) throw new Error("Crop is over 2 MB. Select a smaller area.")
      const form=new FormData()
      form.set("question_id",questionId.trim())
      form.set("source_document",source.trim())
      form.set("source_page",String(page))
      form.set("alt_text",alt.trim())
      form.set("image",new File([blob],blob.type==="image/webp"?"math-crop.webp":"math-crop.png",{type:blob.type}))
      const response=await fetch("/api/admin/practice-visuals",{method:"POST",body:form})
      const result=await response.json()
      if(!response.ok) throw new Error(result.error||"Upload failed")
      setMessage("Saved privately for review. Figure ID: "+result.id)
    }catch(e){setMessage(e instanceof Error?e.message:"Could not upload crop")}
    finally{setBusy(false)}
  }
  const field=(key:"x"|"y"|"w"|"h",label:string)=>(
    <label className="block text-sm">{label}: {crop[key]}%
      <input className="block w-full" type="range" min={0} max={key==="x"?99:key==="y"?99:100}
        value={crop[key]} onChange={e=>setCrop(old=>{
          const next={...old,[key]:Number(e.target.value)}
          if(next.x+next.w>100)next.w=100-next.x
          if(next.y+next.h>100)next.h=100-next.y
          return next
        })}/>
    </label>
  )
  return <main className="mx-auto max-w-3xl p-6 text-slate-900 dark:text-white">
    <h1 className="text-2xl font-bold">Visual mathematics question intake</h1>
    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Crop a diagram, formula or graph from a scanned PDF page image. The original question and answer remain in the existing question bank. Every figure stays private until reviewed.</p>
    <div className="mt-6 grid gap-4">
      <label>Unpublished question UUID<input className="mt-1 block w-full rounded-lg border p-3 text-slate-900" value={questionId} onChange={e=>setQuestionId(e.target.value)}/></label>
      <label>Source document<input className="mt-1 block w-full rounded-lg border p-3 text-slate-900" value={source} onChange={e=>setSource(e.target.value)}/></label>
      <label>PDF page number<input type="number" min={1} className="mt-1 block w-full rounded-lg border p-3 text-slate-900" value={page} onChange={e=>setPage(Number(e.target.value))}/></label>
      <label>Describe the drawing for accessibility<input className="mt-1 block w-full rounded-lg border p-3 text-slate-900" value={alt} onChange={e=>setAlt(e.target.value)} placeholder="e.g. parabola crossing x-axis at -2 and 3"/></label>
      <label>Scanned page image (PNG/JPEG/WebP)<input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block w-full" onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
      {file && <div className="rounded-xl border p-4">
        <p className="mb-3 text-sm">Crop position and dimensions, as percentages of the page</p>
        <div className="grid grid-cols-2 gap-3">{field("x","Left")}{field("y","Top")}{field("w","Width")}{field("h","Height")}</div>
        <button onClick={async()=>{try{await prepareImage();setMessage("Crop preview ready")}catch(e){setMessage(String(e))}}} className="mt-4 rounded-lg border px-4 py-2">Preview crop</button>
      </div>}
      <canvas ref={canvas} className="max-h-96 max-w-full rounded-lg border bg-white object-contain"/>
      <button disabled={!file||!questionId||busy} onClick={upload} className="rounded-xl bg-cyan-600 p-3 font-bold text-white disabled:opacity-50">{busy?"Saving...":"Save figure to review queue"}</button>
      <p role="status" className="text-sm">{message}</p>
    </div>
  </main>
}
