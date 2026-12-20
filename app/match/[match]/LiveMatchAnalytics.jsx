"use client";
import React, { useMemo, useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

const UNKNOWN = "Unknown";
const LENGTHS = ["Yorker", "Full", "Good length", "Back of length", "Short", "Full toss", UNKNOWN];
const LINES = ["Wide outside off", "Outside off", "On stumps", "Leg side", UNKNOWN];
const DIRECTIONS = ["Straight", "Long off", "Cover", "Point", "Slips / third", "Fine leg", "Square leg", "Midwicket", "Long on", UNKNOWN];
const ANGLES = {"Straight":0,"Long off":-28,"Cover":-57,"Point":-90,"Slips / third":-145,"Fine leg":145,"Square leg":90,"Midwicket":58,"Long on":28};
const COLORS = {Wicket:"#dc2626", Dot:"#3b82f6", Runs:"#16a34a", Extra:"#d97706", Unknown:"#64748b"};
const first = (s, rules) => rules.find(([re]) => re.test(s))?.[1] || UNKNOWN;
const plain = (s) => String(s ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
export function analyzeDelivery(entry, index = 0) {
  const description = plain(entry.Commentary), t = description.toLowerCase();
  const length = first(t, [
    [/\byorker\b/, "Yorker"], [/\bfull toss\b/, "Full toss"],
    [/\bback of (?:a |the )?length\b|\bhard length\b/, "Back of length"],
    [/\bshort(?: of (?:a |the )?length|[- ]pitched| ball| delivery|er length)\b|\bbouncer\b|^short(?: and|,|\.)|\b(?:bowls? it|pitches? it) short\b/, "Short"],
    [/\bgood length\b|\bon a length\b|\blength (?:ball|delivery)\b/, "Good length"],
    [/\bfuller\b|\bfull length\b|\boverpitched\b|\bhalf[- ]volley\b|^full(?: and|,| outside)|\bpitches? it full\b/, "Full"],
  ]);
  const line = first(t, [
    [/\bwide (?:of|outside) off\b|\bway outside off\b/, "Wide outside off"],
    [/\boutside (?:the )?off\b|\bwide of off stump\b/, "Outside off"],
    [/\b(?:down|outside) (?:the )?leg\b|\bon (?:the )?pads\b|\bon leg stump\b/, "Leg side"],
    [/\b(?:on|at|around) (?:the )?(?:off|middle) stump\b|\bmiddle and off\b|\b(?:on|at) the stumps\b|\bstump.to.stump\b/, "On stumps"],
  ]);
  const movement = first(t, [
    [/\b(?:swings?|seams?|nibbles?|moves?|shapes?|jags?|tails?|turns?) (?:sharply |slightly |late )?away\b|\boutswing(?:er)?\b/, "Away"],
    [/\b(?:swings?|seams?|nibbles?|moves?|shapes?|jags?|tails?|turns?) (?:sharply |slightly |late )?(?:back )?in\b|\binswing(?:er)?\b/, "In"],
  ]);
  const mechanism = first(t, [[/\b(?:in|out)?swing(?:s|ing|er)?\b/,"Swing"],[/\bseam(?:s|ing|ed)?\b/,"Seam"],[/\bturns?\b|\bspins?\b/,"Spin"]]);
  const target = t.match(/(?:towards?|to the left of|to the right of|down to|through|past|behind|into|over|wide of|to)\s+(?:the |a )?(?:deep |short |backward |forward |extra |wide )?((?:first |second |third |fourth )?slip|gully|third man|point|covers?|mid off|long off|mid on|long on|midwicket|mid-wicket|square leg|fine leg|leg slip|straight|bowler)/)?.[1] || "";
  let direction = first(target, [[/leg slip|fine leg/,"Fine leg"],[/slip|gully|third/,"Slips / third"],[/square leg/,"Square leg"],[/mid.?wicket/,"Midwicket"],[/mid on|long on/,"Long on"],[/mid off|long off/,"Long off"],[/cover/,"Cover"],[/point/,"Point"],[/straight|bowler/,"Straight"]]);
  if (direction === UNKNOWN && /\bdown the ground\b/.test(t)) direction = "Straight";
  const event = String(entry.Ball_Event ?? ""), runs = entry.Runs === null || entry.Runs === "" ? NaN : Number(entry.Runs);
  const outcome = /\b(?:wicket|out|bowled|caught|lbw|stumped|run out|hit wicket)\b|^w$/i.test(event) || /^out[! ]/i.test(description) ? "Wicket" :
    /\b(?:wide|no.?ball|leg bye|bye|extra)s?\b/i.test(event) ? "Extra" :
    runs === 0 ? "Dot" : runs > 0 ? "Runs" : UNKNOWN;
  const side = direction === UNKNOWN ? UNKNOWN : direction === "Straight" ? "Straight" : ["Long off","Cover","Point","Slips / third"].includes(direction) ? "Off side" : "Leg side";
  return {id: String(entry.Over) + "-" + index, ball:String(entry.Over ?? "—"), bowler:plain(entry.Bowler_Name)||UNKNOWN, batter:plain(entry.Batsman_Name)||UNKNOWN, description, length,line,movement,mechanism,direction,side,outcome,runs:Number.isFinite(runs)?runs:null};
}

function PitchMap({balls, onSelect, selected}) {
  const xs=[110,175,240,305], ys=[88,144,211,278,345];
  const mapped = balls.filter(b=>LINES.indexOf(b.line)<4 && LENGTHS.indexOf(b.length)<5);
  return <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
    <svg viewBox="0 0 380 425" className="w-full max-h-[440px] block" role="img" aria-label="Commentary-derived line and length pitch map">
      <rect width="380" height="425" fill="#e3eee3"/>
      <rect x="136" y="42" width="208" height="350" rx="2" fill="#d2b98b"/>
      {[0,1,2,3,4].map((i)=><g key={i}><rect x="136" y={ys[i]-27} width="208" height="54" fill={i%2===0?"#f3dfb7":"#e3cca1"} fillOpacity=".6"/><line x1="67" y1={ys[i]+31} x2="344" y2={ys[i]+31} stroke="#65856c" strokeDasharray="3 5" opacity=".55"/><text x="62" y={ys[i]+4} fontSize="10" textAnchor="end" fill="#34513c">{["Yorker","Full","Good","Back-length","Short"][i]}</text></g>)}
      {[["Wide off",110],["Outside off",175],["Stumps",240],["Leg",305]].map(([name,x])=><text key={name} x={x} y="24" textAnchor="middle" fontSize="10" fill="#34513c">{name}</text>)}
      <path d="M136 52 H344 M136 380 H344" fill="none" stroke="white" strokeWidth="2"/>
      {[232,240,248].map(x=><g key={x}><path d={`M${x} 43 V58 M${x} 374 V389`} stroke="#fff" strokeWidth="3" strokeLinecap="round"/></g>)}
      <path d="M240 60 V372" stroke="white" strokeDasharray="4 6" opacity=".5"/>
      {ys.flatMap((y,i)=>xs.map((x,j)=>{
        const cluster=mapped.filter(b=>b.length===LENGTHS[i]&&b.line===LINES[j]);if(!cluster.length)return null;
        const shown=cluster.slice(0,7);return <g key={i+"-"+j}>{shown.map((b,k)=>{
          const offset=shown.length===1?[0,0]:[Math.cos(k*Math.PI*2/shown.length)*12,Math.sin(k*Math.PI*2/shown.length)*12];
          return <circle key={b.id} cx={x+offset[0]} cy={y+offset[1]} r={selected===b.id?7:5.5} fill={COLORS[b.outcome]} stroke="white" strokeWidth={selected===b.id?3:1.5} onClick={()=>onSelect(b.id)} className="cursor-pointer"><title>{b.ball}: {b.length}, {b.line} · {b.outcome}</title></circle>;
        })}{cluster.length>1&&<text x={x} y={y+30} textAnchor="middle" fontSize="11" fill="#223c29" fontWeight="700">{cluster.length}</text>}</g>;
      }))}
      {!mapped.length&&<g><rect x="80" y="183" width="260" height="52" rx="7" fill="#fff" opacity=".93"/><text x="210" y="205" fontSize="12" textAnchor="middle" fill="#34513c">No described line and length</text><text x="210" y="222" fontSize="10" textAnchor="middle" fill="#607267">No positions have been invented</text></g>}
      <text x="240" y="410" textAnchor="middle" fontSize="10" fill="#34513c">Bowler end · categorical locations</text>
    </svg>
    <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">{mapped.length} / {balls.length} mapped · full tosses and unknown line/length omitted</div>
  </div>;
}
function Wagon({balls}) {
  const known=balls.filter(b=>b.direction!==UNKNOWN);
  return <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
    <svg viewBox="0 0 380 340" className="w-full max-h-[440px] block" role="img" aria-label="Commentary-derived directional wagon wheel">
      <rect width="380" height="340" fill="#e3eee3"/><circle cx="190" cy="170" r="119" fill="#84ae86" stroke="white" strokeWidth="2"/><circle cx="190" cy="170" r="78" fill="none" stroke="#d7ead6" strokeDasharray="3 5"/><rect x="183" y="145" width="14" height="49" fill="#d8c196"/>
      {Object.entries(ANGLES).map(([d,a])=>{const rad=a*Math.PI/180,n=known.filter(b=>b.direction===d).length,x=190+119*Math.sin(rad),y=170-119*Math.cos(rad);return <g key={d}><line x1="190" y1="170" x2={x} y2={y} stroke={n?"#14664d":"#c2dac1"} strokeWidth={n?Math.min(10,2+n):1}/>{n>0&&<circle cx={x} cy={y} r="5" fill="#14664d"/>}<text x={190+139*Math.sin(rad)} y={170-139*Math.cos(rad)+3} textAnchor="middle" fontSize="9" fill="#294b36">{d}{n?" ("+n+")":""}</text></g>})}
      {!known.length&&<text x="190" y="174" fontSize="12" textAnchor="middle" fill="#214b34">No shot directions described</text>}
    </svg><div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">{known.length} / {balls.length} directions described · equal radius, not distance</div>
  </div>;
}
function Distribution({title,balls,field,values}) {
  return <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3"><h4 className="text-sm font-semibold mb-3">{title}</h4>{values.map(v=>{const n=balls.filter(b=>b[field]===v).length;return <div key={v} className="flex gap-2 items-center text-xs mb-2"><span className="w-24 shrink-0 text-gray-600 dark:text-gray-300">{v}</span><div className="flex-1 h-2 bg-gray-100 dark:bg-gray-700 rounded overflow-hidden"><div className="h-full bg-emerald-600 rounded" style={{width:(balls.length?n/balls.length*100:0)+"%"}}/></div><span className="w-5 text-right tabular-nums">{n}</span></div>})}</div>;
}
function Replay({ball}) {
  const [angle,setAngle]=useState(-26),[progress,setProgress]=useState(0),[playing,setPlaying]=useState(false);
  const usable=!!ball&&ball.length!==UNKNOWN&&ball.line!==UNKNOWN;
  useEffect(()=>{setProgress(0);setPlaying(false)},[ball?.id]);
  useEffect(()=>{if(!playing)return;let id,start;const tick=t=>{start??=t;const p=Math.min(1,(t-start)/1800);setProgress(p);if(p<1)id=requestAnimationFrame(tick);else setPlaying(false)};id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id)},[playing]);
  const a=angle*Math.PI/180, project=(x,y,z)=>{const xx=x*Math.cos(a)+z*Math.sin(a),zz=-x*Math.sin(a)+z*Math.cos(a), depth=y*.66+zz*.75,k=330/(25-depth);return [260+xx*k,162-(y*.75-zz*.66)*k]};
  const pts=(arr)=>arr.map(p=>project(...p).join(",")).join(" ");
  const x=ball?[-1.35,-.7,0,.75][LINES.indexOf(ball.line)]??0:0, bz=ball?({Yorker:8.8,Full:6.5,"Good length":3.8,"Back of length":1,Short:-2.5,"Full toss":10}[ball.length]??3):3;
  const bounce=(bz+9)/18.5,sign=ball?.movement==="Away"?-1:ball?.movement==="In"?1:0;
  const point=(p)=>{const z=-9+18.5*p;let y;if(ball?.length==="Full toss")y=1.85-.95*p;else if(p<=bounce)y=1.85*Math.pow(1-p/Math.max(.1,bounce),1.15);else y=.035+(.45+(9.5-bz)*.09)*Math.sin((p-bounce)/Math.max(.05,1-bounce)*Math.PI*.58);return [x+sign*.38*p*p,y,z]};
  const [bx,by]=project(...point(progress));
  return <div className="space-y-3"><svg viewBox="0 0 520 325" className="w-full rounded-lg" role="img" aria-label="Illustrative 3D delivery"><rect width="520" height="325" fill="#153b32"/><polygon points={pts([[-10,0,-10],[10,0,-10],[10,0,10],[-10,0,10]])} fill="#54835a"/><polygon points={pts([[-1.6,.01,-10],[1.6,.01,-10],[1.6,.01,10],[-1.6,.01,10]])} fill="#ccb68c"/>{[-9.5,9.5].map(z=><g key={z}><polyline points={pts([[-1.7,.02,z],[1.7,.02,z]])} stroke="#fff" strokeWidth="2"/>{[-.2,0,.2].map(s=><polyline key={s} points={pts([[s,0,z],[s,.72,z]])} stroke="#fff" strokeWidth="2"/>)}</g>)}{usable?<><polyline points={pts(Array.from({length:41},(_,i)=>point(i/40)))} fill="none" stroke="#f5d26a" strokeWidth="2" strokeDasharray="4 2"/><circle cx={bx} cy={by} r="5" fill="#f35454" stroke="white"/></>:<text x="260" y="32" fill="white" textAnchor="middle" fontSize="12">Insufficient line or length for replay</text>}</svg>
    <div className="flex flex-wrap gap-3 items-center text-xs"><button type="button" disabled={!usable} onClick={()=>{setProgress(0);setPlaying(v=>!v)}} className="px-4 py-2 rounded-lg bg-emerald-700 text-white disabled:opacity-40">{playing?"Stop":"Play delivery"}</button><label className="flex-1 min-w-[120px]">Camera angle<input aria-label="Camera angle" className="block w-full" type="range" min="-110" max="110" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label><label className="flex-1 min-w-[120px]">Progress<input aria-label="Progress" className="block w-full" type="range" min="0" max="1" step=".01" value={progress} onChange={e=>{setPlaying(false);setProgress(Number(e.target.value))}}/></label></div>
  </div>;
}
export default function LiveMatchAnalytics({commentary=[], matchName, inning}) {
  const router=useRouter(),[pending,startTransition]=useTransition();
  const all=useMemo(()=>commentary.map(analyzeDelivery),[commentary]);
  const [bowler,setBowler]=useState(""),[batter,setBatter]=useState(""),[selected,setSelected]=useState("");
  const visible=all.filter(b=>(!bowler||b.bowler===bowler)&&(!batter||b.batter===batter));
  const active=visible.find(b=>b.id===selected)||visible[0];
  const inputClass="w-full text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white p-2";
  useEffect(()=>{if(bowler&&!all.some(b=>b.bowler===bowler))setBowler("");if(batter&&!all.some(b=>b.batter===batter))setBatter("")},[all,bowler,batter]);
  return <section className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden mb-6 text-gray-900 dark:text-white">
    <div className="px-4 py-4 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Live match analytics</h2><p className="text-xs text-neutral-500 dark:text-neutral-400">{matchName} · Innings {inning}</p></div><button type="button" className="border border-neutral-200 dark:border-neutral-700 rounded-md px-3 py-2 text-xs text-neutral-600 dark:text-neutral-300" onClick={()=>startTransition(()=>router.refresh())} disabled={pending}>{pending?"Refreshing…":"Refresh"}</button></div>
    <div className="p-4 space-y-5">
      <p className="text-xs text-gray-500 dark:text-gray-400">Based on up to 20 recent commentary records in the current innings—not Hawk-Eye measurements. Unspecified details remain unknown.</p>
      <div className="grid grid-cols-2 gap-3"><label className="text-xs font-medium">Bowler<select className={inputClass} value={bowler} onChange={e=>setBowler(e.target.value)}><option value="">All bowlers</option>{[...new Set(all.map(b=>b.bowler))].map(b=><option key={b}>{b}</option>)}</select></label><label className="text-xs font-medium">Batter<select className={inputClass} value={batter} onChange={e=>setBatter(e.target.value)}><option value="">All batters</option>{[...new Set(all.map(b=>b.batter))].map(b=><option key={b}>{b}</option>)}</select></label></div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">{[[visible.length,"Deliveries"],[visible.filter(b=>b.outcome==="Wicket").length,"Wickets"],[visible.filter(b=>b.length!==UNKNOWN).length,"Known length"],[visible.filter(b=>b.direction!==UNKNOWN).length,"Known direction"]].map(([v,k])=><div key={k} className="rounded-lg bg-gray-50 dark:bg-gray-700 p-3"><span className="block text-2xl font-bold tabular-nums">{v}</span><span className="text-xs text-gray-600 dark:text-gray-300">{k}</span></div>)}</div>
      <div className="grid md:grid-cols-2 gap-4"><div><h3 className="font-semibold mb-2">Pitch map</h3><PitchMap balls={visible} selected={active?.id} onSelect={setSelected}/><div className="flex flex-wrap gap-3 mt-2 text-xs">{Object.entries(COLORS).map(([name,color])=><span key={name} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{background:color}}/>{name}</span>)}</div></div><div><h3 className="font-semibold mb-2">Wagon wheel</h3><Wagon balls={visible}/></div></div>
      <div className="grid md:grid-cols-3 gap-3"><Distribution title="Length" balls={visible} field="length" values={LENGTHS}/><Distribution title="Shot side" balls={visible} field="side" values={["Off side","Leg side","Straight",UNKNOWN]}/><div className="space-y-3"><Distribution title="Movement" balls={visible} field="movement" values={["Away","In",UNKNOWN]}/><Distribution title="Movement type" balls={visible} field="mechanism" values={["Swing","Seam","Spin",UNKNOWN]}/></div></div>
      <div><h3 className="font-semibold mb-2">Illustrative delivery replay</h3><label className="text-xs font-medium">Select delivery<select className={inputClass+" mb-3"} value={active?.id||""} onChange={e=>setSelected(e.target.value)}>{!active&&<option value="">No deliveries</option>}{visible.map(b=><option value={b.id} key={b.id}>{b.ball} · {b.bowler} to {b.batter} · {b.outcome}</option>)}</select></label><Replay ball={active}/><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Synthetic trajectory for visual explanation only; speed, bounce and release heights are not measured.</p>{active&&<p className="mt-2 text-sm bg-gray-50 dark:bg-gray-700 rounded-lg p-3">{active.description}</p>}</div>
      <div className="overflow-x-auto"><h3 className="font-semibold mb-2">Delivery log</h3><table className="w-full text-xs text-left min-w-[530px]"><thead><tr className="bg-gray-100 dark:bg-gray-700">{["Ball","Outcome","Length","Line","Direction","Movement"].map(t=><th className="p-2" key={t}>{t}</th>)}</tr></thead><tbody>{visible.map(b=><tr key={b.id} className="border-b dark:border-gray-700"><td className="p-2"><button className="font-semibold text-emerald-700 dark:text-emerald-400 underline" onClick={()=>setSelected(b.id)}>{b.ball}</button></td>{[b.outcome,b.length,b.line,b.direction,b.movement].map((v,i)=><td className="p-2" key={i}>{v}</td>)}</tr>)}</tbody></table>{!visible.length&&<p className="py-4 text-sm text-gray-500">No commentary deliveries available for this filter.</p>}</div>
    </div>
  </section>;
}
