import {normalizeRankings,validDate,validCategory,validFormat} from "./rankings.mjs";
const base="https://assets-icc.sportz.io/cricket/v1/ranking";
export async function getRankings(format,category,date=""){
 if(!validFormat(format)||!validCategory(category)||(date&&!validDate(date)))return null;
 const query=new URLSearchParams({client_id:"tPZJbRgIub3Vua93/DWtyQ==",comp_type:format,feed_format:"json",lang:"en",type:category});
 if(date)query.set("date",date.replaceAll("-",""));
 try {
  const response=await fetch(base+"?"+query,{signal:AbortSignal.timeout(12000),next:{revalidate:date?86400:1800}});
  if(!response.ok)return null;
  return normalizeRankings(await response.json(),category,date);
 }catch(error){console.warn("ICC ranking unavailable:",error.message);return null;}
}
