import {getRankings} from "@/lib/icc-rankings";
import {validCategory,validFormat,validDate,monthlyDates,historySnapshots} from "@/lib/rankings.mjs";
export async function GET(request){
 const q=new URL(request.url).searchParams,format=q.get("format"),category=q.get("category"),anchor=q.get("anchor");
 const ids=[...new Set((q.get("ids")||"").split(",").filter(Boolean))];
 if(!validFormat(format)||!validCategory(category)||category==="team"||!validDate(anchor)||ids.length<1||ids.length>2||ids.some(id=>!/^\d{1,12}$/.test(id)))return Response.json({error:"Invalid ranking selection."},{status:400});
 const dates=monthlyDates(anchor).filter(d=>validDate(d));
 const snapshots=await Promise.all(dates.map(d=>getRankings(format,category,d)));
 if(snapshots.every(s=>!s))return Response.json({error:"Historical ranking data is unavailable."},{status:503});
 return Response.json({snapshots:historySnapshots(dates,snapshots,ids)},{headers:{"Cache-Control":"public, s-maxage=3600, stale-while-revalidate=3600"}});
}
