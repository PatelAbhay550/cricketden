import Link from "next/link";
import {getFixtureDirectory} from "@/lib/cricket-feed";
import StatsExplorer from "@/components/StatsExplorer";
export const dynamic="force-dynamic";
export const metadata={title:"Cricket Statistics Explorer | CricketDen",description:"Explore recent cricket scorecards, filter batting and bowling performances and export match statistics.",alternates:{canonical:"/stats"},openGraph:{title:"Cricket Statistics Explorer",url:"/stats"}};
export default async function Page(){
 const {matches}=await getFixtureDirectory();
 const available=matches.filter(m=>["live","recent"].includes(m.status)&&/^\/(match|fancode)\/\d+$/.test(m.href)).sort((a,b)=>new Date(b.start)-new Date(a.start));
 return <main className="max-w-6xl mx-auto px-3 sm:px-5 py-7 min-h-screen"><h1 className="text-2xl font-bold">Cricket statistics explorer</h1><p className="text-sm text-neutral-500 mt-2 mb-5">Compare individual innings across available recent and live match scorecards. Not a career records database.</p><Link href="/stats/lab" className="inline-block mr-4 mb-5 text-sm font-semibold text-primary dark:text-rose-300 hover:underline">Historical Stats Lab →</Link><Link href="/records" className="inline-block mb-5 text-sm font-semibold text-primary dark:text-rose-300 hover:underline">Browse international career records →</Link><StatsExplorer fixtures={available.map(m=>({href:m.href,series:m.series,format:m.format,status:m.status,label:m.teams.map(t=>t.short||t.name).join(" vs "),start:m.start}))}/></main>;
}
