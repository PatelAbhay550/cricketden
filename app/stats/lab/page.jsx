import StatsLab from "@/components/StatsLab";
import {getBCCIResults} from "@/lib/bcci-results";
export const dynamic="force-dynamic";
export function generateMetadata({searchParams}){
 return {title:"Cricket Stats Lab – Historical Cricket Statistics | CricketDen",description:"Explore international cricket batting, death-over bowling and venue records by format, player, opposition and year.",alternates:{canonical:"/stats/lab"},robots:searchParams.mode?{index:false,follow:true}:undefined};
}
export default async function Page({searchParams}){const recent=searchParams.mode?[]:await getBCCIResults();return <StatsLab searchParams={searchParams} recent={recent}/>;}
