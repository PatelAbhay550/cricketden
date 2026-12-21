"use client";
import {useState,useMemo,useRef,useEffect} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {formats,categories} from "@/lib/rankings.mjs";
const field="w-full min-h-10 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-md px-3 py-2 text-sm";
const display=v=>v==null?"—":String(v);
const colors=["#1d73bb","#d97706"];
const active="bg-primary text-white border-primary";
const inactive="bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700";
function Change({value}){
 return <span className={value>0?"text-emerald-700 dark:text-emerald-400":value<0?"text-red-600 dark:text-red-400":"text-neutral-500"}>{value==null?"—":value===0?"—":value>0?"+"+value:String(value)}</span>;
}
function HistoryChart({snapshots,players,metric}){
 const width=640,height=230,left=47,right=22,top=18,bottom=44;
 const all=snapshots.flatMap(s=>s.players.map(p=>p[metric])).filter(Number.isFinite);
 if(!all.length)return <p className="text-sm text-neutral-500 py-6">No {metric} values returned for these players in the sampled snapshots.</p>;
 const rank=metric==="rank",min=rank?Math.min(...all):Math.max(0,Math.floor(Math.min(...all)/50)*50-50),max=rank?Math.max(...all):Math.ceil(Math.max(...all)/50)*50+25;
 const lo=min===max?Math.max(0,min-1):min,hi=max===min?max+1:max;
 const x=i=>left+(width-left-right)*(snapshots.length===1?.5:i/(snapshots.length-1));
 const y=v=>top+(height-top-bottom)*(rank?(v-lo)/(hi-lo):(hi-v)/(hi-lo));
 const ticks=[...new Set(Array.from({length:5},(_,i)=>Math.round(lo+(hi-lo)*i/4)))];
 return <div className="space-y-3">
  <div className="flex flex-wrap gap-4 text-xs">{players.map((p,i)=><span key={p.id} className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{background:colors[i]}}/>{p.name}</span>)}</div>
  <div className="overflow-x-auto"><svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[370px] h-auto" role="img" aria-label={rank?"Sampled ICC ranking position over time (rank 1 best)":"Sampled ICC rating points over time"}>
   {ticks.map(t=><g key={t}><line x1={left} x2={width-right} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity=".13"/><text x={left-8} y={y(t)+4} textAnchor="end" fontSize="11" fill="currentColor" opacity=".7">{t}</text></g>)}
   {snapshots.map((s,i)=><g key={s.requestedDate}><line x1={x(i)} x2={x(i)} y1={top} y2={height-bottom} stroke="currentColor" strokeOpacity=".08"/><text x={x(i)} y={height-20} textAnchor="middle" fontSize="10" fill="currentColor" opacity=".8">{(s.actualDate||s.requestedDate).slice(2)}</text></g>)}
   {players.map((p,j)=><g key={p.id}>{snapshots.map((s,i)=>{const v=s.players.find(row=>row.id===p.id)?.[metric],previous=snapshots[i-1]?.players.find(row=>row.id===p.id)?.[metric];if(!Number.isFinite(v))return null;return <g key={s.requestedDate}>{Number.isFinite(previous)&&<line x1={x(i-1)} y1={y(previous)} x2={x(i)} y2={y(v)} stroke={colors[j]} strokeWidth="2.5"/>}<circle cx={x(i)} cy={y(v)} r="4.5" fill={colors[j]} stroke="white" strokeWidth="1"><title>{p.name} · {s.actualDate} · {v}</title></circle></g>})}</g>)}
  </svg></div>
  <div className="overflow-x-auto"><table className="w-full text-xs text-left whitespace-nowrap"><thead className="text-neutral-500"><tr><th className="p-2">Requested</th><th className="p-2">Feed date</th>{players.map(p=><th key={p.id} className="p-2">{p.name}</th>)}</tr></thead><tbody>{snapshots.map(s=><tr key={s.requestedDate} className="border-t dark:border-neutral-700"><td className="p-2">{s.requestedDate}</td><td className="p-2">{s.actualDate||"Unavailable"}</td>{players.map(p=>{const entry=s.players.find(r=>r.id===p.id);return <td className="p-2 tabular-nums" key={p.id}>{entry?.rating==null&&entry?.rank==null?(s.available?"Not listed":"—"):`#${display(entry?.rank)} · ${display(entry?.rating)} pts`}</td>})}</tr>)}</tbody></table></div>
 </div>;
}
export default function RankingExplorer({format,category,date,currentDay,data,initialPlayer}){
 const router=useRouter(),base=categories.find(c=>c.id===category).path,team=category==="team";
 const rows=data?.rows||[],isWomen=format.endsWith("w"),currentFormat=formats.find(f=>f.id===format);
 const [dateInput,setDateInput]=useState(date),[country,setCountry]=useState(""),[q,setQ]=useState(""),[picked,setPicked]=useState(initialPlayer&&rows.some(r=>r.id===initialPlayer)?[initialPlayer]:[]),[history,setHistory]=useState(null),[metric,setMetric]=useState("rating"),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const abortRef=useRef(null);
 useEffect(()=>()=>abortRef.current?.abort(),[]);
 const countries=useMemo(()=>[...new Set(rows.map(r=>r.country).filter(Boolean))].sort(),[rows]);
 const filtered=useMemo(()=>rows.filter(r=>(!country||r.country===country)&&[r.name,r.country,r.countryCode].join(" ").toLowerCase().includes(q.trim().toLowerCase())),[rows,country,q]);
 const selected=picked.map(id=>rows.find(r=>r.id===id)).filter(Boolean);
 const link=(path,f,d=date)=>path+"?"+new URLSearchParams({format:f,...d?{date:d}:{}}).toString();
 function changePicked(next){abortRef.current?.abort();setPicked([...new Set(next.filter(Boolean))].slice(0,2));setHistory(null);setError("");setBusy(false)}
 function toggle(id){changePicked(picked.includes(id)?picked.filter(p=>p!==id):picked.length===2?[picked[0],id]:[...picked,id])}
 async function loadHistory(){
  if(!selected.length||!data?.actualDate)return;
  abortRef.current?.abort();const ctrl=new AbortController();abortRef.current=ctrl;setBusy(true);setError("");setHistory(null);
  try{const params=new URLSearchParams({format,category,anchor:data.actualDate,ids:selected.map(p=>p.id).join(",")});const r=await fetch("/api/rankings/history?"+params,{signal:ctrl.signal});const result=await r.json();if(!r.ok)throw Error(result.error||"History unavailable");if(!ctrl.signal.aborted)setHistory(result.snapshots);}
  catch(e){if(!ctrl.signal.aborted)setError(e.message||"Unable to load history.");}
  finally{if(!ctrl.signal.aborted)setBusy(false)}
 }
 return <div className="space-y-5 mt-4">
 <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg p-3 sm:p-4 space-y-4">
 <div className="flex flex-wrap gap-2" aria-label="Gender">{[["Men",isWomen?"test":format],["Women",isWomen?format:"odiw"]].map(([label,f])=><Link key={label} aria-current={(label==="Women")===isWomen?"true":undefined} href={link(base,f)} className={"px-4 py-2 text-sm font-medium rounded-md border "+((label==="Women")===isWomen?active:inactive)}>{label}</Link>)}</div>
 <div className="flex flex-wrap gap-2" aria-label="Formats">{formats.filter(f=>f.gender===(isWomen?"Women":"Men")).map(f=><Link key={f.id} href={link(base,f.id)} aria-current={format===f.id?"true":undefined} className={"px-4 py-2 text-sm rounded-md border "+(format===f.id?active:inactive)}>{f.label}</Link>)}</div>
 <nav className="flex overflow-x-auto gap-4 border-b dark:border-neutral-700" aria-label="Ranking categories">{categories.map(c=><Link key={c.id} href={link(c.path,format)} aria-current={category===c.id?"page":undefined} className={"py-2 text-sm font-medium whitespace-nowrap border-b-2 "+(category===c.id?"text-primary dark:text-rose-300 border-primary dark:border-rose-300":"text-neutral-500 border-transparent")}>{c.label}</Link>)}</nav>
 <form onSubmit={e=>{e.preventDefault();router.push(link(base,format,dateInput))}} className="flex flex-wrap gap-2 items-end"><label className="text-xs text-neutral-500 min-w-[150px]">Ranking date<input type="date" min="1990-01-01" max={currentDay} value={dateInput} onChange={e=>setDateInput(e.target.value)} className={field+" block mt-1"}/></label><button type="submit" className="bg-primary text-white rounded-md text-sm px-4 py-2.5">View date</button>{date&&<Link href={link(base,format,"")} className="text-primary dark:text-rose-300 text-sm py-2.5 px-2">Latest</Link>}</form>
 <p className="text-xs text-neutral-500">{data?<>ICC snapshot: <strong className="font-medium text-neutral-700 dark:text-neutral-200">{data.actualDate}</strong>{date&&date!==data.actualDate? " · Requested "+date:""}{data.updated?" · Feed updated "+data.updated:""}</>:date?"No snapshot returned for the requested date.":"Rankings feed temporarily unavailable."}</p>
 </section>
 {!team&&<section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg p-4 space-y-4">
 <div className="flex flex-wrap justify-between items-center gap-2"><h2 className="text-lg font-semibold">Player comparison & progression</h2><span className="text-xs text-neutral-500">{currentFormat.gender} · {currentFormat.label} · {categories.find(c=>c.id===category).label}</span></div>
 <div className="grid sm:grid-cols-2 gap-3">{[0,1].map(i=><label key={i} className="text-xs text-neutral-500">Player {i+1}<select className={field+" mt-1"} value={picked[i]||""} onChange={e=>{const v=e.target.value;let next=[...picked];next[i]=v;changePicked(next)}}><option value="">Select a player</option>{rows.filter(r=>r.id!==picked[1-i]).map(r=><option key={r.id} value={r.id}>{r.rank==null?"—":"#"+r.rank} · {r.name} ({r.countryCode})</option>)}</select></label>)}</div>
 {selected.length>0&&<div className="grid sm:grid-cols-2 gap-3">{selected.map((p,i)=><div key={p.id} className="border rounded-md p-3 dark:border-neutral-700"><div className="flex gap-2 items-center"><span className="w-2.5 h-2.5 rounded-full shrink-0" style={{background:colors[i]}}/><Link className="font-semibold hover:underline" href={"/players/"+p.id}>{p.name}</Link></div><div className="text-xs text-neutral-500 mt-1">{p.country}</div><div className="grid grid-cols-3 gap-2 mt-3">{[[p.rank,"Rank"],[p.rating,"Rating"],[p.careerBest,"Career best"]].map(([v,l])=><div key={l}><div className="font-bold text-xl tabular-nums">{display(v)}</div><div className="text-xs text-neutral-500">{l}</div></div>)}</div>{p.careerBestDetail&&<p className="mt-2 text-xs text-neutral-500">{p.careerBestDetail}</p>}</div>)}</div>}
 <div className="flex items-center flex-wrap gap-3"><button type="button" disabled={!selected.length||busy||!data} onClick={loadHistory} className="bg-primary text-white rounded-md px-4 py-2 text-sm disabled:opacity-50">{busy?"Loading snapshots…":"Load six-month history"}</button>{selected.length>0&&<button type="button" onClick={()=>changePicked([])} className="text-sm text-neutral-500">Clear</button>}</div>
 {initialPlayer&&!selected.length&&!rows.some(r=>r.id===initialPlayer)&&<p className="text-xs text-neutral-500">This player is not listed in this ranking selection. Try another format or category.</p>}
 {error&&<p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
 {history&&<div className="space-y-3"><div className="flex gap-2"><button onClick={()=>setMetric("rating")} className={"px-3 py-2 text-xs rounded border "+(metric==="rating"?active:inactive)}>Rating points</button><button onClick={()=>setMetric("rank")} className={"px-3 py-2 text-xs rounded border "+(metric==="rank"?active:inactive)}>Ranking position</button></div><p className="text-xs text-neutral-500">Monthly requested dates; chart uses actual published snapshots. Missing ranks and duplicate snapshots are not fabricated.</p><HistoryChart snapshots={history} players={selected} metric={metric}/></div>}
 </section>}
 <section className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg overflow-hidden"><div className="p-4"><div className="flex justify-between items-baseline gap-2 mb-3"><h2 className="font-semibold text-lg">{currentFormat.gender}&apos;s {currentFormat.label} {categories.find(c=>c.id===category).label.toLowerCase()} rankings</h2><span className="text-xs text-neutral-500">{filtered.length} of {rows.length}</span></div><div className="grid sm:grid-cols-2 gap-3"><label className="text-xs text-neutral-500">Search {team?"teams":"players"}<input className={field+" mt-1"} value={q} onChange={e=>setQ(e.target.value)} placeholder={team?"Team name":"Player or country"}/></label><label className="text-xs text-neutral-500">Country<select className={field+" mt-1"} value={country} onChange={e=>setCountry(e.target.value)}><option value="">All countries</option>{countries.map(c=><option key={c}>{c}</option>)}</select></label></div></div>
 <div className="overflow-x-auto"><table className="w-full min-w-[500px] text-sm text-left"><thead className="bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-500"><tr>{["Rank",team?"Team":"Player","Change",...(team?["Matches","Points","Rating"]:["Rating","Career best","Select"])].map(c=><th key={c} className="px-3 py-3 font-medium whitespace-nowrap">{c}</th>)}</tr></thead><tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">{filtered.map(r=><tr key={r.id} className={picked.includes(r.id)?"bg-blue-50 dark:bg-neutral-800":""}><td className="px-3 py-3 font-semibold tabular-nums">{display(r.rank)}</td><td className="px-3 py-3"><div className="font-medium whitespace-nowrap">{team?r.name:<Link className="hover:underline" href={"/players/"+r.id}>{r.name}</Link>}</div><div className="text-xs text-neutral-500">{team?r.countryCode:r.country}</div></td><td className="px-3 py-3"><Change value={r.change}/></td>{team?<><td className="px-3 py-3 tabular-nums">{display(r.matches)}</td><td className="px-3 py-3 tabular-nums">{display(r.points)}</td><td className="px-3 py-3 font-semibold tabular-nums">{display(r.rating)}</td></>:<><td className="px-3 py-3 tabular-nums font-semibold">{display(r.rating)}</td><td className="px-3 py-3"><span title={r.careerBestDetail||""} className="tabular-nums">{display(r.careerBest)}</span></td><td className="px-3 py-3"><button aria-pressed={picked.includes(r.id)} type="button" onClick={()=>toggle(r.id)} className={"px-2 py-1 rounded border text-xs "+(picked.includes(r.id)?active:inactive)}>{picked.includes(r.id)?"Selected":"Compare"}</button></td></>}</tr>)}</tbody></table></div>
 {!filtered.length&&<p className="text-sm text-neutral-500 px-4 py-8">{data?"No matching entries.":"No rankings available. Try the latest rankings or another date."}</p>}
 </section>
 </div>;
}
