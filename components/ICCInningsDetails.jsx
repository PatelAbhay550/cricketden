import Link from "next/link";
const playerLink=p=>/^\d+$/.test(String(p.id))?<Link href={"/players/"+p.id} className="hover:underline">{p.name}</Link>:p.name;
export default function ICCInningsDetails({inning}){
 if(!inning?.partnerships?.length&&!inning?.fallOfWickets?.length)return null;
 return <div className="px-4 pb-5 space-y-5">
 {inning.partnerships.length>0&&<section><h3 className="font-semibold text-sm mb-3">Partnerships</h3><div className="space-y-3">{inning.partnerships.map((p,i)=><div key={i}><div className="flex justify-between text-xs gap-2"><span className="text-neutral-500">{p.wicket} wicket · {p.balls??"—"} balls</span><strong>{p.runs??"—"} runs</strong></div><div className="flex justify-between gap-2 text-xs mt-1">{p.batters.map((b,n)=><span key={n}>{playerLink(b)} · {b.runs??"—"} ({b.balls??"—"})</span>)}</div><div className="h-2 mt-2 rounded bg-neutral-100 dark:bg-neutral-800 overflow-hidden"><div className="h-2 bg-emerald-600" style={{width:Math.min(100,100*(Number(p.runs)||0)/Math.max(1,...inning.partnerships.map(x=>Number(x.runs)||0)))+"%"}}/></div></div>)}</div></section>}
 {inning.fallOfWickets.length>0&&<section><h3 className="font-semibold text-sm mb-2">Fall of wickets</h3><div className="divide-y dark:divide-neutral-700">{inning.fallOfWickets.map((w,i)=><div className="flex items-center justify-between py-2 text-sm" key={i}><span>{w.name}</span><span className="tabular-nums text-neutral-500">{w.score}/{w.wicket} ({w.overs})</span></div>)}</div></section>}
 </div>;
}
export function CurrentPartnership({match}){
 const p=match.innings.at(-1)?.currentPartnership;
 if(match.status!=="live"||!p||!p.batters.length)return null;
 return <section className="mt-4 border border-neutral-200 dark:border-neutral-700 rounded p-3"><div className="flex justify-between gap-2 text-xs text-neutral-500"><h3>Current partnership</h3><strong className="text-neutral-900 dark:text-neutral-100">{p.runs??"—"} runs · {p.balls??"—"} balls</strong></div><div className="grid grid-cols-2 gap-3 mt-2 text-sm">{p.batters.map((b,n)=><div key={n}>{playerLink(b)}<div className="font-semibold tabular-nums">{b.runs??"—"} ({b.balls??"—"})</div></div>)}</div></section>;
}
