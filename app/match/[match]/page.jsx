import { cache } from "react";
import Link from "next/link";
import MatchCentre from "../../../components/MatchCentre";
import { getICCMatch } from "../../../lib/cricket-feed";

export const dynamic = "force-dynamic";
const load = cache(getICCMatch);
export async function generateMetadata({params}){
  const m=await load(params.match);
  if(!m)return {title:"Match data unavailable - Cricketden",robots:{index:false,follow:true}};
  const names=m.teams.map(t=>t.name).filter(Boolean).join(" vs ")||m.name;
  const title = `${names} | ${m.series} - CricketDen`;
  const description = `Follow ${names} with scorecard, commentary, match information and available analytics on CricketDen.`;
  return {title,description,alternates:{canonical:m.href},openGraph:{title,description,url:m.href},twitter:{title,description}};
}
export default async function Page({params}){
 const match=await load(params.match);
 if(!match)return <main className="max-w-3xl mx-auto p-6"><h1 className="text-xl font-bold">Match data unavailable</h1><p className="text-sm text-neutral-500 my-4">Match details are temporarily unavailable. Please try again later.</p><Link href="/" className="text-primary underline">Browse all matches</Link></main>;
 return <MatchCentre match={match}/>;
}