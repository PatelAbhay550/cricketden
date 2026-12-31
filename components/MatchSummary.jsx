"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {matchSummary,summaryHeight,drawMatchSummary,SUMMARY_WIDTH} from "@/lib/match-summary.mjs";
const SCALE=2;
export default function MatchSummary({match}){
 const model=useMemo(()=>matchSummary(match),[match]);
 const canvas=useRef(null),[ready,setReady]=useState(false),[error,setError]=useState(""),[downloading,setDownloading]=useState(false);
 const height=summaryHeight(model);
 useEffect(()=>{
  const el=canvas.current,ctx=el?.getContext("2d");setReady(false);setError("");
  if(!ctx){setError("The match graphic could not be rendered on this device.");return;}
  try{el.width=SUMMARY_WIDTH*SCALE;el.height=height*SCALE;ctx.setTransform(SCALE,0,0,SCALE,0,0);drawMatchSummary(ctx,model);setReady(true);}catch{setError("The match graphic could not be rendered.");}
 },[model,height]);
 function download(){
  if(!canvas.current||!ready||downloading)return;
  setDownloading(true);setError("");
  try{canvas.current.toBlob(blob=>{
   if(!blob){setError("PNG export failed. Please try again.");setDownloading(false);return;}
   const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=model.filename;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),3000);setDownloading(false);
  },"image/png");}catch{setError("PNG export failed.");setDownloading(false);}
 }
 return <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl p-3 sm:p-5 space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">Match summary</h2><button type="button" onClick={download} disabled={!ready||downloading} className="inline-flex items-center gap-2 rounded-md bg-primary text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50">{downloading?"Exporting…":"Download as PNG"}</button></div>
  <div className="overflow-hidden rounded-md bg-[#0c1720]"><canvas ref={canvas} width={SUMMARY_WIDTH*SCALE} height={height*SCALE} className="block w-full h-auto" role="img" aria-label={model.innings.map(i=>i.teamName+" "+i.score).join("; ")+". "+model.result}/></div>
  {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
  <details className="text-sm"><summary className="cursor-pointer text-neutral-500">Read match summary</summary><div className="space-y-3 mt-3">{model.innings.map((i,index)=><div key={index} className="border-b dark:border-neutral-700 pb-3"><h3 className="font-semibold">{i.teamName} {i.score} · {i.label}</h3><div className="grid sm:grid-cols-2 gap-3 mt-2"><div><p className="text-xs text-neutral-500">Batting (runs, balls)</p>{i.batters.map((b,j)=><p key={j}>{b.name} — {b.runs} ({b.balls})</p>)}</div><div><p className="text-xs text-neutral-500">Bowling (wickets–runs)</p>{i.bowlers.map((b,j)=><p key={j}>{b.name} — {b.figures}</p>)}</div></div></div>)}<p className="font-medium">{model.result}</p></div></details>
 </section>;
}
