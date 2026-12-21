import Link from "next/link";
import {getICCRecordList,getICCRecords} from "@/lib/cricket-feed";
export const dynamic="force-dynamic";
export const metadata={title:"International cricket records | CricketDen",description:"Explore international cricket batting, bowling and team records from the ICC data feed.",alternates:{canonical:"/records"}};
const formats=[["1","Men's Test"],["2","Men's ODI"],["3","Men's T20I"],["12","Women's ODI"]];
const primary=["player_name","team_name","vs_team_name","venue_name","match_date"];
const excluded=new Set(["stat_name","rank","player_short_name","nationality_name","team_short_code","vs_team_short_code","match_code","parent_name","comp_type_name","series_name"]);
const label=s=>s.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
function recordColumns(rows){
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))].filter(k=>!excluded.has(k)&&!/(?:^|_)id$/.test(k)&&rows.some(r=>r[k]!=null&&r[k]!==""&&["string","number"].includes(typeof r[k])));
 const metrics=keys.filter(k=>!primary.includes(k));
 return [...primary.filter(k=>keys.includes(k)&&["player_name","team_name"].includes(k)),...metrics,...primary.filter(k=>keys.includes(k)&&!["player_name","team_name"].includes(k))].slice(0,12);
}
export default async function RecordsPage({searchParams}){
 const format=formats.some(([id])=>id===searchParams.format)?searchParams.format:"1";
 const catalog=await getICCRecordList(format),key=String(searchParams.record??"");
 const selected=catalog.find(s=>key===s.stat_id+":"+s.stat_type_id)||catalog[0];
 const data=selected?await getICCRecords(format,selected.stat_id,selected.stat_type_id):null;
 const rows=Array.isArray(data?.leaderboard)?data.leaderboard:[];
 const columns=recordColumns(rows);
 return <main className="max-w-6xl mx-auto px-3 sm:px-5 py-7 min-h-screen">
 <div className="mb-5"><Link href="/stats" className="text-xs text-primary dark:text-rose-300 hover:underline">Recent match statistics</Link><h1 className="text-2xl font-bold mt-2">International cricket records</h1><p className="text-sm text-neutral-500 mt-1">Historical leaderboards from the ICC's cricket data feed.</p></div>
 <nav aria-label="Record formats" className="flex gap-2 flex-wrap mb-4">{formats.map(([id,name])=><Link key={id} href={"/records?format="+id} className={"px-3 py-2 text-sm border rounded "+(format===id?"bg-primary text-white border-primary":"dark:border-neutral-700")}>{name}</Link>)}</nav>
 <section className="border border-neutral-200 dark:border-neutral-700 rounded bg-white dark:bg-neutral-900 p-4">
 <form action="/records" method="get" className="flex flex-wrap gap-2 items-end"><input type="hidden" name="format" value={format}/><label className="flex-1 min-w-[200px] text-xs text-neutral-500">Record<select name="record" defaultValue={selected?selected.stat_id+":"+selected.stat_type_id:""} className="block w-full mt-1 p-2 rounded bg-white dark:bg-neutral-900 border dark:border-neutral-700 text-sm text-neutral-900 dark:text-neutral-100" disabled={!catalog.length}>{catalog.length?Object.entries(catalog.reduce((a,s)=>{(a[s.stat_category_name||"Other"]??=[]).push(s);return a},Object.create(null))).map(([category,items])=><optgroup label={category} key={category}>{items.map(s=><option key={s.stat_id+":"+s.stat_type_id} value={s.stat_id+":"+s.stat_type_id}>{s.stat_type_name||s.stat_name}</option>)}</optgroup>):<option>Records unavailable</option>}</select></label><button type="submit" disabled={!catalog.length} className="bg-primary text-white rounded px-4 py-2 text-sm disabled:opacity-50">View record</button></form>
 {selected&&<div className="mt-5"><h2 className="text-lg font-semibold">{selected.stat_type_name||selected.stat_name}</h2>{selected.criteria&&<p className="text-xs text-neutral-500 mt-1">{selected.criteria}</p>}{data?.last_updated&&<p className="text-xs text-neutral-500 mt-1">Feed updated: {data.last_updated}</p>}</div>}
 <div className="overflow-x-auto mt-4"><table className="w-full text-sm whitespace-nowrap"><thead><tr className="text-left text-neutral-500"><th className="p-2">Rank</th>{columns.map(k=><th className="p-2" key={k}>{label(k)}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr className="border-t dark:border-neutral-700" key={i}><td className="p-2">{r.rank??"—"}</td>{columns.map(k=><td className="p-2" key={k}>{k==="player_name"&&/^\d+$/.test(String(r.player_id))?<Link className="text-primary dark:text-rose-300 hover:underline" href={"/players/"+r.player_id}>{r[k]}</Link>:String(r[k]??"—")}</td>)}</tr>)}</tbody></table></div>
 {!rows.length&&<p className="text-sm text-neutral-500 py-6">No leaderboard data returned for this selection. Try another record or check back later.</p>}
 </section></main>;
}
