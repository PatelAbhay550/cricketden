import RankingPage from "@/components/RankingPage";
export const dynamic="force-dynamic";
export const metadata={title:"ICC Team Rankings | CricketDen",description:"Explore complete men's and women's ICC rankings, country filters and historical ranking data.",alternates:{canonical:"/rankings/teams"}};
export default function Page({searchParams}){return <RankingPage category="team" searchParams={searchParams}/>;}
