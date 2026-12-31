"use client";
import {useState,useMemo,useRef,useEffect} from "react";
import {LENGTHS,LINES,deliveryGrid,aggregateGrid,parseHeatmapImport} from "@/lib/bowling-heatmap.mjs";

import {W,H,OUTCOMES,drawPitch,hitPitch} from "@/lib/pitch-scene.mjs";

const selectClass="block w-full mt-1 p-2 border rounded bg-transparent dark:bg-neutral-900 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100";
export function HeatmapGrid({data,aggregate=false}){
 const [metric,setMetric]=useState("balls"),[markers,setMarkers]=useState(true),[selected,setSelected]=useState(null);
 const canvas=useRef(null),hits=useRef([]);
 const available=data.mapped>0||Boolean(data.markers?.length);
 const measured=data.markers?.filter(m=>m.position).length??0,categorical=(data.markers?.length??0)-measured;
 const showMarkers=markers&&!aggregate&&metric==="balls";
 const columns=aggregate?["Off 1","Off 2","Middle 3","Leg 4","Leg 5"]:LINES;
 useEffect(()=>{setSelected(null)},[data,aggregate]);
 useEffect(()=>{
  const el=canvas.current;if(!el)return;
  const draw=()=>{const dpr=Math.min(2,window.devicePixelRatio||1);el.width=W*dpr;el.height=H*dpr;const ctx=el.getContext("2d");if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);hits.current=drawPitch(ctx,{data,metric,markers:showMarkers,selected,aggregate});};
  draw();window.addEventListener("resize",draw);return()=>window.removeEventListener("resize",draw);
 },[data,metric,showMarkers,selected,aggregate,available]);
 function choose(event){const rect=event.currentTarget.getBoundingClientRect();const x=(event.clientX-rect.left)*W/rect.width,y=(event.clientY-rect.top)*H/rect.height;setSelected(hitPitch(hits.current,x,y)||null);}
 const activeCell=selected?.cell,activeMarker=selected?.marker;
 return <div className="space-y-3">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div><div className="font-semibold text-sm">{aggregate?data.mapped+" deliveries in source grid":data.mapped+" of "+data.total+" deliveries classified"}</div><p className="text-xs text-neutral-500 mt-1">{aggregate?"Aggregated line and length":measured+" measured · "+categorical+" zone-only markers"}</p></div>
   <div className="flex items-end gap-3"><label className="text-xs text-neutral-500">Density<select className={selectClass} value={metric} onChange={e=>{setMetric(e.target.value);setSelected(null)}}><option value="balls">Deliveries</option><option value="runs">Recorded runs</option><option value="wickets">Dismissals</option></select></label>{!aggregate&&metric==="balls"&&<label className="flex items-center gap-1.5 text-xs pb-2"><input type="checkbox" checked={markers} onChange={e=>{setMarkers(e.target.checked);setSelected(null)}}/>Ball markers</label>}</div>
  </div>
  {!available?<p className="text-sm text-neutral-500 p-4 border rounded dark:border-neutral-700">No usable line-and-length or measured pitching data available.</p>:<>
   <div className="overflow-x-auto rounded-xl bg-[#304c31] ring-1 ring-black/10">
    <div className="min-w-[500px]">
     <canvas ref={canvas} width={W} height={H} onClick={choose} className="block w-full h-auto cursor-crosshair" aria-label="Perspective cricket pitch with line-and-length density zones and available delivery markers" role="img"/>
     <div className="px-3 py-3 text-white bg-[#162720] flex flex-wrap items-center justify-between gap-3 text-[11px]">
      <div className="flex items-center gap-2"><span className="text-white/70">Low</span><span className="inline-block w-20 h-2 rounded-sm bg-gradient-to-r from-[#88aba0] to-[#00666b]"/><span className="text-white/70">High</span></div>
      {showMarkers&&<div className="flex flex-wrap gap-x-3 gap-y-1">{Object.values(OUTCOMES).map(o=><span key={o.label} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full border border-white/30" style={{background:o.color}}/>{o.label}</span>)}</div>}
     </div>
    </div>
   </div>
   <div className="min-h-[56px] rounded-lg bg-neutral-50 dark:bg-neutral-800 p-3 text-xs" aria-live="polite">
    {selected?<><div className="font-semibold">{activeMarker?("Ball "+activeMarker.ball+(activeMarker.bowler?" · "+activeMarker.bowler:"")+" · "+(OUTCOMES[activeMarker.outcome]?.label||"Unknown")):[LENGTHS[selected.length],columns[selected.line]].filter(Boolean).join(" · ")}</div><div className="mt-1 text-neutral-500">{activeMarker?(activeMarker.position?"Measured coordinate: "+activeMarker.position.x.toFixed(3)+", "+activeMarker.position.y.toFixed(3)+" (normalized)":"Categorical marker · "+LENGTHS[activeMarker.length]+", "+columns[activeMarker.line]):activeCell?activeCell.balls+" deliveries · "+activeCell.runs+" recorded runs · "+activeCell.wickets+" dismissals":""}</div></>:<><div className="font-medium">Select a zone or ball</div><p className="text-neutral-500 mt-1">Inspect the delivery details or source grid totals.</p></>}
   </div>
  </>}
  <p className="text-xs text-neutral-500">{aggregate?"Source grid intensity represents delivery counts, runs or dismissals. Individual ball positions are unavailable.": "Zone-only balls are arranged within their recorded category for visibility, not measured bounce positions. Measured markers require explicitly oriented coordinates."} Full toss is a separate non-bounce band. {metric==="runs"?"Totals use recorded runs only.":metric==="wickets"?"Dismissals may include non-bowler wickets.":""}</p>
  {data.mapped>0&&<details className="text-xs"><summary className="cursor-pointer text-neutral-500">View numerical breakdown</summary><div className="overflow-auto mt-2"><table className="w-full min-w-[400px] text-left"><thead><tr><th scope="col" className="p-2">Length</th>{columns.map(c=><th key={c} scope="col" className="p-2 text-right">{c}</th>)}</tr></thead><tbody>{LENGTHS.map((l,i)=><tr key={l} className="border-t dark:border-neutral-700"><th scope="row" className="p-2 font-medium">{l}</th>{data.cells[i].map((c,j)=><td key={j} className="p-2 text-right tabular-nums">{metric==="runs"&&c.balls&&!c.knownRuns?"—":c[metric]}</td>)}</tr>)}</tbody></table></div></details>}
 </div>;
}
export default function BowlingHeatmap({balls=[]}){
 const data=useMemo(()=>deliveryGrid(balls),[balls]);
 return <section className="border rounded-lg p-3 sm:p-4 dark:border-neutral-700 space-y-3"><h3 className="font-semibold">Bowling heatmap</h3><HeatmapGrid data={data}/></section>;
}
export function BowlingHeatmapImport(){
 const [dataset,setDataset]=useState(null),[error,setError]=useState(""),[source,setSource]=useState(""),[bowler,setBowler]=useState(""),[batter,setBatter]=useState(""),[hand,setHand]=useState("both");
 const mode=source==="grid"&&dataset?.aggregate.length?"grid":"balls";
 const names=mode==="grid"?dataset?.aggregate.map(p=>p.name):[...new Set((dataset?.balls??[]).map(b=>b.Bowler_Name))];
 const filtered=(dataset?.balls??[]).filter(b=>(!bowler||b.Bowler_Name===bowler)&&(!batter||b.Batsman_Name===batter));
 const gridEntries=(dataset?.aggregate??[]).filter(p=>!bowler||p.name===bowler).flatMap(p=>[...(hand==="right"?[]:p.left),...(hand==="left"?[]:p.right)]);
 const data=mode==="grid"?aggregateGrid(gridEntries):deliveryGrid(filtered);
 async function readFile(event){
  const file=event.target.files?.[0];if(!file)return;
  setError("");setDataset(null);setBowler("");setBatter("");setHand("both");setSource("");
  try{if(file.size>20*1024*1024)throw new Error("File exceeds the 20 MB limit.");
   const parsed=parseHeatmapImport(JSON.parse(await file.text()));setDataset(parsed);setSource(parsed.aggregate.length?"grid":"balls");
  }catch(e){setError(e.message||"Unable to read JSON.");}
  event.target.value="";
 }
 return <section className="space-y-4">
  <div className="border rounded-xl p-4 dark:border-neutral-700"><label className="block text-sm font-medium">Import authorized match JSON<input className="block mt-2 max-w-full text-sm" type="file" accept=".json,application/json" onChange={readFile}/></label><p className="text-xs text-neutral-500 mt-2">Supports delivery arrays or Cricinfo match JSON containing pitchLine/pitchLength or bowling grid data. For measured markers, use pitchCoordinates with x, y and system: pitch-normalized (0–1, off to leg and striker to bowler) or meters-striker-to-bowler (x from centre, positive to leg; y from striker). Files are processed locally in your browser and are not uploaded. Import only data you have permission to use.</p>{error&&<p role="alert" className="text-sm text-red-600 mt-2">{error}</p>}</div>
  {dataset&&<div className="border rounded-xl p-4 space-y-4 dark:border-neutral-700">
   <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><label className="text-xs text-neutral-500">Data view<select className={selectClass} value={mode} onChange={e=>{setSource(e.target.value);setBowler("");setBatter("");setHand("both")}}>{dataset.aggregate.length>0&&<option value="grid">Source bowling grids</option>}{dataset.balls.length>0&&<option value="balls">Individual deliveries</option>}</select></label>
   <label className="text-xs text-neutral-500">Bowler<select className={selectClass} value={bowler} onChange={e=>setBowler(e.target.value)}><option value="">All available</option>{names.map(n=><option key={n}>{n}</option>)}</select></label>
   {mode==="grid"?<label className="text-xs text-neutral-500">Batter handedness<select className={selectClass} value={hand} onChange={e=>setHand(e.target.value)}><option value="both">Both</option><option value="right">Right-handed</option><option value="left">Left-handed</option></select></label>:<label className="text-xs text-neutral-500">Batter<select className={selectClass} value={batter} onChange={e=>setBatter(e.target.value)}><option value="">All available</option>{[...new Set(dataset.balls.map(b=>b.Batsman_Name))].map(n=><option key={n}>{n}</option>)}</select></label>}</div>
   <HeatmapGrid data={data} aggregate={mode==="grid"}/><p className="text-xs text-neutral-500">Imported data only; coverage may be a partial innings or featured bowlers. Source grids and individual deliveries are kept separate to avoid double-counting.</p>
  </div>}
 </section>;
}

