export const formats = [
 {id:"test",label:"Test",gender:"Men"},
 {id:"odi",label:"ODI",gender:"Men"},
 {id:"t20",label:"T20I",gender:"Men"},
 {id:"odiw",label:"ODI",gender:"Women"},
 {id:"t20w",label:"T20I",gender:"Women"}
];
export const categories = [
 {id:"bat",label:"Batting",path:"/rankings"},
 {id:"bowl",label:"Bowling",path:"/rankings/bowlers"},
 {id:"allrounder",label:"All-rounders",path:"/rankings/all-rounders"},
 {id:"team",label:"Teams",path:"/rankings/teams"}
];
export const today = () => new Date().toISOString().slice(0,10);
export function validDate(s,max=today()){
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<"1990-01-01"||s>max)return false;
 const d=new Date(s+"T00:00:00Z");return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
}
export function validFormat(s){return formats.some(f=>f.id===s)}
export function validCategory(s){return categories.some(c=>c.id===s)}
export function bestRating(s){
 const text=String(s??"").trim(),m=text.match(/^(\d{1,4})(?:\s|$)/);
 return {rating:m?Number(m[1]):null,detail:m?text.slice(m[0].length).trim():text||null};
}
function number(value){
 if(value==null||value===""||!/^\d+(?:\.\d+)?$/.test(String(value)))return null;
 const n=Number(value);return Number.isFinite(n)?n:null;
}
function rankChange(raw){
 const s=String(raw??"").replace(/[()\s]/g,"");
 if(s==="-"||s==="0")return 0;
 return /^[+-]?\d+$/.test(s)?Number(s):null;
}
export function normalizeRankings(data,category,requestedDate=""){
 const root=data?.data?.["bat-rank"];
 if(!root||!Array.isArray(root.rank))return null;
 const actual=typeof root.rank_date==="string"?root.rank_date.slice(0,10):null;
 if(!actual||!validDate(actual)||(requestedDate&&actual>requestedDate))return null;
 let previous=null;
 const rows=root.rank.map(r=>{
  const raw=String(r.no??"").trim();const explicit=raw.match(/^(\d+)=?$/);
  const rank=explicit?Number(explicit[1]):raw==="="?previous:null;if(rank!==null)previous=rank;
  const team=category==="team",best=bestRating(r.careerbest);
  return {id:String(team?r.team_id??r.Country_id??"":r.Player_id??""),name:String(team?r.team_name??r.Country??"":r["Player-name"]??""),rank,change:rankChange(r.change),country:String(team?r.Country??r.team_name??"":r.Country_name??r.team_name??r.Country??""),countryCode:String(team?r.shortname??"":r.Country??""),teamId:String(r.team_id??""),rating:number(team?r.Rating:r.Points),points:team?number(r.Points):null,matches:team?number(r.Matches):null,careerBest:team?null:best.rating,careerBestDetail:team?null:best.detail};
 }).filter(r=>r.id&&r.name);
 return {actualDate:actual,updated:String(root.last_updated??""),rankType:String(root["rank-type"]??""),rows};
}
export function monthlyDates(anchor,count=6){
 const [year,month,day]=anchor.split("-").map(Number);
 return Array.from({length:count},(_,i)=>{
  const offset=count-1-i,first=new Date(Date.UTC(year,month-1-offset,1)),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  first.setUTCDate(Math.min(day,last));
  return first.toISOString().slice(0,10);
 });
}
export function historySnapshots(dates,snapshots,ids){
 const seen=new Set();
 return dates.flatMap((requested,i)=>{
  const snapshot=snapshots[i];
  if(!snapshot)return [{requestedDate:requested,actualDate:null,available:false,players:ids.map(id=>({id,rank:null,rating:null}))}];
  if(seen.has(snapshot.actualDate))return [];
  seen.add(snapshot.actualDate);
  return [{requestedDate:requested,actualDate:snapshot.actualDate,available:true,players:ids.map(id=>{const row=snapshot.rows.find(p=>p.id===id);return {id,rank:row?.rank??null,rating:row?.rating??null}})}];
 });
}
