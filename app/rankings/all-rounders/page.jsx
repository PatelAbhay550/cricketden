import RankingPage from "@/components/RankingPage";
export const dynamic="force-dynamic";
export const metadata={title:"ICC Player All-rounder Rankings | CricketDen",description:"Explore complete men's and women's ICC rankings, country filters and historical ranking data.",alternates:{canonical:"/rankings/all-rounders"}};
export default function Page({searchParams}){return <RankingPage category="allrounder" searchParams={searchParams}/>;}
