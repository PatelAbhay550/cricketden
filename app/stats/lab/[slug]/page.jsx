import {notFound} from "next/navigation";
import StatsLab from "@/components/StatsLab";
import {presets,aliases} from "@/lib/stats-engine.mjs";
import {getICCPlayer} from "@/lib/icc-player";
export const revalidate=86400;
export function generateStaticParams(){return presets.map(p=>({slug:p.slug}));}
export function generateMetadata({params}){
 const p=presets.find(p=>p.slug===params.slug);
 if(!p)return {robots:{index:false,follow:false}};
 return {title:p.title+" | CricketDen Stats Lab",description:p.description,alternates:{canonical:"/stats/lab/"+p.slug},openGraph:{title:p.title,description:p.description,url:"/stats/lab/"+p.slug}};
}
export default async function Page({params}){
 const p=presets.find(p=>p.slug===params.slug);if(!p)notFound();
 let official=[];
 if(p.query.mode==="compare"){
  official=(await Promise.all([p.query.player,p.query.player2].map(async id=>{
   const profile=await getICCPlayer(aliases[id][1]);return (profile?.stats?.format||[]).filter(f=>["Test","ODI","T20I"].includes(f.comp_type)&&f.overall?.batting_record).map(f=>{const r=f.overall.batting_record;return {id,name:aliases[id][0],format:f.comp_type,matches:r.matches,innings:r.innings,runs:r.runs,average:r.average,highest:r.hs?.score?.text,hundreds:r.hundreds,fifties:r.fifties,strikeRate:null};});
  }))).flat();
 }
 return <StatsLab preset={p} official={official}/>;
}
