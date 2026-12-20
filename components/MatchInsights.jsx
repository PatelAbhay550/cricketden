"use client";
import { useState, useMemo } from "react";
import { chronological, deliveryOutcome, inningsMetrics, summarizeDeliveries } from "@/lib/match-stats.mjs";
const tones={wicket:"bg-red-600 text-white",boundary:"bg-emerald-700 text-white",dot:"bg-neutral-200 dark:bg-neutral-700",extra:"bg-amber-100 text-amber-900",runs:"bg-blue-100 text-blue-900",unknown:"bg-neutral-100 dark:bg-neutral-800"};
export function RecentBalls({balls=[]}){
 const latest=chronological(balls).slice(-6);
 if(!latest.length)return null;
 return <div className="mt-4"><h3 className="text-xs font-medium text-neutral-500 mb-2">Latest delivery records</h3><div className="flex flex-wrap gap-2">{latest.map((b,i)=>{const o=deliveryOutcome(b);return <div className="text-center" key={i}><span title={b.Commentary} className={"flex items-center justify-center min-w-8 h-8 px-1 rounded text-xs font-bold "+tones[o.kind]}>{o.label}</span><span className="block text-[10px] mt-0.5 text-neutral-500">{b.Over}</span></div>})}</div></div>;
}
export function PaceSummary({match}){
 const inning=match.innings.at(-1);if(!inning||match.status!=="live")return null;
 const {pace,projection,boundaryTotal}=inningsMetrics(inning,match.format);
 return <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">{[[pace===null?null:pace.toFixed(2),"Runs per over"],[projection,"Full quota at current pace*"],[boundaryTotal,"Runs in 4s and 6s"]].filter(([v])=>v!==null).map(([v,label])=><div key={label} className="border border-neutral-200 dark:border-neutral-700 rounded p-2"><div className="font-semibold tabular-nums text-lg">{v}</div><div className="text-xs text-neutral-500">{label}</div></div>)}{projection!==null&&<p className="col-span-full text-[11px] text-neutral-500">*Simple pace estimate, assuming standard overs; not adjusted for rain, wickets or target.</p>}</div>;
}
export default function MatchInsights({match}){
 const [bat,setBat]=useState(""),[bowl,setBowl]=useState("");
 const all=match.commentary||[];
 const balls=all.filter(b=>(!bat||b.Batsman_Name===bat)&&(!bowl||b.Bowler_Name===bowl));
 const stats=useMemo(()=>summarizeDeliveries(balls),[balls]);
 const max=Math.max(1,...stats.overs.map(o=>o.runs));
 const total=stats.overs.reduce((n,o)=>n+o.runs,0);
 let sum=0;
 return <section className="bg-white dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-700 p-4 sm:p-6 space-y-5">
 <div><h2 className="text-lg font-bold">Match analytics</h2><p className="text-xs text-neutral-500 mt-1">Scorecard totals and latest {all.length} available commentary records. Sample counts are not full-innings statistics.</p></div>
 <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-neutral-500 text-left"><tr>{["Innings","Score","Overs","Run rate","Boundary runs"].map(x=><th key={x} className="p-2 whitespace-nowrap">{x}</th>)}</tr></thead><tbody>{match.innings.map((i,n)=>{const m=inningsMetrics(i,match.format);return <tr key={n} className="border-t dark:border-neutral-700">{[i.name,`${i.runs??"—"}/${i.wickets??"—"}`,i.overs??"—",m.pace?.toFixed(2)??"—",m.boundaryTotal??"—"].map((v,k)=><td key={k} className="p-2 tabular-nums">{v}</td>)}</tr>})}</tbody></table></div>
 {!all.length?<p className="text-sm text-neutral-500">No delivery data available for this match.</p>:<>
 <div className="grid sm:grid-cols-2 gap-3">{[[bat,setBat,"Batsman_Name","Batter"],[bowl,setBowl,"Bowler_Name","Bowler"]].map(([value,set,field,label])=><label key={field} className="text-xs text-neutral-500">{label}<select value={value} onChange={e=>set(e.target.value)} className="block w-full mt-1 p-2 border rounded bg-transparent dark:bg-neutral-900 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100"><option value="">All</option>{[...new Set(all.map(b=>b[field]).filter(Boolean))].sort().map(n=><option key={n}>{n}</option>)}</select></label>)}</div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[[stats.records,"Records"],[stats.dots,"Known dots"],[stats.boundaries,"4 or 6 outcomes"],[stats.wickets,"Wicket events"]].map(([n,label])=><div key={label} className="border dark:border-neutral-700 rounded p-3"><div className="text-2xl font-bold tabular-nums">{n}</div><span className="text-xs text-neutral-500">{label}</span></div>)}</div>
 <div><h3 className="font-semibold">Recorded runs by over</h3><p className="text-xs text-neutral-500 mb-3">Numeric outcomes only; extras and unspecified runs excluded. Partial overs are possible.</p>{stats.overs.length?<div className="space-y-2">{stats.overs.map(o=><div key={o.over} className="grid grid-cols-[3rem_1fr_4rem] gap-2 items-center text-xs"><span>Over {o.over}</span><div className="h-6 bg-neutral-100 dark:bg-neutral-800 rounded overflow-hidden"><div className="h-full bg-emerald-600" style={{width:(o.runs/max)*100+"%"}}/></div><span className="text-right tabular-nums">{o.runs} · {o.records} rec.</span></div>)}</div>:<p className="text-sm text-neutral-500">No identifiable overs in this sample.</p>}</div>
 {stats.overs.length>1&&<div><h3 className="font-semibold">Cumulative recorded runs</h3><p className="text-xs text-neutral-500 mb-2">Starts at the first available sample, not the start of the innings.</p><div className="flex flex-col gap-2">{stats.overs.map(o=>{sum+=o.runs;return <div key={o.over} className="grid grid-cols-[3rem_1fr_2rem] items-center gap-2 text-xs"><span>{o.over}</span><div className="h-2 bg-neutral-100 dark:bg-neutral-800 rounded"><div className="h-2 bg-blue-600 rounded" style={{width:sum/Math.max(1,total)*100+"%"}}/></div><span className="text-right">{sum}</span></div>})}</div></div>}
 <div><h3 className="font-semibold mb-2">Batter vs bowler</h3><p className="text-xs text-neutral-500 mb-2">Sample outcomes; wickets are events, not necessarily credited to the bowler.</p><div className="overflow-x-auto"><table className="w-full min-w-[420px] text-xs text-left"><thead className="text-neutral-500"><tr>{["Batter","Bowler","Records","Known runs","Dots","W events"].map(t=><th key={t} className="p-2">{t}</th>)}</tr></thead><tbody>{stats.matchups.map((p,i)=><tr key={i} className="border-t dark:border-neutral-700">{[p.batter,p.bowler,p.records,p.known?p.runs:"—",p.dots,p.wickets].map((v,j)=><td key={j} className="p-2">{v}</td>)}</tr>)}</tbody></table></div></div>
 <p className="text-xs text-neutral-500">{stats.extras} extras · {stats.unknown} unknown outcomes. Measured pitch and shot coordinates are not available.</p>
 </>}
 </section>;
}
