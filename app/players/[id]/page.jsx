import Link from "next/link";
import {getICCPlayer} from "@/lib/icc-player";
const image=id=>`https://images.icc-cricket.com/image/upload/t_player-headshot-portrait-lg/prd/assets/players/generic/colored/${id}.png`;
export const dynamic="force-dynamic";
export async function generateMetadata({params}){
 const p=await getICCPlayer(params.id);
 if(!p)return {title:"Player profile unavailable | CricketDen",robots:{index:false,follow:true}};
 const title=`${p.fullname||p.name} – Cricket player profile and career stats | CricketDen`;
 const description=`Explore ${p.fullname||p.name}'s batting and bowling career statistics, profile and ICC ranking history on CricketDen.`;
 return {title,description,alternates:{canonical:"/players/"+params.id},openGraph:{title,description,url:"/players/"+params.id,images:[image(p.player_id)]}};
}
const detail=v=>typeof v==="object"?v?.text:v;
const display=v=>v==null||v===""?"—":String(v);
function CareerTable({formats,bowling=false}){
 const cols=bowling?[["matches","Mat"],["innings","Inn"],["wickets","Wkts"],["average","Avg"],["economy_rate","Econ"],["strike_rate","SR"],["five_wk_hauls","5W"]]:[["matches","Mat"],["innings","Inn"],["runs","Runs"],["average","Avg"],["strike_rate","SR"],["fifties","50s"],["hundreds","100s"]];
 const key=bowling?"bowling_record":"batting_record",rows=formats.filter(f=>f.overall?.[key]);
 return <section className="bg-white dark:bg-neutral-900 border dark:border-neutral-700 rounded-lg overflow-hidden"><h2 className="font-semibold text-lg p-4">{bowling?"Bowling":"Batting"} career statistics</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm whitespace-nowrap"><thead className="bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-500"><tr><th className="p-3">Format</th>{cols.map(([k,label])=><th key={k} className="p-3">{label}</th>)}</tr></thead><tbody>{rows.map((f,i)=><tr key={i} className="border-t dark:border-neutral-700"><th className="font-medium p-3">{f.comp_type}</th>{cols.map(([k])=><td className="p-3 tabular-nums" key={k}>{display(f.overall[key][k])}</td>)}</tr>)}</tbody></table></div>{!rows.length&&<p className="p-4 text-sm text-neutral-500">No career statistics available.</p>}</section>;
}
export default async function PlayerPage({params}){
 const p=await getICCPlayer(params.id);
 if(!p)return <main className="max-w-5xl mx-auto p-6 min-h-[60vh]"><h1 className="text-2xl font-bold">Player profile unavailable</h1><p className="text-sm text-neutral-500 mt-2">This player profile is not available right now.</p><Link className="inline-block mt-4 text-primary dark:text-rose-300" href="/rankings">Browse rankings</Link></main>;
 const formats=Array.isArray(p.stats?.format)?p.stats.format:[],female=/^(w|f|female|women)$/i.test(String(p.gender)),sportFormats=female?[["odiw","ODI"],["t20w","T20I"]]:[["test","Test"],["odi","ODI"],["t20","T20I"]];
 return <main className="max-w-6xl mx-auto px-3 sm:px-5 py-6 space-y-5 text-neutral-900 dark:text-neutral-100">
 <Link href="/rankings" className="text-sm text-primary dark:text-rose-300 hover:underline">← ICC rankings</Link>
 <section className="border dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg p-4 sm:p-6"><div className="flex items-center gap-4 sm:gap-6"><img src={image(p.player_id)} alt={p.fullname||p.name} className="w-24 h-28 sm:w-36 sm:h-40 object-contain bg-neutral-100 dark:bg-neutral-800 rounded"/><div><p className="text-xs text-neutral-500">{p.nationality}</p><h1 className="text-2xl sm:text-3xl font-bold mt-1">{p.fullname||p.name}</h1><p className="text-sm text-neutral-500 mt-2">{[p.player_skill,p.batting_style,p.bowling_style].map(detail).filter(x=>typeof x==="string"&&x).join(" · ")}</p></div></div>
 <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">{[["Born",p.dob],["Birthplace",p.place_birth],["Country",p.nationality],["Batting style",detail(p.batting_style)],["Bowling style",detail(p.bowling_style)]].filter(([,v])=>typeof v==="string"&&v).map(([k,v])=><div key={k}><dt className="text-xs text-neutral-500">{k}</dt><dd className="text-sm font-medium mt-1">{v}</dd></div>)}</dl></section>
 <section className="border dark:border-neutral-700 bg-white dark:bg-neutral-900 rounded-lg p-4"><h2 className="font-semibold text-lg">ICC ranking history</h2><p className="text-sm text-neutral-500 mt-1 mb-3">Open a ranking category with this player selected when listed.</p><div className="space-y-2">{sportFormats.map(([f,label])=><div key={f} className="flex flex-wrap items-center gap-2"><span className="w-14 font-medium text-sm">{label}</span>{[["/rankings","Batting"],["/rankings/bowlers","Bowling"],["/rankings/all-rounders","All-rounder"]].map(([path,name])=><Link key={path} href={path+"?"+new URLSearchParams({format:f,player:p.player_id})} className="border rounded-md py-2 px-3 text-sm dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">{name}</Link>)}</div>)}</div></section>
 <CareerTable formats={formats}/><CareerTable formats={formats} bowling/>
 </main>;
}
