"use client"
import { useMemo } from "react"

type Point={x:number;y:number}
type GraphSpec={
  xMin:number;xMax:number;yMin:number;yMax:number;
  curves?:Array<{label?:string;coefficients:number[];color?:string}>
  points?:Array<Point&{label?:string}>
  segments?:Array<{from:Point;to:Point;label?:string}>
}
const finite=(n:number)=>Number.isFinite(n)
export function MathGraph({spec}:{spec:GraphSpec}){
  const {xMin,xMax,yMin,yMax}=spec
  const valid=[xMin,xMax,yMin,yMax].every(finite)&&xMax>xMin&&yMax>yMin
  const mapX=(x:number)=>40+(x-xMin)/(xMax-xMin)*520
  const mapY=(y:number)=>320-(y-yMin)/(yMax-yMin)*280
  const curves=useMemo(()=>{
    if(!valid)return []
    return (spec.curves??[]).slice(0,8).map(curve=>{
      if(curve.coefficients.length>8||!curve.coefficients.every(finite))return ""
      const segments:string[]=[]
      for(let i=0;i<=260;i++){
        const x=xMin+(xMax-xMin)*i/260
        const y=curve.coefficients.reduceRight((sum,coefficient)=>sum*x+coefficient,0)
        if(!finite(y)||y<yMin||y>yMax){segments.push("");continue}
        segments.push(`${segments.length===0||segments[segments.length-1]===""?"M":"L"} ${mapX(x).toFixed(2)} ${mapY(y).toFixed(2)}`)
      }
      return segments.join(" ")
    })
  },[spec,xMin,xMax,yMin,yMax,valid])
  if(!valid)return <p>Invalid graph bounds</p>
  return <svg viewBox="0 0 600 360" role="img" aria-label="Mathematical coordinate graph" className="w-full max-w-2xl rounded-lg bg-white">
    <rect x="40" y="40" width="520" height="280" fill="#fff" stroke="#cbd5e1"/>
    {Array.from({length:11},(_,i)=>{
      const x=40+i*52,y=40+i*28
      return <g key={i} stroke="#e2e8f0" strokeWidth="1"><line x1={x} y1="40" x2={x} y2="320"/><line x1="40" y1={y} x2="560" y2={y}/></g>
    })}
    {xMin<=0&&xMax>=0&&<line x1={mapX(0)} y1="40" x2={mapX(0)} y2="320" stroke="#334155" strokeWidth="2"/>}
    {yMin<=0&&yMax>=0&&<line x1="40" y1={mapY(0)} x2="560" y2={mapY(0)} stroke="#334155" strokeWidth="2"/>}
    {curves.map((d,i)=><path key={i} d={d} fill="none" stroke={["#0891b2","#ea580c","#7c3aed"][i%3]} strokeWidth="2.5"/>)}
    {(spec.segments??[]).filter(s=>[s.from.x,s.from.y,s.to.x,s.to.y].every(finite)).map((s,i)=><line key={i} x1={mapX(s.from.x)} y1={mapY(s.from.y)} x2={mapX(s.to.x)} y2={mapY(s.to.y)} stroke="#0f766e" strokeWidth="2"/>)}
    {(spec.points??[]).filter(p=>finite(p.x)&&finite(p.y)).map((p,i)=><g key={i}><circle cx={mapX(p.x)} cy={mapY(p.y)} r="4" fill="#dc2626"/><text x={mapX(p.x)+7} y={mapY(p.y)-8} fontSize="12" fill="#0f172a">{p.label?.slice(0,30)??""}</text></g>)}
    <text x="570" y={Math.min(345,Math.max(20,mapY(0)))} fill="#0f172a" fontSize="12">x</text>
    <text x={Math.max(15,Math.min(570,mapX(0)))} y="25" fill="#0f172a" fontSize="12">y</text>
  </svg>
}
