"use client";
import {useState,useMemo} from "react";
import {LENGTHS,LINES,deliveryGrid,aggregateGrid,parseHeatmapImport} from "@/lib/bowling-heatmap.mjs";

const selectClass="block w-full mt-1 p-2 border rounded bg-transparent dark:bg-neutral-900 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100";
export function HeatmapGrid({data,aggregate=false}){
 const [metric,setMetric]=useState("balls");
 const values=data.cells.flat().map(c=>c[metric]);const max=Math.max(1,...values);
 const columns=aggregate?["Off 1","Off 2","Middle 3","Leg 4","Leg 5"]:LINES;
 return <div className="space-y-3">
  <div className="flex flex-wrap items-center gap-3 justify-between">
   <div className="text-sm font-medium">{data.mapped} {aggregate?"deliveries in source grid":"of "+data.total+" deliveries mapped"}</div>
   <label className="text-xs text-neutral-500">Metric<select className={selectClass} value={metric} onChange={e=>setMetric(e.target.value)}><option value="balls">Deliveries</option><option value="runs">Recorded runs</option><option value="wickets">Dismissals</option></select></label>
  </div>
  {!data.mapped?<p className="text-sm text-neutral-500 p-4 border rounded dark:border-neutral-700">No usable line-and-length data available. Missing locations are not estimated.</p>:
  <div className="overflow-x-auto"><table className="w-full min-w-[360px] table-fixed text-[11px] border-separate border-spacing-1"><thead><tr><th scope="col" className="w-[92px] text-left font-normal text-neutral-500">Length / line</th>{columns.map(c=><th scope="col" key={c} className="text-center break-words font-medium">{c}</th>)}</tr></thead><tbody>{LENGTHS.map((length,i)=><tr key={length}><th scope="row" className="text-left font-medium">{length}</th>{data.cells[i].map((c,j)=>{
   const v=c[metric],unknown=metric==="runs"&&c.knownRuns<c.balls,shade=v?Math.round(15+80*v/max):0;
   return <td key={j} className={"h-11 rounded text-center font-bold tabular-nums "+(!v?"bg-neutral-100 dark:bg-neutral-800 text-neutral-500":"")} style={v?{backgroundColor:"rgba(8,117,131,"+(shade/100)+")",color:shade>=55?"#fff":"inherit"}:undefined} title={length+" · "+columns[j]+": "+c.balls+" deliveries, "+c.runs+" recorded runs, "+c.wickets+" dismissals"+(unknown?" (some runs unknown)":"")}>{unknown&&!c.knownRuns?"—":v}{unknown&&c.knownRuns>0?"*":""}</td>
  })}</tr>)}</tbody></table></div>}
  <div className="flex flex-wrap justify-between gap-2 text-xs text-neutral-500"><span>{aggregate?"Source grid indices; off/leg relative to batter.":data.structured+" structured · "+(data.mapped-data.structured)+" commentary-derived"}</span><span>Low <span className="inline-block w-16 h-2 rounded bg-gradient-to-r from-teal-100 to-teal-800"/> High</span></div>
  <p className="text-xs text-neutral-500">Categorical line and length, not exact ball-tracking coordinates. {metric==="runs"?"* Some runs are missing; — means no recorded runs.":metric==="wickets"?"Dismissals may include non-bowler wickets.":""}</p>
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
  <div className="border rounded-xl p-4 dark:border-neutral-700"><label className="block text-sm font-medium">Import authorized match JSON<input className="block mt-2 max-w-full text-sm" type="file" accept=".json,application/json" onChange={readFile}/></label><p className="text-xs text-neutral-500 mt-2">Supports delivery arrays or Cricinfo match JSON containing pitchLine/pitchLength or bowling grid data. Files are processed locally in your browser and are not uploaded. Import only data you have permission to use.</p>{error&&<p role="alert" className="text-sm text-red-600 mt-2">{error}</p>}</div>
  {dataset&&<div className="border rounded-xl p-4 space-y-4 dark:border-neutral-700">
   <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><label className="text-xs text-neutral-500">Data view<select className={selectClass} value={mode} onChange={e=>{setSource(e.target.value);setBowler("");setBatter("");setHand("both")}}>{dataset.aggregate.length>0&&<option value="grid">Source bowling grids</option>}{dataset.balls.length>0&&<option value="balls">Individual deliveries</option>}</select></label>
   <label className="text-xs text-neutral-500">Bowler<select className={selectClass} value={bowler} onChange={e=>setBowler(e.target.value)}><option value="">All available</option>{names.map(n=><option key={n}>{n}</option>)}</select></label>
   {mode==="grid"?<label className="text-xs text-neutral-500">Batter handedness<select className={selectClass} value={hand} onChange={e=>setHand(e.target.value)}><option value="both">Both</option><option value="right">Right-handed</option><option value="left">Left-handed</option></select></label>:<label className="text-xs text-neutral-500">Batter<select className={selectClass} value={batter} onChange={e=>setBatter(e.target.value)}><option value="">All available</option>{[...new Set(dataset.balls.map(b=>b.Batsman_Name))].map(n=><option key={n}>{n}</option>)}</select></label>}</div>
   <HeatmapGrid data={data} aggregate={mode==="grid"}/><p className="text-xs text-neutral-500">Imported data only; coverage may be a partial innings or featured bowlers. Source grids and individual deliveries are kept separate to avoid double-counting.</p>
  </div>}
 </section>;
}
