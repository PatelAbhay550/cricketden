import {getFCMatch,getICCMatch} from "@/lib/cricket-feed";
export async function GET(request){
 const {searchParams}=new URL(request.url);
 const id=searchParams.get("id"),provider=searchParams.get("provider");
 if(!/^\d{1,12}$/.test(id||"")||!["match","fancode"].includes(provider))return Response.json({error:"Invalid match."},{status:400});
 const match=await (provider==="match"?getICCMatch(id):getFCMatch(id)).catch(()=>null);
 if(!match?.innings?.length)return Response.json({error:"Scorecard unavailable."},{status:404});
 // Only scorecard fields, no commentary or other upstream data.
 return Response.json({href:match.href,teams:match.teams.map(t=>({name:t.name,short:t.short})),series:match.series,format:match.format,innings:match.innings},{headers:{"Cache-Control":"public, s-maxage=30, stale-while-revalidate=60"}});
}
