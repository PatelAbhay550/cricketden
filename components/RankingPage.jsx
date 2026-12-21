import {getRankings} from "@/lib/icc-rankings";
import {validFormat,validDate,today} from "@/lib/rankings.mjs";
import RankingExplorer from "./RankingExplorer";
export default async function RankingPage({category,searchParams={}}){
 const format=validFormat(searchParams.format)?searchParams.format:"test";
 const date=validDate(searchParams.date)?searchParams.date:"";
 const data=await getRankings(format,category,date);
 return <main className="max-w-6xl mx-auto px-3 sm:px-5 py-6 sm:py-8 min-h-screen text-neutral-900 dark:text-neutral-100">
  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">ICC World Rankings</h1>
  <RankingExplorer key={format+category+date+(searchParams.player||"")} format={format} category={category} date={date} currentDay={today()} data={data} initialPlayer={/^\d{1,12}$/.test(searchParams.player||"")?searchParams.player:""}/>
 </main>;
}
